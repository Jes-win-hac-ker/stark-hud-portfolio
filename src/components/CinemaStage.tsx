import { useEffect, useState, useRef } from 'react';

interface CinemaStageProps {
  onComplete?: () => void;
}

export default function CinemaStage({ onComplete }: CinemaStageProps) {
  // Cinema phases:
  // 1. 'WAITING': brief dark pause
  // 2. 'TV_ON': cathode ray tube power-on line & aperture expansion
  // 3. 'TV_BROADCAST': live cyber attack news coverage with animated threat map & ticker
  // 4. 'CRANE_DOWN': vertical camera crane downward (TV ascends out of frame)
  // 5. 'CRIMEBOARD': spotlight reveals the classified investigation board & redacted suspect
  const [phase, setPhase] = useState<'WAITING' | 'TV_ON' | 'TV_BROADCAST' | 'CRANE_DOWN' | 'CRIMEBOARD'>('WAITING');
  const [terminalLogs, setTerminalLogs] = useState<string[]>([]);
  const attackCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Parallax tilt on crimeboard
  const [boardTilt, setBoardTilt] = useState({ x: 0, y: 0 });

  // Phase Progression
  useEffect(() => {
    // 1. Power on TV after 400ms of darkness
    const t1 = setTimeout(() => setPhase('TV_ON'), 400);

    // 2. TV tunes in to full broadcast after phosphor bloom (750ms)
    const t2 = setTimeout(() => setPhase('TV_BROADCAST'), 1150);

    // 3. Crane down after news report climax (6.5s of broadcast)
    const t3 = setTimeout(() => setPhase('CRANE_DOWN'), 7650);

    // 4. Crimeboard fully takes focus after crane transition (1.6s transition)
    const t4 = setTimeout(() => {
      setPhase('CRIMEBOARD');
      onComplete?.();
    }, 9250);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [onComplete]);

  // Terminal Log Generator for News TV Pane
  useEffect(() => {
    if (phase !== 'TV_BROADCAST') return;

    const rawLogs = [
      'SYS_ALERT: CRITICAL ZERO-DAY BREACH',
      'ORIGIN: UNTRACEABLE // KERNEL EXPLOIT',
      'PACIFIC_GRID_OFFLINE: STATUS 503',
      'ROOT_ACCESS_COMPROMISED: NY-GENEVA-TOKYO',
      'EXFILTRATING: ENCRYPTED CORE REPOSITORIES',
      'TRACEROUTE: PROXY BOUNCE [127.0.0.1 -> ::1]',
      'ATTRIBUTION: "NEX" SYNDICATE CONFIRMED',
      'INTERPOL: OPERATION CHRONOS ACTIVATED',
      'FIREWALL CORRUPTION: 100% EXHAUSTION',
      'SATELLITE DOWNLINK INTERCEPTED...',
    ];

    let lineIdx = 0;
    const interval = setInterval(() => {
      setTerminalLogs((prev) => [...prev.slice(-6), rawLogs[lineIdx % rawLogs.length]]);
      lineIdx++;
    }, 450);

    return () => clearInterval(interval);
  }, [phase]);

  // Animated Vector Attack Map inside CRT Screen
  useEffect(() => {
    if (phase !== 'TV_BROADCAST') return;
    const canvas = attackCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let frame = 0;

    const nodes = [
      { name: 'NEXUS', x: 260, y: 140, isSource: true },
      { name: 'NEW YORK', x: 120, y: 110, isSource: false },
      { name: 'GENEVA', x: 230, y: 90, isSource: false },
      { name: 'FRANKFURT', x: 245, y: 80, isSource: false },
      { name: 'SINGAPORE', x: 380, y: 160, isSource: false },
      { name: 'TOKYO', x: 430, y: 105, isSource: false },
      { name: 'LONDON', x: 210, y: 75, isSource: false },
    ];

    interface AttackArc {
      targetIdx: number;
      progress: number;
      speed: number;
    }

    const arcs: AttackArc[] = [
      { targetIdx: 1, progress: 0, speed: 0.025 },
      { targetIdx: 2, progress: 0.3, speed: 0.035 },
      { targetIdx: 3, progress: 0.6, speed: 0.03 },
      { targetIdx: 4, progress: 0.1, speed: 0.028 },
      { targetIdx: 5, progress: 0.5, speed: 0.032 },
      { targetIdx: 6, progress: 0.8, speed: 0.022 },
    ];

    const render = () => {
      frame++;
      ctx.fillStyle = '#08080a';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Subtle world grid gridlines inside map
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.lineWidth = 1;
      for (let x = 0; x < canvas.width; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
      }
      for (let y = 0; y < canvas.height; y += 32) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }

      // Draw attack arcs
      const source = nodes[0];
      arcs.forEach((arc) => {
        arc.progress += arc.speed;
        if (arc.progress > 1.0) arc.progress = 0;

        const target = nodes[arc.targetIdx];
        const curX = source.x + (target.x - source.x) * arc.progress;
        const curY = source.y + (target.y - source.y) * arc.progress;

        // Draw full trajectory line
        ctx.strokeStyle = 'rgba(255, 10, 30, 0.25)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(source.x, source.y);
        ctx.lineTo(target.x, target.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Animated attack projectile head
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(curX, curY, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#ff0a1e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(curX, curY, 6, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Draw nodes
      nodes.forEach((node, idx) => {
        const pulse = Math.sin(frame * 0.08 + idx) * 2;
        if (node.isSource) {
          ctx.fillStyle = '#ff0a1e';
          ctx.beginPath();
          ctx.arc(node.x, node.y, 7 + pulse, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(node.x, node.y, 12 + pulse, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.font = '9px "IBM Plex Mono", monospace';
          ctx.fillText('[SOURCE: UNTRACEABLE]', node.x - 55, node.y - 16);
        } else {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.beginPath();
          ctx.arc(node.x, node.y, 4, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
          ctx.font = '8px "IBM Plex Mono", monospace';
          ctx.fillText(node.name, node.x + 8, node.y + 3);
        }
      });

      animId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, [phase]);

  // Handle subtle mouse parallax on crimeboard
  const handleMouseMove = (e: React.MouseEvent) => {
    if (phase !== 'CRIMEBOARD') return;
    const { clientX, clientY } = e;
    const nx = (clientX / window.innerWidth - 0.5) * 8;
    const ny = (clientY / window.innerHeight - 0.5) * 8;
    setBoardTilt({ x: nx, y: ny });
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        zIndex: 50,
        overflow: 'hidden',
        background: '#050505',
        color: '#FFFFFF',
        fontFamily: '"IBM Plex Mono", monospace',
        userSelect: 'none',
      }}
    >
      {/* Cinematic Crane Camera Wrapper */}
      <div
        style={{
          width: '100%',
          height: '200vh',
          transform: phase === 'CRANE_DOWN' || phase === 'CRIMEBOARD' ? 'translateY(-100vh)' : 'translateY(0vh)',
          transition: phase === 'CRANE_DOWN' ? 'transform 1.6s cubic-bezier(0.65, 0, 0.35, 1)' : 'none',
          willChange: 'transform',
        }}
      >
        {/* ======================================================== */}
        {/* SCENE 1: THE RETRO-CYBER CRT TV (Upper 100vh)            */}
        {/* ======================================================== */}
        <div
          style={{
            width: '100%',
            height: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            background: 'radial-gradient(circle at center, #101014 0%, #050505 85%)',
          }}
        >
          {/* CRT Monitor Housing */}
          <div
            style={{
              position: 'relative',
              width: 'min(92vw, 840px)',
              height: 'min(78vh, 520px)',
              background: '#0a0a0d',
              border: '4px solid #1a1a22',
              boxShadow: '0 0 60px rgba(0, 0, 0, 0.95), inset 0 0 20px rgba(0, 0, 0, 0.9)',
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              borderRadius: 0,
            }}
          >
            {/* TV Bezel Header / Controls */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingBottom: '8px',
                borderBottom: '1px solid #1c1c24',
                fontSize: '11px',
                letterSpacing: '1.5px',
                color: '#666675',
              }}
            >
              <span>MONITOR UNIT // MODEL SEC-94</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '10px', color: '#888' }}>POWER</span>
                <div
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    background: phase !== 'WAITING' ? '#00FF66' : '#333',
                    boxShadow: phase !== 'WAITING' ? '0 0 8px #00FF66' : 'none',
                  }}
                />
              </div>
            </div>

            {/* Cathode Ray Tube Inner Glass Screen */}
            <div
              style={{
                position: 'relative',
                flex: 1,
                marginTop: '10px',
                background: '#060608',
                border: '2px solid #14141c',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {/* Cathode Ray Power-On Aperture Bloom */}
              {phase === 'TV_ON' && (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    zIndex: 20,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: '#060608',
                  }}
                >
                  <div
                    style={{
                      width: '100%',
                      height: '3px',
                      background: '#FFFFFF',
                      boxShadow: '0 0 30px #FFFFFF, 0 0 80px #FF0A1E',
                      animation: 'crtLineBloom 0.75s cubic-bezier(0.1, 0.9, 0.2, 1) forwards',
                    }}
                  />
                </div>
              )}

              {/* CRT Scanline & Curved Glass Overlay */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  pointerEvents: 'none',
                  zIndex: 10,
                  background:
                    'repeating-linear-gradient(0deg, rgba(0,0,0,0.3) 0px, rgba(0,0,0,0.3) 1px, transparent 2px, transparent 3px)',
                  boxShadow: 'inset 0 0 60px rgba(0,0,0,0.85)',
                }}
              />

              {/* Live News Broadcast UI */}
              {(phase === 'TV_BROADCAST' || phase === 'CRANE_DOWN') && (
                <div
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    position: 'relative',
                    animation: 'screenFlicker 0.15s ease-in-out',
                  }}
                >
                  {/* Broadcast Channel Header */}
                  <div
                    style={{
                      padding: '8px 14px',
                      background: 'rgba(10, 10, 14, 0.95)',
                      borderBottom: '2px solid #FF0A1E',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span
                        style={{
                          background: '#FF0A1E',
                          color: '#FFFFFF',
                          padding: '2px 6px',
                          fontSize: '11px',
                          fontWeight: 700,
                          letterSpacing: '1px',
                        }}
                      >
                        GNN LIVE
                      </span>
                      <span style={{ fontSize: '11px', color: '#dedede', letterSpacing: '0.8px' }}>
                        GLOBAL THREAT INTEL // SPECIAL REPORT
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px', fontSize: '10px' }}>
                      <span style={{ color: '#FF0A1E', fontWeight: 700, animation: 'blinkRec 1s infinite' }}>
                        ● REC
                      </span>
                      <span style={{ color: '#888' }}>FEED_ID: GNN-SAT-09</span>
                    </div>
                  </div>

                  {/* Broadcast Main Stage: Threat Map + Exploits Stream */}
                  <div style={{ flex: 1, display: 'flex', position: 'relative', minHeight: 0 }}>
                    {/* Left: Global Attack Vector Map */}
                    <div style={{ flex: 2, position: 'relative', borderRight: '1px solid #1a1a24' }}>
                      <canvas
                        ref={attackCanvasRef}
                        width={520}
                        height={340}
                        style={{ width: '100%', height: '100%', display: 'block' }}
                      />
                      <div
                        style={{
                          position: 'absolute',
                          top: '10px',
                          left: '12px',
                          fontSize: '10px',
                          color: '#FF0A1E',
                          letterSpacing: '1px',
                        }}
                      >
                        [LIVE INTRUSION MAP // ACTIVE VECTORS]
                      </div>
                    </div>

                    {/* Right: Terminal Intrusion Dump & Headline */}
                    <div
                      style={{
                        flex: 1.2,
                        background: '#07070a',
                        padding: '12px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        fontSize: '10px',
                      }}
                    >
                      <div>
                        <div
                          style={{
                            color: '#FF0A1E',
                            borderBottom: '1px solid #222',
                            paddingBottom: '4px',
                            marginBottom: '8px',
                            fontWeight: 700,
                            letterSpacing: '0.8px',
                          }}
                        >
                          // BREACH TELEMETRY
                        </div>
                        {terminalLogs.map((log, i) => (
                          <div
                            key={i}
                            style={{
                              color: log.includes('ALERT') || log.includes('COMPROMISED') ? '#FF0A1E' : '#999',
                              fontSize: '9.5px',
                              lineHeight: '1.5',
                              fontFamily: 'monospace',
                            }}
                          >
                            &gt; {log}
                          </div>
                        ))}
                      </div>

                      {/* Red Notice Alert Stamp inside News Feed */}
                      <div
                        style={{
                          border: '1px dashed #FF0A1E',
                          background: 'rgba(255, 10, 30, 0.08)',
                          padding: '8px',
                          marginTop: '8px',
                        }}
                      >
                        <div style={{ color: '#FF0A1E', fontWeight: 700, fontSize: '10px' }}>
                          ALERT LEVEL: OMEGA
                        </div>
                        <div style={{ color: '#ccc', fontSize: '9px', marginTop: '2px' }}>
                          NO SYSTEM RESISTANCE. ACTOR IDENTIFIED AS "NEX".
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Breaking News Chyron Ticker */}
                  <div
                    style={{
                      height: '38px',
                      background: '#FF0A1E',
                      color: '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      overflow: 'hidden',
                      position: 'relative',
                    }}
                  >
                    <div
                      style={{
                        background: '#050505',
                        color: '#FFFFFF',
                        padding: '0 12px',
                        height: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        fontSize: '11px',
                        fontWeight: 700,
                        letterSpacing: '1px',
                        zIndex: 2,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      BREAKING NEWS
                    </div>
                    <div
                      style={{
                        whiteSpace: 'nowrap',
                        animation: 'marqueeTicker 16s linear infinite',
                        fontSize: '11.5px',
                        fontWeight: 600,
                        letterSpacing: '1px',
                        paddingLeft: '20px',
                      }}
                    >
                      CRITICAL ALERT // CENTRAL BANKING & POWER INFRASTRUCTURE UNDER TOTAL EXPLOIT // CULPRIT: "NEX"
                      CYBER CRIME SYNDICATE // ZERO PHYSICAL EVIDENCE RECOVERED // INTERPOL LAUNCHES GLOBAL MANHUNT //
                      LAW ENFORCEMENT WARNS: "DO NOT ATTEMPT TRACE" //
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ======================================================== */}
        {/* SCENE 2: THE SYNDICATE INVESTIGATION CRIMEBOARD (Lower 100vh) */}
        {/* ======================================================== */}
        <div
          style={{
            width: '100%',
            height: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            background: 'radial-gradient(circle at 50% 45%, #181820 0%, #0a0a0e 55%, #050505 95%)',
          }}
        >
          {/* Overhead Noir Spotlight Cone */}
          <div
            style={{
              position: 'absolute',
              top: '-10%',
              left: '50%',
              transform: 'translateX(-50%)',
              width: '800px',
              height: '800px',
              background: 'radial-gradient(circle, rgba(255,255,255,0.08) 0%, transparent 65%)',
              pointerEvents: 'none',
              zIndex: 1,
            }}
          />

          {/* Tactical Crimeboard Surface with 3D Parallax */}
          <div
            style={{
              position: 'relative',
              width: 'min(94vw, 980px)',
              height: 'min(86vh, 660px)',
              background: '#0d0d12',
              border: '3px solid #1e1e28',
              boxShadow: '0 20px 80px rgba(0, 0, 0, 0.95), inset 0 0 40px rgba(0,0,0,0.85)',
              padding: '30px',
              zIndex: 2,
              transform: `perspective(1000px) rotateY(${boardTilt.x}deg) rotateX(${-boardTilt.y}deg)`,
              transition: 'transform 0.15s ease-out',
            }}
          >
            {/* Header / Case Identification */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                borderBottom: '2px solid #222230',
                paddingBottom: '12px',
                marginBottom: '24px',
              }}
            >
              <div>
                <div style={{ fontSize: '16px', fontWeight: 700, letterSpacing: '2px', color: '#dedede' }}>
                  CASE FILE #00-NEX // OPERATION CHRONOS
                </div>
                <div style={{ fontSize: '11px', color: '#777', marginTop: '2px' }}>
                  AGENCY: INTERPOL CYBER DEFENSE GROUP // SPECIAL INCIDENT UNIT
                </div>
              </div>

              <div
                style={{
                  border: '2px solid #FF0A1E',
                  color: '#FF0A1E',
                  padding: '4px 10px',
                  fontSize: '12px',
                  fontWeight: 700,
                  letterSpacing: '1.5px',
                  alignSelf: 'center',
                }}
              >
                STATUS: WANTED // AT LARGE
              </div>
            </div>

            {/* Crimeboard Props & Layout Grid */}
            <div
              style={{
                position: 'relative',
                width: '100%',
                height: 'calc(100% - 70px)',
                display: 'grid',
                gridTemplateColumns: '1.2fr 1.6fr 1.2fr',
                gap: '24px',
              }}
            >
              {/* Red Connecting Thread Overlay (SVG) */}
              <svg
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  pointerEvents: 'none',
                  zIndex: 3,
                }}
              >
                {/* Red thread from Photo to Left Note */}
                <line
                  x1="50%"
                  y1="40%"
                  x2="22%"
                  y2="30%"
                  stroke="#FF0A1E"
                  strokeWidth="2"
                  strokeDasharray="4 2"
                  opacity="0.85"
                />
                {/* Red thread from Photo to Right Dossier */}
                <line
                  x1="50%"
                  y1="40%"
                  x2="78%"
                  y2="35%"
                  stroke="#FF0A1E"
                  strokeWidth="2"
                  strokeDasharray="4 2"
                  opacity="0.85"
                />
                {/* Red thread from Photo to Bottom Fingerprint */}
                <line
                  x1="50%"
                  y1="60%"
                  x2="35%"
                  y2="78%"
                  stroke="#FF0A1E"
                  strokeWidth="2"
                  strokeDasharray="4 2"
                  opacity="0.85"
                />
              </svg>

              {/* LEFT COLUMN: Forensic Notes & Evidence Tags */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', zIndex: 4 }}>
                {/* Evidence Item 1: Known Alias Sticky Note */}
                <div
                  style={{
                    background: '#16161e',
                    border: '1px solid #282838',
                    padding: '14px',
                    boxShadow: '4px 4px 12px rgba(0,0,0,0.5)',
                    transform: 'rotate(-2deg)',
                  }}
                >
                  {/* Pushpin */}
                  <div
                    style={{
                      width: '10px',
                      height: '10px',
                      borderRadius: '50%',
                      background: '#FF0A1E',
                      boxShadow: '0 0 6px #FF0A1E',
                      margin: '0 auto 8px auto',
                    }}
                  />
                  <div style={{ color: '#FF0A1E', fontSize: '10px', fontWeight: 700, letterSpacing: '1px' }}>
                    // PRIMARY SUSPECT
                  </div>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: '#dedede', marginTop: '4px' }}>
                    ALIAS: "NEX"
                  </div>
                  <div style={{ fontSize: '11px', color: '#888', marginTop: '2px' }}>
                    REAL NAME: JESWIN
                  </div>
                  <div style={{ fontSize: '10px', color: '#666', marginTop: '8px', lineHeight: '1.4' }}>
                    Mastermind behind global zero-day intrusions. No financial footprint. Motive: complete system
                    dismantling.
                  </div>
                </div>

                {/* Evidence Item 2: Network Forensics Card */}
                <div
                  style={{
                    background: '#121218',
                    border: '1px solid #222230',
                    padding: '12px',
                    boxShadow: '4px 4px 12px rgba(0,0,0,0.5)',
                    transform: 'rotate(1.5deg)',
                  }}
                >
                  <div style={{ color: '#888', fontSize: '10px', letterSpacing: '0.8px' }}>
                    // IP TELEMETRY
                  </div>
                  <div style={{ fontSize: '11px', color: '#dedede', marginTop: '4px', fontFamily: 'monospace' }}>
                    ORIGIN: 127.0.0.1 (LOOPBACK SPOOFED)
                  </div>
                  <div style={{ fontSize: '10px', color: '#FF0A1E', marginTop: '4px' }}>
                    TRACE RESULT: ENCRYPTED SINGULARITY
                  </div>
                </div>
              </div>

              {/* CENTER COLUMN: THE MAIN SUSPECT PHOTOGRAPH (REDACTED) */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  zIndex: 4,
                }}
              >
                {/* Polarized Surveillance Frame */}
                <div
                  style={{
                    position: 'relative',
                    width: '240px',
                    background: '#e0e0e4',
                    padding: '12px 12px 30px 12px',
                    boxShadow: '0 12px 32px rgba(0,0,0,0.85)',
                    border: '1px solid #aaa',
                    transform: 'rotate(-0.8deg)',
                  }}
                >
                  {/* Top Red Evidence Tape */}
                  <div
                    style={{
                      position: 'absolute',
                      top: '-10px',
                      left: '30%',
                      width: '80px',
                      height: '20px',
                      background: 'rgba(255, 10, 30, 0.75)',
                      transform: 'rotate(-3deg)',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.3)',
                    }}
                  />

                  {/* Center Pushpin */}
                  <div
                    style={{
                      position: 'absolute',
                      top: '-5px',
                      left: '50%',
                      transform: 'translateX(-50%)',
                      width: '12px',
                      height: '12px',
                      borderRadius: '50%',
                      background: '#FF0A1E',
                      boxShadow: '0 0 8px #FF0A1E, 0 2px 4px #000',
                      zIndex: 10,
                    }}
                  />

                  {/* Surveillance Photo Print */}
                  <div
                    style={{
                      position: 'relative',
                      width: '100%',
                      height: '240px',
                      background: '#151518',
                      overflow: 'hidden',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {/* Stylized Noir Surveillance Silhouette SVG */}
                    <svg
                      width="100%"
                      height="100%"
                      viewBox="0 0 200 240"
                      style={{ filter: 'contrast(160%) grayscale(100%) brightness(90%)' }}
                    >
                      <rect width="200" height="240" fill="#18181c" />
                      {/* Surveillance Scanlines overlay */}
                      <g opacity="0.12">
                        {Array.from({ length: 40 }).map((_, idx) => (
                          <line
                            key={idx}
                            x1="0"
                            y1={idx * 6}
                            x2="200"
                            y2={idx * 6}
                            stroke="#ffffff"
                            strokeWidth="1"
                          />
                        ))}
                      </g>

                      {/* Head & Body Silhouette with High-Contrast Noir Rim Lighting */}
                      <path
                        d="M 30,240 Q 40,170 80,165 Q 60,140 60,105 Q 60,50 100,50 Q 140,50 140,105 Q 140,140 120,165 Q 160,170 170,240 Z"
                        fill="#08080a"
                        stroke="#444450"
                        strokeWidth="2"
                      />
                      {/* Facial highlights */}
                      <ellipse cx="100" cy="108" rx="28" ry="36" fill="#1e1e24" />
                      {/* Cheekbone & nose highlight shadow */}
                      <path d="M 96,95 L 102,120 L 93,124 Z" fill="#303038" />

                      {/* Camera Overlay Details */}
                      <text x="8" y="16" fill="#666" fontSize="8" fontFamily="monospace">
                        CAM_04 // SURVEILLANCE
                      </text>
                      <text x="8" y="232" fill="#666" fontSize="8" fontFamily="monospace">
                        2026-11-19 16:44:02 UTC
                      </text>
                    </svg>

                    {/* THE REDACTION BAR ACROSS THE EYES */}
                    <div
                      style={{
                        position: 'absolute',
                        top: '42%',
                        left: '-5%',
                        width: '110%',
                        height: '32px',
                        background: '#000000',
                        borderTop: '1px solid #333',
                        borderBottom: '1px solid #333',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.9)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 5,
                        transform: 'rotate(-1.5deg)',
                      }}
                    >
                      <span
                        style={{
                          color: '#FFFFFF',
                          fontSize: '11px',
                          fontWeight: 700,
                          letterSpacing: '2.5px',
                          fontFamily: '"IBM Plex Mono", monospace',
                        }}
                      >
                        [IDENTITY REDACTED]
                      </span>
                    </div>
                  </div>

                  {/* Photo Label (Handwritten / Stencil Style) */}
                  <div
                    style={{
                      marginTop: '10px',
                      textAlign: 'center',
                      color: '#111',
                      fontSize: '12px',
                      fontWeight: 700,
                      letterSpacing: '1px',
                    }}
                  >
                    EXHIBIT A: SUSPECT "NEX"
                  </div>
                </div>
              </div>

              {/* RIGHT COLUMN: Case Classification Dossier & Fingerprint */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', zIndex: 4 }}>
                {/* Interpol Dossier Card */}
                <div
                  style={{
                    background: '#14141c',
                    border: '1px solid #2a2a3a',
                    padding: '14px',
                    boxShadow: '4px 4px 12px rgba(0,0,0,0.5)',
                    transform: 'rotate(2deg)',
                  }}
                >
                  <div
                    style={{
                      width: '10px',
                      height: '10px',
                      borderRadius: '50%',
                      background: '#FF0A1E',
                      boxShadow: '0 0 6px #FF0A1E',
                      margin: '0 auto 8px auto',
                    }}
                  />
                  <div style={{ color: '#FF0A1E', fontSize: '10px', fontWeight: 700, letterSpacing: '1px' }}>
                    // CLASSIFIED DOSSIER
                  </div>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#dedede', marginTop: '4px' }}>
                    SYNDICATE: ARIA CELL
                  </div>
                  <div style={{ fontSize: '10.5px', color: '#999', marginTop: '6px', lineHeight: '1.4' }}>
                    THREAT PROFILE: Advanced Persistent Threat (APT). Capable of autonomous multi-agent cyber warfare.
                  </div>
                  <div
                    style={{
                      marginTop: '10px',
                      padding: '4px',
                      border: '1px solid #FF0A1E',
                      color: '#FF0A1E',
                      fontSize: '9px',
                      textAlign: 'center',
                      fontWeight: 700,
                    }}
                  >
                    WARRANT ISSUED // NO BAIL
                  </div>
                </div>

                {/* Fingerprint / Forensic Item */}
                <div
                  style={{
                    background: '#101016',
                    border: '1px solid #20202e',
                    padding: '12px',
                    boxShadow: '4px 4px 12px rgba(0,0,0,0.5)',
                    transform: 'rotate(-1deg)',
                  }}
                >
                  <div style={{ color: '#888', fontSize: '9.5px', letterSpacing: '1px' }}>
                    // BIOMETRIC EVIDENCE
                  </div>
                  <div style={{ fontSize: '11px', color: '#FF0A1E', marginTop: '4px', fontWeight: 700 }}>
                    BIOMETRICS: ENCRYPTED / CORRUPTED
                  </div>
                  <div style={{ fontSize: '9.5px', color: '#666', marginTop: '2px' }}>
                    Physical fingerprints wiped from every state database.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Global CSS for Animations */}
      <style>{`
        @keyframes crtLineBloom {
          0% {
            width: 0%;
            height: 2px;
            opacity: 1;
          }
          40% {
            width: 100%;
            height: 2px;
            opacity: 1;
          }
          70% {
            width: 100%;
            height: 40%;
            opacity: 0.95;
          }
          100% {
            width: 100%;
            height: 100%;
            opacity: 0;
          }
        }

        @keyframes screenFlicker {
          0% { opacity: 0.8; }
          50% { opacity: 1; }
          100% { opacity: 0.95; }
        }

        @keyframes blinkRec {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.15; }
        }

        @keyframes marqueeTicker {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-50%); }
        }
      `}</style>
    </div>
  );
}
