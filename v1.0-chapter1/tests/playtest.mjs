// playtest.mjs — plays and checks the game automatically.
//   node tests/playtest.mjs            all four suites, at the same time
//   node tests/playtest.mjs story      just one (movement, interface, saving, story)
import { readFileSync } from 'node:fs';
import { openGame, sleep } from './browser.mjs';
const BOT = readFileSync(new URL('./bot.js', import.meta.url), 'utf8');

const suites = {
  async movement(g, ok) {
    await g.run('game.newGame(); bot.stopClock(); bot.skipOpening()');
    ok('opening ends and gives control', await g.run('game.playerHasControl && game.state.has("opening-done")'));
    const speeds = await g.run(`(async () => { const out = {}; const at = game.map.places.prints;
      for (const [n, k] of Object.entries({ up:['KeyW'], down:['KeyS'], left:['KeyA'], right:['KeyD'], arrows:['ArrowRight'], diagonal:['KeyS','KeyD'], sprint:['KeyD','ShiftLeft'] })) {
        bot.teleport(at.x - 30, at.y + 110); game.player.stamina = 100; bot.hold(k); await bot.step(30); const x = game.player.x, y = game.player.y; await bot.step(15); out[n] = Math.hypot(game.player.x - x, game.player.y - y) * 4; bot.hold([]); await bot.step(20); } return out; })()`);
    for (const d of ['up', 'down', 'left', 'right', 'arrows']) ok(`moves ${d}`, speeds[d] > 100, speeds[d]);
    ok('diagonal is not faster', speeds.diagonal <= speeds.right * 1.03, `${speeds.diagonal.toFixed(0)} vs ${speeds.right.toFixed(0)}`);
    ok('sprint is faster', speeds.sprint > speeds.right * 1.5, speeds.sprint.toFixed(0));
    const fr = await g.run(`(() => { const r = []; for (const hz of [30, 60, 144]) { bot.teleport(3200, game.map.places.prints.y + 120); bot.hold(['KeyD']); const x = game.player.x; for (let i = 0; i < hz; i++) game.update(1 / hz); r.push(game.player.x - x); bot.hold([]); for (let i = 0; i < 30; i++) game.update(1/60); } return r; })()`);
    ok('same distance at 30, 60 and 144 FPS', Math.max(...fr) - Math.min(...fr) < 6, fr.map((n) => n.toFixed(1)).join(' '));
    ok('stamina drains, then returns', await g.run(`(async () => { bot.teleport(3200, game.map.places.prints.y + 120); game.player.stamina = 100; bot.hold(['KeyD','ShiftLeft']); await bot.seconds(1.5); const low = game.player.stamina; bot.hold([]); await bot.seconds(4); return low < 85 && game.player.stamina > 99; })()`));
    ok('dodge moves, costs stamina and protects', await g.run(`(async () => { const p = game.player; bot.teleport(3200, game.map.places.prints.y + 120); const x = p.x; bot.hold(['KeyD']); await bot.step(2); tap('Space'); await bot.step(3); const safe = !p.takeDamage(10, p.x - 5, p.y, game) && p.health === 100; bot.hold([]); await bot.step(30); return safe && p.x - x > 80 && p.stamina < 85; })()`));
    ok('never ends up inside anything solid', await g.run(`(async () => { const rng = makeRng(5), p = game.player; game.state.flags.add('met-hollowfang'); game.state.flags.add('hollowfang-defeated'); game.hollowfang.layDead(); let bad = 0;
      for (let t = 0; t < 70; t++) { const x = rng.range(900, 6300), y = rng.range(900, 5400); if (game.map.clearance(x, y) < 40) continue; bot.teleport(x, y); for (let k = 0; k < 4; k++) { bot.hold([rng.pick(['KeyW','KeyS']), rng.pick(['KeyA','KeyD']), 'ShiftLeft']); p.stamina = 100; await bot.step(30); if (game.dialogue.active) game.dialogue.reset();
        let deep = 0; game.map.colliders.forEach(p.x-20,p.y-20,p.x+20,p.y+20,(c)=>{ if (c.r && c.active !== false) deep = Math.max(deep, c.r + 10 - distance(c.x,c.y,p.x,p.y)); }); if (deep > 4 || game.map.clearance(p.x, p.y) < 3) bad++; } } bot.hold([]); return bad === 0 || 'overlaps: ' + bad; })()`));
    ok('cannot leave the island in any direction', await g.run(`(async () => { const p = game.player, out = []; for (const [x, y, k] of [[3300,5400,'KeyS'],[1400,3050,'KeyA'],[5300,4700,'KeyD'],[3000,900,'KeyW']]) { bot.teleport(x, y); for (let i = 0; i < 12; i++) { p.stamina = 100; p.health = 100; bot.hold([k, 'ShiftLeft']); await bot.step(60); if (game.dialogue.active) game.dialogue.reset(); } out.push(game.map.clearance(p.x, p.y) > 3 && p.x > 0 && p.y > 0); } bot.hold([]); return out.every(Boolean) || out.join(); })()`));
    ok('camera follows the player', await g.run(`(async () => { bot.teleport(3300, 5300); await bot.seconds(1.5); const c = game.camera; return Math.abs(c.x - game.player.x) < 40 && Math.abs(c.y - game.player.y) < 60; })()`));
  },

  async interface(g, ok) {
    const soon = (c) => g.until(c, 1500).catch(() => false);          // a key press is acted on at the next frame
    ok('splash screen first', await g.run('game.menus.current === "splash"')); await g.press('KeyB'); ok('any key opens the menu', await g.run('game.menus.current === "title"'));
    ok('Continue is off without a save', await g.run('document.querySelector("#title [data-action=continue]").disabled'));
    await g.run('document.querySelector("#title [data-action=settings]").click()'); ok('settings open from title', await g.run('game.menus.current === "settings"'));
    await g.run(`(() => { const s = (id, v, e) => { const x = document.getElementById(id); x.value = v; x.dispatchEvent(new Event(e)); }; s('set-master', 35, 'input'); s('set-music', 10, 'input'); s('set-sfx', 55, 'input'); s('set-resolution', '720', 'change'); })()`);
    ok('settings apply', await g.run('Settings.values.master === 0.35 && Settings.values.music === 0.1 && game.canvas.height === 720'));
    await sleep(160); await g.press('Escape'); ok('Escape goes back', await soon('game.menus.current === "title"'));
    await g.run('document.querySelector("#title [data-action=splash]").click()'); ok('Quit to Title returns to splash', await g.run('game.menus.current === "splash"'));
    await sleep(160); await g.press('KeyB'); await g.run('document.querySelector("#title [data-action=new]").click()'); ok('New Game starts', await g.run('game.mode === "cutscene"'));
    await sleep(200); await g.press('Enter'); for (let i = 0; i < 12 && !(await g.run('game.playerHasControl')); i++) { await sleep(350); await g.press('KeyE'); }
    ok('opening can be skipped with Enter', await g.run('game.playerHasControl')); await g.press('KeyI'); ok('I opens the inventory', await soon('game.menus.current === "inventory" && document.querySelectorAll("#inventory-list .slot").length === 1'));
    ok('item shows name, count and description', await g.run('/Spear.*Carrying 1.*driftwood/s.test(document.getElementById("inventory-detail").textContent)')); await sleep(160); await g.press('KeyI'); ok('I closes it', await soon('!game.menus.current'));
    await g.press('KeyJ'); ok('J opens the journal on quests', await soon('game.menus.current === "journal" && /Explore the beach/.test(document.getElementById("journal-body").textContent)'));
    ok('three journal sections', await g.run('[...document.querySelectorAll("#journal [data-tab]")].map((t) => { t.click(); return document.getElementById("journal-body").children.length > 0; }).join() === "true,true,true"')); await sleep(160); await g.press('Escape');
    await g.press('Escape'); ok('Escape pauses', await soon('game.menus.current === "pause"')); const t1 = await g.run('game.state.playTime'); await sleep(250); ok('time stops while paused', (await g.run('game.state.playTime')) === t1);
    await g.run('document.querySelector("#pause [data-action=save]").click()'); ok('manual save works', await g.run('/saved/i.test(document.getElementById("save-status").textContent)'));
    ok('every sound plays, and is audible', await g.run(`(async () => { const a = game.audio; a.start(); if (!a.ready) return 'no audio'; a.master.gain.value = 1; const an = a.ctx.createAnalyser(); a.master.connect(an); const b = new Float32Array(an.fftSize), bad = []; for (const n in a.sounds) { try { a.sounds[n].call(a, { surface: 'sand' }); } catch (e) { bad.push(n + ': ' + e.message); } } a.voice(1); let peak = 0; for (let i = 0; i < 12; i++) { await new Promise((r) => setTimeout(r, 60)); an.getFloatTimeDomainData(b); for (const v of b) peak = Math.max(peak, Math.abs(v)); } a.applySettings(); return bad.length ? bad.join('; ') : peak > 0.01 || 'silent, peak ' + peak; })()`));
    ok('every button has an action that exists', await g.run('[...document.querySelectorAll("[data-action]")].every((b) => typeof game.menus.actions[b.dataset.action] === "function")'));
    await sleep(160); await g.press('Escape'); ok('Escape resumes', await soon('!game.menus.current && game.playerHasControl'));
    const x0 = await g.run('game.player.x'); await g.down('KeyD'); await sleep(400); await g.up('KeyD'); ok('real key presses move the player', (await g.run('game.player.x')) - x0 > 20);
    await g.click(1200, 450); ok('left click attacks towards the pointer', await g.until('game.player.attackTime > 0 && Math.cos(game.player.aim) > 0.9', 700).catch(() => false));
    await g.send('Emulation.setDeviceMetricsOverride', { width: 900, height: 700, deviceScaleFactor: 1, mobile: false }); await sleep(250); ok('window can be resized', await g.run('Math.abs(game.canvas.width / game.canvas.height - 900 / 700) < 0.01'));
    await g.press('Escape'); await g.run('document.querySelector("#pause [data-action=quit]").click()'); ok('leaving asks first', await g.run('game.menus.current === "confirm"')); await g.run('document.querySelector("#confirm [data-action=yes]").click()'); ok('returns to the title', await g.run('game.mode === "title"'));
    ok('New Game over a save asks first', await g.run('document.querySelector("#title [data-action=new]").click(), game.menus.current === "confirm"')); const before = await g.run('localStorage.getItem(CONFIG.saveKey)'); await g.run('document.querySelector("#confirm [data-action=no]").click()'); ok('cancelling leaves the save alone', (await g.run('localStorage.getItem(CONFIG.saveKey)')) === before);
  },

  async saving(g, ok) {
    await g.run('game.newGame(); bot.stopClock(); bot.skipOpening()');
    await g.run(`(async () => { await bot.use('relic'); await bot.use('driftwood'); await bot.use('boat'); await bot.use('footprints'); game.player.health = 61; game.enemies.find((e) => e.id === 'crab-1').takeDamage(999, 0, 0); await bot.step(3); game.save(); })()`);
    const snap = 'JSON.stringify([game.inventory.serialize(), game.journal.serialize(), [...game.state.flags].sort(), game.quests.index, Math.round(game.player.health), Math.round(game.player.x), Math.round(game.player.y)])';
    const a = await g.run(snap); ok('collecting fills the inventory', /"relic":1/.test(a) && /"wood":3/.test(a)); ok('quest moved to the footprints', await g.run('game.quests.current.id === "footprints"'));
    await g.run('Settings.set("sfx", 0.25)'); await g.load(); await g.run(BOT + ';window.bot = bot; window.tap = tap; 1');
    ok('settings survive a refresh', await g.run('Settings.values.sfx === 0.25')); await g.run('game.continueGame(); bot.stopClock(); bot.seconds(1.5)'); const b = await g.run(snap); ok('everything survives a refresh', a.replace(/"visited-[a-z]+",?/g, '') === b.replace(/"visited-[a-z]+",?/g, ''), a === b ? '' : `\n   ${a}\n   ${b}`);
    ok('defeated enemy stays defeated', await g.run('!game.enemies.some((e) => e.id === "crab-1") && game.enemies.some((e) => e.id === "crab-0")')); ok('collected items do not return', await g.run('!game.interactions.list.find((i) => i.id === "relic").when()'));
    ok('death keeps the save and restarts', await g.run(`(async () => { const s = localStorage.getItem(CONFIG.saveKey); game.player.safeTime = 0; game.player.takeDamage(500, 0, 0, game); for (let i = 0; i < 400 && game.menus.current !== 'death'; i++) await bot.step(); const shown = game.menus.current === 'death', same = localStorage.getItem(CONFIG.saveKey) === s; document.querySelector('#death [data-action=retry]').click(); await bot.seconds(2); return shown && same && game.playerHasControl && game.player.health === 100 && game.inventory.count('relic') === 1; })()`));
    ok('a damaged save falls back to the backup', await g.run('game.save(), game.save(), localStorage.setItem(CONFIG.saveKey, "{broken"), SaveSystem.load().status === "recovered"')); ok('nonsense data is refused, not a crash', await g.run('localStorage.setItem(CONFIG.saveKey, JSON.stringify({ version: 1, flags: "x", player: {} })), localStorage.setItem(CONFIG.backupKey, "[]"), game.toTitle(), game.menus.current === "title" && document.querySelector("#title [data-action=continue]").disabled'));
    ok('blocked storage does not crash', await g.run(`(() => { const f = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new Error('full'); }; const r = game.newGame() === undefined && game.save() === false; Storage.prototype.setItem = f; return r; })()`));
  },

  async story(g, ok) {
    const T = 'ISLAND.trails'; await g.run('game.newGame(); bot.stopClock(); bot.skipOpening()');
    const step = async (name, code) => { let r, d = ''; try { r = await g.run(`(async () => { ${code} })()`); } catch (e) { r = false; d = e.message.split('\n')[0]; } ok(name, r === true, d || r); return r === true; };
    await step('all six beach objects respond', `for (const id of ['boat','relic','driftwood','symbol','footprints','bloodrock']) await bot.use(id); return game.journal.discoveries.length === 6 && game.quests.current.id === 'footprints' || game.quests.current.id;`);
    await step('the trail leads to the campsite', `await bot.trail(${T}[0].points.slice(1)); return game.quests.current.id === 'camp' || game.quests.current.id;`);
    await step('every campsite object responds', `for (const id of ['backpack','shelter','lantern','papers','box']) await bot.use(id); return game.journal.documents.includes('note') && game.quests.current.id === 'deeper' || game.quests.current.id;`);
    await step('the fire can be lit and hardens the spear', `await bot.use('branch-0'); await bot.use('branch-1'); await bot.use('campfire'); const lit = game.state.has('fire-lit'); await bot.walk(game.map.places.campfire.x, game.map.places.campfire.y, { near: 1, stopAt: () => game.interactions.nearest && game.interactions.nearest.id === 'campfire' }); tap('KeyE'); await bot.seconds(1); [...document.querySelectorAll('#dialogue-choices button')].find((b) => /Harden/.test(b.textContent)).click(); await bot.step(3); await bot.read(); return lit && game.state.has('spear-hardened');`);
    await step('roots close the pass before the fight', `return game.maps.island.rootBarrier.active === true;`);
    await step('the Hollowfang encounter begins', `await bot.use('giantprints'); await bot.walk(3190, 3090, { near: 60 }); await bot.walk(3330, 2880, { near: 60 }); await bot.walk(3480, 2680, { near: 60 }); await bot.walk(3700, 2420, { near: 60, stopAt: () => game.state.has('met-hollowfang') }); await bot.read(); return game.state.has('shadow-crossed') && game.hollowfang.fighting && game.quests.current.id === 'hollowfang' || game.hollowfang.state;`);
    await step('saving is refused mid-fight', `return game.canSave === false;`);
    await step('it can kill a player who does nothing', `const p = game.player; let t = 0; while (!p.dead && t++ < 60 * 60) await bot.step(); const d = p.dead; for (let i = 0; i < 400 && game.menus.current !== 'death'; i++) await bot.step(); return d && game.menus.current === 'death' || 'health ' + p.health;`);
    await step('retry returns to the fight without the intro', `document.querySelector('#death [data-action=retry]').click(); await bot.seconds(2); return game.hollowfang.fighting && game.player.health === 100 || game.hollowfang.state + ' ' + game.mode;`);
    await step('a player who dodges can win', `window.fightTime = await bot.fight(game.hollowfang); window.fightHp = game.player.health; return game.hollowfang.dead && !game.player.dead || 'boss ' + game.hollowfang.health + ' player ' + game.player.health;`);
    console.log(`     (fight lasted ${(await g.run('fightTime')).toFixed(0)} s, player finished on ${await g.run('fightHp')} health)`);
    await step('it can be examined, and the roots open', `await bot.seconds(5); await bot.use('corpse'); return game.quests.current.id === 'ruins' && game.maps.island.rootBarrier.active === false || game.quests.current.id;`);
    await step('the pass leads to the ruins', `await bot.trail([[3700,2200],[3710,2000],[3700,1720],[3660,1480],[3540,1250]]); return regionAt(game.map, game.player.x, game.player.y).id === 'ruins';`);
    await step('statue and inscription respond', `await bot.use('statue'); await bot.use('inscription'); return game.journal.documents.includes('inscription');`);
    await step('the gate opens and is an entrance', `await bot.walk(3500, 1120); await bot.use('gate'); const open = game.state.has('gate-open') && game.quests.current.id === 'voice'; await bot.use('gate'); return open && game.map.id === 'chamber';`);
    await step('the chamber can be left and re-entered', `await bot.use('way-out'); const out = game.map.id === 'island'; await bot.use('gate'); return out && game.map.id === 'chamber';`);
    await step('the tablet plays the ending', `await bot.walk(750, 700); await bot.use('tablet'); return game.menus.current === 'ending' && game.state.has('chapter-1-complete') && !game.quests.current;`);
    await step('exploring can continue', `document.querySelector('#ending [data-action=explore]').click(); await bot.seconds(3); return game.playerHasControl && game.map.id === 'island' && game.renderer.fade === 0;`);
    await step('the completed save loads, body still there', `game.toTitle(); game.continueGame(); await bot.seconds(2); return game.hollowfang.dead && !game.quests.current && game.journal.discoveries.includes('voice');`);
    await step('optional places respond', `for (const id of ['pond','stones','cairns','grove','wreck']) { const o = game.interactions.list.find((i) => i.id === id); bot.teleport(o.x + 12, o.y + 26); await bot.step(5); await bot.use(id); } return game.journal.documents.includes('log');`);
    await step('every plant and branch can be collected', `for (const o of [...game.interactions.list].filter((i) => /^(leaf|branch)-/.test(i.id) && i.when())) { bot.teleport(o.x + 8, o.y + 14); await bot.step(4); await bot.use(o.id); } return game.state.count('took-leaf-') === 12 && game.state.count('took-branch-') === 5;`);
    await step('the water after sunset is not safe', `bot.teleport(3300, game.map.shoreY(3300) + 12); await bot.step(5); const h = game.player.health; await bot.seconds(4); await bot.read(); return game.player.health < h && game.journal.discoveries.includes('water');`);
    await step('a shalecrab can be fought', `const c = game.enemies.find((e) => e.id === 'crab-0'); bot.teleport(c.x - 60, c.y); for (let i = 0; i < 60 * 25 && !c.dead; i++) { const p = game.player; p.facing = Math.atan2(c.y - p.y, c.x - p.x); bot.hold(c.distanceTo(p.x, p.y) > 46 ? bot.dirKeys(c.x - p.x, c.y - p.y) : []); tap('KeyF'); await bot.step(); } bot.hold([]); return c.dead && game.state.has('defeated-crab-0');`);
  }
};

async function runSuite(name) {
  const lines = []; let failed = 0; const g = await openGame({ width: 1280, height: 720 }), t = Date.now();
  const ok = (label, pass, detail) => { if (pass !== true) failed++; lines.push(`  ${pass === true ? 'ok  ' : 'FAIL'} ${label}${pass === true ? '' : '  ->  ' + (detail ?? pass)}`); };
  const log = console.log; try { await g.load(); await g.run(BOT + ';window.bot = bot; window.tap = tap; 1'); await suites[name](g, ok); } catch (e) { failed++; lines.push('  FAIL suite stopped: ' + e.message); }
  ok('no errors in the browser console', g.errors.length === 0, g.errors.slice(0, 3).join('\n')); await g.close(); log(`${name} (${((Date.now() - t) / 1000).toFixed(0)} s)\n${lines.join('\n')}`); return failed;
}
const names = process.argv[2] ? [process.argv[2]] : Object.keys(suites), results = await Promise.all(names.map(runSuite)), bad = results.reduce((a, b) => a + b, 0);
console.log(bad ? `\n${bad} check(s) failed` : '\nEverything passed'); process.exit(bad ? 1 : 0);
