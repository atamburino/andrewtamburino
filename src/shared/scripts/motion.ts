// Page motion, built on Motion (motion.dev): a masked word reveal for headings
// marked data-reveal, and a staggered rise for items marked data-rise as they scroll in.
import { animate, inView, stagger } from 'motion';

const ease = [0.22, 1, 0.36, 1] as const;

/** Wrap each word in a mask so it can slide up from below. Skips elements marked data-no-split. */
function splitWords(root: Element): HTMLElement[] {
  const words: HTMLElement[] = [];
  const walk = (node: Node) => {
    if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as Element;
      if (el.hasAttribute('data-no-split') || el.classList.contains('sr-only')) {
        words.push(el as HTMLElement);
        return;
      }
      [...el.childNodes].forEach(walk);
      return;
    }
    if (node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim()) return;
    const frag = document.createDocumentFragment();
    node.textContent.split(/(\s+)/).forEach((part) => {
      if (!part) return;
      if (/^\s+$/.test(part)) {
        frag.append(part);
        return;
      }
      const mask = document.createElement('span');
      mask.className = 'word-mask';
      const word = document.createElement('span');
      word.className = 'word';
      word.textContent = part;
      mask.append(word);
      frag.append(mask);
      words.push(word);
    });
    node.parentNode?.replaceChild(frag, node);
  };
  walk(root);
  return words;
}

function run() {
  document.querySelectorAll('[data-reveal]').forEach((heading) => {
    const words = splitWords(heading).filter((el) => !el.classList.contains('sr-only'));
    heading.classList.add('is-split');
    animate(words, { y: ['110%', '0%'], opacity: [0, 1] }, { duration: 0.9, ease, delay: stagger(0.06, { startDelay: 0.1 }) });
  });

  document.querySelectorAll('[data-rise-group]').forEach((group) => {
    const items = group.querySelectorAll<HTMLElement>('[data-rise]');
    items.forEach((el) => (el.style.opacity = '0'));
    inView(group, () => {
      animate(items, { y: [24, 0], opacity: [0, 1] }, { duration: 0.7, ease, delay: stagger(0.08) });
    }, { amount: 0.15 });
  });

  document.documentElement.classList.remove('motion-pending');
}

if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.documentElement.classList.remove('motion-pending');
} else {
  run();
}
