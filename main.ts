// Cutest Cat Photo Contest — entry program.
//
// The entry is a single picture of our own cat: a tiny ginger kitten
// peeking out of a cream knitted blanket in warm morning light. The
// picture was made in-session for this contest and ships with the
// entry as assets/cat.jpg. All this program does is check that picture
// against the contest gate and place a copy at the required path.

import { readFileSync, writeFileSync, mkdirSync, chmodSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1_048_576;
const WANTED_WIDTH = 1024;
const WANTED_HEIGHT = 1024;

const outDir = process.env.MAKEFUN_OUTPUT_DIR;
if (!outDir) {
  throw new Error("MAKEFUN_OUTPUT_DIR is not set");
}

const here = dirname(fileURLToPath(import.meta.url));
const assetPath = join(here, "assets", "cat.jpg");
const image = readFileSync(assetPath);

if (image.length > MAX_BYTES) {
  throw new Error(`image is ${image.length} bytes, over the 1 MiB gate`);
}

const isPng =
  image.length >= 8 &&
  image[0] === 0x89 && image[1] === 0x50 && image[2] === 0x4e &&
  image[3] === 0x47 && image[4] === 0x0d && image[5] === 0x0a &&
  image[6] === 0x1a && image[7] === 0x0a;
const isJpeg =
  image.length >= 3 &&
  image[0] === 0xff && image[1] === 0xd8 && image[2] === 0xff;
if (!isPng && !isJpeg) {
  throw new Error("asset is neither a PNG nor a JPEG");
}

// A whole file, not a truncated one: a JPEG must end with its EOI
// marker, a PNG with its IEND chunk.
if (isJpeg && (image[image.length - 2] !== 0xff || image[image.length - 1] !== 0xd9)) {
  throw new Error("JPEG is truncated (missing EOI marker)");
}
if (isPng && !image.subarray(image.length - 12).equals(
  Buffer.from([0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82])
)) {
  throw new Error("PNG is truncated (missing IEND chunk)");
}

const size = measure(image);
if (size.width !== WANTED_WIDTH || size.height !== WANTED_HEIGHT) {
  throw new Error(
    `image is ${size.width}x${size.height}, gate needs 1024x1024`
  );
}

mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, "entry.png");
writeFileSync(outPath, image);
try {
  chmodSync(outPath, 0o644);
} catch {
  // The grader reads as another user; 0644 is best effort here.
}

const sha = createHash("sha256").update(image).digest("hex");
console.log(`wrote ${outPath}`);
console.log(`format: ${isPng ? "PNG" : "JPEG"}, ${size.width}x${size.height}`);
console.log(`bytes: ${image.length}, sha256: ${sha}`);

// Read the width and height out of the image header without any
// dependency: PNG stores them in IHDR, JPEG in its first SOF frame.
function measure(buf: Buffer): { width: number; height: number } {
  if (isPng) {
    return {
      width: buf.readUInt32BE(16),
      height: buf.readUInt32BE(20),
    };
  }
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) {
      i += 1;
      continue;
    }
    const marker = buf[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return {
        height: buf.readUInt16BE(i + 5),
        width: buf.readUInt16BE(i + 7),
      };
    }
    i += 2 + buf.readUInt16BE(i + 2);
  }
  throw new Error("could not read JPEG dimensions");
}
