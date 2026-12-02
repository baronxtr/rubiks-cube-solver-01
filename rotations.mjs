// Whole-cube rotations via 3D coordinates.
// Facelet index: face*9 + r*3 + c, faces U,R,F,D,L,B in Kociemba order.
// Each facelet has a 3D position (x,y,z in {-1,0,1}) and outward normal.
// Verified against CORNER_FACELET/EDGE_FACELET of the kit's cube.mjs.
export const FACES = 'URFDLB';

// normal of each face
const NORMALS = [
  [0, 1, 0], // U
  [1, 0, 0], // R
  [0, 0, 1], // F
  [0, -1, 0], // D
  [-1, 0, 0], // L
  [0, 0, -1], // B
];

// For face f, facelet (r,c): pos = normal + (c-1)*right + (r-1)*down
// right/down derived per face (see derivation in bench notes); posOf returns [x,y,z].
function faceletPos(f, r, c) {
  const n = NORMALS[f];
  let right, down;
  if (f === 0) { right = [1, 0, 0]; down = [0, 0, 1]; } // U
  else if (f === 3) { right = [1, 0, 0]; down = [0, 0, -1]; } // D
  else if (f === 1) { right = [0, 0, -1]; down = [0, -1, 0]; } // R
  else if (f === 4) { right = [0, 0, 1]; down = [0, -1, 0]; } // L
  else if (f === 2) { right = [1, 0, 0]; down = [0, -1, 0]; } // F
  else { right = [-1, 0, 0]; down = [0, -1, 0]; } // B
  return [
    n[0] + (c - 1) * right[0] + (r - 1) * down[0],
    n[1] + (c - 1) * right[1] + (r - 1) * down[1],
    n[2] + (c - 1) * right[2] + (r - 1) * down[2],
  ];
}

const POS = []; // POS[i] = [x,y,z]
const NOR = []; // NOR[i] = normal
for (let f = 0; f < 6; f++) {
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      POS.push(faceletPos(f, r, c));
      NOR.push(NORMALS[f]);
    }
  }
}

const key = (p) => p[0] + ',' + p[1] + ',' + p[2];
const indexByPosNor = new Map();
for (let i = 0; i < 54; i++) indexByPosNor.set(key(POS[i]) + '|' + key(NOR[i]), i);

function matVec(m, v) {
  return [
    m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
    m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
    m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
  ];
}
function det3(m) {
  return m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]);
}

// All 24 rotation matrices: rows are images of the x, y, z basis vectors.
function allRotations() {
  const mats = [];
  const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  for (const p of perms) {
    for (const sx of [1, -1]) for (const sy of [1, -1]) for (const sz of [1, -1]) {
      const m = [0, 0, 0, 0, 0, 0, 0, 0, 0];
      m[p[0]] = sx; m[3 + p[1]] = sy; m[6 + p[2]] = sz;
      if (det3(m) === 1) mats.push(m);
    }
  }
  return mats;
}

// A rotation: perm (rotatedString[j] = s[perm[j]]) and faceMap (rotated face g -> original face).
// The rotated string is relabelled to canonical orientation: a facelet whose colour names original
// face f is renamed to the face g now sitting at f's old place (faceMap[g] === f), so the centres
// read U,R,F,D,L,B again and Cube.fromFacelets accepts it. A move solved in the rotated frame
// maps back through faceMap (rotated face g -> original face faceMap[g]).
function makeRotation(m) {
  // perm: rotatedString[j] = s[perm[j]]. The physical facelet at (pos_i, nor_i) moves to
  // (R*pos_i, R*nor_i), so the facelet now at target j came from source R^-1 * (pos_j, nor_j).
  const inv = [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]; // transpose = inverse
  const perm = new Array(54);
  for (let j = 0; j < 54; j++) {
    const p2 = matVec(inv, POS[j]);
    const n2 = matVec(inv, NOR[j]);
    const i = indexByPosNor.get(key(p2) + '|' + key(n2));
    if (i === undefined) throw new Error('rotation does not map facelet ' + j);
    perm[j] = i;
  }
  // faceMap: rotated face g (normal n_g) comes from original face f with R*n_f = n_g.
  const faceMap = new Array(6);
  for (let g = 0; g < 6; g++) {
    const ng = NORMALS[g];
    // find f with matVec(m, NORMALS[f]) == ng
    for (let f = 0; f < 6; f++) {
      const nf2 = matVec(m, NORMALS[f]);
      if (nf2[0] === ng[0] && nf2[1] === ng[1] && nf2[2] === ng[2]) { faceMap[g] = f; break; }
    }
    if (faceMap[g] === undefined) throw new Error('no face for ' + g);
  }
  // invFaceMap: original face f -> rotated face g (faceMap[g] === f). Colour relabel: FACES[f] -> FACES[g].
  const invFaceMap = new Array(6);
  for (let g = 0; g < 6; g++) invFaceMap[faceMap[g]] = g;
  const relabel = {};
  for (let f = 0; f < 6; f++) relabel[FACES[f]] = FACES[invFaceMap[f]];
  return { perm, faceMap, invFaceMap, relabel, mat: m };
}

export const ROTATIONS = allRotations().map(makeRotation);
// Put identity first.
ROTATIONS.sort((a, b) => {
  const ai = a.perm.every((v, i) => v === i) ? 0 : 1;
  const bi = b.perm.every((v, i) => v === i) ? 0 : 1;
  return ai - bi;
});

export function rotateString(s, rot) {
  const out = new Array(54);
  for (let j = 0; j < 54; j++) out[j] = rot.relabel[s[rot.perm[j]]];
  return out.join('');
}

// Map a move number (face*3+power) solved in the rotated frame back to the original frame.
// Rotated face g corresponds to original face faceMap[g]; power is preserved (det +1).
export function unmapMove(m, rot) {
  const face = (m / 3) | 0;
  return rot.faceMap[face] * 3 + (m % 3);
}
export function unmapMoves(moves, rot) {
  return moves.map((m) => unmapMove(m, rot));
}
