import React from 'react';

function renderInlineBold(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

/**
 * Renders Gemini-style structured markdown (headings, bullet lists, numbered lists, bold)
 * cleanly in the dark navy R&D UI without needing external markdown packages.
 */
export const FormattedAnswer: React.FC<{ text: string; className?: string }> = ({
  text,
  className = '',
}) => {
  const lines = text.split(/\r?\n/);

  return (
    <div className={`space-y-2 text-sm leading-relaxed text-slate-100 sm:text-base ${className}`}>
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) {
          return <div key={idx} className="h-1" />;
        }

        if (/^#{1,3}\s+/.test(line)) {
          const heading = line.replace(/^#{1,3}\s+/, '');
          return (
            <h4 key={idx} className="pt-1 text-sm font-bold text-electric-300 sm:text-base">
              {renderInlineBold(heading)}
            </h4>
          );
        }

        if (/^[-*•]\s+/.test(line)) {
          const item = line.replace(/^[-*•]\s+/, '');
          return (
            <div key={idx} className="flex items-start gap-2 pl-2">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-electric-400" />
              <span>{renderInlineBold(item)}</span>
            </div>
          );
        }

        if (/^\d+\.\s+/.test(line)) {
          const match = line.match(/^(\d+\.)\s+(.*)$/);
          if (match) {
            return (
              <div key={idx} className="flex items-start gap-2 pl-1">
                <span className="font-mono text-xs font-bold text-electric-300 mt-1">
                  {match[1]}
                </span>
                <span>{renderInlineBold(match[2])}</span>
              </div>
            );
          }
        }

        return <p key={idx}>{renderInlineBold(line)}</p>;
      })}
    </div>
  );
};
