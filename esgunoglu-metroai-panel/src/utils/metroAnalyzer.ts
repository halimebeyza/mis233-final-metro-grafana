export interface AnalyzedPoint {
  index: number;
  timestamp: number | null;
  label: string;
  value: number;
  rollingMedian: number;
  rollingMad: number;
  robustZ: number;
  isAnomaly: boolean;
  groundTruth?: boolean;
}

export interface ForecastResult {
  slope: number;
  trend: 'Artıyor' | 'Azalıyor' | 'Dengeli';
  predictions: number[];
}

export interface BenchmarkMetrics {
  tp: number;
  fp: number;
  fn: number;
  tn: number;
  precision: number;
  recall: number;
  f1: number;
}

export interface AnalysisSummary {
  points: AnalyzedPoint[];
  anomalyCount: number;
  anomalyRate: number;
  latestValue: number;
  minValue: number;
  maxValue: number;
  forecast: ForecastResult;
  benchmark: BenchmarkMetrics | null;
  insightText: string;
}

export function median(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

export function computeLinearForecast(values: number[], windowSize: number, steps: number): ForecastResult {
  if (values.length < 2) {
    return {
      slope: 0,
      trend: 'Dengeli',
      predictions: steps > 0 && values.length === 1 ? Array(steps).fill(values[0]) : [],
    };
  }

  const slice = values.slice(-Math.max(2, windowSize));
  const n = slice.length;
  const meanX = (n - 1) / 2;
  const meanY = slice.reduce((acc, v) => acc + v, 0) / n;

  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    const dx = i - meanX;
    num += dx * (slice[i] - meanY);
    den += dx * dx;
  }

  const slope = den === 0 ? 0 : num / den;
  const intercept = meanY - slope * meanX;
  const valueSpread = Math.max(...slice) - Math.min(...slice);
  const slopeThreshold = Math.max(0.05, valueSpread * 0.015);

  let trend: ForecastResult['trend'] = 'Dengeli';
  if (slope > slopeThreshold) {
    trend = 'Artıyor';
  } else if (slope < -slopeThreshold) {
    trend = 'Azalıyor';
  }

  const predictions: number[] = [];
  for (let s = 1; s <= Math.max(0, steps); s++) {
    const pred = intercept + slope * (n - 1 + s);
    predictions.push(Number.isFinite(pred) ? Math.max(0, pred) : meanY);
  }

  return { slope, trend, predictions };
}

export function analyzeMetroSeries(
  values: number[],
  options: {
    timestamps?: Array<number | null>;
    labels?: string[];
    groundTruths?: Array<boolean | undefined>;
    windowSize?: number;
    madThreshold?: number;
    forecastSteps?: number;
  } = {}
): AnalysisSummary {
  const windowSize = Math.max(3, Math.floor(options.windowSize ?? 11));
  const madThreshold = Math.max(1.0, options.madThreshold ?? 3.0);
  const forecastSteps = Math.max(0, Math.floor(options.forecastSteps ?? 5));

  if (values.length === 0) {
    return {
      points: [],
      anomalyCount: 0,
      anomalyRate: 0,
      latestValue: 0,
      minValue: 0,
      maxValue: 0,
      forecast: { slope: 0, trend: 'Dengeli', predictions: [] },
      benchmark: null,
      insightText: 'Analiz için veri bulunamadı.',
    };
  }

  const points: AnalyzedPoint[] = values.map((value, idx) => {
    const start = Math.max(0, idx - windowSize + 1);
    const windowSlice = values.slice(start, idx + 1);
    // Reference history excludes current point once enough history exists so spikes don't mask themselves
    const refSlice = windowSlice.length > 3 ? windowSlice.slice(0, -1) : windowSlice;

    const med = median(refSlice);
    const absDevs = refSlice.map((v) => Math.abs(v - med));
    const mad = median(absDevs);
    const scale = Math.max(mad, Math.max(0.5, Math.abs(med) * 0.02));
    const robustZ = (0.6745 * (value - med)) / scale;
    const isAnomaly = refSlice.length >= 3 && Math.abs(robustZ) > madThreshold;

    return {
      index: idx,
      timestamp: options.timestamps?.[idx] ?? null,
      label: options.labels?.[idx] ?? `#${idx + 1}`,
      value,
      rollingMedian: med,
      rollingMad: mad,
      robustZ,
      isAnomaly,
      groundTruth: options.groundTruths?.[idx],
    };
  });

  const anomalyCount = points.filter((p) => p.isAnomaly).length;
  const anomalyRate = (anomalyCount / points.length) * 100;
  const latestValue = values[values.length - 1];
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const forecast = computeLinearForecast(values, windowSize, forecastSteps);

  let benchmark: BenchmarkMetrics | null = null;
  const labeled = points.filter((p) => typeof p.groundTruth === 'boolean');
  if (labeled.length > 0) {
    let tp = 0;
    let fp = 0;
    let fn = 0;
    let tn = 0;
    for (const p of labeled) {
      if (p.isAnomaly && p.groundTruth) {
        tp++;
      } else if (p.isAnomaly && !p.groundTruth) {
        fp++;
      } else if (!p.isAnomaly && p.groundTruth) {
        fn++;
      } else {
        tn++;
      }
    }
    const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
    const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
    const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
    benchmark = { tp, fp, fn, tn, precision, recall, f1 };
  }

  const lastPoint = points[points.length - 1];
  const nextPred = forecast.predictions.length > 0 ? forecast.predictions[0] : latestValue;
  const insightText = lastPoint.isAnomaly
    ? `Son noktada ani yoğunluk sapması tespit edildi (z=${lastPoint.robustZ.toFixed(2)}). Trend: ${forecast.trend}, sonraki adım tahmini: ${nextPred.toFixed(1)}.`
    : `Akış normal seyrediyor (${anomalyCount}/${points.length} anomali). Trend: ${forecast.trend}, sonraki adım tahmini: ${nextPred.toFixed(1)}.`;

  return {
    points,
    anomalyCount,
    anomalyRate,
    latestValue,
    minValue,
    maxValue,
    forecast,
    benchmark,
    insightText,
  };
}
