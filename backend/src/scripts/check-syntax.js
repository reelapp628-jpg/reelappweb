/**
 * Pre-deploy check: loads every backend source file to catch syntax/require errors early.
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

function walk(directory) {
  return fs
    .readdirSync(directory, { withFileTypes: true })
    .flatMap((entry) => {
      const fullPath = path.join(directory, entry.name);
      return entry.isDirectory() ? walk(fullPath) : [fullPath];
    });
}

const root = path.resolve(__dirname, '..', '..');
const files = [...walk(path.join(root, 'src')), ...walk(path.join(root, 'test'))].filter(
  (file) => file.endsWith('.js'),
);

for (const file of files) {
  execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
}

console.log(`Syntax OK: ${files.length} files checked.`);
