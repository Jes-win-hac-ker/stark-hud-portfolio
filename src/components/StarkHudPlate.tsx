import { useEffect, useState, useRef } from 'react';

interface StarkHudPlateProps {
  visible: boolean;
}

export default function StarkHudPlate({ visible }: StarkHudPlateProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [dimensions, setDimensions] = useState<{ width: number; height: number }>({
    width: 520,
    height: 320,
  });
  const [animProgress, setAnimProgress] = useState(0); // 0 -> 1
  const [isSealed, setIsSealed] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  // Measure plate dimensions accurately for pixel-perfect SVG path calculation
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          setDimensions({
            width: Math.floor(width),
            height: Math.floor(height),
          });
        }
      }
    });

    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Dual-beam perimeter line animation
  useEffect(() => {
    if (!visible) {
      setAnimProgress(0);
      setIsSealed(false);
      return;
    }

    let startTime: number | null = null;
    const duration = 850; // ms
    let animId: number;

    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const linear = Math.min(1, elapsed / duration);
      // Sharp cubic-bezier easeOut
      const ease = 1 - Math.pow(1 - linear, 3);
      setAnimProgress(ease);

      if (linear < 1) {
        animId = requestAnimationFrame(animate);
      } else {
        setIsSealed(true);
      }
    };

    animId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animId);
  }, [visible]);

  const { width: W, height: H } = dimensions;

  // Path 1: Bottom-Right -> Bottom-Left -> Top-Left -> Top-Right
  // Length = W + H + W = 2*W + H
  const path1D = `M ${W} ${H} L 0 ${H} L 0 0 L ${W} 0`;
  const path1Length = 2 * W + H;
  const strokeOffset1 = path1Length * (1 - animProgress);

  // Path 2: Top-Left -> Top-Right -> Bottom-Right -> Bottom-Left
  // Length = W + H + W = 2*W + H
  const path2D = `M 0 0 L ${W} 0 L ${W} ${H} L 0 ${H}`;
  const path2Length = 2 * W + H;
  const strokeOffset2 = path2Length * (1 - animProgress);

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        position: 'fixed',
        left: '50%',
        top: '52%',
        transform: 'translate(-50%, -50%)',
        width: 'min(520px, calc(100vw - 120px))',
        height: '320px',
        zIndex: 45,
        pointerEvents: visible ? 'auto' : 'none',
        opacity: visible ? 1 : 0,
        transition: 'opacity 0.5s ease',
        userSelect: 'none',
        boxSizing: 'border-box',
      }}
    >
      {/* Clean Obsidian Black Plate (0px border-radius, pure black/obsidian interior, zero text, zero scanline) */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          background: '#050505',
          border: isSealed
            ? isHovered
              ? '1px solid #4A4A4A'
              : '1px solid #262626'
            : '1px solid transparent',
          boxShadow: isHovered
            ? '0 0 20px rgba(255, 255, 255, 0.04)'
            : 'none',
          boxSizing: 'border-box',
          transition: 'border-color 0.3s ease, box-shadow 0.3s ease',
          overflow: 'hidden',
        }}
      >
        {/* Animated Dual Laser Perimeter Lines */}
        <svg
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            overflow: 'visible',
            shapeRendering: 'crispEdges',
            pointerEvents: 'none',
          }}
        >
          {/* Path 1: Bottom-Right -> Bottom-Left -> Top-Left -> Top-Right */}
          <path
            d={path1D}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.5"
            strokeDasharray={path1Length}
            strokeDashoffset={strokeOffset1}
            style={{
              transition: isSealed ? 'opacity 0.4s ease' : 'none',
              opacity: isSealed ? 0.35 : 1,
            }}
          />

          {/* Path 2: Top-Left -> Top-Right -> Bottom-Right -> Bottom-Left */}
          <path
            d={path2D}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.5"
            strokeDasharray={path2Length}
            strokeDashoffset={strokeOffset2}
            style={{
              transition: isSealed ? 'opacity 0.4s ease' : 'none',
              opacity: isSealed ? 0.35 : 1,
            }}
          />
        </svg>

        {/* 4 Sharp Corner L-Brackets (Stark White #FFFFFF, 0px radius) */}
        {/* Top-Left Bracket */}
        <div
          style={{
            position: 'absolute',
            top: -1,
            left: -1,
            width: isSealed ? '18px' : '0px',
            height: isSealed ? '14px' : '0px',
            borderTop: '2px solid #FFFFFF',
            borderLeft: '2px solid #FFFFFF',
            transition: 'width 0.25s ease, height 0.25s ease',
            pointerEvents: 'none',
            zIndex: 10,
          }}
        >
          {/* Tactical Crimson Red Status Pip (Option B: Discrete Tactical Focal Point) */}
          {isSealed && (
            <div
              style={{
                position: 'absolute',
                top: 4,
                left: 4,
                width: '4px',
                height: '4px',
                background: '#FF0A1E',
                boxShadow: '0 0 6px rgba(255, 10, 30, 0.8)',
                animation: 'starkPipBlink 2s ease-in-out infinite',
              }}
            />
          )}
        </div>

        {/* Top-Right Bracket */}
        <div
          style={{
            position: 'absolute',
            top: -1,
            right: -1,
            width: isSealed ? '18px' : '0px',
            height: isSealed ? '14px' : '0px',
            borderTop: '2px solid #FFFFFF',
            borderRight: '2px solid #FFFFFF',
            transition: 'width 0.25s ease, height 0.25s ease',
            pointerEvents: 'none',
            zIndex: 10,
          }}
        />

        {/* Bottom-Left Bracket */}
        <div
          style={{
            position: 'absolute',
            bottom: -1,
            left: -1,
            width: isSealed ? '18px' : '0px',
            height: isSealed ? '14px' : '0px',
            borderBottom: '2px solid #FFFFFF',
            borderLeft: '2px solid #FFFFFF',
            transition: 'width 0.25s ease, height 0.25s ease',
            pointerEvents: 'none',
            zIndex: 10,
          }}
        />

        {/* Bottom-Right Bracket */}
        <div
          style={{
            position: 'absolute',
            bottom: -1,
            right: -1,
            width: isSealed ? '18px' : '0px',
            height: isSealed ? '14px' : '0px',
            borderBottom: '2px solid #FFFFFF',
            borderRight: '2px solid #FFFFFF',
            transition: 'width 0.25s ease, height 0.25s ease',
            pointerEvents: 'none',
            zIndex: 10,
          }}
        />
      </div>

      {/* Embedded Pip Animation */}
      <style>{`
        @keyframes starkPipBlink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }
      `}</style>
    </div>
  );
}
