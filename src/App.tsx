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

      const gridSize = 48; // 48px grid pitch
      const majorStep = 4; // Major sector every 192px
      const tick = 3;

      // Minor grid lines
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.035)';
      ctx.beginPath();
      for (let x = 0; x <= width; x += gridSize) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, height);
      }
      for (let y = 0; y <= height; y += gridSize) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(width, y + 0.5);
      }
      ctx.stroke();

      // Major grid lines
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.07)';
      ctx.beginPath();
      for (let x = 0; x <= width; x += gridSize * majorStep) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, height);
      }
      for (let y = 0; y <= height; y += gridSize * majorStep) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(width, y + 0.5);
      }
      ctx.stroke();

      // Sharp '+' crosshair marks at major intersections
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.beginPath();
      for (let x = 0; x <= width; x += gridSize * majorStep) {
        for (let y = 0; y <= height; y += gridSize * majorStep) {
          ctx.moveTo(x - tick + 0.5, y + 0.5);
          ctx.lineTo(x + tick + 0.5, y + 0.5);
          ctx.moveTo(x + 0.5, y - tick + 0.5);
          ctx.lineTo(x + 0.5, y + tick + 0.5);
        }
      }
      ctx.stroke();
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
