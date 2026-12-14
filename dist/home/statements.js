// The screen between the brain flight and Selected work: three centered lines
// that rise in word by word, one after another, on the journey's scroll clock,
// then leave together before Selected work appears.
const clamp = value => Math.min(1, Math.max(0, value));
const range = (value, start, end) => clamp((value - start) / (end - start));
const ease = value => 1 - (1 - clamp(value)) ** 3;

const count = Math.max(1, document.querySelectorAll('.intro-block').length);
const step = .7 / count;
// Each line rises in its own window; every line leaves in the final stretch.
export const statementWindows = Array.from({ length: count }, (_, index) => ({
  enter: [.03 + index * step, .03 + index * step + step * .75],
  exit: [.8, .96],
  hold: .03 + (index + 1) * step - step * .1,
}));

function splitWords(paragraph) {
  const words = [];
  const walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    const fragment = document.createDocumentFragment();
    for (const part of node.textContent.split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) { fragment.append(part); continue; }
      const mask = document.createElement('span');
      mask.className = 'intro-word';
      const inner = document.createElement('span');
      inner.className = 'intro-word-inner';
      inner.textContent = part;
      mask.append(inner);
      fragment.append(mask);
      words.push(inner);
    }
    node.replaceWith(fragment);
  }
  return words;
}

export function createStatements(section) {
  const blocks = [...section.querySelectorAll('.intro-block')].map(paragraph => ({ paragraph, words: splitWords(paragraph) }));
  // The lead line and the closing question scramble under the cursor.
  const waves = new Map();
  section.querySelectorAll('.intro-lead, .intro-ask').forEach(block => waves.set(block, createAskScramble(block)));
  // Touch screens: each scrambling line plays its wave once, the first time it
  // has fully risen, as a hint that it reacts to a tap.
  const hinted = new Set();
  const touch = matchMedia('(hover: none)').matches;
  let last = '';
  return {
    render(progress, reduced) {
      const key = reduced ? 'r' : progress.toFixed(4);
      if (key === last) return;
      last = key;
      section.classList.toggle('is-static', reduced);
      section.style.visibility = progress > 0 && progress < 1 ? 'visible' : 'hidden';
      if (reduced) return;
      blocks.forEach(({ paragraph, words }, index) => {
        const { enter, exit } = statementWindows[index];
        const inProgress = range(progress, enter[0], enter[1]);
        const outProgress = range(progress, exit[0], exit[1]);
        paragraph.style.visibility = inProgress > 0 && outProgress < 1 ? 'visible' : 'hidden';
        const wave = waves.get(paragraph);
        if (touch && wave && inProgress >= 1 && outProgress <= 0 && !hinted.has(paragraph)) {
          hinted.add(paragraph);
          setTimeout(() => wave.hint(), 350);
        }
        const spread = .5, total = words.length;
        words.forEach((word, wordIndex) => {
          const offset = wordIndex / Math.max(1, total - 1) * spread;
          const rise = ease(inProgress * (1 + spread) - offset);
          const leave = ease(outProgress * (1 + spread) - offset);
          word.style.transform = `translateY(${((1 - rise) * 115 - leave * 115).toFixed(2)}%)`;
        });
      });
    },
  };
}

// The lead line and "What should we learn about your users?" scramble under the cursor, like the
// greeting on the opening screen. Each letter keeps its measured width, so the
// swapped characters never move the line.
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!<>-_/[{}]=+*^?#|';
const ACCENTS = ['#2340d8', '#c4470f', '#1f9e8a', '#b08a1e'];
export function createAskScramble(block) {
  if (!block || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const glyphs = [];
  block.querySelectorAll('.intro-word-inner').forEach(word => {
    const text = word.textContent;
    word.textContent = '';
    for (const char of text) {
      const span = document.createElement('span');
      span.className = 'intro-glyph';
      span.textContent = char;
      word.append(span);
      glyphs.push({ span, char, until: 0, next: 0 });
    }
  });
  const context = document.createElement('canvas').getContext('2d');
  // Only characters no wider than the original are used, as in the greeting.
  const measure = () => {
    const style = getComputedStyle(block.querySelector('strong') || block);
    context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    glyphs.forEach(glyph => {
      glyph.span.style.width = '';
      glyph.span.textContent = glyph.char;
      const width = glyph.span.getBoundingClientRect().width;
      glyph.span.style.width = width + 'px';
      glyph.alternatives = [...ALPHABET].filter(c => c !== glyph.char && context.measureText(c).width <= width + 1).join('') || '|';
    });
  };
  document.fonts.ready.then(measure);
  addEventListener('resize', measure, { passive: true });
  let frame = 0;
  const tick = now => {
    let running = false;
    for (const glyph of glyphs) {
      if (!glyph.until) continue;
      if (now >= glyph.until) {
        glyph.until = 0; glyph.burstAt = 0; glyph.span.textContent = glyph.char;
        glyph.span.classList.remove('is-noisy', 'is-framed');
        continue;
      }
      running = true;
      if (glyph.burstAt && now >= glyph.burstAt && now >= glyph.next) {
        const pool = glyph.alternatives || ALPHABET;
        glyph.span.textContent = pool[Math.floor(Math.random() * pool.length)];
        glyph.span.style.setProperty('--glyph-accent', ACCENTS[Math.floor(Math.random() * ACCENTS.length)]);
        glyph.span.classList.toggle('is-framed', Math.random() < .42);
        glyph.span.classList.add('is-noisy');
        glyph.next = now + 95;
      }
    }
    frame = running ? requestAnimationFrame(tick) : 0;
  };
  // Touch screens have no hover: a tap on the line sends a scramble wave out from the finger.
  let tapStart = null;
  addEventListener('pointerdown', event => {
    tapStart = event.pointerType === 'mouse' ? null : { x: event.clientX, y: event.clientY, t: event.timeStamp };
  }, { passive: true });
  addEventListener('pointerup', event => {
    if (!tapStart) return;
    const tap = Math.hypot(event.clientX - tapStart.x, event.clientY - tapStart.y) < 12 && event.timeStamp - tapStart.t < 600;
    tapStart = null;
    if (!tap || getComputedStyle(block).visibility === 'hidden') return;
    const area = block.getBoundingClientRect();
    if (event.clientX < area.left - 24 || event.clientX > area.right + 24 || event.clientY < area.top - 24 || event.clientY > area.bottom + 24) return;
    wave(event.clientX, event.clientY);
  }, { passive: true });
  function wave(x, y) {
    const now = performance.now();
    for (const glyph of glyphs) {
      if (/\s/.test(glyph.char)) continue;
      const box = glyph.span.getBoundingClientRect();
      const distance = Math.hypot(x - (box.left + box.width / 2), y - (box.top + box.height / 2));
      glyph.burstAt = now + Math.min(420, distance * 1.1);
      glyph.next = glyph.burstAt;
      glyph.until = glyph.burstAt + 650 + Math.random() * 400;
    }
    if (!frame) frame = requestAnimationFrame(tick);
  }
  addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || getComputedStyle(block).visibility === 'hidden') return;
    const now = performance.now();
    const size = parseFloat(getComputedStyle(block).fontSize);
    const radius = Math.max(55, Math.min(170, size * .8 + 40));
    let touched = false;
    for (const glyph of glyphs) {
      if (/\s/.test(glyph.char)) continue;
      const box = glyph.span.getBoundingClientRect();
      const distance = Math.hypot(event.clientX - (box.left + box.width / 2), event.clientY - (box.top + box.height / 2));
      const closeness = 1 - distance / radius;
      if (closeness <= 0) continue;
      touched = true;
      if (!glyph.until || now >= glyph.next) {
        const pool = glyph.alternatives || ALPHABET;
        glyph.span.textContent = pool[Math.floor(Math.random() * pool.length)];
        glyph.span.style.setProperty('--glyph-accent', ACCENTS[Math.floor(Math.random() * ACCENTS.length)]);
        glyph.span.classList.toggle('is-framed', Math.random() < .42);
        glyph.next = now + 95;
      }
      glyph.span.classList.add('is-noisy');
      glyph.until = now + 320 + Math.random() * 290 + closeness * 80;
    }
    if (touched && !frame) frame = requestAnimationFrame(tick);
  }, { passive: true });
  return { hint() { if (getComputedStyle(block).visibility === 'hidden') return; const box = block.getBoundingClientRect(); wave(box.left, box.top + box.height / 2); } };
}
