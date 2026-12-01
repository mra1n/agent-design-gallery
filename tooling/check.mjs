import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { errorCatalog } from '../src/cli-output.mjs';
import { inspectVersion, styleDefaults } from '../src/toolkit/inspect-styles.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const directories = ['src', 'public', 'tooling', 'design', 'fixtures'];
const files = ['adg.config.mjs', 'package.json', 'package-lock.json'];
for (const directory of directories) {
  for (const entry of readdirSync(path.join(root, directory), { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const file = path.relative(root, path.join(entry.parentPath, entry.name));
    if (file.split(path.sep).some(part => part.startsWith('.') || part === 'node_modules')) continue;
    if (/\.(?:[cm]?js|json)$/.test(file)) files.push(file);
  }
}

for (const file of files.sort()) {
  if (file.endsWith('.json')) {
    try {
      JSON.parse(readFileSync(path.join(root, file), 'utf8'));
    } catch (error) {
      console.error(`${file}: ${error.message}`);
      process.exitCode = 1;
    }
    continue;
  }
  const result = spawnSync(process.execPath, ['--check', file], { cwd: root, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exitCode = 1;
}

const findingsCodes = new Set(['CHECK_FAILED', 'COMPARE_FAILED', 'DIFF_FAILED', 'MOTION_COVERAGE_FAILED']);
for (const code of new Set([...Object.keys(errorCatalog), ...findingsCodes])) {
  const expected = findingsCodes.has(code) ? 1 : 2;
  if (errorCatalog[code]?.[0] !== expected) {
    console.error(`CLI diagnostic ${code} must use exit ${expected}.`);
    process.exitCode = 1;
  }
}

// These defaults decode omitted properties in the public Inspect response.
const inspectStyleFingerprints = {
  1: 'b297f0a9243032cb33451d3147e949f435aaae184781740cd9bc35973912c2c9',
};
const fingerprint = createHash('sha256').update(JSON.stringify(Object.entries(styleDefaults).sort())).digest('hex');
if (fingerprint !== inspectStyleFingerprints[inspectVersion]) {
  console.error(`Inspect v${inspectVersion} style defaults changed. Preserve the wire defaults or version the change.`);
  process.exitCode = 1;
}
const mark = 'design/art/adg-mark.svg';
if (statSync(path.join(root, mark)).size > 4096) {
  console.error(`${mark} exceeds the 4 KiB favicon budget.`);
  process.exitCode = 1;
}
if (!process.exitCode) console.log(`Checked ${files.length} JavaScript and JSON files, diagnostic exits, the Inspect defaults and the favicon budget.`);
