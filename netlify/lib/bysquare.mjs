// PAY by square (Slovak banking QR standard) encoder, dependency-free.
// Payload: tab-separated fields → CRC32 prefix → raw LZMA1 (lc=3, lp=0, pb=2) → base32hex string.
// The LZMA stream is written with literals only (no matches) plus an end-of-stream marker,
// which every LZMA1 decoder accepts; for ~150-byte payloads the size difference is negligible.

const A = '0123456789ABCDEFGHIJKLMNOPQRSTUV';

function crc32(bytes) {
  let c, crc = 0xFFFFFFFF;
  for (const b of bytes) {
    c = (crc ^ b) & 0xFF;
    for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xEDB88320 : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

function lzmaLiterals(data) {
  const out = [];
  let low = 0, range = 0xFFFFFFFF, cache = 0, cacheSize = 1;
  const shiftLow = () => {
    if (low < 0xFF000000 || low >= 0x100000000) {
      const carry = low >= 0x100000000 ? 1 : 0;
      let temp = cache;
      do { out.push((temp + carry) & 0xFF); temp = 0xFF; } while (--cacheSize !== 0);
      cache = Math.floor(low / 0x1000000) & 0xFF;
    }
    cacheSize++;
    low = (low % 0x1000000) * 256;
  };
  const norm = () => { while (range < 0x1000000) { range = (range * 256) >>> 0; shiftLow(); } };
  const bit = (probs, i, b) => {
    const p = probs[i];
    const bound = (range >>> 11) * p;
    if (!b) { range = bound; probs[i] = p + ((2048 - p) >>> 5); }
    else { low += bound; range = (range - bound) >>> 0; probs[i] = p - (p >>> 5); }
    norm();
  };
  const direct = (v, n) => {
    for (let i = n - 1; i >= 0; i--) {
      range = range >>> 1;
      if ((v >>> i) & 1) low += range;
      norm();
    }
  };
  const P = n => new Uint16Array(n).fill(1024);
  const isMatch = P(12 << 4), isRep = P(12), literal = P(0x300 * 8);
  const lenChoice = P(1), lenLow = P(16 * 8), posSlot = P(4 * 64), align = P(16);
  const tree = (probs, base, bits, v) => { let m = 1; for (let i = bits - 1; i >= 0; i--) { const b = (v >>> i) & 1; bit(probs, base + m, b); m = (m << 1) | b; } };

  let prev = 0;
  data.forEach((byte, pos) => {
    bit(isMatch, (0 << 4) + (pos & 3), 0);            // state stays 0 (only literals)
    const base = 0x300 * (prev >> 5);                  // lc=3, lp=0
    tree(literal, base, 8, byte);
    prev = byte;
  });
  // end marker: a match of length 2 at distance 0xFFFFFFFF
  const pos = data.length;
  bit(isMatch, (0 << 4) + (pos & 3), 1);
  bit(isRep, 0, 0);
  bit(lenChoice, 0, 0);
  tree(lenLow, (pos & 3) * 8, 3, 0);
  tree(posSlot, 0, 6, 63);
  direct(0x3FFFFFFF >>> 4, 26);
  let m = 1, v = 15;
  for (let i = 0; i < 4; i++) { const b = v & 1; bit(align, m, b); m = (m << 1) | b; v >>>= 1; }
  for (let i = 0; i < 5; i++) shiftLow();
  return out;
}

// fields: amount '29.99', vs '2600123', note, iban, bic, name
export function payBySquare({ amount, vs = '', note = '', iban, bic = '', name = '' }) {
  const clean = s => String(s || '').replace(/[\t\r\n]/g, ' ').slice(0, 140);
  const d = ['', '1', '1', amount, 'EUR', '', clean(vs), '', '', '', clean(note), '1', iban, bic, '0', '0', clean(name), '', ''].join('\t');
  const raw = new TextEncoder().encode(d);
  const crc = crc32(raw);
  const tot = new Uint8Array(4 + raw.length);
  tot[0] = crc & 0xFF; tot[1] = (crc >>> 8) & 0xFF; tot[2] = (crc >>> 16) & 0xFF; tot[3] = (crc >>> 24) & 0xFF;
  tot.set(raw, 4);
  const comp = lzmaLiterals(tot);
  const bytes = [0x01, 0x00, tot.length & 0xFF, (tot.length >> 8) & 0xFF, ...comp];
  let bits = '';
  for (const b of bytes) bits += b.toString(2).padStart(8, '0');
  bits += '0'.repeat((5 - bits.length % 5) % 5);
  let s = '';
  for (let i = 0; i < bits.length; i += 5) s += A[parseInt(bits.slice(i, i + 5), 2)];
  return s;
}
