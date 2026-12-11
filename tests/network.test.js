
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  SocialNetworkModel
} from '../js/models/social-network.js';

test('empty graph', () => {
  const graph = new SocialNetworkModel();

  assert.deepEqual(graph.getStatistics(), {
    nodes: 0,
    edges: 0,
    density: 0,
    components: 0,
    isolated: 0,
    averageDegree: 0
  });
});

test('single isolated node', () => {
  const graph = new SocialNetworkModel([1]);

  assert.deepEqual(graph.getStatistics(), {
    nodes: 1,
    edges: 0,
    density: 0,
    components: 1,
    isolated: 1,
    averageDegree: 0
  });
});

test('baseline statistics from Social Nexus v2', () => {
  const graph = new SocialNetworkModel(
    [1, 2, 3, 4, 5],
    [[1, 2], [1, 3], [2, 4], [2, 5]]
  );

  assert.deepEqual(graph.getStatistics(), {
    nodes: 5,
    edges: 4,
    density: 0.4,
    components: 1,
    isolated: 0,
    averageDegree: 1.6
  });
});

test('complete triangle graph', () => {
  const graph = new SocialNetworkModel(
    [1, 2, 3],
    [[1, 2], [2, 3], [1, 3]]
  );

  assert.equal(graph.getDensity(), 1);
  assert.equal(graph.getComponents(), 1);
  assert.equal(graph.getStatistics().averageDegree, 2);
});

test('disconnected graph', () => {
  const graph = new SocialNetworkModel(
    [1, 2, 3, 4, 5],
    [[1, 2], [3, 4]]
  );

  assert.equal(graph.getComponents(), 3);
  assert.equal(graph.getStatistics().isolated, 1);
});

test('duplicate nodes are rejected', () => {
  const graph = new SocialNetworkModel([1]);

  assert.equal(graph.addNode(1), false);
  assert.equal(graph.nodeCount, 1);
});

test('duplicate edges are rejected', () => {
  const graph = new SocialNetworkModel(
    [1, 2],
    [[1, 2]]
  );

  assert.equal(graph.addEdge(2, 1), false);
  assert.equal(graph.edgeCount, 1);
});

test('self loops are rejected', () => {
  const graph = new SocialNetworkModel([1]);

  assert.equal(graph.addEdge(1, 1), false);
  assert.equal(graph.edgeCount, 0);
});

test('unknown nodes are rejected', () => {
  const graph = new SocialNetworkModel([1]);

  assert.throws(
    () => graph.addEdge(1, 99),
    RangeError
  );
});

test('edge removal preserves graph consistency', () => {
  const graph = new SocialNetworkModel(
    [1, 2, 3],
    [[1, 2], [2, 3]]
  );

  assert.equal(graph.removeEdge(1, 2), true);
  assert.equal(graph.hasEdge(2, 1), false);
  assert.equal(graph.edgeCount, 1);
  assert.equal(graph.getComponents(), 2);
});

test('node removal deletes incident edges', () => {
  const graph = new SocialNetworkModel(
    [1, 2, 3],
    [[1, 2], [2, 3]]
  );

  assert.equal(graph.removeNode(2), true);
  assert.equal(graph.nodeCount, 2);
  assert.equal(graph.edgeCount, 0);
  assert.equal(graph.getComponents(), 2);
});

test('handshaking lemma', () => {
  const graph = new SocialNetworkModel(
    [1, 2, 3, 4],
    [[1, 2], [1, 3], [1, 4], [2, 3]]
  );

  const sum = [...graph.getDegrees().values()]
    .reduce((a, b) => a + b, 0);

  assert.equal(sum, 2 * graph.edgeCount);
});

test('returned adjacency cannot mutate model', () => {
  const graph = new SocialNetworkModel(
    [1, 2],
    [[1, 2]]
  );

  const adjacency = graph.getAdjacency();

  adjacency.get(1).push(99);

  assert.deepEqual(
    graph.getAdjacency().get(1),
    [2]
  );
});

test('clear resets all graph data', () => {
  const graph = new SocialNetworkModel(
    [1, 2],
    [[1, 2]]
  );

  graph.clear();

  assert.equal(graph.nodeCount, 0);
  assert.equal(graph.edgeCount, 0);
  assert.equal(graph.getComponents(), 0);
});
