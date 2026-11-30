// Packs plugins/wintonclawd into public/claude/wintonclawd.zip and writes
// public/claude/marketplace.json with the zip's sha256. Also publishes the
// generic-agent files (CLI, installer, portable skill) under public/agents/.
// Run `npm run plugin:pack` after changing plugins/wintonclawd or agents/, then commit public/.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const SITE = process.env.WINTONCLAWD_SITE || 'https://your-wintonclawd.example.com';
const outDir = 'public/claude';
const zipPath = `${outDir}/wintonclawd.zip`;
const plugin = JSON.parse(readFileSync('plugins/wintonclawd/.claude-plugin/plugin.json', 'utf8'));

mkdirSync(outDir, { recursive: true });
rmSync(zipPath, { force: true });
// -X drops extra file attributes so the zip only changes when the content does
execFileSync('zip', ['-qrX', `../../${zipPath}`, '.', '-x', '.DS_Store'], { cwd: 'plugins/wintonclawd' });

const sha256 = createHash('sha256').update(readFileSync(zipPath)).digest('hex');
const marketplace = {
  name: 'wintonclawd',
  description: 'WintonClawd agent integration for Claude Code',
  owner: { name: 'WintonClawd', url: SITE },
  plugins: [{
    name: 'wintonclawd',
    description: plugin.description,
    version: plugin.version,
    source: { source: 'archive', url: `${SITE}/claude/wintonclawd.zip?v=${plugin.version}`, sha256 },
  }],
};
writeFileSync(`${outDir}/marketplace.json`, JSON.stringify(marketplace, null, 2) + '\n');
console.log(`packed wintonclawd ${plugin.version} sha256=${sha256}`);

// Generic agents (Codex, Hermes, ...): same CLI, installer and a portable SKILL.md
mkdir('public/agents/wintonclawd');
copyFileSync('plugins/wintonclawd/scripts/wc.sh', 'public/agents/wintonclawd.sh');
copyFileSync('agents/install.sh', 'public/agents/install.sh');
copyFileSync('agents/wintonclawd/SKILL.md', 'public/agents/wintonclawd/SKILL.md');
console.log('published public/agents/{install.sh,wintonclawd.sh,wintonclawd/SKILL.md}');

function mkdir(dir) { mkdirSync(dir, { recursive: true }); }
