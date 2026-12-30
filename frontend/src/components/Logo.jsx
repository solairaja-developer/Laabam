import { useId } from 'react'

/**
 * LB brand mark — an ocean "flower/cloud" built from overlapping petals
 * (cyan → teal → blue, matching the LB brand gradient).
 */
export default function Logo({ size = 36 }) {
  const gradientId = useId()

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={gradientId} x1="5" y1="2" x2="35" y2="38" gradientUnits="userSpaceOnUse">
          <stop stopColor="#a5f3fc" />
          <stop offset="0.3" stopColor="#22d3ee" />
          <stop offset="0.68" stopColor="#3b82f6" />
          <stop offset="1" stopColor="#1d4ed8" />
        </linearGradient>
      </defs>
      <g fill={`url(#${gradientId})`}>
        <circle cx="20" cy="11" r="8.2" />
        <circle cx="28.4" cy="15.8" r="8.2" />
        <circle cx="28.4" cy="24.6" r="8.2" />
        <circle cx="20" cy="29.4" r="8.2" />
        <circle cx="11.6" cy="24.6" r="8.2" />
        <circle cx="11.6" cy="15.8" r="8.2" />
        <circle cx="20" cy="20.2" r="7.4" />
      </g>
      <circle cx="20" cy="20.2" r="4.6" fill="#0a2540" fillOpacity="0.34" />
      <circle cx="17.4" cy="17.4" r="2.1" fill="#ffffff" fillOpacity="0.62" />
    </svg>
  )
}
