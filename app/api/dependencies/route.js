import { NextResponse } from 'next/server';
import { buildMarketOverview } from '@/lib/analyzer';
import { buildDependencyGraph } from '@/lib/dependencyGraphEngine';
import { loadLearningState, saveLearningState } from '@/lib/learningEngine';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const force = searchParams.get('force') === '1';
    const overview = await buildMarketOverview(force);
    const graph = buildDependencyGraph(overview);

    return NextResponse.json(
      {
        ok: true,
        ...graph
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err.message || 'Nie udało się zbudować grafu zależności 3D.' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const action = body?.action || 'apply_ai_feature_map';

    if (action !== 'apply_ai_feature_map') {
      return NextResponse.json(
        { ok: false, error: 'Nieznana akcja API grafu zależności.' },
        { status: 400 }
      );
    }

    const overview = await buildMarketOverview(false);
    const graph = buildDependencyGraph(overview);
    const curState = await loadLearningState();
    const rec = graph.aiFeatureSeparation.recommendedAiWeights;

    const nextWeights = {
      ...(curState.weights || {}),
      ...rec
    };

    const nextEpoch = Number(curState.epoch || 1) + 1;
    const logEntry = {
      at: new Date().toISOString(),
      epoch: nextEpoch,
      mode: 'dependency_3d_ai_separation',
      summary: `Zastosowano separację cech z grafu 3D (${graph.datasetComparison.aiOrthogonalSubset.featureCount} cech ortogonalnych, precyzja ${graph.datasetComparison.aiOrthogonalSubset.precisionPct}%, zysk ${graph.datasetComparison.separationGainPp >= 0 ? '+' : ''}${graph.datasetComparison.separationGainPp} pp vs wszystkie ${graph.totalFeatures} cech).`,
      isolatedFeatures: graph.datasetComparison.aiOrthogonalSubset.featureLabels,
      prunedRedundant: graph.aiFeatureSeparation.redundantPruneCandidates.map((r) => r.label)
    };

    const nextState = {
      ...curState,
      epoch: nextEpoch,
      weights: nextWeights,
      lastLearnedAt: new Date().toISOString(),
      aiFeatureTopology: {
        updatedAt: new Date().toISOString(),
        orthogonalFeatureIds: graph.datasetComparison.aiOrthogonalSubset.featureIds,
        orthogonalFeatureLabels: graph.datasetComparison.aiOrthogonalSubset.featureLabels,
        hubs: graph.aiFeatureSeparation.hubs.map((h) => h.label),
        independentAnchors: graph.aiFeatureSeparation.independentAnchors.map((a) => a.label),
        redundantPruned: graph.aiFeatureSeparation.redundantPruneCandidates.map((r) => r.label),
        topLoops: graph.topLoops.slice(0, 4).map((l) => ({
          nodes: l.nodeLabels,
          precisionPct: l.precisionPct,
          loopType: l.loopType
        })),
        interLoopBridges: (graph.interLoopBridges || []).slice(0, 4).map((b) => ({
          bridge: `${b.bridgeFromLabel} ⇄ ${b.bridgeToLabel}`,
          propagationLagDays: b.propagationLagDays,
          stabilityScore: b.stabilityScore,
          combinedPrecisionPct: b.combinedPrecisionPct
        })),
        noiseSilencedPct: graph.noiseReduction?.silencedPct ?? null
      },
      learningLog: [logEntry, ...(Array.isArray(curState.learningLog) ? curState.learningLog : [])].slice(0, 30)
    };

    const saved = await saveLearningState(nextState);

    return NextResponse.json(
      {
        ok: true,
        storage: saved.storage,
        epoch: nextEpoch,
        weights: nextState.weights,
        aiFeatureTopology: nextState.aiFeatureTopology,
        message: `Zastosowano mapę cech 3D w silniku uczenia AI (epoka #${nextEpoch}). Rozdzielono ${graph.datasetComparison.aiOrthogonalSubset.featureCount} cech ortogonalnych i zaktualizowano wagi predykcji.`
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err.message || 'Nie udało się zapisać mapy cech do silnika AI.' },
      { status: 500 }
    );
  }
}
