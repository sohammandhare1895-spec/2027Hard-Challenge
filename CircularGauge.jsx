export default function CircularGauge({
  value = 0,
  size = 210,
  strokeWidth = 14,
  label = 'OVERALL PROGRESS',
  sublabel = '',
  accent = 'orange',
}) {
  const clamped = Math.max(0, Math.min(100, Number(value || 0)));
  const r = (size - strokeWidth * 2 - 18) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * r;
  const dashOffset = circumference - (clamped / 100) * circumference;

  const gradId = `gauge-grad-${accent}-${size}`;
  const ticks = Array.from({ length: 36 }, (_, i) => i * 10);

  return (
    <div className="relative inline-flex items-center justify-center select-none" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="overflow-visible">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            {accent === 'emerald' ? (
              <>
                <stop offset="0%" stopColor="#10B981" />
                <stop offset="100%" stopColor="#34D399" />
              </>
            ) : accent === 'blue' ? (
              <>
                <stop offset="0%" stopColor="#3B82F6" />
                <stop offset="100%" stopColor="#06B6D4" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#FF7A33" />
                <stop offset="55%" stopColor="#FF5C1A" />
                <stop offset="100%" stopColor="#EF233C" />
              </>
            )}
          </linearGradient>
          <filter id={`glow-${gradId}`} x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Outer tactical tick ring */}
        {ticks.map((deg) => {
          const isMajor = deg % 90 === 0;
          const rad = (deg - 90) * (Math.PI / 180);
          const outer = r + strokeWidth / 2 + 8;
          const inner = outer - (isMajor ? 6 : 3);
          return (
            <line
              key={deg}
              x1={cx + inner * Math.cos(rad)}
              y1={cy + inner * Math.sin(rad)}
              x2={cx + outer * Math.cos(rad)}
              y2={cy + outer * Math.sin(rad)}
              stroke={isMajor ? 'rgba(255, 92, 26, 0.7)' : 'rgba(148, 163, 184, 0.28)'}
              strokeWidth={isMajor ? 2 : 1}
              strokeLinecap="round"
            />
          );
        })}

        {/* Track */}
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="rgba(148, 163, 184, 0.14)"
          strokeWidth={strokeWidth}
        />

        {/* Progress Arc */}
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          transform={`rotate(-90 ${cx} ${cy})`}
          filter={`url(#glow-${gradId})`}
          style={{ transition: 'stroke-dashoffset 0.85s cubic-bezier(0.22, 1, 0.36, 1)' }}
        />

        {/* Inner dashed hairline */}
        <circle
          cx={cx}
          cy={cy}
          r={r - strokeWidth - 2}
          fill="none"
          stroke="rgba(255, 92, 26, 0.18)"
          strokeWidth="1"
          strokeDasharray="3 5"
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
        <span className="font-display text-4xl font-bold tracking-tight text-[var(--text-primary)] leading-none">
          {clamped.toFixed(clamped % 1 === 0 ? 0 : 1)}
          <span className="text-xl text-tactical-orange ml-0.5">%</span>
        </span>
        <span className="mt-2 font-mono text-[10px] tracking-[0.2em] uppercase text-[var(--text-secondary)]">
          {label}
        </span>
        {sublabel && (
          <span className="mt-0.5 text-[11px] font-medium text-[var(--text-muted)]">{sublabel}</span>
        )}
      </div>
    </div>
  );
}
