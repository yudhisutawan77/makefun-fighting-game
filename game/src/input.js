// Keyboard + mouse input for two players on one keyboard.
// P1: A/D move, W jump, S block (hold), F jab, G sweep, H special.
//     Jab while walking toward the opponent becomes a lunge.
// P2: arrows move/jump/block, comma jab, period sweep, slash special.
import { VIEW } from './config.js';

export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  jab: 'KeyF', sweep: 'KeyG', special: 'KeyH',
};
export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  jab: 'Comma', sweep: 'Period', special: 'Slash',
};

// Attack presses stay buffered for a few frames so an input that lands
// just before the fighter recovers still comes out when you mean it.
const BUFFER_FRAMES = 6;

function blankPad() {
  return {
    left: false, right: false, jump: false, block: false,
    jab: 0, sweep: 0, special: 0,
  };
}

/** Reads the keyboard into two per-player pads, plus mouse clicks. */
export class Input {
  constructor() {
    this.keys = new Set();
    this.p1 = blankPad();
    this.p2 = blankPad();
    this.click = null; // { x, y } of the latest click, consumed by the game
    this.anyKey = false; // set on any keydown, for "press any key" screens
    this.onKeyDown = (event) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
      if (event.repeat) return;
      this.keys.add(event.code);
      this.anyKey = true;
      this.press(this.p1, P1_KEYS, event.code);
      this.press(this.p2, P2_KEYS, event.code);
    };
    this.onKeyUp = (event) => {
      this.keys.delete(event.code);
    };
    this.onMouseDown = (event) => {
      const rect = event.target.getBoundingClientRect();
      const scaleX = VIEW.width / rect.width;
      const scaleY = VIEW.height / rect.height;
      this.click = {
        x: (event.clientX - rect.left) * scaleX,
        y: (event.clientY - rect.top) * scaleY,
      };
      this.anyKey = true;
    };
  }

  attach(canvas) {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    canvas.addEventListener('mousedown', this.onMouseDown);
  }

  press(pad, map, code) {
    if (code === map.jab) pad.jab = BUFFER_FRAMES;
    else if (code === map.sweep) pad.sweep = BUFFER_FRAMES;
    else if (code === map.special) pad.special = BUFFER_FRAMES;
  }

  /** Refresh held keys and age the attack buffers. Call once per frame. */
  poll() {
    for (const [pad, map] of [[this.p1, P1_KEYS], [this.p2, P2_KEYS]]) {
      pad.left = this.keys.has(map.left);
      pad.right = this.keys.has(map.right);
      pad.jump = this.keys.has(map.jump);
      pad.block = this.keys.has(map.block);
      if (pad.jab > 0) pad.jab -= 1;
      if (pad.sweep > 0) pad.sweep -= 1;
      if (pad.special > 0) pad.special -= 1;
    }
  }

  /** Take and clear the buffered attack for a pad, if any. */
  takeAttack(pad) {
    if (pad.special > 0) { pad.special = 0; return 'special'; }
    if (pad.sweep > 0) { pad.sweep = 0; return 'sweep'; }
    if (pad.jab > 0) { pad.jab = 0; return 'jab'; }
    return null;
  }

  takeClick() {
    const click = this.click;
    this.click = null;
    return click;
  }

  clearAnyKey() { this.anyKey = false; }
}
