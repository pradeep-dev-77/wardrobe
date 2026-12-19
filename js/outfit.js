/* Outfit Creator (outfit.html) and Suggestions + Calendar (suggestions.html) */
(function () {
  const { CATS, OCCS, ICON, $, clothes, outfits, setClothes, setOutfits, uid, iso, today, esc, shuffle, toast, colorsMatch, pic, outfitHTML, empty, suggest } = WB;
  const page = document.body.dataset.page;
  let popId = null;

  const wear = o => {
    const ids = [o.topId, o.bottomId, o.shoesId, ...(o.accessoryIds || [])], cs = clothes();
    cs.forEach(c => { if (ids.includes(c.id)) c.lastWorn = today(); });
    setClothes(cs); toast('Marked as worn today.');
  };
  const acts = o => `<div class="row">
    <button class="heart${o.favorite ? ' on' : ''}${popId === o.id ? ' pop' : ''}" data-act="fav" aria-pressed="${!!o.favorite}" aria-label="Favorite ${esc(o.name)}">&#9829;</button>
    <button class="btn sm" data-act="wear">Wore it</button><button class="btn sm" data-act="del">Delete</button></div>`;

  function bindOutfitActions(el, rerender) {
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const card = b.closest('.card'), os = outfits(), o = os.find(x => x.id === card.dataset.id); if (!o) return;
      if (b.dataset.act === 'fav') { o.favorite = !o.favorite; popId = o.id; setOutfits(os); rerender(); popId = null; }
      else if (b.dataset.act === 'wear') wear(o);
      else if (b.dataset.act === 'del') { card.classList.add('crumple'); setTimeout(() => { setOutfits(os.filter(x => x.id !== o.id)); rerender(); }, 520); }
    });
  }
  const occOptions = first => `<option value="">${first}</option>` + OCCS.map(o => `<option>${o}</option>`).join('');

  /* ---------- Outfit Creator ---------- */
  if (page === 'outfit') {
    const sel = { topId: '', bottomId: '', shoesId: '', accessoryIds: [] };
    const SLOTS = [['topId', 'Top', 'Tops'], ['bottomId', 'Bottom', 'Bottoms'], ['shoesId', 'Shoes', 'Shoes'], ['accessoryIds', 'Accessories (optional)', 'Accessories']];
    let tab = 'Tops', bounce = '';
    $('#occ').innerHTML = occOptions('Any occasion');
    $('#tabs').innerHTML = CATS.map(c => `<button type="button" class="btn sm" data-tab="${c}" aria-pressed="${c === tab}">${c}</button>`).join('');

    function renderSlots() {
      const cs = clothes(), g = id => cs.find(c => c.id === id);
      $('#slots').innerHTML = SLOTS.map(([k, label, cat]) => {
        const items = k === 'accessoryIds' ? sel[k].map(g).filter(Boolean) : [g(sel[k])].filter(Boolean);
        const inner = items.length ? `<div class="${k === 'accessoryIds' ? 'multi' : ''}">${items.map(c => pic(c)).join('')}</div><span class="note">${items.map(c => esc(c.name)).join(', ')}</span>`
          : `<span aria-hidden="true">${ICON[cat]}</span><span class="note">Pick ${label.toLowerCase()}</span>`;
        return `<div class="slot${bounce === k || bounce === 'all' ? ' bounce' : ''}" aria-label="${label} slot">${inner}</div>`;
      }).join('');
      const t = clothes().find(c => c.id === sel.topId), b = clothes().find(c => c.id === sel.bottomId);
      $('#hint').textContent = t && b ? (colorsMatch(t.color, b.color) ? 'Nice, these colors work together.' : 'Bold combo! A neutral piece could calm it down.') : '';
      bounce = '';
    }
    function renderPicker() {
      document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === tab));
      const all = clothes().filter(c => c.category === tab), ready = all.filter(c => !c.laundry), key = tab === 'Accessories' ? 'accessoryIds' : SLOTS.find(s => s[2] === tab)[0];
      const on = id => key === 'accessoryIds' ? sel.accessoryIds.includes(id) : sel[key] === id;
      $('#picker').innerHTML = ready.length ? ready.map(c => `<button type="button" class="pick" data-id="${c.id}" aria-pressed="${on(c.id)}">${pic(c)}<br>${esc(c.name)}</button>`).join('')
        : empty(all.length ? 'Everything here is in the laundry.' : `No ${tab.toLowerCase()} yet.`, ['wardrobe.html', 'Add clothes']);
      $('#laundryNote').textContent = all.length > ready.length ? `${all.length - ready.length} in laundry (hidden)` : '';
    }
    const renderSaved = () => {
      const os = outfits().sort((a, b) => b.createdAt - a.createdAt);
      $('#saved').innerHTML = os.length ? os.map((o, i) => outfitHTML(o, i, acts(o))).join('') : empty('No saved outfits yet. Build one above and save it.');
    };
    const renderAll = () => { renderSlots(); renderPicker(); };

    $('#tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { tab = b.dataset.tab; renderPicker(); } });
    $('#picker').addEventListener('click', e => {
      const b = e.target.closest('.pick'); if (!b) return; const id = b.dataset.id;
      if (tab === 'Accessories') { const a = sel.accessoryIds, i = a.indexOf(id); i < 0 ? a.push(id) : a.splice(i, 1); bounce = 'accessoryIds'; }
      else { const k = SLOTS.find(s => s[2] === tab)[0]; sel[k] = sel[k] === id ? '' : id; bounce = k; }
      renderAll();
    });
    $('#surprise').addEventListener('click', () => {
      const s = suggest($('#occ').value); if (!s) { toast('Add a top, bottom and shoes (not in laundry) first.'); return; }
      Object.assign(sel, s); bounce = 'all'; renderAll();
    });
    $('#clear').addEventListener('click', () => { Object.assign(sel, { topId: '', bottomId: '', shoesId: '', accessoryIds: [] }); renderAll(); });
    $('#save').addEventListener('click', () => {
      if (!sel.topId || !sel.bottomId || !sel.shoesId) { toast('Pick a top, bottom and shoes first.'); return; }
      const os = outfits();
      os.push({ id: uid(), name: $('#oname').value.trim() || 'Outfit ' + (os.length + 1), ...sel, accessoryIds: sel.accessoryIds.slice(), occasion: $('#occ').value, favorite: false, plannedDate: '', createdAt: Date.now() });
      if (!setOutfits(os)) return; $('#oname').value = ''; renderSaved(); toast('Outfit saved.');
    });
    bindOutfitActions($('#saved'), renderSaved);
    renderAll(); renderSaved();
  }

  /* ---------- Suggestions + Calendar ---------- */
  if (page === 'suggestions') {
    const stage = $('#stage'), occ = $('#occ'); let cur = null, timer = null;
    occ.innerHTML = occOptions('Any occasion');
    const cell = (c, label) => `<div class="reel">${c ? pic(c) + esc(c.name) : `<div class="ph">${ICON[label]}</div>?`}</div>`;
    const showStage = s => {
      const cs = clothes(), g = id => cs.find(c => c.id === id);
      stage.innerHTML = [cell(g(s?.topId), 'Tops'), cell(g(s?.bottomId), 'Bottoms'), cell(g(s?.shoesId), 'Shoes'), cell(s?.accessoryIds?.[0] ? g(s.accessoryIds[0]) : null, 'Accessories')].join('');
    };
    const ideas = () => {
      const list = [1, 2, 3].map(() => suggest(occ.value)).filter(Boolean);
      $('#ideas').innerHTML = list.length ? list.map((s, i) => outfitHTML({ ...s, name: 'Idea ' + (i + 1) }, i)).join('') : empty('Add a top, bottom and shoes (not in laundry) to see ideas.', ['wardrobe.html', 'Add clothes']);
    };
    function surprise() {
      const s = suggest(occ.value); if (!s) { cur = null; showStage(null); ideas(); toast('Add a top, bottom and shoes first. Laundry items are skipped.'); return; }
      const ready = clothes().filter(c => !c.laundry); clearInterval(timer);
      stage.className = 'stage spinning'; let n = 0;
      timer = setInterval(() => {
        const r = cat => shuffle(ready.filter(c => c.category === cat))[0];
        stage.innerHTML = ['Tops', 'Bottoms', 'Shoes', 'Accessories'].map(c => cell(r(c), c)).join('');
        if (++n > 9) { clearInterval(timer); cur = s; stage.className = 'stage done'; showStage(s); ideas(); }
      }, 100);
    }
    $('#surprise').addEventListener('click', surprise);
    occ.addEventListener('change', surprise);
    $('#saveCur').addEventListener('click', () => {
      if (!cur) { toast('Press Surprise Me first.'); return; }
      const os = outfits(); os.push({ id: uid(), name: 'Surprise ' + (os.length + 1), ...cur, favorite: false, plannedDate: '', createdAt: Date.now() });
      setOutfits(os); renderCal(); toast('Saved to your outfits.');
    });
    $('#wearCur').addEventListener('click', () => cur ? wear(cur) : toast('Press Surprise Me first.'));

    const cal = $('#cal');
    function renderCal() {
      const os = outfits(), cs = clothes(); const days = [];
      for (let i = 0; i < 14; i++) { const d = new Date(); d.setDate(d.getDate() + i); days.push(d); }
      cal.innerHTML = days.map((d, i) => {
        const key = iso(d), p = os.find(o => o.plannedDate === key);
        const laundry = p && [p.topId, p.bottomId, p.shoesId, ...p.accessoryIds].some(id => cs.find(c => c.id === id)?.laundry);
        return `<div class="day${i === 0 ? ' today' : ''}" style="--i:${i};--r:${(i % 5 - 2) * 1.3}deg">
          <strong>${d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}</strong>
          <p class="note">${p ? esc(p.name) : 'Nothing planned'}</p>${laundry ? '<p class="note warn">Something is in the laundry!</p>' : ''}
          <label for="d${i}" class="note">Plan outfit</label>
          <select id="d${i}" data-d="${key}"><option value="">None</option>${os.map(o => `<option value="${o.id}"${p && p.id === o.id ? ' selected' : ''}>${esc(o.name)}</option>`).join('')}</select></div>`;
      }).join('');
      if (!os.length) cal.insertAdjacentHTML('afterbegin', empty('Save an outfit first, then plan it here.', ['outfit.html', 'Build an outfit']));
    }
    cal.addEventListener('change', e => {
      const s = e.target.closest('select'); if (!s) return; const d = s.dataset.d, os = outfits();
      os.forEach(o => { if (o.plannedDate === d) o.plannedDate = ''; });
      if (s.value) {
        const o = os.find(x => x.id === s.value);
        if (o.plannedDate && o.plannedDate !== d) os.push({ ...o, id: uid(), plannedDate: d, favorite: false, createdAt: Date.now() }); // same outfit on another day: keep a copy
        else o.plannedDate = d;
      }
      setOutfits(os); renderCal(); toast(s.value ? 'Outfit planned.' : 'Plan cleared.');
    });
    showStage(null); ideas(); renderCal();
  }
})();
