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
