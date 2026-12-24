import { PanelPlugin } from '@grafana/data';
import { SimpleOptions } from './types';
import { SimplePanel } from './components/SimplePanel';

export const plugin = new PanelPlugin<SimpleOptions>(SimplePanel).setPanelOptions((builder) => {
  return builder
    .addTextInput({
      path: 'developerName',
      name: 'Developer Credit',
      description: 'Text displayed as the developer signature inside the panel',
      defaultValue: 'Developed by Halime Beyza Eşgünoğlu',
    })
    .addBooleanSwitch({
      path: 'useSeriesName',
      name: 'Use Series Name from Data Source',
      description: 'Automatically use the incoming series/line name from the query result',
      defaultValue: true,
    })
    .addSelect({
      path: 'metroLine',
      name: 'Fallback / Custom Metro Line',
      description: 'Used when incoming data has no line name or auto series naming is off',
      defaultValue: 'M2 Yenikapı - Hacıosman',
      settings: {
        options: [
          { value: 'M2 Yenikapı - Hacıosman', label: 'M2 Yenikapı - Hacıosman' },
          { value: 'M4 Kadıköy - Sabiha Gökçen', label: 'M4 Kadıköy - Sabiha Gökçen' },
          { value: 'M5 Üsküdar - Samandıra', label: 'M5 Üsküdar - Samandıra' },
          { value: 'M11 Gayrettepe - İstanbul Havalimanı', label: 'M11 Gayrettepe - İstanbul Havalimanı' },
        ],
      },
    })
    .addColorPicker({
      path: 'accentColor',
      name: 'Accent Color',
      defaultValue: '#38bdf8',
    })
    .addNumberInput({
      path: 'windowSize',
      name: 'AI Rolling Window Size',
      description: 'Number of recent points used for Rolling Median / MAD and trend forecast',
      defaultValue: 11,
      settings: { min: 5, max: 30, integer: true },
    })
    .addNumberInput({
      path: 'madThreshold',
      name: 'Anomaly Sensitivity (MAD k)',
      description: 'Higher values trigger fewer alerts; default 3.0',
      defaultValue: 3.0,
      settings: { min: 1.5, max: 6.0, step: 0.5 },
    })
    .addNumberInput({
      path: 'forecastSteps',
      name: 'Forecast Horizon (steps)',
      description: 'Number of future steps predicted via linear regression',
      defaultValue: 5,
      settings: { min: 0, max: 12, integer: true },
    })
    .addBooleanSwitch({
      path: 'showAiInsights',
      name: 'Show AI insights & forecast',
      defaultValue: true,
    })
    .addBooleanSwitch({
      path: 'showSeriesCount',
      name: 'Show series & points summary',
      defaultValue: true,
    });
});
