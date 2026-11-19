import { useEffect, useRef } from 'react';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const drawGrid = (width: number, height: number) => {
      ctx.clearRect(0, 0, width, height);

      // Anchor grid symmetrically to the exact center of the viewport
      const cx = Math.floor(width / 2);
      const cy = Math.floor(height / 2);
      const gridSize = 40; // 40px uniform pitch

      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)'; // Uniform 50% reduced opacity
      ctx.setLineDash([6, 6]); // Shortened uniform dashed line segments

      ctx.beginPath();

      // Vertical lines radiating symmetrically from the exact horizontal center
      for (let x = cx; x <= width; x += gridSize) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, height);
      }
      for (let x = cx - gridSize; x >= 0; x -= gridSize) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, height);
      }

      // Horizontal lines radiating symmetrically from the exact vertical center
      for (let y = cy; y <= height; y += gridSize) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(width, y + 0.5);
      }
      for (let y = cy - gridSize; y >= 0; y -= gridSize) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(width, y + 0.5);
      }

      ctx.stroke();
      ctx.setLineDash([]); // Reset dash for canvas state
    };

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawGrid(w, h);
    };

    window.addEventListener('resize', resize);
    resize();

    return () => {
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div style={{ position: 'relative', width: '100%', minHeight: '100vh', overflow: 'hidden' }}>
      {/* Layer 1: Hardware-accelerated blank canvas stage (Three.js / WebGL / 2D) */}
      <canvas
        ref={canvasRef}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          zIndex: 0,
          display: 'block',
        }}
      />

      {/* Layer 2: Stark HUD DOM Overlay for UI modules */}
      <div
        id="hud-overlay"
        style={{
          position: 'relative',
          zIndex: 10,
          width: '100%',
          minHeight: '100vh',
          pointerEvents: 'auto',
        }}
      >
        {/* Clean Slate Canvas: Ready for step-by-step modular assembly */}
      </div>
    </div>
  );
}
