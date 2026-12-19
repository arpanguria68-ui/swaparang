// SPDX-License-Identifier: AGPL-3.0-only
/**
 * A picture without what its file says about it: where and when a photo was taken, with which phone, by
 * whom, the small preview (which can show what was cropped away), and anything behind its end, like the
 * video of a "motion photo". The pixels are not touched, so nothing is lost and the size doesn't grow.
 *
 * Only the parts a picture is drawn from are copied, so a kind of detail nobody knows yet goes too.
 * A photo's turn is kept: without it, it would lie on its side.
 */
export interface BareImage {
  data: Buffer;
  mime: string;
}

/** null: not a PNG, JPEG, WebP or GIF that can be read, so nobody knows what else it holds */
export function withoutDetails(b: Buffer): BareImage | null {
  try {
    const mime = imageMime(b);
    const data = mime === "image/jpeg" ? jpeg(b) : mime === "image/png" ? png(b) : mime === "image/webp" ? webp(b) : mime === "image/gif" ? gif(b) : null;
    return data && { data, mime: mime! };
  } catch {
    return null; // cut off in the middle of a length
  }
}

export function imageMime(b: Buffer): string | undefined {
  if (b.length > 3 && b.readUIntBE(0, 3) === 0xffd8ff) return "image/jpeg";
  if (b.subarray(0, 8).equals(PNG)) return "image/png";
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return "image/webp";
  if (/^GIF8[79]a$/.test(b.toString("latin1", 0, 6))) return "image/gif";
}

const PNG = Buffer.from("89504e470d0a1a0a", "hex");
const PNG_KEEP = new Set(["IHDR", "PLTE", "IDAT", "IEND", "tRNS", "gAMA", "cHRM", "sRGB", "iCCP", "cICP", "sBIT", "bKGD", "pHYs", "acTL", "fcTL", "fdAT"]);
const WEBP_KEEP = new Set(["VP8 ", "VP8L", "VP8X", "ALPH", "ANIM", "ANMF", "ICCP"]);

function jpeg(b: Buffer): Buffer | null {
  const out = [b.subarray(0, 2)];
  let turn = 1;
  let scanned = false;
  for (let i = 2; i < b.length; ) {
    if (b[i] !== 0xff) return null;
    const marker = b[i + 1];
    if (marker === 0xff) { i++; continue; } // padding
    if (marker === 0xd9) { out.push(b.subarray(i, i + 2)); break; }
    const size = b.readUInt16BE(i + 2);
    let end = i + 2 + size;
    if (size < 2 || end > b.length) return null;
    const body = b.subarray(i + 4, end);
    const is = (name: string) => body.toString("latin1", 0, name.length) === name;
    if (marker === 0xda) {
      // the picture itself runs to the next marker that is neither a stuffed byte nor a restart
      while (end < b.length && !(b[end] === 0xff && b[end + 1] !== 0 && b[end + 1] !== 0xff && !(b[end + 1] >= 0xd0 && b[end + 1] <= 0xd7))) end++;
      scanned = true;
      out.push(b.subarray(i, end));
    } else if (marker === 0xe0 && is("JFIF\0") && body.length >= 14) {
      out.push(Buffer.from([0xff, 0xe0, 0, 16]), body.subarray(0, 12), Buffer.from([0, 0])); // no preview
    } else if (marker === 0xe1 && is("Exif\0\0")) {
      turn = exifTurn(body.subarray(6)) ?? turn;
    } else if ((marker === 0xe2 && is("ICC_PROFILE\0")) || (marker === 0xee && is("Adobe")) || (marker < 0xe0 && marker >= 0xc0)) {
      out.push(b.subarray(i, end)); // colours, tables, sizes
    }
    i = end;
  }
  if (!scanned) return null;
  // Exif with one entry, the turn
  if (turn > 1) out.splice(1, 0, Buffer.from(`ffe10022${Buffer.from("Exif\0\0").toString("hex")}4d4d002a000000080001011200030000000100${"0" + turn}000000000000`, "hex"));
  return Buffer.concat(out);
}

function exifTurn(t: Buffer): number | undefined {
  try {
    const little = t.toString("latin1", 0, 2) === "II";
    const u16 = (at: number) => (little ? t.readUInt16LE(at) : t.readUInt16BE(at));
    const at = little ? t.readUInt32LE(4) : t.readUInt32BE(4);
    for (let n = u16(at), e = at + 2; n > 0; n--, e += 12) {
      if (u16(e) === 0x0112) return u16(e + 8) >= 1 && u16(e + 8) <= 8 ? u16(e + 8) : undefined;
    }
  } catch {
    // damaged: shown as it lies
  }
}

function png(b: Buffer): Buffer | null {
  const out: Buffer[] = [PNG];
  for (let i = 8; i < b.length; ) {
    const end = i + 12 + b.readUInt32BE(i);
    const type = b.toString("latin1", i + 4, i + 8);
    if (end > b.length) return null;
    if (PNG_KEEP.has(type)) out.push(b.subarray(i, end));
    if (type === "IEND") return Buffer.concat(out);
    i = end;
  }
  return null;
}

function webp(b: Buffer): Buffer | null {
  const out: Buffer[] = [];
  const stop = Math.min(b.length, 8 + b.readUInt32LE(4));
  for (let i = 12; i + 8 <= stop; ) {
    const size = b.readUInt32LE(i + 4);
    const end = i + 8 + size + (size & 1);
    const type = b.toString("latin1", i, i + 4);
    if (i + 8 + size > b.length) return null;
    if (WEBP_KEEP.has(type)) {
      const chunk = Buffer.from(b.subarray(i, end));
      if (type === "VP8X") chunk[8] &= ~0x0c; // "has Exif", "has XMP"
      out.push(chunk);
    }
    i = end;
  }
  if (!out.length) return null;
  const head = Buffer.from("RIFF\0\0\0\0WEBP", "latin1");
  head.writeUInt32LE(4 + out.reduce((n, c) => n + c.length, 0), 4);
  return Buffer.concat([head, ...out]);
}

function gif(b: Buffer): Buffer | null {
  const colours = (flags: number) => (flags & 0x80 ? 3 * 2 ** ((flags & 7) + 1) : 0);
  const blocks = (at: number) => {
    while (b.readUInt8(at)) at += b[at] + 1;
    return at + 1;
  };
  let i = 13 + colours(b.readUInt8(10));
  const out = [b.subarray(0, i)];
  while (i < b.length) {
    const start = i;
    if (b[i] === 0x3b) return Buffer.concat([...out, b.subarray(i, i + 1)]);
    if (b[i] === 0x2c) {
      i = blocks(i + 11 + colours(b.readUInt8(i + 9)));
      out.push(b.subarray(start, i));
    } else if (b[i] === 0x21) {
      i = blocks(i + 2);
      // how a frame is shown, and how often the film repeats; comments and other programs' notes go
      if (b[start + 1] === 0xf9 || (b[start + 1] === 0xff && /^(?:NETSCAPE2\.0|ANIMEXTS1\.0)$/.test(b.toString("latin1", start + 3, start + 14)))) out.push(b.subarray(start, i));
    } else return null;
  }
  return null;
}
