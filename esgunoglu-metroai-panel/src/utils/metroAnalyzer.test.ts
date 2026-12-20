import { analyzeMetroSeries, computeLinearForecast, median } from './metroAnalyzer';

describe('metroAnalyzer (Rolling Median / MAD & Forecast)', () => {
  it('computes median for odd and even arrays', () => {
    expect(median([10, 30, 20])).toBe(20);
    expect(median([10, 20, 30, 40])).toBe(25);
    expect(median([])).toBe(0);
  });

  it('flags an extreme spike as anomaly without marking steady baseline points', () => {
    const series = [100, 102, 99, 101, 100, 103, 98, 101, 240, 100, 102];
    const result = analyzeMetroSeries(series, {
      windowSize: 7,
      madThreshold: 3.0,
      forecastSteps: 3,
    });

    expect(result.anomalyCount).toBe(1);
    expect(result.points[8].isAnomaly).toBe(true);
    expect(result.points[0].isAnomaly).toBe(false);
    expect(result.points[10].isAnomaly).toBe(false);
  });

  it('handles flat constant series safely without NaN or false alarms', () => {
    const flat = [50, 50, 50, 50, 50, 50, 50];
    const result = analyzeMetroSeries(flat, { windowSize: 5, madThreshold: 3.0 });

    expect(result.anomalyCount).toBe(0);
    result.points.forEach((p) => {
      expect(Number.isFinite(p.robustZ)).toBe(true);
    });
  });

  it('detects upward trend and generates non-negative forecast steps', () => {
    const rising = [10, 20, 30, 40, 50, 60];
    const forecast = computeLinearForecast(rising, 6, 3);

    expect(forecast.trend).toBe('Artıyor');
    expect(forecast.predictions).toHaveLength(3);
    expect(forecast.predictions[0]).toBeGreaterThan(60);
  });

  it('computes TP/FP/FN precision and recall when groundTruth labels are provided', () => {
    const values = [100, 101, 99, 100, 102, 98, 250, 100];
    const groundTruths = [false, false, false, false, false, false, true, false];

    const result = analyzeMetroSeries(values, {
      windowSize: 6,
      madThreshold: 3.0,
      groundTruths,
    });

    expect(result.benchmark).not.toBeNull();
    expect(result.benchmark?.tp).toBe(1);
    expect(result.benchmark?.fp).toBe(0);
    expect(result.benchmark?.fn).toBe(0);
    expect(result.benchmark?.precision).toBe(1);
    expect(result.benchmark?.recall).toBe(1);
  });
});
