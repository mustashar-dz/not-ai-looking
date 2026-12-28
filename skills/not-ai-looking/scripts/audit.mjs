#!/usr/bin/env node
// Lists the usual tells of a machine-made page. Reads HTML, its <style> blocks and its local stylesheets.
//   node audit.mjs page.html [more.html] [--json]
// Exit code: 0 no strong tell, 1 at least one, 2 a file cannot be read.
import { readFileSync, realpathSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const EMOJI = /^(?:\p{Extended_Pictographic}|\p{Regional_Indicator})/u;
const TEXT_SYMBOLS = /^[©®™↔-↙▪▫►◄✓✔✖]/u;
const PHRASES = [
  /\bunlock (?:the|your)\b/i, /\belevate your\b/i, /\bseamless(?:ly)?\b/i, /\bsupercharge\b/i, /\bcutting[- ]edge\b/i, /\bgame[- ]chang/i,
  /\bin today'?s (?:fast-paced|digital)\b/i, /\btake .{3,30} to the next level\b/i, /\bempower(?:ing)?\b/i, /\brevolutioni[sz]e/i,
  /\bwhere .{3,30} meets\b/i, /\bnot just .{3,40}[,;—] (?:it'?s|but)\b/i,
  /حلول(?:اً|ًا)? مبتكرة/, /آفاق(?:اً|ًا)? جديدة/, /شريكك (?:الأمثل|المثالي)/, /ارتقِ? ب/, /في عالم (?:اليوم|متسارع)/, /بخطى ثابتة/, /نقلة نوعية/,
];

const TELLS = {
  'gradient-text': ['strong', 'Gradient text', 'Set the words in one solid colour and let size carry the weight.'],
  glow: ['strong', 'Coloured glow', 'Remove it, or use one short neutral shadow where something really floats.'],
  'purple-gradient': ['strong', 'Purple to blue gradient', 'Choose a flat colour that comes from the subject.'],
  'emoji-icons': ['strong', 'Emoji used as icons', 'Remove them, or draw one picture that belongs to the subject.'],
  'grid-lines': ['strong', 'Grid of thin lines as a background', 'Leave the ground plain.'],
  'placeholder-text': ['strong', 'Placeholder text', 'Write the real words, or ask for them.'],
  'numbered-labels': ['medium', 'Sections labelled 01, 02, 03', 'Number things only when their order matters.'],
  glass: ['medium', 'Glass panels', 'Use a solid surface.'],
  'side-stripe': ['medium', 'Rounded card with a coloured stripe on one side', 'Drop the stripe or the card.'],
  'endless-motion': ['medium', 'Animations that never stop', 'Play a movement once, for a reason.'],
  'equal-cards': ['medium', 'Row of identical icon, title and text cards', 'Give the most important one more room, or use plain text.'],
  'stock-phrases': ['medium', 'Phrases that fit any company', 'Say what you do, for whom, and what happens next.'],
  'big-numbers': ['medium', 'Row of impressive numbers', 'Keep only figures you can source.'],
  'dead-links': ['medium', 'Links that go nowhere', 'Point them to a page or remove them.'],
  'spaced-arabic': ['strong', 'Letter spacing on Arabic text', 'Set letter-spacing to 0: it pulls joined letters apart.'],
  'tiny-labels': ['light', 'Small spaced capitals above every heading', 'Keep one at most.'],
  'hover-lift': ['light', 'Everything rises on hover', 'Keep it for what can be clicked.'],
  'very-round': ['light', 'Nearly every corner is very round', 'Vary the radius with the role of the element.'],
};

/** Replaces matched parts by spaces, so positions stay true. */
const blank = (s, re) => s.replace(re, (m) => m.replace(/[^\n]/g, ' '));

function toHsl(color) {
  let r, g, b;
  let m = color.match(/^#([0-9a-f]{3,8})$/i);
  if (m) {
    const h = m[1].length < 6 ? [...m[1].slice(0, 3)].map((c) => c + c).join('') : m[1];
    [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  } else if ((m = color.match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i))) [r, g, b] = m.slice(1).map(Number);
  else if ((m = color.match(/^hsla?\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%/i))) return { h: +m[1], s: +m[2], l: +m[3] };
  else return { purple: [255, 85, 60], indigo: [275, 100, 25], violet: [300, 76, 72] }[color] ? { h: 270, s: 80, l: 50 } : null;
  [r, g, b] = [r / 255, g / 255, b / 255];
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  const h = !d ? 0 : max === r ? 60 * (((g - b) / d + 6) % 6) : max === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4);
  return { h, s: s * 100, l: l * 100 };
}
const colorsIn = (v) => (v.match(/#[0-9a-f]{3,8}\b|(?:rgb|hsl)a?\([^)]*\)|\b(?:purple|violet|indigo)\b/gi) || []).map((c) => toHsl(c.toLowerCase())).filter(Boolean);
const vivid = (c) => c.s > 35 && c.l > 12 && c.l < 88;

/** Flat list of rules: [{ selector, body, at }]. Media queries are opened, keyframes left out. */
export function parseCss(css) {
  css = blank(css, /\/\*[\s\S]*?\*\//g);
  const vars = {};
  for (const m of css.matchAll(/(--[\w-]+)\s*:\s*([^;}]+)/g)) vars[m[1]] ??= m[2].trim();
  const fill = (v, depth = 0) => (depth > 5 ? v : v.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*))?\)/g, (all, n, d) => (vars[n] ? fill(vars[n], depth + 1) : d ?? all)));
  const rules = [];
  const walk = (from, to) => {
    let i = from;
    while (i < to) {
      const open = css.indexOf('{', i);
      if (open < 0 || open >= to) return;
      let depth = 1, j = open + 1;
      while (j < to && depth) depth += css[j] === '{' ? 1 : css[j] === '}' ? -1 : 0, j++;
      const head = css.slice(i, open);
      const selector = head.slice(head.lastIndexOf(';') + 1).trim();
      if (/^@(media|supports|layer|container)/.test(selector)) walk(open + 1, j - 1);
      else if (!selector.startsWith('@')) rules.push({ selector, body: fill(css.slice(open + 1, j - 1)), at: open - selector.length });
      i = j;
    }
  };
  walk(0, css.length);
  return rules;
}
const prop = (body, name) => [...body.matchAll(new RegExp(`(?:^|[;{\\s])${name}\\s*:\\s*([^;}]+)`, 'gi'))].map((m) => m[1].trim()).pop();

const VOID = new Set('area base br col embed hr img input link meta source track wbr'.split(' '));
/** Small HTML reader: a tree with text and positions, good enough to look for patterns. */
export function parseHtml(html) {
  const src = blank(html, /<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1>/gi);
  const root = { tag: '#root', attrs: '', children: [], at: 0 };
  const stack = [root];
  for (const m of src.matchAll(/<\/?([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>|([^<]+)/g)) {
    const top = stack[stack.length - 1];
    if (m[3] !== undefined) {
      if (m[3].trim()) top.children.push({ text: m[3].replace(/&nbsp;/g, ' ').trim(), at: m.index + m[3].search(/\S/) });
    } else if (m[0][1] === '/') {
      const i = stack.map((n) => n.tag).lastIndexOf(m[1].toLowerCase());
      if (i > 0) stack.length = i;
    } else {
      const node = { tag: m[1].toLowerCase(), attrs: m[2] || '', children: [], at: m.index };
      top.children.push(node);
      if (!VOID.has(node.tag) && !m[2].trim().endsWith('/')) stack.push(node);
    }
  }
  return root;
}
const textOf = (n) => (n.text !== undefined ? n.text : n.children.map(textOf).join(' ')).replace(/\s+/g, ' ').trim();
function* elements(n) {
  for (const c of n.children || []) if (c.tag) yield c, yield* elements(c);
}
const attr = (n, name) => n.attrs.match(new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'))?.slice(1).find((v) => v !== undefined);

/** Audits one page. `sheets` is [{ name, css, offset }], where offset is the position of the block inside the page. */
export function audit(html, { name = 'page.html', sheets = [] } = {}) {
  const found = {};
  const add = (code, file, line, sample) => (found[code] ??= []).push({ file, line, sample: String(sample).replace(/\s+/g, ' ').slice(0, 70) });
  const lineAt = (s, i) => s.slice(0, i).split('\n').length;
  const root = parseHtml(html);
  const all = [...elements(root)];

  const css = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => ({ file: name, css: m[1], base: lineAt(html, m.index + m[0].indexOf(m[1])) - 1 }));
  css.push(...sheets.map((s) => ({ file: s.name, css: s.css, base: 0 })));
  const rules = css.flatMap((s) => parseCss(s.css).map((r) => ({ ...r, file: s.file, line: s.base + lineAt(s.css, r.at) })));
  for (const el of all) {
    const style = attr(el, 'style');
    if (style) rules.push({ selector: `<${el.tag} style>`, body: style, file: name, line: lineAt(html, el.at) });
  }

  // Style sheets
  let round = 0, corners = 0;
  const lifts = [], loops = [], labels = [];
  for (const r of rules) {
    const hit = (code) => add(code, r.file, r.line, r.selector);
    const background = `${prop(r.body, 'background') || ''} ${prop(r.body, 'background-image') || ''}`;
    if (/gradient\(/.test(background)) {
      if (/background-clip\s*:\s*text/.test(r.body)) hit('gradient-text');
      if (colorsIn(background).filter((c) => vivid(c) && c.h >= 225 && c.h <= 320).length >= 2) hit('purple-gradient');
      if ((background.match(/linear-gradient\((?:[^()]|\([^()]*\))*?\b1px\s*,\s*transparent\s+(?:1px|0)/g) || []).length >= 2) hit('grid-lines');
    }
    for (const value of [prop(r.body, 'box-shadow'), prop(r.body, 'text-shadow')].filter(Boolean)) {
      const glowing = value.split(/,(?![^(]*\))/).some((part) => {
        const [x = 0, y = 0, blur = 0] = (part.replace(/#[0-9a-f]+|\w+\([^)]*\)/gi, ' ').match(/-?[\d.]+(?=px|\b)/g) || []).map(Number);
        return Math.abs(x) + Math.abs(y) <= 4 && blur >= 14 && colorsIn(part).some((c) => c.s > 45 && c.l > 25 && c.l < 90);
      });
      if (glowing) hit('glow');
    }
    if (/blur\(/.test(prop(r.body, 'backdrop-filter') || '')) hit('glass');
    const stripe = ['border-left', 'border-right', 'border-inline-start', 'border-inline-end'].map((p) => prop(r.body, p)).find((v) => v && /\b([3-9]|1\d)px\b/.test(v) && !/transparent|\bnone\b/.test(v));
    if (stripe && parseFloat(prop(r.body, 'border-radius')) > 0) hit('side-stripe');
    if (/\binfinite\b/.test(`${prop(r.body, 'animation') || ''} ${prop(r.body, 'animation-iteration-count') || ''}`)) loops.push(r);
    if (/:hover/.test(r.selector) && /translateY\(\s*-|translate3d\(\s*0[^,]*,\s*-|scale\(1\.0/.test(r.body)) lifts.push(r);
    const radius = prop(r.body, 'border-radius');
    if (radius) corners++, (round += /\b(?:9999?px|50px|1\.5rem|2rem|3rem)\b/.test(radius) || (/^[\d.]+px$/.test(radius) && parseFloat(radius) >= 20) ? 1 : 0);
    if (/uppercase/.test(prop(r.body, 'text-transform') || '') && parseFloat(prop(r.body, 'letter-spacing')) > 0) labels.push(r);
  }
  const several = (list, n, code) => list.length >= n && list.forEach((r) => add(code, r.file, r.line, r.selector));
  several(loops, 3, 'endless-motion');
  several(lifts, 3, 'hover-lift');
  if (corners >= 5 && round / corners > 0.7) add('very-round', name, 1, `${round} of ${corners} rules`);
  for (const r of labels) {
    const cls = r.selector.match(/\.([\w-]+)$/)?.[1];
    const used = cls ? all.filter((e) => (attr(e, 'class') || '').split(/\s+/).includes(cls)) : [];
    if (used.length >= 3) add('tiny-labels', r.file, r.line, `${r.selector}, used ${used.length} times`);
  }
  // Letter spacing on Arabic: only when the whole page is Arabic, and the rule is not limited to Latin parts.
  if (/^(ar|fa|ur)\b/.test(attr(all.find((e) => e.tag === 'html') || { attrs: '' }, 'lang') || '')) {
    for (const r of rules) {
      const spacing = prop(r.body, 'letter-spacing');
      if (!spacing || !parseFloat(spacing)) continue;
      const last = r.selector.split(',').map((s) => s.trim().split(/[\s>+~]+/).pop().replace(/:[\w-]+(\([^)]*\))?/g, ''));
      const target = all.find((e) => last.some((s) => {
        const tag = s.match(/^[a-z][\w-]*/i)?.[0], classes = [...s.matchAll(/\.([\w-]+)/g)].map((m) => m[1]), id = s.match(/#([\w-]+)/)?.[1];
        if (!tag && !classes.length && !id) return false;
        const own = (attr(e, 'class') || '').split(/\s+/);
        return (!tag || tag === e.tag) && classes.every((c) => own.includes(c)) && (!id || id === attr(e, 'id')) && /[\u0621-\u064a]{2}/.test(textOf(e));
      }));
      if (target) add('spaced-arabic', r.file, r.line, `${r.selector}: ${spacing}`);
    }
  }

  // Page content
  const leaves = all.filter((e) => e.children.length && e.children.every((c) => c.text !== undefined));
  const at = (list, n, code) => list.length >= n && list.forEach((e) => add(code, name, lineAt(html, e.at), textOf(e)));
  const inline = new Set(['p', 'li', 'td', 'a', 'button', 'option', 'code', 'pre', 'blockquote', 'title']);
  at(leaves.filter((e) => { const t = textOf(e); return EMOJI.test(t) && !TEXT_SYMBOLS.test(t) && (/^h[1-6]$/.test(e.tag) || (!inline.has(e.tag) && [...t].length <= 4)); }), 2, 'emoji-icons');
  at(leaves.filter((e) => /^(?:0\d|[٠][١-٩])(?:\s*[/.—–-]?\s*\D{0,30})?$/.test(textOf(e)) && !['td', 'th', 'time', 'option', 'a'].includes(e.tag)), 3, 'numbered-labels');
  at(leaves.filter((e) => /^[+~]?[\d.,]+\s*(?:[KMB]\+?|[%x×]\+?|\+)$|^\+[\d.,]+$/i.test(textOf(e)) && !['td', 'th', 'option'].includes(e.tag)), 3, 'big-numbers');
  at(all.filter((e) => e.tag === 'a' && /^(#|javascript:.*)?$/.test(attr(e, 'href') ?? 'x')), 3, 'dead-links');
  const seen = new Set();
  const texts = all.flatMap((e) => e.children.filter((c) => c.text !== undefined));
  const phrases = [];
  for (const t of texts) {
    if (/\blorem ipsum\b/i.test(t.text)) add('placeholder-text', name, lineAt(html, t.at), t.text);
    for (const re of PHRASES) if (re.test(t.text) && !seen.has(re)) seen.add(re), phrases.push([t, t.text.match(re)[0]]);
  }
  if (phrases.length >= 2) for (const [t, p] of phrases) add('stock-phrases', name, lineAt(html, t.at), p);
  const shape = (e) => e.children.filter((c) => c.tag).map((c) => (/^(svg|img|i|span|div)$/.test(c.tag) ? 'x' : /^h[1-6]$/.test(c.tag) ? 'h' : c.tag)).join(' ');
  for (const parent of all) {
    const kids = parent.children.filter((c) => c.tag);
    if (kids.length >= 3 && kids.length <= 9 && kids.every((k) => /^x h p( a)?$/.test(shape(k)))) add('equal-cards', name, lineAt(html, parent.at), `${kids.length} cards: ${textOf(kids[0])}`);
  }

  const order = Object.keys(TELLS);
  const rank = { strong: 0, medium: 1, light: 2 };
  return Object.entries(found)
    .map(([code, places]) => ({ code, level: TELLS[code][0], title: TELLS[code][1], advice: TELLS[code][2], places }))
    .sort((a, b) => rank[a.level] - rank[b.level] || order.indexOf(a.code) - order.indexOf(b.code));
}

/** Reads a page and the local stylesheets it links. */
export function auditFile(path) {
  const html = readFileSync(path, 'utf8');
  const sheets = [];
  for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
    const el = { attrs: m[0].slice(5, -1) };
    const href = attr(el, 'href');
    if (!/stylesheet/i.test(attr(el, 'rel') || '') || !href || /^([a-z]+:)?\/\//i.test(href)) continue;
    const file = href.split(/[?#]/)[0];
    try {
      sheets.push({ name: file, css: readFileSync(resolve(dirname(path), file.replace(/^\//, '')), 'utf8') });
    } catch {
      console.error(`skipped ${file}: not found`);
    }
  }
  return audit(html, { name: path, sheets });
}

function main(args) {
  const json = args.includes('--json');
  const files = args.filter((a) => !a.startsWith('--'));
  if (!files.length) return console.error('Usage: node audit.mjs page.html [more.html] [--json]'), 2;
  let code = 0;
  const out = {};
  for (const file of files) {
    try {
      out[file] = auditFile(file);
    } catch (e) {
      console.error(`cannot read ${file}: ${e.message}`);
      return 2;
    }
    if (out[file].some((t) => t.level === 'strong')) code = 1;
    if (json) continue;
    console.log(`${file}: ${out[file].length ? `${out[file].length} tell${out[file].length > 1 ? 's' : ''}` : 'no tell found'}`);
    for (const t of out[file]) {
      console.log(`\n  ${t.level.padEnd(7)}${t.title}  [${t.code}]\n         ${t.advice}`);
      for (const p of t.places.slice(0, 5)) console.log(`         ${p.file}:${p.line}  ${p.sample}`);
      if (t.places.length > 5) console.log(`         and ${t.places.length - 5} more`);
    }
  }
  if (json) console.log(JSON.stringify(out, null, 2));
  return code;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
