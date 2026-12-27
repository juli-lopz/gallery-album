// Reads player cards from a picture, on the device. Finds each card by its stats line (PAC SHO PAS…), then matches name, rating and stats.
(function () {
  const L = [['PAC', 'SHO', 'PAS', 'DRI', 'DEF', 'PHY'], ['DIV', 'HAN', 'KIC', 'REF', 'SPD', 'POS']];
  const plain = s => String(s || '').toLowerCase().replace(/ı/g, 'i').replace(/ø/g, 'o').replace(/ł/g, 'l').replace(/đ/g, 'd').replace(/ß/g, 'ss').replace(/æ/g, 'ae').normalize('NFD').replace(/[^a-z]/g, '');
  let engine = null;
  const load = () => engine ||= (async () => { if (!window.Tesseract) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'ocr/tesseract.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
    const at = p => new URL('ocr/' + p, location.href).href; return Tesseract.createWorker('eng', 1, { workerPath: at('worker.min.js'), corePath: at('tesseract-core-simd-lstm.wasm.js'), langPath: at('').replace(/\/$/, ''), workerBlobURL: false, cacheMethod: 'none' }); })().catch(e => { engine = null; throw e; });
  // smallest number of typing mistakes needed to find `name` anywhere inside `text`
  function inside(name, text) { let p = new Array(text.length + 1).fill(0); for (let i = 1; i <= name.length; i++) { const q = [i]; for (let j = 1; j <= text.length; j++) q[j] = Math.min(p[j - 1] + (name[i - 1] === text[j - 1] ? 0 : 1), p[j] + 1, q[j - 1] + 1); p = q; } return Math.min(...p); }
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  async function open(file) { const u = URL.createObjectURL(file); try { const i = new Image(); i.src = u; await i.decode(); return i; } finally { setTimeout(() => URL.revokeObjectURL(u), 2e4); } }
  // grey, full contrast, dark letters on light
  function strip(src, x, y, w, h, tall, flip) { const k = tall / h, c = canvas(w * k + 40, tall + 40), g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(src, x, y, w, h, 20, 20, w * k, tall);
    const d = g.getImageData(0, 0, c.width, c.height), a = d.data, v = new Uint8Array(a.length / 4), H = new Uint32Array(256); let n = 0; for (let i = 0; i < v.length; i++) { v[i] = a[i * 4] * .3 + a[i * 4 + 1] * .59 + a[i * 4 + 2] * .11; const X = i % c.width, Y = i / c.width | 0; if (X >= 20 && X < c.width - 20 && Y >= 20 && Y < c.height - 20) { H[v[i]]++; n++; } }
    let lo = 0, hi = 255, s = 0; while (lo < 255 && (s += H[lo]) < n * .02) lo++; s = 0; while (hi > 0 && (s += H[hi]) < n * .02) hi--; let m = 0; s = 0; while (m < 255 && (s += H[m]) < n / 2) m++; const dark = (m < (lo + hi) / 2) !== !!flip, r = Math.max(hi - lo, 1);
    for (let i = 0; i < v.length; i++) { const X = i % c.width, Y = i / c.width | 0; let q = Math.max(0, Math.min(255, (v[i] - lo) * 255 / r)); if (dark) q = 255 - q; if (X < 20 || X >= c.width - 20 || Y < 20 || Y >= c.height - 20) q = 255; a[i * 4] = a[i * 4 + 1] = a[i * 4 + 2] = q; a[i * 4 + 3] = 255; } g.putImageData(d, 0, 0); return c; }
  const wordsOf = d => (d.blocks || []).flatMap(b => b.paragraphs.flatMap(p => p.lines.flatMap(l => l.words))).map(w => ({ t: w.text, x: w.bbox.x0, y: w.bbox.y0, w: w.bbox.x1 - w.bbox.x0, h: w.bbox.y1 - w.bbox.y0, c: w.confidence }));

  function anchors(W) { const lab = []; for (const w of W) { const t = w.t.toUpperCase().replace(/[^A-Z]/g, ''); if (t.length !== 3) continue; for (let g = 0; g < 2; g++) { let i = L[g].indexOf(t); if (i < 0) i = L[g].findIndex(l => [0, 1, 2].filter(k => l[k] === t[k]).length === 2 && w.c > 40); if (i >= 0) { lab.push({ g, i, x: w.x + w.w / 2, y: w.y + w.h / 2, h: w.h, w: w.w }); break; } } }
    lab.sort((a, b) => a.x - b.x); const out = [], used = new Set();
    for (const a of lab) { if (used.has(a)) continue; const run = [a]; let last = a; for (const b of lab) { if (used.has(b) || b === a || b.g !== a.g || Math.abs(b.y - a.y) > a.h * 1.2 || b.i <= last.i) continue; const step = (b.x - last.x) / (b.i - last.i); if (step < a.w * .9 || step > a.w * 2.6) continue; run.push(b); last = b; }
      if (run.length < 2) continue; run.forEach(r => used.add(r)); const f = run[0], e = run[run.length - 1], pitch = (e.x - f.x) / (e.i - f.i); out.push({ gk: a.g === 1, x0: f.x - f.i * pitch, pitch, y: run.reduce((s, r) => s + r.y, 0) / run.length, h: Math.max(...run.map(r => r.h)), n: run.length }); }
    return out.filter((a, i) => !out.some((b, j) => j !== i && Math.abs(a.x0 - b.x0) < a.pitch * 2 && Math.abs(a.y - b.y) < a.pitch && (b.n > a.n || b.n === a.n && j < i))); }

  // cards sit in a grid, so look in the empty places between and around the ones already found
  function gaps(A, W, H) { if (!A.length) return []; const p = A.map(a => a.pitch).sort((a, b) => a - b)[A.length >> 1], h = A.map(a => a.h).sort((a, b) => a - b)[A.length >> 1], group = (v, tol) => { const G = []; for (const x of v.sort((a, b) => a - b)) { const g = G[G.length - 1]; g && x - g[g.length - 1] < tol ? g.push(x) : G.push([x]); } return G.map(g => g.reduce((a, b) => a + b) / g.length); };
    const span = (v, min, lo, hi, dflt) => { const d = v.slice(1).map((x, i) => x - v[i]).filter(x => x > min), step = d.length ? Math.min(...d) : dflt, out = [...v]; for (let i = 1; i < v.length; i++) { const n = Math.round((v[i] - v[i - 1]) / step); for (let k = 1; k < n; k++) out.push(v[i - 1] + (v[i] - v[i - 1]) * k / n); } for (let x = v[0] - step; x > lo; x -= step) out.push(x); for (let x = v[v.length - 1] + step; x < hi; x += step) out.push(x); return out; };
    const X = span(group(A.map(a => a.x0), p * 2), p * 6, p * .6, W - p * 5.4, p * 8.6), Y = span(group(A.map(a => a.y), p), p * 7, p * 5, H - p, p * 11), out = [];
    for (const y of Y) for (const x of X) if (!A.some(a => Math.abs(a.x0 - x) < p * 3 && Math.abs(a.y - y) < p * 3)) out.push({ ghost: true, x0: x, y, pitch: p, h }); return out.slice(0, 40); }

  function rank(C, name, stats, rating) { const t = plain(name), R = [];
    for (const c of C) { const n = c.flat ||= plain(c.name); let s = 0, hit = 0; if (rating) s += rating === c.rating ? 1.5 : -.8; if (stats) for (let i = 0; i < 6; i++) if (stats[i]) { if (stats[i] === c.stats[i]) { s++; hit++; } else s -= .4; }
      let q = 0; if (t && n && (s > -2.5 || !stats)) { const d = inside(n, t); q = Math.max(0, 1 - d / n.length); q -= Math.max(0, t.length - n.length) * .06; if (n.length < 4 && d) q = 0; } R.push([s + Math.max(0, q) * 5, c, q, hit]); }
    return R.sort((a, b) => b[0] - a[0] || a[1].holo - b[1].holo || a[1].rar - b[1].rar).slice(0, 40); }

  async function read(file, cards, say) { say('Getting the reader ready…'); const [w, img] = await Promise.all([load(), open(file)]), W0 = img.naturalWidth, H0 = img.naturalHeight;
    const k = Math.min(Math.sqrt(9e6 / (W0 * H0)), Math.max(1, Math.min(2.2, 1900 / Math.min(W0, H0)))), big = canvas(W0 * k, H0 * k), g = big.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, big.width, big.height);
    say('Looking for cards…'); await w.setParameters({ tessedit_pageseg_mode: '11', tessedit_char_whitelist: '' }); const all = wordsOf((await w.recognize(big, {}, { blocks: true, text: false })).data), F = anchors(all), A = [...F, ...gaps(F, big.width, big.height)].sort((a, b) => Math.abs(a.y - b.y) > a.pitch * 2 ? a.y - b.y : a.x0 - b.x0), out = [];
    const line = async (c, only) => { await w.setParameters({ tessedit_pageseg_mode: '7', tessedit_char_whitelist: only || '' }); return (await w.recognize(c, {}, { blocks: true, text: true })).data; };
    for (const [i, a] of A.entries()) { say(`Reading card ${i + 1} of ${A.length}…`); const p = a.pitch, l = a.x0 - p * .75, wide = p * 6.5, box = [a.x0 - p * 1.1, a.y - p * 6.4, p * 7.2, p * 8.6];
      const near = (x0, y0, x1, y1) => all.filter(q => { const x = q.x + q.w / 2, y = q.y + q.h / 2; return x > x0 && x < x1 && y > y0 && y < y1; }), top = a.y - a.h * .75;
      let name = near(l, top - p * 1.35, l + wide, top).filter(q => q.t.length > 1).sort((x, y) => x.x - y.x).map(q => q.t).join(' ');
      const nums = d => { const s = []; for (const q of d) { const v = q.t.replace(/[^0-9]/g, ''), n = Math.round((q.x + q.w / 2 - a.x0) / p); if (v.length === 2 && n >= 0 && n < 6) s[n] = +v; } return s; }, sy = a.y + a.h * .6, sh = p * .95;
      const C1 = strip(big, l, sy, wide, sh, 64), k1 = 64 / sh, D = wordsOf(await line(C1, '0123456789')).map(q => ({ ...q, x: (q.x - 20) / k1 + l, w: q.w / k1 })), s2 = nums(D), s1 = nums(near(l, sy, l + wide, sy + sh)), stats = [0, 1, 2, 3, 4, 5].map(n => s2[n] || s1[n]);
      let rating = near(l - p * .4, a.y - p * 6.6, a.x0 + p * 1.6, a.y - p * 3.6).map(q => +q.t.replace(/[^0-9]/g, '')).find(v => v >= 45 && v <= 99);
      let R = rank(cards, name, stats, rating);
      for (const flip of [false, true]) { if (R[0][2] > .8 && R[0][0] > 7) break; const t = (await line(strip(big, l, top - p * 1.05, wide, p * 1.05, 72, flip))).text, r = rank(cards, t, stats, rating); if (r[0][0] > R[0][0]) R = r; }
      if (a.ghost && !(R[0][3] >= 4 || R[0][2] >= .85 && R[0][0] >= 5.5)) continue;
      const best = R[0], ok = best[2] >= .7 && best[0] >= 4.5 || best[3] >= 5 || best[3] >= 4 && best[2] > .4, rival = R.find(r => r[1].id !== best[1].id && r[1].pid !== best[1].pid), twin = R.find(r => r[1].id !== best[1].id && r[1].pid === best[1].pid && !r[1].holo && best[0] - r[0] < .7);
      out.push({ crop: crop(big, box), id: ok ? best[1].id : null, sure: ok && best[0] >= 6.5 && (!rival || best[0] - rival[0] > 1.5) && !twin, opts: options(cards, best, R, ok) }); }
    if (!A.length) { // a plain list of names, without full cards
      const rows = []; for (const q of all.filter(q => /[a-zA-Z]{2}/.test(q.t)).sort((a, b) => a.x - b.x)) { const r = rows.find(r => Math.abs(r.y - q.y - q.h / 2) < r.h * .5 && q.x - r.x1 < r.h * 1.3 && q.x >= r.x1 - r.h * .3); if (r) { r.t += ' ' + q.t; r.x1 = q.x + q.w; r.h = Math.max(r.h, q.h); } else rows.push({ t: q.t, x: q.x, x1: q.x + q.w, y: q.y + q.h / 2, h: q.h }); }
      const N = all.filter(q => /^\d\d$/.test(q.t) && +q.t > 44); for (const r of rows.sort((a, b) => a.y - b.y || a.x - b.x)) { if (plain(r.t).length < 4) continue; const cx = (r.x + r.x1) / 2, n = N.map(q => [Math.hypot(q.x - cx, (q.y - r.y) * 1.3), q]).sort((a, b) => a[0] - b[0])[0], rating = n && n[0] < r.h * 9 ? +n[1].t : 0;
        const R = rank(cards, r.t, null, rating), b = R[0]; if (b[2] < .86 || out.some(o => o.id === b[1].id)) continue; out.push({ crop: crop(big, [r.x - r.h * 6, r.y - r.h * 4, r.x1 - r.x + r.h * 12, r.h * 8]), id: b[1].id, sure: false, opts: options(cards, b, R, true) }); } }
    return out; }
  const options = (cards, best, R, ok) => [...new Set([...(ok ? [best[1], ...cards.filter(c => c.pid === best[1].pid).sort((a, b) => a.holo - b.holo || b.rating - a.rating)] : []), ...R.slice(0, 5).map(r => r[1])].map(c => c.id))];
  function crop(src, [x, y, w, h]) { const k = Math.min(1, 220 / w), c = canvas(w * k, h * k); c.getContext('2d').drawImage(src, x, y, w, h, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .8); }
  window.CardReader = { read };
})();
