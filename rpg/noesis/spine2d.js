/**
 * NOESIS MATRIX — Real-Time 2D Skeletal Mesh Rig ("SpineFighterRig")
 *
 * Turns a single high-res RGBA character splash into a living, deformable skeletal puppet:
 *  - Hierarchical bone solver: root / pelvis / spine / head / lead weapon-arm + spring-damper hair & coat tails
 *  - Continuous triangulated UV mesh skinning (8x10 grid, seamless, no paper-doll joints)
 *  - States: idle, charge, attack, ultimate, defend, hit, ko, victory
 *  - Neon dash afterimages, white-hot hit flash, holographic aegis buckler, under-foot rune
 *  - Hit-stop freeze frames shared with the combat VFX layer
 *
 * Performance design (2 rigs at 60 FPS on integrated GPUs):
 *  - Source art is pre-scaled ONCE into an offscreen texture matching on-screen resolution
 *  - Each triangle only blits its own source cell sub-rect (not the whole image)
 *  - Glow / flash silhouettes are pre-baked; zero per-frame canvas `filter` usage
 */

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const easeOutCubic = (k) => 1 - Math.pow(1 - k, 3);
const easeInOutSine = (k) => -(Math.cos(Math.PI * k) - 1) / 2;

export class SpineFighterRig {
  constructor(canvas, { side = 'player', accent = '#38bdf8', anchorX = null } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.side = side; // 'player' faces right, 'enemy' faces left
    this.dir = side === 'player' ? 1 : -1;
    this.accent = accent;
    this.anchorX = anchorX ?? (side === 'player' ? 0.36 : 0.64);

    this.img = null;
    this.srcUrl = '';
    this.loaded = false;
    this.tex = null; // pre-scaled offscreen texture
    this.glowTex = null; // pre-baked accent silhouette for afterimages
    this.texKey = '';

    this.cols = 8;
    this.rows = 10;

    this.state = 'idle';
    this.stateTimer = 0;
    this.stateDuration = 0;
    this.hitFlash = 0;
    this.shieldActive = false;
    this.freezeTimer = 0;
    this.time = Math.random() * 10;

    this.windSpring = 0;
    this.windVel = 0;
    this.lastRootX = 0;

    this.ghosts = [];
    this.ghostAccum = 0;

    this._grid = [];
    for (let r = 0; r <= this.rows; r++) {
      const row = [];
      for (let c = 0; c <= this.cols; c++) row.push({ x: 0, y: 0 });
      this._grid.push(row);
    }

    this.w = 400;
    this.h = 380;
    this.dpr = 1;
    this.resize(400, 380);
  }

  resize(cssW, cssH) {
    const w = Math.max(80, Math.round(cssW));
    const h = Math.max(80, Math.round(cssH));
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    if (w === this.w && h === this.h && dpr === this.dpr) return;
    this.w = w;
    this.h = h;
    this.dpr = dpr;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.texKey = '';
  }

  setCharacter(url, accent = this.accent) {
    if (accent !== this.accent) {
      this.accent = accent;
      this.texKey = '';
    }
    if (!url || url === this.srcUrl) return;
    this.srcUrl = url;
    this.loaded = false;
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => {
      if (this.srcUrl !== url) return;
      this.img = im;
      this.loaded = true;
      this.texKey = '';
    };
    im.src = url;
  }

  setShield(active) {
    this.shieldActive = Boolean(active);
  }

  /** Freeze the skeleton for a few ms (hit-stop) */
  freeze(seconds = 0.06) {
    this.freezeTimer = Math.max(this.freezeTimer, seconds);
  }

  play(stateName) {
    this.state = stateName;
    this.stateTimer = 0;
    const durations = { charge: 999, attack: 0.62, ultimate: 0.86, defend: 0.74, hit: 0.5, ko: 999, victory: 999 };
    this.stateDuration = durations[stateName] ?? 0;
    if (stateName === 'hit') this.hitFlash = 1;
    if (stateName === 'idle') this.ghosts.length = 0;
  }

  _layoutBox() {
    const imgW = this.img.naturalWidth || 700;
    const imgH = this.img.naturalHeight || 1000;
    const targetH = this.h * 0.9;
    const scale = Math.min(targetH / imgH, (this.w * 0.52) / imgW);
    const drawW = imgW * scale;
    const drawH = imgH * scale;
    return {
      x0: this.w * this.anchorX - drawW * 0.5,
      y0: this.h - drawH - 12,
      drawW,
      drawH,
    };
  }

  /** Pre-scale art into on-screen-resolution textures (runs only on resize/character change) */
  _ensureTextures(box) {
    const key = `${this.srcUrl}|${Math.round(box.drawW)}x${Math.round(box.drawH)}|${this.dpr}|${this.accent}`;
    if (key === this.texKey) return;
    this.texKey = key;
    const tw = Math.max(16, Math.round(box.drawW * this.dpr));
    const th = Math.max(16, Math.round(box.drawH * this.dpr));

    const tex = document.createElement('canvas');
    tex.width = tw;
    tex.height = th;
    const tctx = tex.getContext('2d');
    tctx.imageSmoothingQuality = 'high';
    tctx.drawImage(this.img, 0, 0, tw, th);
    this.tex = tex;

    // Accent-tinted glowing silhouette for neon afterimages
    const glow = document.createElement('canvas');
    glow.width = tw;
    glow.height = th;
    const gctx = glow.getContext('2d');
    gctx.drawImage(tex, 0, 0);
    gctx.globalCompositeOperation = 'source-atop';
    gctx.fillStyle = this.accent;
    gctx.globalAlpha = 0.72;
    gctx.fillRect(0, 0, tw, th);
    this.glowTex = glow;
  }

  _solvePose(t, dt) {
    const d = this.dir;
    let rootX = 0;
    let rootY = 0;
    let torsoRot = 0;
    let torsoScaleY = 1;
    let torsoScaleX = 1;
    let headRot = 0;
    let armSwing = 0;
    let armLift = 0;
    let alpha = 1;

    const phase = this.side === 'enemy' ? 1.7 : 0;
    const breath = Math.sin(t * 2.4 + phase);
    const sway = Math.cos(t * 1.3 + phase * 0.5);
    rootY += breath * 3.0;
    torsoScaleY = 1 + breath * 0.017;
    torsoScaleX = 1 - breath * 0.008;
    torsoRot = sway * 0.022 * d;
    headRot = -sway * 0.02 * d + Math.sin(t * 0.7 + phase) * 0.01;
    armLift = Math.sin(t * 2.4 + 0.6) * 3.2;
    armSwing = Math.sin(t * 1.2 + phase) * 2.2 * d;

    const st = this.state;
    const p = this.stateDuration > 0 && this.stateDuration < 900 ? clamp01(this.stateTimer / this.stateDuration) : 0;

    if (st === 'charge') {
      const ramp = easeOutCubic(clamp01(this.stateTimer / 0.24));
      const tremble = Math.sin(t * 38) * 1.2 * ramp;
      rootX -= 16 * ramp * d + tremble;
      rootY += 11 * ramp;
      torsoRot -= 0.12 * ramp * d;
      torsoScaleY *= 1 - 0.045 * ramp;
      torsoScaleX *= 1 + 0.02 * ramp;
      headRot += 0.07 * ramp * d;
      armSwing = (-20 + Math.sin(t * 10) * 1.6) * ramp * d;
      armLift -= 9 * ramp;
    } else if (st === 'attack' || st === 'ultimate') {
      const ult = st === 'ultimate';
      const reach = ult ? 150 : 108;
      if (p < 0.2) {
        const k = easeInOutSine(p / 0.2);
        rootX -= (ult ? 28 : 20) * k * d;
        rootY += 13 * k;
        torsoRot -= 0.18 * k * d;
        torsoScaleY *= 1 - 0.05 * k;
        armSwing = -28 * k * d;
      } else if (p < 0.5) {
        const k = easeOutCubic((p - 0.2) / 0.3);
        rootX += (-(ult ? 28 : 20) + (reach + (ult ? 28 : 20)) * k) * d;
        rootY -= (ult ? 26 : 10) * Math.sin(k * Math.PI);
        torsoRot += (-0.18 + (ult ? 0.48 : 0.38) * k) * d;
        torsoScaleX *= 1 + 0.06 * Math.sin(k * Math.PI);
        torsoScaleY *= 1 - 0.03 * Math.sin(k * Math.PI);
        headRot -= 0.12 * k * d;
        armSwing = (-28 + (ult ? 80 : 64) * k) * d;
        armLift -= 16 * Math.sin(k * Math.PI);
      } else {
        const k = easeInOutSine((p - 0.5) / 0.5);
        const rem = 1 - k;
        rootX += reach * rem * d;
        rootY += Math.sin(k * Math.PI) * -6;
        torsoRot += (ult ? 0.3 : 0.2) * rem * d;
        armSwing = 36 * rem * d;
      }
    } else if (st === 'defend') {
      const hold = Math.sin(p * Math.PI);
      rootX -= 10 * hold * d;
      rootY += 9 * hold;
      torsoRot -= 0.07 * hold * d;
      torsoScaleX *= 1 + 0.035 * hold;
      torsoScaleY *= 1 - 0.025 * hold;
      armSwing = 22 * hold * d;
      armLift -= 14 * hold;
    } else if (st === 'hit') {
      const env = Math.pow(1 - p, 2);
      const jitter = Math.sin(p * 46) * 8 * env;
      rootX -= 42 * env * d + jitter;
      rootY -= 7 * Math.sin(p * Math.PI);
      torsoRot -= 0.26 * env * d;
      headRot -= 0.18 * env * d;
      torsoScaleX *= 1 - 0.04 * env;
      armSwing = -20 * env * d;
    } else if (st === 'ko') {
      const k = easeOutCubic(clamp01(this.stateTimer / 0.9));
      rootX -= 30 * k * d;
      rootY += 26 * k;
      torsoRot -= 0.32 * k * d;
      headRot -= 0.2 * k * d;
      torsoScaleY *= 1 - 0.08 * k;
      alpha = 1 - 0.55 * k;
    } else if (st === 'victory') {
      const k = easeOutCubic(clamp01(this.stateTimer / 0.5));
      rootY -= 8 * k + Math.sin(t * 3) * 2 * k;
      torsoRot += 0.05 * k * d;
      headRot += 0.06 * k * d;
      armLift -= 18 * k;
      armSwing = 10 * k * d;
    }

    // Spring-damper secondary motion for hair & coat hems
    const safeDt = Math.max(0.008, dt);
    const rootVel = (rootX - this.lastRootX) / safeDt;
    this.lastRootX = rootX;
    const windTarget = Math.sin(t * 3.1) * 7 + Math.sin(t * 7.3) * 1.6 - rootVel * 0.05;
    const force = (windTarget - this.windSpring) * 70 - this.windVel * 9;
    this.windVel += force * safeDt;
    this.windSpring = Math.max(-40, Math.min(40, this.windSpring + this.windVel * safeDt));

    return { rootX, rootY, torsoRot, torsoScaleX, torsoScaleY, headRot, armSwing, armLift, clothFlow: this.windSpring, alpha };
  }

  _deformVertex(out, u, v, box, pose, t) {
    const pivotX = box.x0 + box.drawW * 0.5;
    const pivotY = box.y0 + box.drawH * 0.92;
    let lx = (u - 0.5) * box.drawW;
    let ly = (v - 0.92) * box.drawH;

    const wUpper = clamp01((0.84 - v) / 0.56);
    const wHead = clamp01((0.3 - v) / 0.22);
    const edgeDist = Math.max(0, Math.abs(u - 0.5) - 0.16) / 0.34;
    const wCloth = edgeDist * clamp01((v - 0.16) / 0.66) + clamp01((0.22 - v) / 0.22) * 0.35 * edgeDist;
    const lead = this.dir > 0 ? Math.max(0, (u - 0.42) / 0.58) : Math.max(0, (0.58 - u) / 0.58);
    const wArm = lead * Math.max(0, 1 - Math.abs(v - 0.48) / 0.3);

    lx *= 1 + (pose.torsoScaleX - 1) * wUpper;
    ly *= 1 + (pose.torsoScaleY - 1) * wUpper;

    const rot = pose.torsoRot * wUpper + pose.headRot * wHead;
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    const rx = lx * c - ly * s;
    const ry = lx * s + ly * c;
    lx = rx + pose.armSwing * wArm;
    ly = ry + pose.armLift * wArm;

    const ripple = Math.sin(t * 4.4 + v * 5 + u * 3) * 3.2 * wCloth;
    lx += (pose.clothFlow + ripple) * wCloth;
    ly += Math.abs(pose.clothFlow) * 0.12 * wCloth;

    out.x = pivotX + pose.rootX + lx;
    out.y = pivotY + pose.rootY + ly;
  }

  /** Affine-mapped textured triangle that only blits its own source cell */
  _tri(ctx, tex, sx0, sy0, sx1, sy1, sx2, sy2, d0, d1, d2, cell) {
    const cx = (d0.x + d1.x + d2.x) / 3;
    const cy = (d0.y + d1.y + d2.y) / 3;
    const pad = 0.6;
    const ex = (p, cc) => p + (p > cc ? pad : -pad);

    const denom = sx0 * (sy2 - sy1) - sx1 * sy2 + sx2 * sy1 + (sx1 - sx2) * sy0;
    if (Math.abs(denom) < 1e-6) return;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(ex(d0.x, cx), ex(d0.y, cy));
    ctx.lineTo(ex(d1.x, cx), ex(d1.y, cy));
    ctx.lineTo(ex(d2.x, cx), ex(d2.y, cy));
    ctx.closePath();
    ctx.clip();

    const m11 = -(sy0 * (d2.x - d1.x) - sy1 * d2.x + sy2 * d1.x + (sy1 - sy2) * d0.x) / denom;
    const m12 = (sy1 * d2.y + sy0 * (d1.y - d2.y) - sy2 * d1.y + (sy2 - sy1) * d0.y) / denom;
    const m21 = (sx0 * (d2.x - d1.x) - sx1 * d2.x + sx2 * d1.x + (sx1 - sx2) * d0.x) / denom;
    const m22 = -(sx1 * d2.y + sx0 * (d1.y - d2.y) - sx2 * d1.y + (sx2 - sx1) * d0.y) / denom;
    const dx = (sx0 * (sy2 * d1.x - sy1 * d2.x) + sy0 * (sx1 * d2.x - sx2 * d1.x) + (sx2 * sy1 - sx1 * sy2) * d0.x) / denom;
    const dy = (sx0 * (sy2 * d1.y - sy1 * d2.y) + sy0 * (sx1 * d2.y - sx2 * d1.y) + (sx2 * sy1 - sx1 * sy2) * d0.y) / denom;

    ctx.transform(m11, m12, m21, m22, dx, dy);
    ctx.drawImage(tex, cell.x, cell.y, cell.w, cell.h, cell.x, cell.y, cell.w, cell.h);
    ctx.restore();
  }

  _renderMesh(ctx, tex) {
    const tw = tex.width;
    const th = tex.height;
    const cols = this.cols;
    const rows = this.rows;
    const g = this._grid;
    const cell = { x: 0, y: 0, w: 0, h: 0 };
    for (let r = 0; r < rows; r++) {
      const sy0 = (r / rows) * th;
      const sy1 = ((r + 1) / rows) * th;
      for (let c = 0; c < cols; c++) {
        const sx0 = (c / cols) * tw;
        const sx1 = ((c + 1) / cols) * tw;
        cell.x = Math.max(0, Math.floor(sx0) - 1);
        cell.y = Math.max(0, Math.floor(sy0) - 1);
        cell.w = Math.min(tw - cell.x, Math.ceil(sx1 - sx0) + 2);
        cell.h = Math.min(th - cell.y, Math.ceil(sy1 - sy0) + 2);
        this._tri(ctx, tex, sx0, sy0, sx1, sy0, sx0, sy1, g[r][c], g[r][c + 1], g[r + 1][c], cell);
        this._tri(ctx, tex, sx1, sy0, sx1, sy1, sx0, sy1, g[r][c + 1], g[r + 1][c + 1], g[r + 1][c], cell);
      }
    }
  }

  _drawRune(ctx, x, y, t) {
    const charging = this.state === 'charge';
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.3);
    ctx.rotate(t * (charging ? 2.8 : 0.6) * this.dir);
    ctx.strokeStyle = this.accent;
    ctx.globalAlpha = charging ? 0.9 : 0.42;
    ctx.lineWidth = charging ? 3 : 1.8;
    ctx.setLineDash([18, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, charging ? 96 : 78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha *= 0.6;
    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.stroke();
    if (charging) {
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 58, Math.sin(a) * 58);
        ctx.lineTo(Math.cos(a) * 90, Math.sin(a) * 90);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  _drawBuckler(ctx, x, y, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = this.accent;
    ctx.fillStyle = this.accent;
    for (let ring = 0; ring < 2; ring++) {
      const rad = ring === 0 ? 58 : 38;
      const rot = t * (ring === 0 ? 1.4 : -2.1);
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = rot + (k / 6) * Math.PI * 2;
        const px = Math.cos(a) * rad * 0.7;
        const py = Math.sin(a) * rad;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      if (ring === 0) {
        ctx.globalAlpha = 0.16 + Math.sin(t * 5) * 0.05;
        ctx.fill();
      }
      ctx.globalAlpha = ring === 0 ? 0.88 : 0.6;
      ctx.lineWidth = ring === 0 ? 2.4 : 1.5;
      ctx.stroke();
    }
    ctx.restore();
  }

  updateAndRender(_now, dtRaw) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);
    if (!this.loaded || !this.img) return;

    let dt = dtRaw;
    if (this.freezeTimer > 0) {
      this.freezeTimer -= dtRaw;
      dt = 0; // hit-stop: hold the exact impact pose
    }
    this.time += dt;
    const t = this.time;

    if (this.state !== 'idle') {
      this.stateTimer += dt;
      if (this.stateDuration < 900 && this.stateTimer >= this.stateDuration) {
        this.state = 'idle';
        this.stateTimer = 0;
      }
    }
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dtRaw * 3.6);

    const box = this._layoutBox();
    this._ensureTextures(box);
    const pose = this._solvePose(t, dt);

    // Afterimage capture
    if (this.state === 'attack' || this.state === 'ultimate') {
      this.ghostAccum += dt;
      if (this.ghostAccum >= 0.035) {
        this.ghostAccum = 0;
        this.ghosts.push({ x: pose.rootX, y: pose.rootY, rot: pose.torsoRot, a: 0.62 });
        if (this.ghosts.length > 5) this.ghosts.shift();
      }
    }
    for (let i = this.ghosts.length - 1; i >= 0; i--) {
      this.ghosts[i].a -= dtRaw * 2.4;
      if (this.ghosts[i].a <= 0.02) this.ghosts.splice(i, 1);
    }

    // 1. Neon afterimages (pre-baked tinted silhouette, additive)
    if (this.ghosts.length && this.glowTex) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const gh of this.ghosts) {
        ctx.globalAlpha = gh.a * 0.5;
        const cx = box.x0 + box.drawW * 0.5 + gh.x;
        const cy = box.y0 + box.drawH * 0.92 + gh.y;
        ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        ctx.translate(cx, cy);
        ctx.rotate(gh.rot * 0.6);
        ctx.drawImage(this.glowTex, -box.drawW * 0.5, -box.drawH * 0.92, box.drawW, box.drawH);
      }
      ctx.restore();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    // 2. Skinned mesh (texture is in device pixels -> draw grid in device pixels)
    const g = this._grid;
    for (let r = 0; r <= this.rows; r++) {
      const v = r / this.rows;
      for (let c = 0; c <= this.cols; c++) {
        this._deformVertex(g[r][c], c / this.cols, v, box, pose, t);
        g[r][c].x *= this.dpr;
        g[r][c].y *= this.dpr;
      }
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = pose.alpha;
    this._renderMesh(ctx, this.tex);
    ctx.restore();

    // 3. White-hot impact flash (only over character pixels drawn so far)
    if (this.hitFlash > 0.02) {
      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = `rgba(255,255,255,${this.hitFlash * 0.82})`;
      ctx.fillRect(0, 0, this.w, this.h);
      ctx.restore();
    }

    // 4. Under-foot holo rune (drawn behind the character)
    ctx.save();
    ctx.globalCompositeOperation = 'destination-over';
    this._drawRune(ctx, box.x0 + box.drawW * 0.5 + pose.rootX, this.h - 16, t);
    ctx.restore();

    // 5. Aegis buckler
    if (this.shieldActive || this.state === 'defend') {
      const sx = box.x0 + box.drawW * 0.5 + pose.rootX + this.dir * box.drawW * 0.42;
      const sy = box.y0 + box.drawH * 0.46 + pose.rootY;
      this._drawBuckler(ctx, sx, sy, t);
    }

    // Expose live screen-space anchor (CSS px inside this canvas) for VFX targeting
    this.bodyAnchor = {
      x: box.x0 + box.drawW * 0.5 + pose.rootX,
      y: box.y0 + box.drawH * 0.42 + pose.rootY,
    };
  }
}
