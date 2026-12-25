import { useCallback, useEffect, useRef, useState } from 'react';

interface SteeringWheelProps {
  onSteerChange: (value: number) => void; // -1 (full left) .. +1 (full right)
}

const MAX_ANGLE_DEG = 105;

export function SteeringWheel({ onSteerChange }: SteeringWheelProps) {
  const wheelRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const centerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const grabAngleRef = useRef(0);
  const currentAngleRef = useRef(0);
  const [angleDeg, setAngleDeg] = useState(0);

  const emitAngle = useCallback(
    (deg: number) => {
      const clamped = Math.max(-MAX_ANGLE_DEG, Math.min(MAX_ANGLE_DEG, deg));
      currentAngleRef.current = clamped;
      setAngleDeg(clamped);
      onSteerChange(clamped / MAX_ANGLE_DEG);
    },
    [onSteerChange]
  );

  // Reset steer cleanly if component unmounts while held
  useEffect(() => {
    return () => {
      onSteerChange(0);
    };
  }, [onSteerChange]);

  const computePointerAngleDeg = (clientX: number, clientY: number): number => {
    const dx = clientX - centerRef.current.x;
    const dy = clientY - centerRef.current.y;
    return (Math.atan2(dx, -dy) * 180) / Math.PI;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== null) return;
    const rect = wheelRef.current?.getBoundingClientRect();
    if (!rect) return;
    e.preventDefault();
    e.stopPropagation();

    activePointerId.current = e.pointerId;
    centerRef.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
    grabAngleRef.current = computePointerAngleDeg(e.clientX, e.clientY) - currentAngleRef.current;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();

    let delta = computePointerAngleDeg(e.clientX, e.clientY) - grabAngleRef.current;
    // Normalize wrap-around across ±180°
    while (delta > 180) delta -= 360;
    while (delta < -180) delta += 360;
    emitAngle(delta);
  };

  const releasePointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    activePointerId.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if capture already lost
    }
    emitAngle(0);
  };

  return (
    <div
      ref={wheelRef}
      role="slider"
      aria-label="Steering wheel"
      aria-valuemin={-100}
      aria-valuemax={100}
      aria-valuenow={Math.round((angleDeg / MAX_ANGLE_DEG) * 100)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={releasePointer}
      onPointerCancel={releasePointer}
      className="relative flex h-32 w-32 touch-none select-none items-center justify-center rounded-full border border-white/15 sm:h-36 sm:w-36"
      style={{ backgroundColor: 'rgba(10, 15, 24, 0.58)' }}
    >
      {/* Subtle fixed center-top reference tick */}
      <div className="pointer-events-none absolute top-1.5 left-1/2 h-2 w-1 -translate-x-1/2 rounded-full bg-white/40" />

      {/* Rotatable motorsport flat-bottom racing steering wheel */}
      <svg
        viewBox="0 0 120 120"
        className="h-[88%] w-[88%]"
        style={{
          transform: `rotate(${angleDeg}deg)`,
          transition: activePointerId.current === null ? 'transform 110ms ease-out' : 'none',
        }}
        aria-hidden="true"
      >
        {/* Outer rim grip (carbon / alcantara look) */}
        <circle
          cx="60"
          cy="60"
          r="46"
          fill="none"
          stroke="#18202c"
          strokeWidth="12"
        />
        <circle
          cx="60"
          cy="60"
          r="46"
          fill="none"
          stroke="#475569"
          strokeWidth="1.5"
          opacity="0.85"
        />
        {/* Leather side thumb grips */}
        <path
          d="M 16 47 A 46 46 0 0 0 16 73"
          fill="none"
          stroke="#334155"
          strokeWidth="13.5"
          strokeLinecap="round"
        />
        <path
          d="M 104 47 A 46 46 0 0 1 104 73"
          fill="none"
          stroke="#334155"
          strokeWidth="13.5"
          strokeLinecap="round"
        />
        {/* Signature red 12 o'clock centering stripe */}
        <rect x="57" y="8" width="6" height="12" rx="2" fill="#ef4444" />

        {/* Brushed aluminum tri-spokes */}
        <path
          d="M 20 56 L 48 56 L 48 66 L 20 69 Z"
          fill="#64748b"
        />
        <path
          d="M 100 56 L 72 56 L 72 66 L 100 69 Z"
          fill="#64748b"
        />
        <path
          d="M 52 70 L 68 70 L 66 102 L 54 102 Z"
          fill="#475569"
        />
        <path
          d="M 55 74 L 65 74 L 64 98 L 56 98 Z"
          fill="#0f172a"
        />

        {/* Center horn hub with motorsport crest ring */}
        <circle cx="60" cy="60" r="18" fill="#0f172a" stroke="#94a3b8" strokeWidth="2" />
        <circle cx="60" cy="60" r="10" fill="#1e293b" stroke="#f59e0b" strokeWidth="1.8" />
        <path d="M 60 53 L 64 60 L 60 66 L 56 60 Z" fill="#f59e0b" />
      </svg>
    </div>
  );
}
