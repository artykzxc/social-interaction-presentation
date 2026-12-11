
/**
 * SOCIAL NEXUS — Live Science API
 *
 * Connects the interactive laboratory
 * to the independent scientific engine.
 */

import {
  ScientificEngine
} from '../engines/scientific-engine.js';

export function createLiveScienceAPI(getGraph) {
  if (typeof getGraph !== 'function') {
    throw new TypeError(
      'Expected graph provider function'
    );
  }

  /**
   * Each operation uses a fresh graph snapshot.
   */
  const engine = () =>
    new ScientificEngine(getGraph());

  return Object.freeze({
    getGraph: () =>
      engine().getGraph(),

    getStatistics: () =>
      engine().getStatistics(),

    getTraversal: source =>
      engine().getTraversal(source),

    getShortestPath: (source, target) =>
      engine().getShortestPath(source, target),

    getDistanceMatrix: () =>
      engine().getDistanceMatrix(),

    getDistanceMetrics: () =>
      engine().getDistanceMetrics(),

    getCentrality: () =>
      engine().getCentrality(),

    getClustering: () =>
      engine().getClustering(),

    getTopology: () =>
      engine().getTopology(),

    simulateRemoval: nodes =>
      engine().simulateRemoval(nodes),

    getRobustnessCurve: sequence =>
      engine().getRobustnessCurve(sequence),

    analyze: () =>
      engine().analyze()
  });
}
