import { readdirSync } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

function collectTestFiles(dir) {
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectTestFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.test.ts')) {
      results.push(fullPath);
    }
  }
  return results.sort();
}

const testFiles = collectTestFiles(path.resolve('src'));
if (testFiles.length === 0) {
  console.error('No test files found under src/.');
  process.exit(1);
}

const tsxCli = path.resolve('node_modules', 'tsx', 'dist', 'cli.mjs');

const res = spawnSync(process.execPath, [tsxCli, '--test', ...testFiles], {
  stdio: 'inherit',
  shell: false,
});

process.exit(res.status ?? 1);
