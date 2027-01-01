// Saved: the second page, with the finished videos, newest first. Each has its description to copy and the film to download.
// The video chat puts them on the branch "videos" of the repository (film/upload.js); from there they are loaded here.
import { toast } from './toast.js?v=2';
import { tapHaptic } from './haptics.js?v=1';
import { squircle } from './squircle.js?v=2';
import { glassTabs } from './tabs.js?v=1';

const REPO = 'thetaminolutz/WrongBorn', RAW = `https://raw.githubusercontent.com/${REPO}/`;
const read = (key, none) => { try { return JSON.parse(localStorage.getItem('wrongborn.' + key)) ?? none; } catch { return none; } };
const write = (key, value) => { try { localStorage.setItem('wrongborn.' + key, JSON.stringify(value)); } catch {} };
const safe = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const COPY = '<rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 8.5V6.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2"/>', DOWN = '<path d="M12 4v11M7.200 10.500 12 15.300l4.800-4.800M5 19.500h14"/>', DONE = '<path d="m5 12.500 4.500 4.500L19 7.500"/>';

// "Today, 17:34"
function when(iso) {
  const d = new Date(iso), day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()), ago = Math.round((day(new Date()) - day(d)) / 864e5), clock = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  return `${ago === 0 ? 'Today' : ago === 1 ? 'Yesterday' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}, ${clock}`;
}

// page: the second page, bar: the two sections at the bottom, copy(text): copies at once, leave(): before the page changes
export function saved({ page, bar, copy, leave }) {
  const box = page.querySelector('.clips'), dot = bar.querySelector('.dot');
  let { at, list } = read('videos', { at: '', list: [] }), isOpen = false, asked = 0;
  const films = new Map(); // id -> { file, part (0 to 1), wait }
  const isNew = (v) => !read('seen', []).includes(v.id + v.made), isSaved = (v) => read('saved', []).includes(v.id + v.made);
  const mark = (key, v) => write(key, [...new Set([v.id + v.made, ...read(key, [])])].slice(0, 60));

  function draw() {
    dot.classList.toggle('on', !!list[0] && isNew(list[0]) && !isOpen);
    box.innerHTML = list.map((v) => `<article class="glass" data-id="${safe(v.id)}"><img src="${RAW}${at}/${encodeURIComponent(v.id)}.jpg" alt="" loading="lazy" decoding="async"><div>
      <h3>${safe(v.country)}</h3><p>${safe(v.place)}</p><p class="when">${Math.floor(v.seconds / 60)}:${String(v.seconds % 60).padStart(2, '0')} <b>·</b> ${when(v.made)}</p></div>
      <button class="btn pill" data-do="text" type="button">${icon(COPY)}<em>Description</em></button><button class="btn pill" data-do="save" type="button"></button></article>`).join('') || '<p class="none">Your finished videos show up here. Tap Copy under Create and paste it into the chat to make one.</p>';
    for (const b of box.querySelectorAll('button')) tapHaptic(b);
    list.forEach(label);
    squircle(box);
  }
  function label(v) {
    const b = box.querySelector(`[data-id="${CSS.escape(v.id)}"] [data-do="save"]`), f = films.get(v.id); if (!b) return;
    const busy = f?.wait && !f.file, saved = isSaved(v);
    b.classList.toggle('busy', !!busy); b.classList.toggle('orange', !busy && !saved);
    b.style.setProperty('--part', busy ? f.part : 0);
    const words = busy ? `${Math.round(f.part * 100)} %` : saved ? 'Done' : 'Download', em = b.querySelector('em');
    if (em && b.dataset.state === String(saved)) { em.textContent = words; return; }
    b.dataset.state = String(saved); b.querySelectorAll('svg, em').forEach((x) => x.remove()); b.insertAdjacentHTML('afterbegin', `${icon(saved ? DONE : DOWN)}<em>${words}</em>`);
  }

  // The newest commit by its number, so that nothing old comes out of a cache on the way; without an answer, by the branch's name.
  async function refresh() {
    if (Date.now() - asked < 4000) return; asked = Date.now();
    try {
      let now = 'videos';
      try { const r = await fetch(`https://api.github.com/repos/${REPO}/commits/videos`, { headers: { Accept: 'application/vnd.github.sha' }, cache: 'no-cache' }); if (r.ok) now = (await r.text()).trim(); } catch {}
      if (now === at && now !== 'videos' && list.length) return;
      const r = await fetch(`${RAW}${now}/videos.json`, { cache: 'no-cache' }); if (!r.ok) return;
      const next = await r.json(); if (!Array.isArray(next)) return;
      for (const v of next) if (list.find((x) => x.id === v.id)?.made !== v.made) films.delete(v.id); // made again
      at = now; list = next; write('videos', { at, list }); draw(); if (isOpen) seen();
    } catch {} // offline: the last list stays
  }
  const seen = () => { list.forEach((v) => mark('seen', v)); dot.classList.remove('on'); };

  // ---------- The film ----------
  function load(v) {
    const old = films.get(v.id); if (old) return old.wait;
    const f = { part: 0 }; films.set(v.id, f);
    return f.wait = (async () => {
      const r = await fetch(`${RAW}${at}/${encodeURIComponent(v.id)}.mp4`); if (!r.ok) throw new Error(r.status);
      const parts = [], from = r.body?.getReader(); let got = 0;
      if (from) for (;;) { const { done, value } = await from.read(); if (done) break; parts.push(value); got += value.length; const p = Math.min(1, got / v.size); if (p - f.part > .01) { f.part = p; label(v); } }
      else parts.push(await r.arrayBuffer());
      f.file = new File(parts, `WrongBorn ${v.country}.mp4`, { type: 'video/mp4' }); if (f.file.size !== v.size) throw new Error('cut off');
      label(v);
    })().catch((e) => { films.delete(v.id); label(v); throw e; });
  }
  async function save(v) {
    try { const wait = load(v); label(v); await wait; } catch { toast('film', 'No connection', true); return; }
    const file = films.get(v.id)?.file; if (!file) return;
    // iPhones save a film to Photos only through their share sheet, and open that only shortly after a tap.
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== 'AbortError') toast('film', 'Ready, tap Download again'); return; }
    } else {
      const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
    }
    mark('saved', v); films.delete(v.id); label(v); // gives the memory free
  }
  box.onclick = (e) => {
    const b = e.target.closest('[data-do]'), v = b && list.find((x) => x.id === b.closest('article').dataset.id); if (!v) return;
    if (b.dataset.do === 'save') return void save(v);
    copy(v.text) ? toast('copy', 'Description copied') : toast('copy', 'Could not copy', true);
  };

  // ---------- The page ----------
  let closing;
  function open(on) {
    if (on === isOpen) return; isOpen = on; clearTimeout(closing); leave();
    for (const el of document.querySelectorAll('main, .bar, .opts')) el.inert = on;
    if (on) { page.hidden = false; page.scrollTop = 0; draw(); page.offsetWidth; seen(); refresh(); if (list[0] && !isSaved(list[0])) load(list[0]).catch(() => {}); } // the newest is most likely wanted: have it ready
    else closing = setTimeout(() => (page.hidden = true), 350);
    document.body.classList.toggle('saved-open', on); slide(on ? 1 : 0);
    for (const b of bar.querySelectorAll('[data-tab]')) b.toggleAttribute('aria-current', (b.dataset.tab === 'saved') === on);
  }
  const slide = glassTabs(bar, (i) => open(i === 1));
  document.addEventListener('keydown', (e) => e.key === 'Escape' && open(false));

  draw(); refresh();
  document.addEventListener('visibilitychange', () => document.hidden || refresh());
}
