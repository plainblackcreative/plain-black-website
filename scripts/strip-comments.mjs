#!/usr/bin/env node
// Removes HTML comments and CSS comments from the published copy of the site.
// The source keeps them. The Pages workflow runs this on the Jekyll output, so the notes
// never reach the public page source (Ian's review, 7 Dec 2026).
//
// HTML: every <!-- --> outside <script>, <style> and <textarea> goes, and CSS
// comments inside <style> go. Script contents are left exactly as written.
// CSS files: every /* */ goes. JS files are not touched.
//
// Usage: node scripts/strip-comments.mjs <dir>
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

// Removes [s, e) from src. When the span is alone on its line(s), the whole
// line goes with it so no blank line is left behind.
function cut(src, s, e) {
  let a = s;
  while (a > 0 && (src[a - 1] === ' ' || src[a - 1] === '\t')) a--;
  let b = e;
  while (b < src.length && (src[b] === ' ' || src[b] === '\t')) b++;
  const ownLine = (a === 0 || src[a - 1] === '\n') && (b === src.length || src[b] === '\n' || src[b] === '\r');
  if (ownLine) {
    if (src[b] === '\r') b++;
    if (src[b] === '\n') b++;
    return [a, b];
  }
  return [s, e];
}

export function stripCss(src) {
  let out = '';
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < src.length && src[j] !== c && src[j] !== '\n') j += src[j] === '\\' ? 2 : 1;
      out += src.slice(i, j + 1);
      i = j + 1;
    } else if (c === '/' && src[i + 1] === '*') {
      const end = src.indexOf('*/', i + 2);
      const e = end === -1 ? src.length : end + 2;
      const [a, b] = cut(src, i, e);
      // Drop the indentation already copied when the whole line goes.
      if (a < i) out = out.slice(0, out.length - (i - a));
      // A comment separates tokens, so keep a space where removing it would join two.
      const before = out[out.length - 1];
      const after = src[b];
      if (a === i && before && after && !/\s/.test(before) && !/\s/.test(after)) out += ' ';
      i = b;
    } else {
      out += c;
      i++;
    }
  }
  return out;
}

const RAW = /<(script|style|textarea)\b/gi;

export function stripHtml(src) {
  let out = '';
  let i = 0;
  while (i < src.length) {
    const com = src.indexOf('<!--', i);
    RAW.lastIndex = i;
    const raw = RAW.exec(src);
    const rawAt = raw ? raw.index : -1;
    if (com === -1 && rawAt === -1) { out += src.slice(i); break; }
    if (com !== -1 && (rawAt === -1 || com < rawAt)) {
      const end = src.indexOf('-->', com + 4);
      const e = end === -1 ? src.length : end + 3;
      const [a0, b] = cut(src, com, e);
      const a = Math.max(a0, i);
      out += src.slice(i, a);
      i = b;
      continue;
    }
    const tag = raw[1].toLowerCase();
    const openEnd = src.indexOf('>', rawAt);
    if (openEnd === -1) { out += src.slice(i); break; }
    const close = src.toLowerCase().indexOf('</' + tag, openEnd + 1);
    const bodyEnd = close === -1 ? src.length : close;
    const body = src.slice(openEnd + 1, bodyEnd);
    out += src.slice(i, openEnd + 1) + (tag === 'style' ? stripCss(body) : body);
    i = bodyEnd;
  }
  return out;
}

export function stripDir(dir) {
  let changed = 0;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) { changed += stripDir(p); continue; }
    const ext = extname(name).toLowerCase();
    if (ext !== '.html' && ext !== '.css') continue;
    const src = readFileSync(p, 'utf8');
    const out = ext === '.html' ? stripHtml(src) : stripCss(src);
    if (out !== src) { writeFileSync(p, out); changed++; }
  }
  return changed;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2];
  if (!dir) { console.error('Usage: node scripts/strip-comments.mjs <dir>'); process.exit(1); }
  console.log(`Comments removed from ${stripDir(dir)} files`);
}
