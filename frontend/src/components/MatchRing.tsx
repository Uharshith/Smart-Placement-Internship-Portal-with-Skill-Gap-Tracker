interface MatchRingProps {
  value: number;
  size?: number;
  label?: string;
  accent?: 'auto' | 'cyan' | 'emerald' | 'violet';
}

export function MatchRing({
  value,
  size = 84,
  label,
  accent = 'auto',
}: MatchRingProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));

  const stroke = 7;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  let strokeColor = '#10b981';

  if (accent === 'cyan') {
    strokeColor = '#3b82f6';
  } else if (accent === 'violet') {
    strokeColor = '#8b5cf6';
  } else if (accent === 'emerald') {
    strokeColor = '#10b981';
  } else if (accent === 'auto') {
    strokeColor =
      clamped > 60
        ? clamped >= 80
          ? '#10b981'
          : '#3b82f6'
        : '#f59e0b';
  }

  return (
    <div className="match-ring-container">
      <div
        className="match-ring-visual"
        style={{ width: size, height: size }}
      >
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="match-ring-svg"
        >
          {/* Background Circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="var(--ring-track, #e2e8f0)"
            strokeWidth={stroke}
            fill="transparent"
          />

          {/* Progress Circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={strokeColor}
            strokeWidth={stroke}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            fill="transparent"
            className="match-ring-progress"
          />
        </svg>

        {/* Percentage */}
        <span className="match-ring-percentage">
          {clamped}%
        </span>
      </div>

      {/* Label */}
      {label && (
        <span className="match-ring-label">
          {label}
        </span>
      )}
    </div>
  );
}
