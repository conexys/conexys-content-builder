import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const packagesRoot = resolve(packageRoot, '..');
const dist = resolve(packageRoot, 'dist');
const internalDir = resolve(dist, 'internal');
mkdirSync(internalDir, { recursive: true });

const internalPackages = {
  '@conexys/content-builder-schema': 'schema',
  '@conexys/content-builder-core': 'core',
  '@conexys/content-builder-dom': 'dom',
};

for (const [, name] of Object.entries(internalPackages)) {
  const source = resolve(packagesRoot, name, 'dist/index.d.ts');
  let text = readFileSync(source, 'utf8');
  for (const [innerSpecifier, innerName] of Object.entries(internalPackages)) {
    text = text.replaceAll(`'${innerSpecifier}'`, `'./${innerName}.js'`);
    text = text.replaceAll(`"${innerSpecifier}"`, `"./${innerName}.js"`);
  }
  writeFileSync(resolve(internalDir, `${name}.d.ts`), text);
}

const indexPath = resolve(dist, 'index.d.ts');
let index = readFileSync(indexPath, 'utf8');
for (const [specifier, name] of Object.entries(internalPackages)) {
  index = index.replaceAll(`'${specifier}'`, `'./internal/${name}.js'`);
  index = index.replaceAll(`"${specifier}"`, `"./internal/${name}.js"`);
}
writeFileSync(indexPath, index);
