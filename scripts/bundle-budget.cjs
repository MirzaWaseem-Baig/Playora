const fs = require('node:fs');
const path = require('node:path');
const { gzipSync } = require('node:zlib');

const assetsDir = path.join(process.cwd(), 'dist', 'assets');
if (!fs.existsSync(assetsDir)) throw new Error('dist/assets is missing; run the production build first.');

const files = fs.readdirSync(assetsDir).map(name => path.join(assetsDir, name));
const groups = [
  { label: 'JavaScript', files: files.filter(file => file.endsWith('.js')), rawLimit: 300 * 1024, gzipLimit: 100 * 1024 },
  { label: 'CSS', files: files.filter(file => file.endsWith('.css')), rawLimit: 75 * 1024, gzipLimit: 20 * 1024 }
];

let failed = false;
for (const group of groups) {
  const raw = group.files.reduce((sum, file) => sum + fs.statSync(file).size, 0);
  const compressed = group.files.reduce((sum, file) => sum + gzipSync(fs.readFileSync(file)).length, 0);
  console.log(group.label + ': ' + (raw / 1024).toFixed(1) + ' KiB raw / ' + (compressed / 1024).toFixed(1) + ' KiB gzip');
  if (raw > group.rawLimit || compressed > group.gzipLimit) {
    console.error(group.label + ' bundle budget exceeded. Limits: ' + (group.rawLimit / 1024) + ' KiB raw, ' + (group.gzipLimit / 1024) + ' KiB gzip.');
    failed = true;
  }
}
if (failed) process.exit(1);
console.log('Bundle budgets passed.');
