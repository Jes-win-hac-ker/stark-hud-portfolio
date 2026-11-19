import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function GridStage3D() {
  const mountRef = useRef<HTMLDivElement | null>(null);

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
    // Camera positioned with slight angle to accentuate 3D depth
    camera.position.set(0, 0, 600);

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

    // --- High-Contrast Cyber Glitch Pairs (Strict: Red, Cobalt, White Only) ---
    // Zero pink, zero magenta, zero green, zero yellow. Pure Stark Crimson, Cobalt, and White.
    interface GlitchColorPair {
      primary: [number, number, number];
      inverted: [number, number, number];
    }

    const GLITCH_PAIRS: GlitchColorPair[] = [
      {
        primary: [1.0, 0.04, 0.12],  // Pure Stark Crimson / Red
        inverted: [0.06, 0.35, 1.0],  // Electric Cobalt
      },
      {
        primary: [0.06, 0.35, 1.0],  // Electric Cobalt
        inverted: [1.0, 0.04, 0.12],  // Pure Stark Crimson / Red
      },
      {
        primary: [1.0, 1.0, 1.0],    // Stark White Overdrive
        inverted: [0.06, 0.35, 1.0], // Electric Cobalt
      },
      {
        primary: [1.0, 0.04, 0.12],  // Pure Stark Crimson / Red
        inverted: [1.0, 1.0, 1.0],   // Stark White Overdrive
      },
      {
        primary: [0.06, 0.35, 1.0],  // Electric Cobalt
        inverted: [1.0, 1.0, 1.0],   // Stark White Overdrive
      },
      {
        primary: [0.92, 0.02, 0.08], // Deep Blood Red
        inverted: [0.06, 0.35, 1.0], // Electric Cobalt
      },
    ];

    // --- Geometry & Custom Shader ---
    const quadGeo = new THREE.PlaneGeometry(cellSize, cellSize);

    const vertexShader = `
      attribute float aIntensity;
      attribute float aElevation;
      attribute vec3 aColor;
      attribute float aGlitch;
      varying vec2 vUv;
      varying float vIntensity;
      varying vec3 vColor;
      varying float vGlitch;

      void main() {
        vUv = uv;
        vIntensity = aIntensity;
        vColor = aColor;
        vGlitch = aGlitch;
        vec3 transformed = position;
        
        // 3D Physical Depth: Subtle Z-lift scaled to ultra-fine grid
        transformed.z += aElevation * 12.0;

        vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(transformed, 1.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `;

    const fragmentShader = `
      varying vec2 vUv;
      varying float vIntensity;
      varying vec3 vColor;
      varying float vGlitch;

      void main() {
        // Hairline rectangular border scaled to fine cells
        float borderDist = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
        float isBorder = step(borderDist, 0.11);

        // Ambient base is very faint (0.03), scaling up to 0.95 when active
        float borderAlpha = mix(0.03, 0.95, vIntensity);
        float fillAlpha = mix(0.0, 0.22, vIntensity);
        float wireAlpha = mix(fillAlpha, borderAlpha, isBorder);

        // Solid fill-in during glitch: entire tile fills 100% opaque
        float alpha = mix(wireAlpha, 1.0, vGlitch);
        if (vGlitch > 0.01) {
          alpha = min(1.0, vIntensity * 1.5);
        }

        gl_FragColor = vec4(vColor, alpha);
      }
    `;

    const customMaterial = new THREE.ShaderMaterial({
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

    const aIntensity = new THREE.InstancedBufferAttribute(intensityArray, 1);
    const aElevation = new THREE.InstancedBufferAttribute(elevationArray, 1);
    const aColor = new THREE.InstancedBufferAttribute(colorArray, 3);
    const aGlitch = new THREE.InstancedBufferAttribute(glitchArray, 1);

    aIntensity.setUsage(THREE.DynamicDrawUsage);
    aElevation.setUsage(THREE.DynamicDrawUsage);
    aColor.setUsage(THREE.DynamicDrawUsage);
    aGlitch.setUsage(THREE.DynamicDrawUsage);

    quadGeo.setAttribute('aIntensity', aIntensity);
    quadGeo.setAttribute('aElevation', aElevation);
    quadGeo.setAttribute('aColor', aColor);
    quadGeo.setAttribute('aGlitch', aGlitch);

    // --- Cell State Management (Asynchronous Random Staggered Decay + Inverting Glitch) ---
    interface CellState {
      index: number;
      col: number;
      row: number;
      pos: THREE.Vector3;
      intensity: number;
      elevation: number;
      holdTimer: number; // ms to remain lit before decay/glitch begins
      decayRate: number; // randomized decay speed
      diagNorm: number;  // normalized distance from top-left for wave
      glitchStage: 'idle' | 'holding' | 'glitch_color' | 'glitch_invert' | 'decaying';
      glitchTimer: number;
      glitchColor: [number, number, number];
      glitchInvertColor: [number, number, number];
      currentColor: [number, number, number];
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
          intensity: 0,
          elevation: 0,
          holdTimer: 0,
          decayRate: 0.02,
          diagNorm,
          glitchStage: 'idle',
          glitchTimer: 0,
          glitchColor: [1.0, 1.0, 1.0],
          glitchInvertColor: [1.0, 1.0, 1.0],
          currentColor: [1.0, 1.0, 1.0],
        });

        intensityArray[i] = 0;
        elevationArray[i] = 0;
        colorArray[i * 3 + 0] = 1.0;
        colorArray[i * 3 + 1] = 1.0;
        colorArray[i * 3 + 2] = 1.0;
      }
    }

    instancedMesh.instanceMatrix.needsUpdate = true;
    aIntensity.needsUpdate = true;
    aElevation.needsUpdate = true;
    scene.add(instancedMesh);

    // --- Intro Wave State ---
    const introStartTime = performance.now();
    const waveDuration = 1800; // ms for the wave to sweep diagonally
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
    const mouseNorm = new THREE.Vector2(-10, -10);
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
      mouseNorm.set(-10, -10);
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

      // Camera subtle 3D parallax tilt based on mouse position (tempered)
      const targetCamX = (mouseNorm.x || 0) * 24;
      const targetCamY = (mouseNorm.y || 0) * 18;
      camera.position.x += (targetCamX - camera.position.x) * 0.04;
      camera.position.y += (targetCamY - camera.position.y) * 0.04;
      camera.lookAt(0, 0, 0);

      // 2. Intro Wave Calculation
      const elapsedIntro = time - introStartTime;
      const introProgress = elapsedIntro / waveDuration; // 0.0 -> 1.0+
      const waveActive = introProgress < 1.4;

      // Tight, controlled proximity radius in 3D world units (reduced hovering spread)
      const cursorRadius = 42 + Math.min(speed * 8, 16);

      // 3. Update Individual Cells with Staggered Random Decay & Inversion Glitch
      for (let i = 0; i < totalCount; i++) {
        const cell = cells[i];

        // Trigger A: Intro Wave (Top-Left to Bottom-Right)
        if (waveActive) {
          const waveDist = Math.abs(cell.diagNorm - introProgress * 1.15);
          if (waveDist < waveWidth) {
            const waveStrength = 1.0 - waveDist / waveWidth;
            if (waveStrength > cell.intensity) {
              cell.intensity = waveStrength;
              cell.elevation = waveStrength;
              cell.currentColor = [1.0, 1.0, 1.0]; // Bright white when wave strikes
              cell.glitchStage = 'holding';
              // Staggered random hold & decay
              cell.holdTimer = 180 + Math.random() * 750;
              cell.decayRate = 0.018 + Math.random() * 0.045;
            }
          }
        }

        // Trigger B: Cursor Proximity in 3D (Subtler, tighter hover effect)
        if (isHovering) {
          const dx = cell.pos.x - intersectionPoint.x;
          const dy = cell.pos.y - intersectionPoint.y;
          const dist = Math.hypot(dx, dy);

          if (dist < cursorRadius) {
            const prox = 1.0 - dist / cursorRadius;
            const targetCellIntensity = Math.min(0.85, prox * 1.05);
            if (targetCellIntensity > cell.intensity) {
              cell.intensity = targetCellIntensity;
              cell.elevation = targetCellIntensity;
              cell.currentColor = [1.0, 1.0, 1.0]; // Bright white on hover
              cell.glitchStage = 'holding';
              cell.holdTimer = 100 + Math.random() * 450;
              cell.decayRate = 0.022 + Math.random() * 0.045;
            }
          }
        }

        // Handle Asynchronous Staggered Decay + Chromatic Inversion Glitch (Zero Yellow, Zero Blue)
        if (cell.glitchStage === 'holding') {
          cell.holdTimer -= delta;
          if (cell.holdTimer <= 0) {
            // Stage 1: Assign a random high-contrast color (Crimson / Magenta / Emerald / White)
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
            // Stage 2: Snap to inverted counterpart (also strictly non-blue, non-yellow)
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

          // Neutralize color back to monochromatic white as it settles
          cell.currentColor[0] += (1.0 - cell.currentColor[0]) * 0.2;
          cell.currentColor[1] += (1.0 - cell.currentColor[1]) * 0.2;
          cell.currentColor[2] += (1.0 - cell.currentColor[2]) * 0.2;

          if (cell.intensity <= 0) {
            cell.glitchStage = 'idle';
            cell.currentColor = [1.0, 1.0, 1.0];
          }
        }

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

      aIntensity.needsUpdate = true;
      aElevation.needsUpdate = true;
      aColor.needsUpdate = true;
      aGlitch.needsUpdate = true;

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
