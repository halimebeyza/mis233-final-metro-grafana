import React, { useMemo, useState } from 'react';
import { PanelProps } from '@grafana/data';
import { SimpleOptions } from '../types';
import { css, cx } from '@emotion/css';
import { useStyles2, useTheme2 } from '@grafana/ui';
import { analyzeMetroSeries, AnalyzedPoint } from '../utils/metroAnalyzer';

interface Props extends PanelProps<SimpleOptions> {}

const getStyles = () => {
  return {
    wrapper: css`
      font-family: Inter, 'Open Sans', sans-serif;
      display: flex;
      flex-direction: column;
      padding: 8px 12px;
      box-sizing: border-box;
      overflow: auto;
      gap: 6px;
    `,
    header: css`
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      border-bottom: 1px solid rgba(128, 128, 128, 0.25);
      padding-bottom: 5px;
      flex-shrink: 0;
    `,
    title: css`
      font-size: 14px;
      font-weight: 600;
    `,
    badge: css`
      font-size: 11px;
      font-weight: 600;
      padding: 2px 9px;
      border-radius: 999px;
      color: #0f172a;
      white-space: nowrap;
    `,
    emptyBox: css`
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 14px;
      border-radius: 8px;
      border: 1px dashed rgba(128, 128, 128, 0.4);
      font-size: 13px;
      text-align: center;
      opacity: 0.85;
    `,
    errorBox: css`
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 12px 14px;
      border-radius: 8px;
      border: 1px solid rgba(248, 113, 113, 0.6);
      background: rgba(239, 68, 68, 0.12);
      color: #fca5a5;
      font-size: 12px;
      line-height: 1.45;
      text-align: center;
    `,
    statRow: css`
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      flex-shrink: 0;
    `,
    statCard: css`
      padding: 5px 9px;
      border-radius: 6px;
      background: rgba(128, 128, 128, 0.1);
      min-width: 78px;
      flex: 1 1 78px;
    `,
    statLabel: css`
      font-size: 10px;
      opacity: 0.75;
    `,
    statValue: css`
      font-size: 13px;
      font-weight: 700;
      margin-top: 1px;
    `,
    chartContainer: css`
      position: relative;
      flex: 1 1 auto;
      min-height: 75px;
      width: 100%;
      overflow: hidden;
    `,
    tooltip: css`
      position: absolute;
      top: 6px;
      right: 6px;
      padding: 7px 10px;
      border-radius: 6px;
      background: rgba(15, 23, 42, 0.92);
      color: #f8fafc;
      font-size: 11px;
      line-height: 1.45;
      pointer-events: none;
      border: 1px solid rgba(148, 163, 184, 0.35);
      max-width: 230px;
      z-index: 5;
    `,
    insightBox: css`
      padding: 5px 9px;
      border-radius: 6px;
      background: rgba(56, 189, 248, 0.08);
      border-left: 3px solid #38bdf8;
      font-size: 11px;
      line-height: 1.35;
      flex-shrink: 0;
    `,
    footer: css`
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      font-size: 11px;
      border-top: 1px solid rgba(128, 128, 128, 0.2);
      padding-top: 5px;
      opacity: 0.9;
      gap: 6px;
      flex-shrink: 0;
      margin-top: auto;
    `,
  };
};

export const SimplePanel: React.FC<Props> = ({ options, data, width, height }) => {
  const theme = useTheme2();
  const styles = useStyles2(getStyles);
  const accent = options.accentColor || theme.colors.primary.main;
  const developerText = options.developerName?.trim() || 'Developed by Halime Beyza Eşgünoğlu';

  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [pinnedIndex, setPinnedIndex] = useState<number | null>(null);

  const errorMessage = data.error?.message || data.errors?.[0]?.message;

  const firstSeries = data.series[0];
  const rawSeriesName = firstSeries?.name?.trim();
  const hasMeaningfulSeriesName =
    Boolean(rawSeriesName) &&
    rawSeriesName !== 'A-series' &&
    rawSeriesName !== 'B-series' &&
    rawSeriesName !== 'Series';
  const lineBadgeText =
    (options.useSeriesName ?? true) && hasMeaningfulSeriesName
      ? rawSeriesName!
      : options.metroLine || 'M2 Yenikapı - Hacıosman';

  const numericField = firstSeries?.fields.find((f) => f.type === 'number');
  const timeField = firstSeries?.fields.find((f) => f.type === 'time');
  const truthField = firstSeries?.fields.find(
    (f) => f.name.toLowerCase() === 'is_anomaly' || f.name.toLowerCase() === 'ground_truth'
  );

  const extracted = useMemo(() => {
    if (!firstSeries || !numericField || firstSeries.length === 0) {
      return null;
    }

    const values: number[] = [];
    const timestamps: Array<number | null> = [];
    const labels: string[] = [];
    const groundTruths: Array<boolean | undefined> = [];

    for (let i = 0; i < firstSeries.length; i++) {
      const raw = Number(numericField.values[i]);
      if (!Number.isFinite(raw)) {
        continue;
      }
      values.push(raw);

      const rawTime = timeField ? Number(timeField.values[i]) : NaN;
      if (Number.isFinite(rawTime)) {
        timestamps.push(rawTime);
        labels.push(
          new Date(rawTime).toLocaleTimeString('tr-TR', {
            hour: '2-digit',
            minute: '2-digit',
          })
        );
      } else {
        timestamps.push(null);
        labels.push(`#${values.length}`);
      }

      if (truthField) {
        const gt = truthField.values[i];
        groundTruths.push(gt === true || gt === 1 || gt === '1' || gt === 'true');
      } else {
        groundTruths.push(undefined);
      }
    }

    if (values.length === 0) {
      return null;
    }

    return analyzeMetroSeries(values, {
      timestamps,
      labels,
      groundTruths,
      windowSize: options.windowSize ?? 11,
      madThreshold: options.madThreshold ?? 3.0,
      forecastSteps: options.forecastSteps ?? 5,
    });
  }, [firstSeries, numericField, timeField, truthField, options.windowSize, options.madThreshold, options.forecastSteps]);

  const activePoint: AnalyzedPoint | null = useMemo(() => {
    if (!extracted) {
      return null;
    }
    const idx = hoveredIndex ?? pinnedIndex;
    if (idx === null || idx < 0 || idx >= extracted.points.length) {
      return null;
    }
    return extracted.points[idx];
  }, [extracted, hoveredIndex, pinnedIndex]);

  const svgWidth = Math.max(200, width - 24);
  const compact = height < 285;
  const reservedHeight = compact ? 155 : 225;
  const svgHeight = Math.max(75, height - reservedHeight);

  return (
    <div
      className={cx(
        styles.wrapper,
        css`
          width: ${width}px;
          height: ${height}px;
          color: ${theme.colors.text.primary};
        `
      )}
    >
      <div className={styles.header}>
        <div className={styles.title}>🚇 İstanbul Metro AI Analytics</div>
        <span className={styles.badge} style={{ backgroundColor: accent }}>
          {lineBadgeText}
        </span>
      </div>

      {errorMessage ? (
        <div className={styles.errorBox}>
          ⚠ Veri Kaynağı Hatası: {errorMessage}
        </div>
      ) : !extracted ? (
        <div className={styles.emptyBox}>
          Henüz veri yok — bir veri kaynağı seçip sorguyu çalıştırın.
        </div>
      ) : (
        <>
          <div className={styles.statRow}>
            {options.showSeriesCount && (
              <div className={styles.statCard}>
                <div className={styles.statLabel}>Veri Noktası</div>
                <div className={styles.statValue}>{extracted.points.length}</div>
              </div>
            )}
            <div className={styles.statCard}>
              <div className={styles.statLabel}>Son Değer</div>
              <div className={styles.statValue} style={{ color: accent }}>
                {extracted.latestValue.toFixed(1)}
              </div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statLabel}>Anomali (MAD)</div>
              <div
                className={styles.statValue}
                style={{ color: extracted.anomalyCount > 0 ? '#f87171' : '#34d399' }}
              >
                {extracted.anomalyCount} ({extracted.anomalyRate.toFixed(1)}%)
              </div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statLabel}>Trend</div>
              <div className={styles.statValue}>{extracted.forecast.trend}</div>
            </div>
            {extracted.benchmark && (
              <div className={styles.statCard}>
                <div className={styles.statLabel}>AI F1 / Precision</div>
                <div className={styles.statValue}>
                  {(extracted.benchmark.f1 * 100).toFixed(0)}% / {(extracted.benchmark.precision * 100).toFixed(0)}%
                </div>
              </div>
            )}
          </div>

          <div className={styles.chartContainer}>
            {(() => {
              const padL = 36;
              const padR = 12;
              const padT = 10;
              const padB = 20;
              const innerW = Math.max(40, svgWidth - padL - padR);
              const innerH = Math.max(40, svgHeight - padT - padB);

              const forecastPts = options.showAiInsights ? extracted.forecast.predictions : [];
              const allVals = [
                ...extracted.points.map((p) => p.value),
                ...extracted.points.map((p) => p.rollingMedian),
                ...forecastPts,
              ];
              const yMin = Math.min(...allVals);
              const yMax = Math.max(...allVals);
              const ySpan = Math.max(1e-6, yMax - yMin);
              const totalSteps = Math.max(1, extracted.points.length + forecastPts.length - 1);

              const toX = (i: number) => padL + (i / totalSteps) * innerW;
              const toY = (v: number) => padT + innerH - ((v - yMin) / ySpan) * innerH;

              const valuePath = extracted.points
                .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(p.value).toFixed(1)}`)
                .join(' ');

              const medianPath = extracted.points
                .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(p.rollingMedian).toFixed(1)}`)
                .join(' ');

              const lastIdx = extracted.points.length - 1;
              const forecastPath =
                forecastPts.length > 0
                  ? [
                      `M ${toX(lastIdx).toFixed(1)} ${toY(extracted.points[lastIdx].value).toFixed(1)}`,
                      ...forecastPts.map(
                        (v, idx) => `L ${toX(lastIdx + 1 + idx).toFixed(1)} ${toY(v).toFixed(1)}`
                      ),
                    ].join(' ')
                  : '';

              const handlePointerMove = (e: React.MouseEvent<SVGSVGElement>) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const relX = e.clientX - rect.left - padL;
                const ratio = Math.max(0, Math.min(1, relX / innerW));
                const approxIdx = Math.round(ratio * totalSteps);
                const clamped = Math.max(0, Math.min(extracted.points.length - 1, approxIdx));
                setHoveredIndex(clamped);
              };

              return (
                <svg
                  width={svgWidth}
                  height={svgHeight}
                  onMouseMove={handlePointerMove}
                  onMouseLeave={() => setHoveredIndex(null)}
                  onClick={() => {
                    if (hoveredIndex !== null) {
                      setPinnedIndex((prev) => (prev === hoveredIndex ? null : hoveredIndex));
                    }
                  }}
                  style={{ display: 'block', cursor: 'crosshair' }}
                >
                  {/* Grid & Y labels */}
                  {[0, 0.5, 1].map((t) => {
                    const yVal = yMin + t * ySpan;
                    const yPos = toY(yVal);
                    return (
                      <g key={t}>
                        <line
                          x1={padL}
                          x2={svgWidth - padR}
                          y1={yPos}
                          y2={yPos}
                          stroke="rgba(148,163,184,0.2)"
                          strokeDasharray="3 3"
                        />
                        <text
                          x={padL - 4}
                          y={yPos + 3}
                          textAnchor="end"
                          fontSize="9"
                          fill={theme.colors.text.secondary}
                        >
                          {yVal.toFixed(0)}
                        </text>
                      </g>
                    );
                  })}

                  {/* Rolling Median baseline */}
                  <path
                    d={medianPath}
                    fill="none"
                    stroke="rgba(148,163,184,0.65)"
                    strokeWidth={1.2}
                    strokeDasharray="4 3"
                  />

                  {/* Main series line */}
                  <path d={valuePath} fill="none" stroke={accent} strokeWidth={2} />

                  {/* AI Forecast dashed extension */}
                  {forecastPath && (
                    <path
                      d={forecastPath}
                      fill="none"
                      stroke="#fbbf24"
                      strokeWidth={2}
                      strokeDasharray="5 4"
                    />
                  )}

                  {/* Anomaly markers */}
                  {extracted.points
                    .filter((p) => p.isAnomaly)
                    .map((p) => (
                      <circle
                        key={p.index}
                        cx={toX(p.index)}
                        cy={toY(p.value)}
                        r={4.2}
                        fill="#ef4444"
                        stroke="#ffffff"
                        strokeWidth={1.2}
                      />
                    ))}

                  {/* Active hover / pinned crosshair */}
                  {activePoint && (
                    <g>
                      <line
                        x1={toX(activePoint.index)}
                        x2={toX(activePoint.index)}
                        y1={padT}
                        y2={padT + innerH}
                        stroke="rgba(248,250,252,0.5)"
                        strokeDasharray="2 2"
                      />
                      <circle
                        cx={toX(activePoint.index)}
                        cy={toY(activePoint.value)}
                        r={5.5}
                        fill={activePoint.isAnomaly ? '#ef4444' : accent}
                        stroke="#ffffff"
                        strokeWidth={2}
                      />
                    </g>
                  )}

                  {/* X-axis start/end labels */}
                  <text x={padL} y={svgHeight - 4} fontSize="9" fill={theme.colors.text.secondary}>
                    {extracted.points[0].label}
                  </text>
                  <text
                    x={svgWidth - padR}
                    y={svgHeight - 4}
                    textAnchor="end"
                    fontSize="9"
                    fill={theme.colors.text.secondary}
                  >
                    {extracted.points[lastIdx].label}
                  </text>
                </svg>
              );
            })()}

            {activePoint && (
              <div className={styles.tooltip}>
                <div>
                  <strong>{activePoint.label}</strong> {pinnedIndex === activePoint.index ? '(Sabitlendi)' : ''}
                </div>
                <div>Değer: <strong>{activePoint.value.toFixed(2)}</strong></div>
                <div>Kayan Medyan: {activePoint.rollingMedian.toFixed(2)}</div>
                <div>Robust Z (MAD): {activePoint.robustZ.toFixed(2)}</div>
                <div style={{ color: activePoint.isAnomaly ? '#fca5a5' : '#86efac', fontWeight: 600 }}>
                  {activePoint.isAnomaly ? '⚠ ANOMALİ TESPİTİ' : '✓ Normal Yoğunluk'}
                </div>
              </div>
            )}
          </div>

          {options.showAiInsights && !compact && (
            <div className={styles.insightBox} style={{ borderLeftColor: accent }}>
              <strong>AI Analiz Özeti (Rolling Median/MAD):</strong> {extracted.insightText}
              {extracted.benchmark && (
                <span>
                  {' '}
                  | Benchmark: TP={extracted.benchmark.tp}, FP={extracted.benchmark.fp}, FN={extracted.benchmark.fn}
                </span>
              )}
            </div>
          )}
        </>
      )}

      <div className={styles.footer}>
        <span data-testid="developer-credit">{developerText}</span>
        <span>MIS 233 · Fall 2026</span>
      </div>
    </div>
  );
};
