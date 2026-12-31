import { PROMOTION_BAR_CHOICES, normalizePromotionBar } from '../engine/promotion';

interface PromotionBarPickerProps {
  value: number;
  onChange: (bar: number) => void;
}

export function PromotionBarPicker({ value, onChange }: PromotionBarPickerProps) {
  const bar = normalizePromotionBar(value);
  return (
    <div>
      <div className="preference-chip-row">
        {PROMOTION_BAR_CHOICES.map((choice) => (
          <button
            key={choice}
            type="button"
            className={`subject-chip ${bar === choice ? 'active' : ''}`}
            onClick={() => onChange(choice)}
          >
            {choice}%
          </button>
        ))}
      </div>
    </div>
  );
}
