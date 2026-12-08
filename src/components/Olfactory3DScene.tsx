import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PerfumeItem } from '../types/perfume';

export type PyramidTier = 'top' | 'heart' | 'base';

interface Olfactory3DSceneProps {
  perfume: PerfumeItem;
  activeTier: PyramidTier;
  onSelectTier: (tier: PyramidTier) => void;
}

const _dummy = new THREE.Object3D();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createDialTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#111015';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(212, 168, 87, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(256, 256, 232, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(212, 168, 87, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(256, 256, 164, 0, Math.PI * 2);
  ctx.stroke();

  // Radial botanical compass ticks
  for (let i = 0; i < 48; i++) {
    const ang = (i / 48) * Math.PI * 2;
    const r1 = i % 4 === 0 ? 204 : 216;
    const r2 = 228;
    ctx.strokeStyle = i % 4 === 0 ? 'rgba(212, 168, 87, 0.6)' : 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = i % 4 === 0 ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(256 + Math.cos(ang) * r1, 256 + Math.sin(ang) * r1);
    ctx.lineTo(256 + Math.cos(ang) * r2, 256 + Math.sin(ang) * r2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const Olfactory3DScene: React.FC<Olfactory3DSceneProps> = ({
  perfume,
  activeTier,
  onSelectTier,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ activeTier, perfume, onSelectTier });
  stateRef.current = { activeTier, perfume, onSelectTier };

  const matRefs = useRef<{
    topRing?: THREE.MeshPhysicalMaterial;
    heartRing?: THREE.MeshPhysicalMaterial;
    baseRing?: THREE.MeshPhysicalMaterial;
    coreMat?: THREE.MeshPhysicalMaterial;
  }>({});

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || 560;
    const height = container.clientHeight || 440;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f0e13);
    scene.fog = new THREE.FogExp2(0x0f0e13, 0.055);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 50);
    camera.position.set(0, 2.2, 5.4);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.minPolarAngle = 0.4;
    controls.maxPolarAngle = Math.PI * 0.52;
    controls.target.set(0, 0.15, 0);

    // Lighting
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x261d14, 0.7);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff1d6, 2.0);
    key.position.set(4, 6, 4);
    scene.add(key);
    const rim = new THREE.PointLight(0xd4a857, 3.0, 14);
    rim.position.set(-3, 2, -3);
    scene.add(rim);

    // Base Botanical Compass Dial
    const dialTex = createDialTexture();
    dialTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const dialGeo = new THREE.CylinderGeometry(2.15, 2.22, 0.08, 48);
    const dialMat = new THREE.MeshStandardMaterial({
      map: dialTex,
      roughness: 0.55,
      metalness: 0.25,
    });
    const dialMesh = new THREE.Mesh(dialGeo, dialMat);
    dialMesh.position.y = -1.45;
    scene.add(dialMesh);

    // 3-Tier Architectural Olfactory Sculpture
    const sculptureGroup = new THREE.Group();
    scene.add(sculptureGroup);

    const makeTierMat = (hex: number) =>
      new THREE.MeshPhysicalMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: 0.12,
        metalness: 0.88,
        roughness: 0.18,
        clearcoat: 0.6,
      });

    const baseRingMat = makeTierMat(0xb87638);
    const heartRingMat = makeTierMat(0xd4a857);
    const topRingMat = makeTierMat(0xf3dcb1);
    matRefs.current = { baseRing: baseRingMat, heartRing: heartRingMat, topRing: topRingMat };

    // Base Tier (bottom, widest)
    const baseGeo = new THREE.TorusGeometry(1.38, 0.05, 16, 64);
    const baseMesh = new THREE.Mesh(baseGeo, baseRingMat);
    baseMesh.rotation.x = Math.PI / 2;
    baseMesh.position.y = -0.82;
    baseMesh.userData.tier = 'base';
    baseMesh.layers.enable(1);
    sculptureGroup.add(baseMesh);

    // Heart Tier (middle)
    const heartGeo = new THREE.TorusGeometry(0.98, 0.045, 16, 64);
    const heartMesh = new THREE.Mesh(heartGeo, heartRingMat);
    heartMesh.rotation.x = Math.PI / 2;
    heartMesh.position.y = 0.12;
    heartMesh.userData.tier = 'heart';
    heartMesh.layers.enable(1);
    sculptureGroup.add(heartMesh);

    // Top Tier (crown)
    const topGeo = new THREE.TorusGeometry(0.62, 0.04, 16, 64);
    const topMesh = new THREE.Mesh(topGeo, topRingMat);
    topMesh.rotation.x = Math.PI / 2;
    topMesh.position.y = 1.02;
    topMesh.userData.tier = 'top';
    topMesh.layers.enable(1);
    sculptureGroup.add(topMesh);

    // Central Floating Crystal Core (3-part composite prism)
    const coreGroup = new THREE.Group();
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(stateRef.current.perfume.liquidColor),
      emissive: new THREE.Color(stateRef.current.perfume.liquidColor),
      emissiveIntensity: 0.25,
      metalness: 0.15,
      roughness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.9,
    });
    matRefs.current.coreMat = coreMat;

    const coreTopGeo = new THREE.ConeGeometry(0.42, 0.9, 6);
    const coreTop = new THREE.Mesh(coreTopGeo, coreMat);
    coreTop.position.y = 0.45;
    coreGroup.add(coreTop);

    const coreBotGeo = new THREE.ConeGeometry(0.42, 0.72, 6);
    coreBotGeo.rotateX(Math.PI);
    const coreBot = new THREE.Mesh(coreBotGeo, coreMat);
    coreBot.position.y = -0.36;
    coreGroup.add(coreBot);

    const coreCollarGeo = new THREE.TorusGeometry(0.44, 0.02, 12, 36);
    const coreCollar = new THREE.Mesh(coreCollarGeo, heartRingMat);
    coreCollar.rotation.x = Math.PI / 2;
    coreGroup.add(coreCollar);

    coreGroup.position.y = 0.12;
    sculptureGroup.add(coreGroup);

    // Orbiting Essence Spheres (InstancedMesh, 24 botanical orbs)
    const ORB_COUNT = 24;
    const orbGeo = new THREE.IcosahedronGeometry(0.068, 1);
    const orbMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.16,
      metalness: 0.65,
      clearcoat: 0.8,
    });
    const orbsMesh = new THREE.InstancedMesh(orbGeo, orbMat, ORB_COUNT);
    orbsMesh.frustumCulled = false;

    const orbColors = [0xf3dcb1, 0xd4a857, 0xb87638];
    const orbColorObj = new THREE.Color();
    for (let i = 0; i < ORB_COUNT; i++) {
      const tierIdx = i % 3;
      orbColorObj.setHex(orbColors[tierIdx]);
      orbsMesh.setColorAt(i, orbColorObj);
    }
    if (orbsMesh.instanceColor) orbsMesh.instanceColor.needsUpdate = true;
    sculptureGroup.add(orbsMesh);

    // Click Raycaster on Layer 1
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const mouse = new THREE.Vector2();
    const clickTargets = [topMesh, heartMesh, baseMesh];

    const handleClick = (event: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects(clickTargets, false);
      if (hits.length > 0) {
        const tier = hits[0].object.userData.tier as PyramidTier | undefined;
        if (tier) stateRef.current.onSelectTier(tier);
      }
    };
    renderer.domElement.addEventListener('click', handleClick);

    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth || 560;
      const h = container.clientHeight || 440;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    let topScale = 1;
    let heartScale = 1;
    let baseScale = 1;

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const tier = stateRef.current.activeTier;

      // Damped active ring highlight scale
      topScale = THREE.MathUtils.damp(topScale, tier === 'top' ? 1.18 : 0.96, 6, delta);
      heartScale = THREE.MathUtils.damp(heartScale, tier === 'heart' ? 1.18 : 0.96, 6, delta);
      baseScale = THREE.MathUtils.damp(baseScale, tier === 'base' ? 1.16 : 0.96, 6, delta);

      topMesh.scale.setScalar(topScale);
      heartMesh.scale.setScalar(heartScale);
      baseMesh.scale.setScalar(baseScale);

      topRingMat.emissiveIntensity = THREE.MathUtils.damp(
        topRingMat.emissiveIntensity,
        tier === 'top' ? 0.65 : 0.08,
        6,
        delta
      );
      heartRingMat.emissiveIntensity = THREE.MathUtils.damp(
        heartRingMat.emissiveIntensity,
        tier === 'heart' ? 0.65 : 0.08,
        6,
        delta
      );
      baseRingMat.emissiveIntensity = THREE.MathUtils.damp(
        baseRingMat.emissiveIntensity,
        tier === 'base' ? 0.65 : 0.08,
        6,
        delta
      );

      // Gentle tilts & core spin
      coreGroup.rotation.y += delta * 0.45;
      coreGroup.position.y = 0.12 + Math.sin(elapsed * 1.4) * 0.08;

      topMesh.rotation.y = Math.sin(elapsed * 0.5) * 0.15;
      heartMesh.rotation.y = -Math.sin(elapsed * 0.4) * 0.12;

      // Orbiting essence orbs
      for (let i = 0; i < ORB_COUNT; i++) {
        const tierIdx = i % 3; // 0: top, 1: heart, 2: base
        const radius = tierIdx === 0 ? 0.62 * topScale : tierIdx === 1 ? 0.98 * heartScale : 1.38 * baseScale;
        const yCenter = tierIdx === 0 ? 1.02 : tierIdx === 1 ? 0.12 : -0.82;
        const speed = tierIdx === 0 ? 0.7 : tierIdx === 1 ? -0.48 : 0.32;
        const angle = (i / ORB_COUNT) * Math.PI * 2 + elapsed * speed;
        const activeBoost =
          (tierIdx === 0 && tier === 'top') ||
          (tierIdx === 1 && tier === 'heart') ||
          (tierIdx === 2 && tier === 'base')
            ? 1.25
            : 0.78;

        _dummy.position.set(
          Math.cos(angle) * radius,
          yCenter + Math.sin(elapsed * 1.8 + i) * 0.06,
          Math.sin(angle) * radius
        );
        _dummy.scale.setScalar(activeBoost);
        _dummy.rotation.set(elapsed + i, elapsed * 0.5, 0);
        _dummy.updateMatrix();
        orbsMesh.setMatrixAt(i, _dummy.matrix);
      }
      orbsMesh.instanceMatrix.needsUpdate = true;

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('click', handleClick);
      controls.dispose();
      envTex.dispose();
      dialTex.dispose();
      dialGeo.dispose();
      baseGeo.dispose();
      heartGeo.dispose();
      topGeo.dispose();
      coreTopGeo.dispose();
      coreBotGeo.dispose();
      coreCollarGeo.dispose();
      orbGeo.dispose();
      dialMat.dispose();
      baseRingMat.dispose();
      heartRingMat.dispose();
      topRingMat.dispose();
      coreMat.dispose();
      orbMat.dispose();
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    if (matRefs.current.coreMat) {
      matRefs.current.coreMat.color.set(perfume.liquidColor);
      matRefs.current.coreMat.emissive.set(perfume.liquidColor);
    }
  }, [perfume]);

  return (
    <div className="relative h-[420px] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#0F0E13]">
      <div
        ref={mountRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
        aria-label="3D olfaktor piramida"
      />
      <div className="pointer-events-none absolute top-4 left-4 z-10">
        <span className="text-[11px] font-medium tracking-wider text-[#D4A857] uppercase">
          3D Olfaktor Piramida
        </span>
        <div className="font-display text-xl font-semibold text-[#F5F2EB]">
          {perfume.name}
        </div>
      </div>
      <div className="pointer-events-none absolute bottom-3 left-4 right-4 z-10 flex items-center justify-between text-[11px] text-[#A39E93]">
        <span>Halqani bosing yoki aylantiring</span>
        <span>
          {activeTier === 'top' ? 'Yuqori notalar' : activeTier === 'heart' ? 'Yurak notalar' : 'Asos notalar'}
        </span>
      </div>
    </div>
  );
};
