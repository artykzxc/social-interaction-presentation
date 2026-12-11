
/**
 * SOCIAL NEXUS — Advanced Graph Algorithms
 * Traversal, distances and shortest paths.
 *
 * Supports undirected, unweighted graphs.
 */

function validateNode(graph, node) {
  if (!graph.hasNode(node)) {
    throw new RangeError(`Unknown node: ${node}`);
  }
}

export function breadthFirstSearch(graph, source) {
  validateNode(graph, source);

  const adjacency = graph.getAdjacency();
  const distances = new Map([[source, 0]]);
  const predecessors = new Map([[source, null]]);
  const queue = [source];

  for (let i = 0; i < queue.length; i++) {
    const current = queue[i];

    for (const neighbor of adjacency.get(current)) {
      if (distances.has(neighbor)) continue;

      distances.set(
        neighbor,
        distances.get(current) + 1
      );

      predecessors.set(neighbor, current);
      queue.push(neighbor);
    }
  }

  return {
    order: queue,
    distances,
    predecessors
  };
}

export function shortestPath(graph, source, target) {
  validateNode(graph, source);
  validateNode(graph, target);

  const { distances, predecessors } =
    breadthFirstSearch(graph, source);

  if (!distances.has(target)) {
    return null;
  }

  const path = [];
  let current = target;

  while (current !== null) {
    path.push(current);
    current = predecessors.get(current);
  }

  return path.reverse();
}

export function shortestDistance(graph, source, target) {
  validateNode(graph, source);
  validateNode(graph, target);

  const { distances } =
    breadthFirstSearch(graph, source);

  return distances.get(target) ?? Infinity;
}

export function allPairsDistances(graph) {
  const result = new Map();

  for (const source of graph.nodes) {
    const { distances } =
      breadthFirstSearch(graph, source);

    result.set(
      source,
      new Map(
        graph.nodes.map(target => [
          target,
          distances.get(target) ?? Infinity
        ])
      )
    );
  }

  return result;
}

export function eccentricity(graph, source) {
  validateNode(graph, source);

  const { distances } =
    breadthFirstSearch(graph, source);

  if (distances.size !== graph.nodeCount) {
    return Infinity;
  }

  let maximum = 0;

  for (const distance of distances.values()) {
    maximum = Math.max(maximum, distance);
  }

  return maximum;
}

export function networkDiameter(graph) {
  let diameter = 0;

  for (const node of graph.nodes) {
    diameter = Math.max(
      diameter,
      eccentricity(graph, node)
    );
  }

  return diameter;
}

export function networkRadius(graph) {
  if (graph.nodeCount === 0) return 0;

  let radius = Infinity;

  for (const node of graph.nodes) {
    radius = Math.min(
      radius,
      eccentricity(graph, node)
    );
  }

  return radius;
}

export function graphCenter(graph) {
  const radius = networkRadius(graph);

  if (!Number.isFinite(radius)) return [];

  return graph.nodes.filter(
    node => eccentricity(graph, node) === radius
  );
}
