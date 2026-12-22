{
const GR = ['D','C','B','A','S'], $ = s => document.querySelector(s), main = $('#main');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';'), fmt = n => Math.round(n).toLocaleString('en-US');
const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const EA = 'https://www.ea.com/ea-sports-fc/ultimate-team/web-app/content/27A3C9F1-6B2E-4D7A-8C1F-2E9B5A4D6C7E/2027/fut/items/images/mobile/';
let D, W, by = new Map(), setOf = new Map(), own = {}, list = {}, memo = {}, aim = {}, note = '', ref = null, ready = false, box = '';
let f = { q: '', grp: '', sort: 'name', cq: '', sq: '', only: false };
try { own = JSON.parse(localStorage.gOwn || '{}'); list = JSON.parse(localStorage.gList || '{}'); } catch {}
const keep = () => { try { localStorage.gOwn = JSON.stringify(own); localStorage.gList = JSON.stringify(list); } catch {} };
let writing = false, again = false;
async function save() { keep(); if (!ref || !ready) return; if (writing) { again = true; return; } writing = true;
  try { await ref.set({ own: { ...own }, list: { ...list } }); note = ''; } catch { note = 'Your last change is saved in this browser but has not synced.'; }
  writing = false; stamp(); if (again) { again = false; save(); } }

/* ---- plans, worked out in the background ---- */
const queue = []; let busy = null;
const ownedIn = s => s.cards.filter(i => own[i]);
const keyOf = s => { const l = ownedIn(s); return l.map(i => i + own[i]).join(); };
function want(s, first) { const key = keyOf(s); if (memo[s.id]?.key === key || busy === s.id + key) return; const i = queue.indexOf(s.id); if (i >= 0) queue.splice(i, 1); first ? queue.unshift(s.id) : queue.push(s.id); pump(); }
function pump() { if (busy || !queue.length) return; const s = setOf.get(queue.shift()), key = keyOf(s); if (memo[s.id]?.key === key) return pump(); busy = s.id + key;
  const mine = {}; for (const i of ownedIn(s)) mine[i] = own[i]; W.postMessage({ id: s.id, key, own: mine }); }
const fresh = s => memo[s.id]?.key === keyOf(s) ? memo[s.id].r : null;
function brief(s) { const r = fresh(s); if (r) { const g = list[s.id] && r.plans[list[s.id]] ? list[s.id] : r.best, p = r.plans[g]; return { best: r.best, cost: p ? p.cost : null, have: p ? p.team.filter(i => own[i]).length : ownedIn(s).length, short: r.short }; }
  const n = ownedIn(s).length; if (n || list[s.id]) { want(s); return { best: D.base[s.id].best, wait: true, have: Math.min(n, s.size) }; } return { ...D.base[s.id], have: 0 }; }

/* ---- stickers ---- */
// The real card: EA's own background, photo and badges, loaded by the viewer's browser, laid out on EA's 144 x 200 grid.
function realCard(c) { const R = ALBUM.rarities?.[c.rar]; if (!R) return ''; const lv = c.rating >= 75 ? 3 : c.rating >= 65 ? 2 : 1, col = R.colors[R.levels ? (lv - 1) * 3 : 0] ?? 0;
  const at = (x, y, w, h) => `left:${x / 1.44}%;top:${y / 2}%;width:${w / 1.44}%;${h ? `height:${h / 2}%` : ''}`, im = (p, st, more = '') => `<img loading="lazy" alt="" style="${st}" src="${EA + p}.png" data-img${more}>`;
  const L = c.pos[0] === 'GK' ? ['DIV', 'HAN', 'KIC', 'REF', 'SPD', 'POS'] : ['PAC', 'SHO', 'PAS', 'DRI', 'DEF', 'PHY'], X = [21.2, 39.6, 58.8, 76.5, 92.9, 110.4], n = [...c.name].length, face = 'portraits/' + +c.pid;
  const photo = c.id >= 0x1000000 ? `<img loading="lazy" alt="" style="${at(0, 0, 144, 200)}" src="https://futadvisor.gg/api/cards/${+c.id}/foto-dinamica.png" data-face="${EA + face}.png">` : im(face, at(36, 32, 95, 95));
  return `<div class="real${c.holo ? ' foil' : ''}" style="color:#${col.toString(16).padStart(6, '0')}"><img loading="lazy" alt="" style="${at(0, 0, 144, 200)}" src="${EA}../backgrounds/itemBGs/${R.guid}/cards_bg_e_1_${+c.rar}_${R.levels ? lv : 0}.png" data-bg>${photo}<span style="${at(14.4, 44, 35)};--s:23">${esc(c.rating)}</span><span style="${at(14.4, 66, 35)};--s:11">${esc(c.pos[0])}</span><span style="${at(6, 126, 132)};--s:${(13.8 * (n <= 12 ? 1 : Math.max(.7, 12 / n))).toFixed(1)}">${esc(c.name)}</span>${c.stats?.[0] != null ? L.map((l, i) => `<span class="lb" style="${at(X[i] - 3, 143, 18)};--s:7.6">${l}</span><span style="${at(X[i] - 3, 150.5, 18)};--s:11.2">${esc(c.stats[i])}</span>`).join('') : ''}${im('flags/dark/' + +c.nation, at(40, 165, 14, 9))}${im('leagues/light/' + +c.league, at(65, 163, 14, 14))}${im('clubs/light/' + +c.club, at(85, 163, 14, 14))}</div>`; }
function sticker(c, why) { const real = ALBUM.faces && realCard(c); const o = own[c.id], kind = c.holo ? 'holo' : c.rar > 1 ? 'special' : c.tier;
  const im = (cls, p) => `<img class="${cls}" loading="lazy" alt="" src="${EA + p}.png" data-img>`;
  return `<div class="st ${o === 'fo' ? 'fo' : o ? '' : 'need'}">${real || `<div class="card ${kind}">${ALBUM.faces ? im('face', 'portraits/' + +c.pid) + im('bd', 'clubs/light/' + +c.club) + im('bd', 'flags/dark/' + +c.nation) : ''}<span class="num r">${esc(c.rating)}<small>${esc(c.pos[0])}</small></span><span class="num ini">${ALBUM.faces ? '' : esc(c.name.replace(/^.*\. /, '').split(' ').map(x => x[0]).slice(0, 2).join(''))}</span><span class="num nm">${esc(c.name)}</span><span class="cl">${esc(c.clubName || c.version)}</span></div>`}<b>${esc(c.name)} ${esc(c.rating)}</b><span class="mut">${esc(c.version)}${c.holo ? ', holographic' : ''}<br>${o === 'fo' ? 'First owner' : o ? 'Bought' : c.price == null ? 'Not on the market' : fmt(c.price) + ' coins'} · ${fmt(c.score)} pts</span>${why || ''}<select data-own="${+c.id}" aria-label="Do you have ${esc(c.name)} ${esc(c.rating)} ${esc(c.version)}?"><option value="">Don't have</option><option value="own"${o === 'own' ? ' selected' : ''}>Bought</option><option value="fo"${o === 'fo' ? ' selected' : ''}>First owner</option></select></div>`; }
addEventListener('error', e => { const t = e.target, b = t.dataset; if (b?.face) { t.style.cssText = 'left:25%;top:16%;width:65.97%;height:47.5%'; t.src = b.face; delete b.face; b.img = ''; return; } if (b?.bg != null) { t.parentNode.classList.add('nobg'); t.remove(); return; } if (e.target.dataset?.img != null) e.target.remove(); }, true);
function stamp() { if (!D) return; const d = new Date(D.meta.updated); $('#stamp').textContent = `${D.sets.length} sets, ${fmt(D.cards.length)} cards. Console prices from ${D.meta.source}, ${d.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}. ${note}`; }

/* ---- pages ---- */
function sets() { const q = plain(f.q), L = D.sets.filter(s => (!f.grp || s.group === f.grp) && s.key.includes(q)).map(s => ({ s, b: brief(s) }));
  const cost = x => x.b.cost ?? 1e15;
  L.sort(f.sort === 'cost' ? (a, b) => cost(a) - cost(b) : f.sort === 'have' ? (a, b) => b.b.have - a.b.have || cost(a) - cost(b) : (a, b) => a.s.name.localeCompare(b.s.name));
  $('#list').innerHTML = L.map(({ s, b }) => `<button class="set" data-set="${esc(s.id)}"><h3>${esc(s.name)}</h3><span class="num g">${b.best || '–'}</span><small>${b.have} of ${s.size} stuck in</small><small>${b.wait ? 'Updating…' : b.cost == null ? (b.short ? `${b.short} cards not on the market` : 'No grade reachable yet') : b.cost ? fmt(b.cost) + ' coins to finish' : 'Ready to submit'}</small><span class="meter"><i style="width:${b.have / s.size * 100}%"></i></span></button>`).join('') || '<p>No sets match that search.</p>'; }
function viewSets() { const grp = [...new Set(D.sets.map(s => s.group))].sort();
  main.innerHTML = `<div class="bar"><input id="q" type="search" placeholder="Find a set" aria-label="Find a set" value="${esc(f.q)}"><select id="grp" aria-label="Group"><option value="">All groups</option>${grp.map(g => `<option${g === f.grp ? ' selected' : ''}>${esc(g)}</option>`).join('')}</select><select id="sort" aria-label="Sort"><option value="name">Sort by name</option><option value="cost"${f.sort === 'cost' ? ' selected' : ''}>Cheapest first</option><option value="have"${f.sort === 'have' ? ' selected' : ''}>Most cards owned</option></select></div><p class="mut" style="margin-bottom:14px">The letter is the highest grade you can reach today with your cards plus the transfer market.</p><div class="sets" id="list"></div>`; sets(); }
function fits(s) { const r = fresh(s), g = grade(s, r), used = new Set(g ? r.plans[g].team : []), q = plain(f.sq);
  const L = s.cards.filter(i => !used.has(i)).map(i => by.get(i)).filter(c => c.key.includes(q)).sort((a, b) => !!own[b.id] - !!own[a.id] || b.score - a.score);
  $('#fits').innerHTML = L.slice(0, 60).map(c => sticker(c)).join('') || '<p>No other cards match.</p>'; $('#fn').textContent = L.length > 60 ? `Showing 60 of ${fmt(L.length)}. Search to find the rest.` : ''; }
const grade = (s, r) => r && [aim[s.id], list[s.id], r.best].find(g => g && r.plans[g]) || null;
function viewSet(s) { const r = fresh(s); if (!r) want(s, true);
  const g = grade(s, r), p = g && r.plans[g];
  let h = `<button data-go="sets">All sets</button><div class="top"><h2 style="font-size:40px">${esc(s.name)}</h2><p class="mut">${esc(s.rule)} ${s.tokens ? fmt(GR.reduce((a, x) => a + (s.tokens[x] || 0), 0)) + ' tokens in all.' : ''}</p></div>
  <div class="ladder">${GR.map(x => `<button data-goal="${x}" aria-pressed="${x === g}" ${r?.plans[x] ? '' : 'disabled'}><span class="num">${x}</span><small>${s.grades[x] != null ? fmt(s.grades[x]) : '–'}</small></button>`).join('')}</div>`;
  if (!r) h += '<p class="msg">Working out your best line-up…</p>';
  else { let t = r.short ? `${r.short} more eligible cards are needed, and they aren't on the market. You'd have to earn or pack them.` : `Highest grade for you now: <b>${r.best || 'none'}</b>.`;
    if (r.extra) t += ` Pack ${r.extra} more of its line-up yourself, as first owner, and it becomes ${r.next}.`;
    if (s.top && s.top !== 'S') t += ` This set tops out at ${s.top} for now, even with first owners.`;
    h += `<p class="msg">${t}</p>`; }
  if (p) { const T = p.team.map(i => by.get(i)), buy = T.filter(c => !own[c.id]);
    h += `<div class="top"><div><span class="num">${fmt(p.cost)}</span><p class="mut">coins to buy ${buy.length} cards</p></div><div><span class="num">${fmt(p.total)}</span><p class="mut">points: ${fmt(p.base)} base + ${fmt(p.bonus)} bonus</p></div><button class="${list[s.id] === g ? '' : 'pri'}" data-list="${g}">${list[s.id] === g ? 'Remove from shopping list' : 'Add to shopping list'}</button></div><div class="sum mut">${p.tags.map(t => `<span>${esc(t.name)} ×${t.n}: +${t.pct}%</span>`).join('')}</div>${p.tight ? '<p class="mut" style="margin-bottom:12px">This only just clears the grade. Check the score in the game before you buy the last card.</p>' : ''}<h2>Your grade ${g} page</h2><div class="album">${T.sort((a, b) => !!own[b.id] - !!own[a.id] || b.score - a.score).map(c => sticker(c)).join('')}</div>`; }
  main.innerHTML = h + `<h2>Other cards that fit</h2><div class="bar" style="margin-top:12px"><input id="sq" type="search" placeholder="Find a player in this set" aria-label="Find a player in this set" value="${esc(f.sq)}"></div><div class="album" id="fits"></div><p class="mut" id="fn"></p>`; fits(s); }
const found = () => { const q = plain(f.cq); return D.ranked.filter(c => (!f.only || own[c.id]) && c.key.includes(q)); };
function cards() { const L = found(); $('#cn').textContent = `${fmt(L.length)} cards${L.length > 60 ? ', showing the top 60' : ''}`; $('#cl').innerHTML = L.slice(0, 60).map(c => sticker(c)).join('') || '<p>Search for a player and mark the cards you have.</p>'; }
function viewCards() { const v = Object.values(own), n = v.filter(x => x === 'fo').length;
  main.innerHTML = `<div class="top"><div><span class="num">${n}</span><p class="mut">first owner</p></div><div><span class="num">${v.length - n}</span><p class="mut">bought</p></div></div><div class="bar"><input id="cq" type="search" placeholder="Player, club or version" aria-label="Find a card" value="${esc(f.cq)}"><button id="only" aria-pressed="${f.only}">${f.only ? 'Show all cards' : 'Show only mine'}</button></div><p class="mut" id="cn"></p><div class="album" id="cl"></div>
  <h2>Move your cards</h2><p class="mut" style="margin:6px 0 10px">Copy this code to back up your marks, or paste one here to load them into this copy of the album.</p><textarea id="code" rows="3" aria-label="Backup code">${esc(box || JSON.stringify({ own, list }))}</textarea><div class="tools" style="margin-top:10px"><button id="copy">Copy code</button><button id="load">Load code</button><span class="mut" id="said"></span></div>`; cards(); }
function viewBuy() { const m = new Map(), wait = []; for (const i in list) { const s = setOf.get(i); if (!s) continue; const r = fresh(s); if (!r) { want(s, true); wait.push(s); continue; } const p = r.plans[r.plans[list[i]] ? list[i] : r.best]; if (p) for (const c of p.team) if (!own[c]) (m.get(c) || m.set(c, []).get(c)).push(s.name); }
  const L = [...m].map(([i, n]) => [by.get(i), n]).sort((a, b) => b[0].price - a[0].price), t = L.reduce((a, x) => a + x[0].price, 0);
  main.innerHTML = (wait.length ? `<p class="msg">Working out ${wait.length} more sets…</p>` : '') + (L.length ? `<div class="top"><div><span class="num">${fmt(t)}</span><p class="mut">coins for ${L.length} cards</p></div></div><p class="mut">A card counts for the Gallery even after you sell it, so buy one, place it, and sell it on. Marked cards leave this list.</p><div class="album">${L.map(([c, n]) => sticker(c, `<span class="mut">For ${esc(n.join(', '))}</span>`)).join('')}</div>` : wait.length ? '' : `<h2>Nothing to buy</h2><p>Open a set, pick the grade you want and add it to your shopping list. The cards you're missing land here.</p>`); }
const here = () => { const h = location.hash.slice(1); return h || 'sets'; };
function draw() { if (!D) return; const h = here(), s = setOf.get(h);
  for (const n of ['sets', 'cards', 'buy']) (h === n || s && n === 'sets') ? $('#n-' + n).setAttribute('aria-current', 'page') : $('#n-' + n).removeAttribute('aria-current');
  s ? viewSet(s) : h === 'cards' ? viewCards() : h === 'buy' ? viewBuy() : viewSets(); }
const still = fn => { const y = scrollY, a = document.activeElement, id = a?.id, o = a?.dataset?.own, sel = a?.selectionStart; fn(); scrollTo(0, y); const e = id ? document.getElementById(id) : o ? $(`[data-own="${o}"]`) : null; if (e) { e.focus({ preventScroll: true }); try { if (sel != null) e.setSelectionRange(sel, sel); } catch {} } };

/* ---- events ---- */
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !D) return; const s = setOf.get(here());
  if (b.id.startsWith('n-')) location.hash = b.id.slice(2); else if (b.dataset.set) { f.sq = ''; location.hash = b.dataset.set; } else if (b.dataset.go) location.hash = b.dataset.go;
  else if (b.dataset.goal) { aim[s.id] = b.dataset.goal; if (list[s.id]) { list[s.id] = b.dataset.goal; save(); } still(draw); }
  else if (b.dataset.list) { list[s.id] === b.dataset.list ? delete list[s.id] : list[s.id] = b.dataset.list; save(); still(draw); }
  else if (b.id === 'only') { f.only = !f.only; viewCards(); }
  else if (b.id === 'copy') navigator.clipboard.writeText($('#code').value).then(() => $('#said').textContent = 'Copied.', () => { $('#code').select(); $('#said').textContent = 'Press copy on your keyboard.'; });
  else if (b.id === 'load') { try { const d = JSON.parse($('#code').value), o = {}, l = {}; for (const i in d.own) if (by.has(+i) && ['own', 'fo'].includes(d.own[i])) o[i] = d.own[i]; for (const i in d.list || {}) if (setOf.has(i) && GR.includes(d.list[i])) l[i] = d.list[i]; own = o; list = l; box = ''; save(); viewCards(); $('#said').textContent = `Loaded ${Object.keys(o).length} cards.`; } catch { $('#said').textContent = "That isn't an album code. Copy the whole code and try again."; } } });
document.addEventListener('input', e => { const t = e.target; if (t.id === 'q') { f.q = t.value; sets(); } if (t.id === 'cq') { f.cq = t.value; cards(); } if (t.id === 'sq') { f.sq = t.value; fits(setOf.get(here())); } if (t.id === 'code') box = t.value; });
document.addEventListener('change', e => { const t = e.target; if (t.id === 'grp') { f.grp = t.value; sets(); } if (t.id === 'sort') { f.sort = t.value; sets(); }
  if (t.dataset.own != null) { const id = t.dataset.own; t.value ? own[id] = t.value : delete own[id]; save(); const s = setOf.get(here());
    if (s) { want(s, true); t.closest('.st').outerHTML = sticker(by.get(+id)); } else still(draw); } });
addEventListener('hashchange', () => { draw(); scrollTo(0, 0); });
addEventListener('claude:export', e => { if (D && here() === 'cards') e.detail.setRows('#cl', found().map(c => ({ Player: c.name, Rating: String(c.rating), Version: c.version, Club: c.clubName, Price: c.price == null ? 'Not on the market' : fmt(c.price), Have: own[c.id] === 'fo' ? 'First owner' : own[c.id] ? 'Bought' : 'No' }))); });
window.claude?.hot?.snapshot?.(() => ({ f, aim, box }));

async function start(old) { if (old?.f) { f = { ...f, ...old.f }; aim = old.aim || {}; box = old.box || ''; }
  try { D = await ALBUM.load(); } catch { $('#stamp').textContent = 'The card list did not load. Refresh to try again.'; return; }
  for (const c of D.cards) { c.key = plain(c.name + ' ' + c.clubName + ' ' + c.version + (c.holo ? ' holographic' : '')); by.set(c.id, c); } for (const s of D.sets) { s.key = plain(s.name); setOf.set(s.id, s); }
  D.ranked = D.cards.slice().sort((a, b) => b.rating - a.rating || b.score - a.score);
  W = ALBUM.worker(); W.postMessage({ cards: D.cards, sets: D.sets, tags: D.tags });
  W.onmessage = ({ data: m }) => { memo[m.id] = { key: m.key, r: m.r }; busy = null; pump(); const h = here(); if (h === m.id || h === 'buy') still(draw); else if (h === 'sets') { if (!queue.length || queue.length % 8 === 0) sets(); } };
  stamp(); draw();
  try { if (!window.claude?.use) return; const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]), id = user && await user.id(); if (!db || !id) { note = 'Your marks are saved in this browser only.'; stamp(); return; }
    ref = db.doc('data/users/' + id + '/album');
    ref.onSnapshot(s => { if (writing || again) return; if (s.exists) { const d = s.data(); if (JSON.stringify([own, list]) !== JSON.stringify([d.own, d.list])) { own = { ...d.own }; list = { ...d.list }; keep(); still(draw); } if (!s.metadata?.fromCache) ready = true; } else if (!s.metadata?.fromCache) { const first = !ready; ready = true; if (first && Object.keys(own).length) save(); } }, () => { note = 'Sync is not available, so your marks are saved in this browser only.'; stamp(); });
  } catch { note = 'Your marks are saved in this browser only.'; stamp(); } }
window.claude?.hot?.ready ? claude.hot.ready(start) : start(window.claude?.hot?.data);
}
