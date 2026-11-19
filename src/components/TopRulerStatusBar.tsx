import { useEffect, useRef, useState } from 'react';

interface TopRulerStatusBarProps {
  visible: boolean;
}

export default function TopRulerStatusBar({ visible }: TopRulerStatusBarProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState<number>(800);
  const [mouseX, setMouseX] = useState<number | null>(null);
  const [reticleX, setReticleX] = useState<number>(200);

  // Measure ruler width dynamically
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0) {
          setWidth(Math.floor(entry.contentRect.width));
        }
      }
    });

    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Track cursor position along the horizontal ruler
  useEffect(() => {
    let animId: number;
    let targetX = 200;

    const handleMouseMove = (e: MouseEvent) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const relativeX = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
      targetX = relativeX;
      setMouseX(relativeX);
    };

    const handleMouseLeave = () => {
      setMouseX(null);
    };

    // Smooth reticle animation
    const updateReticle = () => {
      setReticleX((prev) => prev + (targetX - prev) * 0.15);
      animId = requestAnimationFrame(updateReticle);
    };
    animId = requestAnimationFrame(updateReticle);

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseleave', handleMouseLeave);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, []);

  // Compute horizontal ruler ticks (spaced every 10px, major every 50px, medium every 25px)
  // No numbers included as per user requirement
  const step = 10;
  const tickCount = Math.floor(width / step);
  const ticks = [];

  for (let i = 0; i <= tickCount; i++) {
    const x = i * step;
    const isMajor = i % 5 === 0;
    const isMedium = !isMajor && i % 5 === 2;

    let length = isMajor ? 14 : isMedium ? 9 : 5;
    let stroke = isMajor ? '#555555' : isMedium ? '#333333' : '#1e1e1e';
    let strokeWidth = 1;

    if (mouseX !== null) {
      const dist = Math.abs(x - mouseX);
      if (dist < 25) {
        const factor = 1 - dist / 25;
        length += Math.round(factor * 4);
        stroke = factor > 0.6 ? '#FFFFFF' : '#888888';
        strokeWidth = factor > 0.6 ? 1.5 : 1;
      }
    }

    ticks.push({
      id: i,
      x,
      length,
      stroke,
      strokeWidth,
      isMajor,
    });
  }

  return (
    <div
      style={{
        position: 'fixed',
        top: '24px',
        left: '40px',
        right: '88px',
        height: '36px',
        zIndex: 40,
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        pointerEvents: visible ? 'auto' : 'none',
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : 'translateY(-8px)',
        transition: 'opacity 0.6s cubic-bezier(0.16, 1, 0.3, 1), transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
        userSelect: 'none',
      }}
    >
      {/* Left Axis Badge */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          flexShrink: 0,
        }}
      >
        <div
          style={{
            width: '4px',
            height: '4px',
            background: '#FF0A1E',
            boxShadow: '0 0 6px rgba(255, 10, 30, 0.7)',
            animation: 'starkTopBeaconPulse 2s ease-in-out infinite',
          }}
        />
        <span
          style={{
            fontFamily: 'monospace, "JetBrains Mono", Courier',
            fontSize: '9px',
            fontWeight: 600,
            letterSpacing: '0.18em',
            color: '#777777',
            textTransform: 'uppercase',
            whiteSpace: 'nowrap',
          }}
        >
          AXIS // HORIZ
        </span>
      </div>

      {/* Main Horizontal Ruler Track */}
      <div
        ref={containerRef}
        style={{
          flex: 1,
          height: '100%',
          position: 'relative',
          overflow: 'hidden',
          cursor: 'crosshair',
        }}
      >
        <svg
          style={{
            width: '100%',
            height: '100%',
            display: 'block',
            shapeRendering: 'crispEdges',
          }}
        >
          {/* Main horizontal baseline spine */}
          <line
            x1="0"
            y1="3.5"
            x2={width}
            y2="3.5"
            stroke="#1c1c1c"
            strokeWidth="1"
          />

          {/* Downward Inward Ruler Markings (NO Numbers) */}
          {ticks.map((t) => (
            <line
              key={t.id}
              x1={t.x + 0.5}
              y1="3.5"
              x2={t.x + 0.5}
              y2={3.5 + t.length}
              stroke={t.stroke}
              strokeWidth={t.strokeWidth}
            />
          ))}

          {/* Dynamic Active Crimson Reticle Notch */}
          <line
            x1={reticleX + 0.5}
            y1="1.5"
            x2={reticleX + 0.5}
            y2="20.5"
            stroke="#FF0A1E"
            strokeWidth="1.5"
          />
          {/* Reticle micro bottom horizontal bracket */}
          <line
            x1={reticleX - 2.5}
            y1="20.5"
            x2={reticleX + 3.5}
            y2="20.5"
            stroke="#FF0A1E"
            strokeWidth="1"
          />
        </svg>
      </div>

      {/* Right Junction Crosshair Marker */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '4px',
          flexShrink: 0,
        }}
      >
        <span
          style={{
            fontFamily: 'monospace, "JetBrains Mono", Courier',
            fontSize: '9px',
            color: '#444444',
            letterSpacing: '0.15em',
          }}
        >
          +
        </span>
      </div>

      {/* Embedded Keyframe Pulse */}
      <style>{`
        @keyframes starkTopBeaconPulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.35; transform: scale(0.85); }
        }
      `}</style>
    </div>
  );
}
