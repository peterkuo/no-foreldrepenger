// Nordic Fjord shield & dual-bar emblem for no-foreldrepenger
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}
function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([u32(data.length), input, u32(crc32(input))]);
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const nx = x / n, ny = y / n;
      // Nordic fjord navy background with crisp ivory dual comparison bars (100% vs 80%) + top dot
      const bar1 = nx >= 0.24 && nx <= 0.44 && ny >= 0.28 && ny <= 0.76;
      const bar2 = nx >= 0.56 && nx <= 0.76 && ny >= 0.36 && ny <= 0.76;
      const dot = Math.hypot(nx - 0.5, ny - 0.20) <= 0.055;
      const color = dot ? 0xd98a2b : ((bar1 || bar2) ? 0xf6f4ef : 0x1a4b6e);
      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(n), u32(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync(`icons/app-${n}.png`, png);
}
