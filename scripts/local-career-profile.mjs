import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const prerequisites = [
  'finish', 'beta', 'living', 'integrity', 'legacies', 'convergence',
  'closure', 'experience', 'quickwins', 'premium2', 'complete', 'grand',
  'floors', 'wave1', 'continuous', 'next', 'follow', 'journeys', 'outcomes', 'inc2', 'ux6',
];
const features = ['world7', 'talent3', 'lifeB', 'gearFitting', 'sessionPace1'];

export function localCareerUrl({ port = 5197, lang = 'en', disable = [] } = {}) {
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Invalid local port');
  if (lang !== 'en' && lang !== 'ru') throw new Error('Language must be en or ru');
  if (disable.some(flag => !features.includes(flag))) throw new Error('Unknown optional feature');
  const url = new URL('/playtest', `http://127.0.0.1:${port}`);
  for (const flag of prerequisites) url.searchParams.set(flag, '1');
  url.searchParams.set('inc2eco', 'v2');
  url.searchParams.set('lang', lang);
  for (const flag of features) if (!disable.includes(flag)) url.searchParams.set(flag, '1');
  return url;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const options = { disable: [] };
  for (const arg of process.argv.slice(2)) {
    if (arg.startsWith('--disable=')) options.disable.push(arg.slice(10));
    else if (arg.startsWith('--port=')) options.port = Number(arg.slice(7));
    else if (arg.startsWith('--lang=')) options.lang = arg.slice(7);
    else throw new Error(`Unknown input: ${arg}`);
  }
  const url = localCareerUrl(options);
  console.log(`Local career: ${url.href}\nUses the existing local incremental playtest save for this browser and port. Use a separate profile for a fresh career.`);
  const vite = fileURLToPath(new URL('../node_modules/vite/bin/vite.js', import.meta.url));
  const server = spawn(process.execPath, [vite, '--host', '127.0.0.1', '--port', url.port, '--strictPort'], { stdio: 'inherit' });
  server.on('exit', code => { process.exitCode = code ?? 1; });
}
