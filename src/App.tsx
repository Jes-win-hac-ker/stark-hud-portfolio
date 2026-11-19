import { useEffect, useRef } from 'react';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let mouseX = -1000;
    let mouseY = -1000;
    let targetX = -1000;
    let targetY = -1000;
    let isHovering = false;
    let animId: number;

    const render = () => {
      // Smooth inertia interpolation
      mouseX += (targetX - mouseX) * 0.14;
      mouseY += (targetY - mouseY) * 0.14;

      const w = window.innerWidth;
      const h = window.innerHeight;

      ctx.clearRect(0, 0, w, h);

      // Anchor grid symmetrically to the exact center of the viewport
      const cx = Math.floor(w / 2);
      const cy = Math.floor(h / 2);
      const gridSize = 40; // 40px uniform pitch

      ctx.lineWidth = 1;
      ctx.setLineDash([6, 6]); // Shortened uniform dashed line segments

      // Pass 1: Uniform Ambient Grid (50% reduced opacity)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.beginPath();

      for (let x = cx; x <= w; x += gridSize) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, h);
      }
      for (let x = cx - gridSize; x >= 0; x -= gridSize) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, h);
      }
      for (let y = cy; y <= h; y += gridSize) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(w, y + 0.5);
      }
      for (let y = cy - gridSize; y >= 0; y -= gridSize) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(w, y + 0.5);
      }
      ctx.stroke();

      // Pass 2: Reactive Proximity Field around Cursor
      if (isHovering && mouseX > -250 && mouseX < w + 250 && mouseY > -250 && mouseY < h + 250) {
        const radius = 220;
        const rad = ctx.createRadialGradient(mouseX, mouseY, 0, mouseX, mouseY, radius);
        rad.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
        rad.addColorStop(0.5, 'rgba(255, 255, 255, 0.10)');
        rad.addColorStop(1, 'rgba(255, 255, 255, 0)');

        ctx.strokeStyle = rad;

        const minX = Math.max(0, mouseX - radius);
        const maxX = Math.min(w, mouseX + radius);
        const minY = Math.max(0, mouseY - radius);
        const maxY = Math.min(h, mouseY + radius);

        ctx.beginPath();

        // Localized vertical lines in proximity box
        const startX = cx + Math.floor((minX - cx) / gridSize) * gridSize;
        for (let x = startX; x <= maxX; x += gridSize) {
          if (x >= minX - gridSize && x <= maxX + gridSize) {
            ctx.moveTo(x + 0.5, minY);
            ctx.lineTo(x + 0.5, maxY);
          }
        }

        // Localized horizontal lines in proximity box
        const startY = cy + Math.floor((minY - cy) / gridSize) * gridSize;
        for (let y = startY; y <= maxY; y += gridSize) {
          if (y >= minY - gridSize && y <= maxY + gridSize) {
            ctx.moveTo(minX, y + 0.5);
            ctx.lineTo(maxX, y + 0.5);
          }
        }

        ctx.stroke();
      }

      ctx.setLineDash([]);
      animId = requestAnimationFrame(render);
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
    };

    const onPointerMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      isHovering = true;
    };

    const onPointerLeave = () => {
      isHovering = false;
      targetX = -1000;
      targetY = -1000;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerleave', onPointerLeave);

    resize();
    animId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      cancelAnimationFrame(animId);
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
