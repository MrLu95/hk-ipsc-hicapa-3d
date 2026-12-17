import * as THREE from 'three';
import { createPartMaterial, resolveSpecColorHex } from './materials.js';

/**
 * Photorealistic Procedural CNC Hi-Capa 2011 (5.1 / 4.3, Open & Standard) 3D Builder
 *
 * Key Realism Architecture (Zero-Lag Optimized):
 * - TRUE HOLLOW CNC SLIDE: Left wall, right wall & tri-topped roof with real punched
 *   Shape.holes for the ejection port and lightening windows — revealing the gleaming
 *   fluted/tornado outer barrel & guide rod INSIDE the slide!
 * - TRUE OPEN-PORT BAFFLED COMPENSATORS: Individual CNC baffles with see-through gas chambers.
 * - BEZIER-SCULPTED 2011 GRIP & DOUBLE-UNDERCUT TRIGGER GUARD + Memory-Bump Beavertail.
 * - SKELETONIZED C-MORE 90° CNC MOUNT with triangular weight-reduction cutouts, hex bolts,
 *   knurled click-dial & AR-coated lens, plus sculpted SRO/RMR slide optic.
 *
 * Scale: 1 Three.js unit = 10 mm (1 cm). +X = muzzle, -X = rear, +Y = up, +Z = right, -Z = left.
 */

function addBox(parent, w, h, d, x, y, z, mat, rx = 0, ry = 0, rz = 0, castShadow = false) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = false;
  parent.add(mesh);
  return mesh;
}

function addCyl(parent, rt, rb, h, segs, x, y, z, mat, rx = 0, ry = 0, rz = 0, castShadow = false) {
  const geo = new THREE.CylinderGeometry(rt, rb, h, Math.min(segs, 20));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = false;
  parent.add(mesh);
  return mesh;
}

function addExtrude(parent, shape, depth, bevel, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, castShadow = true, curveSegs = 12) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    steps: 1,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: bevel > 0 ? 2 : 0,
    curveSegments: curveSegs,
  });
  geo.translate(0, 0, -depth / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = false;
  parent.add(mesh);
  return mesh;
}

function makeRoundedRectPath(cx, cy, w, h, r = 0.14) {
  const rr = Math.min(r, w / 2 - 0.01, h / 2 - 0.01);
  const x0 = cx - w / 2, x1 = cx + w / 2;
  const y0 = cy - h / 2, y1 = cy + h / 2;
  const p = new THREE.Path();
  p.moveTo(x0 + rr, y0);
  p.lineTo(x1 - rr, y0);
  p.quadraticCurveTo(x1, y0, x1, y0 + rr);
  p.lineTo(x1, y1 - rr);
  p.quadraticCurveTo(x1, y1, x1 - rr, y1);
  p.lineTo(x0 + rr, y1);
  p.quadraticCurveTo(x0, y1, x0, y1 - rr);
  p.lineTo(x0, y0 + rr);
  p.quadraticCurveTo(x0, y0, x0 + rr, y0);
  return p;
}

function makeParallelogramHole(cx, cy, w, h, skew = 0.28) {
  const hw = w / 2, hh = h / 2;
  const p = new THREE.Path();
  p.moveTo(cx - hw - skew, cy - hh);
  p.lineTo(cx + hw - skew, cy - hh);
  p.lineTo(cx + hw + skew, cy + hh);
  p.lineTo(cx - hw + skew, cy + hh);
  p.closePath();
  return p;
}

function makeDiamondHole(cx, cy, rx, ry) {
  const p = new THREE.Path();
  p.moveTo(cx, cy - ry);
  p.lineTo(cx + rx, cy);
  p.lineTo(cx, cy + ry);
  p.lineTo(cx - rx, cy);
  p.closePath();
  return p;
}

function makeRoundedRectShape(w, h, r = 0.35) {
  const rr = Math.min(r, w / 2 - 0.02, h / 2 - 0.02);
  const hw = w / 2, hh = h / 2;
  const s = new THREE.Shape();
  s.moveTo(-hw + rr, -hh);
  s.lineTo(hw - rr, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + rr);
  s.lineTo(hw, hh - rr);
  s.quadraticCurveTo(hw, hh, hw - rr, hh);
  s.lineTo(-hw + rr, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - rr);
  s.lineTo(-hw, -hh + rr);
  s.quadraticCurveTo(-hw, -hh, -hw + rr, -hh);
  return s;
}

/**
 * Builds a TRUE HOLLOW CNC-Machined Slide Segment with punched side windows,
 * punched ejection port, tri-topped chamfered roof with top lightening windows,
 * and recessed serration grooves!
 */
function buildHollowCncSlideSegment(target, xStart, xEnd, slideBaseY, style, mMain, mAccent, mDark, opts = {}) {
  const segLen = xEnd - xStart;
  const wallH = 1.92;
  const wallThick = 0.30;
  const halfW = 1.18;
  const topY = slideBaseY + 2.36;
  const ejectX = -2.25;
  const { isRearSeg = true, isFrontSeg = true } = opts;

  const frontZoneStart = Math.max(xStart + 0.9, 0.35);
  const frontZoneEnd = xEnd - 0.75;
  const frontSpan = frontZoneEnd - frontZoneStart;

  // Build Left (-Z) and Right (+Z) vertical CNC walls with real punched holes
  [-1, 1].forEach((side) => {
    const wall = new THREE.Shape();
    wall.moveTo(xStart, slideBaseY);
    wall.lineTo(xEnd, slideBaseY);
    wall.lineTo(xEnd, slideBaseY + wallH);
    wall.lineTo(xStart, slideBaseY + wallH);
    wall.closePath();

    // Right side (+1): TRUE punched ejection port cutout!
    if (side === 1 && ejectX > xStart + 1.1 && ejectX < xEnd - 1.1) {
      wall.holes.push(makeRoundedRectPath(ejectX, slideBaseY + 1.46, 3.05, 0.86, 0.16));
    }

    // Style-specific TRUE through-cut CNC lightening windows on both sides
    if (frontSpan > 1.7) {
      if (style === 'edge_mega') {
        const w1 = frontZoneStart + frontSpan * 0.27;
        const w2 = frontZoneStart + frontSpan * 0.71;
        const winW = Math.min(2.1, frontSpan * 0.31);
        wall.holes.push(makeParallelogramHole(w1, slideBaseY + 1.12, winW, 0.84, 0.24));
        wall.holes.push(makeParallelogramHole(w2, slideBaseY + 1.12, winW, 0.84, 0.24));
      } else if (style === 'limcat_open') {
        const count = frontSpan > 5.0 ? 4 : 3;
        for (let i = 0; i < count; i++) {
          const wx = frontZoneStart + 0.55 + i * ((frontSpan - 0.7) / count);
          wall.holes.push(makeParallelogramHole(wx, slideBaseY + 1.14, 0.78, 0.96, 0.26));
        }
      } else if (style === 'lacapa_hyper') {
        const count = frontSpan > 4.6 ? 3 : 2;
        for (let i = 0; i < count; i++) {
          const wx = frontZoneStart + 0.95 + i * ((frontSpan - 1.2) / Math.max(count - 1, 1));
          wall.holes.push(makeDiamondHole(wx, slideBaseY + 1.14, 0.72, 0.56));
        }
      } else if (style === 'split_naviara') {
        const count = frontSpan > 4.2 ? 3 : 2;
        for (let i = 0; i < count; i++) {
          const wx = frontZoneStart + 0.55 + i * ((frontSpan - 0.6) / count);
          wall.holes.push(makeParallelogramHole(wx, slideBaseY + 1.16, 0.82, 0.76, 0.18));
        }
      } else if (style === 'gsb_2k11') {
        // Subtle race weight-cut slot on front upper side
        if (frontSpan > 3.2) {
          wall.holes.push(makeRoundedRectPath(frontZoneStart + frontSpan * 0.5, slideBaseY + 1.38, frontSpan * 0.44, 0.34, 0.12));
        }
      }
    }

    addExtrude(target, wall, wallThick, 0.035, mMain, 0, 0, side * (halfW - wallThick / 2), 0, 0, 0, true, 8);

    // Lower machined two-tone chamfer rail along side
    addBox(target, segLen - 0.16, 0.20, 0.09, (xStart + xEnd) / 2, slideBaseY + 0.20, side * (halfW + 0.02), mAccent);

    // Rear angled CNC cocking serrations (raised milled ribs + dark flutes)
    if (isRearSeg) {
      const serCount = style === 'gsb_2k11' ? 8 : 6;
      const tilt = style === 'edge_mega' || style === 'lacapa_hyper' ? -0.26 : style === 'gsb_2k11' ? 0.12 : -0.14;
      for (let i = 0; i < serCount; i++) {
        const sx = xStart + 0.95 + i * 0.40;
        if (sx < xEnd - 0.6 && sx < ejectX - 1.95) {
          addBox(target, 0.13, 1.32, 0.09, sx, slideBaseY + 1.04, side * (halfW + 0.02), mAccent, 0, 0, tilt);
          addBox(target, 0.08, 1.30, 0.05, sx + 0.15, slideBaseY + 1.04, side * (halfW + 0.01), mDark, 0, 0, tilt);
        }
      }
    }

    // Front serrations on Kimber 2K11
    if (style === 'gsb_2k11' && frontSpan > 2.4) {
      for (let i = 0; i < 5; i++) {
        const sx = frontZoneStart + 0.4 + i * 0.42;
        if (sx < frontZoneEnd - 0.3) {
          addBox(target, 0.13, 1.02, 0.09, sx, slideBaseY + 0.72, side * (halfW + 0.02), mAccent, 0, 0, 0.16);
        }
      }
    }
  });

  // Angled Tri-Top 45° Shoulder Chamfers (Left & Right)
  const shoulderLen = segLen - 0.08;
  const midX = (xStart + xEnd) / 2;
  [-1, 1].forEach((side) => {
    // Split around ejection port on right side so chamber top stays open!
    if (side === 1 && ejectX > xStart + 1.1 && ejectX < xEnd - 1.1) {
      const rearLen = (ejectX - 1.52) - xStart;
      const frontLen = xEnd - (ejectX + 1.52);
      if (rearLen > 0.3) {
        addBox(target, rearLen, 0.56, 0.24, xStart + rearLen / 2, slideBaseY + 2.08, side * 0.90, mAccent, side * 0.72, 0, 0);
      }
      if (frontLen > 0.3) {
        addBox(target, frontLen, 0.56, 0.24, xEnd - frontLen / 2, slideBaseY + 2.08, side * 0.90, mAccent, side * 0.72, 0, 0);
      }
    } else {
      addBox(target, shoulderLen, 0.56, 0.24, midX, slideBaseY + 2.08, side * 0.90, mAccent, side * 0.72, 0, 0);
    }
  });

  // Top Flat Crown Deck with REAL punched ejection port & top lightening windows!
  const roofW = 1.48;
  const roofShape = new THREE.Shape();
  roofShape.moveTo(xStart, -roofW / 2);
  roofShape.lineTo(xEnd, -roofW / 2);
  roofShape.lineTo(xEnd, roofW / 2);
  roofShape.lineTo(xStart, roofW / 2);
  roofShape.closePath();

  // Top ejection port opening (shifted slightly toward right +Z)
  if (ejectX > xStart + 1.1 && ejectX < xEnd - 1.1) {
    roofShape.holes.push(makeRoundedRectPath(ejectX, 0.12, 3.05, 1.08, 0.14));
  }

  // Top CNC lightening windows showing the gleaming fluted barrel directly from above!
  if (frontSpan > 1.8 && style !== 'gsb_2k11') {
    if (style === 'edge_mega' || style === 'lacapa_hyper') {
      roofShape.holes.push(makeRoundedRectPath(frontZoneStart + frontSpan * 0.5, 0, frontSpan * 0.58, 0.82, 0.18));
    } else if (style === 'limcat_open') {
      const cnt = frontSpan > 4.5 ? 3 : 2;
      for (let i = 0; i < cnt; i++) {
        const wx = frontZoneStart + 0.7 + i * ((frontSpan - 1.0) / cnt);
        roofShape.holes.push(makeRoundedRectPath(wx, 0, 0.92, 0.86, 0.15));
      }
    } else if (style === 'split_naviara') {
      roofShape.holes.push(makeRoundedRectPath(frontZoneStart + frontSpan * 0.5, 0, frontSpan * 0.52, 0.76, 0.16));
    }
  }

  // Extrude roof horizontally (rotate X by +PI/2 so shape Y becomes world Z)
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 1,
  });
  roofGeo.rotateX(Math.PI / 2);
  const roofMesh = new THREE.Mesh(roofGeo, mMain);
  roofMesh.position.set(0, topY, 0);
  roofMesh.castShadow = true;
  target.add(roofMesh);

  // Subtle ribbed anti-glare top sight track on non-windowed rear
  if (isRearSeg) {
    addBox(target, 2.6, 0.05, 0.52, xStart + 2.2, topY + 0.03, 0, mAccent);
  }

  // Front muzzle bulkhead faceplate (with circular barrel & guide-rod holes!)
  if (isFrontSeg) {
    const face = new THREE.Shape();
    face.moveTo(-1.12, slideBaseY + 0.06);
    face.lineTo(1.12, slideBaseY + 0.06);
    face.lineTo(1.12, slideBaseY + 1.88);
    face.lineTo(0.72, topY - 0.04);
    face.lineTo(-0.72, topY - 0.04);
    face.lineTo(-1.12, slideBaseY + 1.88);
    face.closePath();

    // Barrel bushing circular opening
    const barrelHole = new THREE.Path();
    barrelHole.absarc(0, 2.82, 0.70, 0, Math.PI * 2, true);
    face.holes.push(barrelHole);

    // Recoil plug opening below barrel
    const plugHole = new THREE.Path();
    plugHole.absarc(0, slideBaseY + 0.56, 0.45, 0, Math.PI * 2, true);
    face.holes.push(plugHole);

    addExtrude(target, face, 0.34, 0.03, mMain, xEnd - 0.18, 0, 0, 0, Math.PI / 2, 0, true, 16);
  }

  // Rear slide breech & extractor / firing pin stop plate
  if (isRearSeg) {
    addBox(target, 0.32, 1.98, 2.08, xStart + 0.18, slideBaseY + 1.05, 0, mMain);
    addBox(target, 0.16, 1.48, 1.34, xStart - 0.02, slideBaseY + 1.05, 0, mDark);
    addCyl(target, 0.16, 0.16, 0.24, 12, xStart - 0.08, slideBaseY + 1.18, 0, mAccent, 0, 0, Math.PI / 2);
    // Extractor pin dot on right side
    addCyl(target, 0.11, 0.11, 0.22, 10, xStart - 0.06, slideBaseY + 1.38, 0.52, mAccent, 0, 0, Math.PI / 2);
  }
}

/**
 * Build an authentic Ergonomic Lofted 2011 Pistol Grip BufferGeometry
 * modeled directly after JK Army official photos (Gunsmith Bros INF NEXUS, VULCAN, Tree Bark STI):
 * - Smoothly rounded C-curve frontstrap (NO boxy front corners!)
 * - Sculpted upper thumb & middle-finger relief pinch right below the trigger guard
 * - Ergonomic mid-to-lower palm swell with organic rounded-stadium cross-section
 * - Integrated chamfered base flange lip at bottom + smooth wrap UVs for NEXUS/VULCAN/TreeBark textures!
 */
function createErgonomic2011GripGeometry(gripH = 8.95) {
  const rings = 24;
  const segs = 36;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= rings; i++) {
    const t = i / rings; // 0 = top (frame junction), 1 = bottom (magwell base)
    const y = -t * gripH;

    // Ergonomic profile shaping curves along grip height (t: 0 -> 1):
    // 1) Upper thumb/middle-finger undercut waist pinch around t = 0.14..0.28
    const waistPinch = Math.exp(-Math.pow((t - 0.18) / 0.13, 2));
    // 2) Mid-lower ergonomic palm swell around t = 0.56
    const palmSwell = Math.exp(-Math.pow((t - 0.58) / 0.28, 2));
    // 3) Subtle rounded bottom flange lip (just like GSB Vulcan & Tree Bark official photos!)
    const baseFlange = t > 0.91 ? Math.sin(((t - 0.91) / 0.09) * Math.PI) * 0.16 : 0;

    // Front (+X) & Rear (-X) reach and Side (Z) half-width at this slice
    const frontX = 2.22 - waistPinch * 0.34 + palmSwell * 0.08 + baseFlange * 0.65;
    const rearX  = -2.18 - palmSwell * 0.34 - t * 0.20 - baseFlange * 0.55;
    const halfW  = 1.44 - waistPinch * 0.12 + palmSwell * 0.09 + baseFlange * 0.75;

    // Cross-section superellipse exponent: front is softer/rounder (p=2.25), rear slightly broader stadium (p=2.75)
    for (let j = 0; j <= segs; j++) {
      const u = j / segs;
      const theta = u * Math.PI * 2; // 0 = +X (frontstrap), PI/2 = +Z (right side), PI = -X (backstrap), 3PI/2 = -Z (left side)
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const isFront = cosT >= 0;
      const exp = isFront ? 2.15 : 2.65; // Semicircular ergonomic frontstrap, sculpted stadium palm rear
      const sx = Math.sign(cosT) * Math.pow(Math.abs(cosT), 2 / exp);
      const sz = Math.sign(sinT) * Math.pow(Math.abs(sinT), 2 / exp);

      // Subtle thumb relief scallop carved specifically on the upper front-sides (around mag release)
      const sideFrontFactor = Math.max(0, cosT) * Math.abs(sinT);
      const thumbScoop = waistPinch * sideFrontFactor * 0.16;

      const x = isFront ? sx * (frontX - thumbScoop) : (-sx) * rearX;
      const z = sz * (halfW - thumbScoop * 0.85);

      positions.push(x, y, z);
      // Seamless cylindrical UV wrap: u around perimeter, v from top to bottom
      uvs.push(u, 1 - t);
    }
  }

  const stride = segs + 1;
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < segs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // Weld seam vertex normals along j=0 and j=segs so frontstrap has ZERO vertical shading seam!
  const norm = geo.attributes.normal;
  for (let i = 0; i <= rings; i++) {
    const a = i * stride;
    const b = i * stride + segs;
    const nx = norm.getX(a) + norm.getX(b);
    const ny = norm.getY(a) + norm.getY(b);
    const nz = norm.getZ(a) + norm.getZ(b);
    const len = Math.hypot(nx, ny, nz) || 1;
    norm.setXYZ(a, nx / len, ny / len, nz / len);
    norm.setXYZ(b, nx / len, ny / len, nz / len);
  }
  norm.needsUpdate = true;
  return geo;
}

/**
 * Build an authentic Sculpted 3D Airsoft Masterpiece Infinity Signature Beavertail Grip Safety
 * modeled directly after am_grip_safety_2.jpg:
 * - Upswept rounded ducktail tang with semicircular radiused rear tip & central concave hammer channel
 * - Graceful concave sweeping arch cradling the web of the hand
 * - Rounded 3D convex spine tapering down into a sculpted Palm Memory Bump (ZERO boxy corners!)
 */
function createErgonomicInfinityGripSafetyGeometry() {
  // Smooth S-curve spine from upper ducktail rear tip -> web-of-hand arch -> memory bump -> lower tail
  const spineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-10.48, 1.06, 0), // Rounded upswept ducktail tip
    new THREE.Vector3(-9.75,  1.10, 0), // Beavertail tang mid
    new THREE.Vector3(-8.82,  0.94, 0), // Tang throat under hammer
    new THREE.Vector3(-8.32,  0.42, 0), // Sweeping concave web-of-hand curve
    new THREE.Vector3(-8.12, -0.35, 0), // Upper backstrap blend
    new THREE.Vector3(-8.18, -1.25, 0), // Mid palm backstrap
    new THREE.Vector3(-8.52, -2.02, 0), // Iconic raised Palm Memory Bump peak!
    new THREE.Vector3(-8.22, -2.68, 0), // Smooth taper into mainspring housing
  ]);

  const uSteps = 26;
  const vSteps = 20;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= uSteps; i++) {
    const u = i / uSteps;
    const pt = spineCurve.getPoint(u);
    const tangent = spineCurve.getTangent(u).normalize();
    // Normal in XY plane pointing outward (toward palm/upward on tang)
    const normalXY = new THREE.Vector3(-tangent.y, tangent.x, 0).normalize();
    // Ensure normal points generally outward (-X / +Y)
    if (u < 0.35 && normalXY.y < 0) normalXY.negate();
    if (u >= 0.35 && normalXY.x > 0) normalXY.negate();

    // Organic width (Z half-width) & radial thickness along the grip safety:
    // Semicircular ducktail tip tapers cleanly at u=0; swells gently at memory bump u~0.82
    const tipRound = u < 0.14 ? Math.sin((u / 0.14) * (Math.PI / 2)) : 1.0;
    const tailRound = u > 0.90 ? Math.cos(((u - 0.90) / 0.10) * (Math.PI / 2)) * 0.72 + 0.28 : 1.0;
    const memBump = Math.exp(-Math.pow((u - 0.80) / 0.14, 2));

    const halfW = (0.76 + (u < 0.3 ? 0.14 : 0) + memBump * 0.10) * tipRound * tailRound;
    const thickOut = (0.28 + memBump * 0.24) * tipRound * tailRound;
    const thickIn = (0.58 - (u < 0.22 ? 0.22 : 0)) * tipRound * tailRound;

    // Central hammer pocket scoop on top surface of the ducktail (u in 0.08..0.38)!
    const hammerChannel = (u > 0.06 && u < 0.42)
      ? Math.sin(((u - 0.06) / 0.36) * Math.PI) * 0.26
      : 0;

    for (let j = 0; j <= vSteps; j++) {
      const v = j / vSteps;
      const ang = v * Math.PI * 2; // 0 = outer palm/top crest, PI/2 = +Z side, PI = inner frame side
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);

      let radial = cosA >= 0 ? cosA * thickOut : cosA * thickIn;
      // Carve concave U-shaped hammer cradle channel along the top center of the beavertail!
      if (cosA > 0 && hammerChannel > 0) {
        const centerFactor = Math.exp(-Math.pow(sinA / 0.55, 2));
        radial -= hammerChannel * centerFactor;
      }

      const z = Math.sign(sinA) * Math.pow(Math.abs(sinA), 0.82) * halfW;
      const vx = pt.x + normalXY.x * radial;
      const vy = pt.y + normalXY.y * radial;
      positions.push(vx, vy, z);
      uvs.push(u, v);
    }
  }

  const stride = vSteps + 1;
  for (let i = 0; i < uSteps; i++) {
    for (let j = 0; j < vSteps; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // Weld seam normals across v=0 and v=vSteps for silky-smooth CNC steel reflection
  const norm = geo.attributes.normal;
  for (let i = 0; i <= uSteps; i++) {
    const a = i * stride;
    const b = i * stride + vSteps;
    const nx = norm.getX(a) + norm.getX(b);
    const ny = norm.getY(a) + norm.getY(b);
    const nz = norm.getZ(a) + norm.getZ(b);
    const len = Math.hypot(nx, ny, nz) || 1;
    norm.setXYZ(a, nx / len, ny / len, nz / len);
    norm.setXYZ(b, nx / len, ny / len, nz / len);
  }
  norm.needsUpdate = true;
  return geo;
}

export function buildHiCapa3D(config) {
  const root = new THREE.Group();
  root.name = 'HiCapaRoot';

  const is43 = config.slideLength === '4.3';
  const slideRearX = -8.5;
  const slideFrontX = is43 ? 7.6 : 9.7;
  const slideLen = slideFrontX - slideRearX;
  const slideBaseY = 1.62;
  const boreY = 2.82;

  const gripSurfaceOverride =
    config.gripStyle === 'gsb_nexus' ? 'nexus_wave'
    : config.gripStyle === 'cnc_vulcan' ? 'vulcan_dimple'
    : config.gripStyle === 'stippled_treebark' ? 'treebark'
    : 'stipple';

  // Materials
  const mSlideMain   = createPartMaterial(config.finishes.slide);
  const mSlideAccent = createPartMaterial(config.twoTone?.slide ? config.finishes.slideAccent : config.finishes.slide);
  const mFrameMain   = createPartMaterial(config.finishes.frame);
  const mFrameAccent = createPartMaterial(config.twoTone?.frame ? config.finishes.frameAccent : config.finishes.frame);
  const mGripMain    = createPartMaterial(
    config.finishes.grip,
    gripSurfaceOverride,
    { insertHex: resolveSpecColorHex(config.finishes.gripInsert) }
  );
  // Smooth untextured alloy/polymer for trigger guard & upper grip tang ears (just like JK Army official photos!)
  const mGripSmooth  = createPartMaterial(
    config.finishes.grip,
    config.gripStyle === 'stippled_treebark' || config.gripStyle === 'polymer_classic' ? null : 'brushed'
  );
  const mGripInsert  = createPartMaterial(config.finishes.gripInsert, 'sandpaper');
  const mBarrel      = createPartMaterial(config.finishes.outerBarrel);
  const mComp        = createPartMaterial(config.finishes.compensator);
  const mMagwell     = createPartMaterial(config.finishes.magwell);
  const mTrigger     = createPartMaterial(config.finishes.trigger);
  const mHammer      = createPartMaterial(config.finishes.hammer);
  const mSafeties    = createPartMaterial(config.finishes.safeties);
  const mOpticMount  = createPartMaterial(config.finishes.opticMount);
  const mRedDotBody  = createPartMaterial(config.finishes.redDot);
  const mRacker      = createPartMaterial(config.finishes.slideRacker);
  const mThumbRest   = createPartMaterial(config.finishes.thumbRest);
  const mMagPad      = createPartMaterial(config.finishes.magBasePad);

  const mDarkRecess = new THREE.MeshStandardMaterial({ color: 0x0a0c10, metalness: 0.45, roughness: 0.78 });
  const mSteelPin   = new THREE.MeshStandardMaterial({ color: 0xc8d0da, metalness: 0.94, roughness: 0.22 });
  const mBrassInner = new THREE.MeshStandardMaterial({ color: 0xd8a842, metalness: 0.92, roughness: 0.24 });
  const mMagBody    = new THREE.MeshStandardMaterial({ color: 0x2a2f38, metalness: 0.88, roughness: 0.30 });
  const mLensGlass  = new THREE.MeshStandardMaterial({
    color: 0x2692b8, metalness: 0.30, roughness: 0.06, transparent: true, opacity: 0.32, depthWrite: false,
  });
  const mRedDotGlow = new THREE.MeshBasicMaterial({ color: 0xff1e2d });
  const mFiberGlow  = new THREE.MeshStandardMaterial({
    color: config.fiberColor === 'red' ? 0xff2222 : config.fiberColor === 'orange' ? 0xff7700 : 0x22ff44,
    emissive: config.fiberColor === 'red' ? 0xff1111 : config.fiberColor === 'orange' ? 0xff5500 : 0x11ee33,
    emissiveIntensity: 2.4,
    roughness: 0.2,
  });

  const assemblies = {};
  function registerPart(key, explodeVec) {
    const g = new THREE.Group();
    g.name = key;
    g.userData.homePos = new THREE.Vector3(0, 0, 0);
    g.userData.explodeOffset = new THREE.Vector3(...explodeVec);
    root.add(g);
    assemblies[key] = g;
    return g;
  }

  // =========================================================================
  // 1. TRUE HOLLOW CNC SLIDE (Single-Piece OR Split Naviara)
  // =========================================================================
  const isSplit = config.slideStyle === 'split_naviara';
  const slideGroup = registerPart('slide', [0, 4.6, 0]);
  const slideFrontFixedGroup = registerPart('slideFrontFixed', [3.6, 4.6, 0]);
  const splitX = slideRearX + slideLen * 0.60;

  if (isSplit) {
    buildHollowCncSlideSegment(slideGroup, slideRearX, splitX - 0.07, slideBaseY, 'split_naviara', mSlideMain, mSlideAccent, mDarkRecess, {
      isRearSeg: true, isFrontSeg: false,
    });
    buildHollowCncSlideSegment(slideFrontFixedGroup, splitX + 0.07, slideFrontX, slideBaseY, 'split_naviara', mSlideMain, mSlideAccent, mDarkRecess, {
      isRearSeg: false, isFrontSeg: true,
    });
    // CNC Split seam collar ring
    addBox(slideFrontFixedGroup, 0.14, 1.92, 2.40, splitX + 0.12, slideBaseY + 0.96, 0, mSlideAccent);
  } else {
    buildHollowCncSlideSegment(slideGroup, slideRearX, slideFrontX, slideBaseY, config.slideStyle, mSlideMain, mSlideAccent, mDarkRecess, {
      isRearSeg: true, isFrontSeg: true,
    });
  }

  // =========================================================================
  // 2. PRECISION OUTER BARREL, CHAMBER BLOCK & STAINLESS GUIDE ROD
  // =========================================================================
  const barrelGroup = registerPart('outerBarrel', [5.6, 2.2, 0]);
  const ejectX = -2.25;
  const barrelExtra = config.outerBarrel === 'threaded' ? 0.88 : 0.24;
  const barrelStartX = ejectX - 1.38;
  const barrelEndX = slideFrontX + barrelExtra;
  const barrelLen = barrelEndX - barrelStartX;
  const barrelMidX = (barrelStartX + barrelEndX) / 2;

  // Main outer bull barrel cylinder
  addCyl(barrelGroup, 0.67, 0.67, barrelLen, 20, barrelMidX, boreY, 0, mBarrel, 0, 0, Math.PI / 2, true);
  // Machined barrel crown recess + inner 6.01 precision barrel glint
  addCyl(barrelGroup, 0.44, 0.44, 0.40, 16, barrelEndX - 0.12, boreY, 0, mDarkRecess, 0, 0, Math.PI / 2);
  addCyl(barrelGroup, 0.29, 0.29, 0.85, 14, barrelEndX - 0.42, boreY, 0, mBrassInner, 0, 0, Math.PI / 2);

  // Realistic chamfered .45 ACP / .38 Super chamber block visible inside the REAL open ejection port!
  const chShape = makeRoundedRectShape(3.05, 1.18, 0.16);
  addExtrude(barrelGroup, chShape, 1.48, 0.04, mBarrel, ejectX, boreY + 0.18, 0, 0, 0, 0, true, 8);
  // Laser-engraved caliber groove + extractor hood step
  addBox(barrelGroup, 1.5, 0.10, 1.54, ejectX + 0.1, boreY + 0.35, 0, mDarkRecess);
  addBox(barrelGroup, 0.45, 0.24, 1.38, ejectX - 1.35, boreY + 0.62, 0, mBarrel);

  if (config.outerBarrel === 'fluted') {
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2;
      const fy = boreY + Math.cos(ang) * 0.64;
      const fz = Math.sin(ang) * 0.64;
      addBox(barrelGroup, barrelLen * 0.68, 0.13, 0.13, barrelMidX + 1.15, fy, fz, mDarkRecess, ang, 0, 0);
    }
  } else if (config.outerBarrel === 'tornado') {
    const steps = 18;
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      const bx = barrelStartX + 2.8 + t * (barrelLen - 3.3);
      for (let s = 0; s < 4; s++) {
        const ang = t * Math.PI * 3.6 + (s * Math.PI) / 2;
        const fy = boreY + Math.cos(ang) * 0.64;
        const fz = Math.sin(ang) * 0.64;
        addBox(barrelGroup, 0.48, 0.11, 0.11, bx, fy, fz, mDarkRecess, ang, 0.36, 0);
      }
    }
  } else if (config.outerBarrel === 'threaded') {
    for (let i = 0; i < 6; i++) {
      addCyl(barrelGroup, 0.73, 0.73, 0.08, 18, barrelEndX - 0.14 - i * 0.13, boreY, 0, mBarrel, 0, 0, Math.PI / 2);
    }
    // Knurled thread protector collar ring
    addCyl(barrelGroup, 0.75, 0.75, 0.18, 18, barrelEndX - 0.92, boreY, 0, mSteelPin, 0, 0, Math.PI / 2);
  }

  // Stainless Steel Guide Rod + Recoil Spring Coils + Plug (visible through bottom front cuts & exploded view!)
  const guideLen = slideLen - 5.4;
  const guideMidX = slideFrontX - guideLen / 2 - 0.25;
  addCyl(barrelGroup, 0.28, 0.28, guideLen, 14, guideMidX, slideBaseY + 0.56, 0, mSteelPin, 0, 0, Math.PI / 2);
  // Coiled recoil spring rings
  for (let i = 0; i < 12; i++) {
    addCyl(barrelGroup, 0.40, 0.40, 0.09, 12, guideMidX - guideLen * 0.38 + i * (guideLen * 0.068), slideBaseY + 0.56, 0, mDarkRecess, 0, 0, Math.PI / 2);
  }
  // Reverse recoil plug face
  addCyl(barrelGroup, 0.44, 0.44, 0.72, 16, slideFrontX - 0.35, slideBaseY + 0.56, 0, mSlideAccent, 0, 0, Math.PI / 2);

  // =========================================================================
  // 3. TRUE OPEN-CHAMBER BAFFLED COMPENSATOR (See-Through Gas Ports!)
  // =========================================================================
  const compGroup = registerPart('compensator', [9.2, 2.2, 0]);
  if (config.compensator !== 'none') {
    const compLen =
      config.compensator === 'limcat_3port' ? 3.75
      : config.compensator === 'revanchist_open' ? 2.95
      : 2.65;
    const portCount = config.compensator === 'limcat_3port' ? 3 : 2;
    const compStartX = slideFrontX + 0.12;

    // Cross-section profile matching tri-topped slide
    const baffleShape = new THREE.Shape();
    baffleShape.moveTo(-1.16, slideBaseY);
    baffleShape.lineTo(1.16, slideBaseY);
    baffleShape.lineTo(1.16, slideBaseY + 1.90);
    baffleShape.lineTo(0.74, slideBaseY + 2.34);
    baffleShape.lineTo(-0.74, slideBaseY + 2.34);
    baffleShape.lineTo(-1.16, slideBaseY + 1.90);
    baffleShape.closePath();

    // Real bore pass-through hole in every compensator baffle!
    const boreHole = new THREE.Path();
    boreHole.absarc(0, boreY, 0.48, 0, Math.PI * 2, true);
    baffleShape.holes.push(boreHole);

    // Solid bottom floor spine tying all baffles together
    addBox(compGroup, compLen, 0.62, 2.24, compStartX + compLen / 2, slideBaseY + 0.31, 0, mComp, 0, 0, 0, true);
    // Side lower bevel trim
    addBox(compGroup, compLen - 0.12, 0.18, 2.34, compStartX + compLen / 2, slideBaseY + 0.22, 0, mSlideAccent);

    // Machined vertical CNC baffles creating REAL empty see-through gas chambers between them!
    const baffleCount = portCount + 1;
    const baffleThick = 0.36;
    const usableSpan = compLen - baffleThick;
    for (let i = 0; i < baffleCount; i++) {
      const bx = compStartX + baffleThick / 2 + (i / (baffleCount - 1)) * usableSpan;
      addExtrude(compGroup, baffleShape, baffleThick, 0.03, mComp, bx, 0, 0, 0, Math.PI / 2, 0, true, 12);
    }

    // Sleek side bridge rails on Infinity / Revanchist styles (leaving top & side vent slots open)
    if (config.compensator !== 'limcat_3port') {
      [-1, 1].forEach((side) => {
        addBox(compGroup, compLen - 0.16, 0.36, 0.24, compStartX + compLen / 2, slideBaseY + 1.72, side * 1.04, mComp);
      });
    } else {
      // Limcat sculpted front angled nose bevel
      addBox(compGroup, 0.34, 0.28, 1.48, compStartX + compLen - 0.12, slideBaseY + 2.22, 0, mSlideAccent, 0, 0, -0.35);
    }
  }

  // =========================================================================
  // 4. LOWER FRAME / CHASSIS (Chamfered CNC Rails, Slide Stop & Lightening Cuts)
  // =========================================================================
  const frameGroup = registerPart('frame', [0, 0, 0]);
  const dustFrontX =
    config.frameStyle === 'tactical_39' ? 5.6
    : Math.min(slideFrontX - 0.04, 9.58);
  const frameRearX = -8.45;

  // Sculpted side profile of the 2011 Mid-Frame (with slanted front nose & beveled underside)
  const frameProfile = new THREE.Shape();
  frameProfile.moveTo(frameRearX, 0.18);
  frameProfile.lineTo(dustFrontX - 0.55, 0.18);
  frameProfile.lineTo(dustFrontX, 0.62);
  frameProfile.lineTo(dustFrontX, 1.60);
  frameProfile.lineTo(frameRearX, 1.60);
  frameProfile.closePath();

  // CTM X-Fire REAL punched skeleton slots right through the frame dust cover!
  if (config.frameStyle === 'ctm_xfire') {
    for (let i = 0; i < 3; i++) {
      const fx = 2.0 + i * 2.15;
      if (fx < dustFrontX - 1.1) {
        frameProfile.holes.push(makeParallelogramHole(fx, 0.88, 1.35, 0.54, 0.18));
      }
    }
  }

  addExtrude(frameGroup, frameProfile, 2.34, 0.045, mFrameMain, 0, 0, 0, 0, 0, 0, true, 8);

  // Stepped upper rail flange & two-tone horizontal CNC accent strip
  addBox(frameGroup, (dustFrontX - frameRearX) - 0.4, 0.18, 2.44, (dustFrontX + frameRearX) / 2, 1.50, 0, mFrameAccent);

  if (config.frameStyle === 'tactical_39') {
    // Realistic 1913 Picatinny tactical under-rail with lug teeth
    addBox(frameGroup, 4.4, 0.36, 2.08, 3.1, 0.04, 0, mFrameMain);
    for (let i = 0; i < 4; i++) {
      addBox(frameGroup, 0.38, 0.22, 2.14, 1.55 + i * 0.94, -0.08, 0, mDarkRecess);
    }
    addBox(frameGroup, 4.3, 0.10, 2.16, 3.1, 0.16, 0, mFrameAccent);
  } else if (config.frameStyle === 'full_51') {
    // Sleek full-length competition race flute along dust cover
    addBox(frameGroup, dustFrontX - 1.6, 0.20, 2.45, (dustFrontX + 1.6) / 2, 0.78, 0, mFrameAccent);
  }

  // Realistic sculpted Slide Stop Lever (Left Side -Z) + Cross Pin
  addCyl(frameGroup, 0.21, 0.21, 2.54, 14, -2.55, 1.05, 0, mSteelPin, Math.PI / 2, 0, 0);
  const ssShape = new THREE.Shape();
  ssShape.moveTo(-2.35, 0.86);
  ssShape.lineTo(-2.35, 1.24);
  ssShape.lineTo(-4.75, 1.34);
  ssShape.quadraticCurveTo(-5.30, 1.36, -5.30, 1.06);
  ssShape.lineTo(-4.85, 0.88);
  ssShape.closePath();
  addExtrude(frameGroup, ssShape, 0.24, 0.03, mSafeties, 0, 0, -1.28, 0, 0, 0, false, 8);
  // Serrated thumb shelf on slide stop
  addBox(frameGroup, 0.76, 0.22, 0.38, -4.92, 1.32, -1.42, mSafeties);

  // Frame cross-pins & drilled C-More optic mount tapped holes
  addCyl(frameGroup, 0.14, 0.14, 2.52, 10, -7.25, 1.28, 0, mSteelPin, Math.PI / 2, 0, 0); // Safety pin
  addCyl(frameGroup, 0.12, 0.12, 2.52, 10, -6.55, 1.18, 0, mSteelPin, Math.PI / 2, 0, 0); // Sear pin
  for (let i = 0; i < 3; i++) {
    addCyl(frameGroup, 0.11, 0.11, 2.48, 10, -0.8 + i * 1.15, 0.92, 0, mDarkRecess, Math.PI / 2, 0, 0);
  }

  // =========================================================================
  // 5. ERGONOMIC LOFTED 2011 MODULAR GRIP + DOUBLE-UNDERCUT TRIGGER GUARD
  //    (Remodeled directly from JK Army official GSB NEXUS / VULCAN / Tree Bark photos!)
  // =========================================================================
  const gripGroup = registerPart('grip', [-1.8, -3.6, 0]);
  const gripAngle = -0.305;

  // Slim Competition Double-Undercut Trigger Guard (matching gsb_vulcan_2.jpg & gsb_nexus_2.jpg)
  const tgShape = new THREE.Shape();
  tgShape.moveTo(-4.65, 0.44);
  tgShape.lineTo(2.15, 0.44); // Forward dust-cover mounting flange tip
  tgShape.quadraticCurveTo(1.72, 0.25, 1.56, -0.05);
  // Subtle concave front face for support-hand index finger hook!
  tgShape.quadraticCurveTo(1.36, -0.88, 1.62, -1.78);
  tgShape.quadraticCurveTo(1.66, -2.18, 1.18, -2.18);
  // Signature 2011 Double Undercut waves along bottom strap!
  tgShape.lineTo(0.42, -2.18);
  tgShape.quadraticCurveTo(-0.08, -2.42, -0.55, -2.12);
  tgShape.quadraticCurveTo(-1.18, -1.86, -1.78, -2.08);
  tgShape.quadraticCurveTo(-2.55, -1.52, -3.48, -1.96);
  tgShape.lineTo(-4.65, -1.75);
  tgShape.closePath();

  const tgHole = new THREE.Path();
  tgHole.moveTo(-3.22, 0.04);
  tgHole.lineTo(0.92, 0.04);
  tgHole.quadraticCurveTo(1.18, 0.02, 1.16, -0.28);
  tgHole.quadraticCurveTo(1.04, -0.95, 1.14, -1.56);
  tgHole.quadraticCurveTo(1.12, -1.80, 0.80, -1.80);
  tgHole.lineTo(-2.85, -1.72);
  tgHole.quadraticCurveTo(-3.46, -1.70, -3.48, -1.16);
  tgHole.quadraticCurveTo(-3.48, 0.04, -3.22, 0.04);
  tgShape.holes.push(tgHole);

  addExtrude(gripGroup, tgShape, 1.48, 0.06, mGripSmooth, 0, 0, 0, 0, 0, 0, true, 12);
  // Forward upper hex trigger-guard mounting screw (visible in all 3 JK Army photos!)
  addCyl(gripGroup, 0.18, 0.18, 1.66, 12, 1.28, 0.14, 0, mSteelPin, Math.PI / 2, 0, 0);
  addCyl(gripGroup, 0.09, 0.09, 1.70, 6, 1.28, 0.14, 0, mDarkRecess, Math.PI / 2, 0, 0);

  // Angled 2011 Ergonomic Grip Pivot
  const gripPivot = new THREE.Group();
  gripPivot.position.set(-5.7, 0.35, 0);
  gripPivot.rotation.z = gripAngle;
  gripGroup.add(gripPivot);

  const gripH = 8.95;

  // Main Smoothly Lofted Ergonomic 2011 Grip Shell (ONE organic rounded mesh — ZERO boxy edges!)
  const loftedGripGeo = createErgonomic2011GripGeometry(gripH);
  const loftedGripMesh = new THREE.Mesh(loftedGripGeo, mGripMain);
  loftedGripMesh.castShadow = true;
  gripPivot.add(loftedGripMesh);

  // Upper Dual Rounded Frame-Hugging Tang Cheek Ears (Left & Right, matching gsb_nexus_2.jpg!)
  const earShape = new THREE.Shape();
  earShape.moveTo(-2.22, -1.65);
  earShape.lineTo(1.65, -1.65);
  earShape.quadraticCurveTo(1.92, -0.65, 1.55, 0.45);
  earShape.quadraticCurveTo(1.15, 1.05, 0.15, 1.08);
  earShape.quadraticCurveTo(-1.35, 1.05, -2.05, 0.25);
  earShape.closePath();

  [-1, 1].forEach((side) => {
    addExtrude(gripPivot, earShape, 0.34, 0.06, mGripSmooth, 0, 0, side * 1.22, 0, 0, 0, false, 12);
  });

  // Recessed Chamfered 2011 CNC Grip Bushings & Hex Screws (nested inside the rounded cheek ears)
  addCyl(gripPivot, 0.42, 0.42, 2.94, 16, 0.15, -0.35, 0, mSteelPin, Math.PI / 2, 0, 0);
  addCyl(gripPivot, 0.20, 0.20, 2.98, 6, 0.15, -0.35, 0, mDarkRecess, Math.PI / 2, 0, 0);

  // Extended CNC Competition Magazine Release Button (Left -Z) with sculpted teardrop paddle (matching gsb_nexus_2.jpg!)
  addCyl(gripPivot, 0.36, 0.36, 0.48, 16, 1.48, -1.52, -1.42, mSteelPin, Math.PI / 2, 0, 0);
  const magRelPad = makeRoundedRectShape(0.84, 0.62, 0.22);
  addExtrude(gripPivot, magRelPad, 0.22, 0.04, mSafeties, 1.52, -1.52, -1.68, 0, 0, 0, false, 10);
  addCyl(gripPivot, 0.13, 0.13, 0.30, 6, 1.48, -1.52, -1.72, mDarkRecess, Math.PI / 2, 0, 0);

  // Tree Bark STI smooth diamond screw frames (matching treebark_sti_2.jpg!)
  if (config.gripStyle === 'stippled_treebark') {
    const dia = new THREE.Shape();
    dia.moveTo(0, 0.95);
    dia.lineTo(0.68, 0);
    dia.lineTo(0, -0.95);
    dia.lineTo(-0.68, 0);
    dia.closePath();
    addExtrude(gripPivot, dia, 2.96, 0.03, mGripSmooth, -0.65, -7.25, 0, 0, 0, 0, false, 6);
    addCyl(gripPivot, 0.22, 0.22, 3.04, 12, -0.65, -7.25, 0, mSteelPin, Math.PI / 2, 0, 0);
  }

  // Lower Mainspring Housing Retaining Pin
  addCyl(gripPivot, 0.15, 0.15, 2.94, 12, -1.95, -8.35, 0, mSteelPin, Math.PI / 2, 0, 0);

  // =========================================================================
  // 6. SMOOTH ROUNDED CNC FLARED 2011 MAGWELL
  // =========================================================================
  const magwellGroup = registerPart('magwell', [-3.4, -6.2, 0]);
  if (config.magwell !== 'none') {
    const mwPivot = new THREE.Group();
    mwPivot.position.set(-5.7, 0.35, 0);
    mwPivot.rotation.z = gripAngle;
    magwellGroup.add(mwPivot);

    const mwW =
      config.magwell === 'am_huge_inf' ? 4.35
      : config.magwell === 'comp_2011' ? 3.92
      : 3.52;
    const mwL =
      config.magwell === 'am_huge_inf' ? 6.45
      : config.magwell === 'comp_2011' ? 6.02
      : 5.62;
    const mwH = config.magwell === 'am_huge_inf' ? 1.45 : 1.18;

    // Multi-tier smooth CNC flared funnel (rounded rectangles stacked with bevels)
    const tiers = 4;
    for (let i = 0; i < tiers; i++) {
      const t = i / (tiers - 1);
      const curL = 5.15 + t * (mwL - 5.15);
      const curW = 3.02 + t * (mwW - 3.02);
      const tierShape = makeRoundedRectShape(curL, curW, 0.55 + t * 0.22);
      const hole = makeRoundedRectPath(0, 0, 4.15 + t * 0.65, 2.25 + t * 0.45, 0.28);
      tierShape.holes.push(hole);
      const tierH = mwH / tiers + 0.06;
      const g = new THREE.ExtrudeGeometry(tierShape, {
        depth: tierH,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.04,
        bevelSegments: 2,
        curveSegments: 10,
      });
      g.rotateX(Math.PI / 2);
      const m = new THREE.Mesh(g, mMagwell);
      m.position.set(-0.05, -gripH + 0.22 - i * (mwH / tiers), 0);
      m.castShadow = i === tiers - 1;
      mwPivot.add(m);
    }

    // Retaining cross pin
    addCyl(mwPivot, 0.14, 0.14, mwW * 0.78, 10, -2.05, -gripH + 0.05, 0, mSteelPin, Math.PI / 2, 0, 0);
  }

  // =========================================================================
  // 7. MAGAZINE & CONTOURED CNC BASE PAD
  // =========================================================================
  const magGroup = registerPart('magazine', [-4.6, -9.2, 0]);
  const magPivot = new THREE.Group();
  magPivot.position.set(-5.7, 0.35, 0);
  magPivot.rotation.z = gripAngle;
  magGroup.add(magPivot);

  const is170 = config.magBasePad === 'open_170mm';
  const isPlus2 = config.magBasePad === 'extended_plus2';
  const magBodyLen = is170 ? 11.7 : 9.05;
  const padH = is170 ? 1.55 : isPlus2 ? 1.32 : 0.78;

  // Polished steel double-stack magazine body (sized cleanly inside ergonomic pinched grip waist)
  const magBodyShape = makeRoundedRectShape(3.22, 1.92, 0.25);
  const magBodyGeo = new THREE.ExtrudeGeometry(magBodyShape, { depth: magBodyLen, bevelEnabled: false, curveSegments: 8 });
  magBodyGeo.rotateX(Math.PI / 2);
  const magBodyMesh = new THREE.Mesh(magBodyGeo, mMagBody);
  magBodyMesh.position.set(0, -0.35, 0);
  magPivot.add(magBodyMesh);

  if (is170) {
    for (let i = 0; i < 4; i++) {
      addCyl(magPivot, 0.13, 0.13, 2.22, 10, 0.55, -9.2 - i * 0.65, 0, mBrassInner, Math.PI / 2, 0, 0);
    }
  }

  // Contoured CNC Aluminum Magazine Base Pad with bevelled front lip
  const padY = -magBodyLen - 0.32;
  const padShape = makeRoundedRectShape(4.62, 2.66, 0.36);
  const padGeo = new THREE.ExtrudeGeometry(padShape, {
    depth: padH,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.06,
    bevelSegments: 2,
    curveSegments: 10,
  });
  padGeo.rotateX(Math.PI / 2);
  const padMesh = new THREE.Mesh(padGeo, mMagPad);
  padMesh.position.set(0.12, padY, 0);
  padMesh.castShadow = true;
  magPivot.add(padMesh);

  for (let i = 0; i < 3; i++) {
    addBox(magPivot, 0.14, padH * 0.62, 2.78, -0.85 + i * 0.78, padY - padH / 2, 0, mDarkRecess);
  }

  // =========================================================================
  // 8. COMPETITION MATCH TRIGGER (Flat Type-L / Skeleton Curved / Short Speed)
  // =========================================================================
  const triggerGroup = registerPart('trigger', [2.2, -2.5, 0]);
  addBox(triggerGroup, 1.85, 0.52, 0.72, -2.45, -0.78, 0, mTrigger);

  if (config.triggerStyle === 'flat_type_l') {
    const tShape = makeRoundedRectShape(0.46, 1.56, 0.08);
    addExtrude(triggerGroup, tShape, 0.82, 0.03, mTrigger, -1.38, -0.92, 0, 0, 0, 0, false, 8);
    for (let i = 0; i < 3; i++) {
      addCyl(triggerGroup, 0.11, 0.11, 0.92, 10, -1.38, -0.48 - i * 0.42, 0, mDarkRecess, Math.PI / 2, 0, 0);
    }
    // Overtravel adjustment hex screw in trigger face
    addCyl(triggerGroup, 0.08, 0.08, 0.18, 8, -1.16, -0.92, 0, mSteelPin, 0, 0, Math.PI / 2);
  } else if (config.triggerStyle === 'short_speed') {
    const tShape = makeRoundedRectShape(0.42, 1.38, 0.08);
    addExtrude(triggerGroup, tShape, 0.84, 0.03, mTrigger, -1.92, -0.90, 0, 0, 0, 0.08, false, 8);
    addBox(triggerGroup, 0.18, 0.86, 0.90, -1.78, -0.90, 0, mDarkRecess, 0, 0, 0.08);
  } else {
    const trigCurve = new THREE.Shape();
    trigCurve.moveTo(-1.78, -0.18);
    trigCurve.lineTo(-1.28, -0.18);
    trigCurve.quadraticCurveTo(-1.68, -0.95, -1.20, -1.66);
    trigCurve.lineTo(-1.70, -1.66);
    trigCurve.quadraticCurveTo(-2.12, -0.95, -1.78, -0.18);
    addExtrude(triggerGroup, trigCurve, 0.78, 0.04, mTrigger, 0, 0, 0, 0, 0, 0, false, 12);
    for (let i = 0; i < 3; i++) {
      addCyl(triggerGroup, 0.13, 0.13, 0.88, 12, -1.66, -0.52 - i * 0.42, 0, mDarkRecess, Math.PI / 2, 0, 0);
    }
  }

  // =========================================================================
  // 9. CNC SKELETON HAMMER (Pivots cleanly during Blowback!)
  // =========================================================================
  const hammerGroup = registerPart('hammer', [-4.0, 2.2, 0]);
  const hammerPivot = new THREE.Group();
  hammerPivot.position.set(-7.75, 1.56, 0);
  hammerGroup.add(hammerPivot);
  assemblies.hammerPivot = hammerPivot;

  if (config.hammerStyle === 'tiger_skeleton') {
    const hShape = new THREE.Shape();
    hShape.moveTo(0.05, -0.22);
    hShape.lineTo(-1.48, 0.92);
    hShape.quadraticCurveTo(-1.58, 1.25, -1.02, 1.70);
    hShape.lineTo(0.24, 0.86);
    hShape.closePath();
    const hHole = new THREE.Path();
    hHole.moveTo(-0.34, 0.34);
    hHole.lineTo(-1.02, 0.94);
    hHole.lineTo(-0.82, 1.26);
    hHole.lineTo(-0.14, 0.66);
    hHole.closePath();
    hShape.holes.push(hHole);
    addExtrude(hammerPivot, hShape, 0.58, 0.04, mHammer, 0, 0, 0, 0, 0, 0, true, 10);
  } else {
    addBox(hammerPivot, 0.98, 0.56, 0.58, -0.36, 0.42, 0, mHammer, 0, 0, -0.68);
    const ringGeo = new THREE.TorusGeometry(0.56, 0.17, 12, 24);
    const ringMesh = new THREE.Mesh(ringGeo, mHammer);
    ringMesh.position.set(-0.92, 1.06, 0);
    ringMesh.castShadow = true;
    hammerPivot.add(ringMesh);
    // Fine spur serration ridge on top of ring
    addBox(hammerPivot, 0.44, 0.12, 0.58, -1.25, 1.54, 0, mDarkRecess, 0, 0, 0.42);
  }

  // =========================================================================
  // 10. SCULPTED 3D INFINITY SIGNATURE BEAVERTAIL GRIP SAFETY & AMBI SAFETY
  //     (Remodeled directly from JK Army official am_grip_safety_2.jpg!)
  // =========================================================================
  const safetiesGroup = registerPart('safeties', [-4.6, 0.4, 0]);

  // Smoothly Lofted 3D Organic S-Curve Infinity Beavertail with Concave Hammer Channel & Rounded Memory Bump!
  const gsGeo = createErgonomicInfinityGripSafetyGeometry();
  const gsMesh = new THREE.Mesh(gsGeo, mSafeties);
  gsMesh.castShadow = true;
  safetiesGroup.add(gsMesh);

  // Subtle horizontal grip-feel ribs sculpted onto the rounded Memory Bump pad
  for (let i = 0; i < 4; i++) {
    addCyl(safetiesGroup, 0.05, 0.05, 1.12, 8, -8.72 + i * 0.04, -1.78 - i * 0.15, 0, mDarkRecess, Math.PI / 2, 0, 0);
  }

  // Ambidextrous Shielded Competition Thumb Safety (Left & Right)
  [-1, 1].forEach((side) => {
    addCyl(safetiesGroup, 0.40, 0.40, 0.26, 16, -7.25, 1.32, side * 1.26, mSafeties, Math.PI / 2, 0, 0);
    // Swept competition shelf paddle
    const padS = makeRoundedRectShape(2.22, 0.34, 0.12);
    addExtrude(safetiesGroup, padS, 0.64, 0.04, mSafeties, -7.85, 1.46, side * 1.54, 0, 0, 0.08, false, 8);
    // Curved slide shield guard
    const shieldS = new THREE.Shape();
    shieldS.moveTo(-8.45, 1.42);
    shieldS.lineTo(-6.95, 1.42);
    shieldS.quadraticCurveTo(-7.15, 2.15, -7.85, 2.12);
    shieldS.quadraticCurveTo(-8.40, 2.08, -8.45, 1.42);
    addExtrude(safetiesGroup, shieldS, 0.16, 0.03, mSafeties, 0, 0, side * 1.28, 0, 0, 0, false, 8);
  });

  // =========================================================================
  // 11. FIBER OPTIC IRON SIGHTS
  // =========================================================================
  const ironSightsGroup = registerPart('ironSights', [0, 6.4, 0]);
  const showRearIron = config.opticMode === 'iron' && config.slideRacker === 'none';
  const showFrontIron = config.opticMode === 'iron' || config.opticMode === 'rmr_slide';

  if (showFrontIron) {
    const fsX = slideFrontX - 0.85;
    // Sloped ramp front sight housing with exposed glowing fiber rod bridge
    addBox(ironSightsGroup, 0.22, 0.52, 0.36, fsX - 0.38, slideBaseY + 2.58, 0, mDarkRecess);
    addBox(ironSightsGroup, 0.22, 0.52, 0.36, fsX + 0.38, slideBaseY + 2.58, 0, mDarkRecess);
    addBox(ironSightsGroup, 0.96, 0.16, 0.44, fsX, slideBaseY + 2.38, 0, mDarkRecess);
    addCyl(ironSightsGroup, 0.10, 0.10, 0.86, 12, fsX, slideBaseY + 2.74, 0, mFiberGlow, 0, 0, Math.PI / 2);
  }

  if (showRearIron) {
    const rsX = slideRearX + 1.02;
    addBox(ironSightsGroup, 1.38, 0.38, 1.56, rsX, slideBaseY + 2.50, 0, mDarkRecess);
    addBox(ironSightsGroup, 0.44, 0.62, 0.54, rsX - 0.36, slideBaseY + 2.74, -0.52, mDarkRecess);
    addBox(ironSightsGroup, 0.44, 0.62, 0.54, rsX - 0.36, slideBaseY + 2.74, 0.52, mDarkRecess);
    // Elevation micrometer screw on top
    addCyl(ironSightsGroup, 0.15, 0.15, 0.14, 10, rsX + 0.25, slideBaseY + 2.72, 0, mSteelPin);
    addCyl(ironSightsGroup, 0.08, 0.08, 0.48, 10, rsX - 0.36, slideBaseY + 2.78, -0.52, mFiberGlow, 0, 0, Math.PI / 2);
    addCyl(ironSightsGroup, 0.08, 0.08, 0.48, 10, rsX - 0.36, slideBaseY + 2.78, 0.52, mFiberGlow, 0, 0, Math.PI / 2);
  }

  // =========================================================================
  // 12. SKELETONIZED C-MORE 90° CNC MOUNT / SCULPTED SRO-RMR RED DOT
  // =========================================================================
  const opticGroup = registerPart('optic', [0, 7.6, -2.8]);
  if (config.opticMode === 'cmore_90') {
    // Swept CNC Side Bridge Plate with REAL Triangular Lightening Cutouts!
    const bridge = new THREE.Shape();
    bridge.moveTo(-2.1, 0.42);
    bridge.lineTo(2.65, 0.42);
    bridge.lineTo(2.95, 1.15);
    bridge.lineTo(2.25, 4.48);
    bridge.lineTo(-1.85, 4.48);
    bridge.lineTo(-2.35, 1.25);
    bridge.closePath();

    // Two realistic CNC triangular lightening pockets punched through the optic mount!
    const tri1 = new THREE.Path();
    tri1.moveTo(-1.35, 1.55);
    tri1.lineTo(-0.05, 1.55);
    tri1.lineTo(-0.85, 3.85);
    tri1.closePath();
    bridge.holes.push(tri1);

    const tri2 = new THREE.Path();
    tri2.moveTo(0.45, 1.55);
    tri2.lineTo(1.85, 1.55);
    tri2.lineTo(1.25, 3.85);
    tri2.closePath();
    bridge.holes.push(tri2);

    addExtrude(opticGroup, bridge, 0.32, 0.04, mOpticMount, 0, 0, -1.42, 0, 0, 0, true, 8);

    // 3 Stainless Countersunk Hex Mounting Bolts
    for (let i = 0; i < 3; i++) {
      const bx = -0.8 + i * 1.15;
      addCyl(opticGroup, 0.19, 0.19, 0.42, 12, bx, 0.92, -1.46, mSteelPin, Math.PI / 2, 0, 0);
      addCyl(opticGroup, 0.10, 0.10, 0.45, 6, bx, 0.92, -1.48, mDarkRecess, Math.PI / 2, 0, 0);
    }

    // Horizontal top optic shelf & angled blast shield
    const shelfShape = makeRoundedRectShape(5.2, 2.25, 0.24);
    const shelfGeo = new THREE.ExtrudeGeometry(shelfShape, { depth: 0.30, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1 });
    shelfGeo.rotateX(Math.PI / 2);
    const shelfMesh = new THREE.Mesh(shelfGeo, mOpticMount);
    shelfMesh.position.set(0.35, 4.62, -0.58);
    shelfMesh.castShadow = true;
    opticGroup.add(shelfMesh);
    // Forward blast shield deflector
    addBox(opticGroup, 0.22, 0.95, 1.92, 2.82, 4.92, -0.45, mOpticMount, 0, 0, 0.18);

    // Sculpted C-More 90° Sideways Railway Red Dot Body
    const cmBody = makeRoundedRectShape(6.25, 0.84, 0.24);
    addExtrude(opticGroup, cmBody, 1.32, 0.05, mRedDotBody, -0.45, 5.06, -0.85, 0, 0, 0, true, 10);
    // Tapered rear electronics battery pod
    addCyl(opticGroup, 0.46, 0.46, 1.35, 16, -3.15, 5.08, -0.85, mRedDotBody, Math.PI / 2, 0, 0);
    // Knurled side brightness rheostat dial (-Z)
    addCyl(opticGroup, 0.44, 0.44, 0.56, 18, -2.05, 5.08, -1.68, mRedDotBody, Math.PI / 2, 0, 0);
    addCyl(opticGroup, 0.30, 0.30, 0.62, 12, -2.05, 5.08, -1.72, mOpticMount, Math.PI / 2, 0, 0);

    // Iconic Circular C-More Lens Hood Shroud centered directly above bore!
    const hoodGeo = new THREE.TorusGeometry(1.18, 0.19, 14, 28);
    hoodGeo.rotateY(Math.PI / 2);
    const hoodMesh = new THREE.Mesh(hoodGeo, mRedDotBody);
    hoodMesh.position.set(1.52, 5.58, 0);
    hoodMesh.castShadow = true;
    opticGroup.add(hoodMesh);
    // Outer protective bevel ring
    const rimGeo = new THREE.CylinderGeometry(1.36, 1.36, 0.56, 24, 1, true);
    rimGeo.rotateZ(Math.PI / 2);
    const rimMesh = new THREE.Mesh(rimGeo, mRedDotBody);
    rimMesh.position.set(1.52, 5.58, 0);
    opticGroup.add(rimMesh);
    // AR-coated objective lens + crisp 6MOA red dot
    addCyl(opticGroup, 1.08, 1.08, 0.06, 22, 1.52, 5.58, 0, mLensGlass, 0, 0, Math.PI / 2);
    addCyl(opticGroup, 0.085, 0.085, 0.09, 12, 1.52, 5.58, 0, mRedDotGlow, 0, 0, Math.PI / 2);
  } else if (config.opticMode === 'rmr_slide') {
    const rmrX = slideRearX + 2.38;
    const rmrY = slideBaseY + 2.40;
    // Precision CNC adapter plate
    const plate = makeRoundedRectShape(3.85, 2.15, 0.18);
    const plateGeo = new THREE.ExtrudeGeometry(plate, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1 });
    plateGeo.rotateX(Math.PI / 2);
    const plateMesh = new THREE.Mesh(plateGeo, mOpticMount);
    plateMesh.position.set(rmrX, rmrY + 0.22, 0);
    opticGroup.add(plateMesh);

    // Sleek SRO / Alpha Core Low-Profile Base Housing
    const baseS = makeRoundedRectShape(3.45, 0.56, 0.14);
    addExtrude(opticGroup, baseS, 1.98, 0.04, mRedDotBody, rmrX, rmrY + 0.48, 0, 0, 0, 0, true, 10);

    // Sculpted Curved Optic Lens Hood Arch (True curved window arch instead of 3 boxes!)
    const arch = new THREE.Shape();
    arch.moveTo(-1.02, 0);
    arch.lineTo(-1.02, 1.25);
    arch.quadraticCurveTo(-1.02, 1.88, 0, 1.88);
    arch.quadraticCurveTo(1.02, 1.88, 1.02, 1.25);
    arch.lineTo(1.02, 0);
    arch.lineTo(0.76, 0);
    arch.lineTo(0.76, 1.18);
    arch.quadraticCurveTo(0.76, 1.60, 0, 1.60);
    arch.quadraticCurveTo(-0.76, 1.60, -0.76, 1.18);
    arch.lineTo(-0.76, 0);
    arch.closePath();

    addExtrude(opticGroup, arch, 0.54, 0.04, mRedDotBody, rmrX + 0.88, rmrY + 0.52, 0, 0, Math.PI / 2, 0, true, 14);
    // AR tinted glass + 2MOA glowing red dot
    addBox(opticGroup, 0.06, 1.38, 1.48, rmrX + 0.88, rmrY + 1.34, 0, mLensGlass);
    addCyl(opticGroup, 0.065, 0.065, 0.09, 10, rmrX + 0.88, rmrY + 1.34, 0, mRedDotGlow, 0, 0, Math.PI / 2);
    // Top windage/elevation brass adjustment dials
    addCyl(opticGroup, 0.15, 0.15, 0.16, 10, rmrX - 0.55, rmrY + 0.78, 0, mBrassInner);
    addCyl(opticGroup, 0.12, 0.12, 0.16, 10, rmrX - 1.15, rmrY + 0.78, 0, mSteelPin);
  }

  // =========================================================================
  // 13. CNC SLIDE RACKER / COCKING HANDLE (rides on reciprocating slide!)
  // =========================================================================
  const rackerGroup = registerPart('slideRacker', [-2.2, 5.2, -3.4]);
  if (config.slideRacker !== 'none') {
    const rx = slideRearX + 1.02;
    const ry = slideBaseY + 2.40;
    addBox(rackerGroup, 0.88, 0.34, 1.56, rx, ry + 0.12, 0, mRacker);
    if (config.slideRacker === 'tall_boy') {
      addBox(rackerGroup, 0.52, 0.38, 1.65, rx, ry + 0.28, -1.25, mRacker, -0.32, 0, 0);
      addCyl(rackerGroup, 0.26, 0.22, 1.52, 14, rx, ry + 0.78, -2.05, mRacker, 0.35, 0, 0);
      addCyl(rackerGroup, 0.30, 0.30, 0.22, 14, rx, ry + 1.35, -2.30, mSlideAccent, 0.35, 0, 0);
    } else {
      const zigS = makeRoundedRectShape(0.68, 0.42, 0.10);
      addExtrude(rackerGroup, zigS, 1.55, 0.03, mRacker, rx, ry + 0.22, -1.25, 0, 0, 0, false, 8);
      addCyl(rackerGroup, 0.26, 0.26, 0.82, 14, rx - 0.12, ry + 0.36, -2.02, mRacker, 0, 0, Math.PI / 2);
    }
  }

  // =========================================================================
  // 14. ERGONOMIC THUMB REST / GAS PEDAL (Left Frame -Z)
  // =========================================================================
  const thumbRestGroup = registerPart('thumbRest', [1.2, 0.2, -4.4]);
  if (config.thumbRest !== 'none') {
    const brk = makeRoundedRectShape(2.45, 0.66, 0.14);
    addExtrude(thumbRestGroup, brk, 0.26, 0.03, mThumbRest, 3.05, 0.88, -1.32, 0, 0, 0, false, 8);
    // Mounting screws
    addCyl(thumbRestGroup, 0.13, 0.13, 0.34, 10, 2.35, 0.88, -1.36, mSteelPin, Math.PI / 2, 0, 0);
    addCyl(thumbRestGroup, 0.13, 0.13, 0.34, 10, 3.75, 0.88, -1.36, mSteelPin, Math.PI / 2, 0, 0);

    if (config.thumbRest === 'keke_pear') {
      const pear = makeRoundedRectShape(2.35, 1.48, 0.55);
      const pearGeo = new THREE.ExtrudeGeometry(pear, { depth: 0.28, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2, curveSegments: 10 });
      pearGeo.rotateX(Math.PI / 2);
      const pearMesh = new THREE.Mesh(pearGeo, mThumbRest);
      pearMesh.position.set(3.25, 1.12, -2.05);
      pearMesh.rotation.set(-0.28, 0.18, 0);
      thumbRestGroup.add(pearMesh);
    } else {
      const pad = makeRoundedRectShape(2.58, 1.45, 0.24);
      const padGeo = new THREE.ExtrudeGeometry(pad, { depth: 0.26, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1, curveSegments: 8 });
      padGeo.rotateX(Math.PI / 2);
      const padMesh = new THREE.Mesh(padGeo, mThumbRest);
      padMesh.position.set(3.15, 1.08, -2.02);
      padMesh.rotation.set(-0.34, 0.12, 0);
      thumbRestGroup.add(padMesh);
      for (let i = 0; i < 6; i++) {
        addBox(thumbRestGroup, 0.11, 0.09, 1.22, 2.15 + i * 0.40, 1.14, -2.02, mDarkRecess, -0.34, 0.12, 0);
      }
    }
  }

  root.position.set(0.2, 1.8, 0);

  const materialSlots = {
    slide:       { mat: mSlideMain,   surface: null },
    slideAccent: { mat: mSlideAccent, surface: null },
    frame:       { mat: mFrameMain,   surface: null },
    frameAccent: { mat: mFrameAccent, surface: null },
    grip:        { mat: mGripMain,    surface: gripSurfaceOverride },
    gripSmooth:  { mat: mGripSmooth,  surface: config.gripStyle === 'stippled_treebark' || config.gripStyle === 'polymer_classic' ? null : 'brushed' },
    gripInsert:  { mat: mGripInsert,  surface: 'sandpaper' },
    outerBarrel: { mat: mBarrel,      surface: null },
    compensator: { mat: mComp,        surface: null },
    magwell:     { mat: mMagwell,     surface: null },
    trigger:     { mat: mTrigger,     surface: null },
    hammer:      { mat: mHammer,      surface: null },
    safeties:    { mat: mSafeties,    surface: null },
    opticMount:  { mat: mOpticMount,  surface: null },
    redDot:      { mat: mRedDotBody,  surface: null },
    slideRacker: { mat: mRacker,      surface: null },
    thumbRest:   { mat: mThumbRest,   surface: null },
    magBasePad:  { mat: mMagPad,      surface: null },
  };

  return {
    root,
    assemblies,
    materialSlots,
    isSplitSlide: isSplit,
    rmrRidesSlide: config.opticMode === 'rmr_slide',
  };
}
