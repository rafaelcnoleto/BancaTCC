import type { ChangeEvent } from 'react';

export interface InputProps {
  id: string;
  name?: string;
  label?: string;
  type?:
    | 'text'
    | 'number'
    | 'email'
    | 'password'
    | 'date'
    | 'datetime-local'
    | 'time'
    | 'url'
    | 'search';
  value: string;
  onChange: (value: string, event: ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  disabled?: boolean;
  error?: string;
  min?: string | number;
  max?: string | number;
  step?: string | number;
  required?: boolean;
  helpText?: string;
  size?: 'sm' | 'lg';
  containerClassName?: string;
  inputClassName?: string;
  ariaLabel?: string;
}

export const Input = ({
  id,
  name,
  label,
  type = 'text',
  value,
  onChange,
  placeholder = '',
  disabled = false,
  error,
  min,
  max,
  step,
  required = false,
  helpText,
  size,
  containerClassName = 'mb-3',
  inputClassName = '',
  ariaLabel,
}: InputProps) => {
  const sizeClass = size ? `form-control-${size}` : '';
  return (
    <div className={containerClassName}>
      {label && (
        <label htmlFor={id} className="form-label fw-medium">
          {label}
          {required && <span className="text-danger ms-1">*</span>}
        </label>
      )}
      <input
        id={id}
        name={name ?? id}
        type={type}
        aria-label={ariaLabel}
        className={`form-control ${sizeClass} ${error ? 'is-invalid' : ''} ${inputClassName}`.trim()}
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        min={min}
        max={max}
        step={step}
        onChange={(e) => onChange(e.target.value, e)}
      />
      {helpText && !error && <div className="form-text">{helpText}</div>}
      {error && <div className="invalid-feedback d-block">{error}</div>}
    </div>
  );
};
