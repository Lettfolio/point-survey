// Copy the web app (repo root) into www/ so the iPhone app carries its own copy and works offline.
import { cpSync, mkdirSync, rmSync, readdirSync } from 'node:fs';
const root = new URL('../', import.meta.url), out = new URL('./www/', import.meta.url);
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const skip = new Set(['native', 'supabase', 'test', '.git', '.github', 'README.md']);
for (const f of readdirSync(root)) if (!skip.has(f) && !f.startsWith('.')) cpSync(new URL(f, root), new URL(f, out), { recursive: true });
console.log('Copied web app into native/www');
