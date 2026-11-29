import { useChat } from '../hooks/useChat';
import { CONFIG_LABELS, type ExperimentConfig } from '../types/api';
import { SegmentedControl } from './SegmentedControl';

const OPTIONS = (Object.keys(CONFIG_LABELS) as ExperimentConfig[]).map((value) => ({
  value,
  label: CONFIG_LABELS[value].short,
  description: CONFIG_LABELS[value].long,
}));

export function ConfigSwitcher() {
  const { settings, updateSettings } = useChat();
  return (
    <SegmentedControl
      label="Research mode"
      options={OPTIONS}
      value={settings.config}
      onChange={(config) => updateSettings({ config })}
      testId="config-switcher"
    />
  );
}
