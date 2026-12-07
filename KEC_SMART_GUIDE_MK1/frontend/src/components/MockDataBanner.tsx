import React from 'react';
import { FlaskConical } from 'lucide-react';

export const MockDataBanner: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  return (
    <div
      role="status"
      className={`flex items-center gap-2.5 rounded-xl border border-amber-400/35 bg-amber-500/10 text-amber-200 ${
        compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-2.5 text-xs sm:text-sm'
      }`}
    >
      <FlaskConical className="h-4 w-4 shrink-0 text-amber-300" />
      <span>
        <strong>Phase 1 Development Mode:</strong> Running with labeled{' '}
        <code className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[11px]">
          [DEV MOCK DATA]
        </code>{' '}
        and simulated ESP32 telemetry. Live Firebase, Gemini AI, Web Search &amp; ESP32 hardware
        links activate in Phases 2–8.
      </span>
    </div>
  );
};
