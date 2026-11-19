import GridStage3D from './components/GridStage3D';

export default function App() {
  return (
    <div style={{ position: 'relative', width: '100%', minHeight: '100vh', overflow: 'hidden', background: '#050505' }}>
      {/* Layer 1: Hardware-accelerated 3D Grid Stage (Three.js with depth, wave intro, NEX cinematic transition to blank void) */}
      <GridStage3D />

      {/* Layer 2: Stark HUD DOM Overlay for next concept */}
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
        {/* Blank canvas ready for the next concept */}
      </div>
    </div>
  );
}
