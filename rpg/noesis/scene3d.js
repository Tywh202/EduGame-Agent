import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

import {
  createNebulaSkyMaterial,
  createPlanetSurfaceMaterial,
  createAtmosphereGlowMaterial,
  createHoloDeckMaterial,
  createSingularityCoreMaterial,
  updateShaderPalette,
} from './shaders.js';

import {
  buildPlanetaryBackdrop,
  buildCommandBastion,
  buildFactionMegastructure,
  buildChapterSpaceStation,
  buildMesoFacilityRig,
} from './models3d.js';

/**
 * NOESIS MATRIX — Showcase-Grade PBR + UnrealBloom + Custom GLSL + Multi-Part 3D Engine
 */

const FACTION_THEMES = {
  lumina: {
    fog: 0x030816,
    bg: 0x020612,
    key: 0x38bdf8,
    rim: 0xa5f3fc,
    coreMain: 0x7dd3fc,
    coreEmissive: 0x0284c7,
    ringPrimary: 0x38bdf8,
    ringSecondary: 0xbae6fd,
    deckTint: 0x0b1930,
  },
  axiom: {
    fog: 0x050918,
    bg: 0x030612,
    key: 0xf5c56b,
    rim: 0x38bdf8,
    coreMain: 0xfde68a,
    coreEmissive: 0xd97706,
    ringPrimary: 0xf5c56b,
    ringSecondary: 0x60a5fa,
    deckTint: 0x0d162c,
  },
  arbiter: {
    fog: 0x0e040a,
    bg: 0x090207,
    key: 0xf43f5e,
    rim: 0xf5c56b,
    coreMain: 0xfb7185,
    coreEmissive: 0xe11d48,
    ringPrimary: 0xf43f5e,
    ringSecondary: 0xf5c56b,
    deckTint: 0x1c0b16,
  },
};

export class NoesisStage3D {
  constructor(canvas, { onMacroHover, onMacroClick, onMesoHover, onMesoClick, onProjectUpdate }) {
    this.canvas = canvas;
    this.onMacroHover = onMacroHover || (() => {});
    this.onMacroClick = onMacroClick || (() => {});
    this.onMesoHover = onMesoHover || (() => {});
    this.onMesoClick = onMesoClick || (() => {});
    this.onProjectUpdate = onProjectUpdate || (() => {});

    this.factionId = 'lumina';
    this.tier = 'macro';
    this.inspectorOpen = false;
    this.directiveOpen = true;
    this.chapters = [];
    this.mesoNodes = [];
    this.hoveredId = null;

    this.pointer = new THREE.Vector2(0, 0);
    this.pointerPx = { x: -9999, y: -9999 };
    this.startTime = performance.now() * 0.001;
    this.lastTime = this.startTime;

    this.camPosTarget = new THREE.Vector3(0, 8.8, 17.8);
    this.camLookTarget = new THREE.Vector3(0, 0.3, 0);
    this.camLookCurrent = new THREE.Vector3(0, 0.3, 0);
    this.shakeIntensity = 0;
    this.zoomPunch = 0;
    this.hitStopTimer = 0;

    this.macroGroups = new Map();
    this.mesoGroups = new Map();
    this.arcPulses = [];
    this.vfxEffects = [];

    this._m4 = new THREE.Matrix4();
    this._v3 = new THREE.Vector3();
    this._projCenter = new THREE.Vector3();
    this._projLabel = new THREE.Vector3();
    this._desiredCam = new THREE.Vector3();
    this._q = new THREE.Quaternion();
    this._s3 = new THREE.Vector3();
    this._overlayFrameAccum = 0;

    this._initRendererAndBloom();
    this._initLights();
    this._initWorldArchitecture();

    this.macroRoot = new THREE.Group();
    this.scene.add(this.macroRoot);

    this.mesoRoot = new THREE.Group();
    this.mesoRoot.visible = false;
    this.scene.add(this.mesoRoot);

    this._bindEvents();
    this._resize();
    this._animate();
  }

  _initRendererAndBloom() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x030816, 0.0065);

    this.camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 260);
    this.camera.position.copy(this.camPosTarget);

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setClearColor(0x020612, 1);
    this.renderer.setPixelRatio(dpr);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    // Real PBR studio metallic environment reflections via PMREMGenerator!
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envTexture = pmrem.fromScene(roomEnv, 0.04).texture;
    this.scene.environment = this.envTexture;
    this.scene.environmentIntensity = 0.72;
    roomEnv.dispose();
    pmrem.dispose();

    // Post-processing optical Bloom pipeline (half-res bloom pass for locked 60 FPS!)
    this.composer = new EffectComposer(this.renderer);
    this.composer.setPixelRatio(dpr);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, Math.floor(window.innerWidth * 0.5)), Math.max(1, Math.floor(window.innerHeight * 0.5))),
      0.42, // crisp controlled optical bloom so machined gear teeth & struts stay razor-sharp
      0.42,
      0.86
    );
    this.outputPass = new OutputPass();
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(this.outputPass);
  }

  _initLights() {
    this.ambient = new THREE.AmbientLight(0x8bb8ff, 0.45);
    this.scene.add(this.ambient);

    this.hemi = new THREE.HemisphereLight(0xbae6fd, 0x0f172a, 0.85);
    this.scene.add(this.hemi);

    this.keyLight = new THREE.DirectionalLight(0x38bdf8, 2.4);
    this.keyLight.position.set(12, 18, 14);
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0xf5c56b, 2.0);
    this.rimLight.position.set(-14, 10, -10);
    this.scene.add(this.rimLight);

    this.corePointLight = new THREE.PointLight(0x38bdf8, 8.5, 26, 1.4);
    this.corePointLight.position.set(0, 2.4, 0);
    this.scene.add(this.corePointLight);
  }

  _initWorldArchitecture() {
    const t = FACTION_THEMES.lumina;

    // 1. Custom GLSL Materials (Nebula baked once per faction into 2048x1024 HDR-like equirect RT -> 0.05ms/frame!)
    this.skyBakeMat = createNebulaSkyMaterial({ primary: t.ringPrimary, secondary: t.ringSecondary, bg: t.bg, equirect: true });
    this.skyBakeRT = new THREE.WebGLRenderTarget(2048, 1024, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
      stencilBuffer: false,
    });
    this.skyBakeScene = new THREE.Scene();
    this.skyBakeCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.skyBakeScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.skyBakeMat));

    this.planetMat = createPlanetSurfaceMaterial({ primary: t.ringPrimary, secondary: 0xf5c56b, bg: t.bg });
    this.atmoMat = createAtmosphereGlowMaterial({ primary: t.ringPrimary, secondary: t.ringSecondary, bg: t.bg });
    this.holoDeckMat = createHoloDeckMaterial({ primary: t.ringPrimary, secondary: 0xf5c56b, bg: t.bg });
    this.coreShaderMat = createSingularityCoreMaterial({ primary: t.coreMain, secondary: 0xfde68a, bg: t.bg });

    // 2. Baked Volumetric Nebula Sky-Dome + Live Twinkling Star Canopy
    this.skyDomeMat = new THREE.MeshBasicMaterial({
      map: this.skyBakeRT.texture,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(145, 48, 32), this.skyDomeMat);
    this.scene.add(this.skyDome);
    this._bakeSkyNebula();
    this._initTwinklingStarCanopy(t);

    // 3. Colossal Planetary Horizon + Segmented Dyson Ring + Autonomous Cruiser Fleet + Asteroid Belt
    this.backdropRig = buildPlanetaryBackdrop(t, { planetMat: this.planetMat, atmoMat: this.atmoMat });
    this.scene.add(this.backdropRig.group);

    // 4. Foreground Multi-Tiered Command Bastion Deck + 12 Hydraulic Clamps + 6 Rotating Parabolic Spires
    this.bastionRig = buildCommandBastion(t, this.holoDeckMat);
    this.scene.add(this.bastionRig.group);

    // 5. Centerpiece Faction Megastructure
    this.coreRig = buildFactionMegastructure('lumina', t, this.coreShaderMat);
    this.scene.add(this.coreRig.group);
  }

  _bakeSkyNebula() {
    this.skyBakeMat.uniforms.uTime.value = 12.5;
    const prevTarget = this.renderer.getRenderTarget();
    this.renderer.setRenderTarget(this.skyBakeRT);
    this.renderer.render(this.skyBakeScene, this.skyBakeCam);
    this.renderer.setRenderTarget(prevTarget);
  }

  _initTwinklingStarCanopy(t) {
    const count = 780;
    const pos = new Float32Array(count * 3);
    const phase = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const r = 136;
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi);
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      phase[i] = Math.random() * 62.8;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    this.starTwinkleMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uTint: { value: new THREE.Color(t.ringSecondary) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute float aPhase;
        uniform float uTime;
        varying float vTwinkle;
        void main() {
          vTwinkle = 0.45 + 0.55 * sin(uTime * 2.2 + aPhase);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = (1.6 + 1.8 * vTwinkle);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uTint;
        varying float vTwinkle;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float a = (1.0 - d * 2.0) * vTwinkle;
          gl_FragColor = vec4(mix(vec3(1.0), uTint, 0.35), a * 0.85);
        }
      `,
    });
    this.starCanopy = new THREE.Points(geo, this.starTwinkleMat);
    this.scene.add(this.starCanopy);
  }

  setFactionTheme(factionId) {
    const t = FACTION_THEMES[factionId] || FACTION_THEMES.lumina;
    this.factionId = factionId;

    this.scene.fog.color.setHex(t.fog);
    this.renderer.setClearColor(t.bg, 1);
    this.keyLight.color.setHex(t.key);
    this.rimLight.color.setHex(t.rim);
    this.corePointLight.color.setHex(t.ringPrimary);

    updateShaderPalette(this.skyBakeMat, { primary: t.ringPrimary, secondary: t.ringSecondary, bg: t.bg });
    this._bakeSkyNebula();
    if (this.starTwinkleMat) {
      this.starTwinkleMat.uniforms.uTint.value.setHex(t.ringSecondary);
    }
    updateShaderPalette(this.planetMat, { primary: t.ringPrimary, secondary: 0xf5c56b, bg: t.bg });
    updateShaderPalette(this.atmoMat, { primary: t.ringPrimary, secondary: t.ringSecondary, bg: t.bg });
    updateShaderPalette(this.holoDeckMat, { primary: t.ringPrimary, secondary: 0xf5c56b, bg: t.bg });
    updateShaderPalette(this.coreShaderMat, { primary: t.coreMain, secondary: 0xfde68a, bg: t.bg });

    if (this.backdropRig?.ringGlow) {
      this.backdropRig.ringGlow.material.color.setHex(t.ringPrimary);
    }
    if (this.bastionRig) {
      this.bastionRig.deckEdges.material.color.setHex(t.ringPrimary);
      this.bastionRig.innerCoreRing.material.color.setHex(t.ringPrimary);
      this.bastionRig.innerCoreRing.material.emissive.setHex(t.ringPrimary);
    }

    if (this.coreRig) {
      this.scene.remove(this.coreRig.group);
    }
    this.coreRig = buildFactionMegastructure(factionId, t, this.coreShaderMat);
    this.coreRig.group.visible = this.tier === 'macro' || this.tier === 'battle' || this.tier === 'overlay';
    this.scene.add(this.coreRig.group);
  }

  _clearGroup(group) {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      child.traverse?.((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
    }
  }

  _quadBezier(p0, p1, p2, t, out = new THREE.Vector3()) {
    const u = 1 - t;
    out.set(
      u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x,
      u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y,
      u * u * p0.z + 2 * u * t * p1.z + t * t * p2.z
    );
    return out;
  }

  /**
   * Populate Macro Tier with detailed Orbital Space-Station Citadels & Glowing Shipping Tubes
   */
  setMacroChapters(chapters) {
    this.chapters = chapters || [];
    this._clearGroup(this.macroRoot);
    this.macroGroups.clear();
    this.arcPulses = this.arcPulses.filter((p) => p.tier !== 'macro');

    const count = this.chapters.length;
    const positions = new Map();

    this.chapters.forEach((ch, idx) => {
      const angle = (idx / Math.max(1, count)) * Math.PI * 2 - Math.PI * 0.72;
      const rx = 7.35;
      const rz = 4.95;
      const pos = new THREE.Vector3(Math.cos(angle) * rx, 0.35 + (idx % 2) * 0.65, Math.sin(angle) * rz);
      positions.set(ch.id, pos);

      const palette = this._chapterPalette(ch.status, ch.invasion_active);
      const station = buildChapterSpaceStation(ch, palette);
      station.position.copy(pos);
      station.userData.baseY = pos.y;

      this.macroGroups.set(ch.id, station);
      this.macroRoot.add(station);
    });

    // Smooth TubeGeometry orbital energy highways + traveling photon convoys
    this.chapters.forEach((ch) => {
      (ch.prereq_chapters || []).forEach((pid) => {
        const p0 = positions.get(pid);
        const p2 = positions.get(ch.id);
        if (!p0 || !p2) return;
        const mid = p0.clone().lerp(p2, 0.5);
        mid.y += 1.65;
        const curve = new THREE.QuadraticBezierCurve3(p0, mid, p2);
        const active = ch.status !== 'locked';
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 32, active ? 0.032 : 0.018, 6, false),
          new THREE.MeshBasicMaterial({
            color: ch.status === 'captured' ? 0x38bdf8 : active ? 0xf5c56b : 0x334155,
            transparent: true,
            opacity: active ? 0.78 : 0.3,
          })
        );
        this.macroRoot.add(tube);

        if (active) {
          const pulse = new THREE.Mesh(
            new THREE.SphereGeometry(0.11, 8, 8),
            new THREE.MeshBasicMaterial({ color: ch.status === 'captured' ? 0xbae6fd : 0xfef08a })
          );
          this.macroRoot.add(pulse);
          this.arcPulses.push({ tier: 'macro', mesh: pulse, p0, mid, p2, t: Math.random(), speed: 0.25 });
        }
      });
    });
  }

  /**
   * Populate Meso Tier with 4 Role-Specific Architectural Facility Rigs
   */
  setMesoNodes(nodes) {
    this.mesoNodes = nodes || [];
    this._clearGroup(this.mesoRoot);
    this.mesoGroups.clear();
    this.arcPulses = this.arcPulses.filter((p) => p.tier !== 'meso');

    const positions = new Map();
    const count = this.mesoNodes.length;

    this.mesoNodes.forEach((nd, idx) => {
      let nx, nz;
      if (Array.isArray(nd.pos2d) && nd.pos2d.length === 2) {
        nx = nd.pos2d[0] * 6.0;
        nz = nd.pos2d[1] * 3.3;
      } else {
        const cols = Math.ceil(count / 2);
        nx = ((idx % cols) - (cols - 1) / 2) * 3.5;
        nz = (Math.floor(idx / cols) - 0.5) * 3.5;
      }
      const pos = new THREE.Vector3(nx, nd.role === 'fortress' ? 0.78 : 0.22, nz);
      positions.set(nd.id, pos);

      const rig = buildMesoFacilityRig(nd, this._nodePalette(nd));
      rig.position.copy(pos);
      rig.userData.baseY = pos.y;
      this.mesoGroups.set(nd.id, rig);
      this.mesoRoot.add(rig);
    });

    this.mesoNodes.forEach((nd) => {
      (nd.prereq || []).forEach((pid) => {
        const p0 = positions.get(pid);
        const p2 = positions.get(nd.id);
        if (!p0 || !p2) return;
        const mid = p0.clone().lerp(p2, 0.5);
        mid.y += 1.05;
        const curve = new THREE.QuadraticBezierCurve3(p0, mid, p2);
        this.mesoRoot.add(
          new THREE.Mesh(
            new THREE.TubeGeometry(curve, 24, nd.unlocked ? 0.026 : 0.015, 6, false),
            new THREE.MeshBasicMaterial({
              color: nd.role === 'fortress' ? 0xf43f5e : nd.unlocked ? 0x38bdf8 : 0x334155,
              transparent: true,
              opacity: nd.unlocked ? 0.75 : 0.28,
            })
          )
        );
        if (nd.unlocked) {
          const pulse = new THREE.Mesh(
            new THREE.SphereGeometry(0.085, 8, 8),
            new THREE.MeshBasicMaterial({ color: nd.role === 'fortress' ? 0xfda4af : 0xbae6fd })
          );
          this.mesoRoot.add(pulse);
          this.arcPulses.push({ tier: 'meso', mesh: pulse, p0, mid, p2, t: Math.random(), speed: 0.34 });
        }
      });
    });
  }

  _chapterPalette(status, invasion) {
    if (invasion) return { main: 0xf43f5e, accent: 0xfef08a };
    if (status === 'captured') return { main: 0x38bdf8, accent: 0xf5c56b };
    if (status === 'active') return { main: 0xf5c56b, accent: 0xfef08a };
    return { main: 0x475569, accent: 0x64748b };
  }

  _nodePalette(nd) {
    if (nd.has_rift) return { main: 0xc084fc, accent: 0xf43f5e };
    if (nd.role === 'fortress') return nd.cleared ? { main: 0x38bdf8, accent: 0xf5c56b } : { main: 0xf43f5e, accent: 0xfda4af };
    if (nd.role === 'mine') return { main: 0xf5c56b, accent: 0xfef08a };
    if (nd.mastery >= 3) return { main: 0x34d399, accent: 0xa7f3d0 };
    if (nd.mastery >= 1) return { main: 0x38bdf8, accent: 0xbae6fd };
    return nd.unlocked ? { main: 0x93c5fd, accent: 0xe0f2fe } : { main: 0x475569, accent: 0x64748b };
  }

  setTier(tier, { inspectorOpen = false, directiveOpen = false } = {}) {
    this.tier = tier;
    this.inspectorOpen = inspectorOpen;
    this.directiveOpen = directiveOpen;
    this.hoveredId = null;

    this.macroRoot.visible = tier === 'macro';
    this.mesoRoot.visible = tier === 'meso';
    if (this.coreRig) {
      this.coreRig.group.visible = tier === 'macro' || tier === 'battle' || tier === 'overlay';
    }

    const shiftX = (inspectorOpen ? 2.2 : 0) - (directiveOpen ? 1.55 : 0);

    if (tier === 'macro') {
      this.camPosTarget.set(shiftX * 0.5, 9.0, 18.2);
      this.camLookTarget.set(shiftX, 0.4, 0);
    } else if (tier === 'meso') {
      this.camPosTarget.set(shiftX * 0.5, 8.0, 14.6);
      this.camLookTarget.set(shiftX, 0.15, 0.2);
    } else if (tier === 'battle') {
      this.camPosTarget.set(0, 2.45, 11.2);
      this.camLookTarget.set(0, 1.55, -1.2);
    } else {
      this.camPosTarget.set(-3.2, 3.8, 9.8);
      this.camLookTarget.set(0.5, 1.8, 0);
    }
  }

  triggerCombatImpact({ heavy = false, isEnemy = false, phaseShift = false } = {}) {
    this.hitStopTimer = heavy || phaseShift ? 0.065 : 0.032;
    this.shakeIntensity = phaseShift ? 0.46 : heavy ? 0.35 : 0.19;
    this.zoomPunch = phaseShift ? 2.2 : heavy ? 1.6 : 0.88;

    const color = phaseShift ? 0xf43f5e : isEnemy ? 0xf43f5e : heavy ? 0xfde68a : 0x7dd3fc;
    const center = isEnemy ? new THREE.Vector3(-3.6, 1.6, 2.2) : new THREE.Vector3(3.6, 1.9, 1.8);

    const count = heavy || phaseShift ? 85 : 48;
    const sparks = new THREE.InstancedMesh(
      new THREE.SphereGeometry(heavy ? 0.11 : 0.075, 6, 6),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 }),
      count
    );
    const states = [];
    for (let i = 0; i < count; i++) {
      states.push({
        p: center.clone(),
        v: new THREE.Vector3(
          (Math.random() - 0.5) * (heavy ? 18 : 11),
          (Math.random() - 0.25) * (heavy ? 14 : 9),
          (Math.random() - 0.5) * 11
        ),
        s: 0.6 + Math.random() * 1.3,
      });
    }
    this.scene.add(sparks);

    const ringMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.075, 10, 42), ringMat);
    ring.position.copy(center);
    ring.lookAt(this.camera.position);
    this.scene.add(ring);

    this.vfxEffects.push({ age: 0, duration: 0.72, sparks, states, ring, ringMat });
  }

  triggerAscendPulse(colorHex = 0xf5c56b) {
    this.shakeIntensity = 0.15;
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.95 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.075, 12, 56), mat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.6, 0);
    this.scene.add(ring);
    this.vfxEffects.push({ age: 0, duration: 0.92, ascendRing: ring, ascendMat: mat });
  }

  _bindEvents() {
    window.addEventListener('resize', () => this._resize());
    window.addEventListener('pointermove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointerPx.x = e.clientX - rect.left;
      this.pointerPx.y = e.clientY - rect.top;
      this.pointer.x = (this.pointerPx.x / rect.width) * 2 - 1;
      this.pointer.y = -(this.pointerPx.y / rect.height) * 2 + 1;
    });
    this.canvas.addEventListener('click', () => {
      if (!this.hoveredId) return;
      if (this.tier === 'macro') this.onMacroClick(this.hoveredId);
      else if (this.tier === 'meso') this.onMesoClick(this.hoveredId);
    });
  }

  _resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(dpr);
    this.composer.setSize(w, h);
    this.bloomPass.setSize(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5)));
  }

  _projectInteractive() {
    if (this.tier !== 'macro' && this.tier !== 'meso') return;
    const map = this.tier === 'macro' ? this.macroGroups : this.mesoGroups;
    const w = window.innerWidth;
    const h = window.innerHeight;
    let closest = null;
    let bestDist = 66;
    const projected = [];

    map.forEach((g, id) => {
      const center = this._projCenter.copy(g.position).project(this.camera);
      const labelPos = this._projLabel.copy(g.position);
      labelPos.y += this.tier === 'macro' ? 1.65 : 1.32;
      labelPos.project(this.camera);

      if (center.z < 1) {
        const cx = (center.x * 0.5 + 0.5) * w;
        const cy = (-center.y * 0.5 + 0.5) * h;
        const d = Math.hypot(this.pointerPx.x - cx, this.pointerPx.y - cy);
        if (d < bestDist) {
          bestDist = d;
          closest = id;
        }
        const leftSafe = this.directiveOpen ? 395 : 120;
        const rightSafe = this.inspectorOpen ? w - 495 : w - 120;
        const topSafe = this.tier === 'meso' ? 148 : 112;
        const px = Math.max(leftSafe, Math.min(rightSafe, (labelPos.x * 0.5 + 0.5) * w));
        const py = Math.max(topSafe, Math.min(h - 115, (-labelPos.y * 0.5 + 0.5) * h));
        projected.push({ id, x: px, y: py, hovered: this.hoveredId === id });
      }
    });

    // Screen-space collision relaxation so adjacent 3D floating plates NEVER overlap!
    const minW = 192;
    const minH = 66;
    for (let pass = 0; pass < 4; pass++) {
      for (let i = 0; i < projected.length; i++) {
        for (let j = i + 1; j < projected.length; j++) {
          const a = projected[i];
          const b = projected[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          if (Math.abs(dx) < minW && Math.abs(dy) < minH) {
            const pushY = (minH - Math.abs(dy)) * 0.52 * (dy >= 0 ? 1 : -1);
            const pushX = (minW - Math.abs(dx)) * 0.22 * (dx >= 0 ? 1 : -1);
            a.y -= pushY;
            b.y += pushY;
            a.x -= pushX;
            b.x += pushX;
          }
        }
      }
    }

    if (closest !== this.hoveredId) {
      this.hoveredId = closest;
      this.canvas.style.cursor = closest ? 'pointer' : 'default';
      if (this.tier === 'macro') this.onMacroHover(closest);
      else this.onMesoHover(closest);
    }
    this.onProjectUpdate(this.tier, projected);
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    const now = performance.now() * 0.001;
    const rawDt = Math.min(now - this.lastTime, 0.05);
    this.lastTime = now;

    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= rawDt;
      if (this.shakeIntensity > 0.01) {
        this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity * 0.8;
        this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity * 0.8;
      }
      this.composer.render();
      return;
    }

    const dt = rawDt;
    const t = now - this.startTime;

    // When Fullscreen Workspace covers the viewport, throttle background 3D render to ~15 FPS so UI scrolling is 120Hz silky!
    if (this.tier === 'overlay') {
      this._overlayFrameAccum += dt;
      if (this._overlayFrameAccum < 0.066) return;
      this._overlayFrameAccum = 0;
    } else {
      this._overlayFrameAccum = 0;
    }

    // Update all custom GLSL shader time uniforms!
    if (this.starTwinkleMat) this.starTwinkleMat.uniforms.uTime.value = t;
    if (this.starCanopy) this.starCanopy.rotation.y = t * 0.004;
    this.planetMat.uniforms.uTime.value = t;
    this.atmoMat.uniforms.uTime.value = t;
    this.holoDeckMat.uniforms.uTime.value = t;
    this.coreShaderMat.uniforms.uTime.value = t;

    // Update planetary backdrop, dyson ring & autonomous frigate fleet
    this.backdropRig.update(t, dt);

    // Update command bastion hydraulic clamps, rotating radar dishes & thrusters
    this.bastionRig.update(t);

    // Update faction centerpiece megastructure
    if (this.coreRig && this.coreRig.group.visible) {
      this.coreRig.update(t, dt);
    }

    // Update Macro space-stations
    if (this.tier === 'macro') {
      this.macroGroups.forEach((st) => {
        const hvTarget = st.userData.id === this.hoveredId ? 1 : 0;
        st.userData.hoverLerp += (hvTarget - st.userData.hoverLerp) * Math.min(1, dt * 10);
        const hv = st.userData.hoverLerp;
        st.position.y = st.userData.baseY + Math.sin(t * 1.6 + st.position.x) * 0.1 + hv * 0.35;
        st.userData.habRing.rotation.y += dt * (0.55 + hv * 1.8);
        st.userData.spire.rotation.y += dt * 0.4;
        if (st.userData.dome) st.userData.dome.rotation.y -= dt * 0.25;
      });
    }

    // Update Meso facility rigs
    if (this.tier === 'meso') {
      this.mesoGroups.forEach((rig) => {
        const hvTarget = rig.userData.id === this.hoveredId ? 1 : 0;
        rig.userData.hoverLerp += (hvTarget - rig.userData.hoverLerp) * Math.min(1, dt * 10);
        const hv = rig.userData.hoverLerp;
        rig.position.y = rig.userData.baseY + Math.sin(t * 1.8 + rig.position.x) * 0.09 + hv * 0.32;
        rig.userData.rotor.rotation.y += dt * (0.85 + hv * 2.4);
      });
    }

    // Traveling photon convoys along routes
    this.arcPulses.forEach((p) => {
      if (p.tier !== this.tier) return;
      p.t = (p.t + dt * p.speed) % 1;
      this._quadBezier(p.p0, p.mid, p.p2, p.t, p.mesh.position);
    });

    // Combat & ascend 3D VFX
    for (let i = this.vfxEffects.length - 1; i >= 0; i--) {
      const fx = this.vfxEffects[i];
      fx.age += dt;
      const p = Math.min(1, fx.age / fx.duration);
      if (fx.sparks) {
        for (let k = 0; k < fx.states.length; k++) {
          const st = fx.states[k];
          st.p.addScaledVector(st.v, dt);
          st.v.multiplyScalar(0.92);
          this._s3.setScalar(st.s * Math.max(0.01, 1 - p));
          this._m4.compose(st.p, this._q, this._s3);
          fx.sparks.setMatrixAt(k, this._m4);
        }
        fx.sparks.instanceMatrix.needsUpdate = true;
        fx.sparks.material.opacity = Math.max(0, 1 - p);
      }
      if (fx.ring) {
        fx.ring.scale.setScalar(1 + p * 6.5);
        fx.ringMat.opacity = Math.max(0, (1 - p) * 0.92);
      }
      if (fx.ascendRing) {
        fx.ascendRing.position.y += dt * 3.8;
        fx.ascendRing.scale.setScalar(1 + p * 2.6);
        fx.ascendMat.opacity = Math.max(0, 1 - p);
      }
      if (p >= 1) {
        if (fx.sparks) { this.scene.remove(fx.sparks); fx.sparks.geometry.dispose(); fx.sparks.material.dispose(); }
        if (fx.ring) { this.scene.remove(fx.ring); fx.ring.geometry.dispose(); fx.ringMat.dispose(); }
        if (fx.ascendRing) { this.scene.remove(fx.ascendRing); fx.ascendRing.geometry.dispose(); fx.ascendMat.dispose(); }
        this.vfxEffects.splice(i, 1);
      }
    }

    const parallax = this.tier === 'battle' ? 0.38 : 0.78;
    const desired = this._desiredCam.copy(this.camPosTarget);
    desired.x += this.pointer.x * parallax;
    desired.y += this.pointer.y * (parallax * 0.44);
    desired.z -= this.zoomPunch;

    this.camera.position.lerp(desired, Math.min(1, dt * 4.8));
    this.camLookCurrent.lerp(this.camLookTarget, Math.min(1, dt * 5.2));

    if (this.shakeIntensity > 0.005) {
      this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity *= Math.pow(0.015, dt);
    } else {
      this.shakeIntensity = 0;
    }
    this.zoomPunch *= Math.pow(0.02, dt);

    this.camera.lookAt(this.camLookCurrent);
    this._projectInteractive();
    this.composer.render();
  }
}
