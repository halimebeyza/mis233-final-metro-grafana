import { getBackendSrv, isFetchError } from '@grafana/runtime';
import {
  CoreApp,
  DataQueryRequest,
  DataQueryResponse,
  DataSourceApi,
  DataSourceInstanceSettings,
  createDataFrame,
  FieldType,
} from '@grafana/data';
import { lastValueFrom } from 'rxjs';

import { DEFAULT_QUERY, MyDataSourceOptions, MyQuery } from './types';
import { generateMetroSeries, METRO_LINES, parseIbbCkanResponse } from './data/metroDataset';

export const DEFAULT_IBB_API_URL = 'https://data.ibb.gov.tr/api/3/action/package_search?q=rayli';
const IBB_ORIGIN = 'https://data.ibb.gov.tr';

export class DataSource extends DataSourceApi<MyQuery, MyDataSourceOptions> {
  baseUrl: string;
  apiUrl: string;
  authorName: string;

  constructor(instanceSettings: DataSourceInstanceSettings<MyDataSourceOptions>) {
    super(instanceSettings);
    this.baseUrl = instanceSettings.url || '';
    this.apiUrl = instanceSettings.jsonData?.apiUrl?.trim() || DEFAULT_IBB_API_URL;
    this.authorName = instanceSettings.jsonData?.authorName?.trim() || 'Developed by Halime Beyza Eşgünoğlu';
  }

  getDefaultQuery(_: CoreApp): Partial<MyQuery> {
    return DEFAULT_QUERY;
  }

  filterQuery(_query: MyQuery): boolean {
    return true;
  }

  private resolveIbbRequestUrl(overrideUrl?: string): string {
    const targetUrl = overrideUrl || this.apiUrl;
    if (this.baseUrl && targetUrl.startsWith(IBB_ORIGIN)) {
      const subPath = targetUrl.slice(IBB_ORIGIN.length) || '/api/3/action/package_search?q=rayli';
      return `${this.baseUrl}/ibb${subPath}`;
    }
    if (this.baseUrl && targetUrl.startsWith('/')) {
      return `${this.baseUrl}/ibb${targetUrl}`;
    }
    return targetUrl;
  }

  async fetchViaProxy(url: string) {
    const response = getBackendSrv().fetch<Record<string, unknown>>({
      url,
      method: 'GET',
      showErrorAlert: false,
    });
    return lastValueFrom(response);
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
          try {
            const requestUrl = this.resolveIbbRequestUrl();
            const response = await this.fetchViaProxy(requestUrl);
            if (response.status !== 200) {
              throw new Error(`HTTP ${response.status} ${response.statusText || ''}`.trim());
            }

            const datasets = parseIbbCkanResponse(response.data);
            if (datasets.length === 0) {
              throw new Error('İBB CKAN API returned 0 matching rail-system datasets.');
            }

            const baseTime = to - datasets.length * 60_000;
            return createDataFrame({
              refId: target.refId,
              name: 'İBB Açık Veri Kataloğu (Raylı Sistemler)',
              meta: target.outputFormat === 'table' ? { preferredVisualisationType: 'table' } : undefined,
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
            const reason = isFetchError(err)
              ? err.statusText || `HTTP ${err.status}`
              : err instanceof Error
                ? err.message
                : 'Unknown proxy/network error';
            throw new Error(`İBB Open Data API request failed via Grafana proxy (${reason}).`);
          }
        }

        // Default: 'mock_metro' (synthetic Istanbul Metro passenger series + ground-truth spikes)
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

    try {
      const requestUrl = this.resolveIbbRequestUrl();
      const response = await this.fetchViaProxy(requestUrl);
      const payload = response.data as { success?: boolean; result?: { count?: number; results?: unknown[] } } | undefined;

      if (response.status === 200 && payload?.success !== false) {
        const count =
          typeof payload?.result?.count === 'number'
            ? payload.result.count
            : Array.isArray(payload?.result?.results)
              ? payload.result.results.length
              : 0;
        return {
          status: 'success',
          message: `Connected! İBB CKAN API reachable via Grafana proxy (${count} datasets found) — ${this.authorName}`,
        };
      }

      return {
        status: 'error',
        message: `Unexpected API response (HTTP ${response.status})`,
      };
    } catch (err) {
      let message = 'Cannot connect to İBB CKAN API';
      if (isFetchError(err)) {
        message = `Proxy fetch error: ${err.statusText || `HTTP ${err.status}`}`;
      } else if (err instanceof Error) {
        message = err.message;
      }
      return {
        status: 'error',
        message,
      };
    }
  }
}
