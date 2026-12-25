// Fade elements in as they're reached, once each. Only what starts below the
// fold is hidden, and only by this script, so nothing on the first screen
// waits and nothing stays hidden without JS. Styles are in global.css.
export function reveal(selector: string) {
  const pending = Array.from(document.querySelectorAll<HTMLElement>(selector)).filter(
    (el) => el.getBoundingClientRect().top > innerHeight
  );

  const observer = new IntersectionObserver(
    (entries) => {
      entries
        .filter((entry) => entry.isIntersecting)
        .forEach(({ target }, i) => {
          const el = target as HTMLElement;
          observer.unobserve(el);
          // Items that arrive together, like a row of cards, follow in turn.
          el.style.transitionDelay = `${Math.min(i, 3) * 90}ms`;
          el.classList.add('is-revealed');
        });
    },
    // The huge top margin counts anything already scrolled past as reached,
    // so jumping down the page never leaves a gap behind.
    { rootMargin: '100000px 0px -10% 0px' }
  );

  pending.forEach((el) => {
    el.classList.add('reveal');
    observer.observe(el);
  });
}
