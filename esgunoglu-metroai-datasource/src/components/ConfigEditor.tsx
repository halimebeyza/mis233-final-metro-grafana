import React, { ChangeEvent } from 'react';
import { InlineField, Input, Stack } from '@grafana/ui';
import { DataSourcePluginOptionsEditorProps } from '@grafana/data';
import { MyDataSourceOptions, MySecureJsonData } from '../types';
import { DEFAULT_IBB_API_URL } from '../datasource';

interface Props extends DataSourcePluginOptionsEditorProps<MyDataSourceOptions, MySecureJsonData> {}

export function ConfigEditor(props: Props) {
  const { onOptionsChange, options } = props;
  const { jsonData } = options;

  const onApiUrlChange = (event: ChangeEvent<HTMLInputElement>) => {
    onOptionsChange({
      ...options,
      jsonData: {
        ...jsonData,
        apiUrl: event.target.value,
      },
    });
  };

  const onAuthorChange = (event: ChangeEvent<HTMLInputElement>) => {
    onOptionsChange({
      ...options,
      jsonData: {
        ...jsonData,
        authorName: event.target.value,
      },
    });
  };

  return (
    <Stack direction="column" gap={1}>
      <InlineField label="İBB CKAN API URL" labelWidth={20} tooltip="Public CKAN search endpoint for İBB Open Data">
        <Input
          id="config-editor-api-url"
          onChange={onApiUrlChange}
          value={jsonData.apiUrl ?? DEFAULT_IBB_API_URL}
          placeholder={DEFAULT_IBB_API_URL}
          width={56}
        />
      </InlineField>
      <InlineField label="Developer Credit" labelWidth={20} tooltip="Student attribution displayed in datasource checks">
        <Input
          id="config-editor-author"
          onChange={onAuthorChange}
          value={jsonData.authorName ?? 'Developed by Halime Beyza Eşgünoğlu'}
          width={40}
        />
      </InlineField>
    </Stack>
  );
}
