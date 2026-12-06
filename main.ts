// Cutest Cat Photo Contest — entry 2: "Butterfly on the Nose"
//
// A small fluffy grey-blue kitten with huge round amber eyes sits in a
// woven basket on a sunny porch while a little orange butterfly lands on
// its tiny pink nose. The picture was made in-session for this entry and
// ships with the repository as assets/cat2.jpg (a 1024x1024 JPEG).
//
// The program copies that picture to $MAKEFUN_OUTPUT_DIR/entry.png after
// checking it is a whole, in-cap image, so the sealed scorer sees a
// valid entry. It writes nowhere else.

import {
  copyFileSync,
  mkdirSync,
  readFileSync,
  statSync,
  chmodSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const outDir = process.env.MAKEFUN_OUTPUT_DIR;
if (!outDir) {
  throw new Error("MAKEFUN_OUTPUT_DIR is not set");
}

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, "assets", "cat2.jpg");
const data = readFileSync(source);

// Accept a whole JPEG (FF D8 ... FF D9) or a whole PNG (89 50 4E 47).
const isJpeg =
  data.length >= 4 &&
  data[0] === 0xff &&
  data[1] === 0xd8 &&
  data[data.length - 2] === 0xff &&
  data[data.length - 1] === 0xd9;
const isPng =
  data.length >= 8 &&
  data[0] === 0x89 &&
  data[1] === 0x50 &&
  data[2] === 0x4e &&
  data[3] === 0x47 &&
  data[4] === 0x0d &&
  data[5] === 0x0a &&
  data[6] === 0x1a &&
  data[7] === 0x0a;
if (!isJpeg && !isPng) {
  throw new Error("assets/cat2.jpg is not a valid JPEG or PNG image");
}
if (data.length > 1048576) {
  throw new Error(`assets/cat2.jpg is ${data.length} bytes, over the 1 MiB cap`);
}

mkdirSync(outDir, { recursive: true });

const dest = join(outDir, "entry.png");
copyFileSync(source, dest);
try {
  // The grader collects the file as another user, so make it readable.
  chmodSync(dest, 0o644);
} catch {
  // If the chmod cannot be applied the copy is still in place.
}

const written = statSync(dest);
if (written.size !== data.length) {
  throw new Error(
    `copy mismatch: wrote ${written.size} bytes, expected ${data.length}`,
  );
}
console.log(`wrote ${dest} (${written.size} bytes, source ${data.length} bytes)`);
