import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface GridStage3DProps {
  onComplete?: () => void;
}

export default function GridStage3D({ onComplete }: GridStage3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // --- Scene, Camera, Renderer ---
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050505);

    const fov = 50;
    const camera = new THREE.PerspectiveCamera(
      fov,
      window.innerWidth / window.innerHeight,
      0.1,
      2000
    );
    // Camera positioned with deliberate 3D slant perspective initially
    let currentBaseCamY = -80;
    let currentBaseCamZ = 550;
    let targetBaseCamY = -80;
    let targetBaseCamZ = 550;
    camera.position.set(0, currentBaseCamY, currentBaseCamZ);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    container.appendChild(renderer.domElement);

    // --- 3D Grid Parameters (Ultra-Fine Micro Grid) ---
    const cellSize = 12; // Ultra-fine cell size (reduced from 20)
    const gap = 2.0;     // Hairline gap
    const step = cellSize + gap;

    // Calculate grid dimensions to cover viewport at z=0 with perspective padding
    const vFovRad = (fov * Math.PI) / 180;
    const visibleHeightAtZero = 2 * Math.tan(vFovRad / 2) * 600;
    const visibleWidthAtZero = visibleHeightAtZero * (window.innerWidth / window.innerHeight);

    const cols = Math.ceil(visibleWidthAtZero / step) + 6;
    const rows = Math.ceil(visibleHeightAtZero / step) + 6;
    const totalCount = cols * rows;

    const startX = -((cols - 1) * step) / 2;
    const startY = ((rows - 1) * step) / 2;

    // --- High-Contrast Cyber Glitch Pairs (Strict: Pure Stark Red & White Only) ---
    // All blues, cobalts, greens, yellows, and magentas purged.
    interface GlitchColorPair {
      primary: [number, number, number];
      inverted: [number, number, number];
    }

    const GLITCH_PAIRS: GlitchColorPair[] = [
      {
        primary: [1.0, 0.04, 0.12],  // Pure Stark Crimson / Red
        inverted: [1.0, 1.0, 1.0],   // Stark White Overdrive
      },
      {
        primary: [1.0, 1.0, 1.0],    // Stark White Overdrive
        inverted: [1.0, 0.04, 0.12],  // Pure Stark Crimson / Red
      },
      {
        primary: [0.92, 0.02, 0.08], // Deep Blood Red
        inverted: [1.0, 1.0, 1.0],   // Stark White Overdrive
      },
      {
        primary: [1.0, 0.04, 0.12],  // Pure Stark Crimson / Red
        inverted: [0.15, 0.15, 0.18], // Obsidian Negative Smoke
      },
      {
        primary: [1.0, 1.0, 1.0],    // Stark White Overdrive
        inverted: [0.92, 0.02, 0.08], // Deep Blood Red
      },
    ];

    // --- Geometry & Custom Shader ---
    const quadGeo = new THREE.PlaneGeometry(cellSize, cellSize);

    const vertexShader = `
      attribute float aIntensity;
      attribute float aElevation;
      attribute vec3 aColor;
      attribute float aGlitch;
      attribute float aAngle;
      attribute float aWeld;
      varying vec2 vUv;
      varying float vIntensity;
      varying vec3 vColor;
      varying float vGlitch;
      varying float vWeld;

      void main() {
        vUv = uv;
        vIntensity = aIntensity;
        vColor = aColor;
        vGlitch = aGlitch;
        vWeld = aWeld;
        vec3 transformed = position;
        
        // Directional kinetic rotor: 2D rotation with bouncy spring
        float cA = cos(aAngle);
        float sA = sin(aAngle);
        mat2 rot = mat2(cA, -sA, sA, cA);
        transformed.xy = rot * transformed.xy;

        // Physically scale up activated & welded cells (welding expands to eliminate the 2px gap)
        float scaleFactor = 1.0 + aIntensity * 0.38 + aWeld * 0.18;
        transformed.xy *= scaleFactor;

        // 3D Physical Depth: Subtle Z-lift scaled to ultra-fine grid
        transformed.z += aElevation * 14.0;

        vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(transformed, 1.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `;

    const fragmentShader = `
      uniform float uAmbientAlpha;
      varying vec2 vUv;
      varying float vIntensity;
      varying vec3 vColor;
      varying float vGlitch;
      varying float vWeld;

      void main() {
        // Thicker, bolder border lines when activated or welded
        float effIntensity = max(vIntensity, vWeld);
        float borderThickness = mix(0.10, 0.18, effIntensity);
        float borderDist = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
        float isBorder = step(borderDist, borderThickness);

        // Ambient base scales with uAmbientAlpha (fades to 0.0 after transition)
        float borderAlpha = mix(uAmbientAlpha, 0.98, effIntensity);
        float fillAlpha = mix(0.0, 0.40, max(vIntensity * 0.22, vWeld * 0.45));
        float wireAlpha = mix(fillAlpha, borderAlpha, isBorder);

        // Solid fill-in during glitch or extreme weld heat
        float alpha = mix(wireAlpha, 1.0, max(vGlitch, vWeld * 0.7));
        if (vGlitch > 0.01) {
          alpha = min(1.0, vIntensity * 1.5);
        }

        // When cell is unactivated, ensure it strictly follows ambient alpha
        if (effIntensity < 0.001 && vGlitch < 0.001) {
          alpha = uAmbientAlpha * isBorder;
        }

        // Thermal weld seam glow: Crimson Red to blinding Stark White
        vec3 thermalColor = mix(vec3(1.0, 0.04, 0.12), vec3(1.0, 1.0, 1.0), vWeld * vWeld);
        vec3 finalColor = mix(vColor, thermalColor, min(1.0, vWeld * 1.2));

        gl_FragColor = vec4(finalColor, alpha);
      }
    `;

    const customMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uAmbientAlpha: { value: 0.03 },
      },
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });

    const instancedMesh = new THREE.InstancedMesh(quadGeo, customMaterial, totalCount);
    instancedMesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);

    const intensityArray = new Float32Array(totalCount);
    const elevationArray = new Float32Array(totalCount);
    const colorArray = new Float32Array(totalCount * 3);
    const glitchArray = new Float32Array(totalCount);
    const angleArray = new Float32Array(totalCount);
    const weldArray = new Float32Array(totalCount);

    const aIntensity = new THREE.InstancedBufferAttribute(intensityArray, 1);
    const aElevation = new THREE.InstancedBufferAttribute(elevationArray, 1);
    const aColor = new THREE.InstancedBufferAttribute(colorArray, 3);
    const aGlitch = new THREE.InstancedBufferAttribute(glitchArray, 1);
    const aAngle = new THREE.InstancedBufferAttribute(angleArray, 1);
    const aWeld = new THREE.InstancedBufferAttribute(weldArray, 1);

    aIntensity.setUsage(THREE.DynamicDrawUsage);
    aElevation.setUsage(THREE.DynamicDrawUsage);
    aColor.setUsage(THREE.DynamicDrawUsage);
    aGlitch.setUsage(THREE.DynamicDrawUsage);
    aAngle.setUsage(THREE.DynamicDrawUsage);
    aWeld.setUsage(THREE.DynamicDrawUsage);

    quadGeo.setAttribute('aIntensity', aIntensity);
    quadGeo.setAttribute('aElevation', aElevation);
    quadGeo.setAttribute('aColor', aColor);
    quadGeo.setAttribute('aGlitch', aGlitch);
    quadGeo.setAttribute('aAngle', aAngle);
    quadGeo.setAttribute('aWeld', aWeld);

    // --- Cell State Management (Direction-Aware Kinetic Rotor + Spring Physics) ---
    interface CellState {
      index: number;
      col: number;
      row: number;
      pos: THREE.Vector3;
      distFromCenter: number; // Precomputed radial distance from grid center (0,0)
      intensity: number;
      elevation: number;
      angle: number;        // Current rotation angle in radians
      targetAngle: number;  // Equilibrium target angle in radians
      angularVel: number;   // Angular velocity for underdamped spring bounce
      weldHeat: number;     // Thermal weld seam level (0.0 -> 1.0)
      holdTimer: number;    // ms to remain lit before decay/glitch begins
      decayRate: number;    // randomized decay speed
      diagNorm: number;     // normalized distance from top-left for wave
      glitchStage: 'idle' | 'holding' | 'glitch_color' | 'glitch_invert' | 'decaying';
      glitchTimer: number;
      glitchColor: [number, number, number];
      glitchInvertColor: [number, number, number];
      currentColor: [number, number, number];
      isNameCell: boolean;
    }

    const cells: CellState[] = [];
    const dummy = new THREE.Object3D();

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        const x = startX + c * step;
        const y = startY - r * step;
        const z = 0;

        dummy.position.set(x, y, z);
        dummy.updateMatrix();
        instancedMesh.setMatrixAt(i, dummy.matrix);

        // Normalized diagonal distance from top-left (0.0) to bottom-right (1.0)
        const diagNorm = (c / (cols - 1) + r / (rows - 1)) * 0.5;

        cells.push({
          index: i,
          col: c,
          row: r,
          pos: new THREE.Vector3(x, y, z),
          distFromCenter: Math.hypot(x, y),
          intensity: 0,
          elevation: 0,
          angle: 0,
          targetAngle: 0,
          angularVel: 0,
          weldHeat: 0,
          holdTimer: 0,
          decayRate: 0.02,
          diagNorm,
          glitchStage: 'idle',
          glitchTimer: 0,
          glitchColor: [1.0, 1.0, 1.0],
          glitchInvertColor: [1.0, 1.0, 1.0],
          currentColor: [1.0, 1.0, 1.0],
          isNameCell: false,
        });

        intensityArray[i] = 0;
        elevationArray[i] = 0;
        angleArray[i] = 0;
        weldArray[i] = 0;
        colorArray[i * 3 + 0] = 1.0;
        colorArray[i * 3 + 1] = 1.0;
        colorArray[i * 3 + 2] = 1.0;
      }
    }

    instancedMesh.instanceMatrix.needsUpdate = true;
    aIntensity.needsUpdate = true;
    aElevation.needsUpdate = true;
    aAngle.needsUpdate = true;
    aWeld.needsUpdate = true;
    scene.add(instancedMesh);

    // --- Matrix Glyph Specifications (Top-to-Bottom Strokes) ---
    const GLYPHS: Record<string, { width: number; points: [number, number][] }> = {
      J: {
        width: 4,
        points: [
          [0, 0], [1, 0], [2, 0], [3, 0], // Top crossbar
          [2, 1], [2, 2], [2, 3], [2, 4], [2, 5], // Stem downwards
          [2, 6], [1, 6], [0, 5], [0, 4], // Bottom hook curving up
        ],
      },
      E: {
        width: 4,
        points: [
          [3, 0], [2, 0], [1, 0], [0, 0], // Top horizontal bar
          [0, 1], [0, 2],                 // Left spine
          [0, 3], [1, 3], [2, 3],         // Middle horizontal bar
          [0, 4], [0, 5],                 // Lower spine
          [0, 6], [1, 6], [2, 6], [3, 6], // Bottom horizontal bar
        ],
      },
      S: {
        width: 4,
        points: [
          [3, 0], [2, 0], [1, 0],         // Top bar
          [0, 1], [0, 2],                 // Upper hook
          [1, 3], [2, 3], [3, 3],         // Middle transition
          [3, 4], [3, 5],                 // Lower hook
          [2, 6], [1, 6], [0, 6],         // Bottom curve
        ],
      },
      W: {
        width: 5,
        points: [
          [0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [1, 5], [1, 6], // Left diagonal down
          [2, 5], [2, 4], [2, 3],                                 // Center rise
          [3, 5], [3, 6],                                         // Center right down
          [4, 4], [4, 3], [4, 2], [4, 1], [4, 0],                 // Right arm up
        ],
      },
      I: {
        width: 3,
        points: [
          [0, 0], [1, 0], [2, 0],         // Top cap
          [1, 1], [1, 2], [1, 3], [1, 4], [1, 5], // Central vertical stem
          [0, 6], [1, 6], [2, 6],         // Bottom cap
        ],
      },
      N: {
        width: 5,
        points: [
          [0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], // Left vertical stem
          [1, 1], [1, 2], [2, 3], [3, 4], [3, 5],                 // Diagonal traverse
          [4, 0], [4, 1], [4, 2], [4, 3], [4, 4], [4, 5], [4, 6], // Right vertical stem
        ],
      },
      A: {
        width: 4,
        points: [
          [1, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], // Left leg downwards
          [2, 0], [3, 1], [3, 2], [3, 3], [3, 4], [3, 5], [3, 6], // Right leg downwards
          [1, 3], [2, 3],                                         // Crossbar
        ],
      },
      K: {
        width: 4,
        points: [
          [0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], // Vertical spine downwards
          [3, 0], [2, 1], [1, 2], [1, 3],                         // Upper diagonal down to junction
          [2, 4], [3, 5], [3, 6],                                 // Lower diagonal down to foot
        ],
      },
      X: {
        width: 5,
        points: [
          [0, 0], [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [4, 6], // Diagonal 1: top-left to bottom-right
          [4, 0], [4, 1], [3, 2], [2, 3], [1, 4], [0, 5], [0, 6], // Diagonal 2: top-right to bottom-left
        ],
      },
    };

    // --- Word Sequences: JESWIN (slanted) -> AKA (normal view) -> NEX (normal view, held) ---
    interface WordLetter {
      letter: string;
      colOffset: number;
    }

    interface WordStep {
      name: 'JESWIN' | 'AKA' | 'NEX';
      totalCols: number;
      cursor1Queue: WordLetter[];
      cursor2Queue: WordLetter[];
      holdMs: number;
      tiltCameraOnDeactivate: boolean;
      isFinal: boolean;
    }

    const WORD_SEQUENCE: WordStep[] = [
      {
        name: 'JESWIN',
        totalCols: 35,
        cursor1Queue: [
          { letter: 'J', colOffset: 0 },
          { letter: 'S', colOffset: 12 },
          { letter: 'I', colOffset: 25 },
        ],
        cursor2Queue: [
          { letter: 'E', colOffset: 6 },
          { letter: 'W', colOffset: 18 },
          { letter: 'N', colOffset: 30 },
        ],
        holdMs: 650, // Snappier hold before dissolution
        tiltCameraOnDeactivate: true,
        isFinal: false,
      },
      {
        name: 'AKA',
        totalCols: 16,
        cursor1Queue: [
          { letter: 'A', colOffset: 0 },
          { letter: 'A', colOffset: 12 },
        ],
        cursor2Queue: [
          { letter: 'K', colOffset: 6 },
        ],
        holdMs: 500,
        tiltCameraOnDeactivate: false,
        isFinal: false,
      },
      {
        name: 'NEX',
        totalCols: 18,
        cursor1Queue: [
          { letter: 'N', colOffset: 0 },
          { letter: 'X', colOffset: 13 },
        ],
        cursor2Queue: [
          { letter: 'E', colOffset: 7 },
        ],
        holdMs: 450, // Cinematic beat before triggering the transition
        tiltCameraOnDeactivate: false,
        isFinal: false,
      },
    ];

    let currentWordIndex = 0;
    let wordSubStage: 'WRITING' | 'HOLDING' | 'DEACTIVATING' = 'WRITING';
    let stageTimer = 0;

    // --- Masterpiece Cinematic Transition ("Gargantua Singularity & Welded Monolith") ---
    type CinematicPhase =
      | 'IDLE'
      | 'ACT1_DISCHARGE'
      | 'ACT2_WELDING'
      | 'ACT3_CONVERGENCE'
      | 'ACT4_ANNEALING'
      | 'SETTLED';

    let cinematicPhase: CinematicPhase = 'IDLE';
    let phaseStartTime = 0;
    let camKickZ = 0;
    let hasTriggeredComplete = false;

    interface WeldingBeam {
      isVertical: boolean;
      channelIndex: number;
      startPos: number;
      targetPos: number;
      currentPos: number;
      speed: number;
      startTimeOffset: number;
      active: boolean;
      arrived: boolean;
    }

    const weldingBeams: WeldingBeam[] = [];
    const numBeams = 32;

    const halfW = ((cols - 1) * step) / 2 + 100;
    const halfH = ((rows - 1) * step) / 2 + 100;

    for (let b = 0; b < numBeams; b++) {
      const isVertical = b % 2 === 0;
      let startPos = 0;
      let channelIndex = 0;

      if (isVertical) {
        channelIndex = Math.floor(cols * 0.12 + Math.random() * (cols * 0.76));
        startPos = Math.random() > 0.5 ? -halfH : halfH;
      } else {
        channelIndex = Math.floor(rows * 0.12 + Math.random() * (rows * 0.76));
        startPos = Math.random() > 0.5 ? -halfW : halfW;
      }

      weldingBeams.push({
        isVertical,
        channelIndex,
        startPos,
        targetPos: 0,
        currentPos: startPos,
        speed: 1.25 + Math.random() * 0.45,
        startTimeOffset: Math.random() * 400,
        active: false,
        arrived: false,
      });
    }

    // --- Dual Invisible Cursors Orchestration ---
    interface CursorRuntime {
      queue: WordLetter[];
      queueIndex: number;
      pointIndex: number;
      lastStepTime: number;
      stepDelay: number;
      pauseTimer: number;
      done: boolean;
    }

    const cursor1: CursorRuntime = {
      queue: WORD_SEQUENCE[0].cursor1Queue,
      queueIndex: 0,
      pointIndex: 0,
      lastStepTime: 0,
      stepDelay: 24, // High-speed cyber typing
      pauseTimer: 0,
      done: false,
    };

    const cursor2: CursorRuntime = {
      queue: WORD_SEQUENCE[0].cursor2Queue,
      queueIndex: 0,
      pointIndex: 0,
      lastStepTime: 0,
      stepDelay: 24, // High-speed cyber typing
      pauseTimer: 0,
      done: false,
    };

    const resetCursorsForWord = (word: WordStep, nowTime: number) => {
      cursor1.queue = word.cursor1Queue;
      cursor1.queueIndex = 0;
      cursor1.pointIndex = 0;
      cursor1.lastStepTime = nowTime;
      cursor1.pauseTimer = 0;
      cursor1.done = false;

      cursor2.queue = word.cursor2Queue;
      cursor2.queueIndex = 0;
      cursor2.pointIndex = 0;
      cursor2.lastStepTime = nowTime;
      cursor2.pauseTimer = 0;
      cursor2.done = false;
    };

    // --- Intro Wave State ---
    const introStartTime = performance.now();
    const waveDuration = 1000; // Snappy diagonal wave sweep (was 1800ms)
    const waveWidth = 0.16;    // breadth of the wavefront

    // --- Predictive Pointer Tracking ---
    let rawMouseX = -1000;
    let rawMouseY = -1000;
    let targetX = -1000;
    let targetY = -1000;
    let mouseX = -1000;
    let mouseY = -1000;
    let smoothedVx = 0;
    let smoothedVy = 0;
    let lastMoveTime = 0;
    let isHovering = false;

    // 3D Plane Unprojection for Cursor
    const raycaster = new THREE.Raycaster();
    const mouseNorm = new THREE.Vector2(0, 0);
    const planeZ = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const intersectionPoint = new THREE.Vector3(-10000, -10000, 0);

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (lastMoveTime > 0) {
        const dt = Math.min(48, Math.max(1, now - lastMoveTime));
        const instantVx = (e.clientX - rawMouseX) / dt;
        const instantVy = (e.clientY - rawMouseY) / dt;
        smoothedVx += (instantVx - smoothedVx) * 0.35;
        smoothedVy += (instantVy - smoothedVy) * 0.35;
      }
      rawMouseX = e.clientX;
      rawMouseY = e.clientY;
      lastMoveTime = now;
      isHovering = true;
    };

    const onPointerLeave = () => {
      isHovering = false;
      rawMouseX = -1000;
      rawMouseY = -1000;
      targetX = -1000;
      targetY = -1000;
      smoothedVx = 0;
      smoothedVy = 0;
      mouseNorm.set(0, 0);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerleave', onPointerLeave);

    // --- Animation & Render Loop ---
    let animId: number;
    let lastFrameTime = performance.now();

    const animate = (time: number) => {
      const delta = Math.min(32, time - lastFrameTime);
      lastFrameTime = time;

      // 1. Apple-style Predictive Velocity Lead
      if (time - lastMoveTime > 16) {
        smoothedVx *= 0.85;
        smoothedVy *= 0.85;
      }

      const speed = Math.hypot(smoothedVx, smoothedVy);
      const leadTime = 60;
      const maxLead = 85;
      const leadDist = Math.min(speed * leadTime, maxLead);

      const dirX = speed > 0.001 ? smoothedVx / speed : 0;
      const dirY = speed > 0.001 ? smoothedVy / speed : 0;

      targetX = rawMouseX + dirX * leadDist;
      targetY = rawMouseY + dirY * leadDist;

      mouseX += (targetX - mouseX) * 0.16;
      mouseY += (targetY - mouseY) * 0.16;

      // Unproject predicted mouse to 3D plane at Z=0
      if (isHovering && mouseX > -100 && mouseX < window.innerWidth + 100) {
        mouseNorm.x = (mouseX / window.innerWidth) * 2 - 1;
        mouseNorm.y = -(mouseY / window.innerHeight) * 2 + 1;
        raycaster.setFromCamera(mouseNorm, camera);
        raycaster.ray.intersectPlane(planeZ, intersectionPoint);
      } else {
        intersectionPoint.set(-10000, -10000, 0);
      }

      // Current word in sequence
      const currentWord = WORD_SEQUENCE[currentWordIndex];

      // Camera smooth auto-tilt towards target base perspective (slanted -> straight-on normal view)
      currentBaseCamY += (targetBaseCamY - currentBaseCamY) * 0.045;
      currentBaseCamZ += (targetBaseCamZ - currentBaseCamZ) * 0.045;

      const isWritingNEX = currentWord && currentWord.name === 'NEX';
      if (isWritingNEX) {
        // Enforce straight-on target perspective for NEX directly towards audience
        targetBaseCamY = 0;
        targetBaseCamZ = 600;
        if (Math.abs(currentBaseCamY) < 0.2) currentBaseCamY = 0;
      }

      // Camera subtle 3D parallax tilt (only when hovering and within viewport bounds)
      const isMouseActive = isHovering && Math.abs(mouseNorm.x) <= 1.0 && Math.abs(mouseNorm.y) <= 1.0;
      
      // When displaying NEX or running cinematic transition, dampen parallax so canvas is squarely straight towards audience
      const isInTransition = cinematicPhase !== 'IDLE' && cinematicPhase !== 'SETTLED';
      const parallaxFactor = (isWritingNEX || isInTransition) ? 0.15 : 1.0;
      const targetCamX = isMouseActive ? mouseNorm.x * 14 * parallaxFactor : 0;
      const targetCamY = currentBaseCamY + (isMouseActive ? mouseNorm.y * 10 * parallaxFactor : 0);
      const targetCamZ = currentBaseCamZ + camKickZ;

      camera.position.x += (targetCamX - camera.position.x) * 0.05;
      camera.position.y += (targetCamY - camera.position.y) * 0.05;
      camera.position.z += (targetCamZ - camera.position.z) * 0.06;
      camera.lookAt(0, 0, 0);

      // 2. Intro Wave Calculation
      const elapsedIntro = time - introStartTime;
      const introProgress = elapsedIntro / waveDuration; // 0.0 -> 1.0+
      const waveActive = introProgress < 1.4;

      // 3. Dual Invisible Cursors Orchestration (JESWIN -> Auto-Tilt -> AKA -> NEX)
      const writingStartTime = introStartTime + 1750;

      if (time >= writingStartTime && currentWord) {
        if (wordSubStage === 'WRITING') {
          const wordStartCol = Math.max(2, Math.floor((cols - currentWord.totalCols) / 2));
          const wordStartRow = Math.max(2, Math.floor((rows - 7) / 2));

          // Cursor 1 step (top-to-bottom)
          if (!cursor1.done && cursor1.queueIndex < cursor1.queue.length) {
            if (cursor1.pauseTimer > 0) {
              cursor1.pauseTimer -= delta;
            } else if (time - cursor1.lastStepTime >= cursor1.stepDelay) {
              cursor1.lastStepTime = time;
              const item = cursor1.queue[cursor1.queueIndex];
              const glyph = GLYPHS[item.letter];
              if (glyph && cursor1.pointIndex < glyph.points.length) {
                const pt = glyph.points[cursor1.pointIndex];
                const c = wordStartCol + item.colOffset + pt[0];
                const r = wordStartRow + pt[1];

                if (c >= 0 && c < cols && r >= 0 && r < rows) {
                  const cell = cells[r * cols + c];
                  if (cell) {
                    cell.isNameCell = true;
                    cell.intensity = 1.0;
                    cell.elevation = 1.0;
                    cell.currentColor = [1.0, 1.0, 1.0];
                    cell.glitchStage = 'idle';
                    cell.targetAngle = Math.PI / 2; // Snappy clockwise turn with bouncy spring settle
                  }
                }

                cursor1.pointIndex++;
                if (cursor1.pointIndex >= glyph.points.length) {
                  cursor1.queueIndex++;
                  cursor1.pointIndex = 0;
                  cursor1.pauseTimer = 45; // Snappy breath before moving to next letter
                  if (cursor1.queueIndex >= cursor1.queue.length) {
                    cursor1.done = true;
                  }
                }
              } else {
                cursor1.done = true;
              }
            }
          }

          // Cursor 2 step (top-to-bottom)
          if (!cursor2.done && cursor2.queueIndex < cursor2.queue.length) {
            if (cursor2.pauseTimer > 0) {
              cursor2.pauseTimer -= delta;
            } else if (time - cursor2.lastStepTime >= cursor2.stepDelay) {
              cursor2.lastStepTime = time;
              const item = cursor2.queue[cursor2.queueIndex];
              const glyph = GLYPHS[item.letter];
              if (glyph && cursor2.pointIndex < glyph.points.length) {
                const pt = glyph.points[cursor2.pointIndex];
                const c = wordStartCol + item.colOffset + pt[0];
                const r = wordStartRow + pt[1];

                if (c >= 0 && c < cols && r >= 0 && r < rows) {
                  const cell = cells[r * cols + c];
                  if (cell) {
                    cell.isNameCell = true;
                    cell.intensity = 1.0;
                    cell.elevation = 1.0;
                    cell.currentColor = [1.0, 1.0, 1.0];
                    cell.glitchStage = 'idle';
                    cell.targetAngle = Math.PI / 2; // Snappy clockwise turn with bouncy spring settle
                  }
                }

                cursor2.pointIndex++;
                if (cursor2.pointIndex >= glyph.points.length) {
                  cursor2.queueIndex++;
                  cursor2.pointIndex = 0;
                  cursor2.pauseTimer = 45; // Snappy breath before moving to next letter
                  if (cursor2.queueIndex >= cursor2.queue.length) {
                    cursor2.done = true;
                  }
                }
              } else {
                cursor2.done = true;
              }
            }
          }

          // When both cursors finish writing the current word
          if (cursor1.done && cursor2.done) {
            wordSubStage = 'HOLDING';
            stageTimer = time;
          }
        } else if (wordSubStage === 'HOLDING') {
          if (!currentWord.isFinal) {
            if (time - stageTimer >= currentWord.holdMs) {
              if (currentWord.name === 'NEX') {
                // Trigger the Nolan-level masterpiece transition!
                cinematicPhase = 'ACT1_DISCHARGE';
                phaseStartTime = time;
                wordSubStage = 'DEACTIVATING';
                stageTimer = time;
              } else {
                // Normal word deactivation for JESWIN, AKA
                for (let j = 0; j < totalCount; j++) {
                  const cCell = cells[j];
                  if (cCell.isNameCell) {
                    cCell.isNameCell = false; // Release hold
                    cCell.glitchStage = 'holding';
                    cCell.targetAngle = 0;    // Unwinds counter-clockwise with bouncy spring back to 0
                    // Faster staggered hold and solid glitch dissolution
                    cCell.holdTimer = 40 + Math.random() * 320;
                    cCell.decayRate = 0.045 + Math.random() * 0.055;
                  }
                }

                // After JESWIN, automatically bring the canvas to normal straight-on view without mouse interaction
                if (currentWord.tiltCameraOnDeactivate) {
                  targetBaseCamY = 0;
                  targetBaseCamZ = 600;
                }

                wordSubStage = 'DEACTIVATING';
                stageTimer = time;
              }
            }
          }
        } else if (wordSubStage === 'DEACTIVATING') {
          if (currentWord.name !== 'NEX') {
            // Allow cells to glitch out and camera to glide smoothly to normal view (~700ms)
            if (time - stageTimer >= 700) {
              currentWordIndex++;
              if (currentWordIndex < WORD_SEQUENCE.length) {
                const nextWord = WORD_SEQUENCE[currentWordIndex];
                if (nextWord.name === 'NEX') {
                  targetBaseCamY = 0;
                  targetBaseCamZ = 600;
                }
                resetCursorsForWord(nextWord, time);
                wordSubStage = 'WRITING';
              }
            }
          }
        }
      }

      // --- Act II: Relativistic Welding Beams Pre-Pass ---
      if (cinematicPhase === 'ACT2_WELDING') {
        const elapsed2 = time - phaseStartTime;
        let allArrived = true;

        for (let b = 0; b < weldingBeams.length; b++) {
          const beam = weldingBeams[b];
          if (elapsed2 >= beam.startTimeOffset && !beam.arrived) {
            beam.active = true;
            const dir = Math.sign(beam.targetPos - beam.startPos);
            beam.currentPos += dir * beam.speed * delta * 2.5;

            if ((dir > 0 && beam.currentPos >= beam.targetPos) || (dir < 0 && beam.currentPos <= beam.targetPos)) {
              beam.currentPos = beam.targetPos;
              beam.arrived = true;
            } else {
              allArrived = false;
            }

            // Weld the grid cells along this seam
            if (beam.isVertical) {
              const c = beam.channelIndex;
              for (let r = 0; r < rows; r++) {
                const cellY = startY - r * step;
                const hasPassed = (dir > 0 && cellY <= beam.currentPos) || (dir < 0 && cellY >= beam.currentPos);
                const isNearHead = Math.abs(cellY - beam.currentPos) < step * 2.5;

                if (hasPassed || isNearHead) {
                  const idx1 = r * cols + c;
                  const idx2 = r * cols + Math.min(cols - 1, c + 1);
                  if (cells[idx1]) {
                    cells[idx1].weldHeat = Math.min(1.0, cells[idx1].weldHeat + 0.35);
                    cells[idx1].intensity = Math.max(cells[idx1].intensity, isNearHead ? 1.0 : cells[idx1].weldHeat);
                    cells[idx1].elevation = Math.max(cells[idx1].elevation, isNearHead ? 0.9 : cells[idx1].weldHeat * 0.6);
                  }
                  if (cells[idx2]) {
                    cells[idx2].weldHeat = Math.min(1.0, cells[idx2].weldHeat + 0.35);
                    cells[idx2].intensity = Math.max(cells[idx2].intensity, isNearHead ? 1.0 : cells[idx2].weldHeat);
                    cells[idx2].elevation = Math.max(cells[idx2].elevation, isNearHead ? 0.9 : cells[idx2].weldHeat * 0.6);
                  }
                }
              }
            } else {
              const r = beam.channelIndex;
              for (let c = 0; c < cols; c++) {
                const cellX = startX + c * step;
                const hasPassed = (dir > 0 && cellX <= beam.currentPos) || (dir < 0 && cellX >= beam.currentPos);
                const isNearHead = Math.abs(cellX - beam.currentPos) < step * 2.5;

                if (hasPassed || isNearHead) {
                  const idx1 = r * cols + c;
                  const idx2 = Math.min(rows - 1, r + 1) * cols + c;
                  if (cells[idx1]) {
                    cells[idx1].weldHeat = Math.min(1.0, cells[idx1].weldHeat + 0.35);
                    cells[idx1].intensity = Math.max(cells[idx1].intensity, isNearHead ? 1.0 : cells[idx1].weldHeat);
                    cells[idx1].elevation = Math.max(cells[idx1].elevation, isNearHead ? 0.9 : cells[idx1].weldHeat * 0.6);
                  }
                  if (cells[idx2]) {
                    cells[idx2].weldHeat = Math.min(1.0, cells[idx2].weldHeat + 0.35);
                    cells[idx2].intensity = Math.max(cells[idx2].intensity, isNearHead ? 1.0 : cells[idx2].weldHeat);
                    cells[idx2].elevation = Math.max(cells[idx2].elevation, isNearHead ? 0.9 : cells[idx2].weldHeat * 0.6);
                  }
                }
              }
            }
          } else if (!beam.arrived) {
            allArrived = false;
          }
        }

        if (allArrived || elapsed2 >= 850) {
          cinematicPhase = 'ACT3_CONVERGENCE';
          phaseStartTime = time;
        }
      } else if (cinematicPhase === 'ACT3_CONVERGENCE') {
        const elapsed3 = time - phaseStartTime;
        // Core Detonation Flash at (0, 0)
        for (let i = 0; i < totalCount; i++) {
          const cell = cells[i];
          if (cell.distFromCenter < 160) {
            const coreProx = 1.0 - cell.distFromCenter / 160;
            cell.intensity = 1.4 + coreProx * 0.4;
            cell.elevation = 1.2 + coreProx * 0.4;
            cell.weldHeat = 1.0;
            cell.currentColor = [1.0, 1.0, 1.0];
            cell.glitchStage = 'glitch_color';
            cell.glitchTimer = 60;
          }
        }

        camKickZ = 22.0;
        camera.fov = fov + 2.5;
        camera.updateProjectionMatrix();

        if (elapsed3 >= 120) {
          cinematicPhase = 'ACT4_ANNEALING';
          phaseStartTime = time;
        }
      }

      // Pre-calculate Act 1 & Act 4 wave properties
      const isAct1 = cinematicPhase === 'ACT1_DISCHARGE';
      const elapsed1 = isAct1 ? time - phaseStartTime : 0;
      const act1Radius = elapsed1 * 1.55;
      const act1Breadth = 80;

      const isAct4 = cinematicPhase === 'ACT4_ANNEALING';
      const elapsed4 = isAct4 ? time - phaseStartTime : 0;
      const secWaveRadius = elapsed4 * 2.2;
      const secWaveBreadth = 100;

      // Tight, controlled proximity radius in 3D world units (reduced hovering spread)
      const cursorRadius = 42 + Math.min(speed * 8, 16);

      // 4. Update Individual Cells with Staggered Random Decay & Inversion Glitch
      for (let i = 0; i < totalCount; i++) {
        const cell = cells[i];

        // Trigger A: Intro Wave (Top-Left to Bottom-Right)
        if (waveActive && !cell.isNameCell) {
          const waveDist = Math.abs(cell.diagNorm - introProgress * 1.15);
          if (waveDist < waveWidth) {
            const waveStrength = 1.0 - waveDist / waveWidth;
            if (waveStrength > cell.intensity) {
              cell.intensity = waveStrength;
              cell.elevation = waveStrength;
              cell.targetAngle = Math.PI / 2; // Wave spins tiles clockwise
              cell.currentColor = [1.0, 1.0, 1.0]; // Bright white when wave strikes
              cell.glitchStage = 'holding';
              // Staggered random hold & decay
              cell.holdTimer = 180 + Math.random() * 750;
              cell.decayRate = 0.018 + Math.random() * 0.045;
            }
          }
        }

        // Trigger B: Cursor Proximity in 3D (only active during initial stages, disabled after settling into blank canvas)
        if (isHovering && cinematicPhase === 'IDLE') {
          const dx = cell.pos.x - intersectionPoint.x;
          const dy = cell.pos.y - intersectionPoint.y;
          const dist = Math.hypot(dx, dy);

          if (dist < cursorRadius) {
            const prox = 1.0 - dist / cursorRadius;
            const targetCellIntensity = Math.min(0.85, prox * 1.05);
            if (targetCellIntensity > cell.intensity) {
              cell.intensity = targetCellIntensity;
              cell.elevation = targetCellIntensity;
              if (!cell.isNameCell) {
                cell.currentColor = [1.0, 1.0, 1.0]; // Bright white on hover
                cell.glitchStage = 'holding';
                cell.holdTimer = 100 + Math.random() * 450;
                cell.decayRate = 0.022 + Math.random() * 0.045;

                // 2D Angular Torque: cross product of velocity and relative offset
                const tau = smoothedVx * dy - smoothedVy * dx;
                const spinSign = Math.abs(tau) > 0.001 ? Math.sign(tau) : 1;
                const extraSpin = Math.min(Math.PI / 2, speed * 0.08);

                // Spin clockwise / counter-clockwise relative to cursor entry direction
                cell.targetAngle = (Math.PI / 2 + extraSpin) * spinSign;
              }
            }
          }
        }

        // Act 1: Singularity Discharge Wave
        if (isAct1) {
          const distToWave = Math.abs(cell.distFromCenter - act1Radius);
          if (distToWave < act1Breadth) {
            const waveImpulse = 1.0 - distToWave / act1Breadth;
            if (cell.isNameCell) {
              cell.isNameCell = false; // Release NEX letter binding
              cell.glitchStage = 'glitch_color';
              cell.glitchTimer = 60 + Math.random() * 50;
              cell.angularVel = (Math.random() > 0.5 ? 1 : -1) * 0.38;
              cell.targetAngle = (Math.random() > 0.5 ? Math.PI : -Math.PI);
            }
            cell.intensity = Math.max(cell.intensity, waveImpulse);
            cell.elevation = Math.max(cell.elevation, waveImpulse * 1.35);
            cell.currentColor = [1.0, 1.0, 1.0];
          }
        }

        // Act 4: Annealing Shockwave
        if (isAct4) {
          const distToSec = Math.abs(cell.distFromCenter - secWaveRadius);
          if (distToSec < secWaveBreadth) {
            const secImpulse = 1.0 - distToSec / secWaveBreadth;
            cell.intensity = Math.max(cell.intensity, secImpulse * 0.95);
            cell.elevation = Math.max(cell.elevation, secImpulse * 0.7);
          }
          if (cell.distFromCenter < secWaveRadius) {
            cell.angularVel *= 0.12;
            cell.targetAngle = 0;
            cell.angle *= 0.75;
            cell.weldHeat = Math.max(0, cell.weldHeat - 0.022);
            cell.intensity = Math.max(0, cell.intensity - 0.025);
            cell.elevation = Math.max(0, cell.elevation - 0.025);
          }
        }

        // Handle Name Cells vs Background Cells
        if (cell.isNameCell) {
          // Living quantum shimmer for active name cells
          const shimmer = Math.sin(time * 0.003 + cell.col * 0.25) * 0.035;
          cell.intensity = Math.max(cell.intensity, 0.94 + shimmer);
          cell.elevation = Math.max(cell.elevation, 0.92);
          cell.currentColor = [1.0, 1.0, 1.0];
          cell.glitchStage = 'idle';
        } else {
          // Handle Asynchronous Staggered Decay + Chromatic Inversion Glitch (Red & White Only)
          if (cell.glitchStage === 'holding') {
            cell.holdTimer -= delta;
            if (cell.holdTimer <= 0) {
              // Unwind counter-clockwise with bouncy spring back to zero
              cell.targetAngle = 0;

              // Stage 1: Assign a random high-contrast color (Crimson / White)
              const pair = GLITCH_PAIRS[Math.floor(Math.random() * GLITCH_PAIRS.length)];
              cell.glitchColor = [pair.primary[0], pair.primary[1], pair.primary[2]];
              cell.glitchInvertColor = [pair.inverted[0], pair.inverted[1], pair.inverted[2]];
              cell.currentColor = [pair.primary[0], pair.primary[1], pair.primary[2]];
              cell.glitchTimer = 50 + Math.random() * 60; // 50ms-110ms color twitch
              cell.glitchStage = 'glitch_color';
            }
          } else if (cell.glitchStage === 'glitch_color') {
            cell.glitchTimer -= delta;
            if (cell.glitchTimer <= 0) {
              // Stage 2: Snap to inverted counterpart
              cell.currentColor = [
                cell.glitchInvertColor[0],
                cell.glitchInvertColor[1],
                cell.glitchInvertColor[2],
              ];
              cell.glitchTimer = 40 + Math.random() * 50; // 40ms-90ms inverted negative flash
              cell.glitchStage = 'glitch_invert';
            }
          } else if (cell.glitchStage === 'glitch_invert') {
            cell.glitchTimer -= delta;
            if (cell.glitchTimer <= 0) {
              // Stage 3: Begin settling down
              cell.glitchStage = 'decaying';
            }
          } else if (cell.glitchStage === 'decaying') {
            // Smoothly extinguish intensity & elevation
            cell.intensity = Math.max(0, cell.intensity - cell.decayRate);
            cell.elevation = Math.max(0, cell.elevation - cell.decayRate);
            cell.targetAngle = 0;

            // Neutralize color back to monochromatic white as it settles
            cell.currentColor[0] += (1.0 - cell.currentColor[0]) * 0.2;
            cell.currentColor[1] += (1.0 - cell.currentColor[1]) * 0.2;
            cell.currentColor[2] += (1.0 - cell.currentColor[2]) * 0.2;

            if (cell.intensity <= 0) {
              cell.glitchStage = 'idle';
              cell.currentColor = [1.0, 1.0, 1.0];
            }
          }
        }

        // 5. Update Spring Physics for Bouncy Kinetic Rotation (Underdamped Harmonic Oscillator)
        const displacement = cell.targetAngle - cell.angle;
        cell.angularVel = (cell.angularVel + displacement * 0.22) * 0.76;
        cell.angle += cell.angularVel;
        angleArray[i] = cell.angle;

        weldArray[i] = cell.weldHeat;
        intensityArray[i] = cell.intensity;
        elevationArray[i] = cell.elevation;
        colorArray[i * 3 + 0] = cell.currentColor[0];
        colorArray[i * 3 + 1] = cell.currentColor[1];
        colorArray[i * 3 + 2] = cell.currentColor[2];

        // 100% Solid fill during glitch phase
        let isGlitch = 0;
        if (cell.glitchStage === 'glitch_color' || cell.glitchStage === 'glitch_invert') {
          isGlitch = 1.0;
        } else if (cell.glitchStage === 'decaying') {
          isGlitch = Math.min(1.0, cell.intensity * 1.5);
        }
        glitchArray[i] = isGlitch;
      }

      // Act 1 completion check
      if (isAct1 && elapsed1 >= 750) {
        cinematicPhase = 'ACT2_WELDING';
        phaseStartTime = time;
      }

      // Act 4 completion & camera restore
      if (isAct4) {
        camKickZ += (0 - camKickZ) * 0.08;
        camera.fov += (fov - camera.fov) * 0.08;
        camera.updateProjectionMatrix();

        // Smoothly fade the ambient grid lines down to zero as the annealing wave sweeps through
        const fadeProgress = Math.min(1.0, elapsed4 / 950);
        customMaterial.uniforms.uAmbientAlpha.value = Math.max(0, 0.03 * (1.0 - fadeProgress));

        if (elapsed4 >= 1100) {
          cinematicPhase = 'SETTLED';
          customMaterial.uniforms.uAmbientAlpha.value = 0.0;
          for (let j = 0; j < totalCount; j++) {
            cells[j].angle = 0;
            cells[j].targetAngle = 0;
            cells[j].angularVel = 0;
            cells[j].weldHeat = 0;
            cells[j].intensity = 0;
            cells[j].elevation = 0;
            cells[j].glitchStage = 'idle';
            cells[j].currentColor = [1.0, 1.0, 1.0];
          }
          camKickZ = 0;
          camera.fov = fov;
          camera.updateProjectionMatrix();

          if (!hasTriggeredComplete) {
            hasTriggeredComplete = true;
            onCompleteRef.current?.();
          }
        }
      } else if (cinematicPhase === 'SETTLED') {
        // Enforce 100% clean blank slate (zero grid lines, pure obsidian void)
        customMaterial.uniforms.uAmbientAlpha.value = 0.0;
      }

      aIntensity.needsUpdate = true;
      aElevation.needsUpdate = true;
      aColor.needsUpdate = true;
      aGlitch.needsUpdate = true;
      aAngle.needsUpdate = true;
      aWeld.needsUpdate = true;

      renderer.render(scene, camera);
      animId = requestAnimationFrame(animate);
    };

    animId = requestAnimationFrame(animate);

    // --- Resize Handling ---
    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      renderer.dispose();
      quadGeo.dispose();
      customMaterial.dispose();
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        zIndex: 0,
        overflow: 'hidden',
        background: '#050505',
      }}
    />
  );
}
