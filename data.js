const ALBUM = { faces: true, photo: true, worker: () => new Worker('engine.js'), load: async () => {
  const get = async () => { const r = await fetch('data.bin', { cache: 'no-cache' }); if (!r.ok) throw Error('data'); return new Uint8Array(await r.arrayBuffer()); }, b = await get(), S = crypto.subtle;
  const open = async p => { const k = await S.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: b.slice(0, 16), iterations: 600000 }, await S.importKey('raw', new TextEncoder().encode(p), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const raw = await S.decrypt({ name: 'AES-GCM', iv: b.slice(16, 28) }, k, b.slice(28)); return JSON.parse(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).text()); };
  const clean = p => p.trim().toLowerCase(); let d, saved = ''; try { saved = localStorage.gPass || ''; } catch {}
  if (saved) d = await open(saved).catch(() => null);
  if (!d) { document.getElementById('stamp').textContent = 'Locked'; const m = document.getElementById('main'); m.innerHTML = '<form><h2>Enter your passcode</h2><p>You only do this once on each phone.</p><input id="pass" aria-label="Passcode" autocapitalize="none" autocorrect="off" autocomplete="off" spellcheck="false"><button class="pri">Open my album</button><p id="no" role="status"></p></form>';
    d = await new Promise(ok => m.querySelector('form').addEventListener('submit', async e => { e.preventDefault(); const p = clean(m.querySelector('#pass').value), no = m.querySelector('#no'); no.textContent = 'Opening…'; try { const x = await open(p); try { localStorage.gPass = p; } catch {} ok(x); } catch { no.textContent = "That passcode didn't work. Check it and try again."; } })); }
  ALBUM.rarities = d.rarities; return d; } };
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
{ const t = Date.now(); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - t > 6 * 36e5) location.reload(); }); }
