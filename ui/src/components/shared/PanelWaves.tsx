import { useId } from 'react'

export function PanelWaves({ color, endColor = color, className }: {
  color: string; endColor?: string; className: string
}) {
  const gradientId = useId()
  const stroke = `url(#${gradientId})`

  return (
    <svg aria-hidden="true" viewBox="0 0 224 36" preserveAspectRatio="none" className={className}>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={color} stopOpacity="0" />
          <stop offset="50%" stopColor={color} stopOpacity="0.9" />
          <stop offset="100%" stopColor={endColor} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M0 22 Q 28 4 56 22 T 112 22 T 168 22 T 224 22" fill="none" stroke={stroke} strokeWidth="2.5" />
      <path d="M0 29 Q 28 15 56 29 T 112 29 T 168 29 T 224 29" fill="none" stroke={stroke} strokeWidth="1.5" opacity="0.5" />
    </svg>
  )
}
