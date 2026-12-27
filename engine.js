// Gallery optimiser: pure functions shared by the page and the tests.
// tag kinds: has (count cards matching), same (best group sharing a value), diff (distinct values, one card each)
(function (root) {
  const GRADES = ['D', 'C', 'B', 'A', 'S'];
  const tier = (t, n) => { let p = 0; for (const [c, v] of t.tiers) if (n >= c) p = v; return p; };
  const has = (t, c) => t.by === 'fo' ? !!c.fo : t.by === 'holo' ? !!c.holo : t.vals ? (Array.isArray(c[t.by]) ? c[t.by].some(v => t.vals.includes(v)) : t.vals.includes(c[t.by])) : c[t.by] >= t.min;
  const cut = (s, p) => Math.floor(s * p / 100 + 1e-9);

  function prep(cards, tags) { for (const c of cards) { let m = 0; tags.forEach((t, i) => { if (t.kind === 'has' && has(t, c)) m |= 1 << i; }); c.m = m; } return cards; }

  // cards must have been through prep(); detail=true also returns the tag breakdown
  function score(team, tags, detail) {
    let base = 0, bonus = 0; const hit = detail ? [] : null;
    for (const c of team) base += c.score;
    for (let i = 0; i < tags.length; i++) {
      const t = tags[i]; let n = 0, sum = 0, pct = 0, who;
      if (t.kind === 'has') { const b = 1 << i; for (const c of team) if (c.m & b) { n++; sum += c.score; } pct = tier(t, n); }
      else {
        const g = new Map();
        for (const c of team) { const e = g.get(c[t.by]); if (!e) g.set(c[t.by], [1, c.score, c.score]); else { e[0]++; e[1] += c.score; if (c.score > e[2]) e[2] = c.score; } }
        if (t.kind === 'same') { let bv = 0; for (const [k, e] of g) { const p = tier(t, e[0]), v = p * e[1]; if (v > bv) { bv = v; n = e[0]; sum = e[1]; pct = p; who = k; } } }
        else { n = g.size; pct = tier(t, n); if (pct) for (const e of g.values()) sum += e[2]; }
      }
      if (pct) { const add = cut(sum, pct); bonus += add; if (hit) hit.push({ i, name: t.name, n, pct, add, who }); }
    }
    return detail ? { base, bonus, total: base + bonus, tags: hit } : base + bonus;
  }
  const gradeOf = (total, th) => { let g = null; for (const k of GRADES) if (th[k] != null && total >= th[k]) g = k; return g; };
  const costOf = t => { let s = 0; for (const c of t) s += c.cost; return s; };

  // Treat the team's current bonuses as fixed, pick the best cards for them, repeat until it settles.
  function settle(team, pool, size, tags, lam) {
    let best = team, bv = score(team, tags) - lam * costOf(team);
    for (let k = 0; k < 6; k++) {
      const hits = score(best, tags, true).tags;
      const val = c => { let p = 100; for (const h of hits) { const t = tags[h.i]; if (t.kind === 'has' ? c.m >> h.i & 1 : t.kind === 'same' ? c[t.by] === h.who : false) p += h.pct; } return c.score * p / 100 - lam * c.cost; };
      const next = pool.map(c => [val(c), c]).sort((a, b) => b[0] - a[0]).slice(0, size).map(x => x[1]), v = score(next, tags) - lam * costOf(next);
      if (v <= bv + 1e-6) break; best = next; bv = v;
    }
    return best;
  }
  function climb(team, pool, tags, lam) {
    team = team.slice(); let val = score(team, tags) - lam * costOf(team), cost = costOf(team);
    for (let pass = 0; pass < 25; pass++) {
      let moved = false; const inT = new Set(team);
      for (const c of pool) {
        if (inT.has(c)) continue; let bi = -1, bv = val + 1e-6;
        for (let i = 0; i < team.length; i++) { const o = team[i]; team[i] = c; const v = score(team, tags) - lam * (cost - o.cost + c.cost); team[i] = o; if (v > bv) { bv = v; bi = i; } }
        if (bi >= 0) { inT.delete(team[bi]); cost += c.cost - team[bi].cost; team[bi] = c; inT.add(c); val = bv; moved = true; }
      }
      if (!moved) break;
    }
    return team;
  }
  // Swap for cheaper cards while the grade still holds.
  function trim(team, pool, tags, need) {
    team = team.slice(); const by = pool.slice().sort((a, b) => a.cost - b.cost || b.score - a.score);
    for (let go = true; go;) { go = false; const inT = new Set(team);
      for (let i = 0; i < team.length; i++) { const old = team[i]; if (!old.cost) continue;
        for (const c of by) { if (c.cost >= old.cost) break; if (inT.has(c)) continue; team[i] = c; if (score(team, tags) >= need) { inT.delete(old); inT.add(c); go = true; break; } team[i] = old; } } }
    return team;
  }
  function shortlist(all, size) {
    const n = Math.ceil(size * 1.3), keep = new Set(all.filter(c => c.owned).sort((a, b) => !!b.fo - !!a.fo || b.score - a.score).slice(0, 60));
    const add = f => all.slice().sort((a, b) => f(b) - f(a)).slice(0, n).forEach(c => keep.add(c));
    add(c => c.score); add(c => -c.cost + c.score / 1e6); add(c => c.score / (c.cost + 200)); add(c => c.score / (c.cost + 5000));
    return [...keep];
  }

  function solve(set, cards, own, tags) {
    const all = [];
    for (const c of cards) { const o = own[c.id]; if (o || c.price != null) all.push(Object.assign({}, c, { fo: o === 'fo', owned: !!o, cost: o ? 0 : c.price })); }
    if (all.length < set.size) return { short: set.size - all.length, plans: {}, best: null, max: null };
    prep(all, tags);
    const id = new Map(all.map(c => [c.id, c])), pool = shortlist(all, set.size), inPool = new Set(pool), seeds = [];
    for (const g in set.seeds || {}) { const t = set.seeds[g].map(i => id.get(i)); if (t.length === set.size && t.every(Boolean)) { seeds.push(t); for (const c of t) if (!inPool.has(c)) { inPool.add(c); pool.push(c); } } }
    const fo = pool.filter(c => c.fo).sort((a, b) => b.score - a.score), ft = tags.find(t => t.by === 'fo'), fill = (first, f) => [...new Set([...first, ...pool.slice().sort((a, b) => f(b) - f(a))])].slice(0, set.size);
    const cand = lam => {
      const f = c => c.score - lam * c.cost, out = [fill([], f)];
      if (ft) for (const [n] of ft.tiers) if (fo.length >= n) out.push(fill(fo.slice(0, n), f));
      if (fo.length) out.push(fill(fo.slice(0, set.size), f));
      const T = out.map(t => settle(t, pool, set.size, tags, lam)).map(t => [score(t, tags) - lam * costOf(t), t]).sort((a, b) => b[0] - a[0]);
      return climb(T[0][1], pool, tags, lam);
    };
    const seen = [cand(0), ...seeds].map(t => [score(t, tags), costOf(t), t]);
    seen.push(...seeds.slice(-1).map(t => climb(t, pool, tags, 0)).map(t => [score(t, tags), costOf(t), t]));
    for (let l = 0.003; l < 60; l *= 3.2) { const t = cand(l); seen.push([score(t, tags), costOf(t), t]); }
    const pack = team => { const s = score(team, tags, true); return { team, ...s, cost: costOf(team), grade: gradeOf(s.total, set.grades) }; };
    const top = seen.reduce((a, b) => b[0] > a[0] || (b[0] === a[0] && b[1] < a[1]) ? b : a), max = pack(top[2]), plans = {};
    for (const g of GRADES) {
      const need = set.grades[g]; if (need == null || max.total < need) continue;
      const opts = seen.filter(x => x[0] >= need).sort((a, b) => a[1] - b[1]).slice(0, 3).map(x => trim(x[2], pool, tags, need));
      plans[g] = pack(opts.reduce((a, b) => costOf(b) < costOf(a) ? b : a));
      plans[g].tight = plans[g].total < need * 1.02;
    }
    for (let i = GRADES.length - 1, up = null; i >= 0; i--) { const p = plans[GRADES[i]]; if (p) { if (up && up.cost < p.cost) plans[GRADES[i]] = up; up = plans[GRADES[i]]; } }
    const curve = []; // best score for each amount of coins: [score, cost, card ids]
    for (const x of [...seen, ...Object.values(plans).map(p => [p.total, p.cost, p.team])].sort((a, b) => a[1] - b[1] || b[0] - a[0])) if (!curve.length || x[0] > curve[curve.length - 1][0]) curve.push([x[0], x[1], x[2].map(c => c.id)]);
    return { plans, best: max.grade, max, curve };
  }
  // Fewest cards of this team you would have to pack yourself instead of buying to reach `need`.
  function extraFirstOwners(team, tags, need) {
    const t = team.map(x => ({ ...x })), rest = t.filter(x => !x.fo).sort((a, b) => b.score - a.score);
    for (let i = 0; i < rest.length; i++) { rest[i].fo = true; prep(t, tags); if (score(t, tags) >= need) return i + 1; }
    return null;
  }
  // Keep every owned card and choose what to buy for the empty slots: highest grade first, then the lowest cost.
  function finish(set, cards, own, tags) {
    const mine = prep(cards.filter(c => own[c.id]).map(c => ({ ...c, fo: own[c.id] === 'fo', owned: true, cost: 0 })), tags), n = set.size - mine.length;
    const all = prep(cards.filter(c => !own[c.id] && c.price != null).map(c => ({ ...c, fo: false, cost: c.price })), tags);
    if (n < 1 || !mine.length || all.length < n) return null;
    const val = a => score([...mine, ...a], tags), keep = new Set(), add = (f, k) => all.slice().sort((a, b) => f(b) - f(a)).slice(0, k).forEach(c => keep.add(c)), base = val([]), one = new Map(all.map(c => [c, val([c]) - base]));
    add(c => one.get(c), 50); add(c => -c.cost + one.get(c) / 1e6, 40); add(c => one.get(c) / (c.cost + 200), 50); add(c => one.get(c) / (c.cost + 5000), 30);
    const pool = n === 1 ? all : [...keep]; let seen = [];
    if (n === 1) seen = pool.map(c => [c]);
    else if (n === 2) { for (let i = 0; i < pool.length; i++) for (let j = 0; j < i; j++) seen.push([pool[i], pool[j]]); }
    else for (const l of [0, .003, .01, .03, .1, .3, 1, 3, 10, 40]) {
      const f = c => one.get(c) - l * c.cost, t = pool.slice().sort((a, b) => f(b) - f(a)).slice(0, n); let v = val(t) - l * costOf(t);
      for (let go = true, k = 0; go && k < 12; k++) { go = false; for (const c of pool) { if (t.includes(c)) continue; let bi = -1, bv = v + 1e-6; for (let i = 0; i < n; i++) { const o = t[i]; t[i] = c; const x = val(t) - l * costOf(t); t[i] = o; if (x > bv) { bv = x; bi = i; } } if (bi >= 0) { t[bi] = c; v = bv; go = true; } } }
      seen.push(t); }
    const sc = seen.map(t => [val(t), costOf(t), t]), max = sc.reduce((a, b) => b[0] > a[0] ? b : a), g = gradeOf(max[0], set.grades), need = g ? set.grades[g] : max[0];
    const by = all.slice().sort((a, b) => a.cost - b.cost || one.get(b) - one.get(a)), cheap = (a, b) => a[1] - b[1] || b[0] - a[0];
    let best = sc.filter(x => x[0] >= need).reduce((a, b) => cheap(b, a) < 0 ? b : a)[2].slice();
    if (n > 2) {
      const stop = Date.now() + 1500; // phones: good answer fast beats a perfect one slowly
      const single = t => { for (let go = true; go;) { go = false; for (let i = 0; i < n; i++) for (const c of by) { if (c.cost >= t[i].cost) break; if (t.includes(c)) continue; const o = t[i]; t[i] = c; if (val(t) >= need) { go = true; break; } t[i] = o; } } return t; };
      // one strong card (or two) can carry the score: start from each, fill up with the cheapest, then add what is still missing
      const starts = sc.filter(x => x[0] >= need).map(x => x[2].slice()), strong = pool.slice().sort((a, b) => one.get(b) / (b.cost + 1000) - one.get(a) / (a.cost + 1000)).slice(0, 40), low = by.slice(0, n + 4);
      for (let i = 0; i < strong.length; i++) for (let j = -1; j < Math.min(i, 14); j++) { if (Date.now() > stop - 900) break; const t = [strong[i]]; if (j >= 0) t.push(strong[j]); for (const c of low) if (t.length < n && !t.includes(c)) t.push(c);
        for (let k = 0; k < n && val(t) < need; k++) { let bi = -1, bc, br = 0; const v = val(t), i = t.reduce((m, c, x) => one.get(c) < one.get(t[m]) ? x : m, 0), o = t[i]; for (const c of strong) { if (t.includes(c)) continue; t[i] = c; const r = Math.min(val(t), need) - v, q = r / Math.max(c.cost - o.cost, 50); if (r > 0 && q > br) { br = q; bc = c; bi = i; } } t[i] = o; if (bi < 0) break; t[bi] = bc; }
        if (val(t) >= need) starts.push(t); }
      const uniq = [...new Map(starts.map(t => [t.map(c => c.id).sort().join(), t])).values()].sort((a, b) => costOf(a) - costOf(b)).slice(0, 25).map(single).sort((a, b) => costOf(a) - costOf(b)).slice(0, 4);
      const near = [...new Set([...by.slice(0, 30), ...strong])];
      const pair = t => { for (let go = true, k = 0; go && k < 5; k++) { go = false; for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) { if (Date.now() > stop) return t; const a = t[i], b = t[j]; let bc = a.cost + b.cost, bp = null;
        for (let x = 0; x < near.length; x++) for (let y = 0; y < x; y++) { const p = near[x], q = near[y]; if (p.cost + q.cost >= bc || t.includes(p) || t.includes(q)) continue; t[i] = p; t[j] = q; if (val(t) >= need) { bc = p.cost + q.cost; bp = [p, q]; } t[i] = a; t[j] = b; }
        if (bp) { t[i] = bp[0]; t[j] = bp[1]; go = true; } } } return t; };
      best = uniq.map(pair).reduce((a, b) => costOf(b) < costOf(a) ? b : a);
    }
    const alts = best.map((o, i) => { const L = []; for (const c of by) { if (L.length === 3) break; if (best.includes(c)) continue; best[i] = c; if (val(best) >= need) L.push(c.id); best[i] = o; } return L; });
    const s = score([...mine, ...best], tags, true), next = GRADES.slice(GRADES.indexOf(g) + 1).find(x => set.grades[x] != null) || null;
    return { n, grade: g, total: s.total, cost: costOf(best), picks: best.map(c => c.id), alts, next, gap: next ? set.grades[next] - s.total : 0, most: next ? set.grades[next] - max[0] : 0, packed: next ? gradeOf(score(prep([...mine, ...best].map(c => ({ ...c, fo: c.fo || !c.owned })), tags), tags), set.grades) : null, tight: g && s.total < need * 1.02 };
  }
  // What the owned cards score by themselves, and the best single buys to add to them.
  function check(set, cards, own, tags) {
    const r = solve(set, cards, own, tags), mine = cards.filter(c => own[c.id]), only = {}; for (const c of mine) only[c.id] = own[c.id];
    const full = mine.length >= set.size, m = full ? solve({ ...set, seeds: {} }, mine, only, tags).max : null;
    const team = m ? m.team : prep(mine.map(c => ({ ...c, fo: own[c.id] === 'fo', owned: true, cost: 0 })), tags), s = score(team, tags, true), tips = [];
    if (full) { const inT = new Set(team.map(c => c.id)), t = team.slice();
      for (const c of prep(cards.filter(c => !own[c.id] && c.price != null).map(c => ({ ...c, fo: false })), tags)) { if (inT.has(c.id)) continue; let b = null;
        for (let i = 0; i < t.length; i++) { const o = t[i]; t[i] = c; const v = score(t, tags) - s.total; t[i] = o; if (v > 0 && (!b || v > b.gain)) b = { in: c.id, out: o.id, gain: v, cost: c.price, grade: gradeOf(s.total + v, set.grades) }; } if (b) tips.push(b); } }
    const now = full ? gradeOf(s.total, set.grades) : null, up = x => GRADES.indexOf(x.grade) > GRADES.indexOf(now);
    const jump = tips.filter(up).sort((a, b) => GRADES.indexOf(b.grade) - GRADES.indexOf(a.grade) || a.cost - b.cost).slice(0, 3), val = tips.filter(x => !jump.includes(x)).sort((a, b) => b.gain / (b.cost + 300) - a.gain / (a.cost + 300)).slice(0, 6 - jump.length);
    const pack = {};
    for (const g of GRADES) if (r.max && set.grades[g] != null && r.max.total < set.grades[g]) { const n = extraFirstOwners(r.max.team, tags, set.grades[g]); if (n) pack[g] = r.max.team.filter(c => !c.fo).sort((a, b) => b.score - a.score).slice(0, n).map(c => c.id); }
    return { r, fill: full ? null : finish(set, cards, own, tags), full, have: mine.length, fo: mine.filter(c => own[c.id] === 'fo').length, now, total: s.total, base: s.base, bonus: s.bonus, tags: s.tags, team: team.map(c => c.id), tips: [...jump, ...val], pack };
  }
  // Cheapest way to gain `need` points over many sets. curves: {set: [[score, cost, ids]]}, now: {set: score}, price: id -> coins still to pay.
  // A card is paid for once and then counts in every set that can use it.
  // fee: how many coins one set less is worth, to prefer shorter plans.
  function levelUp(curves, now, need, budget, price, fee = 0, ms = 2500) {
    const stop = Date.now() + ms, ids = Object.keys(curves), no = new Map(), pay = [], real = [], key = x => { let k = no.get(x); if (k == null) { no.set(x, k = pay.length); pay.push(price(x)); real.push(x); } return k; };
    const base = ids.map(id => now[id] || 0), opt = ids.map((id, i) => curves[id].filter(o => o[0] > base[i]).map(o => ({ s: o[0], c: Int32Array.from(o[2], key).filter(k => pay[k] > 0), team: o[2] })));
    const used = new Uint16Array(pay.length), mark = new Uint32Array(pay.length), at = ids.map(() => null); let gain = 0, cost = 0, tick = 0, fees = 0;
    const val = i => at[i] ? at[i].s : base[i];
    const extra = (i, o) => { const a = at[i]; let c = (o ? fee : 0) - (a ? fee : 0); tick++; if (o) for (const k of o.c) { mark[k] = tick; if (!used[k]) c += pay[k]; } if (a) for (const k of a.c) if (used[k] === 1 && mark[k] !== tick) c -= pay[k]; return c; };
    const put = (i, o) => { fees += (o ? fee : 0) - (at[i] ? fee : 0); cost += extra(i, o); gain += (o ? o.s : base[i]) - val(i); if (at[i]) for (const k of at[i].c) used[k]--; if (o) for (const k of o.c) used[k]++; at[i] = o; };
    const load = p => { ids.forEach((_, i) => put(i, null)); p.forEach((o, i) => o && put(i, o)); };
    const ends = [];
    for (let k = 0; k < 2500 && gain < need; k++) { let bi = -1, bo, br = -1, ei = -1, eo, ec = Infinity;
      for (let i = 0; i < ids.length; i++) { const v = val(i); for (const o of opt[i]) { const g = o.s - v; if (g <= 0) continue; const c = extra(i, o); if (cost + c - fees - (at[i] ? 0 : fee) > budget) continue; const q = g / Math.max(c, 1); if (q > br) { br = q; bi = i; bo = o; } if (gain + g >= need && c < ec) { ec = c; ei = i; eo = o; } } }
      if (ei >= 0) { const p = at.slice(); p[ei] = eo; ends.push([cost + ec, p]); } if (bi < 0) break; put(bi, bo); }
    if (gain >= need) ends.push([cost, at.slice()]);
    const reached = ends.length > 0, tries = reached ? ends.sort((a, b) => a[0] - b[0]).slice(0, 8) : [[cost, at.slice()]]; let best = null;
    // drop or shrink whatever is not needed; with `trade`, also give up points in one set to win them cheaper in another
    const tidy = trade => { for (let go = true; go && Date.now() < stop;) { go = false; let bs = 0, bm = null;
      for (let i = 0; i < ids.length; i++) if (at[i]) for (const o of [null, ...opt[i]]) { if (o === at[i]) continue; const g = (o ? o.s : base[i]) - val(i), c = extra(i, o); if (gain + g >= need) { if (c < bs) { bs = c; bm = [[i, o]]; } continue; }
        if (!trade || c >= bs || Date.now() > stop) continue; const was = at[i]; put(i, o); for (let j = 0; j < ids.length; j++) { if (j === i) continue; const v = val(j); for (const q of opt[j]) if (gain + q.s - v >= need) { const c2 = c + extra(j, q); if (c2 < bs) { bs = c2; bm = [[i, o], [j, q]]; } } } put(i, was); }
      if (bm) { for (const m of bm) put(...m); go = true; } } };
    const keep = () => { if (!best || (reached ? cost < best.cost : gain > best.gain)) best = { gain, cost, at: at.slice() }; };
    for (const [, p] of tries) { load(p); if (reached) { tidy(false); if (tries.length < 4 || p === tries[0][1] || p === tries[1][1] || p === tries[2][1]) tidy(true); } keep(); }
    if (reached) { load(best.at); tidy(true); keep(); }
    load(best.at); best.cost = cost - fees;
    const seen = new Set(), rest = best.at.map((o, i) => [i, o]).filter(x => x[1]), steps = []; // best value first, so a shared card is charged to the first set that needs it
    while (rest.length) { let bi = 0, bq = -1, bc = 0; rest.forEach(([i, o], n) => { let c = 0; for (const k of o.c) if (!seen.has(k)) c += pay[k]; const q = (o.s - base[i]) / Math.max(c, 1); if (q > bq) { bq = q; bi = n; bc = c; } }); const [[i, o]] = rest.splice(bi, 1); for (const k of o.c) seen.add(k); steps.push({ id: ids[i], score: o.s, gain: o.s - base[i], cost: bc, team: o.team }); }
    return { reached, gain: best.gain, cost: best.cost, steps };
  }
  // Score of this line-up if enough of its cards were packed to reach the next First Owner bonus.
  function packed(team, tags) { const ft = tags.find(t => t.by === 'fo'), n = team.filter(c => c.fo).length, t = ft && ft.tiers.find(x => x[0] > n && x[0] <= team.length); if (!t) return null;
    let k = t[0] - n; const up = team.slice().sort((a, b) => b.score - a.score).map(c => c.fo || k-- <= 0 ? c : { ...c, fo: true }); return { n: t[0] - n, score: score(prep(up, tags), tags) }; }
  root.Gallery = { levelUp, packed, check, finish, GRADES, prep, score, gradeOf, solve, extraFirstOwners };
})(typeof self !== 'undefined' ? self : globalThis);
// As a web worker: first message loads the data, later ones ask for one set.
if (typeof importScripts === 'function') {
  let by, sets, tags; const G = self.Gallery;
  onmessage = ({ data: m }) => {
    if (m.cards) { by = new Map(m.cards.map(c => [c.id, c])); sets = new Map(m.sets.map(s => [s.id, s])); tags = m.tags; return; }
    if (m.level) { const r = G.levelUp(m.curves, m.now, m.need, m.budget || Infinity, i => m.own[i] ? 0 : by.get(i).price ?? 0, m.fee || 0); for (const x of r.steps) x.pack = G.packed(x.team.map(i => ({ ...by.get(i), fo: m.own[i] === 'fo' })), tags); postMessage({ level: m.level, r }); return; }
    const s = sets.get(m.id), cs = s.cards.map(i => by.get(i)), k = m.check ? G.check(s, cs, m.own, tags) : null, r = k ? k.r : G.solve(s, cs, m.own, tags), slim = p => p && { ...p, team: p.team.map(c => c.id) };
    const next = G.GRADES.slice(G.GRADES.indexOf(r.best) + 1).find(g => s.grades[g] != null), plans = {};
    for (const g in r.plans) plans[g] = slim(r.plans[g]);
    if (k) delete k.r;
    postMessage({ key: m.key, id: m.id, k, r: { short: r.short, best: r.best, plans, max: slim(r.max), curve: r.curve || [], next, extra: r.max && next ? G.extraFirstOwners(r.max.team, tags, s.grades[next]) : null } });
  };
}
