import { MetroLineId } from '../types';

export interface MetroLineConfig {
  id: MetroLineId;
  name: string;
  baseLoad: number;
  amplitude: number;
}

export const METRO_LINES: Record<MetroLineId, MetroLineConfig> = {
  M2: { id: 'M2', name: 'M2 Yenikapı - Hacıosman', baseLoad: 4200, amplitude: 1400 },
  M4: { id: 'M4', name: 'M4 Kadıköy - Sabiha Gökçen', baseLoad: 2900, amplitude: 950 },
  M5: { id: 'M5', name: 'M5 Üsküdar - Samandıra', baseLoad: 2600, amplitude: 850 },
  M11: { id: 'M11', name: 'M11 Gayrettepe - İstanbul Havalimanı', baseLoad: 1450, amplitude: 480 },
};

export interface GeneratedMetroSeries {
  timestamps: number[];
  passengers: number[];
  isAnomaly: number[];
  labels: string[];
}

export function generateMetroSeries(params: {
  metroLine: MetroLineId;
  from: number;
  to: number;
  pointCount: number;
  spikeCount: number;
}): GeneratedMetroSeries {
  const line = METRO_LINES[params.metroLine] ?? METRO_LINES.M2;
  const count = Math.max(10, Math.min(240, Math.floor(params.pointCount || 60)));
  const spikesRequested = Math.max(0, Math.min(Math.floor(count / 8), Math.floor(params.spikeCount ?? 3)));
  const span = Math.max(60_000, params.to - params.from);

  // Choose well-separated ground-truth spike indices after an initial warm-up window
  const spikeIndices = new Set<number>();
  if (spikesRequested > 0) {
    const startIdx = Math.min(count - 2, 12);
    const usable = Math.max(1, count - startIdx - 1);
    for (let s = 0; s < spikesRequested; s++) {
      const idx = Math.min(count - 1, startIdx + Math.floor(((s + 0.5) * usable) / spikesRequested));
      spikeIndices.add(idx);
    }
  }

  const lineSeed = line.id.charCodeAt(0) + (line.id.charCodeAt(1) || 0);
  const timestamps: number[] = [];
  const passengers: number[] = [];
  const isAnomaly: number[] = [];
  const labels: string[] = [];

  for (let i = 0; i < count; i++) {
    const ts = Math.round(params.from + (i / Math.max(1, count - 1)) * span);
    timestamps.push(ts);

    // Smooth Istanbul commute wave + deterministic pseudo-noise
    const phase = (i / count) * Math.PI * 2;
    const commuteWave = Math.sin(phase - 0.6) * line.amplitude * 0.65 + Math.cos(phase * 2) * line.amplitude * 0.25;
    const noise = Math.sin(i * 1.7 + lineSeed) * (line.baseLoad * 0.035);
    let value = Math.max(200, Math.round(line.baseLoad + commuteWave + noise));

    const anomalous = spikeIndices.has(i);
    if (anomalous) {
      value = Math.round(value * 1.85 + line.amplitude * 0.6);
    }

    passengers.push(value);
    isAnomaly.push(anomalous ? 1 : 0);
    labels.push(line.name);
  }

  return { timestamps, passengers, isAnomaly, labels };
}

export interface IbbDatasetItem {
  title: string;
  resourceCount: number;
  organization: string;
}

export function parseIbbCkanResponse(payload: unknown): IbbDatasetItem[] {
  const data = payload as {
    success?: boolean;
    result?: {
      results?: Array<{
        title?: string;
        num_resources?: number;
        resources?: unknown[];
        organization?: { title?: string };
      }>;
    };
  };

  const results = data?.result?.results;
  if (!Array.isArray(results)) {
    return [];
  }

  return results.slice(0, 20).map((item, idx) => ({
    title: item.title || `İBB Raylı Sistem Veri Seti #${idx + 1}`,
    resourceCount: typeof item.num_resources === 'number' ? item.num_resources : item.resources?.length ?? 1,
    organization: item.organization?.title || 'İBB Açık Veri',
  }));
}
