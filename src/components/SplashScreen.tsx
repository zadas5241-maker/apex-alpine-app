import { useEffect, useRef, useState } from 'react';

interface SplashScreenProps {
  onComplete: () => void;
}

export function SplashScreen({ onComplete }: SplashScreenProps) {
  const [filled, setFilled] = useState(false);
  const [fading, setFading] = useState(false);

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const finishedRef = useRef(false);
  const exitTimerRef = useRef<number | null>(null);

  useEffect(() => {
    // Trigger smooth CSS loading bar transition right after first paint
    const startBarTimer = window.setTimeout(() => setFilled(true), 40);

    // Guaranteed single timeout to transition smoothly into the Main Menu
    const finishTimer = window.setTimeout(() => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setFading(true);
      exitTimerRef.current = window.setTimeout(() => {
        onCompleteRef.current();
      }, 320);
    }, 1400);

    return () => {
      window.clearTimeout(startBarTimer);
      window.clearTimeout(finishTimer);
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, []);

  const handleSkip = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setFilled(true);
    setFading(true);
    exitTimerRef.current = window.setTimeout(() => {
      onCompleteRef.current();
    }, 200);
  };

  return (
    <div
      onClick={handleSkip}
      className={`fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center bg-[#060913] transition-opacity duration-300 ${
        fading ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {/* Subtle racing radial spotlight glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(245, 158, 11, 0.2) 0%, rgba(14, 165, 233, 0.1) 38%, rgba(6, 9, 19, 1) 75%)',
        }}
      />

      {/* Custom Vector Speed-Apex Motorsport Emblem */}
      <div className="relative z-10 flex flex-col items-center px-6 text-center">
        <div className="relative mb-5 flex h-24 w-24 items-center justify-center rounded-2xl border border-amber-400/45 bg-slate-950/90 shadow-2xl">
          <svg
            viewBox="0 0 80 80"
            className="h-16 w-16"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path d="M40 8L68 64H54L40 34L26 64H12L40 8Z" fill="url(#apexGold)" />
            <path d="M22 52H58L52 62H28L22 52Z" fill="#0ea5e9" opacity="0.92" />
            <path d="M10 70H70" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" />
            <defs>
              <linearGradient id="apexGold" x1="40" y1="8" x2="40" y2="64" gradientUnits="userSpaceOnUse">
                <stop stopColor="#fde68a" />
                <stop offset="0.55" stopColor="#f59e0b" />
                <stop offset="1" stopColor="#b45309" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        <h1 className="font-display text-5xl font-bold italic tracking-tight text-white sm:text-6xl">
          APEX <span className="text-amber-400">ALPINE</span>
        </h1>

        <div className="mt-2 flex items-center gap-3">
          <span className="h-[2px] w-10 rounded-full bg-amber-400/80" />
          <span className="font-display text-xs font-semibold tracking-[0.28em] text-slate-300 uppercase sm:text-sm">
            Car Racing Game
          </span>
          <span className="h-[2px] w-10 rounded-full bg-amber-400/80" />
        </div>

        {/* Sleek CSS-animated loading bar */}
        <div className="mt-9 h-1.5 w-56 overflow-hidden rounded-full bg-white/15 sm:w-64">
          <div
            className="h-full origin-left rounded-full bg-gradient-to-r from-amber-400 via-amber-300 to-cyan-400 transition-transform ease-out"
            style={{
              transform: filled ? 'scaleX(1)' : 'scaleX(0.06)',
              transitionDuration: '1250ms',
            }}
          />
        </div>

        <span className="mt-3 text-[11px] font-medium tracking-widest text-slate-400 uppercase">
          Tap anywhere to continue
        </span>
      </div>
    </div>
  );
}
