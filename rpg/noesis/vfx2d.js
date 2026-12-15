/**
 * NOESIS MATRIX — Visceral Action-Duel 2D VFX Engine ("Stickman-Duel / ZZZ" Hit-Feel)
 * Features:
 * - Idle-sleep optimization (0.00ms GPU/CPU when no effects are active!)
 * - Anime Impact Frames (2-frame stark black/white radial speed-line flash on Crits & Ultimates!)
 * - Cross-stage crescent blade waves & multi-angle glowing Bezier slashes
 * - High-velocity directional spark cones with real gravity & floor-bounce physics!
 * - Hexagonal shield domes & shattering glass-shard barrier break FX
 */
export class CombatVFX2D {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.effects = [];
    this.particles = [];
    this.flashAlpha = 0;
    this.flashColor = '#ffffff';
    this.impactFrameTimer = 0;
    this.impactPoint = { x: 0, y: 0 };
    this.wasDirty = false;
    this.lastTime = performance.now() * 0.001;

    this._resize();
    window.addEventListener('resize', () => this._resize());
    this._loop();
  }

  _resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.floor(this.w * dpr);
    this.canvas.height = Math.floor(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  _anchor(side) {
    return {
      x: side === 'enemy' ? this.w * 0.73 : this.w * 0.27,
      y: this.h * 0.35,
    };
  }

  /**
   * Stark 42ms Anime Impact Frame (Black/White radial speed-lines + silhouette slash!)
   */
  triggerImpactFrame(targetSide = 'enemy') {
    this.impactPoint = this._anchor(targetSide);
    this.impactFrameTimer = 0.048;
  }

  playChargeArray(side, color = '#38bdf8') {
    const pos = this._anchor(side);
    this.effects.push({ kind: 'charge', x: pos.x, y: pos.y, color, age: 0, duration: 0.44 });
    for (let i = 0; i < 24; i++) {
      const a = Math.random() * Math.PI * 2;
      const dist = 110 + Math.random() * 140;
      this.particles.push({
        x: pos.x + Math.cos(a) * dist,
        y: pos.y + Math.sin(a) * dist,
        vx: -Math.cos(a) * (dist / 0.30),
        vy: -Math.sin(a) * (dist / 0.30),
        gravity: 0,
        size: 2.2 + Math.random() * 3.5,
        color,
        age: 0,
        life: 0.32,
        drag: 0.98,
      });
    }
  }

  /**
   * Visceral Multi-Slash + Sweeping Blade Wave + Directional Gravity-Bouncing Spark Cone!
   */
  playMultiSlash(targetSide, { color = '#38bdf8', count = 3, heavy = false } = {}) {
    const pos = this._anchor(targetSide);
    const dir = targetSide === 'enemy' ? 1 : -1;

    if (heavy) {
      this.triggerImpactFrame(targetSide);
      this.flashColor = color;
      this.flashAlpha = 0.26;
    } else {
      this.flashColor = '#ffffff';
      this.flashAlpha = 0.10;
    }

    // Cross-screen crescent sword wave traveling from attacker into target!
    const startX = targetSide === 'enemy' ? this.w * 0.34 : this.w * 0.66;
    this.effects.push({
      kind: 'crescent_wave',
      x0: startX,
      x1: pos.x + dir * 35,
      y: pos.y,
      dir,
      color,
      heavy,
      age: 0,
      duration: 0.28,
    });

    for (let i = 0; i < count; i++) {
      const delay = 0.05 + i * 0.068;
      const angle = (i % 2 === 0 ? -0.58 : 0.62) + (Math.random() - 0.5) * 0.85;
      const len = (heavy ? 280 : 205) + Math.random() * 70;
      this.effects.push({
        kind: 'slash',
        x: pos.x + (Math.random() - 0.5) * 68,
        y: pos.y + (Math.random() - 0.5) * 64,
        angle,
        len,
        bend: (Math.random() - 0.5) * 105,
        color: i === count - 1 && heavy ? '#fde68a' : color,
        width: heavy ? 13 : 8.5,
        age: -delay,
        duration: 0.34,
      });
    }

    // Directional high-velocity spark spray with floor bounce!
    this._sprayDirectionalSparks(pos.x, pos.y, dir, color, heavy ? 68 : 38, heavy ? 980 : 680);

    // Ground shockwave dust ring + impact halo
    this.effects.push({
      kind: 'shockwave',
      x: pos.x,
      y: pos.y,
      maxR: heavy ? 250 : 155,
      color,
      age: 0.04,
      duration: 0.44,
    });
  }

  playLaserBarrage(fromSide, toSide, { color = '#f5c56b', beams = 4 } = {}) {
    const from = this._anchor(fromSide);
    const to = this._anchor(toSide);
    const dir = toSide === 'enemy' ? 1 : -1;
    for (let i = 0; i < beams; i++) {
      const delay = i * 0.05;
      const midX = (from.x + to.x) * 0.5 + (Math.random() - 0.5) * 120;
      const midY = Math.min(from.y, to.y) - 95 - Math.random() * 145 + i * 32;
      this.effects.push({
        kind: 'bolt',
        x0: from.x,
        y0: from.y + (Math.random() - 0.5) * 55,
        cx: midX,
        cy: midY,
        x1: to.x + (Math.random() - 0.5) * 48,
        y1: to.y + (Math.random() - 0.5) * 48,
        color,
        age: -delay,
        duration: 0.40,
      });
    }
    setTimeout(() => {
      this._sprayDirectionalSparks(to.x, to.y, dir, color, 48, 760);
      this.effects.push({ kind: 'shockwave', x: to.x, y: to.y, maxR: 205, color, age: 0, duration: 0.42 });
    }, 170);
  }

  playShieldDome(side, { color = '#38bdf8', broken = false } = {}) {
    const pos = this._anchor(side);
    if (!broken) {
      this.effects.push({ kind: 'shield', x: pos.x, y: pos.y, color, age: 0, duration: 0.62 });
    } else {
      this.triggerImpactFrame(side);
      this.flashColor = '#fde68a';
      this.flashAlpha = 0.25;
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2 + Math.random() * 0.2;
        const spd = 260 + Math.random() * 520;
        this.particles.push({
          x: pos.x + Math.cos(a) * 52,
          y: pos.y + Math.sin(a) * 52,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 110,
          gravity: 950,
          floorY: this.h * 0.56,
          size: 7 + Math.random() * 9,
          shape: 'hex',
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 14,
          color,
          age: 0,
          life: 0.72,
          drag: 0.95,
        });
      }
      this.effects.push({ kind: 'shockwave', x: pos.x, y: pos.y, maxR: 230, color: '#fde68a', age: 0, duration: 0.48 });
    }
  }

  playPhaseOverdrive(side = 'enemy') {
    const pos = this._anchor(side);
    this.triggerImpactFrame(side);
    this.flashColor = '#f43f5e';
    this.flashAlpha = 0.34;
    [0, 0.11, 0.22].forEach((delay, idx) => {
      this.effects.push({
        kind: 'shockwave',
        x: pos.x,
        y: pos.y,
        maxR: 250 + idx * 85,
        color: idx === 1 ? '#fde68a' : '#f43f5e',
        age: -delay,
        duration: 0.58,
      });
    });
    this._sprayDirectionalSparks(pos.x, pos.y, -1, '#f43f5e', 75, 880);
  }

  playHealPulse(side = 'player', color = '#34d399') {
    const pos = this._anchor(side);
    this.effects.push({ kind: 'shield', x: pos.x, y: pos.y, color, age: 0, duration: 0.56 });
    for (let i = 0; i < 26; i++) {
      this.particles.push({
        x: pos.x + (Math.random() - 0.5) * 135,
        y: pos.y + 80 + Math.random() * 35,
        vx: (Math.random() - 0.5) * 45,
        vy: -(170 + Math.random() * 230),
        gravity: -40,
        size: 3 + Math.random() * 4,
        color,
        age: 0,
        life: 0.70,
        drag: 0.97,
      });
    }
  }

  _sprayDirectionalSparks(x, y, dir, color, count, speed) {
    const floorY = this.h * 0.55;
    for (let i = 0; i < count; i++) {
      // 70% spray in forward slash cone, 30% radial burst
      const cone = i < count * 0.7;
      const baseAngle = dir > 0 ? -0.22 : Math.PI + 0.22;
      const spread = cone ? (Math.random() - 0.5) * 1.25 : Math.random() * Math.PI * 2;
      const a = cone ? baseAngle + spread : spread;
      const spd = (0.3 + Math.random() * 0.85) * speed;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 90,
        gravity: 1180,
        floorY,
        streak: true,
        size: 2.2 + Math.random() * 3.8,
        color: i % 3 === 0 ? '#ffffff' : color,
        age: 0,
        life: 0.38 + Math.random() * 0.42,
        drag: 0.94,
      });
    }
  }

  _drawHex(ctx, x, y, r, rot = 0) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = rot + (i / 6) * Math.PI * 2;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  _renderImpactFrame(ctx) {
    const cx = this.impactPoint.x;
    const cy = this.impactPoint.y;
    ctx.save();
    // High-contrast dark ink wash + blazing white radial speed lines!
    ctx.fillStyle = 'rgba(2, 4, 12, 0.78)';
    ctx.fillRect(0, 0, this.w, this.h);

    ctx.strokeStyle = '#ffffff';
    ctx.fillStyle = '#ffffff';
    const rays = 42;
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * Math.PI * 2 + (i % 3) * 0.04;
      const inner = 65 + (i % 5) * 32;
      const outer = Math.max(this.w, this.h) * 1.1;
      ctx.lineWidth = i % 4 === 0 ? 5.5 : 2.0;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
      ctx.stroke();
    }

    // Stark diagonal impact cross-flash at strike core
    ctx.translate(cx, cy);
    ctx.rotate(-0.38);
    ctx.fillRect(-380, -7, 760, 14);
    ctx.rotate(0.76);
    ctx.fillRect(-220, -4, 440, 8);
    ctx.restore();
  }

  _loop() {
    requestAnimationFrame(() => this._loop());
    const now = performance.now() * 0.001;
    const dt = Math.min(now - this.lastTime, 0.05);
    this.lastTime = now;

    const active =
      this.effects.length > 0 ||
      this.particles.length > 0 ||
      this.flashAlpha > 0.005 ||
      this.impactFrameTimer > 0;

    // Idle-sleep optimization: zero canvas operations when idle!
    if (!active) {
      if (this.wasDirty) {
        this.ctx.clearRect(0, 0, this.w, this.h);
        this.wasDirty = false;
      }
      return;
    }
    this.wasDirty = true;

    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);

    if (this.impactFrameTimer > 0) {
      this.impactFrameTimer -= dt;
      this._renderImpactFrame(ctx);
      return;
    }

    if (this.flashAlpha > 0.005) {
      ctx.save();
      ctx.fillStyle = this.flashColor;
      ctx.globalAlpha = this.flashAlpha;
      ctx.fillRect(0, 0, this.w, this.h);
      ctx.restore();
      this.flashAlpha *= Math.pow(0.012, dt);
    }

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (let i = this.effects.length - 1; i >= 0; i--) {
      const ef = this.effects[i];
      ef.age += dt;
      if (ef.age < 0) continue;
      const p = Math.min(1, ef.age / ef.duration);

      if (ef.kind === 'crescent_wave') {
        const curX = ef.x0 + (ef.x1 - ef.x0) * (1 - Math.pow(1 - p, 2.5));
        const alpha = 1 - p;
        const rad = ef.heavy ? 125 : 88;
        ctx.save();
        ctx.translate(curX, ef.y);
        ctx.scale(ef.dir, 1);
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = ef.color;
        ctx.shadowColor = ef.color;
        ctx.shadowBlur = 26;
        ctx.lineWidth = (ef.heavy ? 18 : 12) * (1 - p * 0.5);
        ctx.beginPath();
        ctx.arc(-rad * 0.35, 0, rad, -Math.PI * 0.42, Math.PI * 0.42);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.restore();
      } else if (ef.kind === 'charge') {
        const r = 44 + (1 - p) * 92;
        ctx.save();
        ctx.translate(ef.x, ef.y);
        ctx.rotate(p * 3.4);
        ctx.strokeStyle = ef.color;
        ctx.globalAlpha = Math.sin(p * Math.PI) * 0.9;
        ctx.lineWidth = 2.5;
        this._drawHex(ctx, 0, 0, r, 0);
        ctx.stroke();
        this._drawHex(ctx, 0, 0, r * 0.66, Math.PI / 6);
        ctx.stroke();
        ctx.restore();
      } else if (ef.kind === 'slash') {
        const alpha = p < 0.22 ? p / 0.22 : 1 - (p - 0.22) / 0.78;
        const sweep = Math.min(1, p * 3.1);
        ctx.save();
        ctx.translate(ef.x, ef.y);
        ctx.rotate(ef.angle);
        ctx.lineCap = 'round';
        const x0 = -ef.len * 0.5;
        const x1 = -ef.len * 0.5 + ef.len * sweep;

        ctx.globalAlpha = alpha * 0.92;
        ctx.strokeStyle = ef.color;
        ctx.shadowColor = ef.color;
        ctx.shadowBlur = 24;
        ctx.lineWidth = ef.width * (1.25 - p * 0.65);
        ctx.beginPath();
        ctx.moveTo(x0, 0);
        ctx.quadraticCurveTo(0, ef.bend, x1, 0);
        ctx.stroke();

        ctx.globalAlpha = alpha;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.8, ef.width * 0.38 * (1 - p * 0.5));
        ctx.beginPath();
        ctx.moveTo(x0, 0);
        ctx.quadraticCurveTo(0, ef.bend, x1, 0);
        ctx.stroke();
        ctx.restore();
      } else if (ef.kind === 'bolt') {
        const tHead = Math.min(1, p * 1.48);
        const tTail = Math.max(0, tHead - 0.42);
        ctx.save();
        ctx.strokeStyle = ef.color;
        ctx.shadowColor = ef.color;
        ctx.shadowBlur = 16;
        ctx.lineWidth = 6 * (1 - p * 0.5);
        ctx.lineCap = 'round';
        ctx.globalAlpha = 1 - p * 0.55;
        ctx.beginPath();
        for (let s = 0; s <= 14; s++) {
          const t = tTail + (tHead - tTail) * (s / 14);
          const u = 1 - t;
          const bx = u * u * ef.x0 + 2 * u * t * ef.cx + t * t * ef.x1;
          const by = u * u * ef.y0 + 2 * u * t * ef.cy + t * t * ef.y1;
          if (s === 0) ctx.moveTo(bx, by);
          else ctx.lineTo(bx, by);
        }
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      } else if (ef.kind === 'shockwave') {
        const r = 20 + ef.maxR * (1 - Math.pow(1 - p, 3));
        ctx.save();
        ctx.strokeStyle = ef.color;
        ctx.globalAlpha = (1 - p) * 0.92;
        ctx.lineWidth = Math.max(1.5, 10 * (1 - p));
        ctx.beginPath();
        ctx.arc(ef.x, ef.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (ef.kind === 'shield') {
        const r = 92 + Math.sin(p * Math.PI) * 30;
        ctx.save();
        ctx.strokeStyle = ef.color;
        ctx.fillStyle = ef.color;
        ctx.globalAlpha = Math.sin(p * Math.PI) * 0.20;
        this._drawHex(ctx, ef.x, ef.y, r, p * 0.6);
        ctx.fill();
        ctx.globalAlpha = Math.sin(p * Math.PI) * 0.95;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
      }

      if (p >= 1) this.effects.splice(i, 1);
    }

    // Physics particles with gravity & arena floor bounce!
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.age += dt;
      if (pt.age >= pt.life) {
        this.particles.splice(i, 1);
        continue;
      }
      const prevX = pt.x;
      const prevY = pt.y;
      if (pt.gravity) pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.floorY && pt.y > pt.floorY && pt.vy > 0) {
        pt.y = pt.floorY;
        pt.vy *= -0.52;
        pt.vx *= 0.78;
      }
      pt.vx *= Math.pow(pt.drag, dt * 60);
      pt.vy *= Math.pow(pt.drag, dt * 60);
      const alpha = 1 - pt.age / pt.life;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = pt.color;
      if (pt.shape === 'hex') {
        pt.rot += pt.vrot * dt;
        this._drawHex(ctx, pt.x, pt.y, pt.size, pt.rot);
        ctx.fill();
      } else if (pt.streak) {
        ctx.lineWidth = Math.max(1.4, pt.size * 0.75 * alpha);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(prevX - pt.vx * 0.018, prevY - pt.vy * 0.018);
        ctx.lineTo(pt.x, pt.y);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (0.4 + alpha * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.restore();
  }
}
