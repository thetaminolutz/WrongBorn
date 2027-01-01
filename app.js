import { TOPICS, REGIONS, videoPrompt } from './lib/prompt.js?v=4';
import { liquidMenu } from './lib/menu.js?v=1';
import { lavaLamp } from './lib/lava.js?v=1';
import { toast } from './lib/toast.js?v=2';
import { saved } from './lib/videos.js?v=2';
import './lib/squircle.js?v=2';
import './lib/pour.js?v=1';
import { tapHaptic, slideHaptic } from './lib/haptics.js?v=1';

// The Claude chat that makes the videos: always the same one.
const VIDEO_CHAT = 'https://claude.ai/code/session_01TmkYFkze6BWorvoroRnAed';
// The best times to reach people in the USA, in German time. In New York: early evening, evening, morning, lunchtime and afternoon (18:30, 21:30, 8:30, 12:00, 15:30).
const POST_TIMES = ['00:30', '03:30', '14:30', '18:00', '21:30'];

const $ = (id) => document.getElementById(id);
$('times').innerHTML = POST_TIMES.map((t, i) => `<span style="--i:${i}">${t}</span>`).join('');

const lava = lavaLamp($('lava'));
if (document.querySelector('.splash:not(.done)')) addEventListener('splashdone', () => lava.light(), { once: true });
else lava.light();

// ---------- topic and region: a menu that pops out of the row, or a surprise ----------

const menus = [];
const closeAll = () => menus.forEach((m) => m.open(false));
function picker(id, items, surprise) {
  const button = $(id), menu = document.querySelector(`.menu[data-for="${id}"]`), list = menu.querySelector('.menu-list'), word = button.querySelector('span'), key = `wrongborn.${id}`;
  const now = () => { const saved = localStorage.getItem(key); return items.some((x) => x.id === saved) ? saved : ''; };
  const row = (x) => `<button type="button" role="menuitemradio" data-id="${x.id}" aria-checked="${x.id === now()}"><svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>${x.name.replace('&', '&amp;')}</button>`;
  list.innerHTML = '<i></i>' + row({ id: '', name: surprise }) + '<hr>' + items.map(row).join('');
  const show = () => { word.textContent = items.find((x) => x.id === now())?.name || surprise; button.classList.toggle('on', !!now()); };
  show();
  let haptic = null;
  const open = liquidMenu({ menu, button, value: [word, button.querySelector('.more')], under: $('times'), back: $('menuBack'), lava, onPlace: (scrolls) => haptic?.rest(scrolls) });
  button.onclick = () => open(true);
  menus.push({ open });
  // As in Apple's menus: a capsule lights up under the finger and follows it from row to row; letting go chooses.
  let finger = null, over = null;
  const light = (r) => {
    if (r === over) return;
    if (r && over) haptic.tick();
    const spot = list.querySelector('i');
    if (r && !over) { spot.style.transition = 'none'; spot.style.translate = `0 ${r.offsetTop}px`; spot.offsetWidth; spot.style.transition = ''; }
    if (r) spot.style.translate = `0 ${r.offsetTop}px`;
    spot.classList.toggle('on', !!r);
    over = r;
  };
  const choose = (r) => {
    localStorage.setItem(key, r.dataset.id);
    toast(id, r.textContent.replace('&', '&amp;'));
    for (const o of list.querySelectorAll('[data-id]')) o.setAttribute('aria-checked', String(o === r));
    show();
    setTimeout(() => { open(false); light(null); }, 140); // long enough to see the check move
  };
  const under = (e) => {
    const box = list.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) return null;
    return [...list.querySelectorAll('[data-id]')].find((r) => { const b = r.getBoundingClientRect(); return e.clientY >= b.top && e.clientY < b.bottom; }) || null;
  };
  list.addEventListener('pointerdown', (e) => { if (!e.isPrimary || e.button) return; finger = e.pointerId; if (e.pointerType === 'mouse') list.setPointerCapture(finger); light(under(e)); });
  list.addEventListener('pointermove', (e) => e.pointerId === finger && light(under(e)));
  list.addEventListener('pointerup', (e) => { if (e.pointerId !== finger) return; finger = null; const r = under(e); r ? choose(r) : light(null); });
  list.addEventListener('pointercancel', (e) => { if (e.pointerId === finger) { finger = null; light(null); } });
  list.onclick = (e) => { const r = !e.detail && e.target.closest('[data-id]'); if (r) choose(r); }; // VoiceOver and keyboards
  haptic = slideHaptic(list);
  return now;
}
const topic = picker('topic', TOPICS, 'Shuffle'), region = picker('region', REGIONS, 'Anywhere');
addEventListener('resize', closeAll);
document.addEventListener('visibilitychange', () => document.hidden && closeAll());
document.addEventListener('keydown', (e) => e.key === 'Escape' && closeAll());
$('menuBack').onclick = closeAll;

// ---------- the big button: copies the prompt and goes to the chat ----------

$('copy').onclick = async () => {
  const prompt = videoPrompt(topic(), region());
  // Copy synchronously first: once the chat opens, this page loses focus and iOS refuses a late copy.
  const copied = copySync(prompt) || (await navigator.clipboard?.writeText(prompt).then(() => true, () => false));
  $('error').textContent = copied ? '' : 'Could not copy. Try again.';
  $('error').hidden = !!copied;
  if (!copied) return;
  toast('copy', 'Copied');
  openLink(VIDEO_CHAT); // still inside the same tap, so Safari doesn't block it as a pop-up
};
$('copy').addEventListener('contextmenu', (e) => e.preventDefault());
$('chat').onclick = () => openLink(VIDEO_CHAT);
saved({ page: $('savedPage'), bar: $('tabs'), copy: copySync, leave: closeAll });

// Copies right away with a hidden text box (works on iOS while the tap is still active).
function copySync(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
  document.body.appendChild(ta);
  ta.select();
  ta.setSelectionRange(0, text.length);
  let ok = false;
  try { ok = document.execCommand('copy'); } catch {}
  ta.remove();
  window.getSelection()?.removeAllRanges();
  return ok;
}

// Opens a link in a new tab (or the Claude app) the way a tapped link would.
function openLink(url) {
  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

// a small tap for every button
for (const el of document.querySelectorAll('button.btn:not(.pill), .opt button, #chat')) tapHaptic(el);
window.appReady = true;
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
