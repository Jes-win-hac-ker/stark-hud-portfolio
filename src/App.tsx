import { useState } from 'react';
import GridStage3D from './components/GridStage3D';
import HallwayStage3D from './components/HallwayStage3D';

export default function App() {
  const [showHallway, setShowHallway] = useState(false);

  return (
    <div style={{ position: 'relative', width: '100%', minHeight: '100vh', overflow: 'hidden', background: '#050505' }}>
      {/* Layer 1: Hardware-accelerated 3D Grid Stage (Three.js with depth, wave intro, NEX cinematic transition to blank void) */}
      {!showHallway && <GridStage3D onComplete={() => setShowHallway(true)} />}

      {/* Layer 2: 3D Abandoned Hallway Corridor (Option B: Locked Cinematic Dolly with real concrete PBR walls, I-beams, conduits, ballast flicker & red beacon) */}
      {showHallway && <HallwayStage3D />}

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
        {/* Resting for next UI modules */}
      </div>
    </div>
  );
}
