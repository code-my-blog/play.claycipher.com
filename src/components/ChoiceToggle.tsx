import { useState, type ReactNode } from 'react';

export interface ChoiceOption {
  id: string;
  label: string;
  detail?: string;
}

interface ChoiceToggleProps {
  id: string;
  label: string;
  valueLabel: string;
  options: ChoiceOption[];
  selectedId?: string | null;
  selectedIds?: string[];
  multiple?: boolean;
  onSelect: (id: string) => void;
  children?: ReactNode;
}

export function ChoiceToggle({
  id,
  label,
  valueLabel,
  options,
  selectedId = null,
  selectedIds = [],
  multiple = false,
  onSelect,
}: ChoiceToggleProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="choice-toggle">
      <button
        id={id}
        type="button"
        className="btn"
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        onClick={() => setOpen((value) => !value)}
      >
        {label}: {valueLabel}
      </button>
      {open && (
        <div id={`${id}-panel`} className="play-menu-panel" role="dialog" aria-label={label}>
          <div className="choice-toggle-list">
            {options.map((option) => {
              const active = multiple ? selectedIds.includes(option.id) : selectedId === option.id;
              return (
                <button
                  key={option.id}
                  id={`${id}-option-${option.id}`}
                  type="button"
                  className={`lab-pick-card ${active ? 'active' : ''}`}
                  onClick={() => {
                    onSelect(option.id);
                    if (!multiple) setOpen(false);
                  }}
                >
                  <div style={{ fontWeight: 800 }}>{option.label}</div>
                  {option.detail ? <div style={{ fontSize: '13px', opacity: 0.8 }}>{option.detail}</div> : null}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
