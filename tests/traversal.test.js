
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  SocialNetworkModel
} from '../js/models/social-network.js';

import {
  breadthFirstSearch,
  shortestPath,
  shortestDistance,
  allPairsDistances,
  eccentricity,
  networkDiameter,
  networkRadius,
  graphCenter
} from '../js/algorithms/traversal.js';

function lineGraph() {
  return new SocialNetworkModel(
    [1, 2, 3, 4, 5],
    [[1, 2], [2, 3], [3, 4], [4, 5]]
  );
}

test('BFS visits all reachable nodes', () => {
  const result = breadthFirstSearch(lineGraph(), 1);

  assert.deepEqual(result.order, [1, 2, 3, 4, 5]);
});

test('BFS calculates distances', () => {
  const result = breadthFirstSearch(lineGraph(), 1);

  assert.equal(result.distances.get(1), 0);
  assert.equal(result.distances.get(5), 4);
});

test('BFS calculates predecessors', () => {
  const result = breadthFirstSearch(lineGraph(), 1);

  assert.equal(result.predecessors.get(1), null);
  assert.equal(result.predecessors.get(5), 4);
});

test('shortest path in a line graph', () => {
  assert.deepEqual(
    shortestPath(lineGraph(), 1, 5),
    [1, 2, 3, 4, 5]
  );
});

test('reverse shortest path', () => {
  assert.deepEqual(
    shortestPath(lineGraph(), 5, 1),
    [5, 4, 3, 2, 1]
  );
});

test('path to the same node', () => {
  assert.deepEqual(
    shortestPath(lineGraph(), 3, 3),
    [3]
  );
});

test('direct edge is preferred', () => {
  const graph = lineGraph();

  graph.addEdge(1, 5);

  assert.deepEqual(shortestPath(graph, 1, 5), [1, 5]);
});

test('shortest distance', () => {
  assert.equal(shortestDistance(lineGraph(), 1, 5), 4);
});

test('unreachable path returns null', () => {
  const graph = new SocialNetworkModel([1, 2]);

  assert.equal(shortestPath(graph, 1, 2), null);
});

test('unreachable distance is infinite', () => {
  const graph = new SocialNetworkModel([1, 2]);

  assert.equal(shortestDistance(graph, 1, 2), Infinity);
});

test('unknown source is rejected', () => {
  assert.throws(
    () => breadthFirstSearch(lineGraph(), 99),
    RangeError
  );
});

test('unknown target is rejected', () => {
  assert.throws(
    () => shortestPath(lineGraph(), 1, 99),
    RangeError
  );
});

test('all pairs distances are symmetric', () => {
  const graph = lineGraph();
  const distances = allPairsDistances(graph);

  for (const a of graph.nodes) {
    for (const b of graph.nodes) {
      assert.equal(
        distances.get(a).get(b),
        distances.get(b).get(a)
      );
    }
  }
});

test('eccentricity of endpoint', () => {
  assert.equal(eccentricity(lineGraph(), 1), 4);
});

test('eccentricity of center', () => {
  assert.equal(eccentricity(lineGraph(), 3), 2);
});

test('diameter of line graph', () => {
  assert.equal(networkDiameter(lineGraph()), 4);
});

test('radius of line graph', () => {
  assert.equal(networkRadius(lineGraph()), 2);
});

test('center of line graph', () => {
  assert.deepEqual(graphCenter(lineGraph()), [3]);
});

test('complete triangle metrics', () => {
  const graph = new SocialNetworkModel(
    [1, 2, 3],
    [[1, 2], [2, 3], [1, 3]]
  );

  assert.equal(networkDiameter(graph), 1);
  assert.equal(networkRadius(graph), 1);
  assert.deepEqual(graphCenter(graph), [1, 2, 3]);
});

test('disconnected graph metrics', () => {
  const graph = new SocialNetworkModel([1, 2]);

  assert.equal(networkDiameter(graph), Infinity);
  assert.equal(networkRadius(graph), Infinity);
  assert.deepEqual(graphCenter(graph), []);
});

test('empty graph metrics', () => {
  const graph = new SocialNetworkModel();

  assert.equal(networkDiameter(graph), 0);
  assert.equal(networkRadius(graph), 0);
  assert.deepEqual(graphCenter(graph), []);
});

test('single node graph metrics', () => {
  const graph = new SocialNetworkModel([1]);

  assert.equal(networkDiameter(graph), 0);
  assert.equal(networkRadius(graph), 0);
  assert.deepEqual(graphCenter(graph), [1]);
});

test('algorithms do not mutate graph', () => {
  const graph = lineGraph();
  const before = graph.getStatistics();

  breadthFirstSearch(graph, 1);
  shortestPath(graph, 1, 5);
  allPairsDistances(graph);
  networkDiameter(graph);
  networkRadius(graph);
  graphCenter(graph);

  assert.deepEqual(graph.getStatistics(), before);
});
