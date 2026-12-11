
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  SocialNetworkModel
} from '../js/models/social-network.js';

import {
  ScientificEngine
} from '../js/engines/scientific-engine.js';

function graph() {
  return new SocialNetworkModel(
    [1, 2, 3, 4, 5],
    [[1, 2], [2, 3], [3, 4], [4, 5]]
  );
}

function engine() {
  return new ScientificEngine(graph());
}

test('engine initializes with empty graph', () => {
  const science = new ScientificEngine();

  assert.equal(
    science.getStatistics().nodes,
    0
  );
});

test('engine rejects invalid graph', () => {
  assert.throws(
    () => new ScientificEngine({}),
    TypeError
  );
});

test('engine returns graph statistics', () => {
  assert.deepEqual(
    engine().getStatistics(),
    graph().getStatistics()
  );
});

test('engine owns independent graph snapshot', () => {
  const original = graph();
  const science = new ScientificEngine(original);

  original.removeNode(3);

  assert.equal(
    science.getStatistics().nodes,
    5
  );
});

test('returned graph cannot mutate engine', () => {
  const science = engine();

  science.getGraph().clear();

  assert.equal(
    science.getStatistics().nodes,
    5
  );
});

test('engine supports graph replacement', () => {
  const science = engine();

  science.setGraph(
    new SocialNetworkModel([1])
  );

  assert.equal(
    science.getStatistics().nodes,
    1
  );
});

test('engine traversal', () => {
  assert.deepEqual(
    engine().getTraversal(1).order,
    [1, 2, 3, 4, 5]
  );
});

test('engine shortest path', () => {
  assert.deepEqual(
    engine().getShortestPath(1, 5),
    {
      source: 1,
      target: 5,
      path: [1, 2, 3, 4, 5],
      distance: 4
    }
  );
});

test('engine distance matrix', () => {
  const matrix = engine().getDistanceMatrix();

  assert.equal(matrix.get(1).get(5), 4);
  assert.equal(matrix.get(5).get(1), 4);
});

test('engine distance metrics', () => {
  const metrics = engine().getDistanceMetrics();

  assert.equal(metrics.diameter, 4);
  assert.equal(metrics.radius, 2);
  assert.deepEqual(metrics.center, [3]);
});

test('engine centrality analysis', () => {
  const centrality = engine().getCentrality();

  assert.equal(centrality.length, 5);

  const center = centrality.find(
    row => row.node === 3
  );

  assert.ok(
    Math.abs(center.betweenness - 2 / 3) < 1e-10
  );
});

test('engine clustering analysis', () => {
  assert.deepEqual(
    engine().getClustering(),
    {
      average: 0,
      transitivity: 0
    }
  );
});

test('engine topology analysis', () => {
  const topology = engine().getTopology();

  assert.equal(topology.bridges.length, 4);

  assert.deepEqual(
    topology.articulationPoints,
    [2, 3, 4]
  );
});

test('engine simulation preserves snapshot', () => {
  const science = engine();

  const result = science.simulateRemoval([3]);

  assert.equal(result.components, 2);
  assert.equal(science.getStatistics().nodes, 5);
});

test('engine robustness curve', () => {
  const curve = engine()
    .getRobustnessCurve([1, 5]);

  assert.equal(curve.length, 3);

  assert.deepEqual(
    curve.map(row => row.nodes),
    [5, 4, 3]
  );
});

test('engine produces complete analysis', () => {
  const report = engine().analyze();

  assert.deepEqual(
    Object.keys(report),
    [
      'statistics',
      'distances',
      'centrality',
      'clustering',
      'topology'
    ]
  );
});

test('engine analysis is reproducible', () => {
  const science = engine();

  assert.deepEqual(
    science.analyze(),
    science.analyze()
  );
});

test('engine handles disconnected graph', () => {
  const science = new ScientificEngine(
    new SocialNetworkModel([1, 2])
  );

  assert.equal(
    science.getDistanceMetrics().diameter,
    Infinity
  );

  assert.equal(
    science.getShortestPath(1, 2).path,
    null
  );
});

test('engine handles empty graph analysis', () => {
  const report = new ScientificEngine().analyze();

  assert.equal(report.statistics.nodes, 0);
  assert.equal(report.distances.diameter, 0);
  assert.deepEqual(report.centrality, []);
  assert.deepEqual(report.topology.components, []);
});

test('engine report does not expose internal state', () => {
  const science = engine();
  const report = science.analyze();

  report.statistics.nodes = 999;
  report.centrality.length = 0;

  assert.equal(science.getStatistics().nodes, 5);
  assert.equal(science.getCentrality().length, 5);
});
