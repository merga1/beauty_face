export function FormField({
  label,
  hint,
  wide = false,
  type = 'text',
  options = [],
  required = false,
  checked,
  value,
  onChange,
  className = '',
  ...rest
}) {
  if (type === 'checkbox') {
    return (
      <label className={`bf-field bf-field--checkbox ${wide ? 'bf-field--wide' : ''} ${className}`.trim()}>
        <input type="checkbox" checked={Boolean(checked)} onChange={onChange} required={required} {...rest} />
        <span>{label}</span>
      </label>
    );
  }

  return (
    <label className={`bf-field ${wide || type === 'textarea' ? 'bf-field--wide' : ''} ${className}`.trim()}>
      {label && <span className="bf-field-label">{label}{required ? ' *' : ''}</span>}
      {type === 'textarea' ? (
        <textarea value={value ?? ''} onChange={onChange} required={required} {...rest} />
      ) : type === 'select' ? (
        <select value={value ?? ''} onChange={onChange} required={required} {...rest}>
          {options.map((option) => {
            const [optVal, optLabel] = Array.isArray(option) ? option : [option, option];
            return <option key={optVal} value={optVal}>{optLabel}</option>;
          })}
        </select>
      ) : (
        <input type={type} value={value ?? ''} onChange={onChange} required={required} {...rest} />
      )}
      {hint && <span className="bf-field-hint">{hint}</span>}
    </label>
  );
}
