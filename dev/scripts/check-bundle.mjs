/* global console, process */
import { readFileSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const file = resolve(root, 'packages/react/dist/index.js');
const raw = statSync(file).size;
const gzip = gzipSync(readFileSync(file)).length;
const limits = {
  raw: 360 * 1024,
  gzip: 100 * 1024,
};
console.log(
  `bundle @conexys/content-builder: ${(raw / 1024).toFixed(1)} KB raw / ${(gzip / 1024).toFixed(1)} KB gzip`,
);
if (raw > limits.raw || gzip > limits.gzip) {
  console.error(
    `Bundle fuera de presupuesto (máx. ${(limits.raw / 1024).toFixed(0)} KB raw / ${(limits.gzip / 1024).toFixed(0)} KB gzip)`,
  );
  process.exit(1);
}
