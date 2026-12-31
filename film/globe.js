// The opening: a drawn globe spins like a roulette wheel, slows down and stops with the needle on the country.
const I = require('./ink.js'); const { oval, tone, text, rng, clamp, lerp, LINE } = I;
const { geoOrthographic, geoPath, geoCentroid, geoContains } = require('d3-geo'); const topo = require('topojson-client'); const atlas = require('world-atlas/countries-110m.json');
const lands = topo.feature(atlas, atlas.objects.countries).features, coast = topo.mesh(atlas, atlas.objects.countries, (a, b) => a === b), borders = topo.mesh(atlas, atlas.objects.countries, (a, b) => a !== b);
const X = 540, Y = 1050, R = 428, LIFT = 34; // the needle points at a spot 34 degrees above the middle
const STOP = 3.2; // seconds until the needle stabs the country
const TURNS = 2.6 * 360;
const spin = (t) => { const p = clamp(t / STOP); return TURNS * Math.pow(1 - p, 2.2); }; // degrees left to go
// the moments the wheel clicks: every 15 degrees
const ticks = () => { const out = []; let last = Math.ceil((spin(0) - 1.2) / 15); for (let t = 0; t < STOP; t += .002) { const k = Math.ceil((spin(t) - 1.2) / 15); if (k !== last) { if (!out.length || t - out[out.length - 1] > .042) out.push(+t.toFixed(3)); last = k; } } return out; };
function countryAt(lon, lat) { return lands.find((f) => geoContains(f, [lon, lat])); }
// Black rays out of the country: they shoot over the whole picture at the stab, draw back to the edges, and close in again when all turns grey. u: seconds since the stab, w: since the grey
const PIN = 812, BOIL = 8;
function rays(g, u, w) {
  if (u < 0) return; const out = clamp(u / .13), back = clamp((u - .2) / .4), close = clamp(w / .75), ease = (k) => 1 - (1 - k) ** 3, r = rng(41), n = 34, j = rng(7 + Math.floor(u * BOIL)); // the ink trembles a little
  g.save(); g.fillStyle = '#0b0908'; g.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i + (r() - .5) * .7) / n * 6.2832 + .05 * ease(clamp(u / 2.6)) + (j() - .5) * .012, big = r(), wide = (.022 + .058 * big * big) * (.82 + .18 * ease(out)) * (1 + .75 * ease(close)), far = lerp(60, 1500, ease(out));
    const near = lerp(lerp(70 + 60 * r(), 500 + 330 * r(), ease(back)), 150 + 230 * r(), close * close * (3 - 2 * close)) + (j() - .5) * 22; if (far <= near + 20) continue;
    const at = (b, q) => [X + Math.cos(b) * q, PIN + Math.sin(b) * q], m = near + (far - near) * .45, A = at(a, near), B = at(a - wide * .8, m), C = at(a - wide, far), D = at(a + wide, far), E = at(a + wide * .7, m);
    g.moveTo(...A); g.lineTo(...B); g.lineTo(...C); g.lineTo(...D); g.lineTo(...E); g.closePath();
  }
  g.fill(); g.restore();
  const dark = .28 * Math.min(out, 1) + .42 * close, V = g.createRadialGradient(X, PIN, 260, X, PIN, 1250); V.addColorStop(0, 'rgba(6,5,5,0)'); V.addColorStop(1, `rgba(6,5,5,${dark})`); g.fillStyle = V; g.fillRect(-80, -80, 1240, 2080);
}
function draw(g, t, o) { // o: { at: [lat, lon], country, place, named, placed, grey }
  const [lat, lon] = o.at, turn = spin(t), rot = [-lon + turn, -(lat - LIFT), 0];
  const since = t - STOP, hit = since >= 0 ? Math.exp(-since * 8) : 0, buzz = Math.floor(t * 30) % 2 ? 1 : -1; g.save(); if (hit > .01) { const z = 1 + .09 * hit; g.translate(X + 15 * hit * buzz, PIN + 11 * hit * -buzz); g.scale(z, z); g.translate(-X, -PIN); } // the stab shakes the picture
  const bg = g.createLinearGradient(0, 0, 0, 1920); bg.addColorStop(0, '#34466e'); bg.addColorStop(1, '#2a3b62'); g.fillStyle = bg; g.fillRect(-40, -40, 1160, 2000);
  const r = rng(3); for (let i = 0; i < 110; i++) { g.globalAlpha = .4 + r() * .6; tone(g, oval(r() * 1080, r() * 1920, 1.5 + r() * 3, undefined, 6), '#dfe6f2'); } g.globalAlpha = 1;
  g.fillStyle = '#38548f'; g.beginPath(); g.arc(X, Y, R + 40, 0, 7); g.fill();
  const G = g.createRadialGradient(X - 60, Y - 60, 60, X, Y, R); G.addColorStop(0, '#62a8ec'); G.addColorStop(.72, '#5a9ce0'); G.addColorStop(1, '#33598f'); g.fillStyle = G; g.beginPath(); g.arc(X, Y, R, 0, 7); g.fill();
  const pr = geoOrthographic().scale(R).translate([X, Y]).rotate(rot).clipAngle(90).precision(.6), p = geoPath(pr, g);
  const fast = Math.abs(spin(t) - spin(t + .03)) > 9; g.fillStyle = '#a9b270'; g.beginPath(); for (const f of lands) p(f); g.fill();
  const under = !fast && countryAt(lon - turn, lat); if (under) { g.fillStyle = t >= STOP ? '#f3c04b' : '#e6eaa8'; g.beginPath(); p(under); g.fill(); }
  if (!fast) { g.strokeStyle = 'rgba(40,44,30,.55)'; g.lineWidth = 2; g.beginPath(); p(borders); g.stroke(); } g.strokeStyle = '#1d2017'; g.lineWidth = fast ? 3 : 4; g.beginPath(); p(coast); g.stroke();
  if (under && t >= STOP) { g.lineWidth = 5; g.beginPath(); p(under); g.stroke(); }
  const S = g.createRadialGradient(X - 70, Y - 70, R * .5, X, Y, R); S.addColorStop(0, 'rgba(10,20,50,0)'); S.addColorStop(1, 'rgba(10,18,40,.5)'); g.fillStyle = S; g.beginPath(); g.arc(X, Y, R, 0, 7); g.fill(); g.strokeStyle = LINE; g.lineWidth = 7; g.beginPath(); g.arc(X, Y, R + 2, 0, 7); g.stroke();
  rays(g, since, o.grey ? t - o.grey : -1);
  // needle: it shivers while the wheel turns
  const speed = Math.abs(spin(t) - spin(t + .02)), a = t < STOP ? -.26 * clamp(speed / 14) * (Math.floor(t * 30) % 2 ? 1 : .7) : .12 * Math.exp(-(t - STOP) * 9) * Math.sin((t - STOP) * 34); const u = t - STOP, lift = u < 0 ? -20 * clamp((u + .32) / .24) : u < .05 ? lerp(-20, 14, u / .05) : 14 * Math.exp(-(u - .05) * 16); /* it draws back and stabs */
  if (u >= 0 && u < .24) { const k = u / .24, q = 26 + 112 * (1 - (1 - k) * (1 - k)), n = 13; g.save(); g.globalAlpha = k < .45 ? 1 : 1 - (k - .45) / .55; g.strokeStyle = '#fdf9e4'; g.lineCap = 'round'; g.lineWidth = 9 - 4 * k; g.beginPath(); g.arc(X, 812, q, 0, 7); g.stroke(); for (let i = 0; i < n; i++) { const b = i / n * 6.283 + .12 * Math.sin(i * 5), r0 = q + 16, r1 = r0 + 34 + 18 * k; g.beginPath(); g.moveTo(X + Math.cos(b) * r0, 812 + Math.sin(b) * r0); g.lineTo(X + Math.cos(b + .03) * r1, 812 + Math.sin(b + .03) * r1); g.stroke(); } g.restore(); }
  g.save(); g.translate(X, 636 + lift); g.rotate(a); g.fillStyle = '#ee6b45'; g.strokeStyle = LINE; g.lineWidth = 6; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-19, 30); g.lineTo(19, 30); g.lineTo(0, 174); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#fbf8ee'; g.beginPath(); g.arc(0, 0, 42, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#2a211c'; g.beginPath(); g.arc(0, 0, 15, 0, 7); g.fill(); g.restore();
  g.restore();
  const T = (s, y, size, c, b = .06) => { let z = size; g.font = `${z}px "Hand"`; const w = g.measureText(s).width; if (w > 900) z *= 900 / w; g.save(); g.shadowColor = 'rgba(20,14,10,.9)'; g.shadowBlur = 16; text(g, s, X, y, z, { fill: c, edge: '#2a211c', edgeW: z * .2, bold: b }); g.restore(); text(g, s, X, y, z, { fill: c, bold: b }); };
  if (t < o.named) { T('Where will you be born', 432, 100, '#fdfaf0'); T('this time?', 544, 100, '#f8d64a'); }
  else { const k = clamp((t - o.named + 1 / 30) / .17), s = k < .7 ? lerp(.55, 1.07, k / .7) : lerp(1.07, 1, (k - .7) / .3); g.save(); g.translate(X, 330); g.scale(s, s); g.translate(-X, -330); T(o.country.toUpperCase(), 400, 214, '#fdfaf0', .05); g.restore(); if (o.place && t >= o.placed) T(o.place, 520, 128, '#f8d64a'); }
}
function grey(g, k) { if (k <= 0) return; g.save(); g.globalCompositeOperation = 'saturation'; g.globalAlpha = k; g.fillStyle = '#808080'; g.fillRect(0, 0, 1080, 1920); g.globalCompositeOperation = 'multiply'; g.globalAlpha = k * .5; g.fillStyle = '#f2e8ec'; g.fillRect(0, 0, 1080, 1920); g.restore(); } // light grey, a little warm
module.exports = { draw, grey, ticks, STOP, countryAt };
