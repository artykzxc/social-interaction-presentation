// Cycle 08: decorative motion, independent of scientific state.
export function initLivingEffects(deck, ambient) {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const control = document.getElementById('living-toggle');
  let enabled = true;
  try { enabled = localStorage.getItem('nexus-living') !== 'off'; } catch {}
  const running = new Set();
  function active() {
    return enabled && !reduced.matches && !document.hidden && !deck.isOverview();
  }
  function play(element, frames, options) {
    if (!active() || !element?.animate) return;
    const animation = element.animate(frames, options);
    running.add(animation);
    animation.onfinish = animation.oncancel = () => running.delete(animation);
  }
  function cancel() { for (const animation of running) animation.cancel(); running.clear(); }
  function sync() {
    root.classList.toggle('living-active', active());
    root.classList.toggle('living-off', !enabled || reduced.matches);
    control.setAttribute('aria-pressed', String(enabled && !reduced.matches));
    control.disabled = reduced.matches;
    control.title = enabled ? 'Отключить дополнительные эффекты' : 'Включить дополнительные эффекты';
    ambient.setPaused('living', !enabled || reduced.matches);
    deck.configure({transition: !enabled || reduced.matches ? 'none' : 'fade', transitionSpeed: 'default'});
    if (!active()) cancel();
  }
  function enter() {
    cancel();
    if (!active()) return;
    const slide = deck.getCurrentSlide();
    if (!slide) return;
    const cards = [...slide.querySelectorAll('.glass-card, .structure-item, .metric, .summary-item')].slice(0, 12);
    cards.forEach((card, i) => play(card, [
      {opacity: .35, translate: '0 12px'}, {opacity: 1, translate: '0 0'}
    ], {duration: 440, delay: i * 45, easing: 'cubic-bezier(.22,1,.36,1)'}));
  }
  control.addEventListener('click', () => {
    enabled = !enabled;
    try { localStorage.setItem('nexus-living', enabled ? 'on' : 'off'); } catch {}
    sync();
  });
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);
  deck.on('overviewshown', sync);
  deck.on('overviewhidden', sync);
  deck.on('slidechanged', enter);
  document.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.disabled || button === control) return;
    play(button, [{scale: '1'}, {scale: '.96'}, {scale: '1'}], {duration: 240, easing: 'ease-out'});
  });
  const outputs = ['theory-output', 'scenario-result', 'quiz-feedback'];
  for (const id of outputs) {
    const element = document.getElementById(id);
    if (!element) continue;
    new MutationObserver(() => {
      if (!deck.getCurrentSlide()?.contains(element)) return;
      play(element, [{opacity: .55}, {opacity: 1}], {duration: 320, easing: 'ease-out'});
    }).observe(element, {childList: true, characterData: true, subtree: true});
  }
  sync();
  enter();
}
