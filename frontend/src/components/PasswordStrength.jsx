const LABELS = {
  1: 'Weak password',
  2: 'Fair password',
  3: 'Good password',
  4: 'Strong password',
}

function scorePassword(password) {
  if (!password) return 0

  let score = 0
  if (password.length >= 8) score += 1
  if (password.length >= 12) score += 1
  if (/[A-Za-z]/.test(password) && /\d/.test(password)) score += 1
  if ((/[a-z]/.test(password) && /[A-Z]/.test(password)) || /[^A-Za-z0-9]/.test(password)) {
    score += 1
  }

  // Too short is always "weak", regardless of the character mix.
  if (password.length < 8) return 1
  return Math.max(1, Math.min(4, score))
}

export default function PasswordStrength({ password }) {
  const score = scorePassword(password)

  return (
    <div className="password-strength" data-score={score} aria-live="polite">
      <div className="strength-bars" aria-hidden="true">
        {[1, 2, 3, 4].map((bar) => (
          <span key={bar} className={bar <= score ? 'is-on' : ''} />
        ))}
      </div>
      <span className="strength-text">{LABELS[score]}</span>
    </div>
  )
}
