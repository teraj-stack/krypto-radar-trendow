'use client';

import { useEffect, useMemo, useState } from 'react';
import DependencyNetwork3D from './DependencyNetwork3D';

const HORIZON_LABELS = {
  short: 'Krótki (1–3d)',
  mid: 'Średni (5–14d)',
  long: 'Długi (14–180d)'
};

export default function DependenciesPage({ onBack, onAiWeightsApplied }) {
  const [graph, setGraph] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Interaktywne filtry i stan widoku 3D
  const [scopeCluster, setScopeCluster] = useState('all');
  const [horizonFilter, setHorizonFilter] = useState('all');
  const [minInfluence, setMinInfluence] = useState(26);
  const [showLoops, setShowLoops] = useState(true);
  const [showBridges, setShowBridges] = useState(true);
  const [highlightIndependent, setHighlightIndependent] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [autoRotate, setAutoRotate] = useState(true);
  const [isolateSelected, setIsolateSelected] = useState(false);
  const [ecoGpu, setEcoGpu] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [activeLoopId, setActiveLoopId] = useState(null);
  const [activeBridgeId, setActiveBridgeId] = useState(null);
  const [fullscreen3D, setFullscreen3D] = useState(false);

  // Automatyczne włączenie trybu Eko GPU na telefonach / ekranach dotykowych / reduced-motion
  useEffect(() => {
    try {
      const mobile =
        window.innerWidth <= 820 ||
        window.matchMedia('(pointer: coarse)').matches ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
        (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
      if (mobile) setEcoGpu(true);
    } catch {
      // ignore
    }
  }, []);

  // Zastosowanie separacji cech do silnika AI
  const [applyingAi, setApplyingAi] = useState(false);
  const [aiFeedback, setAiFeedback] = useState('');

  const loadGraph = async (force = false) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/dependencies${force ? '?force=1' : ''}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      setGraph(data);
      setSelectedNodeId((prev) => prev || data.aiFeatureSeparation?.hubs?.[0]?.id || data.nodes?.[0]?.id || null);
    } catch (err) {
      setError(err.message || 'Nie udało się obliczyć sieci zależności 3D.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGraph(false);
  }, []);

  useEffect(() => {
    if (!fullscreen3D) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setFullscreen3D(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fullscreen3D]);

  const handleApplyToAi = async () => {
    setApplyingAi(true);
    setAiFeedback('');
    try {
      const res = await fetch('/api/dependencies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'apply_ai_feature_map' })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
      setAiFeedback(data.message || 'Zastosowano mapę cech w silniku AI.');
      if (onAiWeightsApplied) onAiWeightsApplied(data);
      await loadGraph(false);
    } catch (err) {
      setAiFeedback(`Błąd zapisu do silnika AI: ${err.message}`);
    } finally {
      setApplyingAi(false);
    }
  };

  const nodeById = useMemo(() => {
    const map = new Map();
    for (const n of graph?.nodes || []) map.set(n.id, n);
    return map;
  }, [graph]);

  const selectedNode = useMemo(() => {
    if (!graph?.nodes?.length) return null;
    return nodeById.get(selectedNodeId) || graph.nodes[0];
  }, [graph, nodeById, selectedNodeId]);

  const selectedNodeLinks = useMemo(() => {
    if (!selectedNode || !graph?.links) return { closest: [], farthest: [] };
    const connected = graph.links
      .filter((l) => l.source === selectedNode.id || l.target === selectedNode.id)
      .map((l) => {
        const peerId = l.source === selectedNode.id ? l.target : l.source;
        const peer = nodeById.get(peerId);
        return { ...l, peer };
      })
      .filter((x) => x.peer);

    const closest = [...connected].sort((a, b) => b.influenceScore - a.influenceScore).slice(0, 6);
    const farthest = [...connected].sort((a, b) => b.distance - a.distance).slice(0, 4);
    return { closest, farthest };
  }, [selectedNode, graph, nodeById]);

  const filteredTopLinks = useMemo(() => {
    if (!graph?.links) return [];
    return graph.links
      .filter((l) => {
        if (scopeCluster !== 'all') {
          return l.clusterSource === scopeCluster && l.clusterTarget === scopeCluster;
        }
        return l.influenceScore >= minInfluence;
      })
      .slice(0, 14);
  }, [graph, scopeCluster, minInfluence]);

  return (
    <section className="tab-view" aria-label="Przestrzenna mapa zależności 3D i nauka AI">
      <div className="section-header glass-header-strip">
        <div className="section-title-group">
          {onBack && (
            <button type="button" className="btn-back btn-back-inline" onClick={onBack}>
              ← Wróć
            </button>
          )}
          <div>
            <h1>Przestrzenna Sieć Zależności 3D — Wsobne Parametry, Pętle i Mapa Cech AI</h1>
            <p className="subtitle">
              Realna geometria korelacji, odległości w zbiorze danych (1 − |r|) i wpływu na predykcję największego trendu wzrostu.
              Rozdziela parametry krótkiego (1–3d) i długiego (14–180d) horyzontu oraz wskazuje niezależne kotwice do nauki modelu AI.
            </p>
          </div>
        </div>
        <div className="dep-head-actions">
          <button
            type="button"
            className="btn btn-primary"
            disabled={applyingAi || loading || !graph}
            onClick={handleApplyToAi}
            title="Przekazuje odkryte cechy ortogonalne i zoptymalizowane wagi bezpośrednio do silnika uczenia AI"
          >
            {applyingAi ? 'Zapisywanie do AI…' : '⚡ Zastosuj separację cech w AI'}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={loading}
            onClick={() => loadGraph(true)}
          >
            {loading ? 'Przeliczanie…' : '↻ Przelicz sieć 3D'}
          </button>
        </div>
      </div>

      {aiFeedback && (
        <div className="security-banner" style={{ marginBottom: 16 }}>
          <strong>Silnik AI zaktualizowany:</strong> {aiFeedback}
        </div>
      )}

      {error && (
        <div className="gate-banner locked" style={{ marginBottom: 16 }}>
          Nie udało się zbudować grafu zależności: {error}
        </div>
      )}

      {loading && !graph ? (
        <article className="panel glass-slab" style={{ padding: 36, textAlign: 'center' }}>
          <strong style={{ color: '#FFFFFF', fontSize: 16 }}>
            Obliczam macierz korelacji 24 × 24, odległości 3D MDS i pętle wzmacniające na żywej próbie Top 100…
          </strong>
          <p className="panel-sub" style={{ marginTop: 8 }}>
            Sprawdzam precyzję podzbiorów wsobnych (2–3 sub-parametry) w porównaniu z pełnym zbiorem danych.
          </p>
        </article>
      ) : graph ? (
        <>
          {/* 4 KPI na górze podstrony */}
          <div className="dep-kpi-grid">
            <div className="panel glass-slab dep-kpi-card">
              <span className="pulse-label">Precyzja po separacji cech AI</span>
              <strong className="pulse-value text-up">
                {graph.datasetComparison.aiOrthogonalSubset.precisionPct}%
              </strong>
              <span className="pulse-hint">
                {graph.datasetComparison.aiOrthogonalSubset.featureCount} cech ortogonalnych vs {graph.datasetComparison.naiveAll24.precisionPct}% dla wszystkich {graph.totalFeatures} (
                <b className={graph.datasetComparison.separationGainPp >= 0 ? 'text-up' : 'text-amber'}>
                  {graph.datasetComparison.separationGainPp >= 0 ? '+' : ''}
                  {graph.datasetComparison.separationGainPp} pp
                </b>
                )
              </span>
            </div>

            <div className="panel glass-slab dep-kpi-card">
              <span className="pulse-label">Najlepszy podzbiór wsobny (1 klaster)</span>
              <strong className="pulse-value text-accent">
                {graph.datasetComparison.bestSingleClusterMini?.miniPrecisionPct ?? 0}%
              </strong>
              <span className="pulse-hint">
                {graph.datasetComparison.bestSingleClusterMini
                  ? `${graph.datasetComparison.bestSingleClusterMini.shortName}: ${graph.datasetComparison.bestSingleClusterMini.miniSubsetLabels.join(' + ')}`
                  : '—'}
              </span>
            </div>

            <div className="panel glass-slab dep-kpi-card">
              <span className="pulse-label">Węzły główne AI i kotwice niezależne</span>
              <strong className="pulse-value" style={{ color: '#FDE68A' }}>
                {graph.aiFeatureSeparation.hubs.length} Huby · {graph.aiFeatureSeparation.independentAnchors.length} Niezal.
              </strong>
              <span className="pulse-hint">
                Próba na żywo: {graph.sampleSize} projektów · Epoka AI #{graph.aiFeatureSeparation.activeLearningEpoch}
              </span>
            </div>

            <div className="panel glass-slab dep-kpi-card">
              <span className="pulse-label">Wykryte pętle 3D i linki międzyklastrowe</span>
              <strong className="pulse-value" style={{ color: '#C4B5FD' }}>
                {graph.topLoops.length} pętli · {graph.interClusterLinksCount} wiązek
              </strong>
              <span className="pulse-hint">
                Wsobne: {graph.intraClusterLinksCount} linków · Redundantne do cięcia: {graph.aiFeatureSeparation.redundantPruneCandidates.length}
              </span>
            </div>
          </div>

          {/* Pasek sterowania przestrzennym diagramem 3D */}
          <article className="panel glass-slab dep-controls-panel">
            <div className="tools321-row">
              <span className="tools321-heading">Zakres (Wsobny vs Pełny zbiór):</span>
              <div className="segmented" role="group" aria-label="Zakres klastrów 3D">
                <button
                  type="button"
                  className={`seg-btn ${scopeCluster === 'all' ? 'active' : ''}`}
                  onClick={() => {
                    setScopeCluster('all');
                    setActiveLoopId(null);
                    setActiveBridgeId(null);
                  }}
                >
                  Pełny zbiór ({graph.clusters?.length || 5} klastrów · {graph.totalFeatures} cech)
                </button>
                {graph.clusters.map((cl) => (
                  <button
                    key={cl.id}
                    type="button"
                    className={`seg-btn ${scopeCluster === cl.id ? 'active' : ''}`}
                    onClick={() => {
                      setScopeCluster(cl.id);
                      setActiveLoopId(null);
                      const first = graph.nodes.find((n) => n.cluster === cl.id);
                      if (first) setSelectedNodeId(first.id);
                    }}
                  >
                    Wsobny: {cl.shortName}
                  </button>
                ))}
              </div>
            </div>

            <div className="tools321-row" style={{ marginTop: 10 }}>
              <span className="tools321-heading">Horyzont wpływu:</span>
              <div className="segmented" role="group" aria-label="Filtr horyzontu czasowego">
                {[
                  ['all', 'Wszystkie horyzonty'],
                  ['short', 'Krótki (1–3d)'],
                  ['mid', 'Średni (5–14d)'],
                  ['long', 'Długi (14–180d)']
                ].map(([key, lbl]) => (
                  <button
                    key={key}
                    type="button"
                    className={`seg-btn ${horizonFilter === key ? 'active' : ''}`}
                    onClick={() => setHorizonFilter(key)}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              <label className="dep-slider-wrap">
                <span>Min. siła wiązki: <b className="mono">{minInfluence} pkt</b></span>
                <input
                  type="range"
                  min={12}
                  max={72}
                  step={2}
                  value={minInfluence}
                  onChange={(e) => setMinInfluence(Number(e.target.value))}
                />
              </label>

              <button
                type="button"
                className={`tool-btn ${showLoops ? 'active' : ''}`}
                onClick={() => setShowLoops((v) => !v)}
              >
                {showLoops ? '✓ Pętle 3D' : 'Pętle 3D'}
              </button>
              <button
                type="button"
                className={`tool-btn ${showBridges ? 'active' : ''}`}
                onClick={() => setShowBridges((v) => !v)}
                title="Pokazuje długodystansowe mosty komunikacyjne łączące odległe pętle 3D"
              >
                {showBridges ? '✓ Mosty między pętlami' : 'Mosty między pętlami'}
              </button>
              <button
                type="button"
                className={`tool-btn ${highlightIndependent ? 'active' : ''}`}
                onClick={() => setHighlightIndependent((v) => !v)}
              >
                {highlightIndependent ? '✓ Kotwice niezależne ◆' : 'Kotwice niezależne'}
              </button>
              <button
                type="button"
                className={`tool-btn ${showLabels ? 'active' : ''}`}
                onClick={() => setShowLabels((v) => !v)}
              >
                {showLabels ? '✓ Etykiety 3D' : 'Etykiety 3D'}
              </button>
              <button
                type="button"
                className={`tool-btn ${isolateSelected ? 'active' : ''}`}
                onClick={() => setIsolateSelected((v) => !v)}
                title="Wygasza pozostałe wiązki, aby skupić się wyłącznie na wybranym węźle"
              >
                {isolateSelected ? '✓ Izoluj węzeł' : 'Izoluj węzeł'}
              </button>
              <button
                type="button"
                className={`tool-btn ${autoRotate ? 'active' : ''}`}
                onClick={() => setAutoRotate((v) => !v)}
              >
                {autoRotate ? '● Auto-obrót 3D' : '○ Auto-obrót 3D'}
              </button>
              <button
                type="button"
                className={`tool-btn ${ecoGpu ? 'active' : ''}`}
                onClick={() => setEcoGpu((v) => !v)}
                title="Tryb oszczędny dla GPU/CPU i baterii telefonów: niższy DPR, 24 FPS, -65% ścieżek, 0% w tle"
              >
                {ecoGpu ? '🌿 Eko GPU: WŁ.' : '🌿 Eko GPU: WYŁ.'}
              </button>
            </div>
          </article>

          {/* Pasek 4 globalnych aktywów makro wpiętych na żywo do wykresu 3D: S&P 500, Złoto, Bitcoin, Dolar (DXY) */}
          {Array.isArray(graph.macroAssets) && graph.macroAssets.length > 0 && (
            <div className="dep-kpi-grid" style={{ marginBottom: 16 }}>
              {graph.macroAssets.map((ma) => {
                const isSel = selectedNode?.id === ma.id;
                const priceTxt =
                  ma.price != null
                    ? ma.id === 'macroBtc' || ma.id === 'macroGold'
                      ? `$${Number(ma.price).toLocaleString('pl-PL', { maximumFractionDigits: 2 })}`
                      : Number(ma.price).toLocaleString('pl-PL', { maximumFractionDigits: 2 })
                    : '—';
                return (
                  <button
                    key={ma.id}
                    type="button"
                    className={`panel glass-slab dep-kpi-card dep-macro-btn ${isSel ? 'is-macro-selected' : ''}`}
                    onClick={() => {
                      setScopeCluster('all');
                      setActiveLoopId(null);
                      setActiveBridgeId(null);
                      setSelectedNodeId(ma.id);
                    }}
                    title={`Kliknij, aby podświetlić ${ma.name} na wykresie 3D i sprawdzić korelacje`}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                      <span className="pulse-label">{ma.name}</span>
                      <span className="badge mono">{ma.ticker}</span>
                    </div>
                    <strong className="pulse-value" style={{ fontSize: 20, color: '#FDE68A' }}>
                      {priceTxt}
                    </strong>
                    <span className="pulse-hint mono">
                      1d: <b className={(ma.change1dPct ?? 0) >= 0 ? 'text-up' : 'text-down'}>{ma.change1dPct != null ? `${ma.change1dPct >= 0 ? '+' : ''}${ma.change1dPct}%` : '—'}</b>
                      {' · '}
                      5d: <b className={(ma.change5dPct ?? 0) >= 0 ? 'text-up' : 'text-down'}>{ma.change5dPct != null ? `${ma.change5dPct >= 0 ? '+' : ''}${ma.change5dPct}%` : '—'}</b>
                      {ma.corrToBtc != null && ma.id !== 'macroBtc' ? ` · r(BTC) ${ma.corrToBtc >= 0 ? '+' : ''}${ma.corrToBtc}` : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Główna scena: Przestrzenna rzeźba 3D (lewo) + Inspektor węzła i pętli (prawo) */}
          <div className="dep-main-grid">
            <article className="panel glass-slab dep-canvas-card">
              <div className="panel-head" style={{ marginBottom: 10 }}>
                <div>
                  <h2>
                    {scopeCluster === 'all'
                      ? 'Przestrzenny wykres zależności 3D — 5 klastrów (z S&P 500, Złotem, BTC i Dolarem)'
                      : `Zależności wsobne 3D — ${graph.clusters.find((c) => c.id === scopeCluster)?.name || ''}`}
                  </h2>
                  <p className="panel-sub">
                    Im gęstsze i jaśniejsze białe włókna, tym silniejsza i częstsza zależność wpływająca na trend wzrostowy.
                    Odległość w 3D odzwierciedla dystans w zbiorze danych (1 − |r|).
                  </p>
                  {graph.noiseReduction && (
                    <div className="dep-noise-strip mono">
                      <span>Par wejściowych: <b>{graph.noiseReduction.totalPossiblePairs}</b></span>
                      <span>Wyciszono szum: <b className="text-amber">{graph.noiseReduction.silencedForAnimationCount} ({graph.noiseReduction.silencedPct}%)</b></span>
                      <span>Animowany szkielet najsilniejszych wiązek: <b className="text-up">{graph.noiseReduction.strongAnimatedLinksCount}</b></span>
                      <span>Mosty między pętlami: <b style={{ color: '#FDE68A' }}>{graph.interLoopBridges?.length || 0}</b></span>
                    </div>
                  )}
                </div>
                {(activeLoopId || activeBridgeId) && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setActiveLoopId(null);
                      setActiveBridgeId(null);
                    }}
                  >
                    ✕ Pokaż całą sieć
                  </button>
                )}
              </div>

              <div className="dep3d-wrap">
                <DependencyNetwork3D
                  graph={graph}
                  scopeCluster={scopeCluster}
                  horizonFilter={horizonFilter}
                  minInfluence={minInfluence}
                  showLoops={showLoops}
                  showBridges={showBridges}
                  highlightIndependent={highlightIndependent}
                  showLabels={showLabels}
                  autoRotate={autoRotate}
                  isolateSelected={isolateSelected}
                  ecoGpu={ecoGpu}
                  selectedNodeId={selectedNode?.id || null}
                  activeLoopId={activeLoopId}
                  activeBridgeId={activeBridgeId}
                  onSelectNode={(id) => {
                    setSelectedNodeId(id);
                    setActiveLoopId(null);
                    setActiveBridgeId(null);
                  }}
                  fullscreen={false}
                  onToggleFullscreen={() => setFullscreen3D(true)}
                />
              </div>
            </article>

            {/* Prawa kolumna: Inspektor wybranego parametru + Pętle wzmacniające */}
            <div className="dep-side-stack">
              {selectedNode && (
                <article className="panel glass-slab">
                  <div className="panel-head" style={{ marginBottom: 8 }}>
                    <div>
                      <span className={`dep-role-badge role-${selectedNode.aiRole}`}>
                        {selectedNode.aiRoleLabel}
                      </span>
                      <h2 style={{ marginTop: 6 }}>{selectedNode.label}</h2>
                      <p className="panel-sub">{selectedNode.description}</p>
                    </div>
                  </div>

                  <div className="dep-node-metrics">
                    <div className="level-box">
                      <span>Precyzja wzrostu</span>
                      <strong className="mono text-up">{selectedNode.precisionPct}%</strong>
                    </div>
                    <div className="level-box">
                      <span>Trafność ruchu</span>
                      <strong className="mono text-accent">{selectedNode.hitRatePct}%</strong>
                    </div>
                    <div className="level-box">
                      <span>Niezależność AI</span>
                      <strong className="mono" style={{ color: '#FDE68A' }}>
                        {selectedNode.independenceScore}%
                      </strong>
                    </div>
                    <div className="level-box">
                      <span>Dystans w zbiorze</span>
                      <strong className="mono">{selectedNode.datasetAvgDistance}</strong>
                    </div>
                  </div>

                  {/* Rozkład wpływu na horyzonty czasowe */}
                  <div className="dep-horizon-box">
                    <div className="dep-subhead">
                      Wpływ na horyzont analizy (dominujący: <b>{HORIZON_LABELS[selectedNode.dominantHorizon]}</b>)
                    </div>
                    {[
                      ['Krótki okres (1–3d)', selectedNode.horizonPowers.short, '#60A5FA'],
                      ['Średni okres (5–14d)', selectedNode.horizonPowers.mid, '#A78BFA'],
                      ['Długi okres (14–180d)', selectedNode.horizonPowers.long, '#34D399']
                    ].map(([lbl, val, col]) => (
                      <div key={lbl} className="dep-bar-row">
                        <div className="dep-bar-head">
                          <span>{lbl}</span>
                          <strong className="mono" style={{ color: col }}>{val}%</strong>
                        </div>
                        <div className="impact-bar-track">
                          <div className="impact-bar-fill" style={{ width: `${Math.min(100, val)}%`, background: col }} />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="ai-briefing-card" style={{ marginTop: 10, marginBottom: 12 }}>
                    <strong style={{ display: 'block', color: '#93C5FD', fontSize: 11.5, marginBottom: 3 }}>
                      Wskazówka rozdzielania cech dla modelu AI:
                    </strong>
                    {selectedNode.aiRecommendation}
                  </div>

                  <div className="dep-subhead">Najsilniejsze i najbliższe linki w zbiorze danych:</div>
                  <div className="dep-link-list">
                    {selectedNodeLinks.closest.map((lk) => (
                      <button
                        key={lk.id}
                        type="button"
                        className="anomaly-item-btn dep-peer-btn"
                        onClick={() => {
                          setSelectedNodeId(lk.peer.id);
                          setActiveLoopId(null);
                        }}
                      >
                        <div className="dep-peer-top">
                          <strong>{lk.peer.label}</strong>
                          <span className="mono text-up">wpływ {lk.influenceScore}/100</span>
                        </div>
                        <div className="dep-peer-meta mono">
                          <span>r = {lk.correlation >= 0 ? '+' : ''}{lk.correlation}</span>
                          <span>dystans {lk.distance}</span>
                          <span>częstość {lk.coOccurrencePct}%</span>
                          <span>prec. pary {lk.jointPrecisionPct}%</span>
                        </div>
                      </button>
                    ))}
                  </div>

                  {selectedNodeLinks.farthest.length > 0 && (
                    <>
                      <div className="dep-subhead" style={{ marginTop: 10 }}>
                        Najdalsze (najbardziej niezależne) parametry od {selectedNode.shortLabel}:
                      </div>
                      <div className="dep-far-chips">
                        {selectedNodeLinks.farthest.map((lk) => (
                          <button
                            key={lk.id}
                            type="button"
                            className="mcap-pin-chip"
                            onClick={() => setSelectedNodeId(lk.peer.id)}
                          >
                            {lk.peer.shortLabel} · dyst. {lk.distance}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </article>
              )}

              {/* Wykryte pętle wzmacniające (triady 3D) */}
              <article className="panel glass-slab">
                <div className="panel-head" style={{ marginBottom: 8 }}>
                  <div>
                    <h2>Pętle wzmacniające (Triady 3D)</h2>
                    <p className="panel-sub">
                      Kliknij pętlę, aby podświetlić jej zamknięty obwód bezpośrednio na wykresie 3D.
                    </p>
                  </div>
                </div>
                <div className="dep-loop-list">
                  {graph.topLoops.slice(0, 6).map((lp) => {
                    const active = activeLoopId === lp.id;
                    return (
                      <button
                        key={lp.id}
                        type="button"
                        className={`anomaly-item-btn dep-loop-btn ${active ? 'is-loop-active' : ''}`}
                        onClick={() => {
                          setActiveBridgeId(null);
                          setActiveLoopId(active ? null : lp.id);
                          if (!active && lp.loopType === 'inter') setScopeCluster('all');
                        }}
                      >
                        <div className="dep-peer-top">
                          <strong>{lp.nodeLabels.join(' ↔ ')}</strong>
                          <span className="mono text-up">{lp.precisionPct}% prec.</span>
                        </div>
                        <div className="dep-peer-meta mono">
                          <span>{lp.loopTypeLabel}</span>
                          <span>śr. |r| {lp.avgCorr}</span>
                          <span className={lp.synergyLift >= 0 ? 'text-up' : 'text-amber'}>
                            synergia {lp.synergyLift >= 0 ? '+' : ''}{lp.synergyLift} pp
                          </span>
                          <span>ampl. +{lp.avgAmplitudePct}%</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </article>

              {/* Długodystansowe mosty pomiędzy samymi pętlami */}
              {Array.isArray(graph.interLoopBridges) && graph.interLoopBridges.length > 0 && (
                <article className="panel glass-slab">
                  <div className="panel-head" style={{ marginBottom: 8 }}>
                    <div>
                      <h2>Długodystansowe mosty między pętlami</h2>
                      <p className="panel-sub">
                        Pokazuje, jak odległe pętle 3D komunikują się ponad klastrami. Kliknij most, aby podświetlić obie pętle i łączącą je wiązkę.
                      </p>
                    </div>
                  </div>
                  <div className="dep-loop-list">
                    {graph.interLoopBridges.slice(0, 5).map((br) => {
                      const isAct = activeBridgeId === br.id;
                      return (
                        <button
                          key={br.id}
                          type="button"
                          className={`anomaly-item-btn dep-bridge-btn ${isAct ? 'is-bridge-active' : ''}`}
                          onClick={() => {
                            setActiveLoopId(null);
                            setScopeCluster('all');
                            setActiveBridgeId(isAct ? null : br.id);
                          }}
                        >
                          <div className="dep-peer-top">
                            <strong style={{ color: '#FDE68A' }}>
                              Most: {br.bridgeFromLabel} ⇄ {br.bridgeToLabel}
                            </strong>
                            <span className="mono text-up">{br.combinedPrecisionPct}% prec.</span>
                          </div>
                          <div className="panel-sub" style={{ fontSize: 10.8, marginTop: 2 }}>
                            Pętla A ({br.loopALabels.join('·')}) ⟷ Pętla B ({br.loopBLabels.join('·')})
                          </div>
                          <div className="dep-peer-meta mono">
                            <span>dystans 3D: {br.loopDistance3D}</span>
                            {br.propagationFlow && <span>propagacja: {br.propagationFlow}</span>}
                            {br.stabilityScore != null && <span>stabilność: {br.stabilityScore}/100</span>}
                            <span>wpływ {br.bridgeInfluence}/100</span>
                            <span>częstość {br.coOccurrencePct}%</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </article>
              )}
            </div>
          </div>

          {/* Sekcja: Precyzja zależności wsobnych (mniejsza ilość parametrów w 1 klastrze) vs większy zbiór danych */}
          <article className="panel glass-slab" style={{ marginTop: 22 }}>
            <div className="panel-head">
              <div>
                <h2>Zależności wsobne (podzbiór 2–3 sub-parametrów w 1 klastrze) vs Pełny zbiór danych</h2>
                <p className="panel-sub">
                  Sprawdza mierzalnie, jaką precyzję i trafność daje skupienie na mniejszej liczbie parametrów w obrębie jednego większego klastra oraz co wnosi połączenie ortogonalnych cech z całego zbioru danych.
                </p>
              </div>
            </div>

            <div className="dep-bench-grid">
              {graph.intraClusterBenchmarks.map((bm) => (
                <div key={bm.clusterId} className="dep-bench-card">
                  <div className="dep-bench-head">
                    <strong style={{ color: '#FFFFFF' }}>{bm.clusterName}</strong>
                    <span className="badge">{bm.horizonTag}</span>
                  </div>
                  <div className="dep-bench-sub">
                    Optymalny podzbiór wsobny ({bm.miniSubsetCount} z {bm.totalSubParams}):{' '}
                    <b style={{ color: '#6EE7B7' }}>{bm.miniSubsetLabels.join(' + ')}</b>
                  </div>
                  <div className="dep-bench-nums mono">
                    <div>
                      <span>Precyzja podzbioru ({bm.miniSubsetCount} cech)</span>
                      <strong className="text-up">{bm.miniPrecisionPct}%</strong>
                    </div>
                    <div>
                      <span>Cały klaster ({bm.totalSubParams} cech)</span>
                      <strong>{bm.fullClusterPrecisionPct}%</strong>
                    </div>
                    <div>
                      <span>Trafność / Śr. amplituda</span>
                      <strong className="text-accent">
                        {bm.miniHitRatePct}% · +{bm.miniAvgAmpPct}%
                      </strong>
                    </div>
                    <div>
                      <span>Zysk z selekcji wsobnej</span>
                      <strong className={bm.pruningGainPp >= 0 ? 'text-up' : 'text-amber'}>
                        {bm.pruningGainPp >= 0 ? '+' : ''}
                        {bm.pruningGainPp} pp
                      </strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ marginTop: 'auto', width: '100%' }}
                    onClick={() => {
                      setScopeCluster(bm.clusterId);
                      setSelectedNodeId(bm.miniSubsetIds[0] || null);
                      window.scrollTo({ top: 180, behavior: 'smooth' });
                    }}
                  >
                    Otwórz w 3D (widok wsobny klastra) →
                  </button>
                </div>
              ))}
            </div>

            {/* Karta zbiorcza: Pełny zbiór 24 parametrów vs AI-Separowany model ortogonalny */}
            <div className="dep-full-compare-card">
              <div>
                <strong style={{ color: '#FFFFFF', fontSize: 14.5 }}>
                  Adaptacja na większy zbiór danych — Separacja cech dla modelu AI
                </strong>
                <p className="panel-sub" style={{ marginTop: 4 }}>
                  Wyizolowane cechy o najniższym nakładaniu szumu (|r| &lt; 0,62), na których powinien skupiać się model AI:{' '}
                  <b style={{ color: '#93C5FD' }}>
                    {graph.datasetComparison.aiOrthogonalSubset.featureLabels.join(' · ')}
                  </b>
                </p>
              </div>
              <div className="dep-full-compare-pills mono">
                <div className="level-box">
                  <span>Naiwne wszystkie {graph.totalFeatures} cechy</span>
                  <strong>
                    {graph.datasetComparison.naiveAll24.precisionPct}% prec. · {graph.datasetComparison.naiveAll24.hitRatePct}% traf.
                  </strong>
                </div>
                <div className="level-box" style={{ borderColor: 'rgba(52, 211, 153, 0.52)' }}>
                  <span>AI-Separowany zbiór ({graph.datasetComparison.aiOrthogonalSubset.featureCount} cech)</span>
                  <strong className="text-up">
                    {graph.datasetComparison.aiOrthogonalSubset.precisionPct}% prec. · {graph.datasetComparison.aiOrthogonalSubset.hitRatePct}% traf.
                  </strong>
                </div>
              </div>
            </div>
          </article>

          {/* Sekcja: Krótki vs Średni vs Długi okres + Parametry niezależne dla AI */}
          <article className="panel glass-slab" style={{ marginTop: 22 }}>
            <div className="panel-head">
              <div>
                <h2>Mapa horyzontów czasowych i niezależności danych (Dla użytkownika i nauki AI)</h2>
                <p className="panel-sub">
                  Które dane sterują krótkim okresem analizy (1–3d), które średnim (5–14d), które długim (14–180d), a które są najbardziej niezależne od reszty zbioru.
                </p>
              </div>
            </div>

            <div className="dep-horizons-4grid">
              <div className="dep-hcol">
                <strong style={{ color: '#60A5FA' }}>Krótki okres (1–3 dni)</strong>
                {graph.horizonDrivers.short.map((it) => (
                  <button
                    key={it.id}
                    type="button"
                    className="anomaly-item-btn"
                    onClick={() => {
                      setScopeCluster('all');
                      setHorizonFilter('short');
                      setSelectedNodeId(it.id);
                    }}
                  >
                    <div className="dep-peer-top">
                      <span>{it.label}</span>
                      <b className="mono text-accent">{it.power}%</b>
                    </div>
                  </button>
                ))}
              </div>

              <div className="dep-hcol">
                <strong style={{ color: '#C084FC' }}>Średni okres (5–14 dni)</strong>
                {graph.horizonDrivers.mid.map((it) => (
                  <button
                    key={it.id}
                    type="button"
                    className="anomaly-item-btn"
                    onClick={() => {
                      setScopeCluster('all');
                      setHorizonFilter('mid');
                      setSelectedNodeId(it.id);
                    }}
                  >
                    <div className="dep-peer-top">
                      <span>{it.label}</span>
                      <b className="mono" style={{ color: '#C084FC' }}>{it.power}%</b>
                    </div>
                  </button>
                ))}
              </div>

              <div className="dep-hcol">
                <strong style={{ color: '#34D399' }}>Długi okres (14–180 dni)</strong>
                {graph.horizonDrivers.long.map((it) => (
                  <button
                    key={it.id}
                    type="button"
                    className="anomaly-item-btn"
                    onClick={() => {
                      setScopeCluster('all');
                      setHorizonFilter('long');
                      setSelectedNodeId(it.id);
                    }}
                  >
                    <div className="dep-peer-top">
                      <span>{it.label}</span>
                      <b className="mono text-up">{it.power}%</b>
                    </div>
                  </button>
                ))}
              </div>

              <div className="dep-hcol is-indep-col">
                <strong style={{ color: '#FDE68A' }}>◆ Niezależne (Rozdzielić w AI)</strong>
                {graph.horizonDrivers.independent.map((it) => (
                  <button
                    key={it.id}
                    type="button"
                    className="anomaly-item-btn"
                    onClick={() => {
                      setScopeCluster('all');
                      setHorizonFilter('all');
                      setSelectedNodeId(it.id);
                    }}
                  >
                    <div className="dep-peer-top">
                      <span>{it.label}</span>
                      <b className="mono" style={{ color: '#FDE68A' }}>{it.independenceScore}%</b>
                    </div>
                    <div className="panel-sub mono" style={{ fontSize: 10.5 }}>
                      śr. |r| z innymi klastrami: {it.avgInterCorr} · prec. {it.precisionPct}%
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </article>

          {/* Tabela najsilniejszych i najczęstszych linków (krawędzi) */}
          <article className="panel glass-slab table-panel" style={{ marginTop: 22 }}>
            <div className="panel-head" style={{ padding: '18px 20px 10px' }}>
              <div>
                <h2>Najsilniejsze i najczęstsze linki zależności wpływające na wynik wzrostowy</h2>
                <p className="panel-sub">
                  Kliknij wiersz, aby natychmiast podświetlić węzeł i jego połączenia na rzeźbie 3D.
                </p>
              </div>
            </div>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Parametr A ↔ Parametr B</th>
                    <th>Typ linku</th>
                    <th>Korelacja (r)</th>
                    <th>Dystans w zbiorze</th>
                    <th>Częstość w liderach</th>
                    <th>Precyzja pary</th>
                    <th>Siła wpływu</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTopLinks.map((lk) => {
                    const a = nodeById.get(lk.source);
                    const b = nodeById.get(lk.target);
                    if (!a || !b) return null;
                    return (
                      <tr
                        key={lk.id}
                        onClick={() => {
                          setSelectedNodeId(a.id);
                          setActiveLoopId(null);
                          window.scrollTo({ top: 180, behavior: 'smooth' });
                        }}
                      >
                        <td>
                          <strong style={{ color: '#FFFFFF' }}>{a.label}</strong>
                          <span className="text-muted"> ↔ </span>
                          <strong style={{ color: '#93C5FD' }}>{b.label}</strong>
                        </td>
                        <td>
                          <span className="badge">
                            {lk.type === 'intra' ? 'Wsobny (1 klaster)' : 'Międzyklastrowy'}
                          </span>
                        </td>
                        <td className={`mono ${lk.correlation >= 0 ? 'text-up' : 'text-amber'}`}>
                          {lk.correlation >= 0 ? '+' : ''}
                          {lk.correlation}
                        </td>
                        <td className="mono">{lk.distance}</td>
                        <td className="mono">{lk.coOccurrencePct}%</td>
                        <td className="mono text-up">{lk.jointPrecisionPct}%</td>
                        <td className="mono">
                          <strong>{lk.influenceScore}/100</strong>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </article>

          {/* Modal pełnoekranowy 3D */}
          {fullscreen3D && (
            <div className="fullscreen-modal" role="dialog" aria-modal="true" aria-label="Pełnoekranowy wykres zależności 3D">
              <div className="fullscreen-card glass-slab">
                <div className="panel-head" style={{ marginBottom: 10 }}>
                  <div>
                    <h2 style={{ color: '#FFFFFF', margin: 0 }}>
                      Przestrzenna Sieć Zależności 3D — Pełny ekran
                    </h2>
                    <p className="panel-sub">
                      Obracaj w 3D, przybliżaj kółkiem myszy lub gestem, kliknij węzeł aby odizolować jego wiązki i pętle.
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className={`tool-btn ${autoRotate ? 'active' : ''}`}
                      onClick={() => setAutoRotate((v) => !v)}
                    >
                      {autoRotate ? '● Auto-obrót' : '○ Auto-obrót'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setFullscreen3D(false)}
                    >
                      ✕ Zamknij (Esc)
                    </button>
                  </div>
                </div>
                <div className="dep3d-fullscreen-wrap">
                  <DependencyNetwork3D
                    graph={graph}
                    scopeCluster={scopeCluster}
                    horizonFilter={horizonFilter}
                    minInfluence={minInfluence}
                    showLoops={showLoops}
                    showBridges={showBridges}
                    highlightIndependent={highlightIndependent}
                    showLabels={showLabels}
                    autoRotate={autoRotate}
                    isolateSelected={isolateSelected}
                    ecoGpu={ecoGpu}
                    selectedNodeId={selectedNode?.id || null}
                    activeLoopId={activeLoopId}
                    activeBridgeId={activeBridgeId}
                    onSelectNode={(id) => {
                      setSelectedNodeId(id);
                      setActiveLoopId(null);
                      setActiveBridgeId(null);
                    }}
                    fullscreen={true}
                    onToggleFullscreen={() => setFullscreen3D(false)}
                  />
                </div>
              </div>
            </div>
          )}
        </>
      ) : null}
    </section>
  );
}
