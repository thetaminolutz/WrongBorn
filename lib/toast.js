// A small glass bubble that drops from the top for a moment: done.
export const ICONS = {
  film: '<rect x="5" y="3.2" width="14" height="17.6" rx="3.6"/><path d="M10.2 9.300v5.400a.6.6 0 0 0 .9.5l4.500-2.700a.6.6 0 0 0 0-1l-4.500-2.700a.6.6 0 0 0-.9.5Z"/>',
  fresh: '<path d="M19 12a7 7 0 1 1-2.200-5.100M19 4v4h-4"/>',
  copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 8.5V6.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2"/>',
  topic: '<path d="M3.500 7h2.700c4.800 0 6.300 10 11.300 10h3M3.500 17h2.700c1.700 0 3-1.200 4-2.900M13.300 9.700C14.400 8.200 15.700 7 17.500 7h3M18 4.500 20.500 7 18 9.500M18 14.500l2.500 2.500-2.500 2.500"/>',
  region: '<circle cx="12" cy="12" r="8.200"/><path d="M3.800 12h16.400M12 3.800c2.600 2.400 3.700 5.200 3.700 8.200s-1.100 5.800-3.700 8.200c-2.600-2.400-3.700-5.200-3.700-8.200s1.100-5.800 3.700-8.200Z"/>',
};
const el = document.createElement('div');
el.className = 'toast glass';
el.setAttribute('role', 'status');
document.body.append(el);
let timer, last = null;
// off: a cross instead of the check, for something that was switched off.
export function toast(kind, words, off = false) {
  last = { args: [kind, words, off], at: performance.now(), hidden: false };
  const icon = (d, name) => `<svg class="${name}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  clearTimeout(timer);
  el.innerHTML = (icon(off ? '<path d="M7 7l10 10M17 7 7 17"/>' : '<path d="m5 12.500 4.500 4.500L19 7.500"/>', off ? 'yes no' : 'yes')) + icon(ICONS[kind], off ? 'dim' : '') + `<span>${words}</span>`;
  el.classList.remove('on');
  el.offsetWidth;
  el.classList.add('on');
  timer = setTimeout(() => el.classList.remove('on'), 1700);
}
// Copying the prompt opens the chat right away, which hides the app: then it is shown on the way back.
document.addEventListener('visibilitychange', () => {
  if (!last) return;
  if (document.hidden) last.hidden = performance.now() - last.at < 1500;
  else if (last.hidden) { const { args } = last; setTimeout(() => toast(...args), 350); last = null; }
});
