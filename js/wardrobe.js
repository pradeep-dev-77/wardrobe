/* Wardrobe page */
(function () {
  const { CATS, COLORS, OCCS, $, clothes, setClothes, uid, esc, toast, itemCard, empty, today } = WB;
  let img = '', editId = null;
  const grid = $('#grid'), q = $('#q'), fcat = $('#fcat'), fcol = $('#fcol'), dlg = $('#dlg'), form = $('#form'), prev = $('#prev');

  const opts = (list, first) => (first ? `<option value="">${first}</option>` : '') + list.map(x => `<option>${x}</option>`).join('');
  fcat.innerHTML = opts(CATS, 'All categories');
  fcol.innerHTML = opts(Object.keys(COLORS), 'All colors');
  form.category.innerHTML = opts(CATS);
  form.color.innerHTML = opts(Object.keys(COLORS));
  $('#occs').innerHTML = OCCS.map(o => `<label><input type="checkbox" name="occ" value="${o}"> ${o}</label>`).join('');

  const actions = c => `<div class="row">
    <button class="btn sm" data-act="edit">Edit</button>
    <button class="btn sm" data-act="laundry">${c.laundry ? 'Back in closet' : 'To laundry'}</button>
    <button class="btn sm" data-act="worn">Wore it</button>
    <button class="btn sm" data-act="del" aria-label="Delete ${esc(c.name)}">Delete</button></div>`;

  function render() {
    const t = q.value.trim().toLowerCase(), all = clothes();
    const list = all.filter(c => (!fcat.value || c.category === fcat.value) && (!fcol.value || c.color === fcol.value) &&
      (!t || [c.name, c.color, c.category, ...c.occasion].join(' ').toLowerCase().includes(t))).sort((a, b) => b.createdAt - a.createdAt);
    $('#count').textContent = `${list.length} of ${all.length} items`;
    grid.innerHTML = list.length ? list.map((c, i) => itemCard(c, i, actions(c))).join('')
      : empty(all.length ? 'Nothing matches those filters. Clear them to see everything.' : 'Your wardrobe is empty. Add your first piece!');
  }

  const showPrev = () => { prev.innerHTML = img ? `<img src="${img}" alt="Preview of the selected clothing photo">` : '<span class="note">No photo yet. A sketch icon will be used.</span>'; };

  $('#file').addEventListener('change', e => {
    const f = e.target.files[0]; if (!f) return;
    if (!f.type.startsWith('image/')) { toast('Please choose an image file.'); return; }
    const r = new FileReader();
    r.onload = () => {
      const im = new Image();
      im.onload = () => { // shrink so localStorage doesn't fill up
        const s = Math.min(1, 480 / Math.max(im.width, im.height)), c = document.createElement('canvas');
        c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        img = c.toDataURL('image/jpeg', .82); showPrev();
      };
      im.src = r.result;
    };
    r.readAsDataURL(f);
  });

  function openForm(c) {
    editId = c ? c.id : null; form.reset(); img = c ? c.image : '';
    $('#dlgTitle').textContent = c ? 'Edit clothing item' : 'Add a clothing item';
    if (c) {
      form.name.value = c.name; form.category.value = c.category; form.color.value = c.color; form.laundry.checked = c.laundry;
      form.querySelectorAll('[name=occ]').forEach(x => x.checked = c.occasion.includes(x.value));
    }
    showPrev(); dlg.showModal(); form.name.focus();
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    const name = form.name.value.trim(); if (!name) { toast('Give the item a name.'); return; }
    const data = { name, category: form.category.value, color: form.color.value, image: img, laundry: form.laundry.checked,
      occasion: [...form.querySelectorAll('[name=occ]:checked')].map(x => x.value) };
    const all = clothes(), ex = all.find(c => c.id === editId);
    if (ex) Object.assign(ex, data); else all.push({ id: uid(), lastWorn: null, createdAt: Date.now(), ...data });
    if (!setClothes(all)) return;
    dlg.close(); render(); toast(ex ? 'Item updated.' : 'Item added to your wardrobe.');
  });

  $('#addBtn').addEventListener('click', () => openForm());
  $('#cancel').addEventListener('click', () => dlg.close());
  [q, fcat, fcol].forEach(el => el.addEventListener('input', render));

  grid.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const card = b.closest('.card'), all = clothes(), c = all.find(x => x.id === card.dataset.id); if (!c) return;
    const a = b.dataset.act;
    if (a === 'edit') openForm(c);
    else if (a === 'laundry') { c.laundry = !c.laundry; setClothes(all); render(); toast(c.laundry ? 'Moved to laundry.' : 'Back in your closet.'); }
    else if (a === 'worn') { c.lastWorn = today(); setClothes(all); render(); toast('Marked as worn today.'); }
    else if (a === 'del') {
      if (!confirm(`Delete "${c.name}"?`)) return;
      card.classList.add('crumple');
      setTimeout(() => { setClothes(all.filter(x => x.id !== c.id)); render(); toast('Item deleted.'); }, 520);
    }
  });

  render();
})();
