// Layout engine: assign (x, y) positions to nodes based on a topological layering

function computeLayout(nodes, edges) {
  // Build adjacency maps
  const outMap = {};
  const inMap = {};
  nodes.forEach(n => { outMap[n.id] = []; inMap[n.id] = []; });
  edges.forEach(e => {
    if (outMap[e.from]) outMap[e.from].push(e.to);
    if (inMap[e.to]) inMap[e.to].push(e.from);
  });

  // Topological layer assignment (BFS from roots)
  const layers = {};
  const queue = nodes.filter(n => inMap[n.id].length === 0).map(n => n.id);
  queue.forEach(id => layers[id] = 0);

  const visited = new Set(queue);
  let qi = 0;
  while (qi < queue.length) {
    const cur = queue[qi++];
    outMap[cur].forEach(next => {
      const proposed = (layers[cur] || 0) + 1;
      if (layers[next] === undefined || layers[next] < proposed) {
        layers[next] = proposed;
      }
      if (!visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    });
  }

  // Assign any missed nodes
  nodes.forEach(n => { if (layers[n.id] === undefined) layers[n.id] = 0; });

  // Group by layer
  const byLayer = {};
  nodes.forEach(n => {
    const l = layers[n.id];
    if (!byLayer[l]) byLayer[l] = [];
    byLayer[l].push(n.id);
  });

  const layerNums = Object.keys(byLayer).map(Number).sort((a, b) => a - b);
  const NODE_W = 280;
  const NODE_H = 84;
  const H_GAP = 90;
  const V_GAP = 120;

  const positions = {};

  layerNums.forEach(layerNum => {
    const ids = byLayer[layerNum];
    const totalWidth = ids.length * NODE_W + (ids.length - 1) * H_GAP;
    ids.forEach((id, i) => {
      positions[id] = {
        x: i * (NODE_W + H_GAP) - totalWidth / 2 + NODE_W / 2,
        y: layerNum * (NODE_H + V_GAP),
        layer: layerNum
      };
    });
  });

  const totalLayers = layerNums.length;
  const totalHeight = totalLayers * (NODE_H + V_GAP);
  const allX = Object.values(positions).map(p => p.x);
  const totalWidth = (Math.max(...allX) - Math.min(...allX)) + NODE_W + 80;

  return { positions, totalWidth, totalHeight, NODE_W, NODE_H };
}
