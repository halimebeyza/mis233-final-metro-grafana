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
    .addSelect({
      path: 'metroLine',
      name: 'Metro Line',
      description: 'Selected Istanbul Metro line label',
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
    .addBooleanSwitch({
      path: 'showSeriesCount',
      name: 'Show series & points summary',
      defaultValue: true,
    });
});
