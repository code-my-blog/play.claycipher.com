import { Lightbulb } from 'lucide-react';
import { useEffect, useState } from 'react';

interface HintNudgeProps {
  resetKey: string;
  active: boolean;
  usualMs?: number;
  onAccept: () => void;
}

export function HintNudge({ resetKey, ...props }: HintNudgeProps) {
  return <HintNudgeInner key={resetKey} {...props} />;
}

function HintNudgeInner({ active, usualMs = 8000, onAccept }: Omit<HintNudgeProps, 'resetKey'>) {
  const [ask, setAsk] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!active) return;
    const timer = window.setTimeout(() => setAsk(true), usualMs + 2500);
    return () => window.clearTimeout(timer);
  }, [active, usualMs]);

  if (!active || dismissed || !ask) return null;

  return (
    <div className="feedback-banner hint-nudge" role="status">
      <strong>Want a hint?</strong> You&apos;ve been on this one a little longer than usual. I can help.
      <div className="hint-nudge-actions">
        <button
          type="button"
          className="btn btn-sm btn-accent"
          onClick={() => {
            onAccept();
            setAsk(false);
          }}
        >
          <Lightbulb size={14} /> Yes, show a hint
        </button>
        <button type="button" className="btn btn-sm" onClick={() => setDismissed(true)}>
          No, I&apos;ll keep trying
        </button>
      </div>
    </div>
  );
}
