// src/components/landing/house.js
// The house the "how it works" section puts together on its own, following the
// construction sequence from foundation to dry-in:
//   1. Concrete foundation (cimentación, formed out of particles in HouseAssembly)
//   2. Exterior wall panels (8' framed panels set around the perimeter)
//   3. Interior wall panels (2x4 framed partitions)
//   4. Walls sheathing (4x8 horizontal OSB cut around rough openings)
//   5. Gables (framed 2x4 rake walls on both ends)
//   6. Gables sheathing (OSB clipped to the 6/12 roof rake)
//   7. Trusses (common trusses at 24" o.c. between the gables)
//   8. Roof sheathing (4x8 OSB laid eave-to-ridge on both slopes)
//   9. Exterior windows and exterior doors (glazed units with exterior trim)
import { frameWall, clipToRect } from './walls';

const T = 1.5;
const LEN = 336;      // 28'
const WID = 240;      // 20'
const WALL_H = 109.125;

/** A common truss: bottom chord, two top chords at the pitch, a king post and two webs. */
function truss(span, pitch) {
  const rise = (span / 2) * pitch;
  const ang = Math.atan(pitch);
  const top = Math.hypot(span / 2, rise);
  const members = [];
  const add = (x, y, w, rot) => members.push({ kind: 'plate', x, y, w, h: 3.5, z: 0, d: T, rot, len: w });
  add(0, 0, span, 0);
  add(span / 4 - top / 2, rise / 2 - 1.75 + 1.75, top, ang);
  add((3 * span) / 4 - top / 2, rise / 2 - 1.75 + 1.75, top, -ang);
  members.push({ kind: 'plate', x: span / 2 - 1.75, y: 3.5, w: 3.5, h: rise - 4, z: 0, d: T, len: rise });
  const web = Math.hypot(span / 4, rise / 2);
  const wa = Math.atan2(rise / 2, span / 4);
  add((3 * span) / 8 - web / 2, rise / 4, web, -wa + Math.PI);
  add((5 * span) / 8 - web / 2, rise / 4, web, wa - Math.PI);
  return { members, length: span, depth: T, height: rise };
}

/** Framed & glazed exterior window unit (inches; +z faces exterior). */
function windowUnit(ow, oh, wallDepth) {
  const members = [];
  const jf = 1.4;
  const trim = 2.4;
  const zExt = wallDepth + 0.08;
  // Recessed jamb inside rough opening
  members.push(
    { kind: 'frame', x: 0.1, y: 0.1, z: 0.6, w: ow - 0.2, h: jf, d: wallDepth - 0.5 },
    { kind: 'frame', x: 0.1, y: oh - jf - 0.1, z: 0.6, w: ow - 0.2, h: jf, d: wallDepth - 0.5 },
    { kind: 'frame', x: 0.1, y: jf + 0.1, z: 0.6, w: jf, h: oh - 2 * jf - 0.2, d: wallDepth - 0.5 },
    { kind: 'frame', x: ow - jf - 0.1, y: jf + 0.1, z: 0.6, w: jf, h: oh - 2 * jf - 0.2, d: wallDepth - 0.5 },
  );
  // Exterior brickmould casing & projecting sill nose
  members.push(
    { kind: 'frame', x: -trim, y: oh - 0.3, z: zExt, w: ow + 2 * trim, h: trim + 0.3, d: 0.75 },
    { kind: 'frame', x: -trim, y: 0.2, z: zExt, w: trim + 0.3, h: oh - 0.5, d: 0.75 },
    { kind: 'frame', x: ow - 0.3, y: 0.2, z: zExt, w: trim + 0.3, h: oh - 0.5, d: 0.75 },
    { kind: 'frame', x: -trim - 0.6, y: -1.6, z: zExt, w: ow + 2 * (trim + 0.6), h: 1.9, d: 1.3 },
  );
  // Insulated glass & sash mullions
  const gx = jf + 0.1;
  const gy = jf + 0.1;
  const gw = ow - 2 * gx;
  const gh = oh - 2 * gy;
  members.push(
    { kind: 'glass', x: gx, y: gy, z: wallDepth * 0.6, w: gw, h: gh, d: 0.55 },
    { kind: 'frame', x: gx, y: oh * 0.52 - 0.65, z: wallDepth * 0.56, w: gw, h: 1.3, d: 0.95 },
  );
  if (ow >= 44) {
    members.push({ kind: 'frame', x: ow / 2 - 0.7, y: gy, z: wallDepth * 0.55, w: 1.4, h: gh, d: 1.05 });
  }
  return { members, length: ow, depth: wallDepth };
}

/** Framed exterior single entry door or double patio door with upper glass lite(s). */
function doorUnit(ow, oh, wallDepth) {
  const members = [];
  const jf = 1.5;
  const trim = 2.75;
  const zExt = wallDepth + 0.08;
  const yBase = T + 0.08; // clears bottom PT plate
  // Jambs & steel threshold
  members.push(
    { kind: 'frame', x: 0.1, y: yBase, z: 0.5, w: jf, h: oh - yBase - 0.1, d: wallDepth - 0.4 },
    { kind: 'frame', x: ow - jf - 0.1, y: yBase, z: 0.5, w: jf, h: oh - yBase - 0.1, d: wallDepth - 0.4 },
    { kind: 'frame', x: jf + 0.1, y: oh - jf - 0.1, z: 0.5, w: ow - 2 * jf - 0.2, h: jf, d: wallDepth - 0.4 },
    { kind: 'steel', x: -1.2, y: yBase, z: wallDepth - 1.1, w: ow + 2.4, h: 1.15, d: 2.3 },
  );
  // Exterior head & side casings
  members.push(
    { kind: 'frame', x: -trim, y: oh - 0.3, z: zExt, w: ow + 2 * trim, h: trim + 0.3, d: 0.85 },
    { kind: 'frame', x: -trim, y: 0, z: zExt, w: trim + 0.3, h: oh - 0.3, d: 0.85 },
    { kind: 'frame', x: ow - 0.3, y: 0, z: zExt, w: trim + 0.3, h: oh - 0.3, d: 0.85 },
  );

  const ly0 = yBase + 1.2;
  const ly1 = oh - jf - 0.2;
  const leafH = ly1 - ly0;
  const zLeaf = wallDepth - 2.1;
  const dLeaf = 1.75;
  const isDouble = ow >= 50;
  const innerX0 = jf + 0.2;
  const innerW = ow - 2 * innerX0;

  const addLeaf = (lx, lw) => {
    const botH = leafH * 0.47;
    const topR = 5.0;
    const stile = Math.min(4.6, lw * 0.22);
    const liteY0 = ly0 + botH;
    const liteH = leafH - botH - topR;
    members.push(
      { kind: 'door', x: lx, y: ly0, z: zLeaf, w: lw, h: botH, d: dLeaf },
      { kind: 'door', x: lx, y: ly1 - topR, z: zLeaf, w: lw, h: topR, d: dLeaf },
      { kind: 'door', x: lx, y: liteY0, z: zLeaf, w: stile, h: liteH, d: dLeaf },
      { kind: 'door', x: lx + lw - stile, y: liteY0, z: zLeaf, w: stile, h: liteH, d: dLeaf },
      { kind: 'glass', x: lx + stile, y: liteY0, z: zLeaf + 0.55, w: lw - 2 * stile, h: liteH, d: 0.65 },
    );
  };

  if (isDouble) {
    const gap = 1.1;
    const lw = (innerW - gap) / 2;
    addLeaf(innerX0, lw);
    addLeaf(innerX0 + lw + gap, lw);
    members.push({ kind: 'frame', x: innerX0 + lw, y: ly0, z: zLeaf - 0.05, w: gap, h: leafH, d: dLeaf + 0.2 });
  } else {
    addLeaf(innerX0, innerW);
  }
  return { members, length: ow, depth: wallDepth };
}

/** Rectangles left of a rectangle once the openings are cut out of it. */
function cutOut(rect, holes) {
  let parts = [rect];
  for (const [hx0, hy0, hx1, hy1] of holes) {
    const next = [];
    for (const [x0, y0, x1, y1] of parts) {
      if (hx1 <= x0 || hx0 >= x1 || hy1 <= y0 || hy0 >= y1) { next.push([x0, y0, x1, y1]); continue; }
      if (hx0 > x0) next.push([x0, y0, hx0, y1]);
      if (hx1 < x1) next.push([hx1, y0, x1, y1]);
      const mx0 = Math.max(x0, hx0); const mx1 = Math.min(x1, hx1);
      if (hy0 > y0) next.push([mx0, y0, mx1, hy0]);
      if (hy1 < y1) next.push([mx0, hy1, mx1, y1]);
    }
    parts = next;
  }
  return parts.filter(([x0, y0, x1, y1]) => x1 - x0 > 1 && y1 - y0 > 1);
}

const SHEET_L = 96;   // a 4x8 sheet laid horizontally: 8' along the wall
const SHEET_H = 48;   // and 4' up
const OSB = 7 / 16;
const D6 = 5.5; const D4 = 3.5;
// the roof: 6/12, its sheathing sits on the truss top chords, 64" over the wall
// plates at the ridge. The gables are framed to stay under that plane, 3/4" clear.
const PITCH = 6 / 12;
const ROOF_SEAT = 64;
const GABLE_EAVE = ROOF_SEAT - (WID / 2) * PITCH - 0.75;

/**
 * The pieces in exact construction order across build progress [0..1]
 * (after the concrete foundation forms out of particles in HouseAssembly).
 */
export function housePieces() {
  const ft = (i) => i / 12;
  const y0 = 1;                               // top of the concrete foundation
  const yTop = y0 + ft(WALL_H);
  const hx = ft(LEN) / 2; const hz = ft(WID) / 2;
  const longLen = LEN - 2 * OSB;
  const sideLen = WID - 2 * (D6 + OSB);
  const wallDepth = D6 + OSB;

  // exterior walls: outer face, orientation, and rough openings (windows & doors)
  const walls = [
    { key: 'front', len: longLen, ry: 0, face: hz, bearing: true, sheath: [-OSB, longLen + OSB],
      openings: [
        { x: 40, w: 36, h: 48, sill: 36, header: 10 },
        { x: 140, w: 38, h: 82.5, sill: 0, header: 10 },
        { x: 214, w: 48, h: 48, sill: 36, header: 10 },
      ] },
    { key: 'right', len: sideLen, ry: Math.PI / 2, face: hx, bearing: false, sheath: [-D6, sideLen + D6],
      openings: [{ x: 110, w: 36, h: 48, sill: 36, header: 10 }] },
    { key: 'back', len: longLen, ry: Math.PI, face: hz, bearing: true, sheath: [-OSB, longLen + OSB],
      openings: [
        { x: 30, w: 36, h: 48, sill: 36, header: 10 },
        { x: 210, w: 64, h: 82.5, sill: 0, header: 12 },
      ] },
    { key: 'left', len: sideLen, ry: -Math.PI / 2, face: hx, bearing: false, sheath: [-D6, sideLen + D6],
      openings: [{ x: 110, w: 36, h: 48, sill: 36, header: 10 }] },
  ];
  const along = (w, lxInches) => [Math.cos(w.ry) * ft(lxInches), -Math.sin(w.ry) * ft(lxInches)];
  const out = (w) => [Math.sin(w.ry), Math.cos(w.ry)];

  const panels = [];
  const sheets = [];
  const extWindows = [];
  const extDoors = [];
  const unitCache = new Map();
  const getUnit = (kind, ow, oh) => {
    const k = `${kind}:${ow}x${oh}`;
    if (!unitCache.has(k)) {
      unitCache.set(k, kind === 'door' ? doorUnit(ow, oh, wallDepth) : windowUnit(ow, oh, wallDepth));
    }
    return unitCache.get(k);
  };

  for (const w of walls) {
    const [nx, nz] = out(w);
    const frameC = w.face - ft(OSB + D6 / 2);
    // 8' exterior panels
    for (let a = 0; a < w.len - 1; a += SHEET_L) {
      const b = Math.min(w.len, a + SHEET_L);
      const openings = w.openings.filter((o) => o.x >= a && o.x + o.w <= b).map((o) => ({ ...o, x: o.x - a }));
      const framed = frameWall({ length: b - a, height: WALL_H, size: 6, oc: 16, openings, bearing: w.bearing });
      const [ax, az] = along(w, (a + b) / 2 - w.len / 2);
      panels.push({ key: `${w.key}${a}`, framed, pos: [nx * frameC + ax, y0, nz * frameC + az], ry: w.ry, from: [nx * 14, 6, nz * 14] });
    }
    // OSB laid horizontally, cut around openings
    const holes = w.openings.map((o) => [o.x, o.sill, o.x + o.w, o.sill + o.h]);
    const faceC = w.face - ft(OSB) / 2;
    const g = 3 / 16;
    for (let r0 = 0; r0 < WALL_H - 0.5; r0 += SHEET_H) {
      const r1 = Math.min(WALL_H, r0 + SHEET_H);
      for (let c0 = w.sheath[0]; c0 < w.sheath[1] - 0.5; c0 += SHEET_L) {
        const c1 = Math.min(w.sheath[1], c0 + SHEET_L);
        for (const [x0, yy0, x1, yy1] of cutOut([c0, r0, c1, r1], holes)) {
          const [ax, az] = along(w, (x0 + x1) / 2 - w.len / 2);
          sheets.push({
            key: `osb-${w.key}-${r0}-${x0}-${yy0}`,
            box: [ft(x1 - x0 - 2 * g), ft(yy1 - yy0 - 2 * g), ft(OSB)],
            pos: [nx * faceC + ax, y0 + ft((yy0 + yy1) / 2), nz * faceC + az],
            ry: w.ry,
            from: [nx * 6, 2, nz * 6],
          });
        }
      }
    }
    // Exterior windows (sill > 0) and exterior doors (sill === 0)
    const unitC = w.face - ft(wallDepth) / 2;
    w.openings.forEach((o, idx) => {
      const isDoor = o.sill === 0;
      const [ax, az] = along(w, o.x + o.w / 2 - w.len / 2);
      const item = {
        key: `${isDoor ? 'door' : 'win'}-${w.key}-${idx}`,
        framed: getUnit(isDoor ? 'door' : 'win', o.w, o.h),
        pos: [nx * unitC + ax, y0 + ft(o.sill), nz * unitC + az],
        ry: w.ry,
        spin: 0,
        from: [nx * 8, 0.6, nz * 8],
      };
      if (isDoor) extDoors.push(item);
      else extWindows.push(item);
    });
  }

  const part1 = frameWall({ length: 200, height: WALL_H, size: 4, oc: 16, openings: [{ x: 120, w: 32, h: 82.5, sill: 0, header: 6 }] });
  const part2 = frameWall({ length: 96, height: WALL_H, size: 4, oc: 16, openings: [{ x: 30, w: 32, h: 82.5, sill: 0, header: 6 }] });
  const gable = frameWall({ length: WID, height: GABLE_EAVE, size: 4, oc: 16, rake: PITCH });
  const tr = truss(WID, 6 / 12);
  const dIn = ft(D6 + OSB);
  const gableX = hx - ft(OSB) - ft(D4) / 2;

  // Gables OSB sheets clipped to the rake
  const half = WID / 2 - OSB;
  const outline = [[-half, 0], [half, 0], [half, GABLE_EAVE], [0, GABLE_EAVE + (WID / 2) * PITCH], [-half, GABLE_EAVE]];
  const gSheets = [];
  for (const side of [-1, 1]) {
    for (let r0 = 0; r0 < GABLE_EAVE + (WID / 2) * PITCH; r0 += SHEET_H) {
      for (let c0 = -half; c0 < half - 0.5; c0 += SHEET_L) {
        const poly = clipToRect(outline, [c0 + 1 / 16, r0 + 1 / 16, Math.min(half, c0 + SHEET_L) - 1 / 16, r0 + SHEET_H - 1 / 16]);
        if (poly.length >= 3) {
          gSheets.push({
            key: `gosb${side}${r0}${c0}`,
            poly: poly.map(([x, y]) => [ft(x), ft(y)]),
            pos: [side * (hx - ft(OSB)), yTop, 0],
            ry: (side * Math.PI) / 2,
            from: [side * 6, 3, 0],
          });
        }
      }
    }
  }

  // Roof 4x8 OSB sheets, eave rows first up to ridge
  const pitch = Math.atan(0.5);
  const ridge = yTop + ft(ROOF_SEAT);
  const slopeLen = (hz + 1) / Math.cos(pitch);
  const cols = [[-15, -7], [-7, 1], [1, 9], [9, 15]];
  const rows = [[0, 4], [4, 8], [8, slopeLen]];
  const t = ft(OSB);
  const roof = [];
  for (const side of [1, -1]) {
    rows.forEach(([d0, d1], r) => cols.forEach(([x0, x1]) => {
      const dc = (d0 + d1) / 2;
      roof.push({
        r, side,
        box: [x1 - x0 - 0.04, t, d1 - d0 - 0.04],
        pos: [(x0 + x1) / 2, ridge - dc * Math.sin(pitch) + t / 2 / Math.cos(pitch), side * dc * Math.cos(pitch)],
        rx: side * pitch,
      });
    }));
  }
  roof.sort((a, b) => b.r - a.r);

  // ---- Assemble in exact construction sequence across [0..1] ---------------
  const pieces = [];

  // 1. Exterior wall panels [0.00 .. 0.19]
  panels.forEach((p, i) => {
    const a = (i / panels.length) * 0.155;
    pieces.push({ ...p, at: [a, a + 0.035] });
  });

  // 2. Interior wall panels [0.19 .. 0.26]
  pieces.push(
    { key: 'part1', framed: part1, pos: [-hx + dIn + ft(200) / 2, y0, -1.5], ry: 0, from: [0, 14, 0], at: [0.19, 0.235] },
    { key: 'part2', framed: part2, pos: [ft(30), y0, -hz + dIn + ft(96) / 2], ry: Math.PI / 2, from: [0, 14, 0], at: [0.215, 0.26] },
  );

  // 3. Walls sheathing [0.26 .. 0.44]
  sheets.forEach((sh, i) => {
    const a = 0.26 + (i / sheets.length) * 0.155;
    pieces.push({ ...sh, at: [a, a + 0.025] });
  });

  // 4. Gables [0.44 .. 0.50]
  pieces.push(
    { key: 'gableL', framed: gable, pos: [-gableX, yTop, 0], ry: -Math.PI / 2, from: [-10, 9, 0], at: [0.44, 0.485] },
    { key: 'gableR', framed: gable, pos: [gableX, yTop, 0], ry: Math.PI / 2, from: [10, 9, 0], at: [0.455, 0.50] },
  );

  // 5. Gables sheathing [0.50 .. 0.57]
  gSheets.forEach((sh, i) => {
    const a = 0.50 + (i / gSheets.length) * 0.048;
    pieces.push({ ...sh, at: [a, a + 0.022] });
  });

  // 6. Trusses [0.57 .. 0.72]
  const n = 13;
  for (let i = 0; i < n; i++) {
    const a = 0.57 + (i / n) * 0.122;
    pieces.push({ key: `truss${i}`, framed: tr, pos: [-12 + i * 2, yTop, 0], ry: Math.PI / 2, from: [0, 10, 0], at: [a, a + 0.028] });
  }

  // 7. Roof sheathing [0.72 .. 0.87]
  roof.forEach((sh, i) => {
    const a = 0.72 + (i / roof.length) * 0.122;
    pieces.push({ key: `roof${i}`, box: sh.box, pos: sh.pos, ry: 0, rx: sh.rx, from: [0, 8, sh.side * 4], at: [a, a + 0.028] });
  });

  // 8. Exterior windows [0.87 .. 0.945] and exterior doors [0.94 .. 1.00]
  extWindows.forEach((win, i) => {
    const a = 0.87 + (i / Math.max(1, extWindows.length)) * 0.048;
    pieces.push({ ...win, at: [a, a + 0.028] });
  });
  extDoors.forEach((door, i) => {
    const a = 0.94 + (i / Math.max(1, extDoors.length)) * 0.03;
    pieces.push({ ...door, at: [a, a + 0.03] });
  });

  return { pieces, deck: { w: ft(LEN) + 0.6, d: ft(WID) + 0.6, h: y0 }, footprint: { hx, hz } };
}

/** Which of the five steps a point of the overall timeline [0..1] belongs to. */
export const STEP_AT = [0, 0.11, 0.34, 0.61, 0.88];
export const stepFor = (p) => STEP_AT.reduce((s, at, i) => (p >= at ? i : s), 0);
