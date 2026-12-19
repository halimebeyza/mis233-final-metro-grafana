import React from 'react';
import { PanelProps } from '@grafana/data';
import { SimpleOptions } from 'types';
import { css, cx } from '@emotion/css';
import { useStyles2, useTheme2 } from '@grafana/ui';

interface Props extends PanelProps<SimpleOptions> {}

const getStyles = () => {
  return {
    wrapper: css`
      font-family: Inter, 'Open Sans', sans-serif;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 12px 16px;
      box-sizing: border-box;
      overflow: auto;
      gap: 10px;
    `,
    header: css`
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      border-bottom: 1px solid rgba(128, 128, 128, 0.25);
      padding-bottom: 8px;
    `,
    title: css`
      font-size: 15px;
      font-weight: 600;
      margin: 0;
    `,
    badge: css`
      font-size: 12px;
      font-weight: 600;
      padding: 3px 10px;
      border-radius: 999px;
      color: #0f172a;
    `,
    body: css`
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 8px;
    `,
    emptyBox: css`
      padding: 14px;
      border-radius: 8px;
      border: 1px dashed rgba(128, 128, 128, 0.4);
      font-size: 13px;
      text-align: center;
      opacity: 0.85;
    `,
    statRow: css`
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
    `,
    statCard: css`
      padding: 10px 14px;
      border-radius: 8px;
      background: rgba(128, 128, 128, 0.1);
      min-width: 120px;
    `,
    statLabel: css`
      font-size: 11px;
      opacity: 0.75;
    `,
    statValue: css`
      font-size: 18px;
      font-weight: 700;
      margin-top: 2px;
    `,
    footer: css`
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      font-size: 12px;
      border-top: 1px solid rgba(128, 128, 128, 0.2);
      padding-top: 8px;
      opacity: 0.9;
    `,
  };
};

export const SimplePanel: React.FC<Props> = ({ options, data, width, height }) => {
  const theme = useTheme2();
  const styles = useStyles2(getStyles);
  const accent = options.accentColor || theme.colors.primary.main;
  const developerText = options.developerName?.trim() || 'Developed by Halime Beyza Eşgünoğlu';

  const firstSeries = data.series[0];
  const numericField = firstSeries?.fields.find((f) => f.type === 'number');
  const pointCount = firstSeries?.length ?? 0;
  const latestValue =
    numericField && pointCount > 0 ? numericField.values[pointCount - 1] : null;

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
        <span
          className={styles.badge}
          style={{ backgroundColor: accent }}
        >
          {options.metroLine || 'M2 Yenikapı - Hacıosman'}
        </span>
      </div>

      <div className={styles.body}>
        {data.series.length === 0 || pointCount === 0 ? (
          <div className={styles.emptyBox}>
            Henüz veri yok — bir veri kaynağı seçip sorguyu çalıştırın.
          </div>
        ) : (
          <div className={styles.statRow}>
            {options.showSeriesCount && (
              <>
                <div className={styles.statCard}>
                  <div className={styles.statLabel}>Seri Sayısı</div>
                  <div className={styles.statValue}>{data.series.length}</div>
                </div>
                <div className={styles.statCard}>
                  <div className={styles.statLabel}>Veri Noktası</div>
                  <div className={styles.statValue}>{pointCount}</div>
                </div>
              </>
            )}
            <div className={styles.statCard}>
              <div className={styles.statLabel}>Son Değer</div>
              <div className={styles.statValue} style={{ color: accent }}>
                {latestValue !== null ? Number(latestValue).toFixed(2) : '-'}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className={styles.footer}>
        <span data-testid="developer-credit">{developerText}</span>
        <span>MIS 233 · Fall 2026</span>
      </div>
    </div>
  );
};
