'use strict';
/*
 * epilogue.js — the end of Chapter 1 remembers what you did.
 *
 *   echoes  lines after the voice in the chamber, which change with what you found
 *   cliff   a line after the figure on the cliff, if you met the person it might be
 *   fill    the list on the end-of-chapter screen: "What the island will remember"
 *
 * Everything here only reads story flags, so it works with any save.
 */
const Epilogue = {
  echoes(st) {
    const has = (f) => st.has(f), out = [];
    out.push(has('heard-tape') ? 'I know that voice. It is the voice on the tape. It is mine.' : 'I know that voice. I do not know how.');
    if (has('found-orders') || has('heard-tape2')) out.push('"When the seventh wakes, the watch ends."');
    if (has('maren-promised')) out.push('I promised her I would not come here. I am standing exactly where I promised.');
    else if (has('oda-truth')) out.push('Oda said I opened this door once before. I hoped she was wrong.');
    return out;
  },
  cliff(st) {
    if (st.has('maren-promised')) return ['Maren. She came anyway.', 'She is not looking at me. She is looking at what is standing behind me.'];
    if (st.has('met-maren')) return ['Maren, or somebody wearing red. Gone before I can be sure.'];
    return null;
  },
  /** One line for every choice that changed something. Only things you actually did are listed. */
  lines(st) {
    const has = (f) => st.has(f), out = [];
    if (has('causeway-open') && !has('hollowfang-defeated')) out.push('You reached the door without fighting the beast that guards it. It is still lying across the north trail.');
    else if (has('hollowfang-defeated')) out.push('The Hollowfang is dead. The north trail is open to anything now.');
    if (has('hart-killed')) out.push('Pike has the Pale Hart\u2019s antlers over his door. He tells everyone who will listen.');
    else if (has('hart-spared')) out.push('The Pale Hart walked away into the trees, and Pike ' + (has('hart-truth') ? 'knows why.' : 'still thinks it got away.'));
    if (has('lanterns-named')) out.push('Eleven lanterns burn on the great tree, and the forest has stopped watching you.');
    else if (has('lanterns-lit')) out.push('Some of the lanterns on the great tree are lit. Some are still dark, waiting for names.');
    if (has('reed-pact') && !has('reed-provoked')) out.push('The mirefolk of the Reed Ring let you walk among them.');
    else if (has('reed-provoked')) out.push('The mirefolk will not forget what you did after they trusted you.');
    if (has('traps-back')) out.push('Nan Tull has her eel traps back, and has said something almost kind.');
    if (has('bram-saved')) out.push('Bram Weller is alive, and selling things at Harrow\u2019s Rest to anyone who passes.');
    else if (has('bram-fled')) out.push('Bram Weller ran, and nobody has seen him since. His pack is still on the road.');
    if (has('oda-truth')) out.push('Oda knows that you do not remember her. She decided to teach you anyway.');
    else if (has('oda-lied')) out.push('Oda thinks you remember her.');
    else if (has('oda-forced')) out.push('You broke into Oda\u2019s observatory. She has not forgiven you.');
    if (has('maren-promised')) out.push('You made Maren a promise, and broke it.');
    else if (has('maren-refused')) out.push('You told Maren you would find out for yourself. She did not try to stop you.');
    if (!out.length) out.push('Very little. You went straight to the door.');
    return out;
  },
  fill(el, st) { if (!el) return; el.textContent = ''; for (const t of this.lines(st)) { const li = document.createElement('li'); li.textContent = t; el.appendChild(li); } }
};
