#!/usr/bin/env node
/**
 * Project static analysis, domain-isolation & architectural boundary linter for Padel: Road to Glory.
 * Checks:
 *  1. TypeScript strict unused locals & unused parameters check
 *  2. Pure core isolation (src/core/** must never import React, Phaser, UI, Game, or Adapters)
 *  3. Forbidden browser APIs (window.alert, window.confirm, window.open, eval, dangerouslySetInnerHTML)
 *  4. No console.log statements left in src/
 *  5. No runtime imports/references to assets/aistudio
 *  6. No external http(s) URLs inside src/
 *  7. No explicit `: any` or `as any` inside src/core/
 *  8. Zero poker-domain leakage in src/ (Checkpoint A isolation guard)
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const errors = [];

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist') continue;
      walk(full, out);
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

function rel(filePath) {
  return path.relative(ROOT, filePath).replaceAll('\\', '/');
}

// 1. Strict unused locals & parameters via TypeScript
try {
  execSync('npx tsc --noEmit --noUnusedLocals --noUnusedParameters', {
    stdio: 'pipe',
    cwd: ROOT,
  });
} catch (err) {
  const out = String(err.stdout || '') + String(err.stderr || '');
  for (const line of out.split('\n').filter(Boolean)) {
    errors.push(`[tsc-strict] ${line}`);
  }
}

// 2. Source & test static rule scan
const srcFiles = walk(path.join(ROOT, 'src'));
const testFiles = walk(path.join(ROOT, 'tests'));
const POKER_LEAK_RE =
  /\b(poker_life|nlhe|handEvaluator|bluff|pot_odds|rakeTotal|Smalltown|Sal Vance|vignette_live_club|decor_t3|TableScene)\b/i;

for (const file of srcFiles) {
  const r = rel(file);
  const content = fs.readFileSync(file, 'utf8');
  const lines = content.split('\n');

  lines.forEach((line, idx) => {
    const ln = idx + 1;
    const trimmed = line.trim();
    if (trimmed.startsWith('//') || trimmed.startsWith('*')) return;

    if (/\bwindow\.(alert|confirm|open)\s*\(/.test(line)) {
      errors.push(`[forbidden-api] ${r}:${ln} disallows window.alert/confirm/open`);
    }
    if (/\beval\s*\(|dangerouslySetInnerHTML/.test(line)) {
      errors.push(`[security] ${r}:${ln} disallows eval/dangerouslySetInnerHTML`);
    }
    if (/\bconsole\.log\s*\(/.test(line)) {
      errors.push(`[no-console-log] ${r}:${ln} remove console.log from production src`);
    }
    if (/assets\/aistudio/i.test(line)) {
      errors.push(`[ref-leak] ${r}:${ln} must not reference assets/aistudio in runtime code`);
    }
    if (/https?:\/\//i.test(line) && !trimmed.startsWith('import ')) {
      errors.push(`[no-external-url] ${r}:${ln} unexpected external URL in runtime src`);
    }
    if (POKER_LEAK_RE.test(line)) {
      errors.push(`[domain-isolation] ${r}:${ln} leftover poker-domain symbol/reference detected`);
    }

    if (r.startsWith('src/core/')) {
      if (/\b(as\s+any|:\s*any\b)/.test(line)) {
        errors.push(`[core-no-any] ${r}:${ln} avoid explicit any in src/core`);
      }
      if (
        /from\s+['"](react|phaser|(?:\.\.\/)+(?:ui|game|application|adapters\/(?:storage|audio|clock))(?:\/|['"]))/.test(
          line,
        )
      ) {
        errors.push(`[core-isolation] ${r}:${ln} src/core must remain framework & UI independent`);
      }
    }
  });
}

for (const file of testFiles) {
  const r = rel(file);
  const content = fs.readFileSync(file, 'utf8');
  if (/assets\/aistudio/i.test(content)) {
    errors.push(`[ref-leak] ${r} must not reference assets/aistudio in unit tests`);
  }
}

const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
if (/assets\/aistudio/i.test(indexHtml)) {
  errors.push('[ref-leak] index.html must not reference assets/aistudio');
}
if (POKER_LEAK_RE.test(indexHtml)) {
  errors.push('[domain-isolation] index.html must not contain poker-domain references');
}

if (errors.length > 0) {
  console.error(`Static lint found ${errors.length} issue(s):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(
  `Static lint passed: ${srcFiles.length} src files + ${testFiles.length} test files checked (0 issues).`,
);
