import fs from 'node:fs';
import path from 'node:path';

const srcDir = path.resolve('extension');
const outDir = path.resolve('extension', 'dist');

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    if (entry.name === 'dist' || entry.name === 'build-extension.mjs' || entry.name.endsWith('.test.mjs')) {
      continue;
    }
    const srcPath = path.join(from, entry.name);
    const destPath = path.join(to, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

if (fs.existsSync(outDir)) {
  fs.rmSync(outDir, { recursive: true, force: true });
}
copyDir(srcDir, outDir);
console.log(`Built AEGISLIGHT Chrome Manifest V3 extension bundle at ${outDir}`);
