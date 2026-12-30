/**
 * Tiny simplified SVG flags (24x16) for the country-code picker.
 */
export default function Flag({ iso, width = 22 }) {
  const common = {
    width,
    height: Math.round((width * 16) / 24),
    viewBox: '0 0 24 16',
    'aria-hidden': true,
    focusable: false,
    className: 'flag',
  }

  switch (iso) {
    case 'IN':
      return (
        <svg {...common}>
          <rect width="24" height="5.34" fill="#ff9933" />
          <rect y="5.33" width="24" height="5.34" fill="#ffffff" />
          <rect y="10.66" width="24" height="5.34" fill="#138808" />
          <circle cx="12" cy="8" r="2" fill="none" stroke="#000080" strokeWidth="0.6" />
          <circle cx="12" cy="8" r="0.5" fill="#000080" />
        </svg>
      )
    case 'US':
      return (
        <svg {...common}>
          <rect width="24" height="16" fill="#ffffff" />
          {[0, 2.46, 4.92, 7.38, 9.84, 12.3, 14.76].map((y) => (
            <rect key={y} y={y} width="24" height="1.23" fill="#b22234" />
          ))}
          <rect width="10.4" height="8.6" fill="#3c3b6e" />
          <circle cx="2.6" cy="2.4" r="0.55" fill="#ffffff" />
          <circle cx="5.2" cy="2.4" r="0.55" fill="#ffffff" />
          <circle cx="7.8" cy="2.4" r="0.55" fill="#ffffff" />
          <circle cx="3.9" cy="4.4" r="0.55" fill="#ffffff" />
          <circle cx="6.5" cy="4.4" r="0.55" fill="#ffffff" />
          <circle cx="2.6" cy="6.4" r="0.55" fill="#ffffff" />
          <circle cx="5.2" cy="6.4" r="0.55" fill="#ffffff" />
          <circle cx="7.8" cy="6.4" r="0.55" fill="#ffffff" />
        </svg>
      )
    case 'GB':
      return (
        <svg {...common}>
          <rect width="24" height="16" fill="#012169" />
          <path d="M0 0 24 16M24 0 0 16" stroke="#ffffff" strokeWidth="3.2" />
          <path d="M0 0 24 16M24 0 0 16" stroke="#c8102e" strokeWidth="1.4" />
          <path d="M12 0v16M0 8h24" stroke="#ffffff" strokeWidth="5.2" />
          <path d="M12 0v16M0 8h24" stroke="#c8102e" strokeWidth="3" />
        </svg>
      )
    case 'AE':
      return (
        <svg {...common}>
          <rect x="6" width="18" height="5.34" fill="#00732f" />
          <rect x="6" y="5.33" width="18" height="5.34" fill="#ffffff" />
          <rect x="6" y="10.66" width="18" height="5.34" fill="#000000" />
          <rect width="6" height="16" fill="#ff0000" />
        </svg>
      )
    case 'SG':
      return (
        <svg {...common}>
          <rect width="24" height="8" fill="#ef3340" />
          <rect y="8" width="24" height="8" fill="#ffffff" />
          <circle cx="6" cy="4" r="2.7" fill="#ffffff" />
          <circle cx="7.3" cy="4" r="2.3" fill="#ef3340" />
          <circle cx="9" cy="2.6" r="0.45" fill="#ffffff" />
          <circle cx="10.2" cy="3.6" r="0.45" fill="#ffffff" />
          <circle cx="9.8" cy="5" r="0.45" fill="#ffffff" />
          <circle cx="8.4" cy="5.7" r="0.45" fill="#ffffff" />
          <circle cx="7.6" cy="4.6" r="0.45" fill="#ffffff" />
        </svg>
      )
    case 'AU':
      return (
        <svg {...common}>
          <rect width="24" height="16" fill="#012169" />
          <path d="M0 0h11v7.4H0z" fill="#012169" />
          <path d="M0 0 11 7.4M11 0 0 7.4" stroke="#ffffff" strokeWidth="1.4" />
          <path d="M5.5 0v7.4M0 3.7h11" stroke="#ffffff" strokeWidth="2.2" />
          <path d="M5.5 0v7.4M0 3.7h11" stroke="#c8102e" strokeWidth="1.2" />
          <circle cx="17.5" cy="3.6" r="1.1" fill="#ffffff" />
          <circle cx="14" cy="8.6" r="0.8" fill="#ffffff" />
          <circle cx="20.6" cy="8.2" r="0.8" fill="#ffffff" />
          <circle cx="17.4" cy="12.4" r="0.9" fill="#ffffff" />
          <circle cx="5.8" cy="12.4" r="1" fill="#ffffff" />
        </svg>
      )
    case 'LK':
      return (
        <svg {...common}>
          <rect width="24" height="16" fill="#ffb700" />
          <rect x="1.6" y="1.6" width="2.6" height="12.8" fill="#00534e" />
          <rect x="4.6" y="1.6" width="2.6" height="12.8" fill="#eb7400" />
          <rect x="7.6" y="1.6" width="14.8" height="12.8" fill="#8d2029" />
          <circle cx="15" cy="8" r="2.1" fill="#ffb700" />
        </svg>
      )
    case 'MY':
      return (
        <svg {...common}>
          <rect width="24" height="16" fill="#ffffff" />
          {[0, 2.28, 4.57, 6.85, 9.14, 11.43, 13.71].map((y) => (
            <rect key={y} y={y} width="24" height="1.14" fill="#cc0001" />
          ))}
          <rect width="12.4" height="9.14" fill="#010066" />
          <circle cx="5.6" cy="4.57" r="2.5" fill="#ffcc00" />
          <circle cx="6.9" cy="4.57" r="2.1" fill="#010066" />
          <circle cx="9.9" cy="4.57" r="0.8" fill="#ffcc00" />
        </svg>
      )
    default:
      return null
  }
}
