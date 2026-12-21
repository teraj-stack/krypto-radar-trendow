'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function rotatePoint(p, rotY, rotX) {
  const cy = Math.cos(rotY);
  const sy = Math.sin(rotY);
  const cx = Math.cos(rotX);
  const sx = Math.sin(rotX);

  const x1 = p.x * cy - p.z * sy;
  const z1 = p.x * sy + p.z * cy;
  const y2 = p.y * cx - z1 * sx;
  const z2 = p.y * sx + z1 * cx;
  return { x: x1, y: y2, z: z2 };
}

function projectPoint(p, center, rotY, rotX, zoom, w, h) {
  const shifted = {
    x: p.x - center.x,
    y: p.y - center.y,
    z: p.z - center.z
  };
  const r = rotatePoint(shifted, rotY, rotX);
  const camDist = 3.05;
  const persp = camDist / Math.max(0.55, camDist - r.z);
  const scale = Math.min(w, h) * 0.43 * zoom;
  return {
    sx: w * 0.5 + r.x * scale * persp,
    sy: h * 0.5 + r.y * scale * persp,
    depth: r.z,
    persp
  };
}

/**
 * Buduje deterministyczną, organiczną rzeźbę siatkową (triangulated wireframe manifold)
 * wokół każdego z 4 klastrów parametrów — w estetyce przesłanej grafiki (opalizujące włókna
 * błękitu, koralu, fioletu i złota + białe wiązki napięciowe pomiędzy klastrami).
 */
function buildSculptureGeometry(graph) {
  if (!graph?.nodes?.length) return { lobesByNode: new Map(), clusterMeshes: [], filamentSeeds: new Map() };
  const rand = mulberry32(9021077);
  const lobesByNode = new Map();
  const clusterMeshes = [];

  const IRIDESCENT_COLORS = [
    [94, 174, 255],   // ice-blue / sapphire
    [248, 98, 128],   // coral-red / rose
    [164, 134, 255],  // violet / lavender
    [125, 224, 255],  // bright cyan
    [251, 186, 82],   // warm gold highlight
    [224, 238, 255]   // fine silver-white ridge
  ];

  // Generowanie wierzchołków organicznej powłoki dla każdego węzła (bogata rzeźba krystaliczna w stylu grafiki)
  for (const node of graph.nodes) {
    const lobeRadius = 0.105 + (node.precisionPct / 100) * 0.085 + (node.predictiveImpact / 100) * 0.045;
    const count = 13;
    const verts = [];
    for (let k = 0; k < count; k++) {
      const phi = Math.acos(1 - (2 * (k + 0.5)) / count) + (rand() - 0.5) * 0.34;
      const theta = Math.PI * (1 + Math.sqrt(5)) * k + rand() * 0.85;
      const radialJitter = lobeRadius * (0.62 + rand() * 0.76);
      verts.push({
        x: node.pos.x + radialJitter * Math.sin(phi) * Math.cos(theta),
        y: node.pos.y + radialJitter * Math.cos(phi) * 0.94,
        z: node.pos.z + radialJitter * Math.sin(phi) * Math.sin(theta),
        colorIdx: Math.floor(rand() * IRIDESCENT_COLORS.length),
        nodeId: node.id,
        cluster: node.cluster
      });
    }
    lobesByNode.set(node.id, verts);
  }

  // Triangulacja k-najbliższych sąsiadów wewnątrz każdego klastra -> gęsta przestrzenna siatka rzeźbiarska
  for (const cluster of graph.clusters || []) {
    const clusterNodes = graph.nodes.filter((n) => n.cluster === cluster.id);
    const allVerts = [];
    for (const n of clusterNodes) {
      allVerts.push({
        x: n.pos.x,
        y: n.pos.y,
        z: n.pos.z,
        colorIdx: cluster.id === 'trend' ? 1 : cluster.id === 'catalyst' ? 4 : 0,
        nodeId: n.id,
        cluster: cluster.id,
        isCore: true
      });
      const lobes = lobesByNode.get(n.id) || [];
      for (const lv of lobes) allVerts.push(lv);
    }

    const edges = [];
    const seen = new Set();
    for (let i = 0; i < allVerts.length; i++) {
      const a = allVerts[i];
      const dists = [];
      for (let j = 0; j < allVerts.length; j++) {
        if (i === j) continue;
        const b = allVerts[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dz = a.z - b.z;
        const d2 = dx * dx + dy * dy + dz * dz;
        dists.push({ j, d2 });
      }
      dists.sort((u, v) => u.d2 - v.d2);
      const kCount = a.isCore ? 10 : 7;
      for (let m = 0; m < Math.min(kCount, dists.length); m++) {
        const j = dists[m].j;
        if (dists[m].d2 > 0.24) continue;
        const key = i < j ? `${i}_${j}` : `${j}_${i}`;
        if (seen.has(key)) continue;
        seen.add(key);

        // Opalizująca kolorystyka w stylu przesłanej grafiki (błękit, koral, fiolet, złote akcenty)
        const paletteRoll = rand();
        let rgb = IRIDESCENT_COLORS[0];
        if (cluster.id === 'momentum') {
          rgb = paletteRoll < 0.44 ? IRIDESCENT_COLORS[0] : paletteRoll < 0.72 ? IRIDESCENT_COLORS[1] : paletteRoll < 0.88 ? IRIDESCENT_COLORS[3] : IRIDESCENT_COLORS[4];
        } else if (cluster.id === 'trend') {
          rgb = paletteRoll < 0.42 ? IRIDESCENT_COLORS[1] : paletteRoll < 0.75 ? IRIDESCENT_COLORS[0] : paletteRoll < 0.90 ? IRIDESCENT_COLORS[2] : IRIDESCENT_COLORS[5];
        } else if (cluster.id === 'catalyst') {
          rgb = paletteRoll < 0.40 ? IRIDESCENT_COLORS[0] : paletteRoll < 0.68 ? IRIDESCENT_COLORS[4] : paletteRoll < 0.86 ? IRIDESCENT_COLORS[2] : IRIDESCENT_COLORS[1];
        } else {
          rgb = paletteRoll < 0.46 ? IRIDESCENT_COLORS[0] : paletteRoll < 0.72 ? IRIDESCENT_COLORS[2] : paletteRoll < 0.90 ? IRIDESCENT_COLORS[1] : IRIDESCENT_COLORS[5];
        }

        edges.push({
          a,
          b: allVerts[j],
          rgb,
          curveBias: (rand() - 0.5) * 0.08,
          weight: a.isCore || allVerts[j].isCore ? 0.95 : 0.62,
          alpha: 0.34 + rand() * 0.42,
          nodeA: a.nodeId,
          nodeB: allVerts[j].nodeId
        });
      }
    }

    clusterMeshes.push({
      clusterId: cluster.id,
      edges
    });
  }

  // Ziarna wielonitkowych wiązek białych włókien dla linków międzyklastrowych
  const filamentSeeds = new Map();
  for (const link of graph.links || []) {
    if (link.type !== 'inter') continue;
    const strandCount = clamp(Math.round(2 + (link.influenceScore / 100) * 8), 2, 10);
    const srcLobes = lobesByNode.get(link.source) || [];
    const dstLobes = lobesByNode.get(link.target) || [];
    const pairs = [];
    for (let s = 0; s < strandCount; s++) {
      const aVert = s === 0 || !srcLobes.length ? null : srcLobes[Math.floor(rand() * srcLobes.length)];
      const bVert = s === 0 || !dstLobes.length ? null : dstLobes[Math.floor(rand() * dstLobes.length)];
      pairs.push({
        aVert,
        bVert,
        alphaScale: s === 0 ? 1 : 0.52 + rand() * 0.48
      });
    }
    filamentSeeds.set(link.id, pairs);
  }

  return { lobesByNode, clusterMeshes, filamentSeeds };
}

export default function DependencyNetwork3D({
  graph,
  scopeCluster = 'all',
  horizonFilter = 'all',
  minInfluence = 26,
  showLoops = true,
  highlightIndependent = true,
  showLabels = true,
  autoRotate = true,
  isolateSelected = false,
  selectedNodeId = null,
  activeLoopId = null,
  onSelectNode,
  fullscreen = false,
  onToggleFullscreen
}) {
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);
  const cameraRef = useRef({
    rotY: -0.10,
    rotX: 0.08,
    baseRotY: -0.10,
    userDragged: false,
    zoom: 1.06,
    targetCenter: { x: 0, y: 0, z: 0 },
    center: { x: 0, y: 0, z: 0 },
    targetZoom: 1.06
  });
  const dragRef = useRef({ active: false, moved: false, lastX: 0, lastY: 0, startX: 0, startY: 0 });
  const projectedNodesRef = useRef([]);
  const [hoveredNodeId, setHoveredNodeId] = useState(null);
  const [hoverPos, setHoverPos] = useState({ x: 0, y: 0 });
  const [canvasSize, setCanvasSize] = useState({ w: 720, h: 620 });

  const geometry = useMemo(() => buildSculptureGeometry(graph), [graph]);

  const nodeById = useMemo(() => {
    const m = new Map();
    for (const n of graph?.nodes || []) m.set(n.id, n);
    return m;
  }, [graph]);

  const activeLoop = useMemo(() => {
    if (!activeLoopId || !graph?.topLoops) return null;
    return graph.topLoops.find((l) => l.id === activeLoopId) || null;
  }, [activeLoopId, graph]);

  // Aktualizacja punktu skupienia kamery 3D przy przełączaniu: Pełny zbiór vs Wsobny pojedynczy klaster
  useEffect(() => {
    if (!graph?.nodes?.length) return;
    if (scopeCluster === 'all') {
      cameraRef.current.targetCenter = { x: 0, y: 0.02, z: 0 };
      cameraRef.current.targetZoom = 1.04;
      return;
    }
    const members = graph.nodes.filter((n) => n.cluster === scopeCluster);
    if (!members.length) return;
    const cx = members.reduce((acc, n) => acc + n.pos.x, 0) / members.length;
    const cy = members.reduce((acc, n) => acc + n.pos.y, 0) / members.length;
    const cz = members.reduce((acc, n) => acc + n.pos.z, 0) / members.length;
    cameraRef.current.targetCenter = { x: cx, y: cy, z: cz };
    cameraRef.current.targetZoom = 2.08;
  }, [scopeCluster, graph]);

  // Obserwator rozmiaru płótna (responsywny desktop + mobile + fullscreen)
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const update = () => {
      const rect = el.getBoundingClientRect();
      const w = Math.max(280, Math.round(rect.width));
      const h = Math.max(380, Math.round(rect.height));
      setCanvasSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
    };
    update();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [fullscreen]);

  // Główna pętla renderująca 3D (60 FPS, głębokość perspektywiczna, wiązki włókien, pętle)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !graph?.nodes?.length) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let rafId = 0;
    let startTs = performance.now();

    const visibleNodeIds = new Set(
      graph.nodes
        .filter((n) => scopeCluster === 'all' || n.cluster === scopeCluster)
        .map((n) => n.id)
    );

    const focusNodeId = hoveredNodeId || (isolateSelected ? selectedNodeId : null);
    const focusNeighbors = new Set();
    if (focusNodeId) {
      focusNeighbors.add(focusNodeId);
      for (const l of graph.links || []) {
        if (l.influenceScore < minInfluence) continue;
        if (l.source === focusNodeId) focusNeighbors.add(l.target);
        if (l.target === focusNodeId) focusNeighbors.add(l.source);
      }
    }

    const activeLoopSet = new Set(activeLoop?.nodeIds || []);
    const topLoopTriads = showLoops
      ? (activeLoop ? [activeLoop] : (graph.topLoops || []).slice(0, 3)).filter((lp) =>
          lp.nodeIds.every((id) => visibleNodeIds.has(id))
        )
      : [];

    const drawFrame = (now) => {
      const elapsed = Math.max(0, (now - startTs) / 1000);
      const cam = cameraRef.current;

      // Płynne doganianie celu kamery (zoom / centrum klastra)
      cam.center.x += (cam.targetCenter.x - cam.center.x) * 0.085;
      cam.center.y += (cam.targetCenter.y - cam.center.y) * 0.085;
      cam.center.z += (cam.targetCenter.z - cam.center.z) * 0.085;
      cam.zoom += (cam.targetZoom - cam.zoom) * 0.085;

      if (autoRotate && !dragRef.current.active) {
        if (!cam.userDragged && scopeCluster === 'all') {
          // Delikatny oddech paralaksy 3D bez zakrywania bocznych klastrów profilem
          cam.rotY = cam.baseRotY + Math.sin(elapsed * 0.42) * 0.24;
          cam.rotX = 0.08 + Math.cos(elapsed * 0.31) * 0.07;
        } else {
          cam.rotY += 0.0022;
        }
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { w, h } = canvasSize;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // 1. Głębokie matowe grafitowo-czarne tło w ramie architektonicznej (jak w przesłanej grafice)
      const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      bgGrad.addColorStop(0, '#12151C');
      bgGrad.addColorStop(0.58, '#0A0C10');
      bgGrad.addColorStop(1, '#040507');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Subtelna matowa głębia i winieta ramy
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.lineWidth = 1;
      ctx.strokeRect(10.5, 10.5, w - 21, h - 21);

      // Projekcja wszystkich węzłów
      const projMap = new Map();
      const projectedList = [];
      for (const node of graph.nodes) {
        const pr = projectPoint(node.pos, cam.center, cam.rotY, cam.rotX, cam.zoom, w, h);
        projMap.set(node.id, pr);
        if (visibleNodeIds.has(node.id)) {
          projectedList.push({ node, ...pr });
        }
      }

      // 2. Białe wiązki napięciowe (inter-cluster tension filaments) — rdzeń estetyki przesłanej grafiki!
      if (scopeCluster === 'all') {
        const interLinks = (graph.links || []).filter(
          (l) => l.type === 'inter' && l.influenceScore >= minInfluence
        );

        for (const link of interLinks) {
          const srcNode = nodeById.get(link.source);
          const dstNode = nodeById.get(link.target);
          if (!srcNode || !dstNode) continue;

          const horizonMatch =
            horizonFilter === 'all' ||
            srcNode.dominantHorizon === horizonFilter ||
            dstNode.dominantHorizon === horizonFilter;

          const isFocused =
            !focusNodeId ||
            link.source === focusNodeId ||
            link.target === focusNodeId;

          const inActiveLoop =
            activeLoopSet.size > 0 &&
            activeLoopSet.has(link.source) &&
            activeLoopSet.has(link.target);

          const strengthNorm = clamp((link.influenceScore - minInfluence) / Math.max(12, 95 - minInfluence), 0.14, 1);
          let baseAlpha = 0.18 + strengthNorm * 0.62;
          if (!horizonMatch) baseAlpha *= 0.16;
          if (focusNodeId && !isFocused) baseAlpha *= 0.14;
          if (focusNodeId && isFocused) baseAlpha = Math.min(0.96, baseAlpha * 1.65);
          if (activeLoopSet.size > 0 && !inActiveLoop) baseAlpha *= 0.16;
          if (inActiveLoop) baseAlpha = 0.96;

          const strands = geometry.filamentSeeds.get(link.id) || [{ aVert: null, bVert: null, alphaScale: 1 }];

          for (let s = 0; s < strands.length; s++) {
            const st = strands[s];
            const pA = projectPoint(st.aVert || srcNode.pos, cam.center, cam.rotY, cam.rotX, cam.zoom, w, h);
            const pB = projectPoint(st.bVert || dstNode.pos, cam.center, cam.rotY, cam.rotX, cam.zoom, w, h);
            const depthFade = clamp(0.68 + ((pA.depth + pB.depth) * 0.5) * 0.35, 0.35, 1.15);
            const alpha = clamp(baseAlpha * st.alphaScale * depthFade, 0.02, 0.95);

            ctx.beginPath();
            ctx.moveTo(pA.sx, pA.sy);
            ctx.lineTo(pB.sx, pB.sy);

            if (inActiveLoop) {
              ctx.strokeStyle = `rgba(110, 231, 183, ${alpha})`;
              ctx.lineWidth = s === 0 ? 1.8 : 0.8;
              ctx.setLineDash([]);
            } else if (link.sign === 'inverse') {
              ctx.strokeStyle = `rgba(253, 186, 116, ${alpha * 0.82})`;
              ctx.lineWidth = s === 0 ? 0.95 + strengthNorm * 0.65 : 0.45;
              ctx.setLineDash([4, 4]);
            } else {
              // Czyste świetliste białe / perłowe włókna łączące klastry
              ctx.strokeStyle = `rgba(242, 247, 255, ${alpha})`;
              ctx.lineWidth = s === 0 ? 0.72 + strengthNorm * 1.15 : 0.36 + strengthNorm * 0.42;
              ctx.setLineDash([]);
            }
            ctx.stroke();
          }
        }
        ctx.setLineDash([]);
      }

      // 3. Organiczne opalizujące siatki 3D każdego klastra (wireframe sculpture manifolds)
      for (const mesh of geometry.clusterMeshes) {
        if (scopeCluster !== 'all' && mesh.clusterId !== scopeCluster) continue;
        const clusterDimmed =
          activeLoopSet.size > 0 &&
          !activeLoop.clusters.includes(mesh.clusterId);

        for (const edge of mesh.edges) {
          const pA = projectPoint(edge.a, cam.center, cam.rotY, cam.rotX, cam.zoom, w, h);
          const pB = projectPoint(edge.b, cam.center, cam.rotY, cam.rotX, cam.zoom, w, h);
          const avgDepth = (pA.depth + pB.depth) * 0.5;
          const depthFactor = clamp(0.55 + avgDepth * 0.48, 0.25, 1.25);

          let alpha = edge.alpha * depthFactor;
          if (focusNodeId) {
            const touches = focusNeighbors.has(edge.nodeA) || focusNeighbors.has(edge.nodeB);
            alpha *= touches ? 1.35 : 0.28;
          }
          if (clusterDimmed) alpha *= 0.25;

          const [r, g, b] = edge.rgb;
          ctx.beginPath();
          const mx = (pA.sx + pB.sx) * 0.5 + (pB.sy - pA.sy) * edge.curveBias;
          const my = (pA.sy + pB.sy) * 0.5 - (pB.sx - pA.sx) * edge.curveBias;
          ctx.moveTo(pA.sx, pA.sy);
          ctx.quadraticCurveTo(mx, my, pB.sx, pB.sy);
          ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0.04, 0.88)})`;
          ctx.lineWidth = edge.weight * (scopeCluster === 'all' ? 0.85 : 1.08);
          ctx.stroke();
        }
      }

      // 4. Wyraźne linki wsobne (intra-cluster) między realnymi sub-parametrami
      const intraLinks = (graph.links || []).filter(
        (l) =>
          l.type === 'intra' &&
          visibleNodeIds.has(l.source) &&
          visibleNodeIds.has(l.target) &&
          l.influenceScore >= Math.max(14, minInfluence - 8)
      );

      for (const link of intraLinks) {
        const pA = projMap.get(link.source);
        const pB = projMap.get(link.target);
        if (!pA || !pB) continue;

        const isFocused = !focusNodeId || link.source === focusNodeId || link.target === focusNodeId;
        const inActiveLoop =
          activeLoopSet.size > 0 &&
          activeLoopSet.has(link.source) &&
          activeLoopSet.has(link.target);
        const sNorm = clamp(link.influenceScore / 95, 0.15, 1);

        let alpha = (scopeCluster === 'all' ? 0.24 : 0.45) + sNorm * 0.48;
        if (focusNodeId && !isFocused) alpha *= 0.16;
        if (activeLoopSet.size > 0 && !inActiveLoop) alpha *= 0.2;
        if (inActiveLoop) alpha = 0.96;

        ctx.beginPath();
        ctx.moveTo(pA.sx, pA.sy);
        ctx.lineTo(pB.sx, pB.sy);
        ctx.strokeStyle = inActiveLoop
          ? `rgba(110, 231, 183, ${alpha})`
          : link.sign === 'inverse'
            ? `rgba(251, 146, 60, ${alpha})`
            : `rgba(191, 219, 254, ${alpha})`;
        ctx.lineWidth = inActiveLoop ? 2.4 : (scopeCluster === 'all' ? 0.85 : 1.35) + sNorm * 1.4;
        ctx.stroke();
      }

      // 5. Pętle wzmacniające (triady 3D z subtelną poświatą i impulsem przepływu)
      for (let li = 0; li < topLoopTriads.length; li++) {
        const lp = topLoopTriads[li];
        const pts = lp.nodeIds.map((id) => projMap.get(id)).filter(Boolean);
        if (pts.length !== 3) continue;
        const isExplicit = activeLoop?.id === lp.id;

        ctx.beginPath();
        ctx.moveTo(pts[0].sx, pts[0].sy);
        ctx.lineTo(pts[1].sx, pts[1].sy);
        ctx.lineTo(pts[2].sx, pts[2].sy);
        ctx.closePath();
        ctx.fillStyle = isExplicit
          ? 'rgba(52, 211, 153, 0.16)'
          : 'rgba(96, 165, 250, 0.055)';
        ctx.fill();
        ctx.strokeStyle = isExplicit
          ? 'rgba(110, 231, 183, 0.92)'
          : 'rgba(125, 211, 252, 0.46)';
        ctx.lineWidth = isExplicit ? 2.1 : 1.1;
        ctx.stroke();

        // Impuls światła wędrujący po obwodzie pętli (czytelna sygnalizacja pętli sprzężenia zwrotnego)
        const segFloat = (((elapsed * 0.55 + li * 0.33) % 1) + 1) % 1 * 3;
        const segIdx = Math.floor(segFloat) % 3;
        const segT = segFloat - Math.floor(segFloat);
        const fromPt = pts[segIdx];
        const toPt = pts[(segIdx + 1) % 3];
        if (!fromPt || !toPt) continue;
        const px = fromPt.sx + (toPt.sx - fromPt.sx) * segT;
        const py = fromPt.sy + (toPt.sy - fromPt.sy) * segT;

        const pulseGrad = ctx.createRadialGradient(px, py, 0, px, py, isExplicit ? 9 : 6);
        pulseGrad.addColorStop(0, isExplicit ? 'rgba(167, 243, 208, 1)' : 'rgba(186, 230, 253, 0.9)');
        pulseGrad.addColorStop(1, 'rgba(52, 211, 153, 0)');
        ctx.fillStyle = pulseGrad;
        ctx.beginPath();
        ctx.arc(px, py, isExplicit ? 9 : 6, 0, Math.PI * 2);
        ctx.fill();
      }

      // 6. Sortowanie węzłów od najdalszych do najbliższych (painter's algorithm)
      projectedList.sort((a, b) => a.depth - b.depth);
      projectedNodesRef.current = projectedList;

      for (const item of projectedList) {
        const { node, sx, sy, persp } = item;
        const horizonMatch = horizonFilter === 'all' || node.dominantHorizon === horizonFilter;
        const isSelected = node.id === selectedNodeId;
        const isHovered = node.id === hoveredNodeId;
        const isNeighbor = !focusNodeId || focusNeighbors.has(node.id);
        const isInLoop = activeLoopSet.has(node.id);
        const isIndep = highlightIndependent && node.aiRole === 'independent';

        const baseR = (3.4 + (node.predictiveImpact / 100) * 4.4) * clamp(persp, 0.72, 1.38);
        const r = isSelected || isHovered ? baseR * 1.42 : baseR;

        let alpha = 0.92;
        if (!horizonMatch) alpha *= 0.26;
        if (focusNodeId && !isNeighbor) alpha *= 0.22;
        if (activeLoopSet.size > 0 && !isInLoop) alpha *= 0.25;

        // Zewnętrzna poświata roli AI (Hub / Kotwica niezależna / Pętla / Zwykły)
        const haloColor =
          node.aiRole === 'hub'
            ? [52, 211, 153]
            : isIndep
              ? [251, 191, 36]
              : node.aiRole === 'redundant'
                ? [148, 163, 184]
                : [125, 211, 252];

        const haloR = r * (isSelected || isHovered || isInLoop ? 3.2 : 2.3);
        const glow = ctx.createRadialGradient(sx, sy, r * 0.2, sx, sy, haloR);
        glow.addColorStop(0, `rgba(${haloColor[0]}, ${haloColor[1]}, ${haloColor[2]}, ${alpha * 0.78})`);
        glow.addColorStop(1, `rgba(${haloColor[0]}, ${haloColor[1]}, ${haloColor[2]}, 0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(sx, sy, haloR, 0, Math.PI * 2);
        ctx.fill();

        // Pierścień dla kotwic niezależnych (łatwe wizualne odróżnienie parametrów niezależnych dla AI)
        if (isIndep) {
          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(Math.PI / 4);
          ctx.strokeStyle = `rgba(253, 224, 71, ${alpha * 0.92})`;
          ctx.lineWidth = 1.4;
          const d = r + 3.6;
          ctx.strokeRect(-d / 2, -d / 2, d, d);
          ctx.restore();
        }

        // Perłowy rdzeń węzła 3D
        const coreGrad = ctx.createRadialGradient(sx - r * 0.3, sy - r * 0.3, 0.5, sx, sy, r);
        coreGrad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
        coreGrad.addColorStop(0.55, `rgba(${haloColor[0]}, ${haloColor[1]}, ${haloColor[2]}, ${alpha})`);
        coreGrad.addColorStop(1, `rgba(15, 23, 42, ${alpha * 0.95})`);
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();

        if (isSelected || isHovered || isInLoop) {
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(sx, sy, r + 3.2, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // 7. Antykolizyjne etykiety węzłów + podpisy 4 klastrów
      const placedBoxes = [];
      const canPlace = (x, y, bw, bh) => {
        for (const box of placedBoxes) {
          if (x < box.x + box.w && x + bw > box.x && y < box.y + box.h && y + bh > box.y) return false;
        }
        placedBoxes.push({ x, y, w: bw, h: bh });
        return true;
      };

      // Najpierw podpisy 4 wielkich parametrów (klastrów) w trybie pełnym
      if (scopeCluster === 'all') {
        ctx.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
        for (const cl of graph.clusters || []) {
          const members = projectedList.filter((p) => p.node.cluster === cl.id);
          if (!members.length) continue;
          const avgX = members.reduce((a, p) => a + p.sx, 0) / members.length;
          const minY = Math.min(...members.map((p) => p.sy)) - 18;
          const text = `${cl.shortName} · ${cl.horizonTag}`;
          const tw = ctx.measureText(text).width + 16;
          const bx = clamp(avgX - tw / 2, 14, w - tw - 14);
          const by = clamp(minY - 12, 16, h - 36);
          placedBoxes.push({ x: bx - 2, y: by - 2, w: tw + 4, h: 24 });

          ctx.fillStyle = 'rgba(7, 11, 20, 0.82)';
          ctx.strokeStyle = cl.palette.primary;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(bx, by, tw, 21, 999);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#F8FAFC';
          ctx.fillText(text, bx + 8, by + 14);
        }
      }

      if (showLabels || focusNodeId || activeLoopSet.size > 0) {
        // Priorytet: najpierw wybrane/najechanie/pętla, potem huby i kotwice niezależne
        const labelCandidates = [...projectedList].sort((a, b) => {
          const score = (it) =>
            (it.node.id === selectedNodeId || it.node.id === hoveredNodeId ? 1000 : 0) +
            (activeLoopSet.has(it.node.id) ? 500 : 0) +
            (it.node.aiRole === 'hub' ? 220 : it.node.aiRole === 'independent' ? 180 : 0) +
            it.node.predictiveImpact;
          return score(b) - score(a);
        });

        ctx.font = '600 10.5px "Plus Jakarta Sans", system-ui, sans-serif';
        for (const item of labelCandidates) {
          const { node, sx, sy } = item;
          const mustShow =
            node.id === selectedNodeId ||
            node.id === hoveredNodeId ||
            activeLoopSet.has(node.id) ||
            scopeCluster !== 'all';
          if (!showLabels && !mustShow) continue;
          if (focusNodeId && !focusNeighbors.has(node.id) && !mustShow) continue;

          const label = `${node.shortLabel} (${node.precisionPct}%)`;
          const tw = ctx.measureText(label).width + 10;
          const bh = 17;
          const bx = clamp(sx + 9, 12, w - tw - 12);
          const by = clamp(sy - 9, 14, h - bh - 12);

          if (!mustShow && !canPlace(bx, by, tw + 4, bh + 3)) continue;
          if (mustShow) placedBoxes.push({ x: bx, y: by, w: tw, h: bh });

          ctx.fillStyle =
            node.id === selectedNodeId || node.id === hoveredNodeId
              ? 'rgba(15, 28, 54, 0.94)'
              : 'rgba(6, 10, 18, 0.78)';
          ctx.strokeStyle =
            node.aiRole === 'hub'
              ? 'rgba(52, 211, 153, 0.72)'
              : node.aiRole === 'independent'
                ? 'rgba(251, 191, 36, 0.72)'
                : 'rgba(148, 163, 184, 0.34)';
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.roundRect(bx, by, tw, bh, 6);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#F1F5F9';
          ctx.fillText(label, bx + 5, by + 12);
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, [
    graph,
    geometry,
    nodeById,
    scopeCluster,
    horizonFilter,
    minInfluence,
    showLoops,
    highlightIndependent,
    showLabels,
    autoRotate,
    isolateSelected,
    selectedNodeId,
    hoveredNodeId,
    activeLoop,
    canvasSize
  ]);

  // Niepasywny listener kółka myszy (eliminuje ostrzeżenie "Unable to preventDefault inside passive event listener")
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const onWheelNative = (e) => {
      e.preventDefault();
      const factor = e.deltaY > 0 ? 0.92 : 1.09;
      cameraRef.current.targetZoom = clamp(cameraRef.current.targetZoom * factor, 0.72, 2.85);
    };
    canvas.addEventListener('wheel', onWheelNative, { passive: false });
    return () => canvas.removeEventListener('wheel', onWheelNative);
  }, []);

  const pickNodeAt = (clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    let best = null;
    let bestD = 22;
    for (const item of projectedNodesRef.current) {
      const d = Math.hypot(item.sx - x, item.sy - y);
      if (d < bestD) {
        bestD = d;
        best = { node: item.node, x, y };
      }
    }
    return best;
  };

  const handlePointerDown = (e) => {
    dragRef.current = {
      active: true,
      moved: false,
      lastX: e.clientX,
      lastY: e.clientY,
      startX: e.clientX,
      startY: e.clientY
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handlePointerMove = (e) => {
    if (dragRef.current.active) {
      const dx = e.clientX - dragRef.current.lastX;
      const dy = e.clientY - dragRef.current.lastY;
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;
      if (Math.hypot(e.clientX - dragRef.current.startX, e.clientY - dragRef.current.startY) > 4) {
        dragRef.current.moved = true;
        cameraRef.current.userDragged = true;
      }
      cameraRef.current.rotY += dx * 0.0085;
      cameraRef.current.rotX = clamp(cameraRef.current.rotX + dy * 0.0075, -1.15, 1.15);
      return;
    }
    const hit = pickNodeAt(e.clientX, e.clientY);
    if (hit) {
      setHoveredNodeId(hit.node.id);
      setHoverPos({ x: hit.x, y: hit.y });
    } else if (hoveredNodeId) {
      setHoveredNodeId(null);
    }
  };

  const handlePointerUp = (e) => {
    const wasMoved = dragRef.current.moved;
    dragRef.current.active = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    if (!wasMoved) {
      const hit = pickNodeAt(e.clientX, e.clientY);
      if (hit && onSelectNode) {
        onSelectNode(hit.node.id === selectedNodeId ? null : hit.node.id);
      }
    }
  };

  const zoomBy = (factor) => {
    cameraRef.current.targetZoom = clamp(cameraRef.current.targetZoom * factor, 0.72, 2.85);
  };

  const resetCamera = () => {
    cameraRef.current.rotY = -0.10;
    cameraRef.current.baseRotY = -0.10;
    cameraRef.current.rotX = 0.08;
    cameraRef.current.userDragged = false;
    cameraRef.current.targetZoom = scopeCluster === 'all' ? 1.06 : 2.08;
  };

  const hoveredNode = hoveredNodeId ? nodeById.get(hoveredNodeId) : null;

  return (
    <div
      ref={wrapRef}
      className={`dep3d-stage ${fullscreen ? 'is-fullscreen' : ''}`}
    >
      <canvas
        ref={canvasRef}
        className="dep3d-canvas"
        style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none', cursor: dragRef.current.active ? 'grabbing' : hoveredNode ? 'pointer' : 'grab' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => { dragRef.current.active = false; }}
        onPointerLeave={() => { if (!dragRef.current.active) setHoveredNodeId(null); }}
      />

      {/* Pływające narzędzia kamery 3D w prawym górnym rogu rzeźby */}
      <div className="dep3d-cam-bar">
        <button type="button" className="tool-btn" onClick={() => zoomBy(1.18)} title="Przybliż widok 3D">
          ＋
        </button>
        <button type="button" className="tool-btn" onClick={() => zoomBy(0.84)} title="Oddal widok 3D">
          −
        </button>
        <button type="button" className="tool-btn" onClick={resetCamera} title="Resetuj kamerę 3D">
          ↺ Reset 3D
        </button>
        {onToggleFullscreen && (
          <button
            type="button"
            className={`tool-btn ${fullscreen ? 'active' : ''}`}
            onClick={onToggleFullscreen}
            title={fullscreen ? 'Zamknij pełny ekran 3D' : 'Otwórz diagram 3D na pełnym ekranie'}
          >
            {fullscreen ? '✕ Zamknij pełny ekran' : '⛶ Pełny ekran 3D'}
          </button>
        )}
      </div>

      {/* Subtelna legenda kodowania przestrzennego na dole rzeźby */}
      <div className="dep3d-legend">
        <span><i className="dep-dot hub" /> Hub AI (główny węzeł)</span>
        <span><i className="dep-dot indep" /> ◆ Kotwica niezależna (rozdzielić w AI)</span>
        <span><i className="dep-dot wire" /> Białe wiązki = silny wpływ między klastrami</span>
        <span><i className="dep-dot loop" /> Pętla wzmacniająca (triada 3D)</span>
        <span className="dep-hint">Przeciągnij, aby obracać 3D · Kliknij węzeł, aby odizolować linki</span>
      </div>

      {/* Tooltip pomiarowy po najechaniu na węzeł */}
      {hoveredNode && (
        <div
          className="dep3d-tooltip"
          style={{
            left: clamp(hoverPos.x + 16, 12, Math.max(16, canvasSize.w - 270)),
            top: clamp(hoverPos.y - 12, 12, Math.max(16, canvasSize.h - 170))
          }}
        >
          <div className="dep3d-tt-head">
            <strong>{hoveredNode.label}</strong>
            <span className="mono text-up">{hoveredNode.precisionPct}% prec.</span>
          </div>
          <div className="dep3d-tt-role">{hoveredNode.aiRoleLabel}</div>
          <div className="dep3d-tt-grid mono">
            <span>Wpływ 1–3d: <b>{hoveredNode.horizonPowers.short}%</b></span>
            <span>Wpływ 5–14d: <b>{hoveredNode.horizonPowers.mid}%</b></span>
            <span>Wpływ 14–180d: <b>{hoveredNode.horizonPowers.long}%</b></span>
            <span>Niezależność: <b>{hoveredNode.independenceScore}%</b></span>
            <span>Dystans w zbiorze: <b>{hoveredNode.datasetAvgDistance}</b></span>
            <span>Aktywacja w liderach: <b>{hoveredNode.winnerActivationPct}%</b></span>
          </div>
        </div>
      )}
    </div>
  );
}
