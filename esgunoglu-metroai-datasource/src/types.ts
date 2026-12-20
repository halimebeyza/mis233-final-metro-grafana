import { DataSourceJsonData } from '@grafana/data';
import { DataQuery } from '@grafana/schema';

export type MetroLineId = 'M2' | 'M4' | 'M5' | 'M11';
export type DataMode = 'mock_metro' | 'ibb_ckan_api' | 'simulate_error';
export type OutputFormat = 'time_series' | 'table';

export interface MyQuery extends DataQuery {
  metroLine: MetroLineId;
  mode: DataMode;
  outputFormat: OutputFormat;
  pointCount: number;
  spikeCount: number;
}

export const DEFAULT_QUERY: Partial<MyQuery> = {
  metroLine: 'M2',
  mode: 'mock_metro',
  outputFormat: 'time_series',
  pointCount: 60,
  spikeCount: 3,
};

export interface MyDataSourceOptions extends DataSourceJsonData {
  apiUrl?: string;
  authorName?: string;
}

export interface MySecureJsonData {
  apiKey?: string;
}
