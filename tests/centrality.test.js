
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  SocialNetworkModel
} from '../js/models/social-network.js';

import {
  degreeCentrality,
  closenessCentrality,
  harmonicCentrality,
  betweennessCentrality,
  clusteringCoefficient,
  clusteringCoefficients,
  averageClustering,
  networkTransitivity,
  analyzeCentrality
} from '../js/algorithms/centrality.js';

function approx(actual, expected) {
  assert.ok(
    Math.abs(actual - expected) < 1e-10,
    `Expected ${expected}, received ${actual}`
  );
}

function star() {
  return new SocialNetworkModel(
    [1, 2, 3, 4, 5],
    [[1, 2], [1, 3], [1, 4], [1, 5]]
  );
}

function triangle() {
  return new SocialNetworkModel(
    [1, 2, 3],
    [[1, 2], [2, 3], [1, 3]]
  );
}

function line() {
  return new SocialNetworkModel(
    [1, 2, 3],
    [[1, 2], [2, 3]]
  );
}

test('degree centrality of star center', () => {
  approx(degreeCentrality(star()).get(1), 1);
});

test('degree centrality of star leaf', () => {
  approx(degreeCentrality(star()).get(2), 0.25);
});

test('degree centrality of triangle', () => {
  for (const value of degreeCentrality(triangle()).values()) {
    approx(value, 1);
  }
});

test('closeness centrality of star center', () => {
  approx(closenessCentrality(star()).get(1), 1);
});

test('closeness centrality of star leaf', () => {
  approx(closenessCentrality(star()).get(2), 4 / 7);
});

test('closeness centrality of disconnected graph', () => {
  const graph = new SocialNetworkModel(
    [1, 2, 3],
    [[1, 2]]
  );

  approx(closenessCentrality(graph).get(1), 0.5);
  approx(closenessCentrality(graph).get(3), 0);
});

test('harmonic centrality of star center', () => {
  approx(harmonicCentrality(star()).get(1), 1);
});

test('harmonic centrality of star leaf', () => {
  approx(harmonicCentrality(star()).get(2), 0.625);
});

test('harmonic centrality of isolated node', () => {
  const graph = new SocialNetworkModel([1, 2]);

  approx(harmonicCentrality(graph).get(1), 0);
});

test('betweenness centrality of star center', () => {
  approx(betweennessCentrality(star()).get(1), 1);
});

test('betweenness centrality of star leaf', () => {
  approx(betweennessCentrality(star()).get(2), 0);
});

test('betweenness centrality of line center', () => {
  approx(betweennessCentrality(line()).get(2), 1);
});

test('betweenness centrality of triangle', () => {
  for (const value of betweennessCentrality(triangle()).values()) {
    approx(value, 0);
  }
});

test('betweenness splits equal shortest paths', () => {
  const graph = new SocialNetworkModel(
    [1, 2, 3, 4],
    [[1, 2], [2, 3], [3, 4], [4, 1]]
  );

  for (const value of betweennessCentrality(graph).values()) {
    approx(value, 1 / 6);
  }
});

test('triangle clustering coefficient', () => {
  approx(clusteringCoefficient(triangle(), 1), 1);
});

test('star clustering coefficient', () => {
  approx(clusteringCoefficient(star(), 1), 0);
});

test('degree-one clustering coefficient', () => {
  approx(clusteringCoefficient(star(), 2), 0);
});

test('unknown clustering node is rejected', () => {
  assert.throws(
    () => clusteringCoefficient(star(), 99),
    RangeError
  );
});

test('all triangle clustering coefficients', () => {
  assert.deepEqual(
    [...clusteringCoefficients(triangle()).values()],
    [1, 1, 1]
  );
});

test('average clustering of triangle', () => {
  approx(averageClustering(triangle()), 1);
});

test('average clustering of star', () => {
  approx(averageClustering(star()), 0);
});

test('triangle transitivity', () => {
  approx(networkTransitivity(triangle()), 1);
});

test('star transitivity', () => {
  approx(networkTransitivity(star()), 0);
});

test('partial clustering and transitivity', () => {
  const graph = new SocialNetworkModel(
    [1, 2, 3, 4],
    [[1, 2], [2, 3], [3, 1], [1, 4]]
  );

  approx(clusteringCoefficient(graph, 1), 1 / 3);
  approx(averageClustering(graph), 7 / 12);
  approx(networkTransitivity(graph), 3 / 5);
});

test('empty graph centrality', () => {
  const graph = new SocialNetworkModel();

  assert.equal(degreeCentrality(graph).size, 0);
  assert.equal(closenessCentrality(graph).size, 0);
  assert.equal(harmonicCentrality(graph).size, 0);
  assert.equal(betweennessCentrality(graph).size, 0);
  assert.equal(averageClustering(graph), 0);
  assert.equal(networkTransitivity(graph), 0);
});

test('single node centrality', () => {
  const graph = new SocialNetworkModel([1]);

  assert.deepEqual(analyzeCentrality(graph), [{
    node: 1,
    degree: 0,
    closeness: 0,
    harmonic: 0,
    betweenness: 0,
    clustering: 0
  }]);
});

test('combined analysis of star center', () => {
  const center = analyzeCentrality(star())
    .find(row => row.node === 1);

  assert.deepEqual(center, {
    node: 1,
    degree: 1,
    closeness: 1,
    harmonic: 1,
    betweenness: 1,
    clustering: 0
  });
});

test('normalized metrics stay within bounds', () => {
  for (const row of analyzeCentrality(star())) {
    for (const [key, value] of Object.entries(row)) {
      if (key === 'node') continue;

      assert.ok(value >= 0 && value <= 1 + 1e-10);
    }
  }
});

test('centrality algorithms do not mutate graph', () => {
  const graph = star();
  const before = graph.getAdjacency();

  analyzeCentrality(graph);
  averageClustering(graph);
  networkTransitivity(graph);

  assert.deepEqual(graph.getAdjacency(), before);
});
