import { of, throwError } from 'rxjs';
import { CoreApp, DataQueryRequest, DataSourceInstanceSettings, dateTime, PluginType } from '@grafana/data';

const mockFetch = jest.fn();

jest.mock('@grafana/runtime', () => ({
  getBackendSrv: () => ({
    fetch: mockFetch,
  }),
  isFetchError: (err: unknown) => Boolean(err && typeof err === 'object' && 'status' in err),
}));

import { DataSource, DEFAULT_IBB_API_URL } from './datasource';
import { MyDataSourceOptions, MyQuery } from './types';

function createTestSettings(overrides: Partial<MyDataSourceOptions> = {}): DataSourceInstanceSettings<MyDataSourceOptions> {
  return {
    id: 1,
    uid: 'test-metro-ds',
    type: 'esgunoglu-metroai-datasource',
    name: 'Istanbul Metro Datasource',
    access: 'proxy',
    url: '/api/datasources/proxy/uid/test-metro-ds',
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
  beforeEach(() => {
    mockFetch.mockReset();
  });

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
    expect(frame.name).toBe('M2 Yenikapı - Hacıosman');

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

  it('fetches İBB CKAN dataset catalog through Grafana proxy route', async () => {
    mockFetch.mockReturnValue(
      of({
        status: 200,
        data: {
          success: true,
          result: {
            count: 2,
            results: [
              { title: 'Raylı Sistem İstasyonları', num_resources: 3, organization: { title: 'İBB' } },
              { title: 'Metro Hatları', num_resources: 2, organization: { title: 'İBB' } },
            ],
          },
        },
      })
    );

    const ds = new DataSource(createTestSettings());
    const response = await ds.query(
      createRequest({
        mode: 'ibb_ckan_api',
        outputFormat: 'table',
      })
    );

    expect(mockFetch).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/api/datasources/proxy/uid/test-metro-ds/ibb/api/3/action/package_search?q=rayli',
      })
    );
    expect(response.data).toHaveLength(1);
    expect(response.data[0].length).toBe(2);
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

  it('performs a real proxy request in testDatasource and reports dataset count', async () => {
    mockFetch.mockReturnValue(
      of({
        status: 200,
        data: {
          success: true,
          result: { count: 14, results: [] },
        },
      })
    );

    const ds = new DataSource(createTestSettings());
    const result = await ds.testDatasource();
    expect(mockFetch).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/api/datasources/proxy/uid/test-metro-ds/ibb/api/3/action/package_search?q=rayli',
      })
    );
    expect(result.status).toBe('success');
    expect(result.message).toContain('14 datasets found');
    expect(result.message).toContain('Halime Beyza Eşgünoğlu');
  });

  it('returns error status from testDatasource when proxy request fails', async () => {
    mockFetch.mockReturnValue(throwError(() => new Error('Network unreachable')));

    const ds = new DataSource(createTestSettings());
    const result = await ds.testDatasource();
    expect(result.status).toBe('error');
    expect(result.message).toContain('Network unreachable');
  });
});
