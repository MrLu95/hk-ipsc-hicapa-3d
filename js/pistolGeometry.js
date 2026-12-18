import * as THREE from 'three';
import { createPartMaterial, resolveSpecColorHex } from './materials.js';

/**
 * CAD-Precision Procedural CNC Hi-Capa 2011 (Limcat Open Race Gun & Standard) 3D Builder
 *
 * Reconstructed end-to-end with authentic real-world 2011 competition proportions & CNC details:
 * - SLEEK LOW-BORE HOLLOW CNC SLIDE (tri-top crown, punched 4-port front vents, recessed two-tone
 *   side pockets, rear arched 3+3 CNC cocking slots, open right-side ejection port & fluted barrel).
 * - SEAMLESS LIMCAT RAZORCAT 3-PORT COMPENSATOR (matching tri-top contour, dual deep horizontal
 *   side flutes, circular front bleed port, 3 real open top baffled exhaust chambers).
 * - STEPPED COMPETITION FRAME & UNDER-RAIL SLOTS + Sculpted Serrated Slide Stop Lever.
 * - LIMCAT BLAST-SHIELD CNC FRAME OPTIC MOUNT (5-hole mounting rail, geometric lattice engraving,
 *   upturned forward gas deflector horn) + Swept Curved C-More RTS2 Reflex Red Dot Sight.
 * - INTEGRATED CHECKERED CNC GAS PEDAL THUMB REST + UPRIGHT DOVETAIL CNC SLIDE RACKER.
 * - PRECISION 2011 BILLET GRIP (Limcat Tri-Node Geodesic CNC, Limcat 25-LPI Checkered + Crest
 *   Medallion, INF NEXUS, VULCAN, Tree Bark) + Double-Undercut Trigger Guard + Checkered MSH
 *   + Teardrop Silver Mag Release + Seamless Lofted CNC Flared Magwell.
 * - HIGH-CUT UPSWEPT BEAVERTAIL + SHIELDED WING AMBI THUMB SAFETY + OPEN TEARDROP HAMMER.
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
  const geo = new THREE.CylinderGeometry(rt, rb, h, Math.min(segs, 24));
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

function makeSlantedPillHole(cx, cy, w, h, skew = 0.24) {
  const hw = w / 2, hh = h / 2;
  const p = new THREE.Path();
  const r = Math.min(hw * 0.6, hh * 0.45);
  p.moveTo(cx - hw - skew + r, cy - hh);
  p.lineTo(cx + hw - skew - r, cy - hh);
  p.quadraticCurveTo(cx + hw - skew, cy - hh, cx + hw - skew + skew * 0.15, cy - hh + r);
  p.lineTo(cx + hw + skew - skew * 0.15, cy + hh - r);
  p.quadraticCurveTo(cx + hw + skew, cy + hh, cx + hw + skew - r, cy + hh);
  p.lineTo(cx - hw + skew + r, cy + hh);
  p.quadraticCurveTo(cx - hw + skew, cy + hh, cx - hw + skew - skew * 0.15, cy + hh - r);
  p.lineTo(cx - hw - skew + skew * 0.15, cy - hh + r);
  p.quadraticCurveTo(cx - hw - skew, cy - hh, cx - hw - skew + r, cy - hh);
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

function makeHexHole(cx, cy, r) {
  const p = new THREE.Path();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) p.moveTo(x, y);
    else p.lineTo(x, y);
  }
  p.closePath();
  return p;
}

function makePolyHole(pts) {
  const p = new THREE.Path();
  pts.forEach(([x, y], idx) => {
    if (idx === 0) p.moveTo(x, y);
    else p.lineTo(x, y);
  });
  p.closePath();
  return p;
}

function makeStarShape(outerR, innerR, points = 5) {
  const s = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / points + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  return s;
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
 * Builds a true 3D Lofted, Sculpted U-Channel 2011 Dust Cover (NEVER a boxy brick!):
 * - Smoothly rounded semicircular / beveled lower belly contour wrapping the recoil tunnel
 * - Sculpted 3D curved front muzzle nose sweep (ball-cut / stirrup bevel)
 * - Hollow inner U-channel cavity visible from muzzle & exploded view
 * - Supports full rounded belly ('full_51'), hollow lower U-cradle ('skeleton_floor'),
 *   or sculpted tapered tactical cheek ('tactical_39').
 */
function createSculpted2011DustCoverGeometry(xStart, xEnd, mode = 'full_51') {
  const xSegs = 28;
  // Cross-section profile points in (z, y) going around outer U-profile then inner U-cavity:
  // Outer left top -> left cheek -> rounded bottom belly -> right cheek -> outer right top
  // -> inner right top -> inner U-channel floor -> inner left top -> close
  function sampleSection(t) {
    // t in [0, 1] from rear stirrup junction (xStart) to front muzzle tip (xEnd)
    const x = xStart + t * (xEnd - xStart);

    // Smooth upward nose curve near muzzle tip (last 18% of length) for organic 2011 dust-cover contour
    const noseT = Math.max(0, (t - 0.80) / 0.20);
    const noseLift = Math.pow(noseT, 1.85) * (mode === 'tactical_39' ? 0.42 : 0.34);
    const nosePinch = Math.pow(noseT, 2.2) * 0.08;

    // Subtle organic stirrup taper near rear junction (first 12%)
    const rearT = Math.max(0, 1 - t / 0.14);
    const rearBlend = Math.pow(rearT, 1.6) * 0.04;

    const halfW = 1.14 - nosePinch;
    const topY = mode === 'skeleton_floor' ? 0.72 : 1.48;
    const botY = (mode === 'tactical_39' ? 0.38 : mode === 'skeleton_floor' ? 0.36 : 0.34) + noseLift - rearBlend;
    const cheekKneeY = Math.min(topY - 0.12, botY + (mode === 'skeleton_floor' ? 0.22 : 0.48));
    const innerW = 0.82 - nosePinch * 0.6;
    const innerFloorY = Math.min(topY - 0.08, botY + 0.26);

    const pts = [];
    // Outer left upper shoulder (with crisp CNC bevel)
    pts.push([-halfW + 0.05, topY]);
    pts.push([-halfW, topY - 0.06]);
    pts.push([-halfW, cheekKneeY]);

    // Smooth curved lower belly arc from left (-halfW, cheekKneeY) through (0, botY) to right (+halfW, cheekKneeY)
    const arcSteps = 14;
    const rx = halfW;
    const ry = Math.max(0.10, cheekKneeY - botY);
    for (let k = 1; k < arcSteps; k++) {
      const a = Math.PI + (k / arcSteps) * Math.PI; // pi -> 2*pi (left -> bottom -> right)
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);
      // Superellipse power 2.35 gives authentic 2011 machined rounded-octagonal belly feel (not blobby, not boxy!)
      const exp = mode === 'full_51' ? 2.15 : 2.55;
      const pz = Math.sign(cosA) * Math.pow(Math.abs(cosA), 2 / exp) * rx;
      const py = cheekKneeY + Math.sign(sinA) * Math.pow(Math.abs(sinA), 2 / exp) * ry;
      pts.push([pz, py]);
    }

    // Outer right cheek -> upper shoulder
    pts.push([halfW, cheekKneeY]);
    pts.push([halfW, topY - 0.06]);
    pts.push([halfW - 0.05, topY]);

    // Top rail rim -> inner hollow U-channel cavity
    pts.push([innerW, topY]);
    const innerSteps = 8;
    const iry = Math.max(0.06, topY - innerFloorY);
    for (let k = 1; k < innerSteps; k++) {
      const a = (k / innerSteps) * Math.PI; // 0 -> pi (right -> bottom -> left)
      const pz = Math.cos(a) * innerW;
      const py = topY - Math.pow(Math.sin(a), 0.72) * iry;
      pts.push([pz, py]);
    }
    pts.push([-innerW, topY]);
    return { x, pts };
  }

  const sections = [];
  for (let i = 0; i <= xSegs; i++) {
    sections.push(sampleSection(i / xSegs));
  }
  const pCount = sections[0].pts.length;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= xSegs; i++) {
    const { x, pts } = sections[i];
    const u = i / xSegs;
    for (let j = 0; j <= pCount; j++) {
      const [z, y] = pts[j % pCount];
      positions.push(x, y, z);
      uvs.push(u, j / pCount);
    }
  }

  const stride = pCount + 1;
  for (let i = 0; i < xSegs; i++) {
    for (let j = 0; j < pCount; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  // Front muzzle cap & rear cap bridging outer U-ring to inner U-ring cleanly
  // Split ring indices: outer is [0 .. outerEnd], inner is [outerEnd+1 .. pCount-1]
  const outerEnd = 3 + 13 + 3 - 1; // 18 points on outer U, 9 points on inner U
  function addEndCap(secIdx, flip) {
    const { x, pts } = sections[secIdx];
    const baseIdx = positions.length / 3;
    for (let j = 0; j < pCount; j++) {
      positions.push(x, pts[j][1], pts[j][0]);
      uvs.push(pts[j][0] * 0.4 + 0.5, pts[j][1] * 0.4 + 0.5);
    }
    // Bridge pairs along outer U and inner U using a clean fan around thickness mid-spine
    const midStart = baseIdx + pCount;
    const outerLen = outerEnd + 1; // 19
    const innerLen = pCount - outerLen; // 9
    for (let k = 0; k < outerLen - 1; k++) {
      const ik0 = pCount - 1 - Math.round((k / (outerLen - 1)) * (innerLen - 1));
      const ik1 = pCount - 1 - Math.round(((k + 1) / (outerLen - 1)) * (innerLen - 1));
      const o0 = baseIdx + k;
      const o1 = baseIdx + k + 1;
      const i0 = baseIdx + ik0;
      const i1 = baseIdx + ik1;
      if (flip) {
        indices.push(o0, o1, i0);
        if (i0 !== i1) indices.push(o1, i1, i0);
      } else {
        indices.push(o0, i0, o1);
        if (i0 !== i1) indices.push(o1, i0, i1);
      }
    }
    return midStart;
  }

  addEndCap(0, true);
  addEndCap(xSegs, false);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a true 45-degree hexagonal 1913 Picatinny tactical under-rail tooth segment (extruded along X).
 */
function addPicatinnyRailTooth(parent, xStart, xEnd, topY, mat) {
  const len = xEnd - xStart;
  if (len <= 0.04) return;
  const s = new THREE.Shape();
  // Cross-section in YZ (mapped via rotateY(-PI/2) so shape X -> Z, shape Y -> Y, extrude -> X)
  s.moveTo(-0.78, 0.0);
  s.lineTo( 0.78, 0.0);
  s.lineTo( 0.74, -0.09);
  s.lineTo( 0.96, -0.22); // Iconic 45-degree Picatinny outward dovetail wing!
  s.lineTo( 0.78, -0.35); // Angled lower bevel
  s.lineTo(-0.78, -0.35);
  s.lineTo(-0.96, -0.22);
  s.lineTo(-0.74, -0.09);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: len,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.015,
    bevelSegments: 1,
  });
  geo.rotateY(Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(xStart, topY, 0);
  mesh.castShadow = true;
  parent.add(mesh);
}

/**
 * Builds a true 2011 Stainless Steel Hollow Trigger Bow (Stirrup) that wraps cleanly around
 * the double-stack magazine inside the grip (invisible when assembled, authentic in Exploded View!).
 */
function build2011TriggerBow(parent, shoeRearX, centerY, mSteel) {
  const bowThick = 0.065;
  const bowH = 0.42;
  const bowHalfW = 1.00; // Fits cleanly between magazine (±0.94) and grip walls (±1.30)
  const bowRearX = -7.08;
  const bowFrontX = shoeRearX + 0.06;
  const bowLen = bowFrontX - bowRearX;
  const bowMidX = (bowFrontX + bowRearX) / 2;

  // Front yoke connecting cleanly to trigger shoe rear face
  addBox(parent, 0.14, bowH, bowHalfW * 2 + bowThick, bowFrontX - 0.05, centerY, 0, mSteel);
  // Left & Right thin stainless stirrup side bars wrapping around magazine well
  [-1, 1].forEach((side) => {
    addBox(parent, bowLen, bowH, bowThick, bowMidX, centerY, side * bowHalfW, mSteel);
    // Subtle angled lower relief bend following 2011 grip mag-catch clearance
    addBox(parent, 0.34, bowH * 0.75, bowThick, bowRearX + 0.25, centerY + 0.06, side * (bowHalfW - 0.04), mSteel);
  });
  // Rear sear-actuation bridge bar
  addBox(parent, 0.12, bowH * 0.88, bowHalfW * 2 + bowThick, bowRearX, centerY + 0.04, 0, mSteel);
}

/**
 * Builds a TRUE HOLLOW Sleek 2011 CNC-Machined Slide Segment:
 * - Authentic low-bore 2011 proportions (wallH = 1.66, tri-top crown at slideBaseY + 2.06)
 * - Limcat Open style: 4 slanted upper-side front vent ports, stepped two-tone side recess outline,
 *   and dual 3+3 rounded-bottom CNC rear cocking slot pockets framing the center racker!
 * - True punched right-side ejection port & top barrel-revealing lightening windows!
 */
function buildHollowCncSlideSegment(target, xStart, xEnd, slideBaseY, style, mMain, mAccent, mDark, opts = {}) {
  const segLen = xEnd - xStart;
  const wallH = 1.66;
  const wallThick = 0.28;
  const halfW = 1.15;
  const topY = slideBaseY + 2.06;
  const ejectX = -1.95;
  const { isRearSeg = true, isFrontSeg = true, mBarrel = null } = opts;

  const frontZoneStart = Math.max(xStart + 1.0, 2.25);
  const frontZoneEnd = xEnd - 0.65;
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
      wall.holes.push(makeRoundedRectPath(ejectX, slideBaseY + 1.24, 3.05, 0.78, 0.14));
    }

    // Style-specific TRUE through-cut CNC lightening windows on both sides
    if (frontSpan > 1.7) {
      if (style === 'drblack_type_y') {
        // Modeled directly from Bang Bang photo: Dr. Black Aluminum Slide Type Y!
        // 3 aggressive forward-raked slanted gill windows up front
        const gillCnt = frontSpan > 4.0 ? 3 : 2;
        for (let i = 0; i < gillCnt; i++) {
          const gx = frontZoneEnd - 0.85 - i * 1.18;
          if (gx > frontZoneStart + 0.6) {
            wall.holes.push(makeParallelogramHole(gx, slideBaseY + 0.94, 0.56, 0.86, 0.28));
          }
        }
        // Long dramatic central open spine window exposing barrel & chamber transition
        const midWinX0 = Math.max(xStart + 4.8, -0.2);
        const midWinX1 = Math.min(frontZoneEnd - (gillCnt * 1.18) - 0.45, 3.6);
        if (midWinX1 - midWinX0 > 1.4) {
          wall.holes.push(makePolyHole([
            [midWinX0, slideBaseY + 0.52],
            [midWinX1, slideBaseY + 0.52],
            [midWinX1 + 0.35, slideBaseY + 1.18],
            [midWinX0 + 0.28, slideBaseY + 1.18],
          ]));
        }
        // Rear skeleton truss cutouts behind ejection port (exact Type Y rear cuts!)
        if (isRearSeg && xStart < -5.2) {
          wall.holes.push(makePolyHole([
            [xStart + 0.78, slideBaseY + 0.50],
            [xStart + 2.38, slideBaseY + 0.50],
            [xStart + 2.66, slideBaseY + 1.04],
            [xStart + 1.08, slideBaseY + 1.04],
          ]));
          wall.holes.push(makePolyHole([
            [xStart + 3.05, slideBaseY + 0.56],
            [xStart + 4.35, slideBaseY + 0.56],
            [xStart + 4.55, slideBaseY + 1.18],
            [xStart + 3.28, slideBaseY + 1.18],
          ]));
        }
      } else if (style === 'edge_shield_hex') {
        // Modeled directly from Bang Bang photo: EDGE Custom Shield Honeycomb Hex Slide!
        const hexR = 0.34;
        const dx = 0.84;
        const startX = frontZoneStart + 0.55;
        const cols = Math.max(2, Math.min(5, Math.floor((frontSpan - 0.6) / dx)));
        for (let c = 0; c < cols; c++) {
          const hx = startX + c * dx;
          wall.holes.push(makeHexHole(hx, slideBaseY + 1.24, hexR));
          if (c < cols - 1) {
            wall.holes.push(makeHexHole(hx + dx * 0.5, slideBaseY + 0.66, hexR * 0.94));
          }
        }
      } else if (style === 'hypertek_sight_tracker') {
        // Hypertek SV Style Sight Tracker: clean solid competition wall (recessed panel + fine serrations added below)
      } else if (style === 'limcat_open') {
        // 4 aggressive forward-raked upper-side oval/parallelogram ports
        const count = frontSpan > 4.2 ? 4 : 3;
        const portZoneStart = frontZoneStart + 0.55;
        const portZoneSpan = Math.min(frontSpan - 1.1, 4.1);
        for (let i = 0; i < count; i++) {
          const wx = portZoneStart + i * (portZoneSpan / Math.max(count - 1, 1));
          wall.holes.push(makeSlantedPillHole(wx, slideBaseY + 1.28, 0.56, 0.68, 0.22));
        }
      } else if (style === 'edge_mega') {
        const w1 = frontZoneStart + frontSpan * 0.28;
        const w2 = frontZoneStart + frontSpan * 0.72;
        const winW = Math.min(2.0, frontSpan * 0.31);
        wall.holes.push(makeParallelogramHole(w1, slideBaseY + 0.98, winW, 0.74, -0.22));
        wall.holes.push(makeParallelogramHole(w2, slideBaseY + 0.98, winW, 0.74, -0.22));
      } else if (style === 'lacapa_hyper') {
        const count = frontSpan > 4.4 ? 3 : 2;
        for (let i = 0; i < count; i++) {
          const wx = frontZoneStart + 0.85 + i * ((frontSpan - 1.3) / Math.max(count - 1, 1));
          wall.holes.push(makeDiamondHole(wx, slideBaseY + 1.00, 0.68, 0.48));
        }
      } else if (style === 'split_naviara') {
        const count = frontSpan > 4.0 ? 3 : 2;
        for (let i = 0; i < count; i++) {
          const wx = frontZoneStart + 0.65 + i * ((frontSpan - 0.9) / count);
          wall.holes.push(makeParallelogramHole(wx, slideBaseY + 1.02, 0.78, 0.68, -0.18));
        }
      } else if (style === 'gsb_2k11') {
        if (frontSpan > 3.0) {
          wall.holes.push(makeRoundedRectPath(frontZoneStart + frontSpan * 0.5, slideBaseY + 1.18, frontSpan * 0.44, 0.30, 0.11));
        }
      }
    }

    addExtrude(target, wall, wallThick, 0.032, mMain, 0, 0, side * (halfW - wallThick / 2), 0, 0, 0, true, 10);

    // Sleek machined lower two-tone chamfer rail & bevel trim
    addBox(target, segLen - 0.14, 0.15, 0.07, (xStart + xEnd) / 2, slideBaseY + 0.14, side * (halfW + 0.015), mAccent);

    // Style-specific sculpted CNC recessed side pockets & rear cocking serration slots
    if (style === 'hypertek_sight_tracker') {
      // Central elongated smooth recessed side panel (exact Hypertek SV Sight Tracker photo!)
      const pMid = (xStart + xEnd) / 2 - 0.35;
      const pLen = Math.max(2.5, segLen * 0.36);
      const panelShape = makeRoundedRectShape(pLen, 0.82, 0.18);
      addExtrude(target, panelShape, 0.04, 0.015, mAccent, pMid, slideBaseY + 0.78, side * (halfW + 0.016), 0, 0, 0, false, 10);
      // Front & rear crisp checkered fishscale grip bands
      if (frontSpan > 2.0) {
        for (let i = 0; i < 6; i++) {
          const sx = frontZoneStart + 0.35 + i * 0.56;
          if (sx < xEnd - 0.45) {
            addBox(target, 0.16, 1.24, 0.07, sx, slideBaseY + 0.86, side * (halfW + 0.02), mDark, 0, 0, 0.18);
          }
        }
      }
      if (isRearSeg) {
        for (let i = 0; i < 6; i++) {
          const sx = xStart + 0.65 + i * 0.48;
          if (sx < ejectX - 1.9) {
            addBox(target, 0.16, 1.24, 0.07, sx, slideBaseY + 0.86, side * (halfW + 0.02), mDark, 0, 0, 0.18);
          }
        }
      }
    } else if (style === 'edge_shield_hex') {
      // Rear engraved hexagonal rear cocking cells + angled forward transition step (exact EDGE Shield photo!)
      if (isRearSeg) {
        const hexCell = new THREE.Shape();
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          const px = Math.cos(a) * 0.22;
          const py = Math.sin(a) * 0.22;
          if (k === 0) hexCell.moveTo(px, py);
          else hexCell.lineTo(px, py);
        }
        hexCell.closePath();
        for (let c = 0; c < 4; c++) {
          const cx = xStart + 0.80 + c * 0.64;
          if (cx < ejectX - 1.8) {
            addExtrude(target, hexCell, 0.06, 0.01, mAccent, cx, slideBaseY + 1.12, side * (halfW + 0.018), 0, 0, 0, false, 6);
            addExtrude(target, hexCell, 0.06, 0.01, mAccent, cx + 0.32, slideBaseY + 0.62, side * (halfW + 0.018), 0, 0, 0, false, 6);
          }
        }
      }
      addBox(target, 0.11, 1.25, 0.08, frontZoneStart - 0.15, slideBaseY + 0.88, side * (halfW + 0.02), mAccent, 0, 0, -0.45);
    } else if (style === 'drblack_type_y') {
      // Subtle angled CNC accent ribs framing Type-Y skeleton windows
      addBox(target, segLen - 0.4, 0.12, 0.07, (xStart + xEnd) / 2, slideBaseY + 1.54, side * (halfW + 0.018), mAccent);
    } else if (style === 'limcat_open') {
      // Front stepped polygonal two-tone recess panel
      if (frontSpan > 2.2) {
        const pStart = Math.max(xStart + 0.4, 2.35);
        const pEnd = xEnd - 0.38;
        const pMid = (pStart + pEnd) / 2;
        const pLen = pEnd - pStart;
        addBox(target, pLen, 0.54, 0.05, pMid, slideBaseY + 0.54, side * (halfW + 0.018), mDark);
        addBox(target, pLen + 0.14, 0.07, 0.08, pMid, slideBaseY + 0.84, side * (halfW + 0.02), mAccent);
        addBox(target, pLen + 0.14, 0.07, 0.08, pMid, slideBaseY + 0.25, side * (halfW + 0.02), mAccent);
        addBox(target, 0.09, 0.86, 0.08, pEnd - 0.10, slideBaseY + 0.66, side * (halfW + 0.02), mAccent, 0, 0, -0.35);
      }

      if (isRearSeg) {
        const rearPocketStart = xStart + 0.35;
        const rearPocketEnd = Math.min(xEnd - 0.5, -2.55);
        if (rearPocketEnd - rearPocketStart > 3.2) {
          const rMid = (rearPocketStart + rearPocketEnd) / 2;
          const rLen = rearPocketEnd - rearPocketStart;
          addBox(target, rLen, 1.08, 0.05, rMid, slideBaseY + 0.90, side * (halfW + 0.014), mDark);
          addBox(target, rLen + 0.08, 0.08, 0.08, rMid, slideBaseY + 1.46, side * (halfW + 0.022), mAccent);
          addBox(target, rLen + 0.08, 0.08, 0.08, rMid, slideBaseY + 0.34, side * (halfW + 0.022), mAccent);

          const slotPositions = [
            xStart + 0.92, xStart + 1.42, xStart + 1.92,
            xStart + 3.72, xStart + 4.22, xStart + 4.72,
          ];
          const slotShape = makeRoundedRectShape(0.28, 0.72, 0.12);
          for (const sx of slotPositions) {
            if (sx < rearPocketEnd - 0.30) {
              addExtrude(target, slotShape, 0.07, 0.015, mAccent, sx, slideBaseY + 0.96, side * (halfW + 0.026), 0, 0, 0, false, 8);
            }
          }
          const badgeX = xStart + 2.82;
          if (badgeX < rearPocketEnd - 0.8) {
            const badgeShape = makeRoundedRectShape(0.86, 0.78, 0.14);
            addExtrude(target, badgeShape, 0.05, 0.01, mAccent, badgeX, slideBaseY + 0.92, side * (halfW + 0.018), 0, 0, 0, false, 8);
          }
        }
      }
    } else if (isRearSeg) {
      // Crisp angled CNC cocking serrations for EDGE / GSB / Naviara / LA Capa styles
      const serCount = style === 'gsb_2k11' ? 8 : 6;
      const tilt = style === 'edge_mega' || style === 'lacapa_hyper' ? -0.24 : style === 'gsb_2k11' ? 0.12 : -0.14;
      for (let i = 0; i < serCount; i++) {
        const sx = xStart + 0.85 + i * 0.39;
        if (sx < xEnd - 0.55 && sx < ejectX - 1.85) {
          addBox(target, 0.13, 1.16, 0.08, sx, slideBaseY + 0.92, side * (halfW + 0.02), mAccent, 0, 0, tilt);
          addBox(target, 0.08, 1.14, 0.05, sx + 0.15, slideBaseY + 0.92, side * (halfW + 0.01), mDark, 0, 0, tilt);
        }
      }
    }

    // Front serrations on Kimber 2K11
    if (style === 'gsb_2k11' && frontSpan > 2.2) {
      for (let i = 0; i < 5; i++) {
        const sx = frontZoneStart + 0.4 + i * 0.42;
        if (sx < frontZoneEnd - 0.3) {
          addBox(target, 0.13, 0.92, 0.08, sx, slideBaseY + 0.66, side * (halfW + 0.02), mAccent, 0, 0, 0.16);
        }
      }
    }
  });

  // Angled Tri-Top 45° Shoulder Chamfers (Left & Right)
  const shoulderLen = segLen - 0.06;
  const midX = (xStart + xEnd) / 2;
  [-1, 1].forEach((side) => {
    if (side === 1 && ejectX > xStart + 1.1 && ejectX < xEnd - 1.1) {
      const rearLen = (ejectX - 1.52) - xStart;
      const frontLen = xEnd - (ejectX + 1.52);
      if (rearLen > 0.3) {
        addBox(target, rearLen, 0.50, 0.22, xStart + rearLen / 2, slideBaseY + 1.80, side * 0.89, mAccent, side * 0.74, 0, 0);
      }
      if (frontLen > 0.3) {
        addBox(target, frontLen, 0.50, 0.22, xEnd - frontLen / 2, slideBaseY + 1.80, side * 0.89, mAccent, side * 0.74, 0, 0);
      }
    } else {
      addBox(target, shoulderLen, 0.50, 0.22, midX, slideBaseY + 1.80, side * 0.89, mAccent, side * 0.74, 0, 0);
    }
  });

  // Top Flat Crown Deck with REAL punched ejection port & top barrel-cooling windows!
  const roofW = 1.44;
  const roofShape = new THREE.Shape();
  roofShape.moveTo(xStart, -roofW / 2);
  roofShape.lineTo(xEnd, -roofW / 2);
  roofShape.lineTo(xEnd, roofW / 2);
  roofShape.lineTo(xStart, roofW / 2);
  roofShape.closePath();

  if (ejectX > xStart + 1.1 && ejectX < xEnd - 1.1) {
    roofShape.holes.push(makeRoundedRectPath(ejectX, 0.12, 3.05, 1.04, 0.14));
  }

  if (frontSpan > 1.7 && style !== 'gsb_2k11' && style !== 'hypertek_sight_tracker') {
    if (style === 'drblack_type_y') {
      // Front open barrel top window + 3 dramatic open rib slots (exact Dr. Black Type Y photo!)
      const frontWinEnd = xEnd - 0.95;
      const frontWinStart = Math.max(frontZoneStart + 1.55, frontWinEnd - 3.6);
      if (frontWinEnd - frontWinStart > 1.2) {
        roofShape.holes.push(makeRoundedRectPath((frontWinStart + frontWinEnd) / 2, 0, frontWinEnd - frontWinStart, 0.92, 0.16));
      }
      // 3 crisp transverse top bridge vent slots ahead of ejection port
      for (let i = 0; i < 3; i++) {
        const rx = frontZoneStart + 0.10 + i * 0.48;
        if (rx < frontWinStart - 0.25) {
          roofShape.holes.push(makeRoundedRectPath(rx, 0, 0.24, 0.94, 0.08));
        }
      }
    } else if (style === 'edge_shield_hex') {
      // Honeycomb hexagonal top vents matching EDGE Shield photo!
      const dx = 0.92;
      const cnt = Math.max(2, Math.min(5, Math.floor((frontSpan - 0.5) / dx)));
      for (let i = 0; i < cnt; i++) {
        const hx = frontZoneStart + 0.55 + i * dx;
        roofShape.holes.push(makeHexHole(hx, 0, 0.38));
      }
    } else if (style === 'limcat_open') {
      const cnt = frontSpan > 4.2 ? 4 : 3;
      const pStart = frontZoneStart + 0.55;
      const pSpan = Math.min(frontSpan - 1.1, 4.1);
      for (let i = 0; i < cnt; i++) {
        const wx = pStart + i * (pSpan / Math.max(cnt - 1, 1));
        roofShape.holes.push(makeRoundedRectPath(wx, 0, 0.64, 0.82, 0.16));
      }
    } else if (style === 'edge_mega' || style === 'lacapa_hyper') {
      roofShape.holes.push(makeRoundedRectPath(frontZoneStart + frontSpan * 0.5, 0, frontSpan * 0.56, 0.78, 0.18));
    } else if (style === 'split_naviara') {
      roofShape.holes.push(makeRoundedRectPath(frontZoneStart + frontSpan * 0.5, 0, frontSpan * 0.50, 0.72, 0.16));
    }
  }

  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 1,
  });
  roofGeo.rotateX(Math.PI / 2);
  const roofMesh = new THREE.Mesh(roofGeo, mMain);
  roofMesh.position.set(0, topY, 0);
  roofMesh.castShadow = true;
  target.add(roofMesh);

  // Dr. Black Type-Y raised 3-rib sculpted CNC bridge crown ahead of ejection port!
  if (style === 'drblack_type_y' && frontSpan > 2.2) {
    for (let i = 0; i < 3; i++) {
      const bx = frontZoneStart - 0.14 + i * 0.48;
      addBox(target, 0.22, 0.16, 1.56, bx, topY + 0.05, 0, mAccent);
    }
  }

  // Hypertek SV Sight Tracker flush-inlaid top barrel island rib (exact Bang Bang Sight Tracker photo!)
  if (style === 'hypertek_sight_tracker' && isFrontSeg && frontSpan > 2.0) {
    const islandStart = Math.max(ejectX + 1.65, frontZoneStart - 0.35);
    const islandEnd = xEnd - 0.06;
    const islandLen = islandEnd - islandStart;
    const islandMid = (islandStart + islandEnd) / 2;
    addBox(target, islandLen + 0.08, 0.08, 0.96, islandMid, topY + 0.01, 0, mDark);
    addBox(target, islandLen, 0.12, 0.84, islandMid, topY + 0.04, 0, mBarrel || mAccent);
  }

  // Subtle flat anti-glare top rib on rear deck
  if (isRearSeg) {
    addBox(target, 2.8, 0.04, 0.54, xStart + 2.3, topY + 0.025, 0, mAccent);
  }

  // Front muzzle bulkhead faceplate + authentic 2011 lower recoil-plug tunnel chin!
  if (isFrontSeg) {
    const face = new THREE.Shape();
    face.moveTo(-1.10, slideBaseY + 0.05);
    face.lineTo(1.10, slideBaseY + 0.05);
    face.lineTo(1.10, slideBaseY + 1.62);
    face.lineTo(0.70, topY - 0.04);
    face.lineTo(-0.70, topY - 0.04);
    face.lineTo(-1.10, slideBaseY + 1.62);
    face.closePath();

    const barrelHole = new THREE.Path();
    barrelHole.absarc(0, 2.58, 0.66, 0, Math.PI * 2, true);
    face.holes.push(barrelHole);

    const plugHole = new THREE.Path();
    plugHole.absarc(0, slideBaseY + 0.46, 0.40, 0, Math.PI * 2, true);
    face.holes.push(plugHole);

    addExtrude(target, face, 0.30, 0.025, mMain, xEnd - 0.16, 0, 0, 0, Math.PI / 2, 0, true, 16);

    // Authentic 1911/2011 stepped lower recoil-plug chin tunnel under the forward nose of the slide
    // (seen clearly in Bang Bang Dr. Black Type Y, EDGE Shield, and Revanchist Keep Pace photos!)
    const chinLen = Math.min(3.4, Math.max(1.8, segLen * 0.22));
    const chinMidX = xEnd - chinLen / 2 - 0.06;
    addCyl(target, 0.62, 0.62, chinLen, 18, chinMidX, slideBaseY - 0.12, 0, mMain, 0, 0, Math.PI / 2, false);
    addCyl(target, 0.40, 0.40, 0.32, 14, xEnd - 0.08, slideBaseY - 0.12, 0, mDark, 0, 0, Math.PI / 2);
  }

  // Rear slide breech & extractor / firing pin stop plate
  if (isRearSeg) {
    addBox(target, 0.30, 1.72, 2.02, xStart + 0.16, slideBaseY + 0.90, 0, mMain);
    addBox(target, 0.16, 1.32, 1.28, xStart - 0.02, slideBaseY + 0.90, 0, mDark);
    addCyl(target, 0.14, 0.14, 0.22, 12, xStart - 0.07, slideBaseY + 1.02, 0, mAccent, 0, 0, Math.PI / 2);
    addCyl(target, 0.10, 0.10, 0.20, 10, xStart - 0.05, slideBaseY + 1.20, 0.50, mAccent, 0, 0, Math.PI / 2);
  }
}

/**
 * Shared 2011 CNC grip cross-section helper so textured hull, smooth bottom collar,
 * checkered mainspring housing, and top cheek rim share sub-millimeter CAD alignment.
 */
function sample2011GripCrossSection(theta, frontX, rearX, halfW) {
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);
  const isFront = cosT >= 0;
  const exp = isFront ? 2.55 : 4.25;
  const sx = Math.sign(cosT) * Math.pow(Math.abs(cosT), 2 / exp);
  const sz = Math.sign(sinT) * Math.pow(Math.abs(sinT), 2 / exp);
  const x = isFront ? sx * frontX : (-sx) * rearX;
  const z = sz * halfW;
  return { x, z, cosT, sinT };
}

/**
 * Top contour height yTop(theta) of the 2011 CNC grip in gripPivot local space:
 * - Sweeps continuously up into rounded semicircular Left & Right cheek ears
 * - Steps cleanly down at the rear backstrap into the grip-safety saddle notch
 * - Meets the trigger-guard upper bridge cleanly at the frontstrap
 */
function sample2011GripTopY(theta) {
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);
  const sideMask = Math.pow(Math.abs(sinT), 2.4);

  const earArch = Math.max(0, 1 - Math.pow((cosT + 0.12) / 0.88, 2));
  const earRise = Math.pow(earArch, 0.72) * 1.32 * sideMask;

  const rearDip = cosT < -0.55 ? Math.pow((-cosT - 0.55) / 0.45, 1.5) * 0.92 : 0;
  const frontDip = cosT > 0.62 ? Math.pow((cosT - 0.62) / 0.38, 1.4) * 0.30 : 0;

  return -0.62 + earRise - rearDip - frontDip;
}

function createPrecision2011GripGeometry(yBot = -8.06) {
  const rings = 32;
  const segs = 64;
  const positions = [];
  const uvs = [];
  const indices = [];

  const midPts = [];
  const arcCum = [0];
  for (let j = 0; j <= segs; j++) {
    const theta = (j / segs) * Math.PI * 2;
    const p = sample2011GripCrossSection(theta, 2.04, -2.08, 1.38);
    midPts.push(p);
    if (j > 0) {
      const prev = midPts[j - 1];
      arcCum.push(arcCum[j - 1] + Math.hypot(p.x - prev.x, p.z - prev.z));
    }
  }
  const totalPerim = arcCum[segs];
  const uRepeats = 3;
  const tileWorldSize = totalPerim / uRepeats;

  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    for (let j = 0; j <= segs; j++) {
      const theta = (j / segs) * Math.PI * 2;
      const yTop = sample2011GripTopY(theta) - 0.08;
      const y = yTop + t * (yBot - yTop);
      const hFrac = THREE.MathUtils.clamp((0.8 - y) / (0.8 - yBot), 0, 1);

      const upperThroatPinch = Math.exp(-Math.pow((hFrac - 0.24) / 0.11, 2));
      const frontX = 1.98 + hFrac * 0.14 - upperThroatPinch * 0.12;
      const rearX  = -2.02 - hFrac * 0.15;
      const halfW  = 1.35 + hFrac * 0.075;

      const pt = sample2011GripCrossSection(theta, frontX, rearX, halfW);
      const frontSideMask = Math.max(0, pt.cosT) * Math.abs(pt.sinT);
      const relief = upperThroatPinch * frontSideMask * 0.08;

      const vx = pt.x - Math.sign(pt.x) * relief * 0.5;
      const vz = pt.z - Math.sign(pt.z) * relief * 0.65;

      positions.push(vx, y, vz);
      uvs.push(arcCum[j] / tileWorldSize, (y - yBot) / tileWorldSize);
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

function create2011GripTopRimAndCavityGeometry(yBot = -8.06) {
  const segs = 64;
  const profile = [
    [-0.10, 0.00],
    [-0.02, 0.02],
    [ 0.02, 0.08],
    [ 0.01, 0.18],
    [-0.04, 0.24],
    [-2.05, 0.26],
  ];
  const pCount = profile.length;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let k = 0; k < pCount; k++) {
    const [dyOff, inset] = profile[k];
    for (let j = 0; j <= segs; j++) {
      const theta = (j / segs) * Math.PI * 2;
      const yTop = sample2011GripTopY(theta);
      const y = yTop + dyOff;
      const hFrac = THREE.MathUtils.clamp((0.8 - (yTop - 0.08)) / (0.8 - yBot), 0, 1);

      const frontX = Math.max(0.6, (1.98 + hFrac * 0.14) - inset);
      const rearX  = Math.min(-0.6, (-2.02 - hFrac * 0.15) + inset);
      const halfW  = Math.max(0.5, (1.35 + hFrac * 0.075) - inset);

      const pt = sample2011GripCrossSection(theta, frontX, rearX, halfW);
      positions.push(pt.x, y, pt.z);
      uvs.push(j / segs, k / (pCount - 1));
    }
  }

  const stride = segs + 1;
  for (let k = 0; k < pCount - 1; k++) {
    for (let j = 0; j < segs; j++) {
      const a = k * stride + j;
      const b = (k + 1) * stride + j;
      const c = (k + 1) * stride + (j + 1);
      const d = k * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function create2011GripBottomCollarGeometry(yTop = -8.04, yEnd = -8.92) {
  const segs = 64;
  const rings = [
    [yTop,        0.000],
    [yTop - 0.05, 0.012],
    [yTop - 0.23, 0.012],
    [yTop - 0.27, -0.054],
    [yTop - 0.36, -0.054],
    [yTop - 0.40, 0.016],
    [yTop - 0.60, 0.022],
    [yTop - 0.67, -0.020],
    [yEnd,        -0.020],
  ];

  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i < rings.length; i++) {
    const [y, dr] = rings[i];
    for (let j = 0; j <= segs; j++) {
      const theta = (j / segs) * Math.PI * 2;
      const sideBridge = Math.max(0, (Math.abs(Math.sin(theta)) - 0.94) / 0.06);
      const localDr = dr < -0.03 ? dr * (1 - sideBridge * 0.72) : dr;
      const pt = sample2011GripCrossSection(theta, 2.12 + localDr, -2.17 - localDr, 1.425 + localDr);
      positions.push(pt.x, y, pt.z);
      uvs.push(j / segs, i / (rings.length - 1));
    }
  }

  const stride = segs + 1;
  for (let i = 0; i < rings.length - 1; i++) {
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
  return geo;
}

function createCheckeredMainspringHousingGeometry(yTop = -2.78, yBot = -8.70) {
  const rings = 18;
  const arcSegs = 20;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    const y = yTop + t * (yBot - yTop);
    const topBevel = t < 0.05 ? Math.sin((t / 0.05) * (Math.PI / 2)) : 1.0;
    const protrude = (0.23 + Math.sin(t * Math.PI) * 0.045) * topBevel;
    const baseRearX = -2.04 - t * 0.14;
    const halfW = 0.86 * (0.94 + t * 0.06);

    for (let j = 0; j <= arcSegs; j++) {
      const u = j / arcSegs;
      const phi = (u - 0.5) * Math.PI;
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);
      const x = baseRearX - Math.pow(Math.max(0, cosP), 0.72) * protrude;
      const z = -sinP * halfW;
      positions.push(x, y, z);
      uvs.push(u, 1 - t);
    }
  }

  const stride = arcSegs + 1;
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < arcSegs; j++) {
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
  return geo;
}

/**
 * Seamless Lofted CNC Flared Limcat 2011 Competition Magwell:
 * - Sloped 45° beveled upper transition widening out cleanly from grip base
 * - Crisp stepped horizontal shoulder facet catching bright specular highlights
 * - Sleek flared lower rim lip + deep hollow beveled internal reload funnel!
 */
function createMachined2011MagwellGeometry(mwL, mwW, mwH) {
  const segs = 56;
  const baseL = 2.26;
  const baseW = 1.50;
  const targetL = mwL / 2;
  const targetW = mwW / 2;
  const innerTopL = 1.92;
  const innerTopW = 1.14;
  const innerBotL = targetL - 0.34;
  const innerBotW = targetW - 0.34;

  const profile = [
    [baseL + 0.04,                                   baseW + 0.04,                                   0.04],
    [baseL + 0.16,                                   baseW + 0.16,                                  -0.06],
    [baseL + (targetL - baseL) * 0.45,               baseW + (targetW - baseW) * 0.45,              -mwH * 0.28],
    [baseL + (targetL - baseL) * 0.72,               baseW + (targetW - baseW) * 0.72,              -mwH * 0.56],
    [targetL - 0.06,                                 targetW - 0.06,                                -mwH * 0.76],
    [targetL,                                        targetW,                                       -mwH * 0.88],
    [targetL - 0.04,                                 targetW - 0.04,                                -mwH * 0.96],
    [targetL - 0.14,                                 targetW - 0.14,                                -mwH],
    [innerBotL,                                      innerBotW,                                     -mwH],
    [innerBotL - 0.10,                               innerBotW - 0.10,                              -mwH * 0.86],
    [innerTopL,                                      innerTopW,                                     -mwH * 0.12],
    [innerTopL + 0.06,                               innerTopW + 0.06,                               0.04],
    [baseL + 0.04,                                   baseW + 0.04,                                   0.04],
  ];

  const pCount = profile.length;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let k = 0; k < pCount; k++) {
    const [rx, rz, py] = profile[k];
    for (let j = 0; j <= segs; j++) {
      const theta = (j / segs) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const exp = cosT >= 0 ? 2.45 : 2.95;
      const sx = Math.sign(cosT) * Math.pow(Math.abs(cosT), 2 / exp);
      const sz = Math.sign(sinT) * Math.pow(Math.abs(sinT), 2 / exp);
      positions.push(sx * rx - 0.04, py, sz * rz);
      uvs.push(j / segs, k / (pCount - 1));
    }
  }

  const stride = segs + 1;
  for (let k = 0; k < pCount - 1; k++) {
    for (let j = 0; j < segs; j++) {
      const a = k * stride + j;
      const b = (k + 1) * stride + j;
      const c = (k + 1) * stride + (j + 1);
      const d = k * stride + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const norm = geo.attributes.normal;
  for (let k = 0; k < pCount; k++) {
    const a = k * stride;
    const b = k * stride + segs;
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
 * High-Cut Upswept Limcat / Infinity Competition Beavertail Grip Safety:
 * - Graceful thin upswept rear ducktail tip curving smoothly upward
 * - Deep high-cut concave web-of-hand arch
 * - Sculpted concave top hammer cradle channel + rounded lower Palm Memory Bump!
 */
function createErgonomicInfinityGripSafetyGeometry() {
  const spineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-10.55, 1.38, 0), // Gracefully upswept sleek ducktail tip
    new THREE.Vector3(-9.78,  1.12, 0), // Thin concave tang waist
    new THREE.Vector3(-8.80,  0.96, 0), // Tang throat under hammer
    new THREE.Vector3(-8.22,  0.44, 0), // Deep high-cut concave web-of-hand arch
    new THREE.Vector3(-7.96, -0.32, 0), // Upper backstrap blend
    new THREE.Vector3(-8.04, -1.24, 0), // Mid palm backstrap
    new THREE.Vector3(-8.36, -1.98, 0), // Sculpted Palm Memory Bump peak
    new THREE.Vector3(-8.08, -2.62, 0), // Seamless taper into checkered MSH top
  ]);

  const uSteps = 28;
  const vSteps = 20;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= uSteps; i++) {
    const u = i / uSteps;
    const pt = spineCurve.getPoint(u);
    const tangent = spineCurve.getTangent(u).normalize();
    const normalXY = new THREE.Vector3(-tangent.y, tangent.x, 0).normalize();
    if (u < 0.35 && normalXY.y < 0) normalXY.negate();
    if (u >= 0.35 && normalXY.x > 0) normalXY.negate();

    const tipRound = u < 0.14 ? Math.sin((u / 0.14) * (Math.PI / 2)) : 1.0;
    const tailRound = u > 0.90 ? Math.cos(((u - 0.90) / 0.10) * (Math.PI / 2)) * 0.72 + 0.28 : 1.0;
    const memBump = Math.exp(-Math.pow((u - 0.80) / 0.14, 2));

    const halfW = (0.74 + (u < 0.3 ? 0.14 : 0) + memBump * 0.08) * tipRound * tailRound;
    const thickOut = (0.20 + memBump * 0.22) * tipRound * tailRound;
    const thickIn = (0.48 - (u < 0.24 ? 0.24 : 0)) * tipRound * tailRound;

    const hammerChannel = (u > 0.06 && u < 0.42)
      ? Math.sin(((u - 0.06) / 0.36) * Math.PI) * 0.22
      : 0;

    for (let j = 0; j <= vSteps; j++) {
      const v = j / vSteps;
      const ang = v * Math.PI * 2;
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);

      let radial = cosA >= 0 ? cosA * thickOut : cosA * thickIn;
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
  const slideRearX = -8.40;
  const slideFrontX = is43 ? 7.15 : 9.20;
  const slideLen = slideFrontX - slideRearX;
  const slideBaseY = 1.48;
  const slideTopY = slideBaseY + 2.06; // 3.54 — authentic sleek 2011 slide height!
  const boreY = 2.58;

  const gripSurfaceOverride =
    config.gripStyle === 'limcat_cnc' ? 'limcat_tri'
    : config.gripStyle === 'limcat_checkered' ? 'limcat_checkered'
    : config.gripStyle === 'gsb_nexus' ? 'nexus_wave'
    : config.gripStyle === 'cnc_vulcan' ? 'vulcan_dimple'
    : config.gripStyle === 'stippled_treebark' ? 'treebark'
    : config.gripStyle === 'drblack_skeleton' ? 'brushed'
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
  const mGripSmooth  = createPartMaterial(
    config.finishes.grip,
    config.gripStyle === 'stippled_treebark' || config.gripStyle === 'polymer_classic' ? null : 'brushed'
  );
  const mGripMsh     = createPartMaterial(config.finishes.grip, 'msh_checkering');
  const mGripInsert  = createPartMaterial(config.finishes.gripInsert, 'sandpaper');
  const mBarrel      = createPartMaterial(config.finishes.outerBarrel);
  const mGuideRod    = createPartMaterial(config.finishes.guideRod || { finishId: 'brushed_silver' });
  const mGuidePlug   = createPartMaterial(config.finishes.guidePlug || config.finishes.guideRod || { finishId: 'gunmetal_grey' });
  const mComp        = createPartMaterial(config.finishes.compensator);
  const mMagwell     = createPartMaterial(config.finishes.magwell);
  const mTrigger     = createPartMaterial(config.finishes.trigger);
  const mHammer      = createPartMaterial(config.finishes.hammer);
  const mSafeties    = createPartMaterial(config.finishes.safeties);
  const mOpticMount  = createPartMaterial(config.finishes.opticMount);
  const mOpticLattice = createPartMaterial(config.finishes.opticMount, 'optic_lattice', {
    accentHex: resolveSpecColorHex(config.finishes.trigger),
  });
  const mRedDotBody  = createPartMaterial(config.finishes.redDot);
  const mRacker      = createPartMaterial(config.finishes.slideRacker);
  const mThumbRest   = createPartMaterial(config.finishes.thumbRest);
  const mThumbRestPad = createPartMaterial(config.finishes.thumbRest, 'msh_checkering');
  const mMagPad      = createPartMaterial(config.finishes.magBasePad);

  const mDarkRecess = new THREE.MeshStandardMaterial({ color: 0x0a0c10, metalness: 0.45, roughness: 0.78 });
  const mSteelPin   = new THREE.MeshStandardMaterial({ color: 0xd0d6de, metalness: 0.94, roughness: 0.20 });
  const mBrassInner = new THREE.MeshStandardMaterial({ color: 0xd8a842, metalness: 0.92, roughness: 0.24 });
  const mMagBody    = new THREE.MeshStandardMaterial({ color: 0x2a2f38, metalness: 0.88, roughness: 0.30 });
  const mLensGlass  = new THREE.MeshStandardMaterial({
    color: 0x2692b8, metalness: 0.28, roughness: 0.06, transparent: true, opacity: 0.30, depthWrite: false,
  });
  const mGreenLens  = new THREE.MeshStandardMaterial({
    color: 0x34d399, emissive: 0x064e3b, emissiveIntensity: 0.45, metalness: 0.32, roughness: 0.06, transparent: true, opacity: 0.36, depthWrite: false,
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
  // 1. TRUE HOLLOW SLEEK 2011 CNC SLIDE (Single-Piece OR Split Naviara)
  // =========================================================================
  const isSplit = config.slideStyle === 'split_naviara';
  const slideGroup = registerPart('slide', [0, 4.6, 0]);
  const slideFrontFixedGroup = registerPart('slideFrontFixed', [3.6, 4.6, 0]);
  const splitX = slideRearX + slideLen * 0.60;

  if (isSplit) {
    buildHollowCncSlideSegment(slideGroup, slideRearX, splitX - 0.06, slideBaseY, 'split_naviara', mSlideMain, mSlideAccent, mDarkRecess, {
      isRearSeg: true, isFrontSeg: false, mBarrel,
    });
    buildHollowCncSlideSegment(slideFrontFixedGroup, splitX + 0.06, slideFrontX, slideBaseY, 'split_naviara', mSlideMain, mSlideAccent, mDarkRecess, {
      isRearSeg: false, isFrontSeg: true, mBarrel,
    });
    addBox(slideFrontFixedGroup, 0.14, 1.66, 2.34, splitX + 0.11, slideBaseY + 0.83, 0, mSlideAccent);
  } else {
    buildHollowCncSlideSegment(slideGroup, slideRearX, slideFrontX, slideBaseY, config.slideStyle, mSlideMain, mSlideAccent, mDarkRecess, {
      isRearSeg: true, isFrontSeg: true, mBarrel,
    });
  }

  // =========================================================================
  // 2. PRECISION OUTER BARREL & CYLINDRICAL CHAMBER w/ LOCKING LUGS
  //    (Cleanly separated from Guide Rod & Reverse Plug assembly!)
  // =========================================================================
  const barrelGroup = registerPart('outerBarrel', [5.6, 2.4, 0]);
  const ejectX = -1.95;
  const barrelExtra = config.outerBarrel === 'threaded' ? 0.85 : 0.22;
  const barrelStartX = ejectX - 1.38;
  const barrelEndX = slideFrontX + barrelExtra;
  const barrelLen = barrelEndX - barrelStartX;
  const barrelMidX = (barrelStartX + barrelEndX) / 2;

  // Stepped/tapered bull barrel body OR 6-sided LA Capa Hexcut prism!
  const shaftStartX = ejectX + 1.55;
  const shaftLen = Math.max(2.0, barrelEndX - shaftStartX);
  const shaftMidX = (shaftStartX + barrelEndX) / 2;

  if (config.outerBarrel === 'hexcut') {
    // Authentic 6-sided hexagonal prism barrel (exact LA Capa Customs 5.1 Hexcut photo!)
    const hexGeo = new THREE.CylinderGeometry(0.65, 0.63, shaftLen, 6);
    hexGeo.rotateZ(Math.PI / 2);
    hexGeo.rotateX(Math.PI / 6);
    const hexMesh = new THREE.Mesh(hexGeo, mBarrel);
    hexMesh.position.set(shaftMidX, boreY, 0);
    hexMesh.castShadow = true;
    barrelGroup.add(hexMesh);
    // 6 longitudinal CNC stadium flute channels centered along each hex flat
    for (let f = 0; f < 6; f++) {
      const ang = (f / 6) * Math.PI * 2;
      const fy = boreY + Math.cos(ang) * 0.565;
      const fz = Math.sin(ang) * 0.565;
      addBox(barrelGroup, shaftLen * 0.84, 0.14, 0.08, shaftMidX, fy, fz, mDarkRecess, ang, 0, 0);
    }
  } else {
    // Stepped bull barrel: slimmer waist near chamber -> flared bull muzzle cone (exact Revanchist .38 Super photo!)
    const waistLen = shaftLen * 0.36;
    const coneLen = shaftLen * 0.64;
    addCyl(barrelGroup, 0.58, 0.58, waistLen + 0.2, 20, shaftStartX + waistLen / 2, boreY, 0, mBarrel, 0, 0, Math.PI / 2, true);
    addCyl(barrelGroup, 0.64, 0.61, coneLen, 22, barrelEndX - coneLen / 2, boreY, 0, mBarrel, 0, 0, Math.PI / 2, true);
  }

  // Muzzle bore crown & brass inner barrel core
  addCyl(barrelGroup, 0.42, 0.42, 0.44, 16, barrelEndX - 0.14, boreY, 0, mDarkRecess, 0, 0, Math.PI / 2);
  addCyl(barrelGroup, 0.27, 0.27, 0.85, 14, barrelEndX - 0.44, boreY, 0, mBrassInner, 0, 0, Math.PI / 2);

  // Authentic 2011 Cylindrical Chamber Hood + Flat Machined Right-Side Port Face + 2 Locking Lug Ribs!
  addCyl(barrelGroup, 0.72, 0.72, 3.04, 20, ejectX + 0.04, boreY + 0.04, 0, mBarrel, 0, 0, Math.PI / 2, true);
  // Crisp flat machined ejection port side face & beveled top lock hood
  addBox(barrelGroup, 2.75, 0.78, 0.18, ejectX + 0.02, boreY + 0.12, 0.68, mBarrel);
  addBox(barrelGroup, 1.54, 0.08, 0.06, ejectX + 0.06, boreY + 0.22, 0.78, mDarkRecess);
  addBox(barrelGroup, 0.42, 0.20, 1.24, ejectX - 1.36, boreY + 0.62, 0, mBarrel);
  // 2 Crisp CNC Barrel Locking Lug Ribs ahead of chamber (exact Revanchist & Dr. Black Spiral Storm detail!)
  addCyl(barrelGroup, 0.73, 0.73, 0.12, 20, ejectX + 1.18, boreY + 0.04, 0, mDarkRecess, 0, 0, Math.PI / 2);
  addCyl(barrelGroup, 0.73, 0.73, 0.12, 20, ejectX + 1.48, boreY + 0.04, 0, mDarkRecess, 0, 0, Math.PI / 2);

  if (config.outerBarrel === 'fluted') {
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2;
      const fy = boreY + Math.cos(ang) * 0.60;
      const fz = Math.sin(ang) * 0.60;
      addBox(barrelGroup, shaftLen * 0.82, 0.12, 0.12, shaftMidX + 0.15, fy, fz, mDarkRecess, ang, 0, 0);
    }
  } else if (config.outerBarrel === 'tornado') {
    // Smooth deep swept multi-start helical flutes (exact Dr. Black Spiral Storm photo!)
    const steps = 26;
    const spiralStart = shaftStartX + 0.35;
    const spiralLen = Math.max(2.0, barrelEndX - spiralStart - 0.35);
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      const bx = spiralStart + t * spiralLen;
      for (let s = 0; s < 6; s++) {
        const ang = t * Math.PI * 2.8 + (s * Math.PI) / 3;
        const fy = boreY + Math.cos(ang) * 0.605;
        const fz = Math.sin(ang) * 0.605;
        addBox(barrelGroup, (spiralLen / steps) * 1.45, 0.11, 0.09, bx, fy, fz, mDarkRecess, ang, 0.44, 0);
      }
    }
  } else if (config.outerBarrel === 'threaded') {
    for (let i = 0; i < 6; i++) {
      addCyl(barrelGroup, 0.68, 0.68, 0.08, 18, barrelEndX - 0.14 - i * 0.13, boreY, 0, mBarrel, 0, 0, Math.PI / 2);
    }
    addCyl(barrelGroup, 0.70, 0.70, 0.18, 18, barrelEndX - 0.90, boreY, 0, mSteelPin, 0, 0, Math.PI / 2);
  }

  // =========================================================================
  // 2B. SEPARATE RECOIL SPRING GUIDE ROD & REVERSE GUIDE PLUG ASSEMBLIES
  //     (Independent 3D parts, finishes, explode vectors & blowback kinematics!
  //      Modeled directly from JK Army & Bang Bang photos: CowCow RM1,
  //      LA Capa Tornado, NexxSpeed/Dr. Black Fluted + Ringed Plug, KEKE TAC Tungsten!)
  // =========================================================================
  const guideRodGroup = registerPart('guideRod', [4.8, -1.8, 0]);
  const guidePlugGroup = registerPart('guidePlug', [8.0, -1.8, 0]);

  const guideRodStyle = config.guideRodStyle || 'cowcow_rm1';
  const guideY = slideBaseY + 0.46; // 1.94 — aligned precisely with front muzzle plug bore
  const guideRearX = ejectX + 0.95; // Seats cleanly against hop-up/frame recoil lug
  const guideFrontX = slideFrontX - 0.08;
  const guideLen = Math.max(4.6, guideFrontX - guideRearX);
  const guideMidX = (guideRearX + guideFrontX) / 2;

  // Main Guide Rod Shaft (exact diameter 0.255 = 5.1mm scale)
  addCyl(guideRodGroup, 0.255, 0.255, guideLen, 16, guideMidX, guideY, 0, mGuideRod, 0, 0, Math.PI / 2, true);
  // Front chamfered muzzle tip & hex takedown socket (visible from muzzle & during blowback!)
  addCyl(guideRodGroup, 0.22, 0.255, 0.14, 16, guideFrontX + 0.06, guideY, 0, mGuideRod, 0, 0, Math.PI / 2);
  addCyl(guideRodGroup, 0.11, 0.11, 0.12, 6, guideFrontX + 0.10, guideY, 0, mDarkRecess, 0, 0, Math.PI / 2);

  // Rear Guide Rod Head / Retaining Flange (style-specific!)
  if (guideRodStyle === 'keketac_tungsten') {
    // Oversized heavy tungsten cylindrical counterweight head (exact KEKE TAC Bang Bang photo!)
    addCyl(guideRodGroup, 0.47, 0.47, 0.72, 18, guideRearX + 0.34, guideY, 0, mGuideRod, 0, 0, Math.PI / 2, true);
    addCyl(guideRodGroup, 0.33, 0.33, 0.28, 16, guideRearX - 0.10, guideY, 0, mGuideRod, 0, 0, Math.PI / 2);
  } else if (guideRodStyle === 'cowcow_rm1') {
    // Dual-collar modular RM1 / Revanchist short-stroke base + cross takedown holes + shock buffer stack!
    addCyl(guideRodGroup, 0.43, 0.43, 0.22, 16, guideRearX + 0.10, guideY, 0, mGuideRod, 0, 0, Math.PI / 2, true);
    addCyl(guideRodGroup, 0.42, 0.42, 0.18, 16, guideRearX + 0.56, guideY, 0, mGuideRod, 0, 0, Math.PI / 2, true);
    // Anodized / Rubber Short-Stroke Shock Buffer Stack seated against rear collar!
    addCyl(guideRodGroup, 0.40, 0.40, 0.24, 16, guideRearX + 0.80, guideY, 0, mDarkRecess, 0, 0, Math.PI / 2);
    addCyl(guideRodGroup, 0.40, 0.40, 0.22, 16, guideRearX + 1.06, guideY, 0, mGuidePlug, 0, 0, Math.PI / 2);
    addCyl(guideRodGroup, 0.40, 0.40, 0.12, 16, guideRearX + 1.26, guideY, 0, mSteelPin, 0, 0, Math.PI / 2);
    // Two-piece threaded center joint seam + takedown pin hole
    addCyl(guideRodGroup, 0.262, 0.262, 0.05, 16, guideMidX + 0.35, guideY, 0, mDarkRecess, 0, 0, Math.PI / 2);
    addCyl(guideRodGroup, 0.08, 0.08, 0.54, 10, guideMidX + 0.65, guideY, 0, mDarkRecess, Math.PI / 2, 0, 0);
  } else {
    // Standard stepped rear flange collar (LA Capa Tornado / NexxSpeed / Dr. Black AGA)
    addCyl(guideRodGroup, 0.44, 0.44, 0.24, 18, guideRearX + 0.12, guideY, 0, mGuideRod, 0, 0, Math.PI / 2, true);
    addCyl(guideRodGroup, 0.34, 0.34, 0.16, 16, guideRearX - 0.06, guideY, 0, mGuideRod, 0, 0, Math.PI / 2);
    // Single competition short-stroke buffer pad
    addCyl(guideRodGroup, 0.39, 0.39, 0.22, 16, guideRearX + 0.38, guideY, 0, mGuidePlug, 0, 0, Math.PI / 2);
  }

  // Style-specific CNC machining along the Guide Rod shaft!
  if (guideRodStyle === 'lacapa_tornado') {
    // Helical swept tornado flutes along shaft (exact LA Capa Customs Tornado Guide Rod photo!)
    const tSteps = 18;
    const tStart = guideRearX + 1.0;
    const tSpan = Math.max(2.0, guideLen - 1.6);
    for (let i = 0; i < tSteps; i++) {
      const t = i / tSteps;
      const gx = tStart + t * tSpan;
      for (let s = 0; s < 3; s++) {
        const ang = t * Math.PI * 2.4 + (s * Math.PI * 2) / 3;
        addBox(guideRodGroup, (tSpan / tSteps) * 1.4, 0.06, 0.05, gx, guideY + Math.cos(ang) * 0.25, Math.sin(ang) * 0.25, mDarkRecess, ang, 0.36, 0);
      }
    }
  } else if (guideRodStyle === 'nexxspeed_fluted') {
    // Longitudinal front stadium lightening flutes + takedown holes (exact NexxSpeed JK Army photo!)
    for (let a = 0; a < 4; a++) {
      const ang = (a / 4) * Math.PI * 2;
      addBox(guideRodGroup, 1.45, 0.075, 0.06, guideFrontX - 1.15, guideY + Math.cos(ang) * 0.25, Math.sin(ang) * 0.25, mDarkRecess, ang, 0, 0);
    }
    addCyl(guideRodGroup, 0.075, 0.075, 0.54, 10, guideMidX - 0.35, guideY, 0, mDarkRecess, Math.PI / 2, 0, 0);
  }

  // Coiled Recoil Spring wrapped cleanly around the Guide Rod shaft (between buffer stack & reverse plug!)
  const springStart = guideRearX + (guideRodStyle === 'cowcow_rm1' ? 1.48 : 0.88);
  const springEnd = guideFrontX - 2.35;
  const coilCount = 13;
  if (springEnd > springStart + 1.0) {
    const coilSpan = springEnd - springStart;
    for (let i = 0; i < coilCount; i++) {
      const cx = springStart + (i / (coilCount - 1)) * coilSpan;
      const coilGeo = new THREE.TorusGeometry(0.34, 0.042, 8, 18);
      coilGeo.rotateY(Math.PI / 2);
      const coilMesh = new THREE.Mesh(coilGeo, mSteelPin);
      coilMesh.position.set(cx, guideY, 0);
      guideRodGroup.add(coilMesh);
    }
  }

  // Separate Hollow Machined Reverse Guide Plug (mounted in guidePlugGroup so it rides with slide & explodes cleanly!)
  const plugLen = is43 ? 2.15 : 2.65;
  const plugFrontX = slideFrontX - 0.05;
  const plugRearX = plugFrontX - plugLen;
  const plugMidX = (plugRearX + plugFrontX) / 2;

  // Hollow cylindrical reverse plug sleeve (outer r = 0.405, inner bore r = 0.295)
  const plugTube = new THREE.Shape();
  plugTube.absarc(0, guideY, 0.405, 0, Math.PI * 2, false);
  const plugBore = new THREE.Path();
  plugBore.absarc(0, guideY, 0.295, 0, Math.PI * 2, true);
  plugTube.holes.push(plugBore);
  addExtrude(guidePlugGroup, plugTube, plugLen, 0.02, mGuidePlug, plugMidX, 0, 0, 0, Math.PI / 2, 0, true, 18);

  // Rear retaining flange lip on reverse guide plug (exact Dr. Black / Revanchist PEEK / AM Plug photos!)
  const plugFlange = new THREE.Shape();
  plugFlange.absarc(0, guideY, 0.47, 0, Math.PI * 2, false);
  const plugFlangeHole = new THREE.Path();
  plugFlangeHole.absarc(0, guideY, 0.30, 0, Math.PI * 2, true);
  plugFlange.holes.push(plugFlangeHole);
  addExtrude(guidePlugGroup, plugFlange, 0.18, 0.015, mGuidePlug, plugRearX + 0.10, 0, 0, 0, Math.PI / 2, 0, false, 18);

  // Multi-ring CNC circumferential traction grooves on Dr. Black / NexxSpeed guide plug!
  if (guideRodStyle === 'nexxspeed_fluted' || guideRodStyle === 'lacapa_tornado') {
    const ringCount = 7;
    for (let r = 0; r < ringCount; r++) {
      const rx = plugRearX + 0.42 + r * ((plugLen - 0.72) / (ringCount - 1));
      const rGeo = new THREE.TorusGeometry(0.408, 0.02, 6, 18);
      rGeo.rotateY(Math.PI / 2);
      const rMesh = new THREE.Mesh(rGeo, mDarkRecess);
      rMesh.position.set(rx, guideY, 0);
      guidePlugGroup.add(rMesh);
    }
  }

  // =========================================================================
  // 3. PRECISION CNC COMPENSATORS (Limcat 3-Port, Revanchist INF 2-Port w/ Side Bleed,
  //    Revanchist Stac Compact 1-Port w/ Guide-Rod Ring, Revanchist Open)
  // =========================================================================
  const compGroup = registerPart('compensator', [9.2, 2.2, 0]);
  if (config.compensator !== 'none') {
    const isLimcatComp = config.compensator === 'limcat_3port';
    const isInfComp = config.compensator === 'inf_2port';
    const isStacComp = config.compensator === 'rev_stac';
    const compLen = isLimcatComp ? 4.55 : isStacComp ? 2.18 : isInfComp ? 2.92 : 3.10;
    const compStartX = slideFrontX + 0.06;
    const compEndX = compStartX + compLen;
    const compMidX = (compStartX + compEndX) / 2;

    // Cross-section profile matching the sleek tri-topped slide seamlessly
    const baffleShape = new THREE.Shape();
    baffleShape.moveTo(-1.14, slideBaseY);
    baffleShape.lineTo(1.14, slideBaseY);
    baffleShape.lineTo(1.14, slideBaseY + 1.66);
    baffleShape.lineTo(0.72, slideTopY);
    baffleShape.lineTo(-0.72, slideTopY);
    baffleShape.lineTo(-1.14, slideBaseY + 1.66);
    baffleShape.closePath();

    const boreHole = new THREE.Path();
    boreHole.absarc(0, boreY, 0.46, 0, Math.PI * 2, true);
    baffleShape.holes.push(boreHole);

    if (isLimcatComp) {
      [-1, 1].forEach((side) => {
        const cWall = new THREE.Shape();
        cWall.moveTo(compStartX, slideBaseY);
        cWall.lineTo(compEndX - 0.14, slideBaseY);
        cWall.lineTo(compEndX, slideBaseY + 0.14);
        cWall.lineTo(compEndX, slideBaseY + 1.56);
        cWall.lineTo(compEndX - 0.14, slideBaseY + 1.66);
        cWall.lineTo(compStartX, slideBaseY + 1.66);
        cWall.closePath();

        const bleedHole = new THREE.Path();
        bleedHole.absarc(compEndX - 0.44, boreY - 0.06, 0.22, 0, Math.PI * 2, true);
        cWall.holes.push(bleedHole);

        addExtrude(compGroup, cWall, 0.28, 0.025, mComp, 0, 0, side * 1.00, 0, 0, 0, true, 10);

        const fluteLen = compLen - 1.12;
        const fluteMidX = compStartX + 0.18 + fluteLen / 2;
        addBox(compGroup, fluteLen, 0.22, 0.07, fluteMidX, slideBaseY + 1.06, side * 1.13, mDarkRecess);
        addBox(compGroup, fluteLen, 0.22, 0.07, fluteMidX, slideBaseY + 0.62, side * 1.13, mDarkRecess);
        addBox(compGroup, fluteLen + 0.06, 0.10, 0.06, fluteMidX, slideBaseY + 0.84, side * 1.14, mComp);
        addBox(compGroup, compLen - 0.14, 0.50, 0.22, compMidX - 0.04, slideBaseY + 1.80, side * 0.88, mComp, side * 0.74, 0, 0);
      });

      addBox(compGroup, compLen - 0.12, 0.44, 2.08, compMidX - 0.04, slideBaseY + 0.22, 0, mComp, 0, 0, 0, true);

      const cRoof = new THREE.Shape();
      cRoof.moveTo(compStartX, -0.72);
      cRoof.lineTo(compEndX - 0.12, -0.72);
      cRoof.lineTo(compEndX - 0.12, 0.72);
      cRoof.lineTo(compStartX, 0.72);
      cRoof.closePath();
      for (let p = 0; p < 3; p++) {
        const px = compStartX + 0.92 + p * 1.06;
        cRoof.holes.push(makeRoundedRectPath(px, 0, 0.66, 0.92, 0.16));
      }
      const cRoofGeo = new THREE.ExtrudeGeometry(cRoof, {
        depth: 0.22, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1,
      });
      cRoofGeo.rotateX(Math.PI / 2);
      const cRoofMesh = new THREE.Mesh(cRoofGeo, mComp);
      cRoofMesh.position.set(0, slideTopY, 0);
      cRoofMesh.castShadow = true;
      compGroup.add(cRoofMesh);

      for (let i = 0; i < 4; i++) {
        const bx = compStartX + 0.26 + i * ((compLen - 0.48) / 3);
        addExtrude(compGroup, baffleShape, 0.26, 0.02, mComp, bx, 0, 0, 0, Math.PI / 2, 0, true, 12);
      }
      addCyl(compGroup, 0.42, 0.42, compLen - 0.2, 16, compMidX, boreY, 0, mDarkRecess, 0, 0, Math.PI / 2);
    } else if (isStacComp) {
      // Modeled directly from Bang Bang photo: Revanchist 14mm CCW Stac Style Compact 1-Port Comp!
      [-1, 1].forEach((side) => {
        const sWall = new THREE.Shape();
        sWall.moveTo(compStartX, slideBaseY + 0.18);
        sWall.lineTo(compEndX - 0.18, slideBaseY + 0.18);
        sWall.lineTo(compEndX, slideBaseY + 0.36);
        sWall.lineTo(compEndX, slideBaseY + 1.54);
        sWall.lineTo(compEndX - 0.18, slideBaseY + 1.66);
        sWall.lineTo(compStartX, slideBaseY + 1.66);
        sWall.closePath();
        addExtrude(compGroup, sWall, 0.30, 0.03, mComp, 0, 0, side * 0.99, 0, 0, 0, true, 10);
        addBox(compGroup, compLen - 0.18, 0.50, 0.22, compMidX - 0.04, slideBaseY + 1.80, side * 0.88, mComp, side * 0.74, 0, 0);
        // Crisp stepped rear flank shoulder facet (exact Stac photo!)
        addBox(compGroup, 0.82, 1.38, 0.08, compStartX + 0.42, slideBaseY + 0.94, side * 1.14, mComp);
      });
      // Wide single top chamber roof with scooped exhaust slot
      const sRoof = new THREE.Shape();
      sRoof.moveTo(compStartX, -0.72);
      sRoof.lineTo(compEndX - 0.16, -0.72);
      sRoof.lineTo(compEndX - 0.16, 0.72);
      sRoof.lineTo(compStartX, 0.72);
      sRoof.closePath();
      sRoof.holes.push(makeRoundedRectPath(compMidX + 0.18, 0, 0.96, 1.06, 0.18));
      const sRoofGeo = new THREE.ExtrudeGeometry(sRoof, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 });
      sRoofGeo.rotateX(Math.PI / 2);
      const sRoofMesh = new THREE.Mesh(sRoofGeo, mComp);
      sRoofMesh.position.set(0, slideTopY, 0);
      compGroup.add(sRoofMesh);
      // Front & rear baffles
      addExtrude(compGroup, baffleShape, 0.36, 0.025, mComp, compStartX + 0.20, 0, 0, 0, Math.PI / 2, 0, true, 12);
      addExtrude(compGroup, baffleShape, 0.34, 0.025, mComp, compEndX - 0.20, 0, 0, 0, Math.PI / 2, 0, true, 12);
      // Signature circular under-barrel guide-rod surround ring (exact Stac photo!)
      const ringShape = new THREE.Shape();
      ringShape.absarc(0, slideBaseY - 0.04, 0.56, 0, Math.PI * 2, false);
      const ringHole = new THREE.Path();
      ringHole.absarc(0, slideBaseY - 0.04, 0.38, 0, Math.PI * 2, true);
      ringShape.holes.push(ringHole);
      addExtrude(compGroup, ringShape, 0.95, 0.02, mComp, compStartX + 0.58, 0, 0, 0, Math.PI / 2, 0, true, 16);
      addCyl(compGroup, 0.42, 0.42, compLen - 0.2, 16, compMidX, boreY, 0, mDarkRecess, 0, 0, Math.PI / 2);
    } else if (isInfComp) {
      // Modeled directly from Bang Bang photo: Revanchist INF 2-Port Comp w/ Vertical Side Bleed Ports!
      [-1, 1].forEach((side) => {
        const iWall = new THREE.Shape();
        iWall.moveTo(compStartX, slideBaseY + 0.04);
        iWall.lineTo(compEndX, slideBaseY + 0.04);
        iWall.lineTo(compEndX, slideBaseY + 1.66);
        iWall.lineTo(compStartX, slideBaseY + 1.66);
        iWall.closePath();
        // Iconic vertical rounded-rect side gas port in lower flank (exact Revanchist INF photo!)
        iWall.holes.push(makeRoundedRectPath(compMidX + 0.26, slideBaseY + 0.72, 0.54, 0.76, 0.14));
        addExtrude(compGroup, iWall, 0.30, 0.025, mComp, 0, 0, side * 0.99, 0, 0, 0, true, 10);
        addBox(compGroup, compLen - 0.06, 0.50, 0.22, compMidX, slideBaseY + 1.80, side * 0.88, mComp, side * 0.74, 0, 0);
      });
      // Top deck with 2 wide scooped exhaust chambers separated by slender center rib
      const iRoof = new THREE.Shape();
      iRoof.moveTo(compStartX, -0.72);
      iRoof.lineTo(compEndX, -0.72);
      iRoof.lineTo(compEndX, 0.72);
      iRoof.lineTo(compStartX, 0.72);
      iRoof.closePath();
      iRoof.holes.push(makeRoundedRectPath(compStartX + 1.02, 0, 0.86, 1.06, 0.16));
      iRoof.holes.push(makeRoundedRectPath(compStartX + 2.08, 0, 0.86, 1.06, 0.16));
      const iRoofGeo = new THREE.ExtrudeGeometry(iRoof, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 });
      iRoofGeo.rotateX(Math.PI / 2);
      const iRoofMesh = new THREE.Mesh(iRoofGeo, mComp);
      iRoofMesh.position.set(0, slideTopY, 0);
      compGroup.add(iRoofMesh);
      // 3 crisp vertical baffles (rear, mid, muzzle)
      [compStartX + 0.24, compStartX + 1.54, compEndX - 0.20].forEach((bx) => {
        addExtrude(compGroup, baffleShape, 0.26, 0.02, mComp, bx, 0, 0, 0, Math.PI / 2, 0, true, 12);
      });
      addBox(compGroup, compLen - 0.08, 0.34, 1.98, compMidX, slideBaseY + 0.17, 0, mComp, 0, 0, 0, true);
      addCyl(compGroup, 0.42, 0.42, compLen - 0.2, 16, compMidX, boreY, 0, mDarkRecess, 0, 0, Math.PI / 2);
    } else {
      // Revanchist Open baffled comp style
      addBox(compGroup, compLen, 0.54, 2.20, compMidX, slideBaseY + 0.27, 0, mComp, 0, 0, 0, true);
      addBox(compGroup, compLen - 0.12, 0.16, 2.28, compMidX, slideBaseY + 0.18, 0, mSlideAccent);
      const baffleCount = 3;
      const baffleThick = 0.34;
      const usableSpan = compLen - baffleThick;
      for (let i = 0; i < baffleCount; i++) {
        const bx = compStartX + baffleThick / 2 + (i / (baffleCount - 1)) * usableSpan;
        addExtrude(compGroup, baffleShape, baffleThick, 0.025, mComp, bx, 0, 0, 0, Math.PI / 2, 0, true, 12);
      }
      [-1, 1].forEach((side) => {
        addBox(compGroup, compLen - 0.16, 0.32, 0.22, compMidX, slideBaseY + 1.50, side * 1.02, mComp);
      });
    }
  }

  // =========================================================================
  // 4. SCULPTED 3D 2011 COMPETITION LOWER FRAME (CURVED U-CHANNEL DUST COVER,
  //    BEAVERTAIL TANGS, PLUNGER TUBE, INTERNAL RAILS, PICATINNY & SLIDE STOP)
  // =========================================================================
  const frameGroup = registerPart('frame', [0, 0, 0]);
  const dustFrontX =
    config.frameStyle === 'tactical_39' ? 5.85
    : config.frameStyle === 'drblack_skeleton' ? (is43 ? 6.55 : 8.95)
    : Math.min(slideFrontX - 0.04, 9.18);
  const frameRearX = -8.25;
  const dustStartX = 1.65;

  // --- 4A. Contoured Rear Sub-Frame Chassis (x = -8.25 .. +2.10) ---
  // Sculpted 2011 receiver flanks with curved stirrup transition, 45° lower bevels & open hammer pocket
  const rearChassis = new THREE.Shape();
  rearChassis.moveTo(frameRearX, 0.42);
  rearChassis.quadraticCurveTo(frameRearX + 0.32, 0.28, frameRearX + 0.95, 0.28);
  rearChassis.lineTo(1.75, 0.28);
  rearChassis.quadraticCurveTo(2.12, 0.30, 2.24, 0.62);
  rearChassis.lineTo(2.24, 1.48);
  rearChassis.lineTo(frameRearX, 1.48);
  rearChassis.closePath();

  // Build contoured rear receiver with 45° chamfered lower cheek flanks (not a square brick!)
  addExtrude(frameGroup, rearChassis, 2.10, 0.09, mFrameMain, 0, 0, 0, 0, 0, 0, true, 14);
  // Upper full-width CNC slide-rail shoulder bar (flush with slide ±1.14)
  addBox(frameGroup, 2.18 - frameRearX, 0.44, 2.26, (2.18 + frameRearX) / 2, 1.24, 0, mFrameMain, 0, 0, 0, true);

  // Swept Curved Rear Beavertail Frame Tang Ears (left & right around open hammer/sear slot!)
  const tangEar = new THREE.Shape();
  tangEar.moveTo(-7.65, 0.48);
  tangEar.quadraticCurveTo(-8.35, 0.56, -8.84, 0.96);
  tangEar.quadraticCurveTo(-9.02, 1.18, -8.78, 1.42);
  tangEar.quadraticCurveTo(-8.46, 1.54, -7.85, 1.48);
  tangEar.lineTo(-7.65, 1.48);
  tangEar.closePath();
  [-1, 1].forEach((side) => {
    addExtrude(frameGroup, tangEar, 0.26, 0.035, mFrameMain, 0, 0, side * 0.94, 0, 0, 0, true, 14);
  });
  // Dark recessed center hammer/sear fire-control cavity at rear of frame (visible in exploded view!)
  addBox(frameGroup, 4.6, 0.42, 1.38, -5.8, 1.34, 0, mDarkRecess);

  // Internal CNC Machined Slide Guide Rails & Barrel Link Recoil Lug (visible in Exploded View!)
  [-1, 1].forEach((side) => {
    addBox(frameGroup, (dustFrontX - frameRearX) - 1.4, 0.16, 0.16, (dustFrontX + frameRearX) / 2 - 0.15, 1.54, side * 0.78, mFrameAccent);
  });
  addBox(frameGroup, 1.35, 0.36, 1.44, -1.65, 1.42, 0, mFrameMain);

  // --- 4B. Sculpted Curved U-Channel Forward Dust Cover (Style-Specific!) ---
  if (config.frameStyle === 'full_51') {
    // Authentic Infinity SV / Gunsmith Bros 5" Full Dust Cover:
    // True lofted rounded U-belly cross-section sweeping smoothly upward at muzzle!
    const dustGeo = createSculpted2011DustCoverGeometry(dustStartX, dustFrontX, 'full_51');
    const dustMesh = new THREE.Mesh(dustGeo, mFrameMain);
    dustMesh.castShadow = true;
    frameGroup.add(dustMesh);

    // Tapered CNC horizontal accent fuller flute along both upper dust-cover flanks
    const fluteLen = Math.max(2.0, dustFrontX - dustStartX - 1.15);
    const fluteX = dustStartX + 0.55 + fluteLen / 2;
    [-1, 1].forEach((side) => {
      const flute = makeRoundedRectShape(fluteLen, 0.16, 0.07);
      addExtrude(frameGroup, flute, 0.05, 0.015, mFrameAccent, fluteX, 1.12, side * 1.135, 0, 0, 0, false, 8);
    });
    // Subtle machined lower belly bevel accent strip
    addBox(frameGroup, Math.max(1.8, dustFrontX - dustStartX - 1.8), 0.06, 1.12, dustStartX + (dustFrontX - dustStartX) * 0.44, 0.35, 0, mFrameAccent);
  } else if (config.frameStyle === 'tactical_39') {
    // Authentic Gunsmith Bros / EDGE 3.9" Tactical Rail Frame:
    // Sculpted rounded upper dust cover cheek + true 45-degree hexagonal 1913 Picatinny under-rail!
    const dustGeo = createSculpted2011DustCoverGeometry(dustStartX, dustFrontX, 'tactical_39');
    const dustMesh = new THREE.Mesh(dustGeo, mFrameMain);
    dustMesh.castShadow = true;
    frameGroup.add(dustMesh);

    // Swept French-border stirrup cut accent groove along upper flank
    const cutLen = Math.max(1.6, dustFrontX - dustStartX - 0.85);
    [-1, 1].forEach((side) => {
      const groove = makeRoundedRectShape(cutLen, 0.14, 0.06);
      addExtrude(frameGroup, groove, 0.04, 0.012, mFrameAccent, dustStartX + 0.42 + cutLen / 2, 1.14, side * 1.135, 0, 0, 0, false, 8);
    });

    // True segmented 45-degree 1913 Picatinny Rail Teeth with real physical cross-slot air gaps!
    const railStart = 1.82;
    const railEnd = dustFrontX - 0.62;
    const toothCount = 4;
    const slotGap = 0.24;
    const toothLen = (railEnd - railStart - slotGap * (toothCount - 1)) / toothCount;
    // Continuous recessed rail neck spine so cross-slots show crisp physical depth
    addBox(frameGroup, railEnd - railStart - 0.08, 0.12, 1.52, (railStart + railEnd) / 2, 0.38, 0, mFrameAccent);
    for (let i = 0; i < toothCount; i++) {
      const tx0 = railStart + i * (toothLen + slotGap);
      addPicatinnyRailTooth(frameGroup, tx0, tx0 + toothLen, 0.42, mFrameMain);
    }
  } else {
    // 'drblack_skeleton' OR 'ctm_xfire':
    // TRUE HOLLOW sculpted U-cradle floor + separate Left/Right CNC skeletonized side walls
    // so the parallelogram cutouts pierce cleanly through to reveal the guide rod inside!
    const floorGeo = createSculpted2011DustCoverGeometry(dustStartX, dustFrontX, 'skeleton_floor');
    const floorMesh = new THREE.Mesh(floorGeo, mFrameMain);
    floorMesh.castShadow = true;
    frameGroup.add(floorMesh);

    const wallProfile = new THREE.Shape();
    wallProfile.moveTo(dustStartX - 0.10, 0.62);
    wallProfile.lineTo(dustFrontX - 0.56, 0.62);
    wallProfile.quadraticCurveTo(dustFrontX - 0.10, 0.72, dustFrontX, 1.04);
    wallProfile.lineTo(dustFrontX, 1.48);
    wallProfile.lineTo(dustStartX - 0.10, 1.48);
    wallProfile.closePath();

    const fSpan = dustFrontX - (dustStartX + 0.65);
    if (config.frameStyle === 'ctm_xfire' && fSpan > 2.2) {
      for (let i = 0; i < 3; i++) {
        const fx = dustStartX + 1.05 + i * (fSpan / 3.1);
        if (fx < dustFrontX - 0.92) {
          wallProfile.holes.push(makeParallelogramHole(fx, 1.06, Math.min(1.22, fSpan * 0.23), 0.48, -0.18));
        }
      }
    } else if (fSpan > 2.4) {
      // Dr. Black CNC Frame 4-window asymmetric skeleton truss cutouts!
      const x0 = dustStartX + 0.52;
      wallProfile.holes.push(makeParallelogramHole(x0 + fSpan * 0.16, 1.06, fSpan * 0.21, 0.48, 0.18));
      wallProfile.holes.push(makeParallelogramHole(x0 + fSpan * 0.40, 1.06, fSpan * 0.13, 0.48, 0.18));
      wallProfile.holes.push(makeParallelogramHole(x0 + fSpan * 0.57, 1.06, fSpan * 0.13, 0.48, 0.18));
      wallProfile.holes.push(makeParallelogramHole(x0 + fSpan * 0.80, 1.06, fSpan * 0.22, 0.48, 0.18));
    }

    [-1, 1].forEach((side) => {
      addExtrude(frameGroup, wallProfile, 0.22, 0.035, mFrameMain, 0, 0, side * 1.01, 0, 0, 0, true, 12);
      // Crisp chamfered two-tone accent rib running along lower skeleton truss edge
      addBox(frameGroup, (dustFrontX - dustStartX) - 0.85, 0.08, 0.06, (dustFrontX + dustStartX) / 2 - 0.15, 0.68, side * 1.135, mFrameAccent);
    });
  }

  // Subtle recessed CNC two-tone slide-to-frame rail line along upper flank
  [-1, 1].forEach((side) => {
    addBox(frameGroup, (dustFrontX - frameRearX) - 0.55, 0.075, 0.04, (dustFrontX + frameRearX) / 2, 1.42, side * 1.145, mFrameAccent);
  });

  // --- 4C. Iconic 1911 / 2011 Left-Side Plunger Tube (頂銷管 between Thumb Safety & Slide Stop!) ---
  const ptX0 = -6.52;
  const ptX1 = -4.68;
  const ptMidX = (ptX0 + ptX1) / 2;
  const ptY = 1.02;
  addCyl(frameGroup, 0.135, 0.135, ptX1 - ptX0, 14, ptMidX, ptY, -1.16, mFrameMain, 0, 0, Math.PI / 2, true);
  // Chamfered steel detent plunger tips & mounting studs
  addCyl(frameGroup, 0.09, 0.13, 0.10, 12, ptX0 - 0.04, ptY, -1.16, mSteelPin, 0, 0, Math.PI / 2);
  addCyl(frameGroup, 0.09, 0.13, 0.10, 12, ptX1 + 0.04, ptY, -1.16, mSteelPin, 0, 0, Math.PI / 2);
  addBox(frameGroup, 0.22, 0.12, 0.14, ptX0 + 0.28, ptY, -1.10, mFrameAccent);
  addBox(frameGroup, 0.22, 0.12, 0.14, ptX1 - 0.28, ptY, -1.10, mFrameAccent);

  // --- 4D. Sculpted Dr. Black Type-A 3-Window Competition Slide Stop Lever + Flush Right Pin ---
  // Left-side pivot boss + flush right-side countersunk pin end (asymmetric like real 2011!)
  addCyl(frameGroup, 0.18, 0.18, 2.34, 14, -2.30, 0.96, -0.04, mSteelPin, Math.PI / 2, 0, 0);
  addCyl(frameGroup, 0.22, 0.22, 0.08, 14, -2.30, 0.96,  1.13, mDarkRecess, Math.PI / 2, 0, 0); // Flush recessed bore on right (+Z)
  addCyl(frameGroup, 0.29, 0.29, 0.22, 16, -2.30, 0.96, -1.22, mSafeties, Math.PI / 2, 0, 0);   // Rounded front pivot boss on left (-Z)

  const ssPlate = new THREE.Shape();
  ssPlate.moveTo(-2.12, 1.24);
  ssPlate.quadraticCurveTo(-2.04, 0.96, -2.14, 0.70);
  ssPlate.lineTo(-4.68, 0.76);
  ssPlate.quadraticCurveTo(-4.88, 0.80, -4.88, 1.00);
  ssPlate.quadraticCurveTo(-4.88, 1.20, -4.64, 1.22);
  ssPlate.closePath();
  // 3 crisp slanted parallelogram lightening cutouts punched through lever arm
  ssPlate.holes.push(makeParallelogramHole(-2.96, 0.98, 0.28, 0.28, 0.08));
  ssPlate.holes.push(makeParallelogramHole(-3.40, 0.98, 0.28, 0.28, 0.08));
  ssPlate.holes.push(makeParallelogramHole(-3.84, 0.98, 0.28, 0.28, 0.08));
  addExtrude(frameGroup, ssPlate, 0.20, 0.03, mSafeties, 0, 0, -1.22, 0, 0, 0, false, 12);

  // Horizontally-serrated stepped rear thumb shelf on slide stop
  const ssShelf = makeRoundedRectShape(1.06, 0.40, 0.14);
  addExtrude(frameGroup, ssShelf, 0.30, 0.03, mSafeties, -4.34, 1.02, -1.36, 0, 0, 0, false, 10);
  for (let i = 0; i < 4; i++) {
    addBox(frameGroup, 0.98, 0.035, 0.05, -4.34, 0.89 + i * 0.085, -1.53, mDarkRecess);
  }

  // --- 4E. Hammer / Sear Cross-Pins & Precision-Aligned 5-Hole C-More / Limcat Optic Mount Holes ---
  [-1, 1].forEach((side) => {
    addCyl(frameGroup, 0.17, 0.17, 0.06, 12, -7.20, 1.18, side * 1.13, mDarkRecess, Math.PI / 2, 0, 0);
    addCyl(frameGroup, 0.15, 0.15, 0.06, 12, -6.45, 1.08, side * 1.13, mDarkRecess, Math.PI / 2, 0, 0);
  });
  addCyl(frameGroup, 0.125, 0.125, 2.34, 12, -7.20, 1.18, 0, mSteelPin, Math.PI / 2, 0, 0);
  addCyl(frameGroup, 0.105, 0.105, 2.34, 12, -6.45, 1.08, 0, mSteelPin, Math.PI / 2, 0, 0);

  // Standard 5-Hole C-More / Limcat Frame Mounting Pattern (exact match to Limcat Optic Mount screws!)
  const mountHoleXs = [-0.14, 0.58, 1.30, 2.02, 2.74];
  for (const hx of mountHoleXs) {
    if (hx < dustFrontX - 0.5) {
      [-1, 1].forEach((side) => {
        addCyl(frameGroup, 0.135, 0.135, 0.05, 12, hx, 0.82, side * 1.135, mSteelPin, Math.PI / 2, 0, 0);
        addCyl(frameGroup, 0.095, 0.095, 0.07, 10, hx, 0.82, side * 1.145, mDarkRecess, Math.PI / 2, 0, 0);
      });
    }
  }

  // =========================================================================
  // 5. PRECISION CNC 2011 MODULAR GRIP + DOUBLE-UNDERCUT TRIGGER GUARD
  //    + CHECKERED MSH + CREST MEDALLION + TEARDROP/ROUND MAG RELEASE
  // =========================================================================
  const gripGroup = registerPart('grip', [-1.8, -3.6, 0]);
  const gripAngle = -0.295;

  // --- 5A. Sleek Compact Competition Double-Undercut Trigger Guard ---
  // Matches BOTH Photo 1 (Limcat Blue) & Photo 2 (Limcat RazorCat):
  // Flat dust-cover top rail, recessed upper-front hex bolt, crisp front face, double-undercut bottom!
  const tgShape = new THREE.Shape();
  tgShape.moveTo(-4.55, 0.34);
  tgShape.lineTo(2.15, 0.34);
  tgShape.lineTo(2.38, 0.24); // Crisp angled forward beak nose
  tgShape.quadraticCurveTo(1.75, 0.08, 1.56, -0.18);
  // Subtle concave vertical front face down to crisp lower corner
  tgShape.quadraticCurveTo(1.36, -0.96, 1.52, -1.86);
  tgShape.quadraticCurveTo(1.54, -2.14, 1.18, -2.12);
  // Sculpted Double-Undercut bottom rail
  tgShape.quadraticCurveTo(0.56, -1.96, 0.02, -2.10);
  tgShape.quadraticCurveTo(-0.34, -2.24, -0.74, -2.06);
  tgShape.quadraticCurveTo(-1.42, -1.78, -2.24, -1.84);
  tgShape.quadraticCurveTo(-2.92, -1.88, -3.55, -2.06);
  tgShape.lineTo(-4.55, -1.78);
  tgShape.closePath();

  const tgHole = new THREE.Path();
  tgHole.moveTo(-3.12, 0.02);
  tgHole.lineTo(0.84, 0.02);
  tgHole.quadraticCurveTo(1.18, 0.00, 1.16, -0.42);
  tgHole.quadraticCurveTo(1.06, -1.00, 1.14, -1.48);
  tgHole.quadraticCurveTo(1.12, -1.78, 0.72, -1.78);
  tgHole.lineTo(-2.66, -1.68);
  tgHole.quadraticCurveTo(-3.36, -1.64, -3.38, -1.04);
  tgHole.quadraticCurveTo(-3.38, 0.02, -3.12, 0.02);
  tgShape.holes.push(tgHole);

  addExtrude(gripGroup, tgShape, 1.48, 0.055, mGripSmooth, 0, 0, 0, 0, 0, 0, true, 16);

  // Wider flat upper dust-cover mounting flange deck + locating screw holes
  addBox(gripGroup, 5.95, 0.22, 1.80, -1.25, 0.24, 0, mGripSmooth);
  addCyl(gripGroup, 0.10, 0.10, 0.28, 10, -2.85, 0.25, -0.34, mDarkRecess);
  addCyl(gripGroup, 0.10, 0.10, 0.28, 10, -2.85, 0.25,  0.34, mDarkRecess);

  // Recessed rectangular CNC trigger-track slot milled into rear wall of trigger guard (seats trigger shoe seamlessly!)
  addBox(gripGroup, 0.26, 1.54, 0.72, -3.44, -0.84, 0, mDarkRecess);

  // Recessed upper-front circular socket + gleaming silver countersunk hex mounting bolt
  addCyl(gripGroup, 0.25, 0.25, 1.60, 16, 1.24, 0.00, 0, mDarkRecess, Math.PI / 2, 0, 0);
  addCyl(gripGroup, 0.19, 0.19, 1.64, 14, 1.24, 0.00, 0, mSteelPin, Math.PI / 2, 0, 0);
  addCyl(gripGroup, 0.10, 0.10, 1.68, 6,  1.24, 0.00, 0, mDarkRecess, Math.PI / 2, 0, 0);

  // Dr. Black Type-A lower front trigger-guard hex bolt detail (exact Bang Bang Dr. Black Grip photo!)
  if (config.gripStyle === 'drblack_skeleton') {
    addCyl(gripGroup, 0.22, 0.22, 1.60, 14, 1.18, -1.78, 0, mDarkRecess, Math.PI / 2, 0, 0);
    addCyl(gripGroup, 0.16, 0.16, 1.64, 12, 1.18, -1.78, 0, mSteelPin, Math.PI / 2, 0, 0);
  }
  // EMG Staccato Master textured stipple patch along vertical front face of trigger guard!
  if (config.gripStyle === 'staccato_master') {
    addBox(gripGroup, 0.14, 1.48, 1.44, 1.48, -1.04, 0, mGripMain, 0, 0, 0.06);
  }

  // --- 5B. Angled 2011 Precision CNC Grip Assembly ---
  const gripPivot = new THREE.Group();
  gripPivot.position.set(-5.55, 0.30, 0);
  gripPivot.rotation.z = gripAngle;
  gripGroup.add(gripPivot);

  const gripH = 8.90;
  const gripTexBotY = -8.06;

  if (config.gripStyle === 'drblack_skeleton') {
    // Modeled directly from Bang Bang photo: Dr. Black Type-A Voronoi / Triangular Truss-Cut CNC Aluminum Grip!
    // Left & Right TRUE through-punched geometric skeleton truss side panels revealing inner mag body!
    const trussSide = new THREE.Shape();
    trussSide.moveTo(-1.98, -8.08);
    trussSide.lineTo(1.98, -8.08);
    trussSide.lineTo(1.88, -0.78);
    trussSide.quadraticCurveTo(0.85, 0.65, -0.35, 0.56);
    trussSide.quadraticCurveTo(-1.45, 0.45, -1.96, -1.20);
    trussSide.closePath();

    // 9 authentic triangular / trapezoidal Voronoi truss through-cutouts!
    const trussHoles = [
      [[-0.85, -1.25], [0.92, -0.95], [0.22, -2.20]],
      [[-1.35, -1.65], [-0.25, -2.55], [-1.30, -3.25]],
      [[0.55, -1.65], [1.45, -1.45], [1.38, -2.95]],
      [[-0.08, -2.72], [1.18, -3.15], [0.25, -4.15]],
      [[-1.25, -3.55], [-0.20, -4.35], [-1.25, -5.10]],
      [[0.48, -4.35], [1.48, -3.55], [1.45, -5.20]],
      [[-0.18, -4.75], [1.15, -5.45], [0.15, -6.30]],
      [[-1.22, -5.50], [-0.12, -6.42], [-1.22, -7.20]],
      [[0.42, -6.55], [1.48, -5.75], [1.42, -7.52]],
      [[-0.95, -7.58], [0.85, -7.58], [0.05, -6.68]],
    ];
    for (const pts of trussHoles) {
      trussSide.holes.push(makePolyHole(pts));
    }

    [-1, 1].forEach((side) => {
      addExtrude(gripPivot, trussSide, 0.24, 0.03, mGripSmooth, 0, 0, side * 1.28, 0, 0, 0, true, 10);
      // Solid engraved rear pillar spine strip ("DR.BLACK" rib in photo!)
      addBox(gripPivot, 0.88, 6.20, 0.26, -1.62, -4.95, side * 1.28, mGripSmooth);
    });
    // Checkered frontstrap column + rear backstrap connector
    addBox(gripPivot, 0.44, 7.15, 2.38, 1.84, -4.55, 0, mGripMsh);
    addBox(gripPivot, 0.44, 5.95, 2.32, -1.96, -5.20, 0, mGripSmooth);
    // Dark inner shadow liner behind truss cutouts for crisp contrast even when magwell exploded
    addBox(gripPivot, 3.10, 6.60, 1.98, 0.0, -4.60, 0, mDarkRecess);
  } else {
    // Main Continuous CNC Billet Grip Hull (flat sides, rounded frontstrap, continuous textured cheek ears!)
    const precisionGripGeo = createPrecision2011GripGeometry(gripTexBotY);
    const precisionGripMesh = new THREE.Mesh(precisionGripGeo, mGripMain);
    precisionGripMesh.castShadow = true;
    gripPivot.add(precisionGripMesh);
  }

  // Smooth Chamfered CNC Upper Arch Rim + Hollow Milled Inner Frame Cavity
  const topRimGeo = create2011GripTopRimAndCavityGeometry(gripTexBotY);
  const topRimMesh = new THREE.Mesh(topRimGeo, mGripSmooth);
  gripPivot.add(topRimMesh);
  addBox(gripPivot, 3.15, 0.35, 2.12, -0.05, -2.02, 0, mDarkRecess);

  // Smooth CNC Machined Bottom Collar Band + 360° Recessed Horizontal Accent Groove
  const bottomCollarGeo = create2011GripBottomCollarGeometry(gripTexBotY + 0.02, -gripH - 0.02);
  const bottomCollarMesh = new THREE.Mesh(bottomCollarGeo, mGripSmooth);
  bottomCollarMesh.castShadow = true;
  gripPivot.add(bottomCollarMesh);
  [-1, 1].forEach((side) => {
    addBox(gripPivot, 1.22, 0.055, 0.04, -0.08, gripTexBotY - 0.31, side * 1.415, mDarkRecess);
  });

  // --- 5C. Sculpted CNC Grip Bushing Bosses + Countersunk Silver Grip Screws ---
  const bossX = -0.06;
  const bossY = -0.34;
  addCyl(gripPivot, 0.48, 0.52, 2.80, 20, bossX, bossY, 0, mGripSmooth, Math.PI / 2, 0, 0);
  addCyl(gripPivot, 0.36, 0.36, 2.85, 18, bossX, bossY, 0, mSteelPin, Math.PI / 2, 0, 0);
  addCyl(gripPivot, 0.16, 0.16, 2.90, 6,  bossX, bossY, 0, mDarkRecess, Math.PI / 2, 0, 0);

  // --- 5D. Style-Specific Medallions & Relief Panels (Limcat Crest / EMG Staccato 5-Point Star!) ---
  if (config.gripStyle === 'limcat_checkered') {
    [-1, 1].forEach((side) => {
      addCyl(gripPivot, 0.84, 0.86, 0.08, 24, -0.05, -4.15, side * 1.385, mDarkRecess, Math.PI / 2, 0, 0);
      addCyl(gripPivot, 0.76, 0.78, 0.10, 24, -0.05, -4.15, side * 1.395, mGripSmooth, Math.PI / 2, 0, 0);
      addCyl(gripPivot, 0.54, 0.54, 0.11, 20, -0.05, -4.15, side * 1.40, mDarkRecess, Math.PI / 2, 0, 0);
      addCyl(gripPivot, 0.44, 0.44, 0.12, 18, -0.05, -4.15, side * 1.405, mGripSmooth, Math.PI / 2, 0, 0);
    });
  } else if (config.gripStyle === 'staccato_master') {
    // Modeled directly from Bang Bang EMG Staccato 2011 Master photo:
    // Smooth scalloped upper mag-release thumb-relief surround + iconic raised 5-point Staccato Star!
    const starOuter = makeStarShape(0.92, 0.36, 5);
    const starInner = makeStarShape(0.58, 0.22, 5);
    [-1, 1].forEach((side) => {
      // Smooth sculpted upper-front mag-release relief scallop wrapping around upper grip throat
      const reliefPanel = makeRoundedRectShape(1.55, 2.45, 0.58);
      addExtrude(gripPivot, reliefPanel, 0.07, 0.02, mGripSmooth, 1.15, -2.15, side * 1.375, 0, 0, 0, false, 10);
      // Iconic Staccato 5-point star emblem centered in stippled lower grip field
      addExtrude(gripPivot, starOuter, 0.09, 0.02, mGripSmooth, -0.25, -5.25, side * 1.39, 0, 0, 0, false, 6);
      addExtrude(gripPivot, starInner, 0.11, 0.015, mDarkRecess, -0.25, -5.25, side * 1.405, 0, 0, 0, false, 6);
    });
  }

  // --- 5E. Separate 25-LPI Pyramid Checkered Mainspring Housing (MSH) on Backstrap ---
  const mshGeo = createCheckeredMainspringHousingGeometry(-2.74, -8.68);
  const mshMesh = new THREE.Mesh(mshGeo, mGripMsh);
  mshMesh.castShadow = true;
  gripPivot.add(mshMesh);
  addBox(gripPivot, 0.50, 0.22, 1.52, -2.02, -2.80, 0, mGripSmooth);
  [-1, 1].forEach((side) => {
    addBox(gripPivot, 0.11, 5.72, 0.055, -2.10, -5.72, side * 0.88, mDarkRecess);
  });

  // --- 5F. Sculpted Polished Silver Magazine Release (Left Checkered Round + Right Teardrop!) ---
  const magRelX = 1.44;
  const magRelY = -1.42;
  const magRelRotZ = -gripAngle; // Level horizontally with trigger guard & frame (exact Photo 1 angle!)
  const magRelSurround = new THREE.Shape();
  magRelSurround.absarc(0, 0, 0.42, -Math.PI / 2, Math.PI / 2, false);
  magRelSurround.quadraticCurveTo(-0.46, 0.32, -0.88, 0.21);
  magRelSurround.absarc(-0.88, 0, 0.21, Math.PI / 2, (3 * Math.PI) / 2, false);
  magRelSurround.quadraticCurveTo(-0.46, -0.32, 0, -0.42);
  addExtrude(gripPivot, magRelSurround, 2.78, 0.03, mGripSmooth, magRelX, magRelY, 0, 0, 0, magRelRotZ, false, 12);

  // Right Side (+Z): Polished stainless teardrop escutcheon + slotted lock screw (exact Photo 1 match!)
  const magRelTeardrop = new THREE.Shape();
  magRelTeardrop.absarc(0, 0, 0.32, -Math.PI / 2, Math.PI / 2, false);
  magRelTeardrop.quadraticCurveTo(-0.40, 0.25, -0.80, 0.16);
  magRelTeardrop.absarc(-0.80, 0, 0.16, Math.PI / 2, (3 * Math.PI) / 2, false);
  magRelTeardrop.quadraticCurveTo(-0.40, -0.25, 0, -0.32);
  addExtrude(gripPivot, magRelTeardrop, 0.14, 0.025, mSteelPin, magRelX, magRelY, 1.40, 0, 0, magRelRotZ, false, 14);
  addCyl(gripPivot, 0.20, 0.20, 0.18, 14, magRelX, magRelY, 1.42, mSteelPin, Math.PI / 2, 0, 0);
  addBox(gripPivot, 0.055, 0.32, 0.08, magRelX, magRelY, 1.50, mDarkRecess, 0, 0, magRelRotZ + 0.12);

  // Left Side (-Z): Crisp Competition Extended Circular Knurled Silver Mag Release Button (exact Photo 2 match!)
  addCyl(gripPivot, 0.36, 0.36, 0.42, 18, magRelX, magRelY, -1.42, mSteelPin, Math.PI / 2, 0, 0);
  addCyl(gripPivot, 0.46, 0.48, 0.22, 22, magRelX, magRelY, -1.62, mSteelPin, Math.PI / 2, 0, 0);
  addCyl(gripPivot, 0.10, 0.10, 0.26, 6,  magRelX, magRelY, -1.64, mDarkRecess, Math.PI / 2, 0, 0);

  if (config.gripStyle === 'stippled_treebark') {
    const dia = new THREE.Shape();
    dia.moveTo(0, 0.92);
    dia.lineTo(0.66, 0);
    dia.lineTo(0, -0.92);
    dia.lineTo(-0.66, 0);
    dia.closePath();
    addExtrude(gripPivot, dia, 2.88, 0.03, mGripSmooth, -0.62, -7.05, 0, 0, 0, 0, false, 6);
    addCyl(gripPivot, 0.22, 0.22, 2.96, 12, -0.62, -7.05, 0, mSteelPin, Math.PI / 2, 0, 0);
  }

  // Lower Mainspring Housing Retaining Pin
  addCyl(gripPivot, 0.15, 0.15, 2.90, 12, -1.82, -8.40, 0, mSteelPin, Math.PI / 2, 0, 0);

  // =========================================================================
  // 6. SEAMLESS MACHINED CNC FLARED MAGWELL (Lim XL / Dr. Black Type-C / 2011 / Std)
  // =========================================================================
  const magwellGroup = registerPart('magwell', [-3.4, -6.2, 0]);
  if (config.magwell !== 'none') {
    const mwPivot = new THREE.Group();
    mwPivot.position.set(-5.55, 0.30, 0);
    mwPivot.rotation.z = gripAngle;
    magwellGroup.add(mwPivot);

    const mwW =
      config.magwell === 'am_huge_inf' ? 4.30
      : config.magwell === 'comp_2011' ? 3.88
      : config.magwell === 'drblack_type_c' ? 3.74
      : 3.48;
    const mwL =
      config.magwell === 'am_huge_inf' ? 6.45
      : config.magwell === 'comp_2011' ? 5.98
      : config.magwell === 'drblack_type_c' ? 5.82
      : 5.56;
    const mwH =
      config.magwell === 'am_huge_inf' ? 1.50
      : config.magwell === 'drblack_type_c' ? 1.08
      : 1.24;

    const mwGeo = createMachined2011MagwellGeometry(mwL, mwW, mwH);
    const mwMesh = new THREE.Mesh(mwGeo, mMagwell);
    mwMesh.position.set(0, -gripH + 0.36, 0);
    mwMesh.castShadow = true;
    mwPivot.add(mwMesh);

    // Revanchist Lim XL dark bottom protective bumper rim (exact Bang Bang Lim XL photo!)
    if (config.magwell === 'am_huge_inf') {
      const bumperGeo = createMachined2011MagwellGeometry(mwL - 0.04, mwW - 0.04, 0.18);
      const bumperMesh = new THREE.Mesh(bumperGeo, mDarkRecess);
      bumperMesh.position.set(0, -gripH + 0.36 - mwH + 0.08, 0);
      mwPivot.add(bumperMesh);
    }
    // Dr. Black Type-C crisp longitudinal recessed side accent flutes (exact Bang Bang Type-C photo!)
    if (config.magwell === 'drblack_type_c') {
      [-1, 1].forEach((side) => {
        addBox(mwPivot, 2.65, 0.14, 0.06, -0.25, -gripH - 0.18, side * (mwW / 2 - 0.05), mDarkRecess);
        addBox(mwPivot, 2.45, 0.08, 0.06, -0.25, -gripH - 0.42, side * (mwW / 2 - 0.03), mDarkRecess);
      });
    }

    // Countersunk circular side retaining pin bore + recessed steel pin
    addCyl(mwPivot, 0.23, 0.23, mwW * 0.86, 14, -1.84, -gripH - mwH * 0.24, 0, mDarkRecess, Math.PI / 2, 0, 0);
    addCyl(mwPivot, 0.14, 0.14, mwW * 0.82, 12, -1.84, -gripH - mwH * 0.24, 0, mSteelPin, Math.PI / 2, 0, 0);
  }

  // =========================================================================
  // 7. MAGAZINE & LOW-PROFILE / EXTENDED CONTOURED CNC BASE PAD
  // =========================================================================
  const magGroup = registerPart('magazine', [-4.6, -9.2, 0]);
  const magPivot = new THREE.Group();
  magPivot.position.set(-5.55, 0.30, 0);
  magPivot.rotation.z = gripAngle;
  magGroup.add(magPivot);

  const is170 = config.magBasePad === 'open_170mm';
  const isPlus2 = config.magBasePad === 'extended_plus2';
  const magBodyLen = is170 ? 11.45 : isPlus2 ? 9.55 : 9.45;
  const padH = is170 ? 1.48 : isPlus2 ? 1.08 : 0.42;

  const magBodyShape = makeRoundedRectShape(3.12, 1.88, 0.24);
  const magBodyGeo = new THREE.ExtrudeGeometry(magBodyShape, { depth: magBodyLen, bevelEnabled: false, curveSegments: 8 });
  magBodyGeo.rotateX(Math.PI / 2);
  const magBodyMesh = new THREE.Mesh(magBodyGeo, mMagBody);
  magBodyMesh.position.set(0, -0.35, 0);
  magPivot.add(magBodyMesh);

  if (is170) {
    for (let i = 0; i < 4; i++) {
      addCyl(magPivot, 0.12, 0.12, 2.16, 10, 0.55, -9.2 - i * 0.62, 0, mBrassInner, Math.PI / 2, 0, 0);
    }
  }

  // Contoured Machined Magazine Base Pad (flush sleek brass/gold lip on Standard Pad just like Photo 2!)
  const padY = -magBodyLen - 0.30;
  const padL = is170 ? 4.62 : isPlus2 ? 4.78 : 5.42;
  const padW = is170 ? 2.66 : isPlus2 ? 2.74 : 3.18;
  const padShape = makeRoundedRectShape(padL, padW, 0.44);
  const padGeo = new THREE.ExtrudeGeometry(padShape, {
    depth: padH,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 2,
    curveSegments: 12,
  });
  padGeo.rotateX(Math.PI / 2);
  const padMesh = new THREE.Mesh(padGeo, mMagPad);
  padMesh.position.set(-0.04, padY, 0);
  padMesh.castShadow = true;
  magPivot.add(padMesh);

  if (is170 || isPlus2) {
    for (let i = 0; i < 3; i++) {
      addBox(magPivot, 0.13, padH * 0.58, padW + 0.10, -0.85 + i * 0.78, padY - padH / 2, 0, mDarkRecess);
    }
  } else {
    // Double Alpha Academy (DAA) Standard Base Pad underside traction grooves & corner stainless lock screw!
    for (let i = 0; i < 3; i++) {
      addBox(magPivot, 0.10, 0.05, padW * 0.66, 0.95 + i * 0.34, padY - padH - 0.03, 0, mDarkRecess);
    }
    addCyl(magPivot, 0.20, 0.20, 0.08, 12, -1.78, padY - padH - 0.03, -0.86, mSteelPin);
  }

  // =========================================================================
  // 8. PRECISION 2011 CNC MATCH TRIGGER + HOLLOW STAINLESS TRIGGER BOW
  //    (Full-height linear sliding shoe seated cleanly in grip trigger track —
  //     ZERO ugly T-bar! Authentic Curved / Type-H / SV Puzzle / Short Speed!)
  // =========================================================================
  const triggerGroup = registerPart('trigger', [2.2, -2.5, 0]);
  const trigRearX = -3.48; // Seats directly inside grip's recessed trigger-track channel
  const trigTopY = -0.14;
  const trigBotY = -1.56;
  const trigMidY = (trigTopY + trigBotY) / 2; // -0.85
  const trigWidth = 0.56; // Sleek 6.2mm CNC 2011 trigger width (with bevels)

  // True hollow stainless steel 2011 Trigger Bow (hidden inside grip, visible in Exploded View!)
  build2011TriggerBow(triggerGroup, trigRearX, trigMidY, mSteelPin);

  if (config.triggerStyle === 'rev_type_h') {
    // Revanchist Type-H: Full-height linear CNC flat skeleton trigger with chamfered heel/toe,
    // 3 diagonal truss cutouts, vertical finger groove + horizontal serrations & bottom hex stop screw!
    const hShoe = new THREE.Shape();
    hShoe.moveTo(trigRearX, trigBotY);
    hShoe.lineTo(-1.60, trigBotY);
    hShoe.lineTo(-1.46, trigBotY + 0.14); // Crisp chamfered lower toe
    hShoe.lineTo(-1.46, trigTopY - 0.14); // Vertical flat finger face
    hShoe.lineTo(-1.60, trigTopY);        // Crisp chamfered upper heel
    hShoe.lineTo(trigRearX, trigTopY);
    hShoe.closePath();

    // 3 parallel diagonal CNC lightening truss slots cleanly milled through full shoe body!
    hShoe.holes.push(makeParallelogramHole(-2.14, -0.44, 0.44, 0.24, 0.16));
    hShoe.holes.push(makeParallelogramHole(-2.22, -0.85, 0.46, 0.24, 0.16));
    hShoe.holes.push(makeParallelogramHole(-2.30, -1.26, 0.44, 0.24, 0.16));
    addExtrude(triggerGroup, hShoe, trigWidth, 0.028, mTrigger, 0, 0, 0, 0, 0, 0, true, 12);

    // Subtle machined vertical center finger groove + crisp horizontal anti-slip serrations
    addBox(triggerGroup, 0.04, 1.12, 0.24, -1.435, trigMidY, 0, mDarkRecess);
    for (let i = 0; i < 9; i++) {
      const sy = trigBotY + 0.24 + i * 0.115;
      addBox(triggerGroup, 0.035, 0.03, trigWidth * 0.86, -1.43, sy, 0, mDarkRecess);
    }
    // Flush recessed lower overtravel hex adjustment screw
    addCyl(triggerGroup, 0.09, 0.09, 0.08, 12, -1.44, -1.32, 0, mDarkRecess, 0, 0, Math.PI / 2);
    addCyl(triggerGroup, 0.055, 0.055, 0.10, 6, -1.43, -1.32, 0, mSteelPin, 0, 0, Math.PI / 2);
  } else if (config.triggerStyle === 'flat_type_l') {
    // Revanchist Type-L / Gunsmith Bros SV Infinity Puzzle 2-Piece Flat Trigger!
    // Full-height CNC carrier sliding from grip track + stepped interchangeable flat finger insert!
    const puzzleShoe = new THREE.Shape();
    puzzleShoe.moveTo(trigRearX, trigBotY);
    puzzleShoe.lineTo(-1.72, trigBotY);
    puzzleShoe.quadraticCurveTo(-1.42, trigBotY - 0.02, -1.42, trigBotY + 0.16);
    puzzleShoe.lineTo(-1.42, trigTopY - 0.16);
    puzzleShoe.quadraticCurveTo(-1.42, trigTopY + 0.02, -1.72, trigTopY);
    puzzleShoe.lineTo(trigRearX, trigTopY);
    puzzleShoe.closePath();

    // 3 graduated bevel-chamfered circular lightening ports along trigger carrier body
    for (let i = 0; i < 3; i++) {
      const ch = new THREE.Path();
      ch.absarc(-2.22, -0.43 - i * 0.42, i === 1 ? 0.145 : 0.125, 0, Math.PI * 2, true);
      puzzleShoe.holes.push(ch);
    }
    addExtrude(triggerGroup, puzzleShoe, trigWidth, 0.028, mTrigger, 0, 0, 0, 0, 0, 0, true, 14);

    // SV Puzzle interlocking seam line between base carrier & replaceable finger shoe insert
    [-1, 1].forEach((side) => {
      addBox(triggerGroup, 0.035, 1.30, 0.03, -1.80, trigMidY, side * (trigWidth / 2 + 0.022), mDarkRecess);
    });
    // Fine horizontal anti-slip CNC serrations across vertical flat finger pad
    for (let i = 0; i < 10; i++) {
      const sy = trigBotY + 0.20 + i * 0.112;
      if (Math.abs(sy - trigMidY) > 0.12) {
        addBox(triggerGroup, 0.035, 0.03, trigWidth * 0.88, -1.39, sy, 0, mDarkRecess);
      }
    }
    // Center countersunk hex overtravel stop screw
    addCyl(triggerGroup, 0.10, 0.10, 0.08, 12, -1.40, trigMidY, 0, mDarkRecess, 0, 0, Math.PI / 2);
    addCyl(triggerGroup, 0.06, 0.06, 0.10, 6, -1.39, trigMidY, 0, mSteelPin, 0, 0, Math.PI / 2);
  } else if (config.triggerStyle === 'short_speed') {
    // Revanchist Type-G Short Speed Flat Trigger: compact short-reach profile closer to grip frontstrap
    // with subtle ergonomic forward-raked lower toe & crisp beveled vertical racetrack cutout!
    const shortShoe = new THREE.Shape();
    shortShoe.moveTo(trigRearX, trigBotY + 0.04);
    shortShoe.lineTo(-1.98, trigBotY + 0.04);
    shortShoe.quadraticCurveTo(-1.82, trigBotY + 0.06, -1.84, trigBotY + 0.22);
    shortShoe.lineTo(-1.98, trigTopY - 0.16);
    shortShoe.quadraticCurveTo(-2.00, trigTopY - 0.02, -2.14, trigTopY - 0.04);
    shortShoe.lineTo(trigRearX, trigTopY - 0.04);
    shortShoe.closePath();

    // Sleek vertical racetrack slot milled cleanly through short shoe body
    shortShoe.holes.push(makeRoundedRectPath(-2.52, trigMidY, 0.34, 0.86, 0.15));
    addExtrude(triggerGroup, shortShoe, trigWidth, 0.026, mTrigger, 0, 0, 0, 0, 0, 0, true, 12);

    // Fine anti-slip serrations following the slight speed-trigger rake angle
    for (let i = 0; i < 8; i++) {
      const frac = i / 7;
      const sy = (trigBotY + 0.26) + frac * 0.90;
      const sx = -1.84 - frac * 0.12;
      if (Math.abs(sy - trigMidY) > 0.11) {
        addBox(triggerGroup, 0.035, 0.03, trigWidth * 0.86, sx + 0.02, sy, 0, mDarkRecess);
      }
    }
    addCyl(triggerGroup, 0.09, 0.09, 0.08, 12, -1.90, trigMidY, 0, mDarkRecess, 0, 0, Math.PI / 2);
    addCyl(triggerGroup, 0.055, 0.055, 0.10, 6, -1.89, trigMidY, 0, mSteelPin, 0, 0, Math.PI / 2);
  } else {
    // 'skeleton_curved' — Authentic STI / Revanchist Type-F / AM 3-Hole Curved 2011 Match Trigger!
    // Full-height linear CNC guide body extending cleanly into grip slot + ergonomic concave finger arc!
    const curvedShoe = new THREE.Shape();
    curvedShoe.moveTo(trigRearX, trigBotY);
    curvedShoe.lineTo(-1.58, trigBotY);
    // Softly rounded lower toe sweeping upward into deep ergonomic concave finger arc
    curvedShoe.quadraticCurveTo(-1.26, trigBotY + 0.02, -1.32, trigBotY + 0.22);
    curvedShoe.quadraticCurveTo(-1.92, trigMidY, -1.48, trigTopY - 0.18);
    curvedShoe.quadraticCurveTo(-1.44, trigTopY, -1.68, trigTopY);
    curvedShoe.lineTo(trigRearX, trigTopY);
    curvedShoe.closePath();

    // 3 classic STI / 2011 circular lightening ports nested cleanly along the curved shoe profile
    const holeSpecs = [
      [-2.32, -0.44, 0.135],
      [-2.48, -0.85, 0.155],
      [-2.28, -1.26, 0.135],
    ];
    for (const [hx, hy, hr] of holeSpecs) {
      const ch = new THREE.Path();
      ch.absarc(hx, hy, hr, 0, Math.PI * 2, true);
      curvedShoe.holes.push(ch);
    }
    addExtrude(triggerGroup, curvedShoe, trigWidth, 0.028, mTrigger, 0, 0, 0, 0, 0, 0, true, 16);

    // Ergonomic horizontal anti-slip serrations mapped along the exact quadratic concave finger curve!
    // P0 = (-1.32, -1.34), P1 = (-1.92, -0.85), P2 = (-1.48, -0.32)
    for (let i = 0; i < 9; i++) {
      const t = 0.08 + (i / 8) * 0.84;
      const omt = 1 - t;
      const sx = omt * omt * (-1.32) + 2 * omt * t * (-1.92) + t * t * (-1.48);
      const sy = omt * omt * (trigBotY + 0.22) + 2 * omt * t * trigMidY + t * t * (trigTopY - 0.18);
      if (Math.abs(sy - trigMidY) > 0.12) {
        addBox(triggerGroup, 0.035, 0.03, trigWidth * 0.86, sx + 0.025, sy, 0, mDarkRecess);
      }
    }
    // Flush recessed center hex overtravel stop screw on concave curve apex
    addCyl(triggerGroup, 0.095, 0.095, 0.08, 12, -1.66, trigMidY, 0, mDarkRecess, 0, 0, Math.PI / 2);
    addCyl(triggerGroup, 0.055, 0.055, 0.10, 6, -1.65, trigMidY, 0, mSteelPin, 0, 0, Math.PI / 2);
  }

  // =========================================================================
  // 9. COMPETITION CNC HAMMER (Dr. Black Anvil T-Head / Tiger Delta / Infinity Loop)
  // =========================================================================
  const hammerGroup = registerPart('hammer', [-4.0, 2.2, 0]);
  const hammerPivot = new THREE.Group();
  hammerPivot.position.set(-7.68, 1.48, 0);
  hammerGroup.add(hammerPivot);
  assemblies.hammerPivot = hammerPivot;

  if (config.hammerStyle === 'drblack_anvil') {
    // Modeled directly from Bang Bang photo: Dr. Black "Hammer-Type" T-Head Anvil Competition Hammer!
    const anvil = new THREE.Shape();
    anvil.moveTo(0.10, -0.18);
    anvil.lineTo(-0.62, 0.56);
    anvil.lineTo(-0.46, 0.72);
    anvil.lineTo(-1.12, 1.18);
    anvil.lineTo(-1.58, 0.94); // Rear claw beak of carpenter hammer head
    anvil.lineTo(-1.66, 1.14);
    anvil.lineTo(-1.02, 1.62); // Flat top anvil crown
    anvil.lineTo(-0.50, 1.38); // Forward striking face of hammer head
    anvil.lineTo(-0.64, 1.14);
    anvil.lineTo(-0.18, 0.80);
    anvil.lineTo(0.24, 0.44);
    anvil.closePath();
    addExtrude(hammerPivot, anvil, 0.54, 0.035, mHammer, 0, 0, 0, 0, 0, 0, true, 10);
    // Countersunk side detail screw matching Dr. Black Hammer photo!
    addCyl(hammerPivot, 0.11, 0.11, 0.62, 10, -0.22, 0.42, 0, mSteelPin, Math.PI / 2, 0, 0);
  } else if (config.hammerStyle === 'tiger_skeleton') {
    const hShape = new THREE.Shape();
    hShape.moveTo(0.05, -0.18);
    hShape.lineTo(-1.46, 0.84);
    hShape.quadraticCurveTo(-1.58, 1.18, -1.04, 1.56);
    hShape.lineTo(0.22, 0.80);
    hShape.closePath();
    const hHole = new THREE.Path();
    hHole.moveTo(-0.34, 0.34);
    hHole.lineTo(-1.02, 0.88);
    hHole.lineTo(-0.84, 1.18);
    hHole.lineTo(-0.14, 0.62);
    hHole.closePath();
    hShape.holes.push(hHole);
    addExtrude(hammerPivot, hShape, 0.54, 0.035, mHammer, 0, 0, 0, 0, 0, 0, true, 12);
  } else {
    const loopShape = new THREE.Shape();
    loopShape.moveTo(0.08, -0.16);
    loopShape.quadraticCurveTo(-0.76, 0.14, -1.32, 0.80);
    loopShape.quadraticCurveTo(-1.58, 1.14, -1.24, 1.44);
    loopShape.quadraticCurveTo(-0.86, 1.66, -0.34, 1.32);
    loopShape.quadraticCurveTo(0.06, 1.04, 0.24, 0.58);
    loopShape.closePath();

    const tearHole = new THREE.Path();
    tearHole.moveTo(-0.24, 0.36);
    tearHole.quadraticCurveTo(-0.76, 0.62, -1.06, 0.94);
    tearHole.quadraticCurveTo(-1.20, 1.12, -1.00, 1.24);
    tearHole.quadraticCurveTo(-0.78, 1.34, -0.46, 1.08);
    tearHole.quadraticCurveTo(-0.18, 0.82, -0.10, 0.50);
    tearHole.closePath();
    loopShape.holes.push(tearHole);

    addExtrude(hammerPivot, loopShape, 0.52, 0.03, mHammer, 0, 0, 0, 0, 0, 0, true, 14);
  }

  // =========================================================================
  // 10. HIGH-CUT UPSWEPT BEAVERTAIL & DR. BLACK SERRATED SKELETON AMBI SAFETY
  //     (Modeled directly from Bang Bang Dr. Black Type-A Grip & Thumb Safety photos!)
  // =========================================================================
  const safetiesGroup = registerPart('safeties', [-4.6, 0.4, 0]);

  const gsGeo = createErgonomicInfinityGripSafetyGeometry();
  const gsMesh = new THREE.Mesh(gsGeo, mSafeties);
  gsMesh.castShadow = true;
  safetiesGroup.add(gsMesh);

  for (let i = 0; i < 4; i++) {
    addCyl(safetiesGroup, 0.045, 0.045, 1.06, 8, -8.56 + i * 0.04, -1.72 - i * 0.14, 0, mDarkRecess, Math.PI / 2, 0, 0);
  }

  // Wide Sculpted Competition Shielded Ambi Thumb Safety with Skeleton Cutouts & Serrated Paddle!
  [-1, 1].forEach((side) => {
    const pivotBase = new THREE.Shape();
    pivotBase.moveTo(-8.55, 0.92);
    pivotBase.quadraticCurveTo(-8.05, 0.28, -7.22, 0.36);
    pivotBase.quadraticCurveTo(-6.62, 0.46, -6.58, 1.12);
    pivotBase.lineTo(-6.75, 1.62);
    pivotBase.lineTo(-8.55, 1.56);
    pivotBase.closePath();
    // Crisp skeleton lightening cutout punched through side plate (exact Dr. Black Thumb Safety photo!)
    pivotBase.holes.push(makeRoundedRectPath(-7.42, 0.96, 0.62, 0.34, 0.10));
    addExtrude(safetiesGroup, pivotBase, 0.24, 0.035, mSafeties, 0, 0, side * 1.24, 0, 0, 0, true, 12);

    const wingPaddle = new THREE.Shape();
    wingPaddle.moveTo(-8.46, 1.16);
    wingPaddle.lineTo(-6.34, 1.22);
    wingPaddle.lineTo(-6.20, 1.56);
    wingPaddle.lineTo(-8.36, 1.62);
    wingPaddle.closePath();
    addExtrude(safetiesGroup, wingPaddle, 0.72, 0.04, mSafeties, 0, 0, side * 1.54, 0, 0, 0, true, 8);
    // Longitudinal thumb-grip serration grooves along top shelf of paddle (exact Dr. Black photo!)
    for (let g = 0; g < 4; g++) {
      addBox(safetiesGroup, 1.98, 0.035, 0.055, -7.32, 1.62, side * (1.32 + g * 0.14), mDarkRecess);
    }

    const shieldS = new THREE.Shape();
    shieldS.moveTo(-8.48, 1.48);
    shieldS.lineTo(-6.22, 1.48);
    shieldS.lineTo(-6.36, 2.02);
    shieldS.quadraticCurveTo(-7.32, 2.18, -8.38, 2.02);
    shieldS.closePath();
    addExtrude(safetiesGroup, shieldS, 0.14, 0.025, mSafeties, 0, 0, side * 1.25, 0, 0, 0, false, 10);
  });

  // =========================================================================
  // 11. DR. BLACK BO-MAR ADJUSTABLE FIBER REAR SIGHT & 3-POST FRONT SIGHT
  //     (Modeled directly from Bang Bang Dr. Black Rear Sight & Revanchist Keep Pace photos!)
  // =========================================================================
  const ironSightsGroup = registerPart('ironSights', [0, 6.4, 0]);
  const showRearIron = config.opticMode === 'iron' && config.slideRacker === 'none';
  const showFrontIron = config.opticMode === 'iron' || config.opticMode === 'rmr_slide';

  if (showFrontIron) {
    const fsX = slideFrontX - 0.85;
    // 3-post skeletonized competition fiber front sight (front, center & rear protective bridges!)
    addBox(ironSightsGroup, 0.16, 0.48, 0.34, fsX - 0.42, slideTopY + 0.22, 0, mDarkRecess);
    addBox(ironSightsGroup, 0.14, 0.44, 0.34, fsX,        slideTopY + 0.20, 0, mDarkRecess);
    addBox(ironSightsGroup, 0.16, 0.48, 0.34, fsX + 0.42, slideTopY + 0.22, 0, mDarkRecess);
    addBox(ironSightsGroup, 1.02, 0.14, 0.42, fsX, slideTopY + 0.04, 0, mDarkRecess);
    addCyl(ironSightsGroup, 0.095, 0.095, 0.88, 12, fsX, slideTopY + 0.36, 0, mFiberGlow, 0, 0, Math.PI / 2);
  }

  if (showRearIron) {
    const rsX = slideRearX + 1.05;
    // Authentic Bo-Mar sloped adjustable target rear sight profile (exact Dr. Black photo!)
    const bomarProfile = new THREE.Shape();
    bomarProfile.moveTo(-0.88, 0.0);
    bomarProfile.lineTo(0.84, 0.0);
    bomarProfile.lineTo(0.76, 0.24);
    bomarProfile.lineTo(-0.36, 0.46);
    bomarProfile.lineTo(-0.88, 0.46);
    bomarProfile.closePath();
    addExtrude(ironSightsGroup, bomarProfile, 1.48, 0.025, mDarkRecess, rsX, slideTopY + 0.04, 0, 0, 0, 0, true, 8);
    // U-notch left & right rear blade ears
    addBox(ironSightsGroup, 0.44, 0.56, 0.50, rsX - 0.62, slideTopY + 0.36, -0.49, mDarkRecess);
    addBox(ironSightsGroup, 0.44, 0.56, 0.50, rsX - 0.62, slideTopY + 0.36,  0.49, mDarkRecess);
    // Recessed top elevation click screw + circular right-side slotted windage dial!
    addCyl(ironSightsGroup, 0.18, 0.18, 0.14, 12, rsX + 0.12, slideTopY + 0.36, 0, mSteelPin);
    addCyl(ironSightsGroup, 0.17, 0.17, 0.12, 12, rsX - 0.52, slideTopY + 0.28, 0.76, mSteelPin, Math.PI / 2, 0, 0);
    // Twin bright fiber optic rear rods flanking the U-notch
    addCyl(ironSightsGroup, 0.075, 0.075, 0.48, 10, rsX - 0.62, slideTopY + 0.42, -0.49, mFiberGlow, 0, 0, Math.PI / 2);
    addCyl(ironSightsGroup, 0.075, 0.075, 0.48, 10, rsX - 0.62, slideTopY + 0.42,  0.49, mFiberGlow, 0, 0, Math.PI / 2);
  }

  // =========================================================================
  // 12. OPTIC MOUNTS & RED DOTS (Revanchist Limcat True-Truss Blast-Shield Mount,
  //     Revanchist INF Twin-Sided Straddle Bridge V2 + HKK XH01, Slide RMR)
  // =========================================================================
  const opticGroup = registerPart('optic', [0, 7.6, -2.8]);
  if (config.opticMode === 'cmore_90') {
    // 12A. Modeled directly from Bang Bang photo: Revanchist Limcat Universal Optic Mount!
    // TRUE through-punched equilateral triangle truss lattice cutouts + 5 hex mounting bolts + 45° blast shield!
    const bridge = new THREE.Shape();
    bridge.moveTo(-1.35, 0.46);
    bridge.lineTo(3.22, 0.46);
    bridge.lineTo(3.22, 1.18);
    bridge.lineTo(1.75, 1.18);
    bridge.quadraticCurveTo(1.42, 2.25, 1.82, 3.05);
    bridge.quadraticCurveTo(2.45, 3.35, 3.25, 4.18);
    bridge.quadraticCurveTo(3.46, 4.44, 3.12, 4.52);
    bridge.quadraticCurveTo(2.48, 4.42, 1.98, 3.92);
    bridge.lineTo(-2.15, 3.92);
    bridge.lineTo(-2.15, 3.26);
    bridge.quadraticCurveTo(-1.82, 2.15, -1.62, 1.18);
    bridge.lineTo(-1.35, 0.46);
    bridge.closePath();

    // TRUE through-punched Limcat equilateral triangular truss cutouts (exact Bang Bang mount photo!)
    const triHoles = [
      [[-1.30, 1.48], [-0.46, 1.48], [-0.88, 2.22]],
      [[-0.24, 1.48], [ 0.60, 1.48], [ 0.18, 2.22]],
      [[ 0.82, 1.48], [ 1.42, 1.48], [ 1.12, 2.18]],
      [[-0.74, 2.40], [ 0.06, 2.40], [-0.34, 1.66]],
      [[ 0.32, 2.40], [ 1.12, 2.40], [ 0.72, 1.66]],
      [[-1.38, 2.52], [-0.54, 2.52], [-0.96, 3.26]],
      [[-0.32, 2.52], [ 0.52, 2.52], [ 0.10, 3.26]],
      [[ 0.74, 2.52], [ 1.46, 2.52], [ 1.10, 3.26]],
    ];
    for (const pts of triHoles) {
      bridge.holes.push(makePolyHole(pts));
    }

    addExtrude(opticGroup, bridge, 0.32, 0.035, mOpticMount, 0, 0, -1.32, 0, 0, 0, true, 16);

    // 5-Hole Flush Countersunk Hex Mounting Screws along lower rail foot (exact Bang Bang photo!)
    const footScrews = [2.74, 2.02, 1.30, 0.58, -0.14];
    for (const fx of footScrews) {
      addCyl(opticGroup, 0.21, 0.21, 0.40, 14, fx, 0.82, -1.36, mDarkRecess, Math.PI / 2, 0, 0);
      addCyl(opticGroup, 0.16, 0.16, 0.43, 12, fx, 0.82, -1.37, mSteelPin, Math.PI / 2, 0, 0);
      addCyl(opticGroup, 0.08, 0.08, 0.46, 6,  fx, 0.82, -1.38, mDarkRecess, Math.PI / 2, 0, 0);
    }

    const shelfShape = makeRoundedRectShape(4.25, 2.18, 0.18);
    const shelfGeo = new THREE.ExtrudeGeometry(shelfShape, {
      depth: 0.26, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 1,
    });
    shelfGeo.rotateX(Math.PI / 2);
    const shelfMesh = new THREE.Mesh(shelfGeo, mOpticMount);
    shelfMesh.position.set(-0.08, 3.96, -0.30);
    shelfMesh.castShadow = true;
    opticGroup.add(shelfMesh);

    // 45° swept forward blast-shield deflector wall
    const shieldWall = new THREE.Shape();
    shieldWall.moveTo(1.75, 3.80);
    shieldWall.quadraticCurveTo(2.48, 3.86, 3.16, 4.44);
    shieldWall.lineTo(3.32, 4.30);
    shieldWall.quadraticCurveTo(2.58, 3.66, 1.82, 3.62);
    shieldWall.closePath();
    addExtrude(opticGroup, shieldWall, 1.98, 0.025, mOpticMount, 0, 0, -0.18, 0, 0, 0, true, 12);

    // 12B. Sculpted C-MORE RTS2 Upright Competition Reflex Red Dot Sight
    const rtsX = -0.12;
    const rtsBaseY = 3.96;

    const rtsBase = new THREE.Shape();
    rtsBase.moveTo(-2.12, 0.0);
    rtsBase.lineTo(1.88, 0.0);
    rtsBase.lineTo(1.94, 0.56);
    rtsBase.lineTo(1.78, 0.72);
    rtsBase.lineTo(-2.06, 0.72);
    rtsBase.lineTo(-2.12, 0.56);
    rtsBase.closePath();
    addExtrude(opticGroup, rtsBase, 1.92, 0.035, mRedDotBody, rtsX, rtsBaseY, 0, 0, 0, 0, true, 10);

    addCyl(opticGroup, 0.14, 0.14, 0.08, 12, rtsX + 0.85, rtsBaseY + 0.36, -0.99, mDarkRecess, Math.PI / 2, 0, 0);
    addCyl(opticGroup, 0.14, 0.14, 0.08, 12, rtsX - 0.18, rtsBaseY + 0.36, -0.99, mDarkRecess, Math.PI / 2, 0, 0);
    addBox(opticGroup, 0.12, 0.04, 0.03, rtsX + 0.85, rtsBaseY + 0.36, -1.03, mSteelPin, 0, 0, 0.45);
    addBox(opticGroup, 0.12, 0.04, 0.03, rtsX - 0.18, rtsBaseY + 0.36, -1.03, mSteelPin, 0, 0, -0.45);

    const rtsArch = new THREE.Shape();
    rtsArch.moveTo(-0.98, 0);
    rtsArch.lineTo(-0.98, 1.05);
    rtsArch.quadraticCurveTo(-0.98, 1.72, 0, 1.72);
    rtsArch.quadraticCurveTo(0.98, 1.72, 0.98, 1.05);
    rtsArch.lineTo(0.98, 0);
    rtsArch.lineTo(0.74, 0);
    rtsArch.lineTo(0.74, 1.00);
    rtsArch.quadraticCurveTo(0.74, 1.46, 0, 1.46);
    rtsArch.quadraticCurveTo(-0.74, 1.46, -0.74, 1.00);
    rtsArch.lineTo(-0.74, 0);
    rtsArch.closePath();
    addExtrude(opticGroup, rtsArch, 0.86, 0.04, mRedDotBody, rtsX + 1.24, rtsBaseY + 0.66, 0, 0, Math.PI / 2, 0, true, 16);

    const cheekSlope = new THREE.Shape();
    cheekSlope.moveTo(0.84, 0.68);
    cheekSlope.lineTo(1.25, 0.68);
    cheekSlope.lineTo(1.18, 2.24);
    cheekSlope.quadraticCurveTo(0.78, 2.18, 0.42, 1.56);
    cheekSlope.quadraticCurveTo(0.10, 1.04, -0.35, 0.68);
    cheekSlope.closePath();
    [-1, 1].forEach((side) => {
      addExtrude(opticGroup, cheekSlope, 0.22, 0.03, mRedDotBody, rtsX, rtsBaseY, side * 0.86, 0, 0, 0, true, 12);
    });

    addBox(opticGroup, 0.05, 1.38, 1.44, rtsX + 1.24, rtsBaseY + 1.44, 0, mLensGlass);
    addCyl(opticGroup, 0.075, 0.075, 0.09, 12, rtsX + 1.24, rtsBaseY + 1.44, 0, mRedDotGlow, 0, 0, Math.PI / 2);
    addCyl(opticGroup, 0.14, 0.14, 0.14, 10, rtsX - 1.18, rtsBaseY + 0.74, 0, mBrassInner);
    addCyl(opticGroup, 0.12, 0.12, 0.12, 10, rtsX - 1.65, rtsBaseY + 0.42, 0.96, mSteelPin, Math.PI / 2, 0, 0);
  } else if (config.opticMode === 'inf_bridge') {
    // 12C. Modeled directly from Bang Bang photos: Revanchist INF Twin-Sided Straddle Bridge Mount V2 + HKK XH01 Red Dot!
    const legShape = new THREE.Shape();
    legShape.moveTo(-1.10, 0.50);
    legShape.lineTo(2.90, 0.50);
    legShape.lineTo(2.90, 1.22);
    legShape.lineTo(1.85, 3.88);
    legShape.lineTo(-2.10, 3.88);
    legShape.lineTo(-1.80, 3.25);
    legShape.lineTo(-1.10, 1.22);
    legShape.closePath();

    [-1, 1].forEach((side) => {
      addExtrude(opticGroup, legShape, 0.26, 0.03, mOpticMount, 0, 0, side * 1.32, 0, 0, 0, true, 12);
      // 3 crisp parallel diagonal CNC flute grooves milled into BOTH left & right bridge legs (exact INF V2 photo!)
      for (let g = 0; g < 3; g++) {
        addBox(opticGroup, 0.12, 2.38, 0.06, -0.35 + g * 0.72, 2.38, side * 1.47, mDarkRecess, 0, 0, -0.38);
      }
      // 3 countersunk mounting screws on each frame flank
      for (let s = 0; s < 3; s++) {
        const sx = -0.35 + s * 1.30;
        addCyl(opticGroup, 0.19, 0.19, 0.34, 12, sx, 0.86, side * 1.36, mDarkRecess, Math.PI / 2, 0, 0);
        addCyl(opticGroup, 0.13, 0.13, 0.37, 10, sx, 0.86, side * 1.37, mSteelPin, Math.PI / 2, 0, 0);
      }
    });

    // Sleek flat twin-straddle top bridge deck over slide
    const deckShape = makeRoundedRectShape(4.40, 2.76, 0.16);
    const deckGeo = new THREE.ExtrudeGeometry(deckShape, {
      depth: 0.24, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 1,
    });
    deckGeo.rotateX(Math.PI / 2);
    const deckMesh = new THREE.Mesh(deckGeo, mOpticMount);
    deckMesh.position.set(-0.08, 3.98, 0);
    deckMesh.castShadow = true;
    opticGroup.add(deckMesh);

    // HKK XH01 Micro Reflex Red Dot Sight (exact Bang Bang HKK XH01 photo: tall arch, green AR glass, side +/- buttons!)
    const xhX = -0.10;
    const xhY = 3.98;
    const xhBase = makeRoundedRectShape(3.65, 0.62, 0.14);
    addExtrude(opticGroup, xhBase, 1.98, 0.04, mRedDotBody, xhX, xhY + 0.32, 0, 0, 0, 0, true, 10);

    // Tall wide rounded-arch XH01 lens shroud
    const xhArch = new THREE.Shape();
    xhArch.moveTo(-1.02, 0);
    xhArch.lineTo(-1.02, 1.24);
    xhArch.quadraticCurveTo(-1.02, 1.90, 0, 1.90);
    xhArch.quadraticCurveTo(1.02, 1.90, 1.02, 1.24);
    xhArch.lineTo(1.02, 0);
    xhArch.lineTo(0.78, 0);
    xhArch.lineTo(0.78, 1.18);
    xhArch.quadraticCurveTo(0.78, 1.64, 0, 1.64);
    xhArch.quadraticCurveTo(-0.78, 1.64, -0.78, 1.18);
    xhArch.lineTo(-0.78, 0);
    xhArch.closePath();
    addExtrude(opticGroup, xhArch, 0.96, 0.045, mRedDotBody, xhX + 1.16, xhY + 0.42, 0, 0, Math.PI / 2, 0, true, 16);

    // Green AR-coated reflex objective lens + glowing red dot!
    addBox(opticGroup, 0.06, 1.48, 1.52, xhX + 1.18, xhY + 1.26, 0, mGreenLens);
    addCyl(opticGroup, 0.075, 0.075, 0.09, 12, xhX + 1.18, xhY + 1.26, 0, mRedDotGlow, 0, 0, Math.PI / 2);

    // Beveled left-side +/- brightness tactile buttons & top elevation turret dial
    addBox(opticGroup, 0.48, 0.30, 0.14, xhX + 0.15, xhY + 0.32, -1.03, mDarkRecess);
    addBox(opticGroup, 0.48, 0.30, 0.14, xhX - 0.46, xhY + 0.32, -1.03, mDarkRecess);
    addCyl(opticGroup, 0.22, 0.22, 0.12, 14, xhX - 0.72, xhY + 0.65, 0, mDarkRecess);
    addBox(opticGroup, 0.28, 0.04, 0.05, xhX - 0.72, xhY + 0.72, 0, mSteelPin);
  } else if (config.opticMode === 'rmr_slide') {
    const rmrX = slideRearX + 2.38;
    const rmrY = slideTopY + 0.02;
    const plate = makeRoundedRectShape(3.75, 2.08, 0.16);
    const plateGeo = new THREE.ExtrudeGeometry(plate, { depth: 0.20, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 1 });
    plateGeo.rotateX(Math.PI / 2);
    const plateMesh = new THREE.Mesh(plateGeo, mOpticMount);
    plateMesh.position.set(rmrX, rmrY + 0.20, 0);
    opticGroup.add(plateMesh);

    const baseS = makeRoundedRectShape(3.40, 0.54, 0.14);
    addExtrude(opticGroup, baseS, 1.92, 0.035, mRedDotBody, rmrX, rmrY + 0.45, 0, 0, 0, 0, true, 10);

    const arch = new THREE.Shape();
    arch.moveTo(-0.98, 0);
    arch.lineTo(-0.98, 1.20);
    arch.quadraticCurveTo(-0.98, 1.80, 0, 1.80);
    arch.quadraticCurveTo(0.98, 1.80, 0.98, 1.20);
    arch.lineTo(0.98, 0);
    arch.lineTo(0.74, 0);
    arch.lineTo(0.74, 1.14);
    arch.quadraticCurveTo(0.74, 1.54, 0, 1.54);
    arch.quadraticCurveTo(-0.74, 1.54, -0.74, 1.14);
    arch.lineTo(-0.74, 0);
    arch.closePath();

    addExtrude(opticGroup, arch, 0.58, 0.035, mRedDotBody, rmrX + 0.88, rmrY + 0.48, 0, 0, Math.PI / 2, 0, true, 14);
    addBox(opticGroup, 0.05, 1.34, 1.44, rmrX + 0.88, rmrY + 1.28, 0, mGreenLens);
    addCyl(opticGroup, 0.065, 0.065, 0.09, 10, rmrX + 0.88, rmrY + 1.28, 0, mRedDotGlow, 0, 0, Math.PI / 2);
    addCyl(opticGroup, 0.14, 0.14, 0.14, 10, rmrX - 0.55, rmrY + 0.74, 0, mBrassInner);
    addCyl(opticGroup, 0.12, 0.12, 0.14, 10, rmrX - 1.15, rmrY + 0.74, 0, mSteelPin);
  }

  // =========================================================================
  // 13. SCULPTED Z-STEPPED CNC SLIDE RACKER (Revanchist Left V2 / Tall Boy)
  //     (Modeled directly from Bang Bang Revanchist Cocking Handle Left V2 photo!)
  // =========================================================================
  const rackerGroup = registerPart('slideRacker', [-2.2, 5.2, -3.4]);
  if (config.slideRacker !== 'none') {
    const rx = slideRearX + 2.82;
    const ry = slideTopY;
    // Dovetail base block + countersunk top mounting screw
    addBox(rackerGroup, 1.06, 0.30, 1.46, rx, ry + 0.08, 0, mRacker);
    addCyl(rackerGroup, 0.16, 0.16, 0.12, 12, rx + 0.10, ry + 0.22, 0, mSteelPin);

    if (config.slideRacker === 'tall_boy') {
      addBox(rackerGroup, 0.56, 0.36, 1.52, rx, ry + 0.24, -1.16, mRacker, -0.32, 0, 0);
      addCyl(rackerGroup, 0.24, 0.20, 1.42, 14, rx, ry + 0.74, -1.90, mRacker, 0.34, 0, 0);
      addCyl(rackerGroup, 0.28, 0.28, 0.20, 14, rx, ry + 1.28, -2.14, mSlideAccent, 0.34, 0, 0);
    } else {
      // Exact Revanchist Left V2 Z-Stepped CNC Cocking Handle silhouette!
      // Horizontal step-out arm -> short Z-drop elbow -> angled upward finger bar -> flared end stop nub!
      addBox(rackerGroup, 0.50, 0.28, 0.88, rx - 0.18, ry + 0.12, -1.04, mRacker);
      addBox(rackerGroup, 0.44, 0.62, 0.32, rx - 0.18, ry + 0.44, -1.36, mRacker, -0.18, 0, 0);
      addBox(rackerGroup, 0.44, 0.28, 1.38, rx - 0.18, ry + 0.74, -1.98, mRacker, -0.22, 0, 0);
      // Flared end finger-stop nub at outer tip
      addBox(rackerGroup, 0.56, 0.42, 0.28, rx - 0.18, ry + 0.86, -2.62, mRacker, -0.22, 0, 0);
    }
  }

  // =========================================================================
  // 14. PRECISION CNC THUMB REST / GAS PEDAL
  //     (Revanchist TS Beveled Wing, KEKETAC Perforated Grid Pear, INF Checkered Wedge)
  // =========================================================================
  const thumbRestGroup = registerPart('thumbRest', [1.2, 0.2, -4.4]);
  if (config.thumbRest !== 'none') {
    const isFrameOptic = config.opticMode === 'cmore_90' || config.opticMode === 'inf_bridge';
    const trX = isFrameOptic ? -0.42 : 2.85;
    const trY = isFrameOptic ? 1.88 : 0.92;
    const trBaseZ = isFrameOptic ? -1.52 : -1.26;

    if (config.thumbRest === 'rev_ts_pedal') {
      // Modeled directly from Bang Bang photo: Revanchist TS Style Thumbrest!
      // 3-hole mounting foot + angled support gusset + V-cradled beveled wing!
      const tsFoot = makeRoundedRectShape(2.15, 0.56, 0.14);
      addExtrude(thumbRestGroup, tsFoot, 0.24, 0.03, mThumbRest, trX, trY - 0.35, trBaseZ, 0, 0, 0, true, 8);
      for (let i = -1; i <= 1; i++) {
        addCyl(thumbRestGroup, 0.12, 0.12, 0.30, 10, trX + i * 0.62, trY - 0.35, trBaseZ - 0.02, mSteelPin, Math.PI / 2, 0, 0);
      }
      // Angled front-raked beveled wing shelf (V-cradle catching thumb cleanly)
      const tsWing = makeRoundedRectShape(1.55, 1.92, 0.20);
      addExtrude(thumbRestGroup, tsWing, 0.28, 0.04, mThumbRest, trX + 0.18, trY + 0.26, trBaseZ - 0.52, -0.58, 0.18, 0.42, true, 10);
      // Rear vertical thumb-stop backing flange (exact TS Style photo!)
      const tsStop = makeRoundedRectShape(1.22, 1.32, 0.18);
      addExtrude(thumbRestGroup, tsStop, 0.22, 0.03, mThumbRest, trX - 0.65, trY + 0.18, trBaseZ - 0.42, -0.22, -0.42, 0.22, true, 8);
    } else if (config.thumbRest === 'keke_pear') {
      // Modeled directly from Bang Bang photo: KEKETAC CNC 6061-T6 Multi-Position Perforated Plate + Checkered Block!
      const plate = new THREE.Shape();
      plate.moveTo(-1.15, -0.58);
      plate.lineTo(0.25, -0.58);
      plate.lineTo(1.45, 0.46);
      plate.lineTo(1.18, 0.86);
      plate.lineTo(-0.85, 0.64);
      plate.closePath();
      addExtrude(thumbRestGroup, plate, 0.20, 0.03, mThumbRest, trX, trY, trBaseZ - 0.06, 0, 0, 0, true, 8);
      // Perforated adjustment hole grid across the CNC plate (exact KEKETAC photo!)
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 4; c++) {
          addCyl(thumbRestGroup, 0.08, 0.08, 0.26, 8, trX - 0.42 + c * 0.42, trY + 0.04 + r * 0.34, trBaseZ - 0.08, mDarkRecess, Math.PI / 2, 0, 0);
        }
      }
      // Raised rectangular 25-LPI diamond checkered thumb block bolted to plate
      const block = makeRoundedRectShape(1.56, 0.88, 0.12);
      const blockGeo = new THREE.ExtrudeGeometry(block, { depth: 0.76, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2, curveSegments: 8 });
      blockGeo.rotateX(Math.PI / 2);
      const blockMesh = new THREE.Mesh(blockGeo, mThumbRestPad);
      blockMesh.position.set(trX + 0.36, trY + 0.28, trBaseZ - 0.56);
      blockMesh.rotation.set(-0.28, 0.12, 0.22);
      thumbRestGroup.add(blockMesh);
    } else {
      // Sculpted Trapezoidal Wedge Limcat/INF CNC Gas Pedal with 25-LPI Checkered Pad
      const wedge = new THREE.Shape();
      wedge.moveTo(-1.18, -0.42);
      wedge.lineTo(1.22, -0.42);
      wedge.lineTo(0.86, 0.56);
      wedge.lineTo(-0.88, 0.36);
      wedge.closePath();

      addExtrude(thumbRestGroup, wedge, 0.42, 0.045, mThumbRest, trX, trY, trBaseZ - 0.22, -0.34, 0.06, 0, true, 8);

      const padWedge = new THREE.Shape();
      padWedge.moveTo(-1.02, -0.30);
      padWedge.lineTo(1.06, -0.30);
      padWedge.lineTo(0.74, 0.42);
      padWedge.lineTo(-0.76, 0.26);
      padWedge.closePath();
      addExtrude(thumbRestGroup, padWedge, 0.12, 0.02, mThumbRestPad, trX, trY + 0.04, trBaseZ - 0.42, -0.34, 0.06, 0, false, 8);

      addCyl(thumbRestGroup, 0.12, 0.12, 0.28, 10, trX - 0.58, trY - 0.52, trBaseZ + 0.02, mSteelPin, Math.PI / 2, 0, 0);
      addCyl(thumbRestGroup, 0.12, 0.12, 0.28, 10, trX + 0.58, trY - 0.52, trBaseZ + 0.02, mSteelPin, Math.PI / 2, 0, 0);
    }
  }

  root.position.set(0.2, 1.8, 0);

  const materialSlots = {
    slide:           { mat: mSlideMain,    surface: null },
    slideAccent:     { mat: mSlideAccent,  surface: null },
    frame:           { mat: mFrameMain,    surface: null },
    frameAccent:     { mat: mFrameAccent,  surface: null },
    grip:            { mat: mGripMain,     surface: gripSurfaceOverride },
    gripSmooth:      { mat: mGripSmooth,   surface: config.gripStyle === 'stippled_treebark' || config.gripStyle === 'polymer_classic' ? null : 'brushed' },
    gripMsh:         { mat: mGripMsh,      surface: 'msh_checkering' },
    gripInsert:      { mat: mGripInsert,   surface: 'sandpaper' },
    outerBarrel:     { mat: mBarrel,       surface: null },
    guideRod:        { mat: mGuideRod,     surface: null },
    guidePlug:       { mat: mGuidePlug,    surface: null },
    compensator:     { mat: mComp,         surface: null },
    magwell:         { mat: mMagwell,      surface: null },
    trigger:         { mat: mTrigger,      surface: null },
    hammer:          { mat: mHammer,       surface: null },
    safeties:        { mat: mSafeties,     surface: null },
    opticMount:      { mat: mOpticMount,   surface: null },
    opticLattice:    { mat: mOpticLattice, surface: 'optic_lattice' },
    redDot:          { mat: mRedDotBody,   surface: null },
    slideRacker:     { mat: mRacker,       surface: null },
    thumbRest:       { mat: mThumbRest,    surface: null },
    thumbRestPad:    { mat: mThumbRestPad, surface: 'msh_checkering' },
    magBasePad:      { mat: mMagPad,       surface: null },
  };

  return {
    root,
    assemblies,
    materialSlots,
    isSplitSlide: isSplit,
    rmrRidesSlide: config.opticMode === 'rmr_slide',
  };
}
