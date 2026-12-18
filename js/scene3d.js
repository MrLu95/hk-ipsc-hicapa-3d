import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildHiCapa3D } from './pistolGeometry.js';
import { updatePartMaterialInPlace, resolveSpecColorHex } from './materials.js';
import { STANDARD_BOX } from './ipscRules.js';

function buildAuroraBackdropTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Deep cosmos base
  const base = ctx.createLinearGradient(0, 0, 512, 512);
  base.addColorStop(0, '#100a2e');
  base.addColorStop(0.5, '#0d1233');
  base.addColorStop(1, '#08162d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  // Soft center studio backlight halo so dark slides & barrels have crisp edge separation
  const g0 = ctx.createRadialGradient(256, 236, 18, 256, 236, 235);
  g0.addColorStop(0, 'rgba(130, 148, 235, 0.26)');
  g0.addColorStop(0.55, 'rgba(79, 70, 229, 0.12)');
  g0.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g0;
  ctx.fillRect(0, 0, 512, 512);

  // Soft violet-magenta upper-left glow
  const g1 = ctx.createRadialGradient(95, 95, 10, 95, 95, 290);
  g1.addColorStop(0, 'rgba(168, 85, 247, 0.42)');
  g1.addColorStop(0.5, 'rgba(124, 58, 237, 0.16)');
  g1.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, 512, 512);

  // Electric cyan-blue right glow
  const g2 = ctx.createRadialGradient(430, 150, 10, 430, 150, 280);
  g2.addColorStop(0, 'rgba(34, 211, 238, 0.34)');
  g2.addColorStop(0.5, 'rgba(37, 99, 235, 0.15)');
  g2.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, 512, 512);

  // Bottom center indigo-violet horizon bounce
  const g3 = ctx.createRadialGradient(256, 470, 10, 256, 470, 270);
  g3.addColorStop(0, 'rgba(139, 92, 246, 0.36)');
  g3.addColorStop(0.55, 'rgba(59, 130, 246, 0.14)');
  g3.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g3;
  ctx.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Custom High-Contrast Gunsmith Studio Softbox Environment (baked once into PMREM).
 * Produces sharp overhead light-strip reflections & crisp metallic edges on CNC aluminum/TiN/steel.
 */
function buildStudioEnvironment(renderer) {
  const envScene = new THREE.Scene();
  // Balanced mid-dark studio cyclorama: prevents pitch-black voids on dark guns while preserving crisp metallic reflection contrast on brushed silver
  envScene.background = new THREE.Color(0x252d40);

  const addPanel = (w, h, color, intensity, pos, rot) => {
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(...pos);
    mesh.rotation.set(...rot);
    envScene.add(mesh);
  };

  // Main overhead dual studio light strips (creates razor-sharp gun-photography specular streaks along slide & barrel)
  addPanel(34, 6.2, 0xffffff, 4.0, [0, 18, -4], [Math.PI / 2, 0, 0]);
  addPanel(30, 4.2, 0xfff5e4, 2.8, [2, 16, 8], [Math.PI / 2 + 0.28, 0, 0]);

  // Camera-side (-Z) softbox wrap: reveals CNC serrations, lightening cuts & optic mount chamfers without blowing out silver
  addPanel(24, 12, 0xf2f7ff, 2.0, [4, 7, -23], [0.16, 0, 0]);
  addPanel(16, 10, 0xfff6ea, 2.1, [18, 8, -16], [0, -0.65, 0]);

  // Opposite-side (+Z) softbox wrap: keeps right side ejection port & controls crisp and readable
  addPanel(24, 12, 0xe4f0ff, 1.9, [-4, 7, 23], [-0.16, Math.PI, 0]);
  addPanel(18, 9, 0x7ec0ff, 2.4, [-16, 8, 16], [0, Math.PI * 0.75, 0]);

  // Subtle warm studio floor bounce strip (illuminates trigger guard undercut, dustcover & flared magwell underside)
  addPanel(30, 16, 0xd9c8a8, 1.25, [0, -14, -2], [-Math.PI / 2, 0, 0]);

  // Crisp side accent strips for high-contrast CNC serration & bevel definition
  addPanel(20, 4.5, 0xe8f2ff, 2.1, [-20, 3, -10], [0, Math.PI / 3, 0]);
  addPanel(16, 4.5, 0xffebd0, 1.85, [20, 2, 10], [0, -Math.PI * 0.65, 0]);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(envScene, 0.024).texture;
  pmrem.dispose();
  envScene.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) o.material.dispose();
  });
  return envTex;
}

/**
 * High-FPS Three.js Studio Scene Controller
 * Optimizations:
 * - On-demand rendering (0% GPU when idle; 60fps during orbit/explode/blowback)
 * - No preserveDrawingBuffer copy penalty (on-demand sync render for screenshots)
 * - 1024x1024 shadow map with manual shadowMap.needsUpdate (no idle shadow redraws)
 * - In-place PBR material updates for instant lag-free color/slider customization
 */

const CAMERA_PRESETS = {
  hero:   { pos: [21.5, 10.6, -49.5], target: [1.6, -1.0, 0.0] },
  left:   { pos: [1.8, -0.6, -52.5],  target: [1.8, -1.0, 0.0] },
  right:  { pos: [1.8, -0.6, 52.5],   target: [1.8, -1.0, 0.0] },
  grip:   { pos: [-1.4, -2.0, 24.5],  target: [-3.8, -2.6, 0.0] },
  top:    { pos: [1.8, 46.0, -5.0],   target: [1.8, 0.5, 0.0] },
  ads:    { pos: [-26.0, 5.2, 0.0],   target: [6.0, 4.4, 0.0] },
  muzzle: { pos: [38.0, 6.0, -18.0],  target: [1.2, -0.4, 0.0] },
};

export class PistolStudio3D {
  constructor(container) {
    this.container = container;
    this.explodeTarget = 0;
    this.explodeCurrent = 0;
    this.blowbackProgress = -1;
    this.autoCycle = false;
    this.autoRotate = false;
    this.showBox = false;
    this.boxFits = true;
    this.camLerp = null;
    this.pistolData = null;
    this.needsRender = true;
    this.dampingFrames = 0;

    this._initScene();
    this._initLights();
    this._initStage();
    this._initStandardBoxGauge();
    this._bindResize();
    this._animate();
  }

  requestRender(withShadow = false) {
    this.needsRender = true;
    if (withShadow && this.renderer) {
      this.renderer.shadowMap.needsUpdate = true;
    }
  }

  _initScene() {
    const w = this.container.clientWidth || 960;
    const h = this.container.clientHeight || 620;

    this.scene = new THREE.Scene();
    this.scene.background = buildAuroraBackdropTexture();

    this.camera = new THREE.PerspectiveCamera(36, w / h, 0.5, 160);
    this.camera.position.set(...CAMERA_PRESETS.hero.pos);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.container.appendChild(this.renderer.domElement);

    // High-contrast Gunsmith Studio Softbox IBL reflections (baked once, zero FPS cost!)
    this.scene.environment = buildStudioEnvironment(this.renderer);
    this.scene.environmentIntensity = 1.08;

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.09;
    this.controls.minDistance = 12;
    this.controls.maxDistance = 68;
    this.controls.maxPolarAngle = Math.PI * 0.85;
    this.controls.target.set(...CAMERA_PRESETS.hero.target);
    this.controls.update();

    this.controls.addEventListener('change', () => {
      this.needsRender = true;
      this.dampingFrames = 18;
    });
    this.controls.addEventListener('start', () => {
      this.camLerp = null;
      this.needsRender = true;
      this.dampingFrames = 24;
    });

    this.clock = new THREE.Clock();
  }

  _initLights() {
    // Primary studio key light (overhead front-left, casts crisp turntable shadow)
    const key = new THREE.DirectionalLight(0xfffaf2, 2.15);
    key.position.set(16, 24, -22);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 4;
    key.shadow.camera.far = 58;
    const d = 18;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.0005;
    this.scene.add(key);

    // Oblique front-left raking detail light: carves out slide serrations, lightening cuts & grip normal relief
    const detailRake = new THREE.DirectionalLight(0xeaf4ff, 1.3);
    detailRake.position.set(-18, 5, -26);
    this.scene.add(detailRake);

    // Rear-right cool studio rim light (crisp chamfer separation + illuminates right-side view)
    const rim = new THREE.DirectionalLight(0x93c5fd, 1.55);
    rim.position.set(-18, 14, 24);
    this.scene.add(rim);

    // Front-right warm balance fill (illuminates muzzle ports, compensator & right-side ejection port)
    const rightFill = new THREE.DirectionalLight(0xfff0db, 0.95);
    rightFill.position.set(20, 4, 22);
    this.scene.add(rightFill);

    // Soft under-bounce fill (keeps trigger guard undercut, trigger shoe & flared magwell clearly legible)
    const underFill = new THREE.DirectionalLight(0xcbdcf8, 0.55);
    underFill.position.set(4, -14, -10);
    this.scene.add(underFill);

    // Balanced studio hemisphere ambient so matte black shows detail without flattening 3D contrast
    this.scene.add(new THREE.HemisphereLight(0xeef4ff, 0x2a3350, 0.82));
  }

  _initStage() {
    const floorY = -9.6;
    const floorGeo = new THREE.CircleGeometry(34, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x111530,
      metalness: 0.25,
      roughness: 0.42,
      transparent: true,
      opacity: 0.48,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = floorY;
    floor.receiveShadow = true;
    this.scene.add(floor);

    const grid = new THREE.GridHelper(48, 28, 0x6366f1, 0x262d54);
    grid.material.transparent = true;
    grid.material.opacity = 0.36;
    grid.position.y = floorY + 0.02;
    this.scene.add(grid);

    const ringGeo = new THREE.RingGeometry(10.8, 11.12, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = floorY + 0.04;
    this.scene.add(ring);

    const outerRingGeo = new THREE.RingGeometry(11.35, 11.46, 64);
    const outerRingMat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
    });
    const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = floorY + 0.045;
    this.scene.add(outerRing);
  }

  _initStandardBoxGauge() {
    const len = STANDARD_BOX.lengthMm / 10;
    const h = STANDARD_BOX.heightMm / 10;
    const w = STANDARD_BOX.widthMm / 10;

    this.boxGroup = new THREE.Group();
    const boxGeo = new THREE.BoxGeometry(len, h, w);

    this.boxFillMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.boxGroup.add(new THREE.Mesh(boxGeo, this.boxFillMat));

    const edges = new THREE.EdgesGeometry(boxGeo);
    this.boxEdgeMat = new THREE.LineBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.85 });
    this.boxGroup.add(new THREE.LineSegments(edges, this.boxEdgeMat));

    this.boxGroup.position.set(-0.2, -1.1, 0);
    this.boxGroup.visible = false;
    this.scene.add(this.boxGroup);
  }

  rebuildPistol(config, fitsStandardBox = true) {
    if (this.pistolData?.root) {
      this.scene.remove(this.pistolData.root);
      const disposedMats = new Set();
      this.pistolData.root.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const list = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of list) {
            if (!disposedMats.has(m)) {
              disposedMats.add(m);
              m.dispose();
            }
          }
        }
      });
    }

    this.pistolData = buildHiCapa3D(config);
    this.scene.add(this.pistolData.root);
    this.setStandardBoxStatus(fitsStandardBox);
    this._applyPose(this.explodeCurrent, 0);
    this.requestRender(true);
  }

  /**
   * Instant zero-rebuild material update when user clicks swatches or drags sliders!
   * Returns true if updated in-place, false if caller should fall back to rebuildPistol().
   */
  updateMaterialSlot(slotKey, config) {
    const slots = this.pistolData?.materialSlots;
    if (!slots || !slots[slotKey]) return false;

    const spec = config.finishes?.[slotKey];
    const insertHex = resolveSpecColorHex(config.finishes?.gripInsert);
    const ok = updatePartMaterialInPlace(slots[slotKey].mat, spec, slots[slotKey].surface, { insertHex });
    if (!ok) return false;

    // Keep smooth trigger-guard/ear alloy & checkered mainspring housing synced with main grip finish
    if (slotKey === 'grip' && slots.gripSmooth) {
      if (!updatePartMaterialInPlace(slots.gripSmooth.mat, spec, slots.gripSmooth.surface)) return false;
    }
    if (slotKey === 'grip' && slots.gripMsh) {
      if (!updatePartMaterialInPlace(slots.gripMsh.mat, spec, slots.gripMsh.surface)) return false;
    }
    // Keep Limcat optic mount geometric lattice inlay & checkered thumb rest pad synced
    if ((slotKey === 'opticMount' || slotKey === 'trigger') && slots.opticLattice) {
      const accentHex = resolveSpecColorHex(config.finishes?.trigger);
      if (!updatePartMaterialInPlace(slots.opticLattice.mat, config.finishes?.opticMount, 'optic_lattice', { accentHex })) return false;
    }
    if (slotKey === 'thumbRest' && slots.thumbRestPad) {
      if (!updatePartMaterialInPlace(slots.thumbRestPad.mat, spec, slots.thumbRestPad.surface)) return false;
    }
    // When changing gripInsert color on INF NEXUS, re-blend the live dual-color NEXUS bio-wave texture!
    if (slotKey === 'gripInsert' && slots.grip && slots.grip.surface === 'nexus_wave') {
      if (!updatePartMaterialInPlace(slots.grip.mat, config.finishes?.grip, 'nexus_wave', { insertHex })) return false;
    }

    // If two-tone is OFF for slide or frame, mirror main color to accent material
    if (slotKey === 'slide' && !config.twoTone?.slide && slots.slideAccent) {
      if (!updatePartMaterialInPlace(slots.slideAccent.mat, spec, null)) return false;
    }
    if (slotKey === 'frame' && !config.twoTone?.frame && slots.frameAccent) {
      if (!updatePartMaterialInPlace(slots.frameAccent.mat, spec, null)) return false;
    }

    this.requestRender(false);
    return true;
  }

  setStandardBoxVisible(visible) {
    this.showBox = visible;
    this.boxGroup.visible = visible;
    this.requestRender(false);
  }

  setStandardBoxStatus(fits) {
    this.boxFits = fits;
    const col = fits ? 0x22c55e : 0xef4444;
    this.boxFillMat.color.setHex(col);
    this.boxEdgeMat.color.setHex(col);
    this.requestRender(false);
  }

  setExplode(amount) {
    this.explodeTarget = Math.max(0, Math.min(1, amount));
    this.requestRender(true);
  }

  setAutoRotate(enabled) {
    this.autoRotate = enabled;
    this.controls.autoRotate = enabled;
    this.controls.autoRotateSpeed = 1.6;
    this.requestRender(false);
  }

  triggerBlowback() {
    this.blowbackProgress = 0;
    this.requestRender(false);
  }

  setAutoCycle(enabled) {
    this.autoCycle = enabled;
    if (enabled && this.blowbackProgress < 0) {
      this.blowbackProgress = 0;
    }
    this.requestRender(false);
  }

  setCameraPreset(name) {
    const preset = CAMERA_PRESETS[name];
    if (!preset) return;
    this.camLerp = {
      startPos: this.camera.position.clone(),
      endPos: new THREE.Vector3(...preset.pos),
      startTarget: this.controls.target.clone(),
      endTarget: new THREE.Vector3(...preset.target),
      t: 0,
    };
    this.requestRender(false);
  }

  captureScreenshotDataUrl() {
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  _applyPose(explodeAmt, recoilAmt) {
    if (!this.pistolData) return;
    const { assemblies, rmrRidesSlide, root } = this.pistolData;

    for (const [key, grp] of Object.entries(assemblies)) {
      if (key === 'hammerPivot') continue;
      if (!grp.userData.homePos || !grp.userData.explodeOffset) continue;
      grp.position.copy(grp.userData.homePos).addScaledVector(grp.userData.explodeOffset, explodeAmt);
    }

    const slideStroke = recoilAmt * 3.85;
    if (assemblies.slide) assemblies.slide.position.x -= slideStroke;
    if (assemblies.slideRacker) assemblies.slideRacker.position.x -= slideStroke;
    if (assemblies.ironSights && !this.pistolData.isSplitSlide) assemblies.ironSights.position.x -= slideStroke;
    if (assemblies.guidePlug && !this.pistolData.isSplitSlide) assemblies.guidePlug.position.x -= slideStroke;
    if (rmrRidesSlide && assemblies.optic) assemblies.optic.position.x -= slideStroke;
    if (assemblies.trigger) assemblies.trigger.position.x -= recoilAmt * 0.45;
    if (assemblies.hammerPivot) assemblies.hammerPivot.rotation.z = recoilAmt * 0.95;
    root.rotation.z = recoilAmt * 0.055;
  }

  _bindResize() {
    const onResize = () => {
      const w = this.container.clientWidth;
      const h = this.container.clientHeight;
      if (!w || !h) return;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.requestRender(false);
    };
    window.addEventListener('resize', onResize);
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(onResize).observe(this.container);
    }
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    const dt = Math.min(this.clock.getDelta(), 0.05);

    let activeAnim = false;

    // Camera fly-to
    if (this.camLerp) {
      activeAnim = true;
      this.camLerp.t += dt * 3.4;
      const ease = 1 - Math.pow(1 - Math.min(this.camLerp.t, 1), 3);
      this.camera.position.lerpVectors(this.camLerp.startPos, this.camLerp.endPos, ease);
      this.controls.target.lerpVectors(this.camLerp.startTarget, this.camLerp.endTarget, ease);
      if (this.camLerp.t >= 1) this.camLerp = null;
    }

    // Exploded View smooth lerp
    const explodeDiff = this.explodeTarget - this.explodeCurrent;
    if (Math.abs(explodeDiff) > 0.002) {
      activeAnim = true;
      this.explodeCurrent += explodeDiff * Math.min(1, dt * 8.0);
      this.renderer.shadowMap.needsUpdate = true;
    } else if (this.explodeCurrent !== this.explodeTarget) {
      this.explodeCurrent = this.explodeTarget;
      activeAnim = true;
      this.renderer.shadowMap.needsUpdate = true;
    }

    // Blowback recoil animation
    let recoilAmt = 0;
    if (this.blowbackProgress >= 0) {
      activeAnim = true;
      this.blowbackProgress += dt * (this.autoCycle ? 2.6 : 4.2);
      if (this.blowbackProgress >= 1) {
        this.blowbackProgress = this.autoCycle ? 0 : -1;
        recoilAmt = 0;
      } else {
        const p = this.blowbackProgress;
        recoilAmt = p < 0.28 ? Math.sin((p / 0.28) * (Math.PI / 2)) : Math.cos(((p - 0.28) / 0.72) * (Math.PI / 2));
      }
    }

    if (this.autoRotate) {
      activeAnim = true;
    }

    if (this.dampingFrames > 0) {
      this.dampingFrames--;
      activeAnim = true;
    }

    if (!activeAnim && !this.needsRender) {
      return; // Idle: 0% GPU work!
    }

    if (activeAnim) {
      this._applyPose(this.explodeCurrent, recoilAmt);
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.needsRender = false;
  }
}
