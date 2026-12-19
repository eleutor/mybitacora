#!/usr/bin/env node
// Apunta el actualizador de Tauri al canal de releases de GitHub de un repositorio.
// Uso: npm run desktop:set-updater -- propietario/repositorio
// En GitHub Actions se usa GITHUB_REPOSITORY automáticamente.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const configPath = path.join(root, 'src-tauri', 'tauri.conf.json');

const repo = (process.argv[2] || process.env.GITHUB_REPOSITORY || '').trim();
if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) {
  console.error('Uso: node scripts/set-updater-endpoint.mjs <propietario/repositorio>');
  console.error('  (o define la variable de entorno GITHUB_REPOSITORY)');
  process.exit(1);
}

const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const endpoint = `https://github.com/${repo}/releases/latest/download/latest.json`;

config.plugins ??= {};
config.plugins.updater ??= {};
config.plugins.updater.endpoints = [endpoint];

fs.writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`, 'utf8');
console.log(`Endpoint de actualizaciones: ${endpoint}`);
