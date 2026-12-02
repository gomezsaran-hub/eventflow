import { useId } from 'react'
import './FormField.css'

function FormField({
  label,
  id,
  as = 'input',
  hint,
  error,
  className = '',
  children,
  ...props
}) {
  const generatedId = useId()
  const fieldId = id || generatedId
  const hintId = hint ? `${fieldId}-hint` : undefined
  const errorId = error ? `${fieldId}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined
  const Field = as

  return (
    <div className={`form-field ${className}`.trim()}>
      <label className="form-field__label" htmlFor={fieldId}>
        {label}
        {props.required && <span className="form-field__required" aria-hidden="true"> *</span>}
      </label>
      <Field
        {...props}
        id={fieldId}
        className={`form-field__control${error ? ' form-field__control--error' : ''}`}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
      >
        {children}
      </Field>
      {hint && <span className="form-field__hint" id={hintId}>{hint}</span>}
      {error && <span className="form-field__error" id={errorId}>{error}</span>}
    </div>
  )
}

export default FormField
