import { deflateSync } from "node:zlib";
import { writeFileSync } from "node:fs";

function crc32(buffer) {
  let crc = ~0;
  for (let index = 0; index < buffer.length; index += 1) {
    crc ^= buffer[index];
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return ~crc >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const name = Buffer.from(type);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([name, data])));
  return Buffer.concat([length, name, data, crc]);
}

function png(size, pixel) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y += 1) {
    const row = y * (size * 4 + 1);
    raw[row] = 0;
    for (let x = 0; x < size; x += 1) {
      const [r, g, b, a] = pixel(x, y, size);
      const index = row + 1 + x * 4;
      raw[index] = r;
      raw[index + 1] = g;
      raw[index + 2] = b;
      raw[index + 3] = a;
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  header[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function coverage(distance) {
  return Math.max(0, Math.min(1, 0.5 - distance));
}

function pixel(x, y, size) {
  const nx = (x + 0.5) / size;
  const ny = (y + 0.5) / size;
  let r = 20;
  let g = 92;
  let b = 138;
  let a = 255;
  const margin = 0.08;
  if (nx < margin || ny < margin || nx > 1 - margin || ny > 1 - margin) {
    const dx = nx < margin ? margin - nx : nx > 1 - margin ? nx - (1 - margin) : 0;
    const dy = ny < margin ? margin - ny : ny > 1 - margin ? ny - (1 - margin) : 0;
    if (dx * dx + dy * dy > margin * margin) a = 0;
  }
  const bubbleX = (nx - 0.5) / 0.3;
  const bubbleY = (ny - 0.44) / 0.24;
  const bubble = Math.sqrt(bubbleX * bubbleX + bubbleY * bubbleY);
  const bubbleCover = coverage((bubble - 1) * size * 0.24);
  if (bubbleCover > 0 && a > 0) {
    r = Math.round(r * (1 - bubbleCover) + 255 * bubbleCover);
    g = Math.round(g * (1 - bubbleCover) + 255 * bubbleCover);
    b = Math.round(b * (1 - bubbleCover) + 255 * bubbleCover);
  }
  const tail = Math.hypot(nx - 0.34, ny - 0.66) * size;
  if (tail < size * 0.07) {
    r = 255;
    g = 255;
    b = 255;
  }
  const tile = nx > 0.36 && nx < 0.68 && ny > 0.28 && ny < 0.58;
  if (tile && bubble < 0.92) {
    r = 31;
    g = 138;
    b = 76;
  }
  const starX = (nx - 0.52) * size;
  const starY = (ny - 0.43) * size;
  if (tile && Math.abs(starX) + Math.abs(starY) < size * 0.08) {
    r = 255;
    g = 224;
    b = 130;
  }
  return [r, g, b, a];
}

writeFileSync("public/icon-192.png", png(192, pixel));
writeFileSync("public/icon-512.png", png(512, pixel));
writeFileSync("app/icon.png", png(512, pixel));
writeFileSync("app/apple-icon.png", png(180, pixel));
