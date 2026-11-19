import { useState } from 'react';
import GridStage3D from './components/GridStage3D';
import CinemaStage from './components/CinemaStage';

export default function App() {
  const [showCinema, setShowCinema] = useState(false);

  return (
    <div style={{ position: 'relative', width: '100%', minHeight: '100vh', overflow: 'hidden', background: '#050505' }}>
      {/* Layer 1: Hardware-accelerated 3D Grid Stage (Three.js with depth, wave intro & staggered decay) */}
      <GridStage3D onComplete={() => setShowCinema(true)} />

      {/* Layer 2: Cinema Movie Intro Stage: TV switch-on -> Cyber attack news broadcast -> Crane down -> Redacted Crimeboard */}
      {showCinema && <CinemaStage />}

      {/* Layer 3: Stark HUD DOM Overlay for UI modules */}
      <div
        id="hud-overlay"
        style={{
          position: 'relative',
          zIndex: 10,
          width: '100%',
          minHeight: '100vh',
          pointerEvents: 'none',
        }}
      >
        {/* Blank canvas resting for next phase */}
      </div>
    </div>
  );
}
