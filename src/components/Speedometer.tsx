interface SpeedometerProps {
  speedKmh: number;
  maxSpeedKmh: number;
  rpmRatio: number;
  gear: number;
  nitro: number;
  nitroActive: boolean;
}

export function Speedometer({
  speedKmh,
  rpmRatio,
  gear,
  nitro,
  nitroActive,
}: SpeedometerProps) {
  // Arc geometry: 220-degree sweep from 160° to 380° (bottom-left to bottom-right)
  const r = 68;
  const cx = 86;
  const cy = 86;
  const startAngle = 148;
  const endAngle = 392;
  const totalSpan = endAngle - startAngle;

  const polar = (deg: number, radius: number) => {
    const rad = (deg * Math.PI) / 180;
    return {
      x: cx + Math.cos(rad) * radius,
      y: cy + Math.sin(rad) * radius,
    };
  };

  const arcPath = (fromDeg: number, toDeg: number, radius: number) => {
    const s = polar(fromDeg, radius);
    const e = polar(toDeg, radius);
    const largeArc = toDeg - fromDeg > 180 ? 1 : 0;
    return `M ${s.x.toFixed(1)} ${s.y.toFixed(1)} A ${radius} ${radius} 0 ${largeArc} 1 ${e.x.toFixed(1)} ${e.y.toFixed(1)}`;
  };

  const activeDeg = startAngle + totalSpan * Math.min(1, Math.max(0.02, rpmRatio));
  const redlineStart = startAngle + totalSpan * 0.8;
  const strokeColor = nitroActive ? '#38bdf8' : rpmRatio > 0.82 ? '#ef4444' : '#f59e0b';

  // Major tick marks (0..8)
  const ticks = Array.from({ length: 9 }, (_, i) => {
    const deg = startAngle + (i / 8) * totalSpan;
    const inner = polar(deg, r - 11);
    const outer = polar(deg, r - 2);
    return { i, inner, outer, isRed: i >= 7 };
  });

  return (
    <div
      className="pointer-events-none select-none rounded-xl border border-white/15 px-3.5 pt-2 pb-3"
      style={{ backgroundColor: 'rgba(10, 15, 24, 0.82)' }}
    >
      <div className="relative h-[138px] w-[172px]">
        <svg viewBox="0 0 172 152" className="h-full w-full" aria-hidden="true">
          {/* Base track */}
          <path
            d={arcPath(startAngle, endAngle, r)}
            fill="none"
            stroke="rgba(255,255,255,0.12)"
            strokeWidth={10}
            strokeLinecap="round"
          />
          {/* Redline guide */}
          <path
            d={arcPath(redlineStart, endAngle, r)}
            fill="none"
            stroke="rgba(239,68,68,0.42)"
            strokeWidth={10}
            strokeLinecap="butt"
          />
          {/* Active RPM arc */}
          <path
            d={arcPath(startAngle, activeDeg, r)}
            fill="none"
            stroke={strokeColor}
            strokeWidth={10}
            strokeLinecap="round"
          />
          {/* Gauge ticks */}
          {ticks.map((t) => (
            <line
              key={t.i}
              x1={t.inner.x}
              y1={t.inner.y}
              x2={t.outer.x}
              y2={t.outer.y}
              stroke={t.isRed ? '#ef4444' : 'rgba(255,255,255,0.45)'}
              strokeWidth={t.i % 2 === 0 ? 2.2 : 1.2}
            />
          ))}
        </svg>

        {/* Center numeric readout */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pt-3">
          <span
            className={`font-display text-[44px] font-bold leading-none tracking-tight tabular-nums ${
              nitroActive ? 'text-sky-300' : 'text-white'
            }`}
          >
            {speedKmh}
          </span>
          <div className="mt-1 flex items-center gap-2 text-[11px] font-medium tracking-wider text-slate-300">
            <span>KM/H</span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span className="font-display text-xs font-bold text-amber-400">G{gear}</span>
          </div>
        </div>
      </div>

      {/* Integrated Nitro Bar */}
      <div className="mt-1 flex items-center gap-2.5 px-1">
        <span className="font-display text-[11px] font-semibold tracking-wider text-sky-300">
          NOS
        </span>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full transition-transform duration-75 ease-out origin-left"
            style={{
              transform: `scaleX(${Math.max(0, Math.min(1, nitro / 100))})`,
              backgroundColor: nitroActive ? '#38bdf8' : nitro >= 10 ? '#0ea5e9' : '#475569',
            }}
          />
        </div>
        <span className="w-8 text-right font-display text-[11px] font-semibold text-slate-200 tabular-nums">
          {Math.round(nitro)}%
        </span>
      </div>
    </div>
  );
}
