#!/usr/bin/env node
// Removes comments from what a website serves: HTML comments, comments in inline <script> and <style>,
// and comments in .js and .css files. The source keeps them: they are internal notes (Ian's review,
// 7 Dec 2026). One comment is added to each page's <head>: the PlainBlack welcome line.
// Kept: licence comments (/*! ... */, @license, @preserve), IE conditional comments, and the welcome line.
// No dependencies, so the same file runs in a Cloudflare Pages function and in Node.

const WELCOME_MARK = 'enjoy the work created by PlainBlack';
export const welcomeLine = (name) =>
  `<!-- Welcome to the ${name} website. Have a look around the code and ${WELCOME_MARK}. plainblackcreative.com -->`;
const keepBlock = (text) => /^\/\*!|@license|@preserve/i.test(text);

// Applies edits [{ s, e, r }] (replace src[s..e) with r), given in order and not overlapping.
function apply(src, edits) {
  if (!edits.length) return src;
  let out = '';
  let at = 0;
  for (const { s, e, r } of edits) { out += src.slice(at, s) + r; at = e; }
  return out + src.slice(at);
}

const isSpace = (c) => c === ' ' || c === '\t';
const isNl = (c) => c === '\n' || c === '\r' || c === '\u2028' || c === '\u2029';

// The edit that removes comment [s, e). A comment alone on its line(s) takes the line with it.
// A comment at the end of a line takes the spaces before it. Code on both sides keeps a separator:
// a newline if the comment held one (JS semicolon insertion depends on it), else a space if the
// two sides would otherwise join.
function removal(src, s, e, sep) {
  let a = s;
  while (a > 0 && isSpace(src[a - 1])) a--;
  let b = e;
  while (b < src.length && isSpace(src[b])) b++;
  const lineStart = a === 0 || isNl(src[a - 1]);
  const lineEnd = b === src.length || isNl(src[b]);
  if (lineStart && lineEnd) {
    if (src[b] === '\r' && src[b + 1] === '\n') b += 2;
    else if (b < src.length) b++;
    return { s: a, e: b, r: '' };
  }
  if (lineEnd) return { s: a, e, r: '' };
  if (lineStart) return { s, e: b, r: '' };
  if (!sep) return { s, e, r: '' };
  const text = src.slice(s, e);
  if (/[\n\r\u2028\u2029]/.test(text)) return { s, e, r: '\n' };
  if (a < s || b > e) return { s, e, r: '' };
  return { s, e, r: ' ' };
}

// ---- CSS ----
export function stripCss(src) {
  const edits = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < src.length && src[j] !== c && !isNl(src[j])) j += src[j] === '\\' ? 2 : 1;
      i = j + 1;
    } else if (c === '/' && src[i + 1] === '*') {
      const end = src.indexOf('*/', i + 2);
      const e = end === -1 ? src.length : end + 2;
      if (!keepBlock(src.slice(i, e))) edits.push(removal(src, i, e, true));
      i = e;
    } else i++;
  }
  return apply(src, edits);
}

// ---- JS ----
// A tokenizer that knows strings, template literals, regular expressions and comments. Whether a "/"
// starts a regular expression is read from the token before it, the usual rule.
const REGEX_AFTER_WORD = new Set(['return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw',
  'case', 'do', 'else', 'yield', 'await', 'extends']);
const isWordChar = (c) => /[A-Za-z0-9_$\u0080-￿\\]/.test(c);

export function stripJs(src) {
  const edits = [];
  const braces = []; // open "{" count inside each ${ } of a template literal
  let i = 0;
  let regexOk = true;
  if (src.startsWith('#!')) { i = src.indexOf('\n'); if (i === -1) return src; }

  // Reads a template literal's text from i (just after ` or a closing }) to its end or the next ${.
  const template = () => {
    while (i < src.length) {
      const c = src[i];
      if (c === '\\') { i += 2; continue; }
      if (c === '`') { i++; regexOk = false; return; }
      if (c === '$' && src[i + 1] === '{') { i += 2; braces.push(0); regexOk = true; return; }
      i++;
    }
  };

  while (i < src.length) {
    const c = src[i];
    const n = src[i + 1];
    if (c === '/' && n === '/') {
      let e = i + 2;
      while (e < src.length && !isNl(src[e])) e++;
      edits.push(removal(src, i, e, true));
      i = e;
    } else if (c === '/' && n === '*') {
      const end = src.indexOf('*/', i + 2);
      const e = end === -1 ? src.length : end + 2;
      if (!keepBlock(src.slice(i, e))) edits.push(removal(src, i, e, true));
      i = e;
    } else if (c === '/') {
      if (regexOk) {
        let j = i + 1;
        let cls = false;
        let ok = false;
        while (j < src.length && !isNl(src[j])) {
          const d = src[j];
          if (d === '\\') { j += 2; continue; }
          if (d === '[') cls = true;
          else if (d === ']') cls = false;
          else if (d === '/' && !cls) { ok = true; break; }
          j++;
        }
        if (ok) {
          j++;
          while (j < src.length && /[a-z]/i.test(src[j])) j++;
          i = j;
          regexOk = false;
          continue;
        }
      }
      i++;
      if (src[i] === '=') i++;
      regexOk = true;
    } else if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < src.length && src[j] !== c) {
        if (src[j] === '\\') j += 2;
        else if (src[j] === '\n') break;
        else j++;
      }
      i = j + 1;
      regexOk = false;
    } else if (c === '`') {
      i++;
      template();
    } else if (c === '{') {
      if (braces.length) braces[braces.length - 1]++;
      i++;
      regexOk = true;
    } else if (c === '}') {
      i++;
      if (braces.length && braces[braces.length - 1] === 0) { braces.pop(); template(); continue; }
      if (braces.length) braces[braces.length - 1]--;
      regexOk = true;
    } else if (c === ')' || c === ']') {
      i++;
      regexOk = false;
    } else if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(n))) {
      i++;
      while (i < src.length && /[0-9A-Za-z_.]/.test(src[i])) {
        if ((src[i] === 'e' || src[i] === 'E') && (src[i + 1] === '+' || src[i + 1] === '-')) i++;
        i++;
      }
      regexOk = false;
    } else if (isWordChar(c)) {
      let j = i + 1;
      while (j < src.length && isWordChar(src[j])) j++;
      const word = src.slice(i, j);
      const dot = (() => { let k = i - 1; while (k >= 0 && (isSpace(src[k]) || isNl(src[k]))) k--; return src[k] === '.' && src[k - 1] !== '.'; })();
      regexOk = !dot && REGEX_AFTER_WORD.has(word);
      i = j;
    } else if ((c === '+' || c === '-') && n === c) {
      i += 2;
      regexOk = false;
    } else if (isSpace(c) || isNl(c)) {
      i++;
    } else {
      i++;
      regexOk = true;
    }
  }
  return apply(src, edits);
}

// ---- HTML ----
const JS_TYPE = /^\s*(|text\/javascript|application\/javascript|module|text\/ecmascript|application\/ecmascript)\s*$/i;
const RAW = /<(script|style|textarea|title)\b/gi;
const keepHtmlComment = (text) => /^<!--\s*\[if |^<!--\s*<!\[endif\]|^<!\[endif\]/i.test(text) || text.includes(WELCOME_MARK);

export function stripHtml(src, welcome) {
  const edits = [];
  let i = 0;
  while (i < src.length) {
    const com = src.indexOf('<!--', i);
    RAW.lastIndex = i;
    const raw = RAW.exec(src);
    const rawAt = raw ? raw.index : -1;
    if (com === -1 && rawAt === -1) break;
    if (com !== -1 && (rawAt === -1 || com < rawAt)) {
      const end = src.indexOf('-->', com + 4);
      const e = end === -1 ? src.length : end + 3;
      if (!keepHtmlComment(src.slice(com, e))) {
        const ed = removal(src, com, e, false);
        if (edits.length && ed.s < edits[edits.length - 1].e) ed.s = edits[edits.length - 1].e;
        edits.push(ed);
      }
      i = e;
      continue;
    }
    const tag = raw[1].toLowerCase();
    const openEnd = src.indexOf('>', rawAt);
    if (openEnd === -1) break;
    const close = src.toLowerCase().indexOf('</' + tag, openEnd + 1);
    const bodyEnd = close === -1 ? src.length : close;
    const body = src.slice(openEnd + 1, bodyEnd);
    let out = body;
    if (tag === 'style') out = stripCss(body);
    else if (tag === 'script') {
      const type = /\btype\s*=\s*["']?([^"'\s>]*)/i.exec(src.slice(rawAt, openEnd));
      const hasSrc = /\bsrc\s*=/i.test(src.slice(rawAt, openEnd));
      if (!hasSrc && JS_TYPE.test(type ? type[1] : '')) out = stripJs(body);
    }
    if (out !== body) edits.push({ s: openEnd + 1, e: bodyEnd, r: out });
    i = bodyEnd;
  }
  let out = apply(src, edits);
  if (welcome && !out.includes(WELCOME_MARK)) {
    const m = /<head(\s[^>]*)?>/i.exec(out);
    if (m) {
      const at = m.index + m[0].length;
      const nl = /^\r?\n([ \t]*)/.exec(out.slice(at));
      out = out.slice(0, at) + (nl ? '\n' + nl[1] : '') + welcomeLine(welcome) + out.slice(at);
    }
  }
  return out;
}

// Picks the stripper for a content type or file name; null when the file is not HTML, CSS or JS.
export function stripperFor(typeOrName) {
  const t = String(typeOrName || '').toLowerCase();
  if (/text\/html|\.html?$/.test(t)) return 'html';
  if (/text\/css|\.css$/.test(t)) return 'css';
  if (/javascript|ecmascript|\.m?js$/.test(t)) return 'js';
  return null;
}

export function strip(kind, src, welcome) {
  if (kind === 'html') return stripHtml(src, welcome);
  if (kind === 'css') return stripCss(src);
  if (kind === 'js') return stripJs(src);
  return src;
}

// ---- Command line ----
// node strip-comments.mjs <dir> [--welcome "Business Name"]
// Rewrites every .html, .css, .js and .mjs file under <dir> in place: run it on a staged or built copy,
// never on the source.
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export function stripDir(dir, welcome) {
  let changed = 0;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) { changed += stripDir(p, welcome); continue; }
    const kind = stripperFor(name);
    if (!kind) continue;
    const src = readFileSync(p, 'utf8');
    const out = strip(kind, src, welcome);
    if (out !== src) { writeFileSync(p, out); changed++; }
  }
  return changed;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const w = args.indexOf('--welcome');
  const welcome = w === -1 ? undefined : args[w + 1];
  const dir = args.find((a, i) => !a.startsWith('--') && (w === -1 || i !== w + 1));
  if (!dir) { console.error('Usage: node strip-comments.mjs <dir> [--welcome "Business Name"]'); process.exit(1); }
  console.log(`Comments removed from ${stripDir(dir, welcome)} files`);
}
