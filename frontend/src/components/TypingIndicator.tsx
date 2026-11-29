import { useEffect, useState } from 'react';
import type { ExperimentConfig } from '../types/api';

const STEPS: Record<ExperimentConfig, string[]> = {
  E1: ['Generating answer…'],
  E2: ['Finding sources…', 'Writing answer…'],
  E3: ['Finding sources…', 'Writing answer…'],
  E4: ['Finding sources…', 'Checking claims…'],
};

export function TypingIndicator({ config }: { config: ExperimentConfig }) {
  const steps = STEPS[config];
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (steps.length < 2) return;
    const t = window.setTimeout(() => setStep(1), 350);
    return () => window.clearTimeout(t);
  }, [steps.length]);

  return (
    <div data-testid="loading" className="flex items-center gap-3 py-1" role="status">
      <span className="flex gap-1" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="typing-dot size-2 rounded-full bg-primary"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </span>
      <span className="text-sm text-muted">{steps[Math.min(step, steps.length - 1)]}</span>
    </div>
  );
}
