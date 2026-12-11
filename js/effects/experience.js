export function initExperienceEffects(
  deck,
  { lowPower = false } = {}
) {
  const reduced = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  );

  const finePointer = window.matchMedia(
    '(hover: hover) and (pointer: fine)'
  );

  let activeCard = null;
  let frame = 0;
  let pointer = null;

  function enabled() {
    return !lowPower &&
      !reduced.matches &&
      finePointer.matches &&
      !document.hidden &&
      !deck.isOverview();
  }

  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;

    if (activeCard) {
      activeCard.classList.remove('experience-tilt');
      activeCard.style.removeProperty('--tilt-x');
      activeCard.style.removeProperty('--tilt-y');
    }

    activeCard = null;
    pointer = null;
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

    const rotateX = Math.max(-3, Math.min(3, (0.5 - y) * 6));
    const rotateY = Math.max(-3, Math.min(3, (x - 0.5) * 6));

    activeCard.style.setProperty(
      '--tilt-x',
      `${rotateX}deg`
    );

    activeCard.style.setProperty(
      '--tilt-y',
      `${rotateY}deg`
    );
  }

  document.addEventListener('pointermove', event => {
    if (!enabled()) {
      reset();
      return;
    }

    const card = event.target.closest('.glass-card');

    if (!card || !deck.getCurrentSlide()?.contains(card)) {
      reset();
      return;
    }

    if (activeCard !== card) {
      reset();
      activeCard = card;
      card.classList.add('experience-tilt');
    }

    pointer = {
      x: event.clientX,
      y: event.clientY
    };

    if (!frame) {
      frame = requestAnimationFrame(render);
    }
  }, { passive: true });

  const metricIds = [
    'network-node-count',
    'network-edge-count',
    'network-density',
    'network-components'
  ];

  const metricObserver = new MutationObserver(records => {
    if (reduced.matches || document.hidden) return;

    const changed = new Set();

    for (const record of records) {
      const element = record.target.nodeType === 1
        ? record.target
        : record.target.parentElement;

      const metric = element?.closest('.metric');

      if (metric) changed.add(metric);
    }

    for (const metric of changed) {
      if (!deck.getCurrentSlide()?.contains(metric)) continue;

      metric.getAnimations()
        .filter(animation => animation.id === 'metric-feedback')
        .forEach(animation => animation.cancel());

      const animation = metric.animate([
        { scale: '1', opacity: 1 },
        { scale: '1.025', opacity: 0.88 },
        { scale: '1', opacity: 1 }
      ], {
        duration: 320,
        easing: 'cubic-bezier(.2,.75,.25,1)'
      });

      animation.id = 'metric-feedback';
    }
  });

  for (const id of metricIds) {
    const element = document.getElementById(id);

    if (!element) continue;

    metricObserver.observe(element, {
      childList: true,
      characterData: true,
      subtree: true
    });
  }

  deck.on('slidechanged', reset);
  deck.on('overviewshown', reset);

  document.addEventListener('visibilitychange', reset);
  document.addEventListener('pointerleave', reset);

  reduced.addEventListener('change', reset);
  finePointer.addEventListener('change', reset);

  document.documentElement.classList.add(
    'experience-ready'
  );

  document.documentElement.classList.toggle(
    'experience-lite',
    lowPower
  );
}
