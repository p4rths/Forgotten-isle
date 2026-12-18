'use strict';
/* inventoryUI.js — draws the inventory screen from the player's items and data/items.js. */
class InventoryUI {
  constructor(g) { this.g = g; this.list = document.getElementById('inventory-list'); this.detail = document.getElementById('inventory-detail'); this.selected = null; }
  icon(id, size) {
    const c = makeCanvas(size * 2, size * 2), x = c.getContext('2d'); c.style.width = c.style.height = size + 'px';
    x.translate(size, size); x.scale(size / 40, size / 40); ITEMS[id].icon(x); return c;
  }
  render() {
    const inv = this.g.inventory, ids = [...inv.items.keys()]; if (!ids.includes(this.selected)) this.selected = ids[0] || null;
    this.list.innerHTML = '';
    for (const id of ids) {
      const b = document.createElement('button'); b.className = 'slot' + (id === this.selected ? ' selected' : ''); b.setAttribute('aria-label', `${ITEMS[id].name}, ${inv.count(id)}`); b.appendChild(this.icon(id, 62));
      if (inv.count(id) > 1) { const q = document.createElement('span'); q.className = 'qty'; q.textContent = inv.count(id); b.appendChild(q); }
      const choose = () => { if (this.selected === id) return; this.selected = id; for (const s of this.list.children) s.classList.toggle('selected', s === b); this.renderDetail(); };
      b.addEventListener('click', choose); b.addEventListener('focus', choose); this.list.appendChild(b);
    }
    this.renderDetail();
  }
  renderDetail(note) {
    const id = this.selected, d = this.detail, item = ITEMS[id]; d.innerHTML = ''; if (!item) { d.textContent = 'Nothing.'; return; }
    const add = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; e.textContent = text; d.appendChild(e); return e; };
    d.appendChild(this.icon(id, 104)); add('h3', '', item.name); add('p', 'count', `Carrying ${this.g.inventory.count(id)}`); add('p', '', item.description); if (note) add('p', 'thought', note);
    if (item.inspect) { const b = add('button', 'small', 'Inspect'); b.addEventListener('click', () => { this.look = ((this.look === undefined ? -1 : this.look) + 1) % item.inspect.length; this.g.audio.play(id === 'relic' ? 'relic' : 'page'); this.renderDetail(item.inspect[this.look]); const n = d.querySelector('button'); if (n) n.focus(); }); }
    if (item.use) { const b = add('button', 'small', 'Use'); b.addEventListener('click', () => { const used = this.g.inventory.use(id, this.g); this.render(); if (!used) this.renderDetail('I am not hurt.'); const n = this.detail.querySelector('button'); if (n) n.focus(); }); }
  }
}
