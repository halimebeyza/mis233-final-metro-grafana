import React, { ChangeEvent } from 'react';
import { InlineField, Input, Select, Stack } from '@grafana/ui';
import { QueryEditorProps, SelectableValue } from '@grafana/data';
import { DataSource } from '../datasource';
import { DataMode, DEFAULT_QUERY, MetroLineId, MyDataSourceOptions, MyQuery, OutputFormat } from '../types';

type Props = QueryEditorProps<DataSource, MyQuery, MyDataSourceOptions>;

const MODE_OPTIONS: Array<SelectableValue<DataMode>> = [
  { label: 'Mock Metro Dataset (Synthetic + AI Benchmark)', value: 'mock_metro' },
  { label: 'İBB CKAN API (Dataset Metadata Catalog)', value: 'ibb_ckan_api' },
  { label: 'Simulate Unreachable API Error', value: 'simulate_error' },
];

const LINE_OPTIONS: Array<SelectableValue<MetroLineId>> = [
  { label: 'M2 Yenikapı - Hacıosman', value: 'M2' },
  { label: 'M4 Kadıköy - Sabiha Gökçen', value: 'M4' },
  { label: 'M5 Üsküdar - Samandıra', value: 'M5' },
  { label: 'M11 Gayrettepe - İstanbul Havalimanı', value: 'M11' },
];

const FORMAT_OPTIONS: Array<SelectableValue<OutputFormat>> = [
  { label: 'Time Series', value: 'time_series' },
  { label: 'Table', value: 'table' },
];

export function QueryEditor({ query, onChange, onRunQuery }: Props) {
  const merged = { ...DEFAULT_QUERY, ...query };

  const onModeChange = (v: SelectableValue<DataMode>) => {
    if (v.value) {
      onChange({ ...merged, mode: v.value } as MyQuery);
      onRunQuery();
    }
  };

  const onLineChange = (v: SelectableValue<MetroLineId>) => {
    if (v.value) {
      onChange({ ...merged, metroLine: v.value } as MyQuery);
      onRunQuery();
    }
  };

  const onFormatChange = (v: SelectableValue<OutputFormat>) => {
    if (v.value) {
      onChange({ ...merged, outputFormat: v.value } as MyQuery);
      onRunQuery();
    }
  };

  const onPointCountChange = (e: ChangeEvent<HTMLInputElement>) => {
    const num = parseInt(e.target.value, 10);
    onChange({ ...merged, pointCount: Number.isFinite(num) ? num : 60 } as MyQuery);
  };

  const onSpikeCountChange = (e: ChangeEvent<HTMLInputElement>) => {
    const num = parseInt(e.target.value, 10);
    onChange({ ...merged, spikeCount: Number.isFinite(num) ? num : 3 } as MyQuery);
  };

  return (
    <Stack direction="column" gap={1}>
      <Stack direction="row" gap={1} wrap>
        <InlineField label="Data Mode" labelWidth={14}>
          <Select options={MODE_OPTIONS} value={merged.mode} onChange={onModeChange} width={36} />
        </InlineField>

        <InlineField label="Metro Line" labelWidth={12}>
          <Select options={LINE_OPTIONS} value={merged.metroLine} onChange={onLineChange} width={34} />
        </InlineField>

        <InlineField label="Format" labelWidth={10}>
          <Select options={FORMAT_OPTIONS} value={merged.outputFormat} onChange={onFormatChange} width={16} />
        </InlineField>
      </Stack>

      <Stack direction="row" gap={1} wrap alignItems="center">
        <InlineField label="Data Points" labelWidth={14}>
          <Input
            id="query-editor-point-count"
            type="number"
            min={10}
            max={240}
            width={10}
            value={merged.pointCount ?? 60}
            onChange={onPointCountChange}
            onBlur={onRunQuery}
          />
        </InlineField>

        <InlineField label="Known Spikes" labelWidth={14} tooltip="Injected ground-truth anomalies for AI precision/recall">
          <Input
            id="query-editor-spike-count"
            type="number"
            min={0}
            max={10}
            width={10}
            value={merged.spikeCount ?? 3}
            onChange={onSpikeCountChange}
            onBlur={onRunQuery}
          />
        </InlineField>

        <span style={{ fontSize: 12, opacity: 0.8 }}>Developed by Halime Beyza Eşgünoğlu</span>
      </Stack>
    </Stack>
  );
}
