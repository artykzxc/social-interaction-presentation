export function initLaboratory(network, science) {
  const byId = id => document.getElementById(id);
  const preset = byId('lab-preset');
  const mode = byId('lab-mode');
  const from = byId('lab-from');
  const to = byId('lab-to');
  const report = byId('lab-analysis');
  const load = byId('lab-load');
  const presets = {
    star: [5, [[1,2],[1,3],[1,4],[1,5]]],
    chain: [5, [[1,2],[2,3],[3,4],[4,5]]],
    ring: [5, [[1,2],[2,3],[3,4],[4,5],[5,1]]],
    groups: [6, [[1,2],[2,3],[3,1],[4,5],[5,6],[6,4]]],
    complete: [5, Array.from({length:5}, (_,i) =>
      Array.from({length:4-i}, (_,j) => [i+1,i+j+2])).flat()]
  };
  const colors = ['#67e8f9','#c4b5fd','#fbbf24','#86efac','#fda4af'];
  function syncSelect(select, fallback) {
    const old = Number(select.value);
    const nodes = network.nodes;
    if ([...select.options].map(o => Number(o.value)).join(',') !== nodes.join(',')) {
      select.replaceChildren(...nodes.map(id => new Option(String(id), String(id))));
    }
    select.value = String(nodes.includes(old) ? old : fallback ?? '');
  }
  function refresh() {
    syncSelect(from, network.nodes[0]);
    syncSelect(to, network.nodes.at(-1));
    from.disabled = to.disabled = mode.value !== 'path';
    const graph = science.getGraph();
    const stats = graph.getStatistics();
    const topology = science.getTopology();
    const degrees = graph.getDegrees();
    const components = graph.getComponentMap();
    const groups = [...network.nodeLayer.querySelectorAll('[data-node-id]')];
    const edges = [...network.edgeLayer.querySelectorAll('[data-edge-key]')];
    for (const el of [...groups,...edges]) {
      el.classList.remove('lab-highlight','lab-muted','lab-colored');
      el.style.removeProperty('--lab-color');
    }
    let message = `Среднее число связей: ${stats.averageDegree.toFixed(2)} · Эффективность: ${Math.round(topology.efficiency*100)}%`;
    if (mode.value === 'degree' || mode.value === 'groups') {
      for (const el of groups) {
        const id = Number(el.dataset.nodeId);
        const ratio = stats.nodes > 1 ? degrees.get(id)/(stats.nodes-1) : 0;
        el.style.setProperty('--lab-color', mode.value === 'degree'
          ? `hsl(${200+ratio*80} 85% ${75-ratio*20}%)`
          : colors[(components.get(id)-1)%colors.length]);
        el.classList.add('lab-colored');
      }
      message += mode.value === 'degree' ? ' · От голубого к фиолетовому: больше связей' : ' · Цвет обозначает компонент связности';
    }
    if (mode.value === 'path' && stats.nodes) {
      const result = science.getShortestPath(Number(from.value),Number(to.value));
      const path = result.path ?? [];
      const keys = new Set(path.slice(1).map((id,i) => network.edgeKey(path[i],id)));
      for (const el of groups) el.classList.add(path.includes(Number(el.dataset.nodeId)) ? 'lab-highlight' : 'lab-muted');
      for (const el of edges) el.classList.add(keys.has(el.dataset.edgeKey) ? 'lab-highlight' : 'lab-muted');
      message = path.length ? `Путь: ${path.join(' → ')} · Длина: ${result.distance}` : 'Между выбранными участниками нет пути.';
    }
    report.textContent = message;
  }
  load.addEventListener('click', () => {
    const [count, edges] = presets[preset.value];
    network.nodes = Array.from({length:count}, (_,i) => i+1);
    network.edges = new Set(edges.map(([a,b]) => network.edgeKey(a,b)));
    network.nextId = count+1;
    network.selectedNode = null;
    network.render();
    network.feedback('Модель загружена. Выберите участника или режим анализа.');
    refresh();
  });
  for (const select of [mode,from,to]) select.addEventListener('change',refresh);
  const observer = new MutationObserver(refresh);
  observer.observe(network.nodeLayer,{childList:true});
  refresh();
}
