import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync('apps/extension/package.json', 'utf-8'));
const version = pkg.version;

try {
  execSync('cd apps/extension/dist && zip -r ../nightowl-' + version + '.zip .', { stdio: 'inherit' });
  console.log('Built apps/extension/nightowl-' + version + '.zip');
} catch {
  // zip may not be available on Windows; skip silently for now
  console.log('Skipping zip creation (zip not available on this system). Extension built at apps/extension/dist/');
}
