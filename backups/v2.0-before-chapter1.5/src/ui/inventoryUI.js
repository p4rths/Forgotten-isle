'use strict';
/*
 * inventoryUI.js — the backpack screen. Four tabs share one layout: a list on the
 * left, and details of whatever is selected on the right.
 *   pack  what you carry: use, equip, inspect, drop
 *   make  recipes          mend  repairs          self  insight and abilities
 */
const KIND_NAMES = { gear: 'Equipment', medicine: 'Medicine', food: 'Food', ammo: 'Arrows', material: 'Materials', story: 'Kept safe' };

class InventoryUI {
  constructor(g) {
    this.g = g; const $ = (id) => document.getElementById(id); this.list = $('inventory-list'); this.detail = $('inventory-detail'); this.weight = $('pack-weight'); this.tab = 'pack'; this.picked = {};
    this.tabs = [...document.querySelectorAll('[data-pack]')]; for (const t of this.tabs) t.addEventListener('click', () => { g.audio.play('page'); this.show(t.dataset.pack); });
  }
  show(tab) { this.tab = tab; this.render(); }
  icon(id, size) {
    const c = makeCanvas(size * 2, size * 2), x = c.getContext('2d'); c.style.width = c.style.height = size + 'px'; x.translate(size, size); x.scale(size / 40, size / 40);
    if (id.startsWith('pack')) Icon.pack(x, PACKS.findIndex((p) => p.makes === id)); else ITEMS[id].icon(x); return c;
  }
  add(tag, cls, text, to = this.detail) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; to.appendChild(e); return e; }
  button(text, action, off) { const b = this.add('button', 'small', text); b.disabled = !!off; b.addEventListener('click', action); return b; }
  /** Draw everything again, keeping the keyboard on the button it was on. */
  refresh(label) { this.render(); if (!label) return; const b = [...this.detail.querySelectorAll('button')].find((e) => e.textContent.startsWith(label) && !e.disabled) || this.list.querySelector('.selected'); if (b) b.focus({ preventScroll: true }); }

  render() {
    const inv = this.g.inventory; for (const t of this.tabs) t.setAttribute('aria-selected', String(t.dataset.pack === this.tab));
    this.weight.textContent = `${inv.pack.name}, ${Math.round(inv.carried * 10) / 10} of ${inv.room}`; this.weight.classList.toggle('full', inv.carried > inv.room - 1);
    const at = this.list.scrollTop; this.list.innerHTML = ''; this.list.className = this.tab === 'pack' ? 'grouped' : 'rows'; this.entries = this[this.tab + 'Entries'](); if (!this.entries.length) this.add('p', 'count', this.tab === 'mend' ? 'Nothing here needs mending.' : 'Nothing yet.', this.list);
    if (!this.entries.some((e) => e.key === this.picked[this.tab])) this.picked[this.tab] = this.entries.length ? this.entries[0].key : null; let group = null;
    for (const e of this.entries) {
      if (e.group && e.group !== group) { group = e.group; this.add('h3', '', group, this.list); }
      const b = e.build(); b.classList.toggle('selected', e.key === this.picked[this.tab]); this.list.appendChild(b);
      const choose = () => { if (this.picked[this.tab] === e.key) return; this.picked[this.tab] = e.key; this.note = null; for (const s of this.list.children) s.classList.toggle('selected', s === b); this.renderDetail(); }; b.addEventListener('click', choose); b.addEventListener('focus', choose);
    }
    this.list.scrollTop = at; this.renderDetail();
  }
  renderDetail() { this.detail.innerHTML = ''; const e = this.entries.find((q) => q.key === this.picked[this.tab]); if (e) e.detail(); else this.add('p', 'count', this.tab === 'mend' ? 'Weapons, shields and armour wear out as they are used. Nothing is ever lost: a broken thing is only much weaker.' : ''); }
  row(id, title, sub, right, ok) { const b = document.createElement('button'); b.className = 'row-item' + (ok ? '' : ' no'); if (id) b.appendChild(this.icon(id, 40)); else this.add('span', '', '', b); const m = this.add('span', '', '', b); this.add('div', '', title, m); this.add('small', '', sub, m); this.add('span', ok ? 'ok' : '', right, b); return b; }
  wear(piece, cls, to) { const k = this.g.inventory.condition(piece), w = this.add('div', cls + (k <= 0.25 ? ' low-wear' : ''), undefined, to), i = this.add('i', '', undefined, w); i.style.transform = `scaleX(${k})`; }
  costs(needs) { const ul = this.add('ul', 'cost'); for (const id in needs) { const have = this.g.inventory.count(id), li = this.add('li', have < needs[id] ? 'short' : '', undefined, ul); this.add('span', '', ITEMS[id].name, li); this.add('span', '', `${have} / ${needs[id]}`, li); } }
  /** The numbers behind a piece of equipment, in words. */
  stats(id) {
    const e = EQUIPMENT[id]; if (!e) return; const pct = (v) => `${Math.round(v * 100)}%`, rows = [];
    if (e.slot === 'weapon') rows.push(['Damage', e.damage], ['Style', e.style === 'thrust' ? 'Thrust, long and narrow' : 'Sweep, hits several'], ['Speed', e.time < 0.35 ? 'Fast' : e.time < 0.5 ? 'Steady' : 'Slow']); if (e.slot === 'bow') rows.push(['Damage', e.damage], ['Full draw', `${e.draw} s`]);
    if (e.slot === 'shield') rows.push(['Blocks', pct(e.block)], ['Stamina cost', e.cost < 0.8 ? 'Low' : e.cost < 1 ? 'Middling' : 'High']); if (e.slot === 'armour') rows.push(['Takes off', `${pct(e.protect)} of each hit`]); rows.push(['Lasts', e.tool === 'torch' ? '8 minutes' : e.durability]);
    const dl = this.add('dl', 'stats'); for (const [a, b] of rows) { this.add('dt', '', a, dl); this.add('dd', '', String(b), dl); }
  }

  /* ---------- Carried ---------- */
  packEntries() {
    const g = this.g, inv = g.inventory, out = [], order = Object.keys(KIND_NAMES);
    for (const p of inv.gear) out.push({ key: 'g' + p.uid, kind: 'gear', build: () => this.slot(p.id, 1, p), detail: () => this.gearDetail(p) });
    for (const id of inv.items.keys()) out.push({ key: id, kind: ITEMS[id].kind, build: () => this.slot(id, inv.count(id)), detail: () => this.itemDetail(id) });
    for (const e of out) e.group = KIND_NAMES[e.kind]; return out.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
  }
  slot(id, n, piece) {
    const b = document.createElement('button'), i = ITEMS[id]; b.className = `slot ${i.rarity || ''}`; b.setAttribute('aria-label', `${i.name}, ${n}`); b.appendChild(this.icon(id, 62)); if (n > 1) this.add('span', 'qty', String(n), b);
    if (piece) { if (this.g.inventory.isWorn(piece)) this.add('span', 'worn', 'in use', b); if (piece.used) this.wear(piece, 'wear', b); } return b;
  }
  heading(id, count) { const i = ITEMS[id]; this.detail.appendChild(this.icon(id, 104)); this.add('h3', '', i.name); this.add('p', 'count', [count, i.rarity, i.weight ? `weighs ${i.weight}` : 'weighs nothing'].filter(Boolean).join(', ')); this.add('p', '', i.description); }
  inspectButton(id) { const i = ITEMS[id]; if (this.note && this.noteFor === id) this.add('p', 'thought', this.note); if (i.inspect) this.button('Inspect', () => { this.look = this.noteFor === id ? (this.look + 1) % i.inspect.length : 0; this.noteFor = id; this.note = i.inspect[this.look]; this.g.audio.play(id === 'relic' ? 'relic' : 'page'); this.renderDetail(); const n = this.detail.querySelector('button'); if (n) n.focus(); }); }
  itemDetail(id) {
    const g = this.g, inv = g.inventory, i = ITEMS[id], n = inv.count(id); this.heading(id, `Carrying ${n}${i.max ? ` of ${i.max}` : ''}`); this.inspectButton(id);
    if (i.use) this.button('Use', () => { inv.use(id, g); this.refresh('Use'); });
    if (i.kind === 'ammo') this.button(g.player.arrow === id ? 'Chosen' : 'Choose', () => { g.player.arrow = id; g.audio.play('click'); this.refresh('Drop'); }, g.player.arrow === id);
    if (!i.important) { this.button('Drop one', () => this.drop(id, 1)); if (n > 1) this.button(`Drop all ${n}`, () => this.drop(id, n)); }
  }
  drop(id, n) { const g = this.g; if (!g.inventory.remove(id, n)) return; g.loot.drop(g.player.x, g.player.y + 6, { [id]: n }); g.audio.play('rustle'); this.refresh('Drop one'); }
  gearDetail(p) {
    const g = this.g, inv = g.inventory, e = EQUIPMENT[p.id]; this.heading(p.id, inv.isWorn(p) ? 'In use' : 'Carrying 1'); this.stats(p.id); this.wear(p, 'wearbar', this.detail); this.add('p', 'count', inv.isBroken(p) ? 'Broken. It works badly until it is mended.' : `${Math.round(inv.condition(p) * 100)}% sound`);
    this.inspectButton(p.id); if (e.slot !== 'tool') this.button(inv.isWorn(p) ? 'Put away' : 'Equip', () => { inv.toggle(p); g.audio.play('click2'); this.refresh(inv.isWorn(p) ? 'Put away' : 'Equip'); });
    this.button('Drop', () => { inv.removePiece(p); g.loot.drop(g.player.x, g.player.y + 6, {}, undefined, null, [p]); g.audio.play('rustle'); this.refresh(); }, inv.isWorn(p));
  }

  /* ---------- Make and mend ---------- */
  makeEntries() {
    const g = this.g, c = g.crafting, places = { hand: 'Anywhere', fire: 'At a fire', bench: 'At a workbench' };
    return c.list().map((r) => { const why = c.problem(r), pack = PACKS.find((p) => p.makes === r.makes), name = pack ? pack.name : ITEMS[r.makes].name; return { key: r.makes, group: places[r.at], at: r.at, build: () => this.row(r.makes, name + (r.n ? ` ×${r.n}` : ''), Object.entries(r.needs).map(([id, n]) => `${n} ${ITEMS[id].name}`).join(', '), why ? '' : 'Ready', !why), detail: () => {
      this.detail.appendChild(this.icon(r.makes, 104)); this.add('h3', '', name); this.add('p', '', pack ? pack.description : ITEMS[r.makes].description); if (!pack) this.stats(r.makes); this.costs(r.needs); if (why) this.add('p', 'count', why + '.'); this.button('Make', () => { if (c.make(r)) this.refresh('Make'); }, why);
    } }; }).sort((a, b) => ['hand', 'fire', 'bench'].indexOf(a.at) - ['hand', 'fire', 'bench'].indexOf(b.at));
  }
  mendEntries() {
    const g = this.g, inv = g.inventory;
    return inv.gear.filter((p) => inv.repairCost(p)).sort((a, b) => inv.condition(a) - inv.condition(b)).map((p) => { const cost = inv.repairCost(p), ok = inv.canPay(cost), name = ITEMS[p.id].name; return { key: 'g' + p.uid, build: () => { const b = this.row(p.id, name, Object.entries(cost).map(([id, n]) => `${n} ${ITEMS[id].name}`).join(', '), inv.isBroken(p) ? 'Broken' : `${Math.round(inv.condition(p) * 100)}%`, ok); return b; }, detail: () => {
      this.detail.appendChild(this.icon(p.id, 104)); this.add('h3', '', name); this.wear(p, 'wearbar', this.detail); this.add('p', 'count', inv.isBroken(p) ? 'Broken' : `${Math.round(inv.condition(p) * 100)}% sound`); this.costs(cost); this.button('Mend', () => { g.crafting.repair(p); this.refresh('Mend'); }, !ok);
    } }; });
  }

  /* ---------- Yourself ---------- */
  selfEntries() {
    const g = this.g, k = g.skills;
    return SKILLS.map((s) => { const n = k.level(s.id), cost = k.nextCost(s.id), can = cost && k.free >= cost; return { key: s.id, group: `Insight to spend: ${k.free}`, build: () => { const b = this.row(null, s.name, s.step, '●'.repeat(n) + '○'.repeat(SKILL_COSTS.length - n), true); b.style.gridTemplateColumns = '0 1fr auto'; b.lastChild.className = 'pips'; return b; }, detail: () => {
      const p = g.player, e = (slot) => { const q = g.inventory.inSlot(slot); return q ? ITEMS[q.id].name : 'Nothing'; }; this.add('h3', '', s.name); this.add('p', '', s.text); this.add('p', 'count', `${s.step} for each level. Level ${n} of ${SKILL_COSTS.length}.`);
      this.button(cost ? `Learn (${cost} insight)` : 'Nothing more to learn', () => { if (k.raise(s.id)) this.refresh('Learn'); }, !can); this.add('p', 'count', 'Insight comes from places, people and hard fights. Hunting the same animal twice teaches you nothing.');
      const dl = this.add('dl', 'stats'); for (const [a, b] of [['Health', `${Math.round(p.health)} / ${p.maxHealth}`], ['Stamina', p.maxStamina], ['Weapon', e('weapon')], ['Bow', e('bow')], ['Shield', e('shield')], ['Armour', e('armour')]]) { this.add('dt', '', a, dl); this.add('dd', '', String(b), dl); }
    } }; });
  }
}
