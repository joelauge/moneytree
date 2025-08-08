import { execSync } from 'child_process';
import { existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Kill any processes running on port 3000
try {
  console.log('Checking for processes on port 3000...');
  const processInfo = execSync('lsof -i :3000 -t').toString();
  if (processInfo) {
    console.log('Killing existing processes on port 3000...');
    execSync('kill -9 $(lsof -i :3000 -t)');
  }
} catch (error) {
  // No processes found on port 3000
  console.log('No processes found on port 3000');
}

// Clear build directories
const buildDirs = [
  join(dirname(dirname(__filename)), 'build'),
  join(dirname(dirname(__filename)), 'node_modules/.cache')
];

buildDirs.forEach(dir => {
  if (existsSync(dir)) {
    console.log(`Clearing ${dir}...`);
    execSync(`rm -rf ${dir}`);
  }
});

// Start development server with CRACO
console.log('Starting development server...');
execSync('npx craco start', { stdio: 'inherit' }); 