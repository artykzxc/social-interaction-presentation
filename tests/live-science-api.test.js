
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  SocialNetworkModel
} from '../js/models/social-network.js';

import {
  createLiveScienceAPI
} from '../js/core/live-science-api.js';

function setup() {
  const graph = new SocialNetworkModel(
    [1, 2, 3],
    [[1, 2], [2, 3]]
  );

  const api = createLiveScienceAPI(
    () => graph
  );

  return { graph, api };
}

test('live API rejects invalid provider', () => {
  assert.throws(
    () => createLiveScienceAPI(null),
    TypeError
  );
});

test('live API rejects invalid graph', () => {
  const api = createLiveScienceAPI(() => ({}));

  assert.throws(
    () => api.analyze(),
    TypeError
  );
});

test('live API is frozen', () => {
  const { api } = setup();

  assert.equal(Object.isFrozen(api), true);
});

test('live API returns current statistics', () => {
  const { api, graph } = setup();

  assert.deepEqual(
    api.getStatistics(),
    graph.getStatistics()
  );
});

test('live API detects added nodes', () => {
  const { api, graph } = setup();

  graph.addNode(4);

  assert.equal(api.getStatistics().nodes, 4);
});

test('live API detects removed nodes', () => {
  const { api, graph } = setup();

  graph.removeNode(2);

  assert.equal(api.getStatistics().nodes, 2);
  assert.equal(api.getStatistics().components, 2);
});

test('live API detects new edges', () => {
  const { api, graph } = setup();

  assert.equal(
    api.getShortestPath(1, 3).distance,
    2
  );

  graph.addEdge(1, 3);

  assert.equal(
    api.getShortestPath(1, 3).distance,
    1
  );
});

test('live API detects removed edges', () => {
  const { api, graph } = setup();

  graph.removeEdge(1, 2);

  assert.equal(
    api.getShortestPath(1, 3).path,
    null
  );
});

test('live API returns independent graph', () => {
  const { api, graph } = setup();

  api.getGraph().clear();

  assert.equal(graph.nodeCount, 3);
});

test('live API traversal', () => {
  const { api } = setup();

  assert.deepEqual(
    api.getTraversal(1).order,
    [1, 2, 3]
  );
});

test('live API distance matrix', () => {
  const { api } = setup();

  assert.equal(
    api.getDistanceMatrix().get(1).get(3),
    2
  );
});

test('live API distance metrics', () => {
  const { api } = setup();

  assert.equal(
    api.getDistanceMetrics().diameter,
    2
  );
});

test('live API centrality', () => {
  const { api } = setup();

  const center = api.getCentrality()
    .find(row => row.node === 2);

  assert.equal(center.betweenness, 1);
});

test('live API clustering updates', () => {
  const { api, graph } = setup();

  assert.equal(api.getClustering().average, 0);

  graph.addEdge(1, 3);

  assert.equal(api.getClustering().average, 1);
});

test('live API topology', () => {
  const { api } = setup();

  assert.equal(api.getTopology().bridges.length, 2);
});

test('live API simulation preserves source', () => {
  const { api, graph } = setup();

  const result = api.simulateRemoval([2]);

  assert.equal(result.components, 2);
  assert.equal(graph.nodeCount, 3);
});

test('live API robustness curve', () => {
  const { api } = setup();

  const curve = api.getRobustnessCurve([1]);

  assert.equal(curve.length, 2);
  assert.equal(curve[1].nodes, 2);
});

test('live API complete analysis', () => {
  const { api } = setup();

  const report = api.analyze();

  assert.equal(report.statistics.nodes, 3);
  assert.equal(report.distances.diameter, 2);
  assert.equal(report.centrality.length, 3);
});

test('live API supports replaced graph', () => {
  let graph = new SocialNetworkModel([1]);

  const api = createLiveScienceAPI(
    () => graph
  );

  assert.equal(api.getStatistics().nodes, 1);

  graph = new SocialNetworkModel([1, 2, 3]);

  assert.equal(api.getStatistics().nodes, 3);
});

test('live API obtains one snapshot per analysis', () => {
  let calls = 0;

  const graph = new SocialNetworkModel([1]);

  const api = createLiveScienceAPI(() => {
    calls++;
    return graph;
  });

  api.analyze();

  assert.equal(calls, 1);
});
