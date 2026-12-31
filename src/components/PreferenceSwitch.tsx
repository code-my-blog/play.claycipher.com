interface PreferenceSwitchProps {
  checked: boolean;
  label: string;
  onLabel: string;
  offLabel: string;
  onToggle: () => void;
}

export function PreferenceSwitch({ checked, label, onLabel, offLabel, onToggle }: PreferenceSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`preference-switch ${checked ? 'is-on' : ''}`}
      onClick={onToggle}
    >
      <span className="preference-switch-track" aria-hidden="true">
        <span className="preference-switch-thumb" />
      </span>
      {checked ? onLabel : offLabel}
    </button>
  );
}
