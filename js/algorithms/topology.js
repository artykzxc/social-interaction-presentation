
/**
 * SOCIAL NEXUS — Scientific Engine
 * Network topology and robustness.
 *
 * Undirected, unweighted, simple graphs.
 */

import {
  SocialNetworkModel
} from '../models/social-network.js';

import {
  breadthFirstSearch
} from './traversal.js';

export function connectedComponents(graph) {
  const groups = new Map();

  for (const [node, component] of graph.getComponentMap()) {
    if (!groups.has(component)) {
      groups.set(component, []);
    }

    groups.get(component).push(node);
  }

  return [...groups.values()];
}

export function largestComponent(graph) {
  let largest = [];

  for (const component of connectedComponents(graph)) {
    if (component.length > largest.length) {
      largest = component;
    }
  }

  return largest;
}

export function largestComponentRatio(graph) {
  return graph.nodeCount > 0
    ? largestComponent(graph).length / graph.nodeCount
    : 0;
}

/**
 * Tarjan-style DFS low-link analysis.
 */
export function analyzeTopology(graph) {
  const adjacency = graph.getAdjacency();

  const discovery = new Map();
  const low = new Map();
  const articulation = new Set();
  const bridges = [];

  let time = 0;

  function visit(node, parent = null) {
    discovery.set(node, ++time);
    low.set(node, discovery.get(node));

    let children = 0;

    for (const neighbor of adjacency.get(node)) {
      if (neighbor === parent) continue;

      if (!discovery.has(neighbor)) {
        children++;

        visit(neighbor, node);

        low.set(
          node,
          Math.min(low.get(node), low.get(neighbor))
        );

        if (low.get(neighbor) > discovery.get(node)) {
          bridges.push([node, neighbor]);
        }

        if (
          parent !== null &&
          low.get(neighbor) >= discovery.get(node)
        ) {
          articulation.add(node);
        }
      } else {
        low.set(
          node,
          Math.min(
            low.get(node),
            discovery.get(neighbor)
          )
        );
      }
    }

    if (parent === null && children > 1) {
      articulation.add(node);
    }
  }

  for (const node of graph.nodes) {
    if (!discovery.has(node)) {
      visit(node);
    }
  }

  return {
    bridges,
    articulationPoints: graph.nodes.filter(
      node => articulation.has(node)
    )
  };
}

export function findBridges(graph) {
  return analyzeTopology(graph).bridges;
}

export function findArticulationPoints(graph) {
  return analyzeTopology(graph).articulationPoints;
}

/**
 * Global network efficiency.
 * Unreachable pairs contribute zero.
 */
export function networkEfficiency(graph) {
  const n = graph.nodeCount;

  if (n < 2) return 0;

  let total = 0;

  for (const source of graph.nodes) {
    const { distances } =
      breadthFirstSearch(graph, source);

    for (const distance of distances.values()) {
      if (distance > 0) {
        total += 1 / distance;
      }
    }
  }

  return total / (n * (n - 1));
}

/**
 * Independent copy of a graph.
 */
export function cloneGraph(graph) {
  const copy = new SocialNetworkModel(graph.nodes);

  for (const [node, neighbors] of graph.getAdjacency()) {
    for (const neighbor of neighbors) {
      copy.addEdge(node, neighbor);
    }
  }

  return copy;
}

/**
 * Educational simulation on a graph copy.
 */
export function simulateNodeRemoval(graph, nodes) {
  const copy = cloneGraph(graph);

  for (const node of nodes) {
    if (!graph.hasNode(node)) {
      throw new RangeError(`Unknown node: ${node}`);
    }

    copy.removeNode(node);
  }

  const largest = largestComponent(copy).length;

  return {
    ...copy.getStatistics(),

    largestComponent: largest,

    largestComponentRatio:
      largestComponentRatio(copy),

    retainedConnectivity:
      graph.nodeCount > 0
        ? largest / graph.nodeCount
        : 0,

    efficiency: networkEfficiency(copy)
  };
}

/**
 * Connectivity across a supplied removal sequence.
 * Does not select or rank removal targets.
 */
export function robustnessCurve(graph, sequence) {
  const removed = new Set();

  const result = [{
    step: 0,
    removed: null,
    ...simulateNodeRemoval(graph, [])
  }];

  for (const node of sequence) {
    if (!graph.hasNode(node)) {
      throw new RangeError(`Unknown node: ${node}`);
    }

    if (removed.has(node)) continue;

    removed.add(node);

    result.push({
      step: removed.size,
      removed: node,
      ...simulateNodeRemoval(graph, removed)
    });
  }

  return result;
}
