
/**
 * SOCIAL NEXUS — Scientific Core
 * Undirected simple graph model.
 *
 * No DOM, Reveal.js or browser dependencies.
 */

export class SocialNetworkModel {
  #nodes = new Set();
  #adjacency = new Map();
  #edgeCount = 0;

  constructor(nodes = [], edges = []) {
    for (const node of nodes) {
      this.addNode(node);
    }

    for (const [a, b] of edges) {
      this.addEdge(a, b);
    }
  }

  get nodes() {
    return [...this.#nodes];
  }

  get nodeCount() {
    return this.#nodes.size;
  }

  get edgeCount() {
    return this.#edgeCount;
  }

  hasNode(id) {
    return this.#nodes.has(id);
  }

  hasEdge(a, b) {
    return this.#adjacency.get(a)?.has(b) ?? false;
  }

  addNode(id) {
    if (!Number.isSafeInteger(id) && typeof id !== 'string') {
      throw new TypeError('Invalid node identifier');
    }

    if (this.hasNode(id)) return false;

    this.#nodes.add(id);
    this.#adjacency.set(id, new Set());

    return true;
  }

  addEdge(a, b) {
    if (!this.hasNode(a) || !this.hasNode(b)) {
      throw new RangeError('Unknown node');
    }

    if (a === b || this.hasEdge(a, b)) {
      return false;
    }

    this.#adjacency.get(a).add(b);
    this.#adjacency.get(b).add(a);

    this.#edgeCount++;

    return true;
  }

  removeEdge(a, b) {
    if (!this.hasEdge(a, b)) return false;

    this.#adjacency.get(a).delete(b);
    this.#adjacency.get(b).delete(a);

    this.#edgeCount--;

    return true;
  }

  removeNode(id) {
    if (!this.hasNode(id)) return false;

    for (const neighbor of [...this.#adjacency.get(id)]) {
      this.removeEdge(id, neighbor);
    }

    this.#adjacency.delete(id);
    this.#nodes.delete(id);

    return true;
  }

  clear() {
    this.#nodes.clear();
    this.#adjacency.clear();
    this.#edgeCount = 0;
  }

  getDegrees() {
    return new Map(
      this.nodes.map(id => [
        id,
        this.#adjacency.get(id).size
      ])
    );
  }

  getAdjacency() {
    return new Map(
      this.nodes.map(id => [
        id,
        [...this.#adjacency.get(id)]
      ])
    );
  }

  getComponentMap() {
    const components = new Map();
    let componentId = 0;

    for (const node of this.#nodes) {
      if (components.has(node)) continue;

      componentId++;

      const queue = [node];

      components.set(node, componentId);

      for (let i = 0; i < queue.length; i++) {
        const current = queue[i];

        for (const neighbor of this.#adjacency.get(current)) {
          if (components.has(neighbor)) continue;

          components.set(neighbor, componentId);
          queue.push(neighbor);
        }
      }
    }

    return components;
  }

  getComponents() {
    return new Set(
      this.getComponentMap().values()
    ).size;
  }

  getDensity() {
    const n = this.nodeCount;

    return n > 1
      ? (2 * this.edgeCount) / (n * (n - 1))
      : 0;
  }

  getStatistics() {
    const degrees = this.getDegrees();

    return {
      nodes: this.nodeCount,
      edges: this.edgeCount,
      density: this.getDensity(),
      components: this.getComponents(),

      isolated: [...degrees.values()]
        .filter(degree => degree === 0)
        .length,

      averageDegree: this.nodeCount
        ? (2 * this.edgeCount) / this.nodeCount
        : 0
    };
  }
}
