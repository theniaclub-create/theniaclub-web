// Minimal QR code generator (ISO/IEC 18004), dependency-free. Versions 1–15, ECC level M.
// Alphanumeric mode when the text allows it (PAY by square strings do), otherwise byte mode.
// Returns an SVG string. Verified against an independent decoder in tests.

// [ecc codewords per block, g1 blocks, g1 data cw, g2 blocks, g2 data cw] for level M
const M = [null, [10, 1, 16], [16, 1, 28], [26, 1, 44], [18, 2, 32], [24, 2, 43], [16, 4, 27], [18, 4, 31], [22, 2, 38, 2, 39],
  [22, 3, 36, 2, 37], [26, 4, 43, 1, 44], [30, 1, 50, 4, 51], [22, 6, 36, 2, 37], [22, 8, 37, 1, 38], [24, 4, 40, 5, 41], [24, 5, 41, 5, 42]];
const ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50], [6, 30, 54],
  [6, 32, 58], [6, 34, 62], [6, 26, 46, 66], [6, 26, 48, 70]];
const REMAINDER = v => (v >= 2 && v <= 6 ? 7 : v >= 14 ? 3 : 0);
const AN = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';

// GF(256)
const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
(() => { let x = 1; for (let i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11D; } for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255]; })();
const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
function rsEcc(data, n) {
  let g = [1];
  for (let i = 0; i < n; i++) {
    const ng = new Array(g.length + 1).fill(0);
    for (let j = 0; j < g.length; j++) { ng[j] ^= g[j]; ng[j + 1] ^= mul(g[j], EXP[i]); }
    g = ng;
  }
  const res = new Array(n).fill(0);
  for (const d of data) {
    const f = d ^ res[0];
    res.shift(); res.push(0);
    for (let j = 0; j < n; j++) res[j] ^= mul(g[j + 1], f);
  }
  return res;
}

function capacity(v) { const t = M[v]; return t[1] * t[2] + (t[3] || 0) * (t[4] || 0); }

function encodeData(text) {
  const alnum = [...text].every(ch => AN.includes(ch));
  const bytes = alnum ? null : [...new TextEncoder().encode(text)];
  for (let v = 1; v <= 15; v++) {
    const bits = [];
    const put = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    if (alnum) {
      put(0b0010, 4); put(text.length, v <= 9 ? 9 : 11);
      for (let i = 0; i < text.length; i += 2) {
        if (i + 1 < text.length) put(AN.indexOf(text[i]) * 45 + AN.indexOf(text[i + 1]), 11);
        else put(AN.indexOf(text[i]), 6);
      }
    } else {
      put(0b0100, 4); put(bytes.length, v <= 9 ? 8 : 16);
      for (const b of bytes) put(b, 8);
    }
    const cap = capacity(v) * 8;
    if (bits.length > cap) continue;
    for (let i = 0; i < 4 && bits.length < cap; i++) bits.push(0);
    while (bits.length % 8) bits.push(0);
    const cw = [];
    for (let i = 0; i < bits.length; i += 8) cw.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    for (let p = 0; cw.length < capacity(v); p++) cw.push(p % 2 ? 0x11 : 0xEC);
    return { v, cw };
  }
  throw new Error('qr: text too long');
}

function interleave(v, cw) {
  const [ec, b1, d1, b2 = 0, d2 = 0] = M[v];
  const blocks = []; let k = 0;
  for (let i = 0; i < b1; i++) { blocks.push(cw.slice(k, k + d1)); k += d1; }
  for (let i = 0; i < b2; i++) { blocks.push(cw.slice(k, k + d2)); k += d2; }
  const eccs = blocks.map(b => rsEcc(b, ec));
  const out = [];
  for (let i = 0; i < Math.max(d1, d2); i++) for (const b of blocks) if (i < b.length) out.push(b[i]);
  for (let i = 0; i < ec; i++) for (const e of eccs) out.push(e[i]);
  return out;
}

function bch(data, gen, genBits) {
  let d = data << (genBits - 1);
  for (let i = 31; i >= genBits - 1; i--) if ((d >>> i) & 1) d ^= gen << (i - genBits + 1);
  return d;
}

function build(v, codewords, mask) {
  const n = 17 + 4 * v;
  const m = Array.from({ length: n }, () => new Array(n).fill(null));
  const fn = Array.from({ length: n }, () => new Array(n).fill(false));
  const set = (r, c, val) => { m[r][c] = val; fn[r][c] = true; };
  const finder = (r, c) => {
    for (let i = -1; i <= 7; i++) for (let j = -1; j <= 7; j++) {
      const rr = r + i, cc = c + j;
      if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue;
      const on = i >= 0 && i <= 6 && j >= 0 && j <= 6 && (i === 0 || i === 6 || j === 0 || j === 6 || (i >= 2 && i <= 4 && j >= 2 && j <= 4));
      set(rr, cc, on);
    }
  };
  finder(0, 0); finder(0, n - 7); finder(n - 7, 0);
  for (let i = 8; i < n - 8; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  const al = ALIGN[v];
  const last = al.length - 1;
  al.forEach((r, i) => al.forEach((c, j) => {
    if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return;   // finder corners
    for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(r + y, c + x, Math.max(Math.abs(y), Math.abs(x)) !== 1);
  }));
  set(n - 8, 8, true);                                   // dark module
  // reserve format areas
  for (let i = 0; i < 9; i++) { if (!fn[8][i]) set(8, i, false); if (!fn[i][8]) set(i, 8, false); }
  for (let i = 0; i < 8; i++) { set(8, n - 1 - i, false); set(n - 1 - i, 8, false); }
  // version info
  if (v >= 7) {
    const vi = (v << 12) | bch(v, 0x1F25, 13);
    for (let i = 0; i < 18; i++) {
      const b = ((vi >>> i) & 1) === 1, a = Math.floor(i / 3), c = i % 3;
      set(a, n - 11 + c, b); set(n - 11 + c, a, b);
    }
  }
  // data
  const bits = [];
  for (const c of codewords) for (let i = 7; i >= 0; i--) bits.push((c >>> i) & 1);
  for (let i = 0; i < REMAINDER(v); i++) bits.push(0);
  const MASKS = [(r, c) => (r + c) % 2 === 0, r => r % 2 === 0, (r, c) => c % 3 === 0, (r, c) => (r + c) % 3 === 0,
    (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0, (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
    (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0];
  let k = 0, up = true;
  for (let c = n - 1; c > 0; c -= 2) {
    if (c === 6) c--;
    for (let i = 0; i < n; i++) {
      const r = up ? n - 1 - i : i;
      for (let j = 0; j < 2; j++) {
        const cc = c - j;
        if (fn[r][cc]) continue;
        let b = k < bits.length ? bits[k] === 1 : false; k++;
        if (MASKS[mask](r, cc)) b = !b;
        m[r][cc] = b;
      }
    }
    up = !up;
  }
  // format info (level M = 00)
  const fi = (((0b00 << 3) | mask) << 10 | bch((0b00 << 3) | mask, 0x537, 11)) ^ 0x5412;
  for (let i = 0; i < 15; i++) {
    const b = ((fi >>> i) & 1) === 1;
    // copy around the top-left finder
    if (i < 6) m[i][8] = b; else if (i === 6) m[7][8] = b; else if (i === 7) m[8][8] = b; else if (i === 8) m[8][7] = b; else m[8][14 - i] = b;
    // copy split between the top-right and bottom-left finders
    if (i < 8) m[8][n - 1 - i] = b; else m[n - 15 + i][8] = b;
  }
  m[n - 8][8] = true;
  return m;
}

function penalty(m) {
  const n = m.length; let p = 0;
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) {
    let run = 1;
    for (let j = 1; j < n; j++) {
      const a = pass ? m[j][i] : m[i][j], b = pass ? m[j - 1][i] : m[i][j - 1];
      if (a === b) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1;
    }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < n - 1; j++) { const c = m[i][j]; if (c === m[i + 1][j] && c === m[i][j + 1] && c === m[i + 1][j + 1]) p += 3; }
  const pat = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0], pat2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
  for (let i = 0; i < n; i++) for (let j = 0; j <= n - 11; j++) {
    let h1 = true, h2 = true, v1 = true, v2 = true;
    for (let k = 0; k < 11; k++) {
      if (+m[i][j + k] !== pat[k]) h1 = false; if (+m[i][j + k] !== pat2[k]) h2 = false;
      if (+m[j + k][i] !== pat[k]) v1 = false; if (+m[j + k][i] !== pat2[k]) v2 = false;
    }
    p += 40 * (h1 + h2 + v1 + v2);
  }
  let dark = 0; for (const row of m) for (const c of row) if (c) dark++;
  p += Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
  return p;
}

export function qrMatrix(text) {
  const { v, cw } = encodeData(text);
  const all = interleave(v, cw);
  let best = null, bp = Infinity;
  for (let mask = 0; mask < 8; mask++) { const m = build(v, all, mask); const p = penalty(m); if (p < bp) { bp = p; best = m; } }
  return best;
}

export function qrSvg(text, { quiet = 4 } = {}) {
  const m = qrMatrix(text), n = m.length;
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (m[r][c]) d += `M${c + quiet} ${r + quiet}h1v1h-1z`;
  const s = n + 2 * quiet;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
