import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { ChevronDown, ChevronUp, RotateCw, Sparkles, Layers } from 'lucide-react';
import { MetalFinish, PerfumeItem } from '../types/perfume';
import { playSpraySound } from '../utils/audio';

type CameraPreset = 'front' | 'angle' | 'top' | 'macro';

interface Perfume3DStageProps {
  perfume: PerfumeItem;
  finish: MetalFinish;
  onFinishChange: (finish: MetalFinish) => void;
  sprayTrigger: number;
  onSprayComplete?: () => void;
}

const FINISH_PALETTES: Record<
  MetalFinish,
  { label: string; hex: string; color: number; roughness: number; metalness: number }
> = {
  gold: { label: 'Oltin', hex: '#D4A857', color: 0xd4a857, roughness: 0.18, metalness: 0.94 },
  rosegold: { label: 'Atirgul', hex: '#DFA196', color: 0xdfa196, roughness: 0.16, metalness: 0.92 },
  platinum: { label: 'Platina', hex: '#CFD4DA', color: 0xcfd4da, roughness: 0.14, metalness: 0.95 },
  bronze: { label: 'Bronza', hex: '#9A6F46', color: 0x9a6f46, roughness: 0.24, metalness: 0.9 },
};

const CAMERA_PRESETS: Record<CameraPreset, { label: string; pos: [number, number, number]; target: [number, number, number] }> = {
  front: { label: 'Old', pos: [0, 0.55, 5.2], target: [0, 0.15, 0] },
  angle: { label: '3/4', pos: [3.2, 1.35, 4.1], target: [0, 0.15, 0] },
  top: { label: 'Yuqori', pos: [0.4, 4.4, 2.2], target: [0, 0.1, 0] },
  macro: { label: 'Makro', pos: [1.5, 0.85, 2.55], target: [0, 0.35, 0] },
};

// Reusable math helpers outside render loop (Zero GC)
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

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

function createLabelTexture(perfume: PerfumeItem, finishHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;

  // Rich obsidian brushed plaque background
  const grad = ctx.createLinearGradient(0, 0, 512, 640);
  grad.addColorStop(0, '#141218');
  grad.addColorStop(0.5, '#1B1821');
  grad.addColorStop(1, '#0F0E13');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 640);

  // Subtle brushed texture lines
  ctx.strokeStyle = 'rgba(255,255,255,0.025)';
  ctx.lineWidth = 1;
  for (let y = 0; y < 640; y += 3) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Double hairline metallic frame
  ctx.strokeStyle = finishHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(26, 26, 460, 588);

  ctx.strokeStyle = `${finishHex}66`;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(40, 40, 432, 560);

  // Brand top mark
  ctx.fillStyle = finishHex;
  ctx.font = '600 28px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Z A R R I N', 256, 118);

  // Divider line
  ctx.strokeStyle = `${finishHex}88`;
  ctx.beginPath();
  ctx.moveTo(166, 146);
  ctx.lineTo(346, 146);
  ctx.stroke();

  // Fragrance Name (auto-fit)
  ctx.fillStyle = '#F5F2EB';
  const words = perfume.name.split(' ');
  if (words.length >= 2) {
    ctx.font = '700 54px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(words[0].toUpperCase(), 256, 268);
    ctx.font = '600 44px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(words.slice(1).join(' ').toUpperCase(), 256, 330);
  } else {
    ctx.font = '700 56px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(perfume.name.toUpperCase(), 256, 300);
  }

  // Subtitle
  ctx.fillStyle = '#B8B2A6';
  ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(perfume.subtitle, 256, 396);

  // Concentration & Volume
  ctx.fillStyle = finishHex;
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText(perfume.concentration.toUpperCase(), 256, 496);

  ctx.fillStyle = '#E2DDD3';
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText(`${perfume.concentrationPercent}% ESSENCE · 100 ML`, 256, 540);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSoftParticleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 250, 238, 1)');
  grad.addColorStop(0.35, 'rgba(235, 210, 160, 0.55)');
  grad.addColorStop(1, 'rgba(212, 168, 87, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPlinthTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#18161C';
  ctx.fillRect(0, 0, 512, 512);

  // Travertine stone subtle veins
  for (let i = 0; i < 65; i++) {
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(212,168,87,0.06)' : 'rgba(255,255,255,0.035)';
    ctx.lineWidth = 1 + Math.random() * 3;
    ctx.beginPath();
    const y = Math.random() * 512;
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y + (Math.random() - 0.5) * 28, 340, y + (Math.random() - 0.5) * 28, 512, y);
    ctx.stroke();
  }

  // Subtle golden concentric ring on top of pedestal
  ctx.strokeStyle = 'rgba(212, 168, 87, 0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(256, 256, 175, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 124);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.32)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

export const Perfume3DStage: React.FC<Perfume3DStageProps> = ({
  perfume,
  finish,
  onFinishChange,
  sprayTrigger,
  onSprayComplete,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [exploded, setExploded] = useState(0); // 0 to 1
  const [autoRotate, setAutoRotate] = useState(true);
  const [activePreset, setActivePreset] = useState<CameraPreset>('angle');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [internalSprayCount, setInternalSprayCount] = useState(0);

  // Refs synced to Three.js loop without tearing down canvas
  const stateRef = useRef({
    perfume,
    finish,
    exploded,
    autoRotate,
    cameraTargetPos: new THREE.Vector3(...CAMERA_PRESETS.angle.pos),
    controlsTargetPos: new THREE.Vector3(...CAMERA_PRESETS.angle.target),
    cameraTransitionActive: false,
    sprayPulse: 0,
    lastSpraySeq: 0,
  });

  stateRef.current.perfume = perfume;
  stateRef.current.finish = finish;
  stateRef.current.exploded = exploded;
  stateRef.current.autoRotate = autoRotate;

  const sceneRefs = useRef<{
    renderer?: THREE.WebGLRenderer;
    glassMat?: THREE.MeshPhysicalMaterial;
    liquidMat?: THREE.MeshPhysicalMaterial;
    metalMat?: THREE.MeshPhysicalMaterial;
    plaqueMat?: THREE.MeshStandardMaterial;
    labelTex?: THREE.CanvasTexture;
    rimLight?: THREE.PointLight;
    triggerSpray?: () => void;
  }>({});

  // Keyboard shortcut 'H' to toggle dock (Zen mode)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Initialize Three.js WebGL scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || 640;
    const height = container.clientHeight || 520;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0a0d);
    scene.fog = new THREE.FogExp2(0x0b0a0d, 0.048);

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
    camera.position.set(...CAMERA_PRESETS.angle.pos);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    sceneRefs.current.renderer = renderer;

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    // Mandatory Studio Reflection Environment (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 2.1;
    controls.maxDistance = 8.5;
    controls.minPolarAngle = 0.2;
    controls.maxPolarAngle = Math.PI * 0.56;
    controls.target.set(...CAMERA_PRESETS.angle.target);
    controls.addEventListener('start', () => {
      // Cancel scripted preset transitions when user interacts
      stateRef.current.cameraTransitionActive = false;
    });

    // Balanced 3-point Studio Lighting + Softboxes
    const hemiLight = new THREE.HemisphereLight(0xcbd5e1, 0x261d14, 0.65);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.2);
    keyLight.position.set(4.5, 6.2, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 18;
    const d = 3.2;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xa5b4fc, 0.65);
    fillLight.position.set(-5, 2.5, 2.5);
    scene.add(fillLight);

    const rimLight = new THREE.PointLight(0xd4a857, 3.6, 12, 1.5);
    rimLight.position.set(-1.5, 2.4, -3.2);
    scene.add(rimLight);
    sceneRefs.current.rimLight = rimLight;

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softboxLeft = new THREE.RectAreaLight(0xfff6e5, 3.2, 1.4, 4.2);
      softboxLeft.position.set(-3.4, 1.2, 1.8);
      softboxLeft.lookAt(0, 0.2, 0);
      scene.add(softboxLeft);

      const softboxRight = new THREE.RectAreaLight(0xe0e7ff, 2.0, 1.2, 3.8);
      softboxRight.position.set(3.6, 1.4, 1.6);
      softboxRight.lookAt(0, 0.2, 0);
      scene.add(softboxRight);
    }

    // Textures
    const plinthTex = createPlinthTexture();
    plinthTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const shadowTex = createContactShadowTexture();
    const particleTex = createSoftParticleTexture();

    // 1. Grounded Architectural Plinth Pedestal
    const plinthGroup = new THREE.Group();
    const plinthGeo = new THREE.CylinderGeometry(1.55, 1.68, 0.42, 48);
    const plinthMat = new THREE.MeshStandardMaterial({
      map: plinthTex,
      roughness: 0.72,
      metalness: 0.08,
    });
    const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
    plinthMesh.position.y = -1.58;
    plinthMesh.receiveShadow = true;
    plinthGroup.add(plinthMesh);

    const plinthRingGeo = new THREE.TorusGeometry(1.55, 0.018, 16, 64);
    const metalPalette = FINISH_PALETTES[stateRef.current.finish];
    const metalMat = new THREE.MeshPhysicalMaterial({
      color: metalPalette.color,
      metalness: metalPalette.metalness,
      roughness: metalPalette.roughness,
      anisotropy: 0.85,
      clearcoat: 0.3,
    });
    sceneRefs.current.metalMat = metalMat;

    const plinthRing = new THREE.Mesh(plinthRingGeo, metalMat);
    plinthRing.rotation.x = Math.PI / 2;
    plinthRing.position.y = -1.37;
    plinthGroup.add(plinthRing);

    // Contact shadow plane grounded on pedestal (+0.02 offset)
    const contactShadowGeo = new THREE.PlaneGeometry(2.4, 2.4);
    const contactShadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    });
    const contactShadow = new THREE.Mesh(contactShadowGeo, contactShadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = -1.35;
    plinthGroup.add(contactShadow);
    scene.add(plinthGroup);

    // 2. Composite Multi-Part Perfume Flacon (10+ crafted components)
    const bottleRoot = new THREE.Group();
    bottleRoot.position.y = -1.33; // Bottom-center pivot flush on pedestal
    scene.add(bottleRoot);

    // Glass Material (optical transmission on GPU, clean translucent on software WebGL)
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(stateRef.current.perfume.glassTint),
      metalness: 0.02,
      roughness: stateRef.current.perfume.silhouette === 'alabaster' ? 0.36 : 0.05,
      transmission: isSoftwareGl ? 0 : 0.92,
      transparent: true,
      opacity: isSoftwareGl ? 0.42 : 1,
      ior: 1.56,
      thickness: 1.25,
      attenuationColor: new THREE.Color(stateRef.current.perfume.liquidColor),
      attenuationDistance: 1.6,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      depthWrite: isSoftwareGl ? false : true,
    });
    sceneRefs.current.glassMat = glassMat;

    // Liquid Elixir Material
    const liquidMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(stateRef.current.perfume.liquidColor),
      emissive: new THREE.Color(stateRef.current.perfume.liquidColor),
      emissiveIntensity: 0.14,
      metalness: 0.0,
      roughness: 0.1,
      transparent: true,
      opacity: 0.88,
      ior: 1.38,
      clearcoat: 0.8,
    });
    sceneRefs.current.liquidMat = liquidMat;

    // Part A: Heavy Crystal Base Plinth (Octagonal faceted glass)
    const baseCrystalGeo = new THREE.CylinderGeometry(0.84, 0.78, 0.24, 8);
    baseCrystalGeo.rotateY(Math.PI / 8);
    const baseCrystal = new THREE.Mesh(baseCrystalGeo, glassMat);
    baseCrystal.position.y = 0.12;
    baseCrystal.castShadow = true;
    baseCrystal.renderOrder = 2;
    bottleRoot.add(baseCrystal);

    // Part B: Metallic Base Trim Ring
    const baseTrimGeo = new THREE.CylinderGeometry(0.8, 0.8, 0.04, 8);
    baseTrimGeo.rotateY(Math.PI / 8);
    const baseTrim = new THREE.Mesh(baseTrimGeo, metalMat);
    baseTrim.position.y = 0.02;
    bottleRoot.add(baseTrim);

    // Part C: Sculpted Outer Crystal Vessel (ExtrudeGeometry with beveled octagonal profile)
    const flaconShape = new THREE.Shape();
    const bw = 0.72;
    const bd = 0.44;
    const chamfer = 0.16;
    flaconShape.moveTo(-bw + chamfer, -bd);
    flaconShape.lineTo(bw - chamfer, -bd);
    flaconShape.lineTo(bw, -bd + chamfer);
    flaconShape.lineTo(bw, bd - chamfer);
    flaconShape.lineTo(bw - chamfer, bd);
    flaconShape.lineTo(-bw + chamfer, bd);
    flaconShape.lineTo(-bw, bd - chamfer);
    flaconShape.lineTo(-bw, -bd + chamfer);
    flaconShape.closePath();

    const vesselGeo = new THREE.ExtrudeGeometry(flaconShape, {
      depth: 1.55,
      bevelEnabled: true,
      bevelThickness: 0.12,
      bevelSize: 0.1,
      bevelSegments: 4,
    });
    vesselGeo.rotateX(-Math.PI / 2);
    vesselGeo.computeTangents();
    const vesselMesh = new THREE.Mesh(vesselGeo, glassMat);
    vesselMesh.position.y = 0.28;
    vesselMesh.castShadow = true;
    vesselMesh.renderOrder = 3;
    bottleRoot.add(vesselMesh);

    // Part D: Inner Elixir Liquid Volume
    const liquidShape = new THREE.Shape();
    const lw = 0.58;
    const ld = 0.31;
    const lc = 0.11;
    liquidShape.moveTo(-lw + lc, -ld);
    liquidShape.lineTo(lw - lc, -ld);
    liquidShape.lineTo(lw, -ld + lc);
    liquidShape.lineTo(lw, ld - lc);
    liquidShape.lineTo(lw - lc, ld);
    liquidShape.lineTo(-lw + lc, ld);
    liquidShape.lineTo(-lw, ld - lc);
    liquidShape.lineTo(-lw, -ld + lc);
    liquidShape.closePath();

    const liquidGeo = new THREE.ExtrudeGeometry(liquidShape, {
      depth: 1.28,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    liquidGeo.rotateX(-Math.PI / 2);
    const liquidGroup = new THREE.Group();
    liquidGroup.position.y = 0.36;
    const liquidMesh = new THREE.Mesh(liquidGeo, liquidMat);
    liquidMesh.renderOrder = 1;
    liquidGroup.add(liquidMesh);

    // Part E: Internal Dip Tube (glass straw)
    const tubeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.55, 0),
      new THREE.Vector3(0.04, 0.85, 0.02),
      new THREE.Vector3(0.16, 0.06, 0.05),
    ]);
    const tubeGeo = new THREE.TubeGeometry(tubeCurve, 24, 0.022, 8, false);
    const tubeMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.15,
      transparent: true,
      opacity: 0.45,
    });
    const dipTube = new THREE.Mesh(tubeGeo, tubeMat);
    dipTube.renderOrder = 2;
    liquidGroup.add(dipTube);
    bottleRoot.add(liquidGroup);

    // Part F: Front Engraved Label Plaque
    const labelTex = createLabelTexture(stateRef.current.perfume, metalPalette.hex);
    labelTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    sceneRefs.current.labelTex = labelTex;

    const plaqueGeo = new THREE.BoxGeometry(0.92, 1.14, 0.03);
    const plaqueMat = new THREE.MeshStandardMaterial({
      map: labelTex,
      roughness: 0.35,
      metalness: 0.25,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    sceneRefs.current.plaqueMat = plaqueMat;

    const plaqueMesh = new THREE.Mesh(plaqueGeo, [
      metalMat,
      metalMat,
      metalMat,
      metalMat,
      plaqueMat,
      metalMat,
    ]);
    plaqueMesh.position.set(0, 1.06, 0.55);
    plaqueMesh.castShadow = true;
    plaqueMesh.renderOrder = 4;
    bottleRoot.add(plaqueMesh);

    // Part G: Bottle Shoulder Glass Dome
    const shoulderGeo = new THREE.CylinderGeometry(0.28, 0.56, 0.16, 8);
    shoulderGeo.rotateY(Math.PI / 8);
    const shoulderMesh = new THREE.Mesh(shoulderGeo, glassMat);
    shoulderMesh.position.y = 2.01;
    shoulderMesh.renderOrder = 3;
    bottleRoot.add(shoulderMesh);

    // Part H: Metallic Neck Collar & Fluted Trim
    const neckGroup = new THREE.Group();
    neckGroup.position.y = 2.12;
    const collarGeo = new THREE.CylinderGeometry(0.23, 0.25, 0.18, 32);
    const collarMesh = new THREE.Mesh(collarGeo, metalMat);
    collarMesh.castShadow = true;
    neckGroup.add(collarMesh);

    const collarRingGeo = new THREE.TorusGeometry(0.245, 0.022, 12, 36);
    const collarRing = new THREE.Mesh(collarRingGeo, metalMat);
    collarRing.rotation.x = Math.PI / 2;
    collarRing.position.y = -0.07;
    neckGroup.add(collarRing);
    bottleRoot.add(neckGroup);

    // Part I: Precision Atomizer Nozzle + Orifice
    const atomizerGroup = new THREE.Group();
    atomizerGroup.position.y = 2.3;
    const nozzleGeo = new THREE.CylinderGeometry(0.145, 0.16, 0.22, 24);
    const nozzleMesh = new THREE.Mesh(nozzleGeo, metalMat);
    nozzleMesh.castShadow = true;
    atomizerGroup.add(nozzleMesh);

    const orificeGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.03, 16);
    orificeGeo.rotateX(Math.PI / 2);
    const orificeMat = new THREE.MeshStandardMaterial({ color: 0x111015, roughness: 0.4, metalness: 0.6 });
    const orificeMesh = new THREE.Mesh(orificeGeo, orificeMat);
    orificeMesh.position.set(0, 0.02, 0.145);
    atomizerGroup.add(orificeMesh);
    bottleRoot.add(atomizerGroup);

    // Part J: Weighted Sculpted Magnetic Cap (Crown + Beveled Octagon + Top Medallion)
    const capGroup = new THREE.Group();
    capGroup.position.y = 2.48;

    const capMainGeo = new THREE.CylinderGeometry(0.37, 0.34, 0.56, 8);
    capMainGeo.rotateY(Math.PI / 8);
    const capMain = new THREE.Mesh(capMainGeo, metalMat);
    capMain.castShadow = true;
    capGroup.add(capMain);

    const capCrownGeo = new THREE.CylinderGeometry(0.32, 0.37, 0.08, 8);
    capCrownGeo.rotateY(Math.PI / 8);
    const capCrown = new THREE.Mesh(capCrownGeo, metalMat);
    capCrown.position.y = 0.32;
    capGroup.add(capCrown);

    const capInsetGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.02, 24);
    const capInsetMat = new THREE.MeshStandardMaterial({
      color: 0x141218,
      roughness: 0.32,
      metalness: 0.6,
    });
    const capInset = new THREE.Mesh(capInsetGeo, capInsetMat);
    capInset.position.y = 0.365;
    capGroup.add(capInset);
    bottleRoot.add(capGroup);

    // 3. Ambient Golden Aroma Motes (InstancedMesh)
    const MOTE_COUNT = 36;
    const moteGeo = new THREE.OctahedronGeometry(0.032, 0);
    const moteMat = new THREE.MeshStandardMaterial({
      color: 0xf6d38a,
      emissive: 0xd4a857,
      emissiveIntensity: 0.65,
      roughness: 0.2,
      metalness: 0.8,
    });
    const motesMesh = new THREE.InstancedMesh(moteGeo, moteMat, MOTE_COUNT);
    motesMesh.frustumCulled = false;

    const moteData = Array.from({ length: MOTE_COUNT }, (_, i) => ({
      angle: (i / MOTE_COUNT) * Math.PI * 2,
      radius: 1.25 + (i % 5) * 0.28,
      speed: 0.16 + (i % 4) * 0.06,
      heightOffset: -0.9 + (i / MOTE_COUNT) * 2.9,
      bobAmp: 0.08 + (i % 3) * 0.05,
      scale: 0.65 + (i % 4) * 0.25,
    }));
    scene.add(motesMesh);

    // 4. Volumetric Spray Mist Particle Plume (Points)
    const MIST_COUNT = 150;
    const mistPositions = new Float32Array(MIST_COUNT * 3);
    const mistAlphas = new Float32Array(MIST_COUNT);
    const mistVelocities: { vx: number; vy: number; vz: number; life: number; maxLife: number }[] = [];

    for (let i = 0; i < MIST_COUNT; i++) {
      mistPositions[i * 3] = 0;
      mistPositions[i * 3 + 1] = -99; // hidden offscreen until sprayed
      mistPositions[i * 3 + 2] = 0;
      mistAlphas[i] = 0;
      mistVelocities.push({ vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1 });
    }

    const mistGeo = new THREE.BufferGeometry();
    mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPositions, 3));
    const mistMat = new THREE.PointsMaterial({
      size: 0.22,
      map: particleTex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: new THREE.Color(stateRef.current.perfume.accentHex),
    });
    const mistPoints = new THREE.Points(mistGeo, mistMat);
    mistPoints.frustumCulled = false;
    bottleRoot.add(mistPoints);

    const launchSprayPlume = () => {
      stateRef.current.sprayPulse = 1.85; // Keep cap raised while spraying
      mistMat.color.set(stateRef.current.perfume.accentHex);
      for (let i = 0; i < MIST_COUNT; i++) {
        const spread = 0.42;
        const speed = 1.6 + Math.random() * 2.2;
        const angle = Math.random() * Math.PI * 2;
        const coneR = Math.random() * spread;

        mistPositions[i * 3] = (Math.random() - 0.5) * 0.03;
        mistPositions[i * 3 + 1] = 2.33 + (Math.random() - 0.5) * 0.03;
        mistPositions[i * 3 + 2] = 0.16;

        mistVelocities[i].vx = Math.cos(angle) * coneR * speed;
        mistVelocities[i].vy = 0.25 + Math.sin(angle) * coneR * speed * 0.75 + Math.random() * 0.35;
        mistVelocities[i].vz = speed;
        mistVelocities[i].life = 0.01;
        mistVelocities[i].maxLife = 0.9 + Math.random() * 0.85;
      }
      mistGeo.attributes.position.needsUpdate = true;
    };
    sceneRefs.current.triggerSpray = launchSprayPlume;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // ResizeObserver for crisp layout integrity
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Animation Loop with Software-WebGL Pacing (afterDraw)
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

    // Current animated damped values
    let currentExplode = 0;
    let capLift = 0;

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const st = stateRef.current;

      // 1. Smoothly damp exploded view separation
      currentExplode = THREE.MathUtils.damp(currentExplode, st.exploded, 6, delta);

      // 2. Spray cap animation countdown
      if (st.sprayPulse > 0) {
        st.sprayPulse = Math.max(0, st.sprayPulse - delta);
      }
      const targetCapLift = st.sprayPulse > 0 ? 0.75 : 0;
      capLift = THREE.MathUtils.damp(capLift, targetCapLift, 7.5, delta);

      // Apply layered mechanical exploded offsets with silky damping
      baseCrystal.position.y = 0.12 - currentExplode * 0.14;
      vesselMesh.position.y = 0.28 + currentExplode * 0.05;
      liquidGroup.position.y = 0.36 + currentExplode * 0.25;
      liquidGroup.rotation.z = Math.sin(elapsed * 1.4) * 0.015;
      plaqueMesh.position.z = 0.55 + currentExplode * 0.42;
      shoulderMesh.position.y = 2.01 + currentExplode * 0.38;
      neckGroup.position.y = 2.12 + currentExplode * 0.62;
      atomizerGroup.position.y = 2.3 + currentExplode * 0.92;
      capGroup.position.y = 2.48 + currentExplode * 1.38 + capLift;
      capGroup.rotation.y = capLift * 0.35;

      // 3. Gentle luxury turntable rotation + floating breath
      if (st.autoRotate && !st.cameraTransitionActive) {
        bottleRoot.rotation.y += delta * 0.32;
      }
      bottleRoot.position.y = -1.33 + Math.sin(elapsed * 1.2) * 0.015;

      // 4. Camera preset smooth interpolation
      if (st.cameraTransitionActive) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, st.cameraTargetPos.x, 5.5, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, st.cameraTargetPos.y, 5.5, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, st.cameraTargetPos.z, 5.5, delta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, st.controlsTargetPos.x, 5.5, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, st.controlsTargetPos.y, 5.5, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, st.controlsTargetPos.z, 5.5, delta);
        if (camera.position.distanceTo(st.cameraTargetPos) < 0.025) {
          st.cameraTransitionActive = false;
        }
      }

      // 5. Update ambient golden motes (zero GC)
      for (let i = 0; i < MOTE_COUNT; i++) {
        const m = moteData[i];
        const ang = m.angle + elapsed * m.speed;
        _dummy.position.set(
          Math.cos(ang) * m.radius,
          m.heightOffset + Math.sin(elapsed * 1.1 + i) * m.bobAmp,
          Math.sin(ang) * m.radius
        );
        _dummy.rotation.set(elapsed * 0.7 + i, elapsed * 0.9, 0);
        _dummy.scale.setScalar(m.scale);
        _dummy.updateMatrix();
        motesMesh.setMatrixAt(i, _dummy.matrix);
      }
      motesMesh.instanceMatrix.needsUpdate = true;

      // 6. Update spray mist plume
      let anyMistAlive = false;
      for (let i = 0; i < MIST_COUNT; i++) {
        const mv = mistVelocities[i];
        if (mv.life > 0 && mv.life < mv.maxLife) {
          anyMistAlive = true;
          mv.life += delta;
          const drag = Math.exp(-delta * 2.4);
          mv.vx *= drag;
          mv.vy = mv.vy * drag + delta * 0.18; // gentle upward warm mist drift
          mv.vz *= drag;
          mistPositions[i * 3] += mv.vx * delta;
          mistPositions[i * 3 + 1] += mv.vy * delta;
          mistPositions[i * 3 + 2] += mv.vz * delta;
        } else if (mv.life >= mv.maxLife) {
          mv.life = 0;
          mistPositions[i * 3 + 1] = -99;
          anyMistAlive = true;
        }
      }
      if (anyMistAlive) {
        mistGeo.attributes.position.needsUpdate = true;
      }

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
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      envTex.dispose();
      plinthTex.dispose();
      shadowTex.dispose();
      particleTex.dispose();
      sceneRefs.current.labelTex?.dispose();
      baseCrystalGeo.dispose();
      baseTrimGeo.dispose();
      vesselGeo.dispose();
      liquidGeo.dispose();
      tubeGeo.dispose();
      plaqueGeo.dispose();
      shoulderGeo.dispose();
      collarGeo.dispose();
      collarRingGeo.dispose();
      nozzleGeo.dispose();
      orificeGeo.dispose();
      capMainGeo.dispose();
      capCrownGeo.dispose();
      capInsetGeo.dispose();
      moteGeo.dispose();
      mistGeo.dispose();
      plinthGeo.dispose();
      plinthRingGeo.dispose();
      contactShadowGeo.dispose();
      glassMat.dispose();
      liquidMat.dispose();
      metalMat.dispose();
      plaqueMat.dispose();
      plinthMat.dispose();
      contactShadowMat.dispose();
      tubeMat.dispose();
      orificeMat.dispose();
      capInsetMat.dispose();
      moteMat.dispose();
      mistMat.dispose();
      renderer.dispose();
    };
  }, []);

  // React to selected perfume or metal finish changes without resetting camera
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs.glassMat || !refs.liquidMat || !refs.metalMat || !refs.plaqueMat) return;

    const palette = FINISH_PALETTES[finish];
    refs.metalMat.color.setHex(palette.color);
    refs.metalMat.roughness = palette.roughness;
    refs.metalMat.metalness = palette.metalness;

    _color.set(perfume.glassTint);
    refs.glassMat.color.copy(_color);
    refs.glassMat.roughness = perfume.silhouette === 'alabaster' ? 0.34 : 0.05;

    _color.set(perfume.liquidColor);
    refs.glassMat.attenuationColor.copy(_color);
    refs.liquidMat.color.copy(_color);
    refs.liquidMat.emissive.copy(_color);

    if (refs.rimLight) {
      refs.rimLight.color.set(perfume.accentHex);
    }

    const newLabel = createLabelTexture(perfume, palette.hex);
    if (refs.renderer) {
      newLabel.anisotropy = refs.renderer.capabilities.getMaxAnisotropy();
    }
    const oldTex = refs.labelTex;
    refs.plaqueMat.map = newLabel;
    refs.plaqueMat.needsUpdate = true;
    refs.labelTex = newLabel;
    oldTex?.dispose();
  }, [perfume, finish]);

  // Trigger 3D spray animation when parent triggers sprayTrigger
  useEffect(() => {
    if (sprayTrigger > 0) {
      sceneRefs.current.triggerSpray?.();
      playSpraySound();
      onSprayComplete?.();
    }
  }, [sprayTrigger, onSprayComplete]);

  const handleCameraPreset = (preset: CameraPreset) => {
    setActivePreset(preset);
    const cfg = CAMERA_PRESETS[preset];
    stateRef.current.cameraTargetPos.set(...cfg.pos);
    stateRef.current.controlsTargetPos.set(...cfg.target);
    stateRef.current.cameraTransitionActive = true;
  };

  const handleLocalSpray = () => {
    setInternalSprayCount((c) => c + 1);
    sceneRefs.current.triggerSpray?.();
    playSpraySound();
  };

  return (
    <div className="relative h-[500px] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#0B0A0D] lg:h-[600px]">
      {/* Dedicated Empty WebGL Mount Container */}
      <div
        ref={mountRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
        aria-label={`${perfume.name} 3D interaktiv flakon sahnasi`}
      />

      {/* Fallback if WebGL context is lost */}
      {contextLost && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#0B0A0D] p-6 text-center">
          <p className="font-display text-2xl font-semibold text-[#F5F2EB]">{perfume.name}</p>
          <p className="mt-2 text-xs text-[#A39E93]">
            3D sahna vaqtincha to‘xtatildi. Sahifani yangilab qayta urining.
          </p>
        </div>
      )}

      {/* Minimal Top-Left Spec Label (Non-obstructive) */}
      <div className="pointer-events-none absolute top-4 left-4 z-10 flex flex-col gap-0.5">
        <span className="text-[11px] font-medium tracking-wider text-[#D4A857] uppercase">
          360° Interaktiv Flakon
        </span>
        <span className="font-display text-2xl font-semibold text-[#F5F2EB]">
          {perfume.name}
        </span>
        <span className="text-xs text-[#A39E93]">
          {perfume.concentration} · {perfume.concentrationPercent}% essensiya
        </span>
      </div>

      {/* Collapsible Bottom Control Dock (Zero Viewport Occlusion, no backdrop-filter) */}
      <div
        className={`absolute bottom-4 left-1/2 z-20 w-[min(680px,94%)] -translate-x-1/2 transition-transform duration-300 ease-out ${
          dockCollapsed ? 'translate-y-[calc(100%-26px)]' : 'translate-y-0'
        }`}
      >
        {/* Collapse / Zen Mode Toggle Tab */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="flex items-center gap-1.5 rounded-t-lg border border-b-0 border-white/12 bg-[#141318] px-3.5 py-1 text-[11px] font-medium text-[#C8C2B6] transition-colors hover:text-[#F5F2EB] whitespace-nowrap"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="h-3.5 w-3.5 text-[#D4A857]" />
                <span>Boshqaruvni ochish (H)</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5 text-[#D4A857]" />
                <span>Sahnani toza ko‘rish (H)</span>
              </>
            )}
          </button>
        </div>

        {/* Main Dock Panel */}
        <div className="rounded-xl border border-white/12 bg-[#141318]/95 px-4 py-3 shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Metal Finish Swatches */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-medium text-[#A39E93] whitespace-nowrap">Metall:</span>
              <div className="flex items-center gap-1.5">
                {(Object.keys(FINISH_PALETTES) as MetalFinish[]).map((key) => {
                  const item = FINISH_PALETTES[key];
                  const active = finish === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onFinishChange(key)}
                      title={item.label}
                      aria-label={`${item.label} metall qoplamasi`}
                      className={`h-6 w-6 rounded-full border transition-transform ${
                        active ? 'scale-110 border-[#F5F2EB] ring-2 ring-[#D4A857]/60' : 'border-white/20 hover:scale-105'
                      }`}
                      style={{ backgroundColor: item.hex }}
                    />
                  );
                })}
              </div>
            </div>

            {/* Camera Presets */}
            <div className="flex items-center gap-1 rounded-lg bg-[#0B0A0D] p-1 border border-white/8">
              {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleCameraPreset(preset)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                    activePreset === preset
                      ? 'bg-[#D4A857] text-[#0B0A0D]'
                      : 'text-[#A39E93] hover:text-[#F5F2EB]'
                  }`}
                >
                  {CAMERA_PRESETS[preset].label}
                </button>
              ))}
            </div>

            {/* Action Buttons: Spray & Auto-Rotate */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleLocalSpray}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4A857] px-3 py-1.5 text-xs font-semibold text-[#0B0A0D] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Sepish{internalSprayCount > 0 ? ` (${internalSprayCount})` : ''}</span>
              </button>

              <button
                type="button"
                onClick={() => setAutoRotate((v) => !v)}
                aria-label="Avtomatik aylanish"
                title="Avtomatik aylanish"
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  autoRotate
                    ? 'border-[#D4A857]/60 bg-[#D4A857]/15 text-[#F5F2EB]'
                    : 'border-white/15 bg-[#0B0A0D] text-[#A39E93] hover:text-[#F5F2EB]'
                }`}
              >
                <RotateCw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Exploded Anatomy Slider */}
          <div className="mt-2.5 flex items-center gap-3 border-t border-white/8 pt-2.5">
            <label
              htmlFor="exploded-slider"
              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#A39E93] whitespace-nowrap shrink-0"
            >
              <Layers className="h-3.5 w-3.5 text-[#D4A857]" />
              <span>3D Tuzilish</span>
            </label>
            <input
              id="exploded-slider"
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={exploded}
              onChange={(e) => setExploded(parseFloat(e.target.value))}
              className="h-1.5 w-full cursor-pointer accent-[#D4A857]"
            />
            <span className="w-10 text-right font-mono text-[11px] text-[#F5F2EB] tabular-nums">
              {Math.round(exploded * 100)}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
