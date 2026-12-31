import { clampDifficulty, difficultyLabel } from '../engine/adaptive';
import type { DifficultyId } from '../types/game';

const STOPS: DifficultyId[] = [1, 2, 3];

interface DifficultySliderProps {
  value: DifficultyId;
  onChange: (value: DifficultyId) => void;
  id?: string;
}

export function DifficultySlider({ value, onChange, id = 'starting-difficulty' }: DifficultySliderProps) {
  const current = clampDifficulty(value);
  const fill = `${((current - 1) / 2) * 100}%`;

  return (
    <div className="difficulty-slider">
      <input
        id={id}
        className="difficulty-slider-input"
        type="range"
        min={1}
        max={3}
        step={1}
        value={current}
        aria-label="Starting difficulty"
        aria-valuemin={1}
        aria-valuemax={3}
        aria-valuenow={current}
        aria-valuetext={difficultyLabel(current)}
        style={{ ['--difficulty-fill' as string]: fill }}
        onChange={(event) => onChange(clampDifficulty(Number(event.target.value)))}
      />
      <div className="difficulty-slider-labels">
        {STOPS.map((stop) => (
          <button
            key={stop}
            type="button"
            className={`difficulty-slider-label ${current === stop ? 'active' : ''}`}
            aria-pressed={current === stop}
            onClick={() => onChange(stop)}
          >
            {difficultyLabel(stop)}
          </button>
        ))}
      </div>
    </div>
  );
}
