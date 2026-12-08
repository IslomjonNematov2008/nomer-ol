import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, RotateCw, Layers, Camera, Sparkles } from 'lucide-react';
import { FrameFinish, PlateCameraPreset } from '../types/auction';

interface Plate3DCanvasProps {
  regionCode: string;
  leftLetters: string;
  digits: string;
  rightLetters: string;
  plateType?: 'physical' | 'vip-legal';
  lotNumber?: string;
  priceLabel?: string;
  finish: FrameFinish;
  onFinishChange: (finish: FrameFinish) => void;
  compact?: boolean;
}

const CAMERA_PRESETS: Record<
  PlateCameraPreset,
  { pos: [number, number, number]; target: [number, number, number]; label: string }
> = {
  front: { pos: [0, 0.35, 5.2], target: [0, 0.15, 0], label: "Old ko'rinish" },
  angle: { pos: [3.2, 1.35, 4.1], target: [0, 0.15, 0], label: '3D Burchak' },
  top: { pos: [0.3, 3.8, 3.3], target: [0, 0.1, 0], label: 'Yuqoridan' },
  podium: { pos: [-3.1, 0.85, 4.3], target: [0, -0.2, 0], label: 'Podium' },
};

const FINISH_CONFIG: Record<
  FrameFinish,
  { label: string; frameColor: number; accentColor: number; metalness: number; roughness: number; swatch: string }
> = {
  carbon: {
    label: 'Qora Karbon',
    frameColor: 0x16161b,
    accentColor: 0xdc2626,
    metalness: 0.45,
    roughness: 0.42,
    swatch: '#18181B',
  },
  crimson: {
    label: 'Qizil Xrom',
    frameColor: 0x991b1b,
    accentColor: 0xf97316,
    metalness: 0.88,
    roughness: 0.18,
    swatch: '#DC2626',
  },
  ember: {
    label: 'Olovrang Titan',
    frameColor: 0xc2410c,
    accentColor: 0xfb923c,
    metalness: 0.9,
    roughness: 0.22,
    swatch: '#F97316',
  },
  gold: {
    label: 'Oltin VIP',
    frameColor: 0xb45309,
    accentColor: 0xfbbf24,
    metalness: 0.95,
    roughness: 0.14,
    swatch: '#D97706',
  },
};

function drawLicensePlateTexture(
  canvas: HTMLCanvasElement,
  regionCode: string,
  leftLetters: string,
  digits: string,
  rightLetters: string,
  plateType: 'physical' | 'vip-legal'
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;

  // Metallic brushed plate base
  const grad = ctx.createLinearGradient(0, 0, w, h);
  if (plateType === 'vip-legal') {
    grad.addColorStop(0, '#FFFBEB');
    grad.addColorStop(0.5, '#FEF3C7');
    grad.addColorStop(1, '#FDE68A');
  } else {
    grad.addColorStop(0, '#F8FAFC');
    grad.addColorStop(0.5, '#EEF2F6');
    grad.addColorStop(1, '#E2E8F0');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle horizontal metallic sheen lines
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.035)';
  ctx.lineWidth = 2;
  for (let y = 0; y < h; y += 8) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Subtle holographic security diamonds
  ctx.save();
  ctx.fillStyle = 'rgba(220, 38, 38, 0.04)';
  for (let x = 280; x < w - 180; x += 140) {
    ctx.beginPath();
    ctx.moveTo(x, h / 2 - 22);
    ctx.lineTo(x + 22, h / 2);
    ctx.lineTo(x, h / 2 + 22);
    ctx.lineTo(x - 22, h / 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Outer stamped black border
  const pad = 20;
  ctx.strokeStyle = '#09090B';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.roundRect(pad, pad, w - pad * 2, h - pad * 2, 24);
  ctx.stroke();

  // Inner subtle highlight border
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(pad + 8, pad + 8, w - (pad + 8) * 2, h - (pad + 8) * 2, 18);
  ctx.stroke();

  // Vertical divider line after region code
  const divX = 270;
  ctx.strokeStyle = '#09090B';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(divX, 26);
  ctx.lineTo(divX, h - 26);
  ctx.stroke();

  // Text shadow/emboss helper
  const drawEmbossedText = (text: string, x: number, y: number, fontSize: number, align: CanvasTextAlign = 'center') => {
    ctx.font = `700 ${fontSize}px "Chakra Petch", "Arial Black", sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';

    // Subtle lower light highlight
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(text, x + 3, y + 4);

    // Deep stamped obsidian ink
    ctx.fillStyle = '#09090B';
    ctx.fillText(text, x, y);
  };

  // Region Code (e.g., "01")
  drawEmbossedText(regionCode || '01', 146, h / 2 + 4, 152, 'center');

  // Main Plate Characters
  const mainString = [leftLetters, digits, rightLetters].filter(Boolean).join(' ');
  const mainFontSize = mainString.length > 8 ? 140 : 162;
  drawEmbossedText(mainString || 'A 777 AA', (divX + (w - 190)) / 2 + 6, h / 2 + 4, mainFontSize, 'center');

  // Right Flag + UZ Emblem Box
  const flagX = w - 165;
  const flagW = 108;
  const flagY = 66;
  const flagH = 72;

  // Blue stripe
  ctx.fillStyle = '#0099B5';
  ctx.fillRect(flagX, flagY, flagW, flagH * 0.31);
  // Red line
  ctx.fillStyle = '#CE1126';
  ctx.fillRect(flagX, flagY + flagH * 0.31, flagW, flagH * 0.05);
  // White stripe
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(flagX, flagY + flagH * 0.36, flagW, flagH * 0.28);
  // Red line
  ctx.fillStyle = '#CE1126';
  ctx.fillRect(flagX, flagY + flagH * 0.64, flagW, flagH * 0.05);
  // Green stripe
  ctx.fillStyle = '#1EB53A';
  ctx.fillRect(flagX, flagY + flagH * 0.69, flagW, flagH * 0.31);

  // Flag border
  ctx.strokeStyle = 'rgba(9,9,11,0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(flagX, flagY, flagW, flagH);

  // Crescent in flag blue bar
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(flagX + 20, flagY + 11, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0099B5';
  ctx.beginPath();
  ctx.arc(flagX + 23, flagY + 11, 5.5, 0, Math.PI * 2);
  ctx.fill();

  // "UZ" text below flag
  ctx.font = '700 62px "Chakra Petch", sans-serif';
  ctx.fillStyle = '#0099B5';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('UZ', flagX + flagW / 2, h - 102);

  // Bottom micro-stamp
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(9,9,11,0.38)';
  ctx.fillText('UZB AUKSION', flagX + flagW / 2, h - 48);
}

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius);
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  return shape;
}

const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();

export const Plate3DCanvas: React.FC<Plate3DCanvasProps> = ({
  regionCode,
  leftLetters,
  digits,
  rightLetters,
  plateType = 'physical',
  lotNumber,
  priceLabel,
  finish,
  onFinishChange,
  compact = false,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [exploded, setExploded] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [preset, setPreset] = useState<PlateCameraPreset>('angle');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [webglLost, setWebglLost] = useState(false);

  // Refs to keep Three.js loop decoupled from React re-renders
  const explodedRef = useRef(exploded);
  const autoRotateRef = useRef(autoRotate);
  const presetTargetRef = useRef<PlateCameraPreset | null>('angle');
  const finishRef = useRef(finish);
  const updateTextureRef = useRef<(() => void) | null>(null);
  const updateFinishRef = useRef<((f: FrameFinish) => void) | null>(null);

  const platePropsRef = useRef({ regionCode, leftLetters, digits, rightLetters, plateType });
  platePropsRef.current = { regionCode, leftLetters, digits, rightLetters, plateType };

  useEffect(() => {
    explodedRef.current = exploded;
  }, [exploded]);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    finishRef.current = finish;
    updateFinishRef.current?.(finish);
  }, [finish]);

  useEffect(() => {
    updateTextureRef.current?.();
  }, [regionCode, leftLetters, digits, rightLetters, plateType]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 480;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x09090b);
    scene.fog = new THREE.FogExp2(0x09090b, 0.055);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(...CAMERA_PRESETS.angle.pos);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglLost(true);
    };
    const handleContextRestored = () => {
      setWebglLost(false);
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    // Studio environment map via RoomEnvironment
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    // 3-Point Studio Lighting + Ember Accent
    const hemiLight = new THREE.HemisphereLight(0x94a3b8, 0x18181b, 0.75);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffb074, 2.4);
    keyLight.position.set(4.5, 6.0, 5.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xef4444, 2.2);
    rimLight.position.set(-4.5, 3.0, -4.5);
    scene.add(rimLight);

    const accentPoint = new THREE.PointLight(0xf97316, 4.0, 9, 2);
    accentPoint.position.set(0, -0.7, 1.5);
    scene.add(accentPoint);

    // Controls
    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 2.8;
    controls.maxDistance = 8.5;
    controls.minPolarAngle = Math.PI / 6;
    controls.maxPolarAngle = Math.PI / 1.95;
    controls.target.set(...CAMERA_PRESETS.angle.target);
    controls.addEventListener('start', () => {
      presetTargetRef.current = null;
    });

    // Ground floor & soft contact shadow
    const floorGeo = new THREE.CircleGeometry(14, 64);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x0b0b0f,
      roughness: 0.35,
      metalness: 0.75,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.y = -1.16;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // Subtle radial grid ring on floor
    const gridRingGeo = new THREE.RingGeometry(2.15, 2.2, 64);
    gridRingGeo.rotateX(-Math.PI / 2);
    const gridRingMat = new THREE.MeshBasicMaterial({
      color: 0xdc2626,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
    });
    const gridRing = new THREE.Mesh(gridRingGeo, gridRingMat);
    gridRing.position.y = -1.14;
    scene.add(gridRing);

    const outerGridGeo = new THREE.RingGeometry(3.1, 3.13, 64);
    outerGridGeo.rotateX(-Math.PI / 2);
    const outerGridMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
    });
    const outerGrid = new THREE.Mesh(outerGridGeo, outerGridMat);
    outerGrid.position.y = -1.14;
    scene.add(outerGrid);

    // Composite Hero Group (Turntable Podium + License Plate Assembly)
    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    // 1. Podium Base (bottom-center grounded at y = -1.15)
    const podiumGroup = new THREE.Group();
    stageGroup.add(podiumGroup);

    const podiumProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(1.95, 0.0),
      new THREE.Vector2(1.95, 0.12),
      new THREE.Vector2(1.75, 0.24),
      new THREE.Vector2(1.45, 0.26),
      new THREE.Vector2(0.0, 0.26),
    ];
    const podiumGeo = new THREE.LatheGeometry(podiumProfile, 48);
    const podiumMat = new THREE.MeshStandardMaterial({
      color: 0x141418,
      metalness: 0.85,
      roughness: 0.25,
    });
    const podiumMesh = new THREE.Mesh(podiumGeo, podiumMat);
    podiumMesh.position.y = -1.15;
    podiumMesh.castShadow = true;
    podiumMesh.receiveShadow = true;
    podiumGroup.add(podiumMesh);

    // Glowing Crimson/Orange Ring on Podium
    const ringGeo = new THREE.TorusGeometry(1.78, 0.025, 16, 72);
    ringGeo.rotateX(Math.PI / 2);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xdc2626,
      emissiveIntensity: 2.2,
      roughness: 0.2,
      metalness: 0.5,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.position.y = -0.92;
    podiumGroup.add(ringMesh);

    // Pedestal Support Neck
    const neckGeo = new THREE.CylinderGeometry(0.18, 0.28, 0.55, 24);
    const neckMat = new THREE.MeshStandardMaterial({
      color: 0x27272a,
      metalness: 0.9,
      roughness: 0.2,
    });
    const neckMesh = new THREE.Mesh(neckGeo, neckMat);
    neckMesh.position.y = -0.63;
    neckMesh.castShadow = true;
    podiumGroup.add(neckMesh);

    // License Plate Assembly Group (centered around y = 0.22)
    const plateAssembly = new THREE.Group();
    plateAssembly.position.y = 0.22;
    stageGroup.add(plateAssembly);

    // 2. Rear Backing Chassis (ExtrudeGeometry with bevel)
    const backShape = createRoundedRectShape(3.64, 0.92, 0.09);
    const backGeo = new THREE.ExtrudeGeometry(backShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 3,
    });
    backGeo.center();
    const backMat = new THREE.MeshStandardMaterial({
      color: 0x16161b,
      metalness: 0.45,
      roughness: 0.42,
    });
    const backMesh = new THREE.Mesh(backGeo, backMat);
    backMesh.castShadow = true;
    plateAssembly.add(backMesh);

    // 3. Crimson/Orange Frame Accent Rim
    const rimShape = createRoundedRectShape(3.56, 0.85, 0.075);
    const holePath = createRoundedRectShape(3.42, 0.72, 0.055);
    rimShape.holes.push(holePath);
    const frameRimGeo = new THREE.ExtrudeGeometry(rimShape, {
      depth: 0.04,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    frameRimGeo.center();
    const frameRimMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.5,
      metalness: 0.88,
      roughness: 0.18,
    });
    const frameRimMesh = new THREE.Mesh(frameRimGeo, frameRimMat);
    frameRimMesh.position.z = 0.055;
    plateAssembly.add(frameRimMesh);

    // 4. Aluminum License Plate Substrate
    const slabShape = createRoundedRectShape(3.4, 0.7, 0.05);
    const slabGeo = new THREE.ExtrudeGeometry(slabShape, {
      depth: 0.03,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    });
    slabGeo.center();
    const slabMat = new THREE.MeshStandardMaterial({
      color: 0xd4d4d8,
      metalness: 0.88,
      roughness: 0.22,
    });
    const slabMesh = new THREE.Mesh(slabGeo, slabMat);
    slabMesh.position.z = 0.07;
    slabMesh.castShadow = true;
    plateAssembly.add(slabMesh);

    // 5. High-Res Dynamic CanvasTexture Plate Face
    const plateCanvas = document.createElement('canvas');
    plateCanvas.width = 1600;
    plateCanvas.height = 340;
    const plateTex = new THREE.CanvasTexture(plateCanvas);
    plateTex.colorSpace = THREE.SRGBColorSpace;
    plateTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const updatePlateCanvas = () => {
      const p = platePropsRef.current;
      drawLicensePlateTexture(plateCanvas, p.regionCode, p.leftLetters, p.digits, p.rightLetters, p.plateType);
      plateTex.needsUpdate = true;
    };
    updatePlateCanvas();
    updateTextureRef.current = updatePlateCanvas;

    const faceGeo = new THREE.PlaneGeometry(3.36, 0.68);
    const faceMat = new THREE.MeshPhysicalMaterial({
      map: plateTex,
      roughness: 0.26,
      metalness: 0.15,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const faceMesh = new THREE.Mesh(faceGeo, faceMat);
    faceMesh.position.z = 0.098;
    plateAssembly.add(faceMesh);

    // 6. Protective Acrylic Shield Layer (for Exploded View depth)
    const shieldGeo = new THREE.PlaneGeometry(3.42, 0.72);
    const shieldMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: isSoftwareGl ? 0.16 : 0.18,
      roughness: 0.05,
      metalness: 0.05,
      clearcoat: 1.0,
      depthWrite: false,
    });
    const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
    shieldMesh.position.z = 0.125;
    shieldMesh.renderOrder = 5;
    plateAssembly.add(shieldMesh);

    // 7. Four Machined Hex Bolts (InstancedMesh)
    const boltGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.05, 6);
    boltGeo.rotateX(Math.PI / 2);
    const boltMat = new THREE.MeshStandardMaterial({
      color: 0xe4e4e7,
      metalness: 0.95,
      roughness: 0.15,
    });
    const boltsMesh = new THREE.InstancedMesh(boltGeo, boltMat, 4);
    const boltCoords = [
      [-1.58, 0.27],
      [1.58, 0.27],
      [-1.58, -0.27],
      [1.58, -0.27],
    ];
    const boltDummy = new THREE.Object3D();
    const updateBoltsZ = (zOffset: number) => {
      boltCoords.forEach(([bx, by], i) => {
        boltDummy.position.set(bx, by, zOffset);
        boltDummy.updateMatrix();
        boltsMesh.setMatrixAt(i, boltDummy.matrix);
      });
      boltsMesh.instanceMatrix.needsUpdate = true;
    };
    updateBoltsZ(0.08);
    boltsMesh.computeBoundingSphere();
    plateAssembly.add(boltsMesh);

    // 8. Floating Ember Particles
    const particleCount = 90;
    const pPositions = new Float32Array(particleCount * 3);
    const pColors = new Float32Array(particleCount * 3);
    const pSpeeds = new Float32Array(particleCount);
    const cRed = new THREE.Color(0xef4444);
    const cOrange = new THREE.Color(0xf97316);
    const cGold = new THREE.Color(0xfbbf24);

    for (let i = 0; i < particleCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 1.2 + Math.random() * 3.8;
      pPositions[i * 3] = Math.cos(angle) * radius;
      pPositions[i * 3 + 1] = -1.1 + Math.random() * 2.8;
      pPositions[i * 3 + 2] = Math.sin(angle) * radius;
      pSpeeds[i] = 0.18 + Math.random() * 0.38;

      const pick = Math.random();
      const col = pick < 0.45 ? cOrange : pick < 0.85 ? cRed : cGold;
      pColors[i * 3] = col.r;
      pColors[i * 3 + 1] = col.g;
      pColors[i * 3 + 2] = col.b;
    }

    const particlesGeo = new THREE.BufferGeometry();
    particlesGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    particlesGeo.setAttribute('color', new THREE.BufferAttribute(pColors, 3));
    const particlesMat = new THREE.PointsMaterial({
      size: 0.045,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const particles = new THREE.Points(particlesGeo, particlesMat);
    scene.add(particles);

    // Apply Finish updates
    const applyFinish = (f: FrameFinish) => {
      const cfg = FINISH_CONFIG[f];
      backMat.color.setHex(cfg.frameColor);
      backMat.metalness = cfg.metalness;
      backMat.roughness = cfg.roughness;
      frameRimMat.color.setHex(cfg.accentColor);
      ringMat.color.setHex(cfg.accentColor);
    };
    applyFinish(finishRef.current);
    updateFinishRef.current = applyFinish;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Resize Observer
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Animation Loop with Software-WebGL afterDraw discipline
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let explodeProgress = 0;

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

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      // Auto-rotation & gentle hover float
      if (autoRotateRef.current && !isSoftwareGl) {
        stageGroup.rotation.y += dt * 0.32;
      }
      plateAssembly.position.y = 0.22 + Math.sin(elapsed * 1.6) * 0.028;

      // Exploded view damping
      const targetExplode = explodedRef.current ? 1 : 0;
      explodeProgress = THREE.MathUtils.damp(explodeProgress, targetExplode, 7, dt);

      backMesh.position.z = -0.35 * explodeProgress;
      frameRimMesh.position.z = 0.055 + 0.05 * explodeProgress;
      slabMesh.position.z = 0.07 + 0.28 * explodeProgress;
      faceMesh.position.z = 0.098 + 0.3 * explodeProgress;
      shieldMesh.position.z = 0.125 + 0.62 * explodeProgress;
      updateBoltsZ(0.08 + 0.85 * explodeProgress);

      // Camera preset damping
      const activePreset = presetTargetRef.current;
      if (activePreset) {
        const cfg = CAMERA_PRESETS[activePreset];
        _targetCamPos.set(...cfg.pos);
        _targetLookAt.set(...cfg.target);
        camera.position.lerp(_targetCamPos, 1 - Math.exp(-5.5 * dt));
        controls.target.lerp(_targetLookAt, 1 - Math.exp(-5.5 * dt));
        if (camera.position.distanceTo(_targetCamPos) < 0.03) {
          presetTargetRef.current = null;
        }
      }

      // Update ember particles
      const posAttr = particlesGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < particleCount; i++) {
        let py = posAttr.getY(i) + pSpeeds[i] * dt;
        if (py > 1.8) py = -1.1;
        posAttr.setY(i, py);
      }
      posAttr.needsUpdate = true;

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      podiumGeo.dispose();
      podiumMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      neckGeo.dispose();
      neckMat.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      gridRingGeo.dispose();
      gridRingMat.dispose();
      outerGridGeo.dispose();
      outerGridMat.dispose();
      backGeo.dispose();
      backMat.dispose();
      frameRimGeo.dispose();
      frameRimMat.dispose();
      slabGeo.dispose();
      slabMat.dispose();
      faceGeo.dispose();
      faceMat.dispose();
      plateTex.dispose();
      shieldGeo.dispose();
      shieldMat.dispose();
      boltGeo.dispose();
      boltMat.dispose();
      particlesGeo.dispose();
      particlesMat.dispose();
      envTexture.dispose();
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  const handleSelectPreset = (key: PlateCameraPreset) => {
    setPreset(key);
    presetTargetRef.current = key;
  };

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border border-white/10 bg-[#09090B] ${
        compact ? 'h-[360px] lg:h-[420px]' : 'h-[420px] lg:h-[520px]'
      }`}
    >
      {/* Dedicated Isolated WebGL Mount Container */}
      <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

      {/* Fallback when WebGL context is unavailable */}
      {webglLost && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#09090B] p-6 text-center">
          <div className="rounded-lg border-2 border-white bg-white px-6 py-3 font-display text-3xl font-bold tracking-wider text-black">
            {regionCode} | {leftLetters} {digits} {rightLetters}
          </div>
          <p className="mt-3 text-sm text-zinc-400">3D ko‘rinish vaqtincha tiklanmoqda</p>
        </div>
      )}

      {/* Minimal Top-Left HUD Badge (Solid dark surface, no backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute top-4 left-4 z-10 flex flex-col gap-1 rounded-lg border border-white/10 bg-[#0D0D12]/90 px-3.5 py-2.5">
        <div className="flex items-center gap-2 text-xs text-zinc-400">
          <span className="font-mono text-[#F97316]">{lotNumber || '3D PREVIEW'}</span>
          <span aria-hidden="true">·</span>
          <span>360° interaktiv ko‘rinish</span>
        </div>
        <div className="font-display text-lg font-bold tracking-wide text-white">
          {[regionCode, leftLetters, digits, rightLetters].filter(Boolean).join(' ')}
        </div>
        {priceLabel && <div className="font-mono text-xs font-semibold text-[#EF4444] tabular-nums">{priceLabel}</div>}
      </div>

      {/* Collapsible Bottom Control Dock (Zero Mid-Screen Occlusion, No backdrop-blur) */}
      <div className="absolute bottom-3 left-1/2 z-10 flex w-[94%] max-w-[820px] -translate-x-1/2 flex-col items-center">
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          className="mb-1.5 inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 border-white/15 bg-[#121218]/95 px-3 py-1 text-xs font-medium text-zinc-300 transition-colors hover:text-white whitespace-nowrap shrink-0"
        >
          {dockCollapsed ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          <span>{dockCollapsed ? '3D boshqaruvni ochish' : 'Boshqaruvni yashirish'}</span>
        </button>

        {!dockCollapsed && (
          <div className="flex w-full flex-wrap items-center justify-between gap-3 rounded-xl border border-white/15 bg-[#111116]/95 px-3.5 py-2.5 shadow-2xl">
            {/* Camera Presets */}
            <div className="flex items-center gap-1 rounded-lg bg-[#09090B] p-1">
              <Camera className="mx-1.5 h-3.5 w-3.5 text-zinc-400 shrink-0" />
              {(Object.keys(CAMERA_PRESETS) as PlateCameraPreset[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelectPreset(key)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    preset === key
                      ? 'bg-[#DC2626] text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {CAMERA_PRESETS[key].label}
                </button>
              ))}
            </div>

            {/* Frame Finishes */}
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#F97316] shrink-0" />
              {(Object.keys(FINISH_CONFIG) as FrameFinish[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => onFinishChange(f)}
                  title={FINISH_CONFIG[f].label}
                  className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    finish === f
                      ? 'border-[#F97316] bg-[#1E1B18] text-white'
                      : 'border-white/10 bg-[#09090B] text-zinc-400 hover:border-white/25 hover:text-white'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-white/30"
                    style={{ backgroundColor: FINISH_CONFIG[f].swatch }}
                  />
                  <span className="hidden sm:inline">{FINISH_CONFIG[f].label}</span>
                </button>
              ))}
            </div>

            {/* Exploded & Auto-Rotate Toggles */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setExploded((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  exploded
                    ? 'border-[#EF4444] bg-[#DC2626]/20 text-[#FCA5A5]'
                    : 'border-white/10 bg-[#09090B] text-zinc-300 hover:border-white/25 hover:text-white'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>Ajratish</span>
              </button>
              <button
                type="button"
                onClick={() => setAutoRotate((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  autoRotate
                    ? 'border-[#F97316] bg-[#F97316]/20 text-[#FDBA74]'
                    : 'border-white/10 bg-[#09090B] text-zinc-300 hover:border-white/25 hover:text-white'
                }`}
              >
                <RotateCw className="h-3.5 w-3.5" />
                <span>Aylanish</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
