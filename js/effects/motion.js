const CARD_SELECTOR = [
  '.glass-card',
  '.metric',
  '.structure-item',
  '.feature-panel',
  '.insight-panel',
  '.example-panel',
  '.comparison-pair'
].join(',');

export function initMotionEffects(deck, { lowPower = false } = {}) {
  const reduced = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  );

  const finePointer = window.matchMedia(
    '(hover: hover) and (pointer: fine)'
  );

  let activeCard = null;
  let frame = 0;
  let pointer = null;

  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    activeCard?.classList.remove('motion-lit');
    activeCard = null;
    pointer = null;
  }

  function enabled() {
    return !reduced.matches &&
      !document.hidden &&
      !deck.isOverview();
  }

  function render() {
    frame = 0;

    if (!activeCard || !pointer || !enabled()) {
      reset();
      return;
    }

    const rect = activeCard.getBoundingClientRect();

    if (!rect.width || !rect.height) return;

    const x = (pointer.x - rect.left) / rect.width;
    const y = (pointer.y - rect.top) / rect.height;

    activeCard.style.setProperty('--light-x', `${x * 100}%`);
    activeCard.style.setProperty('--light-y', `${y * 100}%`);
  }

  document.addEventListener('pointermove', event => {
    if (!enabled() || !finePointer.matches) {
      reset();
      return;
    }

    const card = event.target.closest(CARD_SELECTOR);

    if (!card || !deck.getCurrentSlide()?.contains(card)) {
      reset();
      return;
    }

    if (activeCard !== card) {
      reset();
      activeCard = card;
      card.classList.add('motion-lit');
    }

    pointer = {
      x: event.clientX,
      y: event.clientY
    };

    if (!frame) {
      frame = requestAnimationFrame(render);
    }
  }, { passive: true });

  document.addEventListener('click', event => {
    if (!enabled()) return;

    const button = event.target.closest(
      'button, .primary-button'
    );

    if (!button || button.disabled) return;
    if (event.detail === 0) return;

    const rect = button.getBoundingClientRect();

    if (!rect.width || !rect.height) return;

    button.style.setProperty(
      '--ripple-x',
      `${100 * (event.clientX - rect.left) / rect.width}%`
    );

    button.style.setProperty(
      '--ripple-y',
      `${100 * (event.clientY - rect.top) / rect.height}%`
    );

    button.classList.remove('motion-ripple');
    void button.offsetWidth;
    button.classList.add('motion-ripple');

    button.addEventListener('animationend', () => {
      button.classList.remove('motion-ripple');
    }, { once: true });
  });

  deck.on('slidechanged', reset);
  deck.on('overviewshown', reset);

  document.addEventListener('visibilitychange', reset);
  document.addEventListener('pointerleave', reset);
  reduced.addEventListener('change', reset);

  document.documentElement.classList.add('motion-ready');

  document.documentElement.classList.toggle(
    'motion-lite',
    lowPower
  );
}
