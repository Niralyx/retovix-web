// Before a build for the live site: without these addresses the site would look for the API on the visitor's own computer.
import { readFileSync } from 'node:fs';

const names = [...readFileSync('.env.example', 'utf8').matchAll(/^(VITE_\w+_URL)=/gm)].map(([, name]) => name);
const wrong = names.filter((name) => !process.env[name]?.startsWith('https://'));
if (wrong.length) {
  console.error(`Set these to an https address: ${wrong.join(', ')}`);
  process.exit(1);
}
