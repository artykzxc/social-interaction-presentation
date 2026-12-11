
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  SocialNetworkModel
} from '../js/models/social-network.js';

import {
  connectedComponents,
  largestComponent,
  largestComponentRatio,
  analyzeTopology,
  findBridges,
  findArticulationPoints,
  networkEfficiency,
  cloneGraph,
  simulateNodeRemoval,
  robustnessCurve
} from '../js/algorithms/topology.js';

function approx(actual, expected) {
  assert.ok(
    Math.abs(actual - expected) < 1e-10,
    `Expected ${expected}, received ${actual}`
  );
}

function line() {
  return new SocialNetworkModel(
    [1, 2, 3, 4, 5],
    [[1, 2], [2, 3], [3, 4], [4, 5]]
  );
}

function triangle() {
  return new SocialNetworkModel(
    [1, 2, 3],
    [[1, 2], [2, 3], [3, 1]]
  );
}

function star() {
  return new SocialNetworkModel(
    [1, 2, 3, 4, 5],
    [[1, 2], [1, 3], [1, 4], [1, 5]]
  );
}

function disconnected() {
  return new SocialNetworkModel(
    [1, 2, 3, 4, 5],
    [[1, 2], [2, 3], [4, 5]]
  );
}

test('connected components of line', () => {
  assert.deepEqual(
    connectedComponents(line()),
    [[1, 2, 3, 4, 5]]
  );
});

test('disconnected components', () => {
  assert.deepEqual(
    connectedComponents(disconnected()),
    [[1, 2, 3], [4, 5]]
  );
});

test('largest component', () => {
  assert.deepEqual(
    largestComponent(disconnected()),
    [1, 2, 3]
  );
});

test('largest component ratio', () => {
  approx(largestComponentRatio(disconnected()), 0.6);
});

test('connected graph ratio', () => {
  approx(largestComponentRatio(line()), 1);
});

test('empty graph components', () => {
  const graph = new SocialNetworkModel();

  assert.deepEqual(connectedComponents(graph), []);
  assert.deepEqual(largestComponent(graph), []);
  assert.equal(largestComponentRatio(graph), 0);
});

test('all line edges are bridges', () => {
  assert.equal(findBridges(line()).length, 4);
});

test('triangle has no bridges', () => {
  assert.deepEqual(findBridges(triangle()), []);
});

test('star has four bridges', () => {
  assert.equal(findBridges(star()).length, 4);
});

test('line articulation points', () => {
  assert.deepEqual(
    findArticulationPoints(line()),
    [2, 3, 4]
  );
});

test('star articulation point', () => {
  assert.deepEqual(
    findArticulationPoints(star()),
    [1]
  );
});

test('triangle has no articulation points', () => {
  assert.deepEqual(
    findArticulationPoints(triangle()),
    []
  );
});

test('single edge has no articulation points', () => {
  const graph = new SocialNetworkModel(
    [1, 2],
    [[1, 2]]
  );

  assert.equal(findBridges(graph).length, 1);
  assert.deepEqual(findArticulationPoints(graph), []);
});

test('disconnected topology analysis', () => {
  const result = analyzeTopology(disconnected());

  assert.equal(result.bridges.length, 3);
  assert.deepEqual(result.articulationPoints, [2]);
});

test('cycle has no bridges or articulation points', () => {
  const graph = new SocialNetworkModel(
    [1, 2, 3, 4],
    [[1, 2], [2, 3], [3, 4], [4, 1]]
  );

  assert.deepEqual(analyzeTopology(graph), {
    bridges: [],
    articulationPoints: []
  });
});

test('empty graph topology', () => {
  assert.deepEqual(
    analyzeTopology(new SocialNetworkModel()),
    {
      bridges: [],
      articulationPoints: []
    }
  );
});

test('triangle efficiency', () => {
  approx(networkEfficiency(triangle()), 1);
});

test('star efficiency', () => {
  approx(networkEfficiency(star()), 0.7);
});

test('isolated graph efficiency', () => {
  approx(
    networkEfficiency(new SocialNetworkModel([1, 2])),
    0
  );
});

test('three node line efficiency', () => {
  const graph = new SocialNetworkModel(
    [1, 2, 3],
    [[1, 2], [2, 3]]
  );

  approx(networkEfficiency(graph), 5 / 6);
});

test('disconnected graph efficiency', () => {
  const graph = new SocialNetworkModel(
    [1, 2, 3],
    [[1, 2]]
  );

  approx(networkEfficiency(graph), 1 / 3);
});

test('graph clone preserves statistics', () => {
  const graph = star();
  const copy = cloneGraph(graph);

  assert.deepEqual(
    copy.getStatistics(),
    graph.getStatistics()
  );
});

test('graph clone is independent', () => {
  const graph = star();
  const copy = cloneGraph(graph);

  copy.removeNode(1);

  assert.equal(graph.nodeCount, 5);
  assert.equal(graph.edgeCount, 4);
  assert.equal(copy.nodeCount, 4);
});

test('removal simulation on line', () => {
  const result = simulateNodeRemoval(line(), [3]);

  assert.equal(result.nodes, 4);
  assert.equal(result.edges, 2);
  assert.equal(result.components, 2);
  assert.equal(result.largestComponent, 2);

  approx(result.largestComponentRatio, 0.5);
  approx(result.retainedConnectivity, 0.4);
});

test('removal simulation preserves original graph', () => {
  const graph = line();
  const before = graph.getAdjacency();

  simulateNodeRemoval(graph, [3]);

  assert.deepEqual(graph.getAdjacency(), before);
});

test('unknown removal node is rejected', () => {
  assert.throws(
    () => simulateNodeRemoval(line(), [99]),
    RangeError
  );
});

test('removal of all vertices', () => {
  const graph = triangle();

  const result = simulateNodeRemoval(
    graph,
    graph.nodes
  );

  assert.equal(result.nodes, 0);
  assert.equal(result.edges, 0);
  assert.equal(result.efficiency, 0);
  assert.equal(result.retainedConnectivity, 0);
});

test('robustness curve contains baseline', () => {
  const curve = robustnessCurve(line(), []);

  assert.equal(curve.length, 1);
  assert.equal(curve[0].step, 0);
  assert.equal(curve[0].retainedConnectivity, 1);
});

test('robustness curve follows supplied sequence', () => {
  const curve = robustnessCurve(line(), [1, 5, 3]);

  assert.deepEqual(
    curve.map(row => row.nodes),
    [5, 4, 3, 2]
  );

  assert.deepEqual(
    curve.map(row => row.step),
    [0, 1, 2, 3]
  );
});

test('robustness curve ignores duplicate removals', () => {
  const curve = robustnessCurve(line(), [1, 1, 2]);

  assert.equal(curve.length, 3);
});

test('robustness curve rejects unknown vertices', () => {
  assert.throws(
    () => robustnessCurve(line(), [99]),
    RangeError
  );
});

test('retained connectivity is non-increasing', () => {
  const curve = robustnessCurve(
    line(),
    [1, 3, 5, 2, 4]
  );

  for (let i = 1; i < curve.length; i++) {
    assert.ok(
      curve[i].retainedConnectivity <=
      curve[i - 1].retainedConnectivity
    );
  }
});

test('topology algorithms do not mutate graph', () => {
  const graph = star();
  const before = graph.getAdjacency();

  analyzeTopology(graph);
  networkEfficiency(graph);
  robustnessCurve(graph, [2, 3]);

  assert.deepEqual(graph.getAdjacency(), before);
});
