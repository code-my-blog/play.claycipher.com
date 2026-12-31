interface PreferenceSwitchProps {
  id: string;
  label: string;
  checked: boolean;
  onLabel?: string;
  offLabel?: string;
  onChange: (next: boolean) => void;
}

export function PreferenceSwitch({
  id,
  label,
  checked,
  onLabel = 'On',
  offLabel = 'Off',
  onChange,
}: PreferenceSwitchProps) {
  return (
    <div className="pref-row">
      <span className="pref-row-label" id={`${id}-label`}>
        {label}
      </span>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-label`}
        className={`pref-switch ${checked ? 'on' : ''}`}
        onClick={() => onChange(!checked)}
      >
        <span className="pref-switch-track" aria-hidden="true">
          <span className="pref-switch-knob" />
        </span>
        <span className="pref-switch-text">{checked ? onLabel : offLabel}</span>
      </button>
    </div>
  );
}
