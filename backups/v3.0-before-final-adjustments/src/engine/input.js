'use strict';
/*
 * input.js — turns raw keyboard and mouse events into named actions.
 *
 * The rest of the game asks "is `sprint` held?" rather than "is ShiftLeft held?",
 * so controls can be changed here and nowhere else.
 */
const KEY_BINDINGS = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  dodge: ['Space'],
  interact: ['KeyE'],
  inventory: ['KeyI'],
  journal: ['KeyJ'],
  heal: ['KeyH'],
  attackKey: ['KeyF'],         // hold for a heavy attack, or to draw a bow
  guard: ['KeyG'],             // same as the right mouse button
  swap: ['KeyQ'],
  melee: ['Digit1'],
  bow: ['Digit2'],
  sneak: ['KeyX'],
  toss: ['KeyZ'],               // throw a stone to make a noise
  arrows: ['KeyR'],
  torch: ['KeyT'],
  map: ['KeyM'],
  craft: ['KeyC'],
  pause: ['Escape', 'KeyP'],   // P as well, because browsers use Escape to leave fullscreen
  confirm: ['KeyE', 'Enter', 'Space'],
  debug: ['F3']
};

class Input {
  constructor(canvas) {
    this.held = new Set();      // keys currently down
    this.pressed = new Set();   // keys that went down since the last frame
    this.mouse = { x: 0, y: 0, clicked: false, left: false, right: false };   // left/right = held down now
    this.onAnyInput = null;

    window.addEventListener('keydown', (e) => {
      if (this.onAnyInput) this.onAnyInput();
      // Leave browser shortcuts such as Cmd+R alone.
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const overUi = document.activeElement && /BUTTON|INPUT|SELECT/.test(document.activeElement.tagName);
      if (!overUi && ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'F3'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.held.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      this.held.delete(e.code);
      // macOS never reports key-up for keys released while Cmd is held.
      if (e.key === 'Meta') this.release();
    });
    // If the window loses focus we would never hear the key being released.
    window.addEventListener('blur', () => this.release());

    window.addEventListener('mousemove', (e) => { this.mouse.x = e.clientX; this.mouse.y = e.clientY; if (this.clock) this.mouse.moved = this.clock(); });
    canvas.addEventListener('mousedown', (e) => {
      if (this.onAnyInput) this.onAnyInput();
      this.mouse.x = e.clientX; this.mouse.y = e.clientY;
      // On a Mac, Control-click counts as a right click.
      if (e.button === 0 && !e.ctrlKey) { this.mouse.clicked = true; this.mouse.left = true; } else if (e.button === 2 || e.ctrlKey) this.mouse.right = true;
    });
    window.addEventListener('mouseup', (e) => { if (e.button === 0) this.mouse.left = false; if (e.button === 2 || e.ctrlKey) this.mouse.right = false; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  /** Let go of everything, for example when a menu opens. */
  release() { this.held.clear(); this.mouse.left = this.mouse.right = false; }
  isHeld(action) { return KEY_BINDINGS[action].some((k) => this.held.has(k)); }
  wasPressed(action) { return KEY_BINDINGS[action].some((k) => this.pressed.has(k)); }

  /** Use up a key press so nothing else reacts to it this frame. */
  consume(action) { for (const k of KEY_BINDINGS[action]) this.pressed.delete(k); }

  /** Movement as a direction no longer than 1, so diagonals are not faster. */
  moveVector(out) {
    let x = (this.isHeld('right') ? 1 : 0) - (this.isHeld('left') ? 1 : 0);
    let y = (this.isHeld('down') ? 1 : 0) - (this.isHeld('up') ? 1 : 0);
    if (x && y) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
    out.x = x; out.y = y;
    return out;
  }
  endFrame() { this.pressed.clear(); this.mouse.clicked = false; }
}
