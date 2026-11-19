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

      const gridSize = 40; // 40px grid pitch
      const majorStep = 4; // Major intersection every 160px
      const minorTick = 2.5; // Shortened tick span: 5px
      const majorTick = 5;   // Major tick span: 10px

      ctx.lineWidth = 1;

      // Minor shortened crosshair ticks
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.beginPath();
      for (let x = 0; x <= width; x += gridSize) {
        for (let y = 0; y <= height; y += gridSize) {
          // Skip drawing minor tick where major tick will sit
          if (x % (gridSize * majorStep) === 0 && y % (gridSize * majorStep) === 0) continue;
          
          ctx.moveTo(x - minorTick + 0.5, y + 0.5);
          ctx.lineTo(x + minorTick + 0.5, y + 0.5);
          ctx.moveTo(x + 0.5, y - minorTick + 0.5);
          ctx.lineTo(x + 0.5, y + minorTick + 0.5);
        }
      }
      ctx.stroke();

      // Major shortened crosshair reticles
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.beginPath();
      for (let x = 0; x <= width; x += gridSize * majorStep) {
        for (let y = 0; y <= height; y += gridSize * majorStep) {
          ctx.moveTo(x - majorTick + 0.5, y + 0.5);
          ctx.lineTo(x + majorTick + 0.5, y + 0.5);
          ctx.moveTo(x + 0.5, y - majorTick + 0.5);
          ctx.lineTo(x + 0.5, y + majorTick + 0.5);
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
