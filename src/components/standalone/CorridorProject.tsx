import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface HallwayStage3DProps {
  onComplete?: () => void;
}

export default function HallwayStage3D({ onComplete }: HallwayStage3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  // React state for HUD progress bar (0.0 to 1.0) and meters (0 to 50)
  const [scrollProgress, setScrollProgress] = useState(0);
  const [metersTraversed, setMetersTraversed] = useState('00.0');

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // --- Scene, Camera, Renderer ---
    const scene = new THREE.Scene();
    const smokeColor = 0x0c0e14; // Dense slate-smoke atmospheric tone
    scene.background = new THREE.Color(smokeColor);
    // Linear tactical smoke fog: reduced smoke intensity by 50%
    // 0% fog in user's immediate personal space (near=40 units / ~4m),
    // softly building up to atmospheric smoke at distance (far=260 units / ~26m).
    scene.fog = new THREE.Fog(smokeColor, 40, 260);

    const fov = 55;
    const camera = new THREE.PerspectiveCamera(
      fov,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );

    // Camera initial position at 0m entrance
    const startCamZ = 35;
    const endCamZ = -435; // 50m mark at the blast door
    const totalTravelDistance = startCamZ - endCamZ; // 470 units = 50.0m

    camera.position.set(0, 0, startCamZ);
    camera.lookAt(0, 0, -150);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.4;
    container.appendChild(renderer.domElement);

    // =========================================================================
    // 1. PROCEDURAL PBR TEXTURE GENERATION (Concrete Walls & Wet Floor)
    // =========================================================================
    const createConcreteTextures = () => {
      const size = 1024;

      // 1.1 Diffuse Canvas (Weathered brutalist concrete with water damage & seams)
      const diffCanvas = document.createElement('canvas');
      diffCanvas.width = size;
      diffCanvas.height = size;
      const dctx = diffCanvas.getContext('2d')!;

      // Rich concrete baseline tone
      dctx.fillStyle = '#424652';
      dctx.fillRect(0, 0, size, size);

      // Noise & speckles
      const imgData = dctx.getImageData(0, 0, size, size);
      const data = imgData.data;
      for (let i = 0; i < data.length; i += 4) {
        const noise = (Math.random() - 0.5) * 36;
        data[i] = Math.min(255, Math.max(0, data[i] + noise));
        data[i + 1] = Math.min(255, Math.max(0, data[i + 1] + noise));
        data[i + 2] = Math.min(255, Math.max(0, data[i + 2] + noise));
      }
      dctx.putImageData(imgData, 0, 0);

      // Vertical concrete panel division seams
      dctx.strokeStyle = '#181920';
      dctx.lineWidth = 4;
      for (let x = 128; x < size; x += 256) {
        dctx.beginPath();
        dctx.moveTo(x, 0);
        dctx.lineTo(x, size);
        dctx.stroke();

        // Formwork circular tie-rod holes along panel edges
        dctx.fillStyle = '#101014';
        for (let y = 64; y < size; y += 128) {
          dctx.beginPath();
          dctx.arc(x - 20, y, 5, 0, Math.PI * 2);
          dctx.arc(x + 20, y, 5, 0, Math.PI * 2);
          dctx.fill();

          // Dark moisture drips trailing downwards from tie-rod holes
          const grad = dctx.createLinearGradient(0, y, 0, y + 50);
          grad.addColorStop(0, 'rgba(12, 12, 16, 0.7)');
          grad.addColorStop(1, 'rgba(12, 12, 16, 0.0)');
          dctx.fillStyle = grad;
          dctx.fillRect(x - 22, y, 4, 50);
          dctx.fillRect(x + 18, y, 4, 50);
        }
      }

      // Horizontal concrete joint lines
      dctx.strokeStyle = '#1a1b22';
      dctx.lineWidth = 3;
      for (let y = 256; y < size; y += 256) {
        dctx.beginPath();
        dctx.moveTo(0, y);
        dctx.lineTo(size, y);
        dctx.stroke();
      }

      // Grungy moisture water streaks
      for (let i = 0; i < 24; i++) {
        const sx = Math.random() * size;
        const sy = Math.random() * (size * 0.4);
        const sHeight = 100 + Math.random() * 260;
        const grad = dctx.createLinearGradient(0, sy, 0, sy + sHeight);
        grad.addColorStop(0, 'rgba(10, 10, 14, 0.85)');
        grad.addColorStop(1, 'rgba(10, 10, 14, 0.0)');
        dctx.fillStyle = grad;
        dctx.fillRect(sx, sy, 3 + Math.random() * 6, sHeight);
      }

      // 1.2 Normal Map Canvas (Depth derivation for surface relief)
      const normCanvas = document.createElement('canvas');
      normCanvas.width = size;
      normCanvas.height = size;
      const nctx = normCanvas.getContext('2d')!;

      nctx.fillStyle = '#8080ff';
      nctx.fillRect(0, 0, size, size);

      const normImgData = nctx.getImageData(0, 0, size, size);
      const nData = normImgData.data;

      for (let y = 1; y < size - 1; y++) {
        for (let x = 1; x < size - 1; x++) {
          const idx = (y * size + x) * 4;
          const left = (y * size + (x - 1)) * 4;
          const right = (y * size + (x + 1)) * 4;
          const up = ((y - 1) * size + x) * 4;
          const down = ((y + 1) * size + x) * 4;

          const dx = (data[right] - data[left]) * 1.5;
          const dy = (data[down] - data[up]) * 1.5;

          nData[idx] = Math.min(255, Math.max(0, 128 + dx));
          nData[idx + 1] = Math.min(255, Math.max(0, 128 + dy));
          nData[idx + 2] = 255;
          nData[idx + 3] = 255;
        }
      }
      nctx.putImageData(normImgData, 0, 0);

      // 1.3 Roughness Canvas
      const roughCanvas = document.createElement('canvas');
      roughCanvas.width = size;
      roughCanvas.height = size;
      const rctx = roughCanvas.getContext('2d')!;
      rctx.fillStyle = '#c8c8ce';
      rctx.fillRect(0, 0, size, size);

      rctx.fillStyle = 'rgba(40, 40, 45, 0.65)';
      for (let i = 0; i < 26; i++) {
        const px = Math.random() * size;
        const py = Math.random() * size;
        rctx.fillRect(px, py, 4 + Math.random() * 10, 60 + Math.random() * 160);
      }

      const diffTex = new THREE.CanvasTexture(diffCanvas);
      diffTex.wrapS = THREE.RepeatWrapping;
      diffTex.wrapT = THREE.RepeatWrapping;
      diffTex.repeat.set(5, 1);

      const normTex = new THREE.CanvasTexture(normCanvas);
      normTex.wrapS = THREE.RepeatWrapping;
      normTex.wrapT = THREE.RepeatWrapping;
      normTex.repeat.set(5, 1);

      const roughTex = new THREE.CanvasTexture(roughCanvas);
      roughTex.wrapS = THREE.RepeatWrapping;
      roughTex.wrapT = THREE.RepeatWrapping;
      roughTex.repeat.set(5, 1);

      return { diffTex, normTex, roughTex };
    };

    const { diffTex, normTex, roughTex } = createConcreteTextures();

    // =========================================================================
    // 2. HALLWAY ARCHITECTURE (Scaled to 50m depth)
    // =========================================================================
    const hallwayWidth = 84;
    const hallwayHeight = 52;
    const hallwayDepth = 520; // 50m relative corridor
    const halfWidth = hallwayWidth / 2;
    const halfHeight = hallwayHeight / 2;

    const wallMaterial = new THREE.MeshStandardMaterial({
      map: diffTex,
      normalMap: normTex,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughnessMap: roughTex,
      roughness: 0.72,
      metalness: 0.1,
      color: 0xc8cdd6,
    });

    // 2.1 Left Wall (Brutalist Concrete)
    const leftWallGeo = new THREE.PlaneGeometry(hallwayDepth, hallwayHeight, 1, 1);
    const leftWall = new THREE.Mesh(leftWallGeo, wallMaterial);
    leftWall.position.set(-halfWidth, 0, -hallwayDepth / 2 + 50);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.receiveShadow = true;
    scene.add(leftWall);

    // 2.2 Right Wall (Brutalist Concrete)
    const rightWallGeo = new THREE.PlaneGeometry(hallwayDepth, hallwayHeight, 1, 1);
    const rightWall = new THREE.Mesh(rightWallGeo, wallMaterial);
    rightWall.position.set(halfWidth, 0, -hallwayDepth / 2 + 50);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.receiveShadow = true;
    scene.add(rightWall);

    // 2.3 Floor (Weathered Concrete with Damp Sheen)
    const floorTex = diffTex.clone();
    floorTex.repeat.set(2, 6);
    floorTex.needsUpdate = true;
    const floorNorm = normTex.clone();
    floorNorm.repeat.set(2, 6);
    floorNorm.needsUpdate = true;

    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      normalMap: floorNorm,
      normalScale: new THREE.Vector2(0.8, 0.8),
      roughness: 0.52,
      metalness: 0.28,
      color: 0x98a0ac,
    });
    const floorGeo = new THREE.PlaneGeometry(hallwayWidth, hallwayDepth, 1, 1);
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.set(0, -halfHeight, -hallwayDepth / 2 + 50);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // 2.4 Ceiling (Industrial Slabs with Cable Drops)
    const ceilingMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      normalMap: floorNorm,
      roughness: 0.95,
      metalness: 0.05,
      color: 0x383a40,
    });
    const ceilingGeo = new THREE.PlaneGeometry(hallwayWidth, hallwayDepth, 1, 1);
    const ceiling = new THREE.Mesh(ceilingGeo, ceilingMat);
    ceiling.position.set(0, halfHeight, -hallwayDepth / 2 + 50);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.receiveShadow = true;
    scene.add(ceiling);

    // 2.5 Structural I-Beams / Support Columns (Spaced every 55 units = 10 pairs)
    const columnSpacing = 55;
    const numColumns = Math.floor(hallwayDepth / columnSpacing);
    const columnMat = new THREE.MeshStandardMaterial({
      color: 0x16171b,
      roughness: 0.5,
      metalness: 0.85,
    });

    const beamFlangeGeo = new THREE.BoxGeometry(3.5, hallwayHeight, 12);
    const beamWebGeo = new THREE.BoxGeometry(8, hallwayHeight, 3.5);

    for (let i = 0; i < numColumns; i++) {
      const zPos = 40 - i * columnSpacing;

      // Left Column I-Beam
      const leftCol = new THREE.Group();
      const lFlange1 = new THREE.Mesh(beamFlangeGeo, columnMat);
      lFlange1.position.set(-halfWidth + 1.8, 0, 0);
      lFlange1.castShadow = true;
      lFlange1.receiveShadow = true;
      const lFlange2 = new THREE.Mesh(beamFlangeGeo, columnMat);
      lFlange2.position.set(-halfWidth + 9.8, 0, 0);
      lFlange2.castShadow = true;
      const lWeb = new THREE.Mesh(beamWebGeo, columnMat);
      lWeb.position.set(-halfWidth + 5.8, 0, 0);
      lWeb.castShadow = true;
      leftCol.add(lFlange1, lFlange2, lWeb);
      leftCol.position.z = zPos;
      scene.add(leftCol);

      // Right Column I-Beam
      const rightCol = new THREE.Group();
      const rFlange1 = new THREE.Mesh(beamFlangeGeo, columnMat);
      rFlange1.position.set(halfWidth - 1.8, 0, 0);
      rFlange1.castShadow = true;
      rFlange1.receiveShadow = true;
      const rFlange2 = new THREE.Mesh(beamFlangeGeo, columnMat);
      rFlange2.position.set(halfWidth - 9.8, 0, 0);
      rFlange2.castShadow = true;
      const rWeb = new THREE.Mesh(beamWebGeo, columnMat);
      rWeb.position.set(halfWidth - 5.8, 0, 0);
      rWeb.castShadow = true;
      rightCol.add(rFlange1, rFlange2, rWeb);
      rightCol.position.z = zPos;
      scene.add(rightCol);

      // Ceiling Transverse Girder
      const crossGirderGeo = new THREE.BoxGeometry(hallwayWidth - 6, 4.5, 6);
      const crossGirder = new THREE.Mesh(crossGirderGeo, columnMat);
      crossGirder.position.set(0, halfHeight - 2.25, zPos);
      crossGirder.castShadow = true;
      scene.add(crossGirder);
    }

    // 2.6 Industrial Conduits & High-Voltage Cable Runs
    const conduitMat = new THREE.MeshStandardMaterial({
      color: 0x141416,
      roughness: 0.4,
      metalness: 0.9,
    });
    const conduitGeo = new THREE.CylinderGeometry(1.4, 1.4, hallwayDepth, 12);

    const lConduit1 = new THREE.Mesh(conduitGeo, conduitMat);
    lConduit1.rotation.x = Math.PI / 2;
    lConduit1.position.set(-halfWidth + 3, halfHeight - 5, -hallwayDepth / 2 + 50);
    const lConduit2 = new THREE.Mesh(conduitGeo, conduitMat);
    lConduit2.rotation.x = Math.PI / 2;
    lConduit2.position.set(-halfWidth + 3, halfHeight - 9, -hallwayDepth / 2 + 50);
    scene.add(lConduit1, lConduit2);

    const rConduit1 = new THREE.Mesh(conduitGeo, conduitMat);
    rConduit1.rotation.x = Math.PI / 2;
    rConduit1.position.set(halfWidth - 3, halfHeight - 5, -hallwayDepth / 2 + 50);
    const rConduit2 = new THREE.Mesh(conduitGeo, conduitMat);
    rConduit2.rotation.x = Math.PI / 2;
    rConduit2.position.set(halfWidth - 3, halfHeight - 9, -hallwayDepth / 2 + 50);
    scene.add(rConduit1, rConduit2);

    // Sagging Hanging Cable Splines between transverse girders
    const cableMat = new THREE.MeshBasicMaterial({ color: 0x0c0c0e });
    for (let i = 0; i < numColumns - 1; i++) {
      const zA = 40 - i * columnSpacing;
      const zB = 40 - (i + 1) * columnSpacing;
      const midZ = (zA + zB) / 2;
      const sag = 6 + Math.random() * 3;

      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-halfWidth + 14, halfHeight - 4, zA),
        new THREE.Vector3(-halfWidth + 14, halfHeight - 4 - sag, midZ),
        new THREE.Vector3(-halfWidth + 14, halfHeight - 4, zB)
      );
      const cableGeo = new THREE.TubeGeometry(curve, 16, 0.5, 6, false);
      const cableMesh = new THREE.Mesh(cableGeo, cableMat);
      scene.add(cableMesh);
    }

    // 2.7 Distant Bulkhead Blast Door at 50m Terminal Threshold
    const doorFrameMat = new THREE.MeshStandardMaterial({
      color: 0x101114,
      roughness: 0.6,
      metalness: 0.8,
    });
    const doorFrameGeo = new THREE.BoxGeometry(hallwayWidth + 4, hallwayHeight + 4, 8);
    const doorFrame = new THREE.Mesh(doorFrameGeo, doorFrameMat);
    doorFrame.position.set(0, 0, -hallwayDepth + 50);
    scene.add(doorFrame);

    const doorMat = new THREE.MeshStandardMaterial({
      color: 0x1e1f24,
      roughness: 0.45,
      metalness: 0.7,
    });
    const doorGeo = new THREE.BoxGeometry(hallwayWidth - 8, hallwayHeight - 6, 4);
    const door = new THREE.Mesh(doorGeo, doorMat);
    door.position.set(0, 0, -hallwayDepth + 47);
    scene.add(door);

    // Hazard Stripes on Blast Door threshold
    const hazardStripeGeo = new THREE.BoxGeometry(hallwayWidth - 12, 5, 0.5);
    const hazardMat = new THREE.MeshBasicMaterial({ color: 0xff0a1e });
    const hazardStripe = new THREE.Mesh(hazardStripeGeo, hazardMat);
    hazardStripe.position.set(0, -halfHeight + 5, -hallwayDepth + 44);
    scene.add(hazardStripe);

    // =========================================================================
    // 2.8 BILLOWING TACTICAL SMOKE PARTICLES (Reduced by 50%)
    // =========================================================================
    const createSmokeTexture = () => {
      const s = 128;
      const cv = document.createElement('canvas');
      cv.width = s;
      cv.height = s;
      const cx = cv.getContext('2d')!;
      const gr = cx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      gr.addColorStop(0, 'rgba(165, 180, 200, 0.22)');
      gr.addColorStop(0.35, 'rgba(125, 140, 160, 0.12)');
      gr.addColorStop(0.75, 'rgba(70, 80, 95, 0.04)');
      gr.addColorStop(1, 'rgba(0, 0, 0, 0)');
      cx.fillStyle = gr;
      cx.fillRect(0, 0, s, s);
      const st = new THREE.CanvasTexture(cv);
      return st;
    };

    const smokeTex = createSmokeTexture();
    const smokeCount = 160;
    const smokeGeo = new THREE.BufferGeometry();
    const smokePositions = new Float32Array(smokeCount * 3);
    const smokeOffsets = new Float32Array(smokeCount);

    for (let i = 0; i < smokeCount; i++) {
      smokePositions[i * 3] = (Math.random() - 0.5) * (hallwayWidth - 8);
      // Realistic smoke convection: accumulates along floor and ceiling
      const isFloor = Math.random() > 0.5;
      smokePositions[i * 3 + 1] = isFloor
        ? -halfHeight + 6 + Math.random() * 12
        : halfHeight - 6 - Math.random() * 14;
      smokePositions[i * 3 + 2] = -15 - Math.random() * 460;
      smokeOffsets[i] = Math.random() * Math.PI * 2;
    }

    smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokePositions, 3));

    const smokeMat = new THREE.PointsMaterial({
      map: smokeTex,
      size: 38,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      blending: THREE.NormalBlending,
      color: 0x8a98a8,
    });
    const smokeCloud = new THREE.Points(smokeGeo, smokeMat);
    scene.add(smokeCloud);

    // =========================================================================
    // 3. LIGHTING (High Density Fluorescent Array + Crimson Beacon)
    // =========================================================================
    const ambientLight = new THREE.AmbientLight(0x283244, 0.3);
    scene.add(ambientLight);

    const downFill = new THREE.DirectionalLight(0xdde5f0, 0.0);
    downFill.position.set(0, halfHeight, -150);
    scene.add(downFill);

    interface FluorescentUnit {
      group: THREE.Group;
      light: THREE.PointLight;
      tubeMesh: THREE.Mesh;
      baseIntensity: number;
      z: number;
      isFaulty: boolean;
    }

    const fluorescentUnits: FluorescentUnit[] = [];
    // 10 high-density fluorescent units spaced along the 50m corridor
    const lightZPositions = [30, -25, -80, -135, -190, -245, -300, -355, -410];

    const fixtureBoxGeo = new THREE.BoxGeometry(14, 2, 30);
    const fixtureHousingMat = new THREE.MeshStandardMaterial({
      color: 0x16171b,
      roughness: 0.6,
      metalness: 0.7,
    });
    const tubeGeo = new THREE.CylinderGeometry(0.75, 0.75, 26, 8);
    tubeGeo.rotateX(Math.PI / 2);

    lightZPositions.forEach((zPos, index) => {
      const group = new THREE.Group();
      group.position.set(0, halfHeight - 1.5, zPos);

      const housing = new THREE.Mesh(fixtureBoxGeo, fixtureHousingMat);
      housing.castShadow = true;
      group.add(housing);

      const tubeMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
      const tube = new THREE.Mesh(tubeGeo, tubeMat);
      tube.position.y = -1.2;
      group.add(tube);

      const pointLight = new THREE.PointLight(0xf2f6fc, 0.0, 220, 1.25);
      pointLight.position.set(0, -4, 0);
      pointLight.castShadow = index < 3;
      pointLight.shadow.mapSize.width = 512;
      pointLight.shadow.mapSize.height = 512;
      pointLight.shadow.bias = -0.003;
      group.add(pointLight);

      scene.add(group);

      fluorescentUnits.push({
        group,
        light: pointLight,
        tubeMesh: tube,
        baseIntensity: 3.5,
        z: zPos,
        isFaulty: index === 3 || index === 7,
      });
    });

    // Distant Blood-Red Emergency Beacon at the 50m blast door
    const beaconLight = new THREE.PointLight(0xff0a1e, 0.0, 280, 1.5);
    beaconLight.position.set(0, -halfHeight + 12, -hallwayDepth + 65);
    scene.add(beaconLight);

    const beaconGeo = new THREE.SphereGeometry(3, 16, 16);
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff0a1e });
    const beaconMesh = new THREE.Mesh(beaconGeo, beaconMat);
    beaconMesh.position.copy(beaconLight.position);
    scene.add(beaconMesh);

    // =========================================================================
    // 4. SCROLL-DRIVEN DOLLY CAMERA PHYSICS & MOMENTUM (OPTION 2)
    // =========================================================================
    const currentCamZ = { current: startCamZ };
    const targetCamZ = { current: startCamZ };
    const prevCamZ = { current: startCamZ };

    // Wheel Event Listener (Passive: false for precise, smooth virtual scroll)
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      // Scroll sensitivity: smooth, heavy cinematic response
      const delta = e.deltaY * 0.32;
      targetCamZ.current = THREE.MathUtils.clamp(
        targetCamZ.current - delta,
        endCamZ,   // 50m mark (blast door threshold)
        startCamZ  // 0m mark (entrance)
      );
    };

    // Pointer Drag Support (Touch & trackpad drag)
    let isDragging = false;
    let lastPointerY = 0;

    // Cursor Tracking with Strict Tactical Bounds (Option B: Gaze Rotation + Subtle Head Lean)
    const targetMouse = { x: 0, y: 0 };
    const currentMouse = { x: 0, y: 0 };

    const onMouseMove = (e: MouseEvent) => {
      // Normalized coordinates in [-1.0, 1.0]
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = -(e.clientY / window.innerHeight) * 2 + 1;
      targetMouse.x = THREE.MathUtils.clamp(nx, -1.0, 1.0);
      targetMouse.y = THREE.MathUtils.clamp(ny, -1.0, 1.0);
    };

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      lastPointerY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const deltaY = e.clientY - lastPointerY;
      lastPointerY = e.clientY;
      targetCamZ.current = THREE.MathUtils.clamp(
        targetCamZ.current + deltaY * 0.65,
        endCamZ,
        startCamZ
      );
    };

    const onPointerUp = () => {
      isDragging = false;
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    // =========================================================================
    // 5. ANIMATION LOOP
    // =========================================================================
    let animId: number;
    let startTime: number | null = null;
    let lastProgressUpdate = 0;

    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;

      // --- 5.1 Ballast Starter Flicker Sequence ---
      let globalIgnited = false;
      let powerFactor = 0.0;

      if (elapsed < 300) {
        powerFactor = 0.0;
      } else if (elapsed < 380) {
        powerFactor = 0.3;
      } else if (elapsed < 490) {
        powerFactor = 0.0;
      } else if (elapsed < 580) {
        powerFactor = 0.7;
      } else if (elapsed < 660) {
        powerFactor = 0.15;
      } else if (elapsed < 820) {
        powerFactor = 0.95;
      } else {
        globalIgnited = true;
        powerFactor = 1.0;
      }

      ambientLight.intensity = 0.12 + powerFactor * 0.65;
      downFill.intensity = powerFactor * 0.45;

      fluorescentUnits.forEach((unit) => {
        let flicker = powerFactor;

        if (globalIgnited && unit.isFaulty) {
          if (Math.random() > 0.93) {
            flicker = 0.35 + Math.random() * 0.45;
          } else if (Math.random() > 0.985) {
            flicker = 0.1;
          }
        }

        unit.light.intensity = unit.baseIntensity * flicker;

        const tubeMat = unit.tubeMesh.material as THREE.MeshBasicMaterial;
        if (flicker > 0.08) {
          tubeMat.color.setRGB(1.0 * flicker, 1.0 * flicker, 1.0 * flicker);
        } else {
          tubeMat.color.setRGB(0.06, 0.06, 0.08);
        }
      });

      // Distant Crimson Alert Beacon Pulse
      if (elapsed > 400) {
        const beaconPulse = Math.pow((Math.sin(elapsed * 0.0035) + 1) * 0.5, 2.5);
        beaconLight.intensity = 0.4 + beaconPulse * 2.6;
      }

      // --- Billowing Smoke Bomb Gas Drift & Lens Clearance ---
      const posAttr = smokeGeo.attributes.position as THREE.BufferAttribute;
      const pArr = posAttr.array as Float32Array;
      const camZ = currentCamZ.current;
      for (let i = 0; i < smokeCount; i++) {
        pArr[i * 3] += Math.sin(elapsed * 0.0007 + smokeOffsets[i]) * 0.06;
        pArr[i * 3 + 1] += Math.cos(elapsed * 0.0005 + smokeOffsets[i]) * 0.03;

        // Keep smoke clear of the user's immediate personal space (22 units)
        // so it never sits on the camera lens and avoids any cataract/milky blur
        const pz = pArr[i * 3 + 2];
        if (pz > camZ - 22) {
          pArr[i * 3 + 2] = camZ - 28 - Math.random() * 420;
        }
      }
      posAttr.needsUpdate = true;

      // --- 5.2 Scroll Physics Interpolation & Restricted Cursor Gaze (Option B) ---
      // Heavy smooth damped lerp (0.08) for scroll travel
      currentCamZ.current += (targetCamZ.current - currentCamZ.current) * 0.08;
      const velocity = Math.abs(currentCamZ.current - prevCamZ.current);
      prevCamZ.current = currentCamZ.current;

      // Heavy smooth damped lerp (0.06) for restricted cursor gaze
      currentMouse.x += (targetMouse.x - currentMouse.x) * 0.06;
      currentMouse.y += (targetMouse.y - currentMouse.y) * 0.06;

      // Center deadband for rock-solid neutral posture
      let deadX = currentMouse.x;
      let deadY = currentMouse.y;
      if (Math.abs(deadX) < 0.04) deadX = 0;
      if (Math.abs(deadY) < 0.04) deadY = 0;

      // Subtle Head Lean (Option B: physical camera translation +/- 3.5 units X, +/- 1.8 units Y)
      const leanX = deadX * 3.5;
      const leanY = deadY * 1.8;

      // Velocity-scaled footstep sway (zero sway when stationary)
      const swayScale = Math.min(velocity * 0.5, 1.0);
      const bobX = Math.sin(currentCamZ.current * 0.09) * 0.9 * swayScale;
      const bobY = Math.abs(Math.cos(currentCamZ.current * 0.09)) * 0.5 * swayScale;

      camera.position.x = bobX + leanX;
      camera.position.y = bobY + leanY;
      camera.position.z = currentCamZ.current;

      // Bounded LookAt Target:
      // Yaw clamped to +/- 10 degrees (~0.175 rad) -> at 120 units ahead = +/- 21.16 units X
      // Pitch clamped to +/- 6 degrees (~0.105 rad) -> at 120 units ahead = +/- 12.61 units Y
      const lookDist = 120;
      const maxLookOffsetX = Math.tan((10 * Math.PI) / 180) * lookDist; // ~21.16
      const maxLookOffsetY = Math.tan((6 * Math.PI) / 180) * lookDist;  // ~12.61
      const lookTargetX = bobX * 0.2 + deadX * maxLookOffsetX;
      const lookTargetY = bobY * 0.1 + deadY * maxLookOffsetY;

      camera.lookAt(lookTargetX, lookTargetY, currentCamZ.current - lookDist);

      // --- 5.3 HUD Progress Updates (0% to 100% over 50.0m) ---
      if (timestamp - lastProgressUpdate > 32) {
        lastProgressUpdate = timestamp;
        const normalizedProgress = (startCamZ - currentCamZ.current) / totalTravelDistance;
        const clampedProgress = Math.min(1.0, Math.max(0.0, normalizedProgress));
        setScrollProgress(clampedProgress);
        setMetersTraversed((clampedProgress * 50).toFixed(1));
      }

      renderer.render(scene, camera);
      animId = requestAnimationFrame(animate);
    };

    animId = requestAnimationFrame(animate);

    // --- Window Resize Handling ---
    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.dispose();
      smokeTex.dispose();
      smokeGeo.dispose();
      smokeMat.dispose();
      wallMaterial.dispose();
      floorMat.dispose();
      ceilingMat.dispose();
      columnMat.dispose();
      conduitMat.dispose();
      diffTex.dispose();
      normTex.dispose();
      roughTex.dispose();
      floorTex.dispose();
      floorNorm.dispose();
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // 5 discrete checkpoint markers across the 50m corridor: 0m, 12.5m, 25m, 37.5m, 50m
  const checkpoints = [
    { fraction: 0.0, label: '00M' },
    { fraction: 0.25, label: '12M' },
    { fraction: 0.5, label: '25M' },
    { fraction: 0.75, label: '37M' },
    { fraction: 1.0, label: '50M' },
  ];

  return (
    <div
      ref={mountRef}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        zIndex: 5,
        overflow: 'hidden',
        background: '#050505',
        cursor: 'crosshair',
        userSelect: 'none',
      }}
    >
      {/* ================================================================ */}
      {/* STARK HUD: SINGLE PRECISION CENTER CROSSHAIR                    */}
      {/* ================================================================ */}
      <div
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          pointerEvents: 'none',
          zIndex: 20,
          width: '32px',
          height: '32px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* Top tick */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: '50%',
            transform: 'translateX(-50%)',
            width: '1px',
            height: '7px',
            background: 'rgba(255, 255, 255, 0.75)',
          }}
        />
        {/* Bottom tick */}
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: '50%',
            transform: 'translateX(-50%)',
            width: '1px',
            height: '7px',
            background: 'rgba(255, 255, 255, 0.75)',
          }}
        />
        {/* Left tick */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: '50%',
            transform: 'translateY(-50%)',
            width: '7px',
            height: '1px',
            background: 'rgba(255, 255, 255, 0.75)',
          }}
        />
        {/* Right tick */}
        <div
          style={{
            position: 'absolute',
            right: 0,
            top: '50%',
            transform: 'translateY(-50%)',
            width: '7px',
            height: '1px',
            background: 'rgba(255, 255, 255, 0.75)',
          }}
        />
        {/* Center Precision Crimson Pip */}
        <div
          style={{
            width: '2.5px',
            height: '2.5px',
            borderRadius: 0,
            background: '#FF0A1E',
            boxShadow: '0 0 4px #FF0A1E',
          }}
        />
      </div>

      {/* ================================================================ */}
      {/* STARK HUD: SLIM CRIMSON RED PROGRESS LINE WITH CHECKPOINT POINTS */}
      {/* ================================================================ */}
      <div
        style={{
          position: 'absolute',
          bottom: '36px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: 'min(86vw, 440px)',
          pointerEvents: 'none',
          zIndex: 20,
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
        }}
      >
        {/* Telemetry Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontFamily: '"IBM Plex Mono", monospace',
            fontSize: '10px',
            letterSpacing: '1.5px',
            color: 'rgba(255, 255, 255, 0.45)',
          }}
        >
          <div>
            DEPTH <span style={{ color: '#FFFFFF', fontWeight: 700 }}>-{metersTraversed}M</span> / 50.0M
          </div>
          <div style={{ color: scrollProgress > 0 ? '#FF0A1E' : 'rgba(255, 255, 255, 0.3)', fontWeight: 700 }}>
            {scrollProgress >= 0.99 ? '[TERMINAL REACHED]' : '[SCROLL TO ADVANCE]'}
          </div>
        </div>

        {/* The Track Container */}
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '2px',
            background: 'rgba(255, 255, 255, 0.12)',
            display: 'flex',
            alignItems: 'center',
          }}
        >
          {/* Active Crimson Fill Line */}
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              height: '100%',
              width: `${scrollProgress * 100}%`,
              background: '#FF0A1E',
              boxShadow: '0 0 10px rgba(255, 10, 30, 0.85)',
              transition: 'width 0.05s linear',
            }}
          />

          {/* Discrete Checkpoint Points Along the Line */}
          {checkpoints.map((pt, idx) => {
            const isReached = scrollProgress >= pt.fraction - 0.01;
            return (
              <div
                key={idx}
                style={{
                  position: 'absolute',
                  left: `${pt.fraction * 100}%`,
                  transform: 'translate(-50%, -50%)',
                  top: '50%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                }}
              >
                {/* Checkpoint Dot */}
                <div
                  style={{
                    width: isReached ? '6px' : '4px',
                    height: isReached ? '6px' : '4px',
                    borderRadius: 0,
                    background: isReached ? '#FF0A1E' : 'rgba(255, 255, 255, 0.25)',
                    boxShadow: isReached ? '0 0 8px #FF0A1E' : 'none',
                    transition: 'all 0.15s ease-out',
                  }}
                />
              </div>
            );
          })}
        </div>

        {/* Checkpoint Distance Labels */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontFamily: '"IBM Plex Mono", monospace',
            fontSize: '8.5px',
            letterSpacing: '1px',
            color: 'rgba(255, 255, 255, 0.25)',
            marginTop: '2px',
          }}
        >
          {checkpoints.map((pt, idx) => (
            <span
              key={idx}
              style={{
                color: scrollProgress >= pt.fraction - 0.01 ? '#FF0A1E' : 'rgba(255, 255, 255, 0.25)',
                fontWeight: scrollProgress >= pt.fraction - 0.01 ? 700 : 400,
                transition: 'color 0.15s ease-out',
              }}
            >
              {pt.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
