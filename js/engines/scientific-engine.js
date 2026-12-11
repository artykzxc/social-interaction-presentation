
/**
 * SOCIAL NEXUS — Unified Scientific API
 *
 * Independent scientific analysis engine.
 * No DOM or Reveal.js dependencies.
 */

import {
  SocialNetworkModel
} from '../models/social-network.js';

import {
  breadthFirstSearch,
  shortestPath,
  shortestDistance,
  allPairsDistances,
  eccentricity,
  networkDiameter,
  networkRadius,
  graphCenter
} from '../algorithms/traversal.js';

import {
  analyzeCentrality,
  averageClustering,
  networkTransitivity
} from '../algorithms/centrality.js';

import {
  connectedComponents,
  largestComponent,
  largestComponentRatio,
  analyzeTopology,
  networkEfficiency,
  cloneGraph,
  simulateNodeRemoval,
  robustnessCurve
} from '../algorithms/topology.js';

export class ScientificEngine {
  #graph;

  constructor(graph = new SocialNetworkModel()) {
    this.setGraph(graph);
  }

  setGraph(graph) {
    if (!(graph instanceof SocialNetworkModel)) {
      throw new TypeError(
        'Expected SocialNetworkModel'
      );
    }

    this.#graph = cloneGraph(graph);

    return this;
  }

  getGraph() {
    return cloneGraph(this.#graph);
  }

  getStatistics() {
    return this.#graph.getStatistics();
  }

  getTraversal(source) {
    return breadthFirstSearch(
      this.#graph,
      source
    );
  }

  getShortestPath(source, target) {
    return {
      source,
      target,

      path: shortestPath(
        this.#graph,
        source,
        target
      ),

      distance: shortestDistance(
        this.#graph,
        source,
        target
      )
    };
  }

  getDistanceMatrix() {
    return allPairsDistances(this.#graph);
  }

  getDistanceMetrics() {
    const graph = this.#graph;

    return {
      diameter: networkDiameter(graph),

      radius: networkRadius(graph),

      center: graphCenter(graph),

      eccentricities: graph.nodes.map(node => ({
        node,
        value: eccentricity(graph, node)
      }))
    };
  }

  getCentrality() {
    return analyzeCentrality(this.#graph);
  }

  getClustering() {
    return {
      average: averageClustering(this.#graph),

      transitivity:
        networkTransitivity(this.#graph)
    };
  }

  getTopology() {
    const graph = this.#graph;
    const topology = analyzeTopology(graph);

    return {
      components: connectedComponents(graph),

      largestComponent:
        largestComponent(graph),

      largestComponentRatio:
        largestComponentRatio(graph),

      bridges: topology.bridges,

      articulationPoints:
        topology.articulationPoints,

      efficiency: networkEfficiency(graph)
    };
  }

  simulateRemoval(nodes) {
    return simulateNodeRemoval(
      this.#graph,
      nodes
    );
  }

  getRobustnessCurve(sequence) {
    return robustnessCurve(
      this.#graph,
      sequence
    );
  }

  analyze() {
    return {
      statistics: this.getStatistics(),

      distances: this.getDistanceMetrics(),

      centrality: this.getCentrality(),

      clustering: this.getClustering(),

      topology: this.getTopology()
    };
  }
}
