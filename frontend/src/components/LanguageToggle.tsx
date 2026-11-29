import { useChat } from '../hooks/useChat';
import type { RequestLanguage } from '../types/api';
import { SegmentedControl, type SegmentOption } from './SegmentedControl';

const OPTIONS: SegmentOption<RequestLanguage>[] = [
  { value: 'auto', label: 'Auto', description: 'Answer in the language of the question' },
  { value: 'si', label: 'සිංහල', description: 'Answer in Sinhala', lang: 'si' },
  { value: 'en', label: 'English', description: 'Answer in English' },
];

export function LanguageToggle() {
  const { settings, updateSettings } = useChat();
  return (
    <SegmentedControl
      label="Answer language"
      hideLabel
      options={OPTIONS}
      value={settings.language}
      onChange={(language) => updateSettings({ language })}
      testId="language-toggle"
    />
  );
}
