import type { ColumnType } from '../types'

interface Props {
  value: string | number | boolean
  type: ColumnType
  options?: string[]
  onChange: (value: string | number | boolean) => void
  className?: string
  placeholder?: string
}

export function EditableCell({
  value,
  type,
  options,
  onChange,
  className = '',
  placeholder = '',
}: Props) {
  if (type === 'checkbox') {
    return (
      <label className={`cell-check ${className}`}>
        <input
          type="checkbox"
          checked={Boolean(value)}
          onChange={(e) => onChange(e.target.checked)}
        />
      </label>
    )
  }

  if (type === 'select' && options) {
    return (
      <select
        className={`cell-input cell-select ${className}`}
        value={String(value ?? '')}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">—</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    )
  }

  if (type === 'number') {
    return (
      <input
        className={`cell-input ${className}`}
        type="text"
        inputMode="decimal"
        value={value === '' || value === undefined || value === null ? '' : String(value)}
        placeholder={placeholder}
        onChange={(e) => {
          const v = e.target.value
          if (v === '' || v === '-') {
            onChange(v)
            return
          }
          const n = Number(v)
          onChange(Number.isFinite(n) ? n : v)
        }}
      />
    )
  }

  return (
    <input
      className={`cell-input ${className}`}
      type={type === 'time' ? 'time' : type === 'date' ? 'date' : 'text'}
      value={String(value ?? '')}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
    />
  )
}

interface InlineEditProps {
  value: string
  onChange: (value: string) => void
  className?: string
  as?: 'input' | 'textarea'
}

export function InlineEdit({ value, onChange, className = '', as = 'input' }: InlineEditProps) {
  if (as === 'textarea') {
    return (
      <textarea
        className={`inline-edit ${className}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={2}
      />
    )
  }
  return (
    <input
      className={`inline-edit ${className}`}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  )
}
