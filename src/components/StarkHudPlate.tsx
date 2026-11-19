import { useEffect, useState, useRef } from 'react';

interface StarkHudPlateProps {
  visible: boolean;
}

const CIPHER_GLYPHS = '0123456789ABCDEF$#@%&*[]/=+-';

function useCipherDecode(targetText: string, active: boolean, delayMs = 0) {
  const [displayText, setDisplayText] = useState('');

  useEffect(() => {
    if (!active) {
      setDisplayText('');
      return;
    }

    let timeoutId: number;
    let intervalId: number;
    let iteration = 0;

    timeoutId = window.setTimeout(() => {
      intervalId = window.setInterval(() => {
        setDisplayText(
          targetText
            .split('')
            .map((char, index) => {
              if (char === ' ') return ' ';
              if (index < iteration) return targetText[index];
              return CIPHER_GLYPHS[Math.floor(Math.random() * CIPHER_GLYPHS.length)];
            })
            .join('')
        );

        iteration += 0.8;
        if (iteration >= targetText.length) {
          setDisplayText(targetText);
          clearInterval(intervalId);
        }
      }, 25);
    }, delayMs);

    return () => {
      clearTimeout(timeoutId);
      clearInterval(intervalId);
    };
  }, [targetText, active, delayMs]);

  return displayText;
}

export default function StarkHudPlate({ visible }: StarkHudPlateProps) {
  const [animStage, setAnimStage] = useState<'idle' | 'brackets' | 'laser' | 'plate' | 'decoded'>('idle');
  const [isMinimized, setIsMinimized] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [scanKey, setScanKey] = useState(0);
  const plateRef = useRef<HTMLDivElement | null>(null);

  // Orchestrate 4-stage Stark HUD entry sequence
  useEffect(() => {
    if (!visible) {
      setAnimStage('idle');
      return;
    }

    // Phase 1: Brackets shoot outward
    setAnimStage('brackets');

    // Phase 2: Laser perimeter trace
    const t1 = setTimeout(() => setAnimStage('laser'), 350);

    // Phase 3: Plate fill & internal scanline
    const t2 = setTimeout(() => setAnimStage('plate'), 650);

    // Phase 4: Cipher decrypt typography
    const t3 = setTimeout(() => setAnimStage('decoded'), 900);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [visible]);

  // Cipher decrypted telemetry lines
  const isDecoded = animStage === 'decoded' || animStage === 'plate';
  const line1 = useCipherDecode('SYS.01 // DIAGNOSTIC_CORE', isDecoded, 50);
  const line2 = useCipherDecode('FREQ: 142.80 MHZ [STABLE]', isDecoded, 150 + scanKey * 50);
  const line3 = useCipherDecode('BUFFER: 1024.0 KB [SYNCD]', isDecoded, 220 + scanKey * 50);
  const line4 = useCipherDecode('CORE_STORM: PASS [NOMINAL]', isDecoded, 300 + scanKey * 50);
  const line5 = useCipherDecode('REVERT_SLATE: COMPLETE (0x05)', isDecoded, 380 + scanKey * 50);

  const handleScanClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsScanning(true);
    setScanKey((k) => k + 1);
    setTimeout(() => setIsScanning(false), 800);
  };

  const isExpanded = !isMinimized;

  return (
    <div
      ref={plateRef}
      style={{
        position: 'fixed',
        left: '50%',
        top: '52%',
        transform: 'translate(-50%, -50%)',
        width: 'min(520px, calc(100vw - 120px))',
        height: isExpanded ? '310px' : '44px',
        zIndex: 45,
        pointerEvents: visible ? 'auto' : 'none',
        opacity: visible ? 1 : 0,
        transition: 'height 0.4s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.5s ease',
        userSelect: 'none',
      }}
    >
      {/* 4 Asymmetric Corner L-Brackets (Crimson Red #E01432 / #FF0A1E) */}
      {/* Top-Left Bracket */}
      <div
        style={{
          position: 'absolute',
          top: -2,
          left: -2,
          width: animStage === 'idle' ? '0px' : '20px',
          height: animStage === 'idle' ? '0px' : '16px',
          borderTop: '2px solid #FF0A1E',
          borderLeft: '2px solid #FF0A1E',
          transition: 'width 0.35s cubic-bezier(0.16, 1, 0.3, 1), height 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
          zIndex: 5,
          pointerEvents: 'none',
        }}
      >
        {/* Optical registration notch */}
        <div
          style={{
            position: 'absolute',
            top: 4,
            left: 4,
            width: '3px',
            height: '3px',
            background: '#FF0A1E',
          }}
        />
      </div>

      {/* Top-Right Bracket */}
      <div
        style={{
          position: 'absolute',
          top: -2,
          right: -2,
          width: animStage === 'idle' ? '0px' : '20px',
          height: animStage === 'idle' ? '0px' : '16px',
          borderTop: '2px solid #FF0A1E',
          borderRight: '2px solid #FF0A1E',
          transition: 'width 0.35s cubic-bezier(0.16, 1, 0.3, 1), height 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
          zIndex: 5,
          pointerEvents: 'none',
        }}
      />

      {/* Bottom-Left Bracket */}
      <div
        style={{
          position: 'absolute',
          bottom: -2,
          left: -2,
          width: animStage === 'idle' ? '0px' : '20px',
          height: animStage === 'idle' ? '0px' : '16px',
          borderBottom: '2px solid #FF0A1E',
          borderLeft: '2px solid #FF0A1E',
          transition: 'width 0.35s cubic-bezier(0.16, 1, 0.3, 1), height 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
          zIndex: 5,
          pointerEvents: 'none',
        }}
      />

      {/* Bottom-Right Bracket */}
      <div
        style={{
          position: 'absolute',
          bottom: -2,
          right: -2,
          width: animStage === 'idle' ? '0px' : '20px',
          height: animStage === 'idle' ? '0px' : '16px',
          borderBottom: '2px solid #FF0A1E',
          borderRight: '2px solid #FF0A1E',
          transition: 'width 0.35s cubic-bezier(0.16, 1, 0.3, 1), height 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
          zIndex: 5,
          pointerEvents: 'none',
        }}
      />

      {/* Main Obsidian Void Plate (0px border-radius) */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          background: 'linear-gradient(180deg, rgba(224, 20, 50, 0.08) 0%, rgba(7, 5, 6, 0.94) 100%)',
          border: animStage === 'idle' || animStage === 'brackets' ? '1px solid transparent' : '1px solid rgba(224, 20, 50, 0.28)',
          boxShadow: animStage === 'decoded' ? '0 0 24px rgba(255, 10, 30, 0.06)' : 'none',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          transition: 'border-color 0.4s ease, box-shadow 0.4s ease',
        }}
      >
        {/* Dynamic Scanline Beam */}
        {(animStage === 'plate' || animStage === 'decoded' || isScanning) && (
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: '2px',
              background: 'linear-gradient(90deg, transparent, #FF0A1E, transparent)',
              boxShadow: '0 0 10px #FF0A1E',
              animation: 'starkScanline 2.4s linear infinite',
              pointerEvents: 'none',
              zIndex: 10,
            }}
          />
        )}

        {/* Top Header Eyebrow */}
        <div
          style={{
            height: '42px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 16px',
            borderBottom: isExpanded ? '1px solid rgba(224, 20, 50, 0.2)' : 'none',
            background: 'rgba(255, 10, 30, 0.03)',
            flexShrink: 0,
          }}
        >
          {/* Eyebrow Title with Crimson Square Pip */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div
              style={{
                width: '5px',
                height: '5px',
                background: '#FF0A1E',
                boxShadow: '0 0 8px rgba(255, 10, 30, 0.9)',
                animation: 'starkPipBlink 1.8s ease-in-out infinite',
              }}
            />
            <span
              style={{
                fontFamily: 'monospace, "JetBrains Mono", Courier',
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.14em',
                color: '#F8FAFC',
                textTransform: 'uppercase',
              }}
            >
              {line1 || 'SYS.01 // DIAGNOSTIC_CORE'}
            </span>
          </div>

          {/* Action Tools: Minimize Toggle */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span
              style={{
                fontFamily: 'monospace',
                fontSize: '9px',
                letterSpacing: '0.1em',
                color: '#FF4D5E',
              }}
            >
              [ACT: 01]
            </span>
            <button
              onClick={() => setIsMinimized(!isMinimized)}
              style={{
                background: 'transparent',
                border: '1px solid #331A1E',
                color: '#888888',
                fontFamily: 'monospace',
                fontSize: '10px',
                padding: '2px 8px',
                cursor: 'pointer',
                borderRadius: 0,
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = '#FF0A1E';
                e.currentTarget.style.color = '#FFFFFF';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = '#331A1E';
                e.currentTarget.style.color = '#888888';
              }}
            >
              {isMinimized ? '[ + ]' : '[ — ]'}
            </button>
          </div>
        </div>

        {/* Interior Telemetry Body (when expanded) */}
        {isExpanded && (
          <div
            style={{
              flex: 1,
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            {/* Telemetry Monospace Readout Grid */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                fontFamily: 'monospace, "JetBrains Mono", Courier',
                fontSize: '11px',
                letterSpacing: '0.08em',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94A3B8' }}>
                <span>{line2}</span>
                <span style={{ color: '#444444' }}>0x7F2B</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94A3B8' }}>
                <span>{line3}</span>
                <span style={{ color: '#444444' }}>0x8A10</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94A3B8' }}>
                <span>{line4}</span>
                <span style={{ color: '#444444' }}>0x99FF</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94A3B8' }}>
                <span>{line5}</span>
                <span style={{ color: '#444444' }}>0x0505</span>
              </div>
            </div>

            {/* Frameless Orbital Horizon Laser Rail */}
            <div
              style={{
                position: 'relative',
                width: '100%',
                height: '1px',
                background: 'linear-gradient(90deg, rgba(224, 20, 50, 0.4) 0%, rgba(224, 20, 50, 0.1) 100%)',
                margin: '12px 0',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  left: '12%',
                  top: -2,
                  width: '5px',
                  height: '5px',
                  background: '#FF0A1E',
                }}
              />
            </div>

            {/* Bottom Tactical Footer & Action Chip */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              {/* Telemetry Status badge */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontFamily: 'monospace',
                  fontSize: '9px',
                  color: '#666666',
                  letterSpacing: '0.12em',
                }}
              >
                <span>CH: DUAL_L</span>
                <span style={{ color: '#333333' }}>|</span>
                <span>ENC: CONFORMAL</span>
              </div>

              {/* Action Chip Button (0px radius, Crimson #E01432 border, AA #FF4D5E text) */}
              <button
                onClick={handleScanClick}
                style={{
                  borderRadius: 0,
                  border: '1px solid #E01432',
                  background: isScanning ? 'rgba(224, 20, 50, 0.3)' : 'rgba(224, 20, 50, 0.08)',
                  color: '#FF4D5E',
                  fontFamily: 'monospace, "JetBrains Mono", Courier',
                  fontSize: '10px',
                  fontWeight: 600,
                  letterSpacing: '0.14em',
                  padding: '6px 14px',
                  cursor: 'pointer',
                  textTransform: 'uppercase',
                  transition: 'all 0.18s ease',
                  boxShadow: isScanning ? '0 0 12px rgba(255, 10, 30, 0.5)' : 'none',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'rgba(224, 20, 50, 0.2)';
                  e.currentTarget.style.color = '#FFFFFF';
                  e.currentTarget.style.borderColor = '#FF0A1E';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = isScanning ? 'rgba(224, 20, 50, 0.3)' : 'rgba(224, 20, 50, 0.08)';
                  e.currentTarget.style.color = '#FF4D5E';
                  e.currentTarget.style.borderColor = '#E01432';
                }}
              >
                {isScanning ? 'SCANNING...' : '[ INITIALIZE SCAN ]'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Embedded Animations */}
      <style>{`
        @keyframes starkScanline {
          0% { top: 0%; opacity: 0; }
          15% { opacity: 1; }
          85% { opacity: 1; }
          100% { top: 100%; opacity: 0; }
        }
        @keyframes starkPipBlink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }
      `}</style>
    </div>
  );
}
