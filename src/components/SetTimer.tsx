import { useEffect, useState } from 'react';
import { formatElapsed } from '../engine/setTimer';

function RunningTimer() {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const started = Date.now();
    const timer = window.setInterval(() => {
      setSeconds(Math.floor((Date.now() - started) / 1000));
    }, 250);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <span className="set-timer" aria-live="polite">
      Timer {formatElapsed(seconds)}
    </span>
  );
}

export function SetTimer({ timed, active, resetKey }: { timed: boolean; active: boolean; resetKey: string }) {
  if (!timed || !active) return null;
  return <RunningTimer key={resetKey} />;
}
