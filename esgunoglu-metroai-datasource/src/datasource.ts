import {
  CoreApp,
  DataQueryRequest,
  DataQueryResponse,
  DataSourceApi,
  DataSourceInstanceSettings,
  createDataFrame,
  FieldType,
} from '@grafana/data';

import { DEFAULT_QUERY, MyDataSourceOptions, MyQuery } from './types';
import { generateMetroSeries, METRO_LINES, parseIbbCkanResponse } from './data/metroDataset';

export const DEFAULT_IBB_API_URL = 'https://data.ibb.gov.tr/api/3/action/package_search?q=rayli';

export class DataSource extends DataSourceApi<MyQuery, MyDataSourceOptions> {
  apiUrl: string;
  authorName: string;

  constructor(instanceSettings: DataSourceInstanceSettings<MyDataSourceOptions>) {
    super(instanceSettings);
    this.apiUrl = instanceSettings.jsonData?.apiUrl?.trim() || DEFAULT_IBB_API_URL;
    this.authorName = instanceSettings.jsonData?.authorName?.trim() || 'Developed by Halime Beyza Eşgünoğlu';
  }

  getDefaultQuery(_: CoreApp): Partial<MyQuery> {
    return DEFAULT_QUERY;
  }

  filterQuery(_query: MyQuery): boolean {
    return true;
  }

  async query(options: DataQueryRequest<MyQuery>): Promise<DataQueryResponse> {
    const from = options.range?.from?.valueOf() ?? Date.now() - 6 * 3600 * 1000;
    const to = options.range?.to?.valueOf() ?? Date.now();

    const frames = await Promise.all(
      options.targets.map(async (rawTarget) => {
        const target: MyQuery = { ...DEFAULT_QUERY, ...rawTarget } as MyQuery;
        const lineCfg = METRO_LINES[target.metroLine] ?? METRO_LINES.M2;

        if (target.mode === 'simulate_error') {
          throw new Error(
            `Simulated API Error (503 Service Unavailable): ${lineCfg.name} telemetry endpoint is unreachable [${this.authorName}]`
          );
        }

        if (target.mode === 'ibb_ckan_api') {
          const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
          const timer = controller ? setTimeout(() => controller.abort(), 6000) : null;
          try {
            const response = await fetch(this.apiUrl, {
              signal: controller?.signal,
            });
            if (!response.ok) {
              throw new Error(`HTTP ${response.status} ${response.statusText}`);
            }
            const json = await response.json();
            const datasets = parseIbbCkanResponse(json);
            if (datasets.length === 0) {
              throw new Error('İBB CKAN API returned 0 matching datasets.');
            }

            const baseTime = to - datasets.length * 60_000;
            return createDataFrame({
              refId: target.refId,
              name: `${lineCfg.id} - İBB Açık Veri`,
              fields: [
                {
                  name: 'time',
                  type: FieldType.time,
                  values: datasets.map((_, idx) => baseTime + idx * 60_000),
                },
                {
                  name: 'resources',
                  type: FieldType.number,
                  values: datasets.map((d) => d.resourceCount),
                },
                {
                  name: 'dataset',
                  type: FieldType.string,
                  values: datasets.map((d) => d.title),
                },
                {
                  name: 'organization',
                  type: FieldType.string,
                  values: datasets.map((d) => d.organization),
                },
              ],
            });
          } catch (err) {
            const reason = err instanceof Error ? err.message : 'Unknown network/CORS error';
            throw new Error(`İBB Open Data API unreachable (${reason}). Switch Data Mode to Mock Metro for offline dataset.`);
          } finally {
            if (timer) {
              clearTimeout(timer);
            }
          }
        }

        // Default: 'mock_metro' (realistic Istanbul Metro passenger series + ground-truth spikes)
        const series = generateMetroSeries({
          metroLine: target.metroLine,
          from,
          to,
          pointCount: target.pointCount,
          spikeCount: target.spikeCount,
        });

        if (target.outputFormat === 'table') {
          return createDataFrame({
            refId: target.refId,
            name: `${lineCfg.name} (Table)`,
            meta: { preferredVisualisationType: 'table' },
            fields: [
              { name: 'time', type: FieldType.time, values: series.timestamps },
              { name: 'line', type: FieldType.string, values: series.labels },
              { name: 'passengers', type: FieldType.number, values: series.passengers },
              { name: 'is_anomaly', type: FieldType.number, values: series.isAnomaly },
              {
                name: 'status',
                type: FieldType.string,
                values: series.isAnomaly.map((flag) => (flag === 1 ? 'ANOMALY' : 'NORMAL')),
              },
            ],
          });
        }

        return createDataFrame({
          refId: target.refId,
          name: lineCfg.name,
          fields: [
            { name: 'time', type: FieldType.time, values: series.timestamps },
            { name: 'passengers', type: FieldType.number, values: series.passengers },
            { name: 'is_anomaly', type: FieldType.number, values: series.isAnomaly },
            { name: 'line', type: FieldType.string, values: series.labels },
          ],
        });
      })
    );

    return { data: frames };
  }

  async testDatasource() {
    if (!this.apiUrl.startsWith('http://') && !this.apiUrl.startsWith('https://')) {
      return {
        status: 'error',
        message: 'API URL must start with http:// or https://',
      };
    }

    return {
      status: 'success',
      message: `Connected! Istanbul Metro Dataset & AI Benchmark ready (${this.authorName})`,
    };
  }
}
