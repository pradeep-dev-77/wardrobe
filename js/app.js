/* Wardrobe Bud - shared core (classic script, works from file://) */
window.WB = (function () {
  const CATS = ['Tops', 'Bottoms', 'Shoes', 'Accessories'];
  const COLORS = { Black: '#2b2623', White: '#fffdf8', Gray: '#9a948c', Beige: '#d9c4a1', Brown: '#7a5538', Navy: '#25324f',
    Blue: '#4b7bb5', Red: '#c0483f', Green: '#6b8e5a', Yellow: '#e5b93c', Pink: '#e6a0b0', Purple: '#8a68a8', Orange: '#dd8442' };
  const OCCS = ['Casual', 'Work', 'Party', 'Sport', 'Formal'];
  const NEUTRAL = ['Black', 'White', 'Gray', 'Beige', 'Brown', 'Navy'];
  const PAIRS = [['Blue', 'Orange'], ['Yellow', 'Purple'], ['Red', 'Green'], ['Pink', 'Gray'], ['Blue', 'Yellow'], ['Green', 'Yellow'], ['Pink', 'Green'], ['Purple', 'Pink']];
  const ICON = { Tops: '👕', Bottoms: '👖', Shoes: '👟', Accessories: '🧣' };
  const $ = (s, r = document) => r.querySelector(s);

  /* Theme: saved choice, else the system preference. Applied right away to limit flashing. */
  const THEME_KEY = 'wb_theme';
  const getTheme = () => { try { const t = localStorage.getItem(THEME_KEY); if (t === 'dark' || t === 'light') return t; } catch (e) {} return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; };
  const setTheme = t => { document.documentElement.dataset.theme = t; try { localStorage.setItem(THEME_KEY, t); } catch (e) {} };
  document.documentElement.dataset.theme = getTheme();

  const read = k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch (e) { return []; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { toast('Storage is full. Try a smaller photo or delete something.'); return false; } };
  const clothes = () => read('wb_clothes'), outfits = () => read('wb_outfits');
  const setClothes = v => write('wb_clothes', v), setOutfits = v => write('wb_outfits', v);
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const today = () => iso(new Date());
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

  function toast(msg) {
    let t = $('#toast'); if (t) t.remove();
    t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
    document.body.appendChild(t); setTimeout(() => t.remove(), 2400);
  }

  const colorsMatch = (a, b) => a === b || NEUTRAL.includes(a) || NEUTRAL.includes(b) || PAIRS.some(p => p.includes(a) && p.includes(b));

  function pic(c) {
    return c.image ? `<img src="${c.image}" alt="${esc(c.name)}">`
      : `<div class="ph" role="img" aria-label="${esc(c.name)}">${ICON[c.category] || '👚'}</div>`;
  }
  function itemCard(c, i = 0, actions = '') {
    return `<article class="card item${c.laundry ? ' laundry' : ''}" data-id="${c.id}" style="--i:${i};--r:${(i % 5 - 2) * .9}deg">
      <span class="tape"></span>${pic(c)}<h3>${esc(c.name)}</h3>
      <p class="tags"><span class="note">${esc(c.category)}</span><span class="note"><i class="dot" style="background:${COLORS[c.color] || '#ccc'}"></i>${esc(c.color)}</span></p>
      ${c.occasion.length ? `<p class="note">${c.occasion.map(esc).join(', ')}</p>` : ''}
      ${c.lastWorn ? `<p class="note">last worn ${esc(c.lastWorn)}</p>` : ''}
      ${c.laundry ? '<span class="stamp">In Laundry</span>' : ''}${actions}</article>`;
  }
  function outfitHTML(o, i = 0, actions = '') {
    const cs = clothes(), g = id => cs.find(c => c.id === id);
    const items = [o.topId, o.bottomId, o.shoesId, ...(o.accessoryIds || [])].map(g).filter(Boolean);
    return `<article class="card outfit" data-id="${o.id}" style="--i:${i};--r:${(i % 5 - 2) * .8}deg"><span class="tape"></span>
      <div class="mini">${items.map(c => `<figure>${pic(c)}<figcaption>${esc(c.name)}</figcaption></figure>`).join('')}</div>
      <h3>${esc(o.name || 'Untitled outfit')}</h3>
      <p class="note">${esc(o.occasion || 'any occasion')}${o.plannedDate ? ', planned ' + esc(o.plannedDate) : ''}</p>${actions}</article>`;
  }
  const empty = (msg, link) => `<div class="card empty"><p>${esc(msg)}</p>${link ? `<a class="btn" href="${link[0]}">${esc(link[1])}</a>` : ''}</div>`;

  /* Random outfit: skips laundry, prefers matching occasion, matching colors, and items not worn today */
  function suggest(occ) {
    const all = clothes().filter(c => !c.laundry);
    const pool = cat => {
      const l = all.filter(c => c.category === cat), m = occ ? l.filter(c => c.occasion.includes(occ)) : l;
      return shuffle(m.length ? m : l).sort((a, b) => (a.lastWorn === today()) - (b.lastWorn === today()));
    };
    const T = pool('Tops'), B = pool('Bottoms'), S = pool('Shoes'), A = pool('Accessories');
    if (!T.length || !B.length || !S.length) return null;
    let top = T[0], bottom = B[0];
    outer: for (const t of T) for (const b of B) if (colorsMatch(t.color, b.color)) { top = t; bottom = b; break outer; }
    const acc = A.length && Math.random() > .35 ? [A.find(a => colorsMatch(a.color, top.color))?.id || A[0].id] : [];
    return { topId: top.id, bottomId: bottom.id, shoesId: S[0].id, accessoryIds: acc, occasion: occ || '' };
  }

  function initSidebar() {
    const page = document.body.dataset.page;
    const links = [['home', 'index.html', 'Dashboard'], ['wardrobe', 'wardrobe.html', 'My Wardrobe'], ['outfit', 'outfit.html', 'Outfit Creator'], ['suggestions', 'suggestions.html', 'Suggestions']];
    $('#sidebar').innerHTML = `<div class="brand">Wardrobe Bud<small>your pocket closet</small></div><nav aria-label="Main" style="display:contents">` +
      links.map(l => `<a href="${l[1]}"${l[0] === page ? ' aria-current="page"' : ''}>${l[2]}</a>`).join('') + '</nav>';
    $('#sidebar').insertAdjacentHTML('beforeend', '<button type="button" class="btn sm theme-btn" id="themeBtn"></button>');
    const btn = $('#themeBtn');
    const paint = () => { const d = document.documentElement.dataset.theme === 'dark'; btn.setAttribute('aria-pressed', d); btn.innerHTML = d ? '<span class="ico" aria-hidden="true">&#9728;</span> Light mode' : '<span class="ico" aria-hidden="true">&#9790;</span> Dark mode'; };
    btn.addEventListener('click', () => { setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); paint(); });
    paint();
  }

  /* Dashboard */
  function home() {
    const cs = clothes(), os = outfits();
    $('#stats').innerHTML = CATS.map((c, i) => `<div class="card stat" style="--i:${i};--r:${i % 2 ? 1.2 : -1.2}deg"><span class="tape"></span><strong>${cs.filter(x => x.category === c).length}</strong><span class="note">${c}</span></div>`).join('') +
      `<div class="card stat" style="--i:4;--r:1deg"><span class="tape"></span><strong>${cs.filter(x => x.laundry).length}</strong><span class="note">In laundry</span></div>`;
    const quick = () => {
      const s = suggest('');
      $('#quick').innerHTML = s ? `<div class="grid" style="grid-template-columns:minmax(220px,420px)">${outfitHTML({ ...s, name: "Today's pick" })}</div>`
        : empty('Add at least one top, bottom and pair of shoes (not in laundry) to get an idea.', ['wardrobe.html', 'Add clothes']);
    };
    quick(); $('#quickBtn').addEventListener('click', quick);
    const fav = os.filter(o => o.favorite).slice(0, 4);
    $('#favs').innerHTML = fav.length ? fav.map((o, i) => outfitHTML(o, i)).join('') : empty('No favorite outfits yet. Tap the heart on a saved outfit.', ['outfit.html', 'Build an outfit']);
    const recent = cs.slice().sort((a, b) => b.createdAt - a.createdAt).slice(0, 4);
    $('#recent').innerHTML = recent.length ? recent.map((c, i) => itemCard(c, i)).join('') : empty('Nothing here yet.', ['wardrobe.html', 'Add your first piece']);
    const worn = cs.filter(c => c.lastWorn).sort((a, b) => b.lastWorn.localeCompare(a.lastWorn)).slice(0, 4);
    $('#worn').innerHTML = worn.length ? worn.map((c, i) => itemCard(c, i)).join('') : empty('Mark items as worn and they show up here.');
  }

  document.addEventListener('DOMContentLoaded', () => { initSidebar(); if (document.body.dataset.page === 'home') home(); });

  return { CATS, COLORS, OCCS, ICON, $, clothes, outfits, setClothes, setOutfits, uid, iso, today, esc, shuffle, toast, colorsMatch, pic, itemCard, outfitHTML, empty, suggest };
})();
