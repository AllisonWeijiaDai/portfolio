// Three short statements between the brain flight and Selected work. They share
// one slot and rise in word by word, one at a time, on the journey's scroll clock.
const clamp = value => Math.min(1, Math.max(0, value));
const range = (value, start, end) => clamp((value - start) / (end - start));
const ease = value => 1 - (1 - clamp(value)) ** 3;

// Each statement owns an equal share of the section: rise, hold, then leave upward.
const count = Math.max(1, document.querySelectorAll('.intro-statement').length);
export const statementWindows = Array.from({ length: count }, (_, index) => {
  const start = index / count, share = 1 / count;
  return { enter: [start + share * .03, start + share * .36], exit: [start + share * .78, start + share * .96], hold: start + share * .57 };
});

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
  const statements = [...section.querySelectorAll('.intro-statement')].map(paragraph => ({ paragraph, words: splitWords(paragraph) }));
  let last = '';
  return {
    render(progress, reduced) {
      const key = reduced ? 'r' : progress.toFixed(4);
      if (key === last) return;
      last = key;
      section.classList.toggle('is-static', reduced);
      section.style.visibility = progress > 0 && progress < 1 ? 'visible' : 'hidden';
      if (reduced) { statements.forEach(({ paragraph }) => { paragraph.style.visibility = 'visible'; }); return; }
      statements.forEach(({ paragraph, words }, index) => {
        const { enter, exit } = statementWindows[index];
        const inProgress = range(progress, enter[0], enter[1]);
        const outProgress = range(progress, exit[0], exit[1]);
        const visible = inProgress > 0 && outProgress < 1;
        paragraph.style.visibility = visible ? 'visible' : 'hidden';
        if (!visible) return;
        const count = words.length, spread = .55;
        words.forEach((word, wordIndex) => {
          const offset = wordIndex / Math.max(1, count - 1) * spread;
          const rise = ease((inProgress * (1 + spread) - offset));
          const leave = ease((outProgress * (1 + spread) - offset));
          word.style.transform = `translateY(${((1 - rise) * 115 - leave * 115).toFixed(2)}%)`;
        });
      });
    },
  };
}
