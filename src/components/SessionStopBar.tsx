interface SessionStopBarProps {
  perpetual: boolean;
  answered: number;
  onStop: () => void;
}

export function SessionStopBar({ perpetual, answered, onStop }: SessionStopBarProps) {
  if (!perpetual) return null;
  return (
    <div className="session-stop-bar">
      <span>
        {answered === 0 ? 'I can stop whenever I want.' : `I have answered ${answered}. I can stop whenever I want.`}
      </span>
      <button type="button" className="btn btn-sm btn-coral" onClick={onStop}>
        Stop
      </button>
    </div>
  );
}
