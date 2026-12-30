// Lays out the guide's plain text: a contents list, headings, steps and tables of fields.
// The text itself stays in one <pre> in guide.html, the same as health-guide.txt.
const pre = document.querySelector('.text pre'), text = document.querySelector('.text'), toc = document.querySelector('.toc');
const el = (tag, content, parent) => { const e = document.createElement(tag); if (content != null) e.textContent = content; parent?.append(e); return e; };

function layOut(lines, to) {
  let last = null, kind = '', col = 0, base = 0;      // what the next line may continue
  const start = (k, e) => { kind = k; last = e; return e; };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i], indent = line.search(/\S/), s = line.trim(); let m;
    if (kind === 'code' && !(indent < 0 && /^\S/.test(lines[i + 1] ?? 'x'))) { last.textContent += '\n' + line; if (/^[}\]]/.test(line)) kind = ''; continue; }
    if (indent < 0) { if (kind !== 'steps') kind = ''; else col = -1; continue; }
    if (/^[{[]/.test(line)) { start('code', el('pre', line, to)).tabIndex = 0; continue; }
    if (indent === 0 && (m = s.match(/^- (.*)/))) { const list = kind === 'item' ? last.parentNode : el('ul', null, to); start('item', el('li', m[1], list)); continue; }
    if (indent > 0 && (m = s.match(/^\d+\. (.*)/))) { const list = kind === 'steps' && to.lastElementChild.tagName === 'OL' ? to.lastElementChild : el('ol', null, to); start('steps', el('li', m[1], list)); col = indent + 3; continue; }
    if (kind === 'item' && indent > 0 || kind === 'steps' && col > 0 && indent >= col) { last.textContent += ' ' + s; continue; }
    if (indent > 0 && (m = line.match(/^ +(\S.*?) {2,}(\S.*)$/)) && !/^["{[]/.test(s)) {
      const list = kind === 'field' ? last.parentNode.parentNode : el('dl', null, to), row = el('div', null, list);
      if (kind !== 'field') base = indent;
      const deep = Math.min(2, Math.ceil((indent - base) / 2)); if (deep > 0) row.className = deep > 1 ? 'sub2' : 'sub';
      el('dt', m[1], row); start('field', el('dd', m[2], row)); col = line.length - m[2].length; continue;
    }
    if (kind === 'field' && /^\w+$/.test(s) && lines[i + 1]?.search(/\S/) > indent) {      // a long field name, with its text on the next line
      const row = el('div', null, last.parentNode.parentNode); el('dt', s, row); start('field', el('dd', '', row)); col = lines[i + 1].search(/\S/); continue;
    }
    if (kind === 'field' && indent >= col - 1) { last.textContent += (!last.textContent ? '' : /^"\w+" +=/.test(s) || /^[A-Z]/.test(s) && /[a-z]$/.test(last.textContent) ? '\n' : ' ') + s; continue; }
    if (indent > 0 && !/^[A-Z][^"{}]*[.:]?$/.test(s)) { if (kind === 'sample') last.textContent += '\n' + line; else start('sample', el('pre', s, to)).tabIndex = 0; continue; }
    if (kind === 'text') { last.textContent += ' ' + s; continue; }
    start('text', el(indent === 0 && /^ +(\d+\.|In the)/.test(lines[i + 1] ?? '') && !/[.:]$/.test(s) ? 'h3' : 'p', s, to)); if (last.tagName === 'H3') kind = '';
  }
}

const parts = pre.textContent.split(/\n(?=\d+\. [^\n]*\n-{3,}\n)/), source = pre.textContent;
const page = document.createElement('div'), sentence = t => t.charAt(0) + t.slice(1).toLowerCase().replace('apple watch', 'Apple Watch');
parts.forEach((part, i) => {
  const lines = part.replace(/\s+$/, '').split('\n'), [, n, t] = lines[0].match(/^(\d+\. )(.*)$/) ?? [, '', 'About the export'];
  const h = el('h2', n + (/^[a-z]/.test(t) ? t.replace(/ - (.*)/, (_, r) => ': ' + r.toLowerCase().replace('apple watch', 'Apple Watch')) : sentence(t)), page);
  h.id = 'part-' + i; el('a', h.textContent, toc).href = '#' + h.id;
  layOut(lines.slice(2), page);
});
// Show it only if not a word was lost
const letters = s => s.toLowerCase().replace(/[^a-z0-9]/g, '').split('').sort().join('');
const heads = source.split('\n')[0] + source.split('\n').map(l => l.match(/^ +(\d+)\. /)?.[1] ?? '').join('');
globalThis.guideComplete = letters(page.textContent + heads) === letters(source + 'About the export');
if (guideComplete) text.replaceChildren(...page.childNodes); else toc.replaceChildren();
