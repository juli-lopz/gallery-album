{
const GR = ['D','C','B','A','S'], $ = s => document.querySelector(s), main = $('#main');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';'), fmt = n => Math.round(n).toLocaleString('en-US');
const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const EA = 'https://www.ea.com/ea-sports-fc/ultimate-team/web-app/content/27A3C9F1-6B2E-4D7A-8C1F-2E9B5A4D6C7E/2027/fut/items/images/mobile/';
let D, W, by = new Map(), setOf = new Map(), own = {}, list = {}, memo = {}, aim = {}, note = '', ref = null, ready = false, box = '';
let f = { q: '', grp: '', sort: 'name', cq: '', sq: '', only: false, names: '', find: '', team: '', as: 'fo' };
let found1 = null, chk = null;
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
function sticker(c, why, pick) { const real = ALBUM.faces && realCard(c); const o = own[c.id], kind = c.holo ? 'holo' : c.rar > 1 ? 'special' : c.tier;
  const im = (cls, p) => `<img class="${cls}" loading="lazy" alt="" src="${EA + p}.png" data-img>`;
  return `<div class="st ${o === 'fo' ? 'fo' : o || pick ? '' : 'need'}">${real || `<div class="card ${kind}">${ALBUM.faces ? im('face', 'portraits/' + +c.pid) + im('bd', 'clubs/light/' + +c.club) + im('bd', 'flags/dark/' + +c.nation) : ''}<span class="num r">${esc(c.rating)}<small>${esc(c.pos[0])}</small></span><span class="num ini">${ALBUM.faces ? '' : esc(c.name.replace(/^.*\. /, '').split(' ').map(x => x[0]).slice(0, 2).join(''))}</span><span class="num nm">${esc(c.name)}</span><span class="cl">${esc(c.clubName || c.version)}</span></div>`}<b>${esc(c.name)} ${esc(c.rating)}</b><span class="mut">${esc(c.version)}${c.holo ? ', holographic' : ''}<br>${o === 'fo' ? 'First owner' : o ? 'Bought' : c.price == null ? 'Not on the market' : fmt(c.price) + ' coins'} · ${fmt(c.score)} pts</span>${why || ''}${pick ? `<div class="two"><button data-add="fo" data-id="${+c.id}" aria-pressed="${o === 'fo'}">First owner</button><button data-add="own" data-id="${+c.id}" aria-pressed="${o === 'own'}">Bought</button></div>` : `<select data-own="${+c.id}" aria-label="Do you have ${esc(c.name)} ${esc(c.rating)} ${esc(c.version)}?"><option value="">Don't have</option><option value="own"${o === 'own' ? ' selected' : ''}>Bought</option><option value="fo"${o === 'fo' ? ' selected' : ''}>First owner</option></select>`}</div>`; }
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

/* ---- check a team: read typed names, mark them, grade them ---- */
const words = s => plain(s).replace(/[^a-z0-9 ]/g, ' ').split(' ').filter(Boolean);
function near(a, b) { if (Math.abs(a.length - b.length) > 1 || a.length < 5) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; let x = a.length, y = b.length; while (x > i && y > i && a[x - 1] === b[y - 1]) { x--; y--; } return x - i <= 1 && y - i <= 1; }
function fit(q, c) { const n = c.words; if (q.join(' ') === n.join(' ')) return 100; if (n.length && n.every(w => q.includes(w))) return 80 + n.length; if (q.every(w => n.includes(w))) return 75;
  if (q.every(w => n.some(x => x.startsWith(w) && w.length > 2))) return 60; if (n.some(x => q.some(w => near(w, x)))) return 40; return 0; }
function readLine(line) { let as = null, t = ' ' + plain(line) + ' '; const take = re => { const m = t.match(re); if (m) t = t.replace(re, ' '); return !!m; };
  if (take(/\b(bought|market|not first owner)\b/)) as = 'own'; if (take(/\b(first owner|fo|packed)\b/)) as = as || 'fo';
  const holo = take(/\b(holographic|holo)\b/), r = t.match(/\b([4-9]\d)\b/); if (r) t = t.replace(r[0], ' '); const ver = [['totw', 3], ['team of the week', 3], ['icon', 12], ['hero', 72]].find(v => take(new RegExp('\\b' + v[0] + '\\b')));
  return { line: line.trim(), q: words(t), as, holo, rating: r ? +r[1] : null, rar: ver ? ver[1] : null }; }
function options(l, pool) { if (!l.q.length) return []; let L = pool.map(c => [fit(l.q, c), c]).filter(x => x[0]); if (!L.length) return []; const top = Math.max(...L.map(x => x[0])); L = L.filter(x => x[0] >= Math.min(top, 75) && (top < 75 || x[0] >= 75));
  const w = ([f, c]) => f * 10 + (l.rating ? (c.rating === l.rating ? 500 : 0) : 0) + (l.rar ? (c.rar === l.rar ? 400 : 0) : c.rar === 0 ? 60 : 0) + (c.holo === l.holo ? 40 : 0) - (l.rating || l.rar ? 0 : c.rating / 10); return L.sort((a, b) => w(b) - w(a)).slice(0, 40).map(x => x[1]); }
function readNames() { const L = f.names.split(/[\n,;]+/).filter(x => x.trim()).map(readLine); let s = setOf.get(f.team);
  if (!s && L.length) { const n = new Map(); for (const l of L) { const clubs = new Set(options(l, D.cards).map(c => c.club)); for (const x of D.sets) if (x.clubs && [...x.clubs].some(k => clubs.has(k))) n.set(x, (n.get(x) || 0) + 1); } s = [...n].sort((a, b) => b[1] - a[1])[0]?.[0]; }
  if (!s) return { none: true, L }; const pool = s.cards.map(i => by.get(i)), used = new Set();
  for (const l of L) { l.opts = options(l, pool); const c = l.opts.find(c => !used.has(c.id)); l.id = c?.id; if (c) used.add(c.id); l.unsure = c && (new Set(l.opts.filter(o => fit(l.q, o) === fit(l.q, c)).map(o => o.pid)).size > 1 || fit(l.q, c) < 60); }
  return { s: s.id, L }; }
const label = c => `${c.name} ${c.rating} ${c.version}${c.holo ? ' holo' : ''}`;
function ask(s) { const mine = {}; for (const i of ownedIn(s)) mine[i] = own[i]; W.postMessage({ check: true, id: s.id, key: keyOf(s), own: mine }); }
const nm = i => { const c = by.get(i); return `${esc(c.name)} ${esc(c.rating)}${c.rar ? ' ' + esc(c.version) : ''}${c.holo ? ' holo' : ''}`; };
function result(s, k, r) { const T = GR.slice(GR.indexOf(k.now) + 1).filter(g => s.grades[g] != null), next = T[0], rows = T.filter((g, i) => !(r.plans[g] && r.plans[T[i + 1]] && r.plans[T[i + 1]].cost <= r.plans[g].cost)).filter(g => !k.fill?.grade || !(r.plans[g] ? GR.indexOf(g) <= GR.indexOf(k.fill.grade) && r.plans[g].cost >= k.fill.cost : GR.indexOf(g) <= GR.indexOf(k.fill.grade)));
  const F = k.fill, plus = F && GR.indexOf(F.packed) > GR.indexOf(F.grade) ? ` If you pack ${F.n === 1 ? 'it' : 'them'} yourself instead of buying, you get ${F.packed}.` : '';
  let h = F ? `<h2>${esc(s.name)}</h2><div class="big"><span class="num">${F.grade || '–'}</span><div><h3>${F.grade ? `Add ${F.n === 1 ? 'this card' : `these ${F.n} cards`} to get grade ${F.grade}` : `Buying ${F.n} more cards doesn't reach a grade yet`}</h3><p>You have ${k.have} of ${s.size}, ${k.fo} first owner. Adding ${F.n === 1 ? 'one card' : F.n + ' cards'} for ${fmt(F.cost)} coins brings you to ${fmt(F.total)} points.</p><p class="mut">${F.next ? `${F.grade ? `${F.grade} is the highest you can reach by keeping all your cards and buying the rest.` : ''} ${F.next} needs ${fmt(F.gap)} more points.${plus}` : 'That is the top grade.'}${F.tight ? ' This only just clears the grade, so check the score in the game before you buy the last card.' : ''}</p></div></div>
  <h2>${F.n === 1 ? 'The card to get' : `The ${F.n} cards to get`}</h2><div class="album">${F.picks.map((i, x) => sticker(by.get(i), F.alts[x].length ? `<span class="mut"><b>Or:</b> ${F.alts[x].map(y => `${nm(y)} (${fmt(by.get(y).price)})`).join(', ')}</span>` : '')).join('')}</div>${F.n > 1 && F.alts.some(x => x.length) ? '<p class="mut" style="margin:-16px 0 28px">Each "Or" swaps one card and keeps the grade. Swap one at a time, then check again.</p>' : ''}`
  : `<h2>${esc(s.name)}</h2><div class="big"><span class="num">${k.now || '–'}</span><div><h3>${k.full ? k.now ? `Your cards make grade ${k.now} today` : 'Your cards fill the set but miss grade D' : `You have ${k.have} of ${s.size} cards`}</h3><p>${fmt(k.total)} points: ${fmt(k.base)} from the cards and ${fmt(k.bonus)} from bonuses.${k.full && next ? ` ${next} needs ${fmt(s.grades[next] - k.total)} more.` : ''}${k.full ? '' : ' The set gets a grade once it is full.'}</p><p class="mut">${k.fo} first owner. ${k.fo < 5 ? `${5 - k.fo} more would add 150% to all their scores.` : k.fo < 10 && s.size >= 10 ? `${10 - k.fo} more would lift their bonus from 150% to 300%.` : k.fo < 20 && s.size >= 20 ? `${20 - k.fo} more would lift their bonus from 300% to 500%.` : 'That is the biggest first owner bonus this set allows.'}</p></div></div>`;
  if (T.length && (rows.length || !F)) h += `<h2>${F ? 'Other ways to each grade' : k.now === 'A' ? 'How to reach S' : 'Your road to S'}</h2>${F ? '<p class="mut">These can leave out some of your cards when that is cheaper or scores more.</p>' : ''}<ul class="rows">${rows.map(g => { const p = r.plans[g], buy = p && p.team.filter(i => !own[i]);
    return p ? `<li><span><b>Grade ${g}</b><br>${buy.length ? `Buy ${buy.length}: ${buy.slice(0, 4).map(nm).join(', ')}${buy.length > 4 ? ` and ${buy.length - 4} more` : ''}` : 'You already have the cards for this'}</span><span class="num" style="font-size:26px">${fmt(p.cost)} coins</span><button data-see="${g}">See the cards</button></li>`
      : `<li><span><b>Grade ${g}</b><br>${k.pack[g] ? `Buying alone won't get you there. Fill the strongest line-up, then pack or earn ${k.pack[g].length} of its cards yourself as first owner. Best ones: ${k.pack[g].slice(0, 6).map(nm).join(', ')}.` : s.top && GR.indexOf(s.top) < GR.indexOf(g) ? `Not possible yet. ${s.top} is the highest grade this team can reach right now.` : "Can't be bought with today's market. You need more first owner cards."}</span></li>`; }).join('')}</ul>`;
  else if (!T.length) h += '<p class="msg">That is the top grade. This team is finished.</p>';
  if (k.tips.length && T.length) h += `<h2>Best single upgrades</h2><p class="mut">One card in, one card out, using what you already have.</p><ul class="rows">${k.tips.map(t => `<li><span><b>${nm(t.in)}</b><br>in for ${nm(t.out)}</span><span>+${fmt(t.gain)} points${t.grade !== k.now ? `, takes you to <b>${t.grade}</b>` : ''}</span><span class="num" style="font-size:22px">${fmt(t.cost)} coins</span></li>`).join('')}</ul>`;
  return h; }
const clubSet = c => D.sets.find(s => s.clubs && s.clubs.has(c.club) && s.cards.includes(c.id));
function hits() { const q = words(f.find || ''), box = $('#hits'), say = $('#hn'); if (!box) return; if (q.join('').length < 2) { box.innerHTML = ''; say.textContent = ''; return; }
  const s = setOf.get(f.team), pool = s ? s.cards.map(i => by.get(i)) : D.cards; nums = q.filter(w => /^\d\d$/.test(w)), w1 = q.filter(w => !nums.includes(w));
  if (!w1.length) { box.innerHTML = ''; say.textContent = ''; return; }
  let L = pool.map(c => [Math.max(fit(w1, c), w1.every(w => c.words.some(x => x.startsWith(w))) ? 60 : 0), c]).filter(x => x[0]); if (nums.length && L.some(x => nums.includes(String(x[1].rating)))) L = L.filter(x => nums.includes(String(x[1].rating)));
  const top = L.reduce((m, x) => Math.max(m, x[0]), 0); if (top >= 60) L = L.filter(x => x[0] >= 60);
  const best = new Map(); for (const [n, c] of L) { const b = best.get(c.pid) || [0, 0]; best.set(c.pid, [Math.max(b[0], n), Math.max(b[1], c.rating)]); }
  L.sort(([, x], [, y]) => { const p = best.get(x.pid), r = best.get(y.pid); return r[0] - p[0] || r[1] - p[1] || x.pid - y.pid || x.holo - y.holo || y.rating - x.rating; });
  const n = L.length; box.innerHTML = L.slice(0, 24).map(x => sticker(x[1], '', true)).join('');
  say.textContent = n ? `${top < 60 ? 'No exact match. Did you mean one of these? ' : ''}${n > 24 ? `Showing 24 of ${n} cards. Type more of the name to narrow it down.` : `${n} ${n === 1 ? 'card' : 'cards'}. Tap how you got the one you have.`}` : `No player found${s ? ` in ${s.name}. Set Team to "Any team" to search everyone` : ''}. Check the spelling.`; }
function picked() { const box = $('#picked'); if (!box) return; const s = chk && setOf.get(chk.id), L = s ? ownedIn(s).map(i => by.get(i)).sort((x, y) => y.score - x.score) : [];
  box.innerHTML = L.length ? `<h2>${esc(s.name)}: ${L.length} of ${s.size} cards</h2><div class="chips">${L.map(c => `<button data-drop="${+c.id}" aria-label="Remove ${esc(label(c))}">${nm(c.id)}<small>${own[c.id] === 'fo' ? 'First owner' : 'Bought'}</small><span aria-hidden="true">×</span></button>`).join('')}</div>` : ''; }
function answer() { const box = $('#res'); if (!box) return; const s = chk && setOf.get(chk.id); picked(); box.innerHTML = !s || !ownedIn(s).length ? '' : chk.k ? result(s, chk.k, chk.r) : '<p class="msg">Grading your team…</p>'; }
function team(id) { if (chk?.id !== id) chk = { id }; try { localStorage.gTeam = id; } catch {} const s = setOf.get(id); if (ownedIn(s).length) ask(s); answer(); }
function mark(id, v) { const c = by.get(id), say = $('#added'); v ? own[id] = v : delete own[id]; save();
  const pickedSet = setOf.get(f.team), s = pickedSet && pickedSet.cards.includes(id) ? pickedSet : chk && !v && setOf.get(chk.id).cards.includes(id) ? setOf.get(chk.id) : clubSet(c) || (chk && setOf.get(chk.id).cards.includes(id) ? setOf.get(chk.id) : null);
  if (s) team(s.id); if (say) say.textContent = v ? `${label(c)} saved as ${v === 'fo' ? 'first owner' : 'bought'}. ${s ? `${s.name}: ${ownedIn(s).length} of ${s.size} cards.` : 'Pick a team below to grade it.'}` : `${label(c)} removed.`; }
function viewCheck() { const F = found1, groups = [...new Set(D.sets.map(x => x.group))].sort();
  if (!chk) { let t = ''; try { t = localStorage.gTeam || ''; } catch {} const s = setOf.get(t); if (s && ownedIn(s).length) { chk = { id: t }; ask(s); } }
  let h = `<div class="ask"><h2>Which players do you have?</h2><label>Search a player<input id="find" type="search" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search" placeholder="Pedri" value="${esc(f.find || '')}"></label>
  <label>Team<select id="team"><option value="">Any team</option>${groups.map(g => `<optgroup label="${esc(g)}">${D.sets.filter(x => x.group === g).sort((x, y) => x.name.localeCompare(y.name)).map(x => `<option value="${esc(x.id)}"${x.id === f.team ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</optgroup>`).join('')}</select></label></div>
  <p class="mut" id="hn" role="status"></p><p id="added" role="status"></p><div class="album" id="hits"></div>
  <div id="picked"></div><div id="res"></div>
  <details id="paste"${F ? ' open' : ''}><summary>Paste a whole list instead</summary><div class="ask"><label>Your players<textarea id="names" rows="6" autocapitalize="words" placeholder="One per line, like:\nPedri\nRaphinha 88\nGavi bought">${esc(f.names)}</textarea></label><p class="mut">Add the rating if you have a special card. Write "bought" after a player from the market.</p>
  <div class="seg" role="group" aria-label="How you got them"><button data-as="fo" aria-pressed="${f.as === 'fo'}">First owner</button><button data-as="own" aria-pressed="${f.as === 'own'}">Bought</button></div><button class="pri" id="go">Check my team</button></div>`;
  if (F?.none) h += `<p class="msg">${F.L.length ? "I couldn't tell which team these players are from. Pick the team above and check again." : 'Type at least one player first.'}</p>`;
  if (F?.L && !F.none && F.L.length) { const bad = F.L.filter(l => !l.id), un = F.L.filter(l => l.id);
    if (bad.length) h += `<p class="msg">Not found in ${esc(setOf.get(F.s).name)}: ${bad.map(l => esc(l.line)).join(', ')}. Check the spelling, or that they fit this team.</p>`;
    h += `<h3>${un.length} players read. Fix any that are wrong</h3><ul class="rows">${F.L.map((l, i) => l.id ? `<li><span>${esc(l.line)}${l.unsure ? ' <b>(check this one)</b>' : ''}</span><select data-fix="${i}" aria-label="Card for ${esc(l.line)}"><option value="">Not this player</option>${l.opts.map(c => `<option value="${+c.id}"${c.id === l.id ? ' selected' : ''}>${esc(label(c))}</option>`).join('')}</select></li>` : '').join('')}</ul>`; }
  main.innerHTML = h + '</details>'; hits(); answer(); }
function runCheck() { found1 = readNames(); if (found1.none) { viewCheck(); $('#paste .msg')?.scrollIntoView({ block: 'center' }); return; }
  for (const l of found1.L) if (l.id) { l.prev = own[l.id]; own[l.id] = l.as || f.as; } save(); chk = { id: found1.s }; viewCheck(); team(found1.s); $('#picked').scrollIntoView({ block: 'start' }); }
const here = () => { const h = location.hash.slice(1); return h || 'check'; };
function draw() { if (!D) return; const h = here(), s = setOf.get(h);
  for (const n of ['check', 'sets', 'cards', 'buy']) (h === n || s && n === 'sets') ? $('#n-' + n).setAttribute('aria-current', 'page') : $('#n-' + n).removeAttribute('aria-current');
  s ? viewSet(s) : h === 'cards' ? viewCards() : h === 'buy' ? viewBuy() : h === 'sets' ? viewSets() : viewCheck(); }
const still = fn => { const y = scrollY, a = document.activeElement, id = a?.id, o = a?.dataset?.own, sel = a?.selectionStart; fn(); scrollTo(0, y); const e = id ? document.getElementById(id) : o ? $(`[data-own="${o}"]`) : null; if (e) { e.focus({ preventScroll: true }); try { if (sel != null) e.setSelectionRange(sel, sel); } catch {} } };

/* ---- events ---- */
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !D) return; const s = setOf.get(here());
  if (b.id.startsWith('n-')) location.hash = b.id.slice(2); else if (b.dataset.set) { f.sq = ''; location.hash = b.dataset.set; } else if (b.dataset.go) location.hash = b.dataset.go;
  else if (b.dataset.goal) { aim[s.id] = b.dataset.goal; if (list[s.id]) { list[s.id] = b.dataset.goal; save(); } still(draw); }
  else if (b.dataset.list) { list[s.id] === b.dataset.list ? delete list[s.id] : list[s.id] = b.dataset.list; save(); still(draw); }
  else if (b.dataset.add) { const id = +b.dataset.id, v = own[id] === b.dataset.add ? '' : b.dataset.add; mark(id, v); added = true; b.closest('.st').outerHTML = sticker(by.get(id), '', true); $(`[data-id="${id}"][data-add="${b.dataset.add}"]`)?.focus({ preventScroll: true }); }
  else if (b.dataset.drop) { mark(+b.dataset.drop, ''); hits(); }
  else if (b.dataset.as) { f.as = b.dataset.as; document.querySelectorAll('[data-as]').forEach(x => x.setAttribute('aria-pressed', x === b)); }
  else if (b.id === 'go') runCheck();
  else if (b.dataset.see) { aim[chk.id] = b.dataset.see; location.hash = chk.id; }
  else if (b.id === 'only') { f.only = !f.only; viewCards(); }
  else if (b.id === 'copy') navigator.clipboard.writeText($('#code').value).then(() => $('#said').textContent = 'Copied.', () => { $('#code').select(); $('#said').textContent = 'Press copy on your keyboard.'; });
  else if (b.id === 'load') { try { const d = JSON.parse($('#code').value), o = {}, l = {}; for (const i in d.own) if (by.has(+i) && ['own', 'fo'].includes(d.own[i])) o[i] = d.own[i]; for (const i in d.list || {}) if (setOf.has(i) && GR.includes(d.list[i])) l[i] = d.list[i]; own = o; list = l; box = ''; save(); viewCards(); $('#said').textContent = `Loaded ${Object.keys(o).length} cards.`; } catch { $('#said').textContent = "That isn't an album code. Copy the whole code and try again."; } } });
document.addEventListener('input', e => { const t = e.target; if (t.id === 'q') { f.q = t.value; sets(); } if (t.id === 'cq') { f.cq = t.value; cards(); } if (t.id === 'sq') { f.sq = t.value; fits(setOf.get(here())); } if (t.id === 'code') box = t.value; if (t.id === 'names') f.names = t.value; if (t.id === 'find') { f.find = t.value; $('#added').textContent = ''; hits(); } });
document.addEventListener('change', e => { const t = e.target; if (t.id === 'grp') { f.grp = t.value; sets(); } if (t.id === 'sort') { f.sort = t.value; sets(); }
  if (t.id === 'team') { f.team = t.value; hits(); if (t.value) team(t.value); }
  if (t.dataset.fix != null) { const l = found1.L[t.dataset.fix]; if (l.id) l.prev ? own[l.id] = l.prev : delete own[l.id]; l.id = +t.value || null; l.unsure = false; if (l.id) { l.prev = own[l.id]; own[l.id] = l.as || f.as; } save(); ask(setOf.get(chk.id)); }
  if (t.dataset.own != null) { const id = t.dataset.own; t.value ? own[id] = t.value : delete own[id]; save(); const s = setOf.get(here()); if (here() === 'check' && chk) { team(chk.id); hits(); return; }
    if (s) { want(s, true); t.closest('.st').outerHTML = sticker(by.get(+id)); } else still(draw); } });
// after a card is added, going back to the search box starts a new name
let added = false; for (const ev of ['focusin', 'click']) document.addEventListener(ev, e => { if (e.target.id === 'find' && added) { added = false; e.target.value = f.find = ''; hits(); } });
addEventListener('hashchange', () => { draw(); scrollTo(0, 0); });
addEventListener('claude:export', e => { if (D && here() === 'cards') e.detail.setRows('#cl', found().map(c => ({ Player: c.name, Rating: String(c.rating), Version: c.version, Club: c.clubName, Price: c.price == null ? 'Not on the market' : fmt(c.price), Have: own[c.id] === 'fo' ? 'First owner' : own[c.id] ? 'Bought' : 'No' }))); });
window.claude?.hot?.snapshot?.(() => ({ f, aim, box }));

async function start(old) { if (old?.f) { f = { ...f, ...old.f }; aim = old.aim || {}; box = old.box || ''; }
  try { D = await ALBUM.load(); } catch { $('#stamp').textContent = 'The card list did not load. Refresh to try again.'; return; }
  for (const c of D.cards) { c.key = plain(c.name + ' ' + c.clubName + ' ' + c.version + (c.holo ? ' holographic' : '')); c.words = words(c.name); by.set(c.id, c); } for (const s of D.sets) { s.key = plain(s.name); s.clubs = /leagues|rarities/.test(s.id.split('-')[0]) ? null : new Set(s.cards.map(i => by.get(i)?.club)); setOf.set(s.id, s); }
  D.ranked = D.cards.slice().sort((a, b) => b.rating - a.rating || b.score - a.score);
  W = ALBUM.worker(); W.postMessage({ cards: D.cards, sets: D.sets, tags: D.tags });
  W.onmessage = ({ data: m }) => { if (m.k) { memo[m.id] = { key: m.key, r: m.r }; if (chk?.id === m.id && m.key === keyOf(setOf.get(m.id))) { chk.k = m.k; chk.r = m.r; if (here() === 'check') { const y = scrollY; answer(); scrollTo(0, y); } } return; } memo[m.id] = { key: m.key, r: m.r }; busy = null; pump(); const h = here(); if (h === m.id || h === 'buy') still(draw); else if (h === 'sets') { if (!queue.length || queue.length % 8 === 0) sets(); } };
  stamp(); draw();
  try { if (!window.claude?.use) return; const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]), id = user && await user.id(); if (!db || !id) { note = 'Your marks are saved in this browser only.'; stamp(); return; }
    ref = db.doc('data/users/' + id + '/album');
    ref.onSnapshot(s => { if (writing || again) return; if (s.exists) { const d = s.data(); if (JSON.stringify([own, list]) !== JSON.stringify([d.own, d.list])) { own = { ...d.own }; list = { ...d.list }; keep(); still(draw); } if (!s.metadata?.fromCache) ready = true; } else if (!s.metadata?.fromCache) { const first = !ready; ready = true; if (first && Object.keys(own).length) save(); } }, () => { note = 'Sync is not available, so your marks are saved in this browser only.'; stamp(); });
  } catch { note = 'Your marks are saved in this browser only.'; stamp(); } }
window.claude?.hot?.ready ? claude.hot.ready(start) : start(window.claude?.hot?.data);
}
