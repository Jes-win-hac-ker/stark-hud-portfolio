import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface HallwayStage3DProps {
  onComplete?: () => void;
}

export default function HallwayStage3D({ onComplete }: HallwayStage3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // --- Scene, Camera, Renderer ---
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050505);
    scene.fog = new THREE.FogExp2(0x050505, 0.0011);

    const fov = 55;
    const camera = new THREE.PerspectiveCamera(
      fov,
      window.innerWidth / window.innerHeight,
      0.1,
      1500
    );
    // Eye-level camera positioned at the entrance of the abandoned hallway
    camera.position.set(0, 0, 80);
    camera.lookAt(0, 0, -200);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.38;
    container.appendChild(renderer.domElement);

    // =========================================================================
    // 1. PROCEDURAL PBR TEXTURE GENERATION (Concrete Walls & Wet Floor)
    // =========================================================================
    const createConcreteTextures = () => {
      const size = 1024;

      // 1.1 Diffuse Canvas (Weathered brutalist concrete with water damage & stains)
      const diffCanvas = document.createElement('canvas');
      diffCanvas.width = size;
      diffCanvas.height = size;
      const dctx = diffCanvas.getContext('2d')!;

      // Base concrete tone - elevated baseline luminance for crisp visibility
      dctx.fillStyle = '#424652';
      dctx.fillRect(0, 0, size, size);

      // Multi-frequency noise & speckles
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
      dctx.strokeStyle = '#141418';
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
          dctx.arc(x - 24, y, 6, 0, Math.PI * 2);
          dctx.arc(x + 24, y, 6, 0, Math.PI * 2);
          dctx.fill();

          // Dark moisture drips trailing downwards from tie-rod holes
          const grad = dctx.createLinearGradient(0, y, 0, y + 60);
          grad.addColorStop(0, 'rgba(12, 12, 16, 0.7)');
          grad.addColorStop(1, 'rgba(12, 12, 16, 0.0)');
          dctx.fillStyle = grad;
          dctx.fillRect(x - 26, y, 4, 60);
          dctx.fillRect(x + 22, y, 4, 60);
        }
      }

      // Horizontal concrete joint lines
      dctx.strokeStyle = '#16161b';
      dctx.lineWidth = 3;
      for (let y = 256; y < size; y += 256) {
        dctx.beginPath();
        dctx.moveTo(0, y);
        dctx.lineTo(size, y);
        dctx.stroke();
      }

      // Grungy moisture water streaks
      for (let i = 0; i < 28; i++) {
        const sx = Math.random() * size;
        const sy = Math.random() * (size * 0.4);
        const sHeight = 120 + Math.random() * 320;
        const grad = dctx.createLinearGradient(0, sy, 0, sy + sHeight);
        grad.addColorStop(0, 'rgba(10, 10, 14, 0.85)');
        grad.addColorStop(1, 'rgba(10, 10, 14, 0.0)');
        dctx.fillStyle = grad;
        dctx.fillRect(sx, sy, 3 + Math.random() * 8, sHeight);
      }

      // 1.2 Normal Map Canvas (Sobel-like height derivation for cracks & depth)
      const normCanvas = document.createElement('canvas');
      normCanvas.width = size;
      normCanvas.height = size;
      const nctx = normCanvas.getContext('2d')!;

      // Neutral blue normal base (128, 128, 255)
      nctx.fillStyle = '#8080ff';
      nctx.fillRect(0, 0, size, size);

      const normImgData = nctx.getImageData(0, 0, size, size);
      const nData = normImgData.data;

      // Generate normal perturbation from luminance gradients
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

      // 1.3 Roughness Canvas (Matte concrete ~0.85 with slick damp puddles ~0.2)
      const roughCanvas = document.createElement('canvas');
      roughCanvas.width = size;
      roughCanvas.height = size;
      const rctx = roughCanvas.getContext('2d')!;
      rctx.fillStyle = '#dcdce0'; // High roughness for dry concrete
      rctx.fillRect(0, 0, size, size);

      // Damp glossy streaks
      rctx.fillStyle = 'rgba(40, 40, 45, 0.65)';
      for (let i = 0; i < 30; i++) {
        const px = Math.random() * size;
        const py = Math.random() * size;
        rctx.fillRect(px, py, 4 + Math.random() * 12, 80 + Math.random() * 200);
      }

      const diffTex = new THREE.CanvasTexture(diffCanvas);
      diffTex.wrapS = THREE.RepeatWrapping;
      diffTex.wrapT = THREE.RepeatWrapping;
      diffTex.repeat.set(12, 1);

      const normTex = new THREE.CanvasTexture(normCanvas);
      normTex.wrapS = THREE.RepeatWrapping;
      normTex.wrapT = THREE.RepeatWrapping;
      normTex.repeat.set(12, 1);

      const roughTex = new THREE.CanvasTexture(roughCanvas);
      roughTex.wrapS = THREE.RepeatWrapping;
      roughTex.wrapT = THREE.RepeatWrapping;
      roughTex.repeat.set(12, 1);

      return { diffTex, normTex, roughTex };
    };

    const { diffTex, normTex, roughTex } = createConcreteTextures();

    // =========================================================================
    // 2. HALLWAY ARCHITECTURE (Walls, Floor, Ceiling & Columns)
    // =========================================================================
    const hallwayWidth = 110;
    const hallwayHeight = 65;
    const hallwayDepth = 1400;
    const halfWidth = hallwayWidth / 2;
    const halfHeight = hallwayHeight / 2;

    const wallMaterial = new THREE.MeshStandardMaterial({
      map: diffTex,
      normalMap: normTex,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: roughTex,
      roughness: 0.72,
      metalness: 0.1,
      color: 0xc8cdd6,
    });

    // 2.1 Left Wall (Brutalist Concrete)
    const leftWallGeo = new THREE.PlaneGeometry(hallwayDepth, hallwayHeight, 1, 1);
    const leftWall = new THREE.Mesh(leftWallGeo, wallMaterial);
    leftWall.position.set(-halfWidth, 0, -hallwayDepth / 2 + 100);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.receiveShadow = true;
    scene.add(leftWall);

    // 2.2 Right Wall (Brutalist Concrete)
    const rightWallGeo = new THREE.PlaneGeometry(hallwayDepth, hallwayHeight, 1, 1);
    const rightWall = new THREE.Mesh(rightWallGeo, wallMaterial);
    rightWall.position.set(halfWidth, 0, -hallwayDepth / 2 + 100);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.receiveShadow = true;
    scene.add(rightWall);

    // 2.3 Floor (Weathered Concrete with Damp Sheen)
    const floorTex = diffTex.clone();
    floorTex.repeat.set(3, 16);
    floorTex.needsUpdate = true;
    const floorNorm = normTex.clone();
    floorNorm.repeat.set(3, 16);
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
    floor.position.set(0, -halfHeight, -hallwayDepth / 2 + 100);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // 2.4 Ceiling (Industrial Slabs with Cable Drops)
    const ceilingMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      normalMap: floorNorm,
      roughness: 0.95,
      metalness: 0.05,
      color: 0x3a3c42,
    });
    const ceilingGeo = new THREE.PlaneGeometry(hallwayWidth, hallwayDepth, 1, 1);
    const ceiling = new THREE.Mesh(ceilingGeo, ceilingMat);
    ceiling.position.set(0, halfHeight, -hallwayDepth / 2 + 100);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.receiveShadow = true;
    scene.add(ceiling);

    // 2.5 Structural I-Beams / Support Columns (Spaced down the corridor)
    const columnSpacing = 160;
    const numColumns = Math.floor(hallwayDepth / columnSpacing);
    const columnMat = new THREE.MeshStandardMaterial({
      color: 0x18191c,
      roughness: 0.5,
      metalness: 0.85,
    });

    // Create flanged I-Beam cross-section
    const beamFlangeGeo = new THREE.BoxGeometry(4, hallwayHeight, 14);
    const beamWebGeo = new THREE.BoxGeometry(10, hallwayHeight, 4);

    for (let i = 0; i < numColumns; i++) {
      const zPos = 80 - i * columnSpacing;

      // Left Column I-Beam
      const leftCol = new THREE.Group();
      const lFlange1 = new THREE.Mesh(beamFlangeGeo, columnMat);
      lFlange1.position.set(-halfWidth + 2, 0, 0);
      lFlange1.castShadow = true;
      lFlange1.receiveShadow = true;
      const lFlange2 = new THREE.Mesh(beamFlangeGeo, columnMat);
      lFlange2.position.set(-halfWidth + 12, 0, 0);
      lFlange2.castShadow = true;
      const lWeb = new THREE.Mesh(beamWebGeo, columnMat);
      lWeb.position.set(-halfWidth + 7, 0, 0);
      lWeb.castShadow = true;
      leftCol.add(lFlange1, lFlange2, lWeb);
      leftCol.position.z = zPos;
      scene.add(leftCol);

      // Right Column I-Beam
      const rightCol = new THREE.Group();
      const rFlange1 = new THREE.Mesh(beamFlangeGeo, columnMat);
      rFlange1.position.set(halfWidth - 2, 0, 0);
      rFlange1.castShadow = true;
      rFlange1.receiveShadow = true;
      const rFlange2 = new THREE.Mesh(beamFlangeGeo, columnMat);
      rFlange2.position.set(halfWidth - 12, 0, 0);
      rFlange2.castShadow = true;
      const rWeb = new THREE.Mesh(beamWebGeo, columnMat);
      rWeb.position.set(halfWidth - 7, 0, 0);
      rWeb.castShadow = true;
      rightCol.add(rFlange1, rFlange2, rWeb);
      rightCol.position.z = zPos;
      scene.add(rightCol);

      // Ceiling Transverse Girder connecting left and right columns
      const crossGirderGeo = new THREE.BoxGeometry(hallwayWidth - 8, 5, 8);
      const crossGirder = new THREE.Mesh(crossGirderGeo, columnMat);
      crossGirder.position.set(0, halfHeight - 2.5, zPos);
      crossGirder.castShadow = true;
      scene.add(crossGirder);
    }

    // 2.6 Industrial Conduits & High-Voltage Cable Runs
    const conduitMat = new THREE.MeshStandardMaterial({
      color: 0x141416,
      roughness: 0.4,
      metalness: 0.9,
    });
    const conduitGeo = new THREE.CylinderGeometry(1.6, 1.6, hallwayDepth, 12);

    // Left wall upper conduits
    const lConduit1 = new THREE.Mesh(conduitGeo, conduitMat);
    lConduit1.rotation.x = Math.PI / 2;
    lConduit1.position.set(-halfWidth + 4, halfHeight - 6, -hallwayDepth / 2 + 100);
    const lConduit2 = new THREE.Mesh(conduitGeo, conduitMat);
    lConduit2.rotation.x = Math.PI / 2;
    lConduit2.position.set(-halfWidth + 4, halfHeight - 11, -hallwayDepth / 2 + 100);
    scene.add(lConduit1, lConduit2);

    // Right wall upper conduits
    const rConduit1 = new THREE.Mesh(conduitGeo, conduitMat);
    rConduit1.rotation.x = Math.PI / 2;
    rConduit1.position.set(halfWidth - 4, halfHeight - 6, -hallwayDepth / 2 + 100);
    const rConduit2 = new THREE.Mesh(conduitGeo, conduitMat);
    rConduit2.rotation.x = Math.PI / 2;
    rConduit2.position.set(halfWidth - 4, halfHeight - 11, -hallwayDepth / 2 + 100);
    scene.add(rConduit1, rConduit2);

    // Sagging Hanging Cable Splines between transverse girders
    const cableMat = new THREE.MeshBasicMaterial({ color: 0x0c0c0e });
    for (let i = 0; i < numColumns - 1; i++) {
      const zA = 80 - i * columnSpacing;
      const zB = 80 - (i + 1) * columnSpacing;
      const midZ = (zA + zB) / 2;
      const sag = 8 + Math.random() * 4;

      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-halfWidth + 16, halfHeight - 4, zA),
        new THREE.Vector3(-halfWidth + 16, halfHeight - 4 - sag, midZ),
        new THREE.Vector3(-halfWidth + 16, halfHeight - 4, zB)
      );
      const cableGeo = new THREE.TubeGeometry(curve, 16, 0.6, 6, false);
      const cableMesh = new THREE.Mesh(cableGeo, cableMat);
      scene.add(cableMesh);
    }

    // 2.7 Distant Bulkhead Blast Door (Vanishing point terminal end)
    const doorFrameMat = new THREE.MeshStandardMaterial({
      color: 0x101114,
      roughness: 0.6,
      metalness: 0.8,
    });
    const doorFrameGeo = new THREE.BoxGeometry(hallwayWidth + 4, hallwayHeight + 4, 10);
    const doorFrame = new THREE.Mesh(doorFrameGeo, doorFrameMat);
    doorFrame.position.set(0, 0, -hallwayDepth + 100);
    scene.add(doorFrame);

    const doorMat = new THREE.MeshStandardMaterial({
      color: 0x1e1f24,
      roughness: 0.45,
      metalness: 0.7,
    });
    const doorGeo = new THREE.BoxGeometry(hallwayWidth - 10, hallwayHeight - 8, 4);
    const door = new THREE.Mesh(doorGeo, doorMat);
    door.position.set(0, 0, -hallwayDepth + 96);
    scene.add(door);

    // Hazard Stripes on Blast Door threshold
    const hazardStripeGeo = new THREE.BoxGeometry(hallwayWidth - 14, 6, 0.5);
    const hazardMat = new THREE.MeshBasicMaterial({ color: 0xff0a1e });
    const hazardStripe = new THREE.Mesh(hazardStripeGeo, hazardMat);
    hazardStripe.position.set(0, -halfHeight + 6, -hallwayDepth + 93);
    scene.add(hazardStripe);

    // =========================================================================
    // 3. LIGHTING (Fluorescent Fixtures, Starter Ballast Flicker, Crimson Beacon)
    // =========================================================================
    // Ambient Light - cool industrial slate tone for rich baseline visibility
    const ambientLight = new THREE.AmbientLight(0x283244, 0.3);
    scene.add(ambientLight);

    // Directional overhead down-fill along the corridor
    const downFill = new THREE.DirectionalLight(0xdde5f0, 0.0);
    downFill.position.set(0, halfHeight, -200);
    scene.add(downFill);

    // Overhead Fluorescent Fixtures Array (Dense spacing every 100 units)
    interface FluorescentUnit {
      group: THREE.Group;
      light: THREE.PointLight;
      tubeMesh: THREE.Mesh;
      baseIntensity: number;
      z: number;
      isFaulty: boolean;
    }

    const fluorescentUnits: FluorescentUnit[] = [];
    // 14 high-density fluorescent fixtures spanning from entrance to blast door
    const lightZPositions = [60, -40, -140, -240, -340, -440, -540, -640, -740, -840, -940, -1040, -1140, -1240];

    const fixtureBoxGeo = new THREE.BoxGeometry(16, 2.5, 36);
    const fixtureHousingMat = new THREE.MeshStandardMaterial({
      color: 0x16171b,
      roughness: 0.6,
      metalness: 0.7,
    });
    const tubeGeo = new THREE.CylinderGeometry(0.85, 0.85, 30, 8);
    tubeGeo.rotateX(Math.PI / 2);

    lightZPositions.forEach((zPos, index) => {
      const group = new THREE.Group();
      group.position.set(0, halfHeight - 2, zPos);

      // Housing
      const housing = new THREE.Mesh(fixtureBoxGeo, fixtureHousingMat);
      housing.castShadow = true;
      group.add(housing);

      // Emissive Tube
      const tubeMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
      const tube = new THREE.Mesh(tubeGeo, tubeMat);
      tube.position.y = -1.5;
      group.add(tube);

      // High-intensity Point Light with wide coverage
      const pointLight = new THREE.PointLight(0xf2f6fc, 0.0, 360, 1.25);
      pointLight.position.set(0, -5, 0);
      pointLight.castShadow = index < 4; // Enable soft shadows on foreground fixtures
      pointLight.shadow.mapSize.width = 512;
      pointLight.shadow.mapSize.height = 512;
      pointLight.shadow.bias = -0.003;
      group.add(pointLight);

      scene.add(group);

      fluorescentUnits.push({
        group,
        light: pointLight,
        tubeMesh: tube,
        baseIntensity: 3.6,
        z: zPos,
        isFaulty: index === 3 || index === 8, // Intermittent micro-flicker on faulty fixtures
      });
    });

    // Distant Blood-Red Emergency Beacon at the far blast door
    const beaconLight = new THREE.PointLight(0xff0a1e, 0.0, 380, 1.6);
    beaconLight.position.set(0, -halfHeight + 14, -hallwayDepth + 120);
    scene.add(beaconLight);

    const beaconGeo = new THREE.SphereGeometry(3.5, 16, 16);
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff0a1e });
    const beaconMesh = new THREE.Mesh(beaconGeo, beaconMat);
    beaconMesh.position.copy(beaconLight.position);
    scene.add(beaconMesh);

    // =========================================================================
    // 4. ANIMATION LOOP & CINEMATIC CAMERA DOLLY (OPTION B)
    // =========================================================================
    let animId: number;
    let startTime: number | null = null;

    // Track camera position down the hallway corridor
    let currentCamZ = 60;
    const targetDollySpeed = 46.0; // Units per second glide speed
    const maxZ = -hallwayDepth + 260; // Stop before blast door

    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime; // milliseconds

      // --- 4.1 Fluorescent Ballast Starter Flicker Sequence ---
      let globalIgnited = false;
      let powerFactor = 0.0;

      if (elapsed < 350) {
        // Total pitch black
        powerFactor = 0.0;
      } else if (elapsed < 420) {
        // 1st spark
        powerFactor = 0.3;
      } else if (elapsed < 540) {
        // Pause in dark
        powerFactor = 0.0;
      } else if (elapsed < 630) {
        // 2nd rapid stutter spark
        powerFactor = 0.7;
      } else if (elapsed < 710) {
        // Dip
        powerFactor = 0.15;
      } else if (elapsed < 880) {
        // Strong ignition surge
        powerFactor = 0.95;
      } else {
        // Stable fluorescent glow
        globalIgnited = true;
        powerFactor = 1.0;
      }

      // Update ambient light and down-fill with high baseline visibility
      ambientLight.intensity = 0.12 + powerFactor * 0.65;
      downFill.intensity = powerFactor * 0.45;

      // Update each fluorescent light
      fluorescentUnits.forEach((unit) => {
        let flicker = powerFactor;

        // Dying tube micro-flicker on faulty fixtures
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
        beaconLight.intensity = 0.4 + beaconPulse * 2.8;
      }

      // --- 4.2 Locked Cinematic Dolly Tracking (Option B) ---
      if (elapsed > 900) {
        const deltaSec = 0.016; // smooth nominal frame step
        if (currentCamZ > maxZ) {
          currentCamZ -= targetDollySpeed * deltaSec;
        }

        // Cinematic handheld subtle head-bobbing / camera drift
        const bobX = Math.sin(elapsed * 0.0016) * 1.8;
        const bobY = Math.sin(elapsed * 0.0032) * 1.1;

        camera.position.x = bobX;
        camera.position.y = bobY;
        camera.position.z = currentCamZ;

        // Look straight ahead towards the distant blast door with subtle leading look
        camera.lookAt(bobX * 0.3, bobY * 0.2, currentCamZ - 180);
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
      renderer.dispose();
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
      }}
    >
      {/* Stark HUD Tactical Telemetry Watermark */}
      <div
        style={{
          position: 'absolute',
          top: '24px',
          left: '28px',
          zIndex: 10,
          pointerEvents: 'none',
          fontFamily: '"IBM Plex Mono", monospace',
          color: 'rgba(255, 255, 255, 0.45)',
          fontSize: '11px',
          letterSpacing: '1.8px',
          lineHeight: '1.6',
        }}
      >
        <div>SUB-LEVEL FACILITY // SEC-08</div>
        <div style={{ color: '#FF0A1E', fontWeight: 700 }}>TACTICAL CORRIDOR // PATROL VECTOR</div>
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: '24px',
          right: '28px',
          zIndex: 10,
          pointerEvents: 'none',
          fontFamily: '"IBM Plex Mono", monospace',
          color: 'rgba(255, 255, 255, 0.35)',
          fontSize: '10px',
          letterSpacing: '1.5px',
        }}
      >
        DOLLY_TRACK: FIXED // DEPTH: 1400M // FOG_DENSITY: 0.0032
      </div>
    </div>
  );
}
