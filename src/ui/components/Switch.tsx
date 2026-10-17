import s from './Switch.module.css';

/** An on/off switch with its text on the right. `label` names it for screen readers when the text alone is not enough. */
export function Switch({ checked, onChange, label, disabled, children }: {
  checked: boolean; onChange: () => void; label?: string; disabled?: boolean; children: React.ReactNode;
}) {
  return (
    <button type="button" className={`${s.switch} ${checked ? s.on : ''}`} role="switch" aria-checked={checked} aria-label={label}
      disabled={disabled} onClick={onChange}>
      <span className={s.track} aria-hidden="true" />
      {children}
    </button>
  );
}
