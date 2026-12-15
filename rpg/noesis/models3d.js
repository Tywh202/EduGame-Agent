import * as THREE from 'three';

/**
 * NOESIS MATRIX — Showcase-Grade Multi-Part 3D Procedural Architecture & Megastructures
 * Built with full Three.js (ExtrudeGeometry, LatheGeometry, TubeGeometry, InstancedMesh, PBR Materials).
 */

function makeMaterials(theme) {
  const hullDark = new THREE.MeshStandardMaterial({
    color: theme.deckTint,
    metalness: 0.86,
    roughness: 0.26,
  });
  const hullMid = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.82,
    roughness: 0.3,
  });
  const chrome = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.94,
    roughness: 0.14,
  });
  const goldBrass = new THREE.MeshStandardMaterial({
    color: 0xf5c56b,
    metalness: 0.9,
    roughness: 0.2,
    emissive: 0x4a2c06,
    emissiveIntensity: 0.35,
  });
  const accentEmissive = new THREE.MeshStandardMaterial({
    color: theme.ringPrimary,
    emissive: theme.ringPrimary,
    emissiveIntensity: 1.45,
    metalness: 0.2,
    roughness: 0.15,
  });
  const secondaryEmissive = new THREE.MeshStandardMaterial({
    color: theme.ringSecondary,
    emissive: theme.ringSecondary,
    emissiveIntensity: 1.25,
    metalness: 0.2,
    roughness: 0.2,
  });
  const crystalGlass = new THREE.MeshPhysicalMaterial({
    color: theme.coreMain,
    emissive: theme.coreEmissive,
    emissiveIntensity: 0.55,
    metalness: 0.08,
    roughness: 0.08,
    transmission: 0.62,
    ior: 1.48,
    transparent: true,
    opacity: 0.9,
  });

  return { hullDark, hullMid, chrome, goldBrass, accentEmissive, secondaryEmissive, crystalGlass };
}

/**
 * 1. Deep-Space Planetary Horizon + Segmented Dyson Orbital Ring + Autonomous Cruiser Fleet + Asteroid Belt
 */
export function buildPlanetaryBackdrop(theme, { planetMat, atmoMat }) {
  const root = new THREE.Group();
  const mats = makeMaterials(theme);

  // Colossal low-orbit cyber-ecumenopolis planet on the horizon
  const planetGroup = new THREE.Group();
  planetGroup.position.set(-19, -24, -58);
  root.add(planetGroup);

  const planetMesh = new THREE.Mesh(new THREE.SphereGeometry(34, 96, 64), planetMat);
  planetMesh.rotation.z = -0.22;
  planetGroup.add(planetMesh);

  const atmoMesh = new THREE.Mesh(new THREE.SphereGeometry(35.8, 72, 48), atmoMat);
  planetGroup.add(atmoMesh);

  // Colossal Segmented Orbital Dyson Ring wrapping the planet
  const dysonGroup = new THREE.Group();
  dysonGroup.rotation.set(0.46, 0.22, -0.32);
  planetGroup.add(dysonGroup);

  const ringInner = new THREE.Mesh(new THREE.TorusGeometry(46.5, 0.28, 12, 160), mats.hullMid);
  const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(49.2, 0.36, 12, 160), mats.hullDark);
  const ringGlow = new THREE.Mesh(
    new THREE.TorusGeometry(47.85, 0.11, 8, 160),
    new THREE.MeshBasicMaterial({ color: theme.ringPrimary })
  );
  ringInner.rotation.x = Math.PI / 2;
  ringOuter.rotation.x = Math.PI / 2;
  ringGlow.rotation.x = Math.PI / 2;
  dysonGroup.add(ringInner, ringOuter, ringGlow);

  // 96 Instanced structural trusses & illuminated habitats along the Dyson ring
  const segCount = 96;
  const trussIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.65, 0.42, 3.1), mats.chrome, segCount);
  const beaconIM = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.18, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0xfde68a }),
    segCount / 2
  );
  const m4 = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scl = new THREE.Vector3(1, 1, 1);
  const euler = new THREE.Euler();

  for (let i = 0; i < segCount; i++) {
    const a = (i / segCount) * Math.PI * 2;
    const r = 47.85;
    pos.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    euler.set(0, -a + Math.PI / 2, 0);
    quat.setFromEuler(euler);
    scl.set(i % 4 === 0 ? 1.8 : 1, i % 4 === 0 ? 1.9 : 1, 1);
    m4.compose(pos, quat, scl);
    trussIM.setMatrixAt(i, m4);

    if (i % 2 === 0) {
      pos.set(Math.cos(a) * 49.5, 0.35, Math.sin(a) * 49.5);
      scl.setScalar(1);
      m4.compose(pos, quat, scl);
      beaconIM.setMatrixAt(i / 2, m4);
    }
  }
  trussIM.instanceMatrix.needsUpdate = true;
  beaconIM.instanceMatrix.needsUpdate = true;
  dysonGroup.add(trussIM, beaconIM);

  // Secondary Distant Moon with subtle orbital ring on upper-right sky
  const moonGroup = new THREE.Group();
  moonGroup.position.set(34, 16, -68);
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(5.6, 48, 32),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78, metalness: 0.25 })
  );
  const moonRing = new THREE.Mesh(
    new THREE.RingGeometry(7.4, 9.6, 72),
    new THREE.MeshBasicMaterial({
      color: theme.ringSecondary,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
    })
  );
  moonRing.rotation.set(1.15, 0.3, -0.4);
  moonGroup.add(moon, moonRing);
  root.add(moonGroup);

  // Mid-ground Floating Crystalline & Basalt Asteroid Belt (150 instanced rocks)
  const rockCount = 150;
  const rockIM = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(0.32, 0),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.55, roughness: 0.55 }),
    rockCount
  );
  for (let i = 0; i < rockCount; i++) {
    const a = (i / rockCount) * Math.PI * 2 + Math.random() * 0.2;
    const rad = 22 + Math.random() * 20;
    pos.set(Math.cos(a) * rad, (Math.random() - 0.5) * 6 - 3.5, Math.sin(a) * rad - 8);
    euler.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    quat.setFromEuler(euler);
    const s = 0.45 + Math.random() * 1.65;
    scl.set(s, s * 0.72, s * 1.15);
    m4.compose(pos, quat, scl);
    rockIM.setMatrixAt(i, m4);
  }
  rockIM.instanceMatrix.needsUpdate = true;
  root.add(rockIM);

  // Autonomous Cruising Star-Frigate Fleet (10 multi-part wedge cruisers gliding along orbital lanes!)
  const fleet = [];
  const hullShape = new THREE.ConeGeometry(0.24, 1.35, 4);
  hullShape.rotateX(Math.PI / 2);

  for (let i = 0; i < 10; i++) {
    const ship = new THREE.Group();
    const fuselage = new THREE.Mesh(hullShape, mats.chrome);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.04, 0.42), mats.hullDark);
    wing.position.z = 0.18;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.36), mats.goldBrass);
    bridge.position.set(0, 0.11, 0.1);
    const thruster = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.65, 8),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? theme.ringPrimary : 0xf5c56b, transparent: true, opacity: 0.85 })
    );
    thruster.rotation.x = -Math.PI / 2;
    thruster.position.z = 0.92;
    ship.add(fuselage, wing, bridge, thruster);

    const laneRadius = 18.5 + (i % 3) * 5.2;
    const laneY = -1.2 + (i % 4) * 2.1;
    const speed = (i % 2 === 0 ? 1 : -1) * (0.045 + (i % 3) * 0.015);
    ship.scale.setScalar(0.75 + (i % 3) * 0.22);
    root.add(ship);
    fleet.push({ mesh: ship, angle: (i / 10) * Math.PI * 2, radius: laneRadius, y: laneY, speed });
  }

  return {
    group: root,
    ringGlow,
    update(t, dt) {
      planetMesh.rotation.y = t * 0.018;
      dysonGroup.rotation.z = -0.32 + Math.sin(t * 0.08) * 0.02;
      dysonGroup.children[0].rotation.z = t * 0.025;
      rockIM.rotation.y = t * 0.012;

      fleet.forEach((f) => {
        f.angle += dt * f.speed;
        const x = Math.cos(f.angle) * f.radius;
        const z = Math.sin(f.angle) * f.radius - 6;
        f.mesh.position.set(x, f.y + Math.sin(t * 1.4 + f.angle) * 0.18, z);
        const tangentX = -Math.sin(f.angle) * Math.sign(f.speed);
        const tangentZ = Math.cos(f.angle) * Math.sign(f.speed);
        f.mesh.lookAt(x + tangentX, f.mesh.position.y, z + tangentZ);
      });
    },
  };
}

/**
 * 2. Foreground Orbital Command Bastion Platform (Beveled Superstructure + Reactor Pit + 12 Hydraulic Clamps + 6 Sensor Spires)
 */
export function buildCommandBastion(theme, holoDeckMat) {
  const group = new THREE.Group();
  group.position.y = -1.85;
  const mats = makeMaterials(theme);

  // Main stepped 12-sided armored superstructure
  const upperDeck = new THREE.Mesh(new THREE.CylinderGeometry(10.2, 10.9, 0.42, 12), mats.hullDark);
  upperDeck.position.y = -0.24;
  group.add(upperDeck);

  // Crisp technical edge highlights on upper deck
  const deckEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(upperDeck.geometry),
    new THREE.LineBasicMaterial({ color: theme.ringPrimary, transparent: true, opacity: 0.38 })
  );
  deckEdges.position.copy(upperDeck.position);
  group.add(deckEdges);

  const midHull = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 9.4, 0.65, 12), mats.hullMid);
  midHull.position.y = -0.78;
  group.add(midHull);

  const lowerKeel = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 3.2, 1.6, 8), mats.hullDark);
  lowerKeel.position.y = -1.9;
  group.add(lowerKeel);

  // Recessed Glowing Reactor Pit Ring & 12 Cooling Fins
  const pitRim = new THREE.Mesh(new THREE.TorusGeometry(9.85, 0.09, 12, 72), mats.goldBrass);
  pitRim.rotation.x = Math.PI / 2;
  pitRim.position.y = 0.01;
  group.add(pitRim);

  const innerCoreRing = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.08, 12, 64), mats.accentEmissive);
  innerCoreRing.rotation.x = Math.PI / 2;
  innerCoreRing.position.y = 0.02;
  group.add(innerCoreRing);

  // Custom GLSL Hexagonal Holo-Deck surface
  const holoMesh = new THREE.Mesh(new THREE.PlaneGeometry(20.4, 20.4), holoDeckMat);
  holoMesh.rotation.x = -Math.PI / 2;
  holoMesh.position.y = 0.04;
  group.add(holoMesh);

  // 12 Articulated Hydraulic Docking Clamps around perimeter
  const clamps = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const clamp = new THREE.Group();
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.52, 1.15), mats.hullMid);
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.92), mats.chrome);
    jaw.position.set(0, 0.28, -0.25);
    jaw.rotation.x = 0.24;
    const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.75, 8), mats.goldBrass);
    piston.rotation.x = Math.PI / 3;
    piston.position.set(0, -0.05, -0.35);
    const tipLight = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.07, 0.09),
      i % 2 === 0 ? mats.accentEmissive : mats.secondaryEmissive
    );
    tipLight.position.set(0, 0.38, -0.68);

    clamp.add(housing, jaw, piston, tipLight);
    clamp.position.set(Math.cos(a) * 10.85, -0.15, Math.sin(a) * 10.85);
    clamp.lookAt(0, -0.15, 0);
    group.add(clamp);
    clamps.push({ jaw, phase: i * 0.5 });
  }

  // 6 Towering Perimeter Sensor & Shield Spires with Rotating Parabolic Dishes
  const dishes = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const spire = new THREE.Group();

    const colL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.6, 0.48), mats.hullDark);
    colL.position.x = -0.22;
    const colR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.1, 0.48), mats.hullMid);
    colR.position.x = 0.22;
    const glowStrip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.8, 0.52), mats.accentEmissive);

    // Parabolic dish assembly at top
    const dishMount = new THREE.Group();
    dishMount.position.set(0, 2.05, 0);
    const dish = new THREE.Mesh(
      new THREE.LatheGeometry(
        [new THREE.Vector2(0.02, 0), new THREE.Vector2(0.28, 0.08), new THREE.Vector2(0.52, 0.26)],
        16
      ),
      mats.chrome
    );
    dish.rotation.x = Math.PI * 0.35;
    const feedHorn = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.38, 8), mats.goldBrass);
    feedHorn.rotation.x = Math.PI * 0.35;
    feedHorn.position.set(0, 0.14, 0.18);
    dishMount.add(dish, feedHorn);

    // Under-slung ion stabilizer thruster plume
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 0.35, 10), mats.chrome);
    nozzle.position.y = -2.0;
    const plume = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 1.35, 12),
      new THREE.MeshBasicMaterial({ color: theme.ringPrimary, transparent: true, opacity: 0.58 })
    );
    plume.rotation.x = Math.PI;
    plume.position.y = -2.85;

    spire.add(colL, colR, glowStrip, dishMount, nozzle, plume);
    spire.position.set(Math.cos(a) * 13.4, 0.85, Math.sin(a) * 13.4);
    spire.lookAt(0, 0.85, 0);
    group.add(spire);
    dishes.push({ dishMount, plume, offset: i });
  }

  return {
    group,
    deckEdges,
    innerCoreRing,
    update(t) {
      clamps.forEach((c) => {
        c.jaw.rotation.x = 0.22 + Math.sin(t * 1.4 + c.phase) * 0.05;
      });
      dishes.forEach((d) => {
        d.dishMount.rotation.y = Math.sin(t * 0.7 + d.offset) * 0.85;
        d.plume.scale.y = 0.88 + Math.sin(t * 9.0 + d.offset * 2.1) * 0.14;
      });
    },
  };
}

/**
 * 3. Three Distinct Showcase Faction Megastructures (Lumina / Axiom / Arbiter)
 */
export function buildFactionMegastructure(factionId, theme, coreShaderMat) {
  const root = new THREE.Group();
  root.position.set(0, 2.35, 0);
  const mats = makeMaterials(theme);

  const anim = { rings: [], wings: [], pistons: [], satellites: [], coreMesh: null, cage: null };

  // Inner shader-driven plasma/singularity heart
  const coreSphere = new THREE.Mesh(new THREE.SphereGeometry(0.76, 48, 32), coreShaderMat);
  root.add(coreSphere);
  anim.coreMesh = coreSphere;

  if (factionId === 'lumina') {
    // === LUMINA: Chrono-Prism Reliquary + 8 Articulated Seraphic Wing-Blades + Recon Probes ===
    const lathePts = [
      new THREE.Vector2(0.01, -1.65),
      new THREE.Vector2(0.55, -0.85),
      new THREE.Vector2(0.96, 0.0),
      new THREE.Vector2(0.55, 0.85),
      new THREE.Vector2(0.01, 1.65),
    ];
    const crystalShell = new THREE.Mesh(new THREE.LatheGeometry(lathePts, 6), mats.crystalGlass);
    const crystalWire = new THREE.LineSegments(
      new THREE.EdgesGeometry(crystalShell.geometry),
      new THREE.LineBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.75 })
    );
    root.add(crystalShell, crystalWire);
    anim.cage = crystalShell;

    // 8 Articulated Swept Wing-Fins using ExtrudeGeometry
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, -0.75);
    wingShape.lineTo(0.48, -0.25);
    wingShape.lineTo(0.85, 0.95);
    wingShape.lineTo(0.28, 1.35);
    wingShape.lineTo(0, 0.45);
    wingShape.closePath();
    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
    });

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const pivot = new THREE.Group();
      pivot.rotation.y = a;

      const wingHolder = new THREE.Group();
      wingHolder.position.set(1.38, 0, 0);
      const blade = new THREE.Mesh(wingGeo, i % 2 === 0 ? mats.chrome : mats.crystalGlass);
      const vein = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.45, 0.09), mats.accentEmissive);
      vein.position.set(0.32, 0.35, 0.03);
      vein.rotation.z = -0.26;
      wingHolder.add(blade, vein);

      pivot.add(wingHolder);
      root.add(pivot);
      anim.wings.push({ holder: wingHolder, idx: i });
    }

    // Precision Vernier Gimbal Rings with 48 instanced degree ticks
    addGearedRing(root, anim, { r: 2.45, tube: 0.045, teeth: 48, mat: mats.accentEmissive, toothMat: mats.goldBrass, tiltX: 0.36, tiltZ: 0.18, speed: 0.42 });
    addGearedRing(root, anim, { r: 3.25, tube: 0.032, teeth: 36, mat: mats.chrome, toothMat: mats.accentEmissive, tiltX: -0.52, tiltZ: 0.38, speed: -0.28 });
  } else if (factionId === 'axiom') {
    // === AXIOM: Grand Celestial Armillary Engine + 4D Tesseract Hypercube + Geared Brass Rings ===
    const tesseract = buildTesseractFrame(1.45, 0.82, mats.goldBrass, mats.accentEmissive);
    root.add(tesseract);
    anim.cage = tesseract;

    addGearedRing(root, anim, { r: 1.98, tube: 0.058, teeth: 48, mat: mats.goldBrass, toothMat: mats.chrome, tiltX: 0.52, tiltZ: 0.22, speed: 0.5 });
    addGearedRing(root, anim, { r: 2.58, tube: 0.044, teeth: 60, mat: mats.chrome, toothMat: mats.goldBrass, tiltX: -0.68, tiltZ: 0.52, speed: -0.35 });
    addGearedRing(root, anim, { r: 3.18, tube: 0.038, teeth: 72, mat: mats.goldBrass, toothMat: mats.secondaryEmissive, tiltX: 0.22, tiltZ: -0.48, speed: 0.24 });
    addGearedRing(root, anim, { r: 3.72, tube: 0.025, teeth: 36, mat: mats.secondaryEmissive, toothMat: mats.goldBrass, tiltX: 1.15, tiltZ: 0.1, speed: -0.18 });
  } else {
    // === ARBITER: Aegis Singularity Containment Reactor + 6 Magnetic Ribs + Pumping Hydraulic Pistons ===
    // Relativistic Accretion Disk
    const disk = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.85, 64),
      new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide,
      })
    );
    disk.rotation.x = 1.28;
    root.add(disk);
    anim.cage = disk;

    // 6 Curved Armored Magnetic Containment Ribs + Reciprocating Pistons
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const ribGroup = new THREE.Group();
      ribGroup.rotation.y = a;

      const cArc = new THREE.Mesh(
        new THREE.TorusGeometry(2.05, 0.11, 10, 36, Math.PI * 0.72),
        mats.hullDark
      );
      cArc.rotation.z = -Math.PI * 0.36;
      const arcTrim = new THREE.Mesh(
        new THREE.TorusGeometry(2.16, 0.035, 8, 36, Math.PI * 0.7),
        mats.goldBrass
      );
      arcTrim.rotation.z = -Math.PI * 0.35;

      // Pumping containment injector piston
      const pistonRod = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.95, 10), mats.chrome);
      shaft.rotation.z = Math.PI / 2;
      const emitterHead = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.22, 8), mats.accentEmissive);
      emitterHead.rotation.z = Math.PI / 2;
      emitterHead.position.x = -0.48;
      pistonRod.add(shaft, emitterHead);
      pistonRod.position.x = 1.72;

      ribGroup.add(cArc, arcTrim, pistonRod);
      root.add(ribGroup);
      anim.pistons.push({ mesh: pistonRod, baseX: 1.72, phase: i * (Math.PI / 3) });
    }

    addGearedRing(root, anim, { r: 2.68, tube: 0.055, teeth: 54, mat: mats.accentEmissive, toothMat: mats.goldBrass, tiltX: 0.82, tiltZ: 0.16, speed: 0.68 });
    addGearedRing(root, anim, { r: 3.35, tube: 0.036, teeth: 42, mat: mats.goldBrass, toothMat: mats.accentEmissive, tiltX: -0.82, tiltZ: -0.16, speed: -0.48 });
  }

  // 3 Orbiting Recon Satellites around any core
  for (let s = 0; s < 3; s++) {
    const sat = new THREE.Group();
    const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), mats.goldBrass);
    const panelL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 0.14), mats.accentEmissive);
    sat.add(body, panelL);
    root.add(sat);
    anim.satellites.push({ mesh: sat, phase: (s / 3) * Math.PI * 2, r: 3.85 + s * 0.25 });
  }

  return {
    group: root,
    update(t, dt) {
      if (anim.coreMesh) {
        anim.coreMesh.rotation.y = t * 0.45;
        const pulse = 1 + Math.sin(t * 2.8) * 0.045;
        anim.coreMesh.scale.setScalar(pulse);
      }
      if (anim.cage) {
        anim.cage.rotation.y = -t * 0.32;
        anim.cage.rotation.z = Math.sin(t * 0.5) * 0.14;
      }
      anim.rings.forEach((rg) => {
        rg.holder.rotation.y += dt * rg.speed;
      });
      anim.wings.forEach((w) => {
        const wave = Math.sin(t * 2.1 + w.idx * 0.78);
        w.holder.position.x = 1.36 + wave * 0.14;
        w.holder.rotation.z = wave * 0.14;
      });
      anim.pistons.forEach((p) => {
        p.mesh.position.x = p.baseX + Math.sin(t * 4.2 + p.phase) * 0.18;
      });
      anim.satellites.forEach((s, idx) => {
        const a = t * (0.55 + idx * 0.12) + s.phase;
        s.mesh.position.set(Math.cos(a) * s.r, Math.sin(a * 1.5) * 0.85, Math.sin(a) * s.r);
        s.mesh.lookAt(0, 0, 0);
      });
    },
  };
}

function addGearedRing(parent, anim, { r, tube, teeth, mat, toothMat, tiltX, tiltZ, speed }) {
  const holder = new THREE.Group();
  holder.rotation.set(tiltX, 0, tiltZ);

  const torus = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 14, 96), mat);
  holder.add(torus);

  const toothIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.14, 0.08), toothMat, teeth);
  const m4 = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scl = new THREE.Vector3(1, 1, 1);
  const euler = new THREE.Euler();

  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    pos.set(Math.cos(a) * (r + tube * 1.4), Math.sin(a) * (r + tube * 1.4), 0);
    euler.set(0, 0, a + Math.PI / 2);
    quat.setFromEuler(euler);
    m4.compose(pos, quat, scl);
    toothIM.setMatrixAt(i, m4);
  }
  toothIM.instanceMatrix.needsUpdate = true;
  holder.add(toothIM);

  parent.add(holder);
  anim.rings.push({ holder, speed });
}

function buildTesseractFrame(rOuter, rInner, strutMat, nodeMat) {
  const group = new THREE.Group();
  const signs = [-1, 1];
  const outerPts = [];
  const innerPts = [];
  for (const x of signs) {
    for (const y of signs) {
      for (const z of signs) {
        outerPts.push(new THREE.Vector3(x * rOuter * 0.58, y * rOuter * 0.58, z * rOuter * 0.58));
        innerPts.push(new THREE.Vector3(x * rInner * 0.58, y * rInner * 0.58, z * rInner * 0.58));
      }
    }
  }

  const addStrut = (a, b, rad) => {
    const dir = b.clone().sub(a);
    const len = dir.length();
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, len, 6), strutMat);
    cyl.position.copy(a).lerp(b, 0.5);
    cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    group.add(cyl);
  };

  for (let i = 0; i < 8; i++) {
    // Connect 4D hypercube diagonals
    addStrut(outerPts[i], innerPts[i], 0.022);
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), nodeMat);
    sphere.position.copy(outerPts[i]);
    group.add(sphere);
    for (let j = i + 1; j < 8; j++) {
      // Cube edges differ in exactly 1 coordinate
      const diff =
        (outerPts[i].x !== outerPts[j].x ? 1 : 0) +
        (outerPts[i].y !== outerPts[j].y ? 1 : 0) +
        (outerPts[i].z !== outerPts[j].z ? 1 : 0);
      if (diff === 1) {
        addStrut(outerPts[i], outerPts[j], 0.028);
        addStrut(innerPts[i], innerPts[j], 0.02);
      }
    }
  }
  return group;
}

/**
 * 4. Macro Tier: Miniature Orbital Space-Station Citadel for Each Course Chapter
 */
export function buildChapterSpaceStation(ch, palette) {
  const g = new THREE.Group();
  const locked = ch.status === 'locked';

  const hullMat = new THREE.MeshStandardMaterial({
    color: 0x0f1c34,
    metalness: 0.86,
    roughness: 0.24,
  });
  const metalTrim = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    metalness: 0.92,
    roughness: 0.16,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: palette.main,
    emissive: palette.main,
    emissiveIntensity: locked ? 0.28 : 1.55,
    metalness: 0.2,
    roughness: 0.16,
    transparent: true,
    opacity: locked ? 0.55 : 0.96,
  });
  const accentMat = new THREE.MeshBasicMaterial({
    color: palette.accent,
    transparent: true,
    opacity: locked ? 0.24 : 0.9,
  });

  // 1. Hexagonal Docking Saucer Base + Lower Sensor Spike
  const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.18, 0.28, 6), hullMat);
  saucer.position.y = -0.45;
  const subCone = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.72, 6), hullMat);
  subCone.rotation.x = Math.PI;
  subCone.position.y = -0.92;
  g.add(saucer, subCone);

  // 2. Stepped Central Citadel Keep + Glowing Reactor Core Spire
  const keep = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.62, 0.75, 6), metalTrim);
  keep.position.y = -0.02;
  const spire = new THREE.Mesh(
    new THREE.LatheGeometry(
      [new THREE.Vector2(0.02, 0), new THREE.Vector2(0.36, 0.35), new THREE.Vector2(0.18, 0.95), new THREE.Vector2(0.01, 1.38)],
      6
    ),
    glowMat
  );
  spire.position.y = 0.22;
  g.add(keep, spire);

  // 3. Rotating Habitat Ring + 4 Solar/Sensor Wing Arrays
  const habRing = new THREE.Group();
  habRing.position.y = -0.25;
  const ringTorus = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.055, 10, 48), metalTrim);
  ringTorus.rotation.x = Math.PI / 2;
  const glowTorus = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.024, 8, 48), accentMat);
  glowTorus.rotation.x = Math.PI / 2;
  habRing.add(ringTorus, glowTorus);

  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2;
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.04, 0.22), k % 2 === 0 ? glowMat : hullMat);
    wing.position.set(Math.cos(a) * 1.62, 0, Math.sin(a) * 1.62);
    wing.rotation.y = -a;
    habRing.add(wing);
  }
  g.add(habRing);

  // 4. Geodesic Territory Shield Dome (visible when captured or invaded!)
  let dome = null;
  if (ch.status === 'captured' || ch.invasion_active) {
    dome = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.68, 1),
      new THREE.MeshBasicMaterial({
        color: ch.invasion_active ? 0xf43f5e : 0x38bdf8,
        wireframe: true,
        transparent: true,
        opacity: ch.invasion_active ? 0.36 : 0.18,
      })
    );
    dome.position.y = 0.15;
    g.add(dome);
  }

  // 5. Subtle vertical beacon column
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.52, 3.1, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: palette.main,
      transparent: true,
      opacity: ch.invasion_active ? 0.34 : locked ? 0.04 : 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  beam.position.y = 1.25;
  g.add(beam);

  g.userData = { id: ch.id, spire, habRing, dome, hoverLerp: 0 };
  return g;
}

/**
 * 5. Meso Tier: 4 Role-Specific Architectural Facility Models (Beacon / Mine / Drill / Fortress)
 */
export function buildMesoFacilityRig(nd, palette) {
  const g = new THREE.Group();
  const unlocked = Boolean(nd.unlocked);

  const hullMat = new THREE.MeshStandardMaterial({ color: 0x101e38, metalness: 0.85, roughness: 0.25 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.16 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf5c56b, metalness: 0.88, roughness: 0.2 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: palette.main,
    emissive: palette.main,
    emissiveIntensity: unlocked ? 1.5 : 0.25,
    metalness: 0.2,
    roughness: 0.15,
    transparent: true,
    opacity: unlocked ? 0.95 : 0.48,
  });
  const haloMat = new THREE.MeshBasicMaterial({
    color: palette.accent,
    transparent: true,
    opacity: unlocked ? 0.85 : 0.22,
  });

  // Shared detailed hexagonal pad
  const padRadius = nd.role === 'fortress' ? 1.05 : 0.72;
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(padRadius * 0.88, padRadius, 0.24, nd.role === 'fortress' ? 8 : 6), hullMat);
  pad.position.y = -0.5;
  g.add(pad);

  const rotor = new THREE.Group();
  g.add(rotor);

  if (nd.role === 'beacon') {
    // Quantum Comms Relay Spire + 3 Parabolic Receiver Dishes
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.22, 1.45, 6), chromeMat);
    mast.position.y = 0.25;
    const tipCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), glowMat);
    tipCrystal.position.y = 1.08;
    g.add(mast, tipCrystal);

    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.82, 0.28), hullMat);
      fin.position.set(Math.cos(a) * 0.34, 0.12, Math.sin(a) * 0.34);
      fin.lookAt(0, 0.35, 0);
      rotor.add(fin);
    }
  } else if (nd.role === 'mine') {
    // Orbital Crystal Harvester Rig: 3 Rotating Laser-Extractor Arms + Levitating Golden Crystal Cluster
    const oreCluster = new THREE.Group();
    oreCluster.position.y = 0.26;
    for (let k = 0; k < 4; k++) {
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(k === 0 ? 0.3 : 0.18, 0), glowMat);
      shard.scale.set(0.75, 1.45, 0.75);
      if (k > 0) {
        const a = (k / 3) * Math.PI * 2;
        shard.position.set(Math.cos(a) * 0.26, -0.08, Math.sin(a) * 0.26);
        shard.rotation.z = 0.35;
      }
      oreCluster.add(shard);
    }
    g.add(oreCluster);

    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const arm = new THREE.Group();
      arm.rotation.y = a;
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.85, 0.12), goldMat);
      strut.position.set(0.58, 0.05, 0);
      strut.rotation.z = 0.28;
      const laserEmitter = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), glowMat);
      laserEmitter.position.set(0.42, 0.45, 0);
      arm.add(strut, laserEmitter);
      rotor.add(arm);
    }
  } else if (nd.role === 'drill') {
    // Tactical Combat Simulator Ring: 4 Corner Weapon Pylons + Intersecting Gyro Target Rings
    const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.038, 10, 36), glowMat);
    ringA.position.y = 0.35;
    const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.03, 10, 36), goldMat);
    ringB.position.y = 0.35;
    ringB.rotation.y = Math.PI / 2;
    rotor.add(ringA, ringB);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.92, 0.16), chromeMat);
      pylon.position.set(Math.cos(a) * 0.62, 0.02, Math.sin(a) * 0.62);
      g.add(pylon);
    }
  } else {
    // Fortress: Dreadnought Bastion Citadel + 4 Corner Twin-Turrets + Boss Crown Spire
    const bastion = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.76, 0.68, 8), hullMat);
    bastion.position.y = -0.08;
    const crownSpire = new THREE.Mesh(
      new THREE.LatheGeometry(
        [new THREE.Vector2(0.02, 0), new THREE.Vector2(0.42, 0.4), new THREE.Vector2(0.22, 1.15), new THREE.Vector2(0.01, 1.6)],
        8
      ),
      glowMat
    );
    crownSpire.position.y = 0.18;
    g.add(bastion, crownSpire);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const turret = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.32, 0.28), chromeMat);
      turret.position.set(Math.cos(a) * 0.78, -0.18, Math.sin(a) * 0.78);
      turret.lookAt(0, -0.18, 0);
      g.add(turret);
    }

    const crownHalo = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.04, 10, 48), goldMat);
    crownHalo.rotation.x = Math.PI / 2;
    crownHalo.position.y = 0.85;
    rotor.add(crownHalo);
  }

  const baseHalo = new THREE.Mesh(new THREE.TorusGeometry(padRadius * 1.12, 0.028, 8, 48), haloMat);
  baseHalo.rotation.x = Math.PI / 2;
  baseHalo.position.y = -0.34;
  g.add(baseHalo);

  g.userData = { id: nd.id, rotor, baseHalo, hoverLerp: 0 };
  return g;
}
