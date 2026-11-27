import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];

function exists(relativePath) {
  return fs.existsSync(path.join(root, relativePath));
}

if (!exists('index.html')) errors.push('missing index.html');
if (!exists('styles/site.css')) errors.push('missing styles/site.css');
if (!exists('scripts/app.mjs')) errors.push('missing scripts/app.mjs');
if (!exists('data')) errors.push('missing data directory');

function walk(directory) {
  if (!fs.existsSync(directory)) return [];
  const entries = fs.readdirSync(directory, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(entryPath) : [entryPath];
  });
}

for (const filePath of walk(path.join(root, 'data')).filter((value) => value.endsWith('.json'))) {
  try {
    JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    errors.push('invalid JSON ' + path.relative(root, filePath) + ': ' + error.message);
  }
}

const sensitivePatterns = [
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/i,
  /(?:ghp|github_pat|xox[baprs])[-_a-z0-9]{12,}/i,
  /(?:sk|pk)_(?:live|test)_[a-z0-9]{12,}/i,
  /AKIA[0-9A-Z]{16}/
];
const ignoredDirectories = new Set(['.git', 'node_modules', 'dist', 'output', 'deliverables']);
for (const filePath of walk(root)) {
  const relativePath = path.relative(root, filePath);
  if (relativePath.split(path.sep).some((part) => ignoredDirectories.has(part))) continue;
  if (!/\.(?:html|css|js|mjs|json|md|txt|yml|yaml)$/i.test(filePath)) continue;
  const source = fs.readFileSync(filePath, 'utf8');
  if (sensitivePatterns.some((pattern) => pattern.test(source))) {
    errors.push('possible secret pattern in ' + relativePath);
  }
}

if (errors.length) {
  console.error(errors.map((error) => 'ERROR ' + error).join('\n'));
  process.exit(1);
}
console.log('validate: OK');
