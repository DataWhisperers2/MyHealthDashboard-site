// The front page with its real HTML: the file viewer and the graph
import fs from 'node:fs';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

const html = fs.readFileSync('index.html', 'utf8');
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const span = name => $$('.card .seg button').find(b => b.textContent === name);
let frames, still, width;

async function open({ page = 1400, plot = 800, reduced = false } = {}) {
  width = plot; still = reduced; frames = [];
  window.innerWidth = page;
  document.body.innerHTML = html.match(/<body>([\s\S]*)<script/)[1];
  vi.resetModules();
  await import('../site.js');
}
// Plays the animation to its end
const play = () => { for (let now = performance.now(); frames.length; now += 200) frames.shift()(now); };
const point = (type, x) => $('#plot').dispatchEvent(Object.assign(new Event(type), { clientX: x }));
const key = name => { const e = Object.assign(new Event('keydown', { cancelable: true }), { key: name }); $('#plot').dispatchEvent(e); return e.defaultPrevented; };

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: still }));
  vi.stubGlobal('requestAnimationFrame', f => frames.push(f));
  vi.stubGlobal('cancelAnimationFrame', () => { frames = []; });
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => width);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(300);
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(() => ({ left: 0, width }));
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

test('the viewer shows every screen on every device, with pictures that exist', async () => {
  await open();
  expect($('.cap').textContent).toBe('Today on the Mac app: the latest readings, and what to keep an eye on.');
  for (const d of $$('[data-device]')) {
    d.click();
    expect($$('[data-device][aria-pressed=true]')).toEqual([d]);
    expect($('.stage .bar') !== null).toBe(d.dataset.device === 'web');
    for (const s of $$('[data-screen]')) {
      s.click();
      expect($$('[data-screen][aria-pressed=true]')).toEqual([s]);
      for (const f of [$('.stage img').getAttribute('src'), $('.stage source').getAttribute('srcset')]) expect(fs.existsSync(f), f).toBe(true);
    }
  }
});

test('a narrow page starts with the iPhone and has fewer dates', async () => {
  await open({ page: 400, plot: 320 });
  expect($('.stage .phone')).not.toBeNull();
  const dates = () => $$('#plot text[text-anchor=middle]').length;
  expect(dates()).toBe(1);
  width = 800; window.dispatchEvent(new Event('resize'));
  expect(dates()).toBe(3);
});

test('each time span draws its own part, with or without animation', async () => {
  for (const reduced of [false, true]) {
    await open({ reduced });
    expect($('.read').textContent).toMatch(/^Average \d+ bpm, shown by week$/);
    for (const [name, dots] of [['1W', 7], ['1M', 30], ['3M', 0], ['6M', 0], ['1Y', 0], ['3Y', 0], ['All', 0]]) {
      span(name).click();
      expect(frames.length).toBe(reduced ? 0 : 1);
      play();
      expect($$('.card .seg button[aria-pressed=true]').map(b => b.textContent)).toEqual([name]);
      expect($$('#plot circle')).toHaveLength(dots);
      expect($('#plot path').getAttribute('d')).not.toContain('NaN');
      expect($('.read').textContent.includes('by week')).toBe(['1Y', '3Y', 'All'].includes(name));
    }
  }
});

test('reads a value under the pointer and with the arrow keys', async () => {
  await open({ reduced: true });
  const read = () => $('.read').textContent;
  point('pointermove', 400); expect(read()).toMatch(/^\d+ bpm, week of \w+ \d+, 2026$/);
  point('pointerleave', 0); expect(read()).toMatch(/^Average/);
  span('1W').click();
  expect(key('ArrowLeft')).toBe(true); expect(read()).toMatch(/bpm, Dec 30, 2026$/);      // starts at the newest
  key('ArrowLeft'); expect(read()).toMatch(/Dec 29, 2026$/);
  key('ArrowRight'); key('ArrowRight'); expect(read()).toMatch(/Dec 30, 2026$/);           // and stops there
  expect(key('Tab')).toBe(false);
  $('#plot').dispatchEvent(new Event('blur')); expect(read()).toMatch(/^Average/);
});
