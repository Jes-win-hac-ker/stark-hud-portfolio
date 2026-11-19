import { useEffect, useRef, useState } from 'react';

interface RulerStatusBarProps {
  visible: boolean;
}

export default function RulerStatusBar({ visible }: RulerStatusBarProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [height, setHeight] = useState<number>(600);
  const [mouseY, setMouseY] = useState<number | null>(null);
  const [reticleY, setReticleY] = useState<number>(200);

  // Measure ruler height dynamically
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.height > 0) {
          setHeight(Math.floor(entry.contentRect.height));
        }
      }
    });

    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Track cursor position along the ruler
  useEffect(() => {
    let animId: number;
    let targetY = 200;

    const handleMouseMove = (e: MouseEvent) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const relativeY = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
      targetY = relativeY;
      setMouseY(relativeY);
    };

    const handleMouseLeave = () => {
      setMouseY(null);
    };

    // Smooth reticle animation
    const updateReticle = () => {
      setReticleY((prev) => prev + (targetY - prev) * 0.15);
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

  // Compute ruler ticks (spaced every 10px, with major every 50px, medium every 25px)
  // No numbers included as per user requirement
  const step = 10;
  const tickCount = Math.floor(height / step);
  const ticks = [];

  for (let i = 0; i <= tickCount; i++) {
    const y = i * step;
    const isMajor = i % 5 === 0;
    const isMedium = !isMajor && i % 5 === 2; // offset medium ticks

    // Proximity highlighting when mouse is active
    let length = isMajor ? 14 : isMedium ? 9 : 5;
    let stroke = isMajor ? '#555555' : isMedium ? '#333333' : '#1e1e1e';
    let strokeWidth = 1;

    if (mouseY !== null) {
      const dist = Math.abs(y - mouseY);
      if (dist < 25) {
        const factor = 1 - dist / 25;
        length += Math.round(factor * 4);
        stroke = factor > 0.6 ? '#FFFFFF' : '#888888';
        strokeWidth = factor > 0.6 ? 1.5 : 1;
      }
    }

    ticks.push({
      id: i,
      y,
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
        right: '24px',
        top: '40px',
        bottom: '40px',
        width: '44px',
        zIndex: 40,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-end',
        pointerEvents: visible ? 'auto' : 'none',
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateX(0)' : 'translateX(8px)',
        transition: 'opacity 0.6s cubic-bezier(0.16, 1, 0.3, 1), transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
        userSelect: 'none',
      }}
    >
      {/* Top Status Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          marginBottom: '14px',
          paddingRight: '2px',
        }}
      >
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
          SYS // RDY
        </span>
        {/* Pulsing Crimson Beacon */}
        <div
          style={{
            width: '4px',
            height: '4px',
            background: '#FF0A1E',
            boxShadow: '0 0 6px rgba(255, 10, 30, 0.7)',
            animation: 'starkBeaconPulse 2s ease-in-out infinite',
          }}
        />
      </div>

      {/* Main Ruler Container */}
      <div
        ref={containerRef}
        style={{
          flex: 1,
          width: '100%',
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
          {/* Main vertical baseline spine (right aligned) */}
          <line
            x1="40.5"
            y1="0"
            x2="40.5"
            y2={height}
            stroke="#1c1c1c"
            strokeWidth="1"
          />

          {/* Ruler Markings extending inward to the left (NO Numbers) */}
          {ticks.map((t) => (
            <line
              key={t.id}
              x1="40.5"
              y1={t.y + 0.5}
              x2={40.5 - t.length}
              y2={t.y + 0.5}
              stroke={t.stroke}
              strokeWidth={t.strokeWidth}
            />
          ))}

          {/* Dynamic Active Crimson Reticle Notch */}
          <line
            x1="20.5"
            y1={reticleY + 0.5}
            x2="42.5"
            y2={reticleY + 0.5}
            stroke="#FF0A1E"
            strokeWidth="1.5"
          />
          {/* Reticle micro bracket */}
          <line
            x1="20.5"
            y1={reticleY - 2.5}
            x2="20.5"
            y2={reticleY + 3.5}
            stroke="#FF0A1E"
            strokeWidth="1"
          />
        </svg>
      </div>

      {/* Bottom Anchor Label */}
      <div
        style={{
          marginTop: '14px',
          paddingRight: '2px',
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
        }}
      >
        <span
          style={{
            fontFamily: 'monospace, "JetBrains Mono", Courier',
            fontSize: '8px',
            letterSpacing: '0.2em',
            color: '#444444',
            textTransform: 'uppercase',
          }}
        >
          REL_POS [+]
        </span>
      </div>

      {/* Embedded Keyframe Pulse */}
      <style>{`
        @keyframes starkBeaconPulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.35; transform: scale(0.85); }
        }
      `}</style>
    </div>
  );
}
