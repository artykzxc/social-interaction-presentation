
/**
 * SOCIAL NEXUS — Scientific Engine
 * Centrality and clustering algorithms.
 *
 * Undirected, unweighted, simple graphs.
 */

import {
  breadthFirstSearch
} from './traversal.js';

/**
 * Normalized degree centrality.
 */
export function degreeCentrality(graph) {
  const n = graph.nodeCount;

  return new Map(
    [...graph.getDegrees()].map(([node, degree]) => [
      node,
      n > 1 ? degree / (n - 1) : 0
    ])
  );
}

/**
 * Closeness centrality with
 * Wasserman-Faust correction.
 */
export function closenessCentrality(graph) {
  const result = new Map();
  const n = graph.nodeCount;

  for (const node of graph.nodes) {
    const { distances } =
      breadthFirstSearch(graph, node);

    const reachable = distances.size - 1;

    const totalDistance = [...distances.values()]
      .reduce((sum, distance) => sum + distance, 0);

    const value =
      n > 1 && totalDistance > 0
        ? (reachable / totalDistance) *
          (reachable / (n - 1))
        : 0;

    result.set(node, value);
  }

  return result;
}

/**
 * Normalized harmonic centrality.
 * Unreachable vertices contribute zero.
 */
export function harmonicCentrality(graph) {
  const result = new Map();
  const n = graph.nodeCount;

  for (const node of graph.nodes) {
    const { distances } =
      breadthFirstSearch(graph, node);

    let score = 0;

    for (const distance of distances.values()) {
      if (distance > 0) {
        score += 1 / distance;
      }
    }

    result.set(
      node,
      n > 1 ? score / (n - 1) : 0
    );
  }

  return result;
}

/**
 * Brandes algorithm.
 * Normalized betweenness centrality.
 */
export function betweennessCentrality(graph) {
  const nodes = graph.nodes;
  const n = nodes.length;
  const adjacency = graph.getAdjacency();

  const result = new Map(
    nodes.map(node => [node, 0])
  );

  for (const source of nodes) {
    const stack = [];

    const predecessors = new Map(
      nodes.map(node => [node, []])
    );

    const sigma = new Map(
      nodes.map(node => [node, 0])
    );

    const distance = new Map(
      nodes.map(node => [node, -1])
    );

    sigma.set(source, 1);
    distance.set(source, 0);

    const queue = [source];

    for (let i = 0; i < queue.length; i++) {
      const v = queue[i];

      stack.push(v);

      for (const w of adjacency.get(v)) {
        if (distance.get(w) < 0) {
          distance.set(w, distance.get(v) + 1);
          queue.push(w);
        }

        if (distance.get(w) === distance.get(v) + 1) {
          sigma.set(
            w,
            sigma.get(w) + sigma.get(v)
          );

          predecessors.get(w).push(v);
        }
      }
    }

    const delta = new Map(
      nodes.map(node => [node, 0])
    );

    while (stack.length > 0) {
      const w = stack.pop();

      for (const v of predecessors.get(w)) {
        const contribution =
          (sigma.get(v) / sigma.get(w)) *
          (1 + delta.get(w));

        delta.set(
          v,
          delta.get(v) + contribution
        );
      }

      if (w !== source) {
        result.set(
          w,
          result.get(w) + delta.get(w)
        );
      }
    }
  }

  const scale = n > 2
    ? 1 / ((n - 1) * (n - 2))
    : 0;

  for (const node of nodes) {
    result.set(node, result.get(node) * scale);
  }

  return result;
}

/**
 * Local clustering coefficient.
 */
export function clusteringCoefficient(graph, node) {
  if (!graph.hasNode(node)) {
    throw new RangeError(`Unknown node: ${node}`);
  }

  const neighbors = graph.getAdjacency().get(node);
  const k = neighbors.length;

  if (k < 2) return 0;

  let connectedPairs = 0;

  for (let i = 0; i < k; i++) {
    for (let j = i + 1; j < k; j++) {
      if (graph.hasEdge(neighbors[i], neighbors[j])) {
        connectedPairs++;
      }
    }
  }

  return (2 * connectedPairs) / (k * (k - 1));
}

/**
 * Clustering coefficients for every node.
 */
export function clusteringCoefficients(graph) {
  return new Map(
    graph.nodes.map(node => [
      node,
      clusteringCoefficient(graph, node)
    ])
  );
}

/**
 * Mean local clustering coefficient.
 * Isolated and degree-one nodes are included.
 */
export function averageClustering(graph) {
  if (graph.nodeCount === 0) return 0;

  const values = [
    ...clusteringCoefficients(graph).values()
  ];

  return values.reduce(
    (sum, value) => sum + value,
    0
  ) / graph.nodeCount;
}

/**
 * Global clustering coefficient (transitivity).
 */
export function networkTransitivity(graph) {
  const adjacency = graph.getAdjacency();

  let triples = 0;
  let closedTriples = 0;

  for (const neighbors of adjacency.values()) {
    const k = neighbors.length;

    triples += k * (k - 1) / 2;

    for (let i = 0; i < k; i++) {
      for (let j = i + 1; j < k; j++) {
        if (graph.hasEdge(neighbors[i], neighbors[j])) {
          closedTriples++;
        }
      }
    }
  }

  return triples > 0
    ? closedTriples / triples
    : 0;
}

/**
 * Combined scientific analysis.
 */
export function analyzeCentrality(graph) {
  const degree = degreeCentrality(graph);
  const closeness = closenessCentrality(graph);
  const harmonic = harmonicCentrality(graph);
  const betweenness = betweennessCentrality(graph);
  const clustering = clusteringCoefficients(graph);

  return graph.nodes.map(node => ({
    node,
    degree: degree.get(node),
    closeness: closeness.get(node),
    harmonic: harmonic.get(node),
    betweenness: betweenness.get(node),
    clustering: clustering.get(node)
  }));
}
