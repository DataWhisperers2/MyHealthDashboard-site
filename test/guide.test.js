// The guide's page: the same text as the file, laid out without losing a word
import fs from 'node:fs';
import { expect, test, vi } from 'vitest';

const html = fs.readFileSync('guide.html', 'utf8');
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
async function open(text) {
  document.body.innerHTML = html.match(/<body>([\s\S]*)<script/)[1];
  if (text != null) $('.text pre').textContent = text;
  vi.resetModules();
  await import('../guide.js');
}

test('the page has the text of health-guide.txt', async () => {
  document.body.innerHTML = html.match(/<body>([\s\S]*)<script/)[1];
  expect($('.text pre').textContent.trim()).toBe(fs.readFileSync('health-guide.txt', 'utf8').trim());
});

test('lays out the whole guide, with a working list of contents', async () => {
  await open();
  expect(globalThis.guideComplete).toBe(true);
  const links = $$('.toc a');
  expect(links.length).toBeGreaterThan(3);
  for (const a of links) expect($(a.getAttribute('href')).textContent).toBe(a.textContent);
  expect($$('.text dt').map(e => e.textContent)).toContain('flag');
  expect($$('.text ol li').length).toBeGreaterThan(3);
  JSON.parse($$('.text pre').map(e => e.textContent).find(t => t.startsWith('{') && t.includes('"schemaVersion"')));
});

test('keeps code with a blank line, and lines of sample text, together', async () => {
  await open('GUIDE\n=====\n\n{\n  "a": 1,\n\n  "b": 2\n}\n\n  one = 1\n  two = 2\n');
  expect(globalThis.guideComplete).toBe(true);
  expect($$('.text pre').map(e => e.textContent)).toEqual(['{\n  "a": 1,\n\n  "b": 2\n}', 'one = 1\n  two = 2']);
});

test('shows the plain text when the layout would lose a word', async () => {
  await open('GUIDE\nnot an underline\nText.');      // the second line is always left out
  expect(globalThis.guideComplete).toBe(false);
  expect($('.text pre').textContent).toContain('not an underline'); expect($('.toc').children).toHaveLength(0);
});
