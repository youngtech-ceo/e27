import React, { useEffect, useState } from 'react';
import { RobotExpression } from '../utils/types';

interface RobotFaceProps {
  expression: RobotExpression;
}

const EXPRESSION_META: Record<
  RobotExpression,
  { label: string; eyeColor: string; glowClass: string }
> = {
  idle: {
    label: 'READY • TAP BELOW TO ASK',
    eyeColor: '#00b4ff',
    glowClass: 'shadow-[0_0_40px_rgba(0,180,255,0.45)]',
  },
  welcoming: {
    label: 'WELCOME TO KEC',
    eyeColor: '#38bdf8',
    glowClass: 'shadow-[0_0_48px_rgba(56,189,248,0.65)]',
  },
  listening: {
    label: 'LISTENING...',
    eyeColor: '#22d3ee',
    glowClass: 'shadow-[0_0_52px_rgba(34,211,238,0.75)]',
  },
  thinking: {
    label: 'SEARCHING FIREBASE & AI...',
    eyeColor: '#60a5fa',
    glowClass: 'shadow-[0_0_44px_rgba(96,165,250,0.65)]',
  },
  speaking: {
    label: 'SPEAKING',
    eyeColor: '#00e5ff',
    glowClass: 'shadow-[0_0_52px_rgba(0,229,255,0.75)]',
  },
  alert: {
    label: 'NOTICE',
    eyeColor: '#f59e0b',
    glowClass: 'shadow-[0_0_40px_rgba(245,158,11,0.55)]',
  },
};

export const RobotFace: React.FC<RobotFaceProps> = ({ expression }) => {
  const [isBlinking, setIsBlinking] = useState(false);
  const [gazeOffset, setGazeOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Natural blinking loop (project synopsis AI face behavior)
  useEffect(() => {
    let blinkTimeout: number | undefined;
    const interval = window.setInterval(() => {
      setIsBlinking(true);
      blinkTimeout = window.setTimeout(() => setIsBlinking(false), 170);
    }, 3400);
    return () => {
      window.clearInterval(interval);
      if (blinkTimeout) window.clearTimeout(blinkTimeout);
    };
  }, []);

  // Expressive eye movement
  useEffect(() => {
    if (expression === 'listening' || expression === 'welcoming') {
      setGazeOffset({ x: 0, y: 0 });
      return;
    }
    if (expression === 'thinking') {
      const interval = window.setInterval(() => {
        setGazeOffset((prev) => (prev.x >= 0 ? { x: -12, y: -9 } : { x: 12, y: -9 }));
      }, 600);
      return () => window.clearInterval(interval);
    }
    const poses = [
      { x: 0, y: 0 },
      { x: -12, y: 0 },
      { x: 12, y: 0 },
      { x: 0, y: -6 },
      { x: 0, y: 0 },
    ];
    let idx = 0;
    const interval = window.setInterval(() => {
      idx = (idx + 1) % poses.length;
      setGazeOffset(poses[idx]);
    }, 2400);
    return () => window.clearInterval(interval);
  }, [expression]);

  const meta = EXPRESSION_META[expression];
  const eyeScaleY = isBlinking ? 0.06 : expression === 'welcoming' ? 0.85 : 1;

  return (
    <div
      data-testid="robot-face"
      data-expression={expression}
      className="relative flex w-full flex-col items-center justify-center overflow-hidden rounded-3xl border border-electric-500/30 bg-gradient-to-b from-navy-900 via-navy-950 to-navy-900 px-6 py-10 sm:py-14"
    >
      <div className="pointer-events-none absolute -top-24 h-56 w-80 rounded-full bg-electric-500/15 blur-3xl" />

      <div className="mb-7 flex items-center gap-2 rounded-full border border-electric-500/30 bg-navy-950/90 px-4 py-1 text-[11px] font-semibold tracking-widest text-electric-300">
        <span
          className="h-2 w-2 rounded-full animate-pulse"
          style={{ backgroundColor: meta.eyeColor }}
        />
        <span>{meta.label}</span>
      </div>

      {/* Large Blinking AI Eyes */}
      <div className="flex items-center justify-center gap-8 sm:gap-14">
        {[0, 1].map((eyeIndex) => (
          <div
            key={eyeIndex}
            className={`relative flex h-32 w-28 items-center justify-center rounded-[2.6rem] border-2 border-electric-400/50 bg-navy-950 transition-transform duration-150 sm:h-40 sm:w-32 ${meta.glowClass}`}
            style={{ transform: `scaleY(${eyeScaleY})` }}
          >
            <div
              className="relative flex h-16 w-16 items-center justify-center rounded-full transition-transform duration-300 ease-out sm:h-20 sm:w-20"
              style={{
                background: `radial-gradient(circle at 35% 35%, #e0f7ff 0%, ${meta.eyeColor} 55%, #0284c7 100%)`,
                transform: `translate(${gazeOffset.x}px, ${gazeOffset.y}px)`,
                boxShadow: `0 0 26px ${meta.eyeColor}`,
              }}
            >
              <div className="h-6 w-6 rounded-full bg-navy-950/90 sm:h-7 sm:w-7" />
              <div className="absolute right-3 top-2.5 h-3 w-3 rounded-full bg-white/90" />
            </div>

            {expression === 'welcoming' && !isBlinking && (
              <div className="pointer-events-none absolute -bottom-1 left-2 right-2 h-6 rounded-t-full bg-navy-950" />
            )}
          </div>
        ))}
      </div>

      {/* Animated Speaking / Listening Mouth */}
      <div className="mt-8 flex h-9 items-center justify-center gap-1.5">
        {expression === 'speaking' || expression === 'listening' ? (
          [0, 1, 2, 3, 4, 5, 6].map((bar) => (
            <span
              key={bar}
              className="animate-voice-bar w-1.5 rounded-full bg-electric-400"
              style={{
                height: expression === 'speaking' ? '28px' : '18px',
                animationDelay: `${bar * 85}ms`,
              }}
            />
          ))
        ) : (
          <div className="h-1.5 w-16 rounded-full bg-electric-500/60" />
        )}
      </div>
    </div>
  );
};
