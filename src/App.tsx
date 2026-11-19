import { useState } from 'react';
import GridStage3D from './components/GridStage3D';
import RulerStatusBar from './components/RulerStatusBar';
import TopRulerStatusBar from './components/TopRulerStatusBar';
import StarkHudPlate from './components/StarkHudPlate';

export default function App() {
  const [introSettled, setIntroSettled] = useState(false);

  return (
    <div style={{ position: 'relative', width: '100%', minHeight: '100vh', overflow: 'hidden', background: '#050505' }}>
      {/* Layer 1: Hardware-accelerated 3D Grid Stage (Three.js with depth, wave intro, NEX cinematic transition to blank void) */}
      <GridStage3D onComplete={() => setIntroSettled(true)} />

      {/* Layer 2: Stark HUD DOM Overlay */}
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
        {/* Top Horizontal Tactical Ruler */}
        <TopRulerStatusBar visible={introSettled} />

        {/* Right-side Vertical Tactical Ruler Status Bar */}
        <RulerStatusBar visible={introSettled} />

        {/* Center Stark HUD Obsidian Plate with Crimson Components */}
        <StarkHudPlate visible={introSettled} />
      </div>
    </div>
  );
}
