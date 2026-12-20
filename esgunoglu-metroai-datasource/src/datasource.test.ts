import { CoreApp, DataQueryRequest, DataSourceInstanceSettings, dateTime, PluginType } from '@grafana/data';
import { DataSource, DEFAULT_IBB_API_URL } from './datasource';
import { MyDataSourceOptions, MyQuery } from './types';

function createTestSettings(overrides: Partial<MyDataSourceOptions> = {}): DataSourceInstanceSettings<MyDataSourceOptions> {
  return {
    id: 1,
    uid: 'test-metro-ds',
    type: 'esgunoglu-metroai-datasource',
    name: 'Istanbul Metro Datasource',
    access: 'proxy',
    url: '',
    jsonData: {
      apiUrl: DEFAULT_IBB_API_URL,
      authorName: 'Developed by Halime Beyza Eşgünoğlu',
      ...overrides,
    },
    meta: {
      id: 'esgunoglu-metroai-datasource',
      name: 'Istanbul Metro Datasource',
      type: PluginType.datasource,
      info: {
        author: { name: 'Halime Beyza Eşgünoğlu' },
        description: '',
        links: [],
        logos: { large: '', small: '' },
        screenshots: [],
        updated: '',
        version: '1.0.0',
      },
      module: '',
      baseUrl: '',
    },
    readOnly: false,
  };
}

function createRequest(target: Partial<MyQuery>): DataQueryRequest<MyQuery> {
  return {
    requestId: 'req-1',
    interval: '1m',
    intervalMs: 60_000,
    range: {
      from: dateTime(Date.now() - 3600_000),
      to: dateTime(Date.now()),
      raw: { from: 'now-1h', to: 'now' },
    },
    scopedVars: {},
    targets: [{ refId: 'A', ...target } as MyQuery],
    timezone: 'browser',
    app: CoreApp.Dashboard,
    startTime: Date.now(),
  };
}

describe('Istanbul Metro DataSource', () => {
  it('returns time_series DataFrame with requested pointCount and known ground-truth spikes', async () => {
    const ds = new DataSource(createTestSettings());
    const response = await ds.query(
      createRequest({
        metroLine: 'M2',
        mode: 'mock_metro',
        outputFormat: 'time_series',
        pointCount: 40,
        spikeCount: 3,
      })
    );

    expect(response.data).toHaveLength(1);
    const frame = response.data[0];
    expect(frame.length).toBe(40);

    const anomalyField = frame.fields.find((f: { name: string }) => f.name === 'is_anomaly');
    expect(anomalyField).toBeDefined();
    const spikeTotal = (anomalyField!.values as number[]).filter((v) => v === 1).length;
    expect(spikeTotal).toBe(3);
  });

  it('returns table format with status column when outputFormat is table', async () => {
    const ds = new DataSource(createTestSettings());
    const response = await ds.query(
      createRequest({
        metroLine: 'M4',
        mode: 'mock_metro',
        outputFormat: 'table',
        pointCount: 25,
        spikeCount: 2,
      })
    );

    const frame = response.data[0];
    const statusField = frame.fields.find((f: { name: string }) => f.name === 'status');
    expect(statusField).toBeDefined();
    expect(statusField!.values).toContain('ANOMALY');
    expect(statusField!.values).toContain('NORMAL');
  });

  it('throws descriptive error in simulate_error mode', async () => {
    const ds = new DataSource(createTestSettings());
    await expect(
      ds.query(
        createRequest({
          metroLine: 'M5',
          mode: 'simulate_error',
        })
      )
    ).rejects.toThrow(/Simulated API Error/i);
  });

  it('returns success with student name from testDatasource', async () => {
    const ds = new DataSource(createTestSettings());
    const result = await ds.testDatasource();
    expect(result.status).toBe('success');
    expect(result.message).toContain('Halime Beyza Eşgünoğlu');
  });
});
