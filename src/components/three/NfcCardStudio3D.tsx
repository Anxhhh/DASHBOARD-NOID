import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { CARD_FINISHES } from '../../data/orbitData';
import type { CardFinishId, OrbitProfile } from '../../types/orbit';

interface NfcCardStudio3DProps {
  profile: OrbitProfile;
  finishId: CardFinishId;
  flipSignal: number;
  pulseSignal: number;
}

function drawRoundedRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function buildFrontTexture(profile: OrbitProfile, finishId: CardFinishId): THREE.CanvasTexture {
  const finish = CARD_FINISHES[finishId];
  const W = 1024;
  const H = 640;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Base gradient fill matching metal finish
  const bg = ctx.createLinearGradient(0, 0, W, H);
  if (finishId === 'obsidian') {
    bg.addColorStop(0, '#181920');
    bg.addColorStop(0.52, '#0c0c11');
    bg.addColorStop(1, '#070709');
  } else if (finishId === 'crimson') {
    bg.addColorStop(0, '#780e19');
    bg.addColorStop(0.45, '#3b070d');
    bg.addColorStop(1, '#1a0407');
  } else if (finishId === 'titanium') {
    bg.addColorStop(0, '#5a5f6e');
    bg.addColorStop(0.48, '#363a45');
    bg.addColorStop(1, '#1f2229');
  } else {
    bg.addColorStop(0, '#e5e7ef');
    bg.addColorStop(0.48, '#a6abb8');
    bg.addColorStop(1, '#6f7483');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle brushed metal micro-lines
  ctx.strokeStyle = finishId === 'chrome' ? 'rgba(0,0,0,0.045)' : 'rgba(255,255,255,0.025)';
  ctx.lineWidth = 1;
  for (let y = 0; y < H; y += 3) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Subtle crimson geometric orbital arc
  ctx.save();
  ctx.strokeStyle = finishId === 'chrome' ? 'rgba(255,30,45,0.45)' : 'rgba(255,30,45,0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(W * 0.88, H * 0.88, 360, Math.PI, Math.PI * 1.68);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(W * 0.88, H * 0.88, 420, Math.PI * 1.05, Math.PI * 1.62);
  ctx.strokeStyle = finishId === 'chrome' ? 'rgba(15,15,20,0.16)' : 'rgba(255,255,255,0.08)';
  ctx.stroke();
  ctx.restore();

  // Hairline inner perimeter border
  ctx.strokeStyle = finishId === 'chrome' ? 'rgba(10,10,15,0.22)' : 'rgba(255,255,255,0.11)';
  ctx.lineWidth = 2;
  drawRoundedRectPath(ctx, 28, 28, W - 56, H - 56, 26);
  ctx.stroke();

  // Dot-matrix corner accent
  ctx.fillStyle = finishId === 'chrome' ? 'rgba(255,30,45,0.42)' : 'rgba(255,30,45,0.34)';
  for (let gx = 0; gx < 9; gx++) {
    for (let gy = 0; gy < 5; gy++) {
      ctx.beginPath();
      ctx.arc(W - 196 + gx * 16, 70 + gy * 16, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Top-left NOID. wordmark
  ctx.font = '700 84px "Space Grotesk", sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillStyle = finish.textColor;
  ctx.fillText('NOID', 64, 58);
  const nw = ctx.measureText('NOID').width;
  ctx.fillStyle = '#ff1e2d';
  ctx.fillText('.', 64 + nw + 2, 58);

  // Subtitle eyebrow
  ctx.font = '500 18px "DM Mono", monospace';
  ctx.fillStyle = finishId === 'chrome' ? 'rgba(10,10,15,0.68)' : 'rgba(255,255,255,0.52)';
  ctx.fillText('ORBIT // SMART METAL IDENTITY', 66, 152);

  // Metallic NFC Chip visual on mid-left
  const cx = 72;
  const cy = 250;
  ctx.save();
  drawRoundedRectPath(ctx, cx, cy, 94, 70, 12);
  ctx.fillStyle = finishId === 'chrome' ? '#1c1d24' : 'rgba(255,255,255,0.06)';
  ctx.fill();
  ctx.strokeStyle = '#ff1e2d';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx + 30, cy);
  ctx.lineTo(cx + 30, cy + 70);
  ctx.moveTo(cx + 64, cy);
  ctx.lineTo(cx + 64, cy + 70);
  ctx.moveTo(cx, cy + 25);
  ctx.lineTo(cx + 30, cy + 25);
  ctx.moveTo(cx + 64, cy + 45);
  ctx.lineTo(cx + 94, cy + 45);
  ctx.strokeStyle = finishId === 'chrome' ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();

  // NFC wave glyph next to chip
  ctx.strokeStyle = '#ff1e2d';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(cx + 120, cy + 35, 14 + i * 11, -Math.PI * 0.32, Math.PI * 0.32);
    ctx.stroke();
  }

  // User Display Name & Handle
  ctx.font = '700 44px "Space Grotesk", sans-serif';
  ctx.fillStyle = finish.textColor;
  ctx.fillText(profile.displayName.toUpperCase(), 66, 422, W - 132);

  ctx.font = '500 20px "DM Mono", monospace';
  ctx.fillStyle = '#ff1e2d';
  const handleTxt = profile.handle.toUpperCase();
  ctx.fillText(handleTxt, 66, 484);

  const hw = ctx.measureText(handleTxt).width;
  const maxRoleW = W - 132 - hw;
  ctx.fillStyle = finishId === 'chrome' ? 'rgba(10,10,15,0.65)' : 'rgba(255,255,255,0.58)';
  ctx.fillText(`  //  ${profile.role.toUpperCase()}`, 66 + hw, 484, Math.max(120, maxRoleW));

  // Bottom bar metadata
  ctx.font = '500 18px "DM Mono", monospace';
  ctx.fillStyle = finishId === 'chrome' ? 'rgba(10,10,15,0.6)' : 'rgba(255,255,255,0.45)';
  if (profile.showSerialFront) {
    ctx.fillText(profile.serial, 66, 558);
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = finishId === 'chrome' ? '#ff1e2d' : '#ff3b49';
  ctx.fillText(`${profile.wave} · ${finish.tag}`, W - 66, 558);
  ctx.textAlign = 'left';

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function buildBackTexture(profile: OrbitProfile, finishId: CardFinishId): THREE.CanvasTexture {
  const finish = CARD_FINISHES[finishId];
  const W = 1024;
  const H = 640;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, W, H);
  if (finishId === 'obsidian') {
    bg.addColorStop(0, '#09090d');
    bg.addColorStop(1, '#14151c');
  } else if (finishId === 'crimson') {
    bg.addColorStop(0, '#220508');
    bg.addColorStop(1, '#4f0912');
  } else if (finishId === 'titanium') {
    bg.addColorStop(0, '#272a33');
    bg.addColorStop(1, '#474c59');
  } else {
    bg.addColorStop(0, '#9fa4b2');
    bg.addColorStop(1, '#d8dbe4');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle top crimson stripe
  ctx.fillStyle = '#ff1e2d';
  ctx.fillRect(0, 0, W, 6);

  // Inner frame
  ctx.strokeStyle = finishId === 'chrome' ? 'rgba(10,10,15,0.2)' : 'rgba(255,255,255,0.1)';
  ctx.lineWidth = 2;
  drawRoundedRectPath(ctx, 28, 28, W - 56, H - 56, 26);
  ctx.stroke();

  // Left tagline & URL
  ctx.font = '700 40px "Space Grotesk", sans-serif';
  ctx.fillStyle = finish.textColor;
  ctx.textBaseline = 'top';
  ctx.fillText('IDENTITY BEYOND', 72, 168);
  ctx.fillText('REALITY', 72, 218);

  const rw = ctx.measureText('REALITY').width;
  ctx.fillStyle = '#ff1e2d';
  ctx.fillText('.', 72 + rw + 2, 218);

  ctx.font = '500 20px "DM Mono", monospace';
  ctx.fillStyle = finishId === 'chrome' ? 'rgba(10,10,15,0.68)' : 'rgba(255,255,255,0.58)';
  ctx.fillText(profile.tagline, 72, 296);

  ctx.fillStyle = '#ff1e2d';
  ctx.fillText(`wearenoid.com/${profile.handle}`, 72, 396);

  ctx.font = '500 17px "DM Mono", monospace';
  ctx.fillStyle = finishId === 'chrome' ? 'rgba(10,10,15,0.55)' : 'rgba(255,255,255,0.42)';
  ctx.fillText('TAP OR SCAN MATRIX  ·  NO APP REQUIRED', 72, 434);
  ctx.fillText(`SN // ${profile.serial}   ·   NTAG424 DNA`, 72, 548);

  // Right deterministic crisp QR code matrix
  if (profile.showQrBack) {
    const qSize = 248;
    const qx = W - qSize - 76;
    const qy = 176;
    drawRoundedRectPath(ctx, qx - 20, qy - 20, qSize + 40, qSize + 40, 18);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#ff1e2d';
    ctx.lineWidth = 3;
    ctx.stroke();

    const cells = 15;
    const cell = qSize / cells;
    let seed = 4219 + profile.handle.length * 137;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const drawFinder = (fx: number, fy: number) => {
      ctx.fillStyle = '#09090d';
      ctx.fillRect(qx + fx * cell, qy + fy * cell, cell * 4, cell * 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(qx + (fx + 0.7) * cell, qy + (fy + 0.7) * cell, cell * 2.6, cell * 2.6);
      ctx.fillStyle = '#ff1e2d';
      ctx.fillRect(qx + (fx + 1.35) * cell, qy + (fy + 1.35) * cell, cell * 1.3, cell * 1.3);
    };

    ctx.fillStyle = '#09090d';
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        const inTL = r < 5 && c < 5;
        const inTR = r < 5 && c >= cells - 5;
        const inBL = r >= cells - 5 && c < 5;
        if (inTL || inTR || inBL) continue;
        if (rand() > 0.44) {
          ctx.fillRect(qx + c * cell + 1, qy + r * cell + 1, cell - 2, cell - 2);
        }
      }
    }
    drawFinder(0, 0);
    drawFinder(cells - 4, 0);
    drawFinder(0, cells - 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function createStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#09090e');

  const panelGeo = new THREE.PlaneGeometry(14, 6);
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  const redMat = new THREE.MeshBasicMaterial({ color: 0xff2233, side: THREE.DoubleSide });
  const coolMat = new THREE.MeshBasicMaterial({ color: 0xc2c9e0, side: THREE.DoubleSide });

  const top = new THREE.Mesh(panelGeo, whiteMat);
  top.position.set(0, 7, 2);
  top.rotation.x = Math.PI / 2;
  envScene.add(top);

  const sideRed = new THREE.Mesh(panelGeo, redMat);
  sideRed.position.set(-8, 1, 1);
  sideRed.rotation.y = Math.PI / 2;
  envScene.add(sideRed);

  const sideCool = new THREE.Mesh(panelGeo, coolMat);
  sideCool.position.set(8, -1, 2);
  sideCool.rotation.y = -Math.PI / 2;
  envScene.add(sideCool);

  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  panelGeo.dispose();
  whiteMat.dispose();
  redMat.dispose();
  coolMat.dispose();
  return rt.texture;
}

export function NfcCardStudio3D({
  profile,
  finishId,
  flipSignal,
  pulseSignal,
}: NfcCardStudio3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const materialsRef = useRef<{
    body?: THREE.MeshPhysicalMaterial;
    front?: THREE.MeshPhysicalMaterial;
    back?: THREE.MeshPhysicalMaterial;
  }>({});
  const stateRef = useRef({
    rotY: -0.22,
    rotX: 0.08,
    targetRotY: -0.22,
    targetRotX: 0.08,
    dragging: false,
    lastX: 0,
    lastY: 0,
    pulseProgress: 1.5,
  });

  useEffect(() => {
    if (flipSignal > 0) {
      stateRef.current.targetRotY += Math.PI;
    }
  }, [flipSignal]);

  useEffect(() => {
    if (pulseSignal > 0) {
      stateRef.current.pulseProgress = 0;
    }
  }, [pulseSignal]);

  // Update textures & PBR material when profile/finish changes
  useEffect(() => {
    const mats = materialsRef.current;
    if (!mats.body || !mats.front || !mats.back) return;
    const finish = CARD_FINISHES[finishId];

    mats.body.color.set(finish.baseColor);
    mats.body.metalness = finish.metalness;
    mats.body.roughness = finish.roughness;
    mats.body.clearcoat = finish.clearcoat;

    const oldFront = mats.front.map;
    const newFront = buildFrontTexture(profile, finishId);
    mats.front.map = newFront;
    mats.front.metalness = finish.metalness * 0.65;
    mats.front.roughness = Math.max(0.16, finish.roughness);
    mats.front.clearcoat = finish.clearcoat;
    mats.front.needsUpdate = true;
    oldFront?.dispose();

    const oldBack = mats.back.map;
    const newBack = buildBackTexture(profile, finishId);
    mats.back.map = newBack;
    mats.back.metalness = finish.metalness * 0.65;
    mats.back.roughness = Math.max(0.16, finish.roughness);
    mats.back.clearcoat = finish.clearcoat;
    mats.back.needsUpdate = true;
    oldBack?.dispose();
  }, [profile, finishId]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 460;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 60);
    camera.position.set(0, 0.15, 7.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    container.appendChild(renderer.domElement);

    const envTex = createStudioEnvironment(renderer);
    scene.environment = envTex;

    // Studio Lighting Rig
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
    keyLight.position.set(4, 5, 6);
    scene.add(keyLight);

    const rimRed = new THREE.PointLight(0xff1e2d, 22, 18);
    rimRed.position.set(-4.2, -1.6, 3.2);
    scene.add(rimRed);

    const fillLight = new THREE.PointLight(0x8899cc, 10, 16);
    fillLight.position.set(4.5, 2.5, -2.5);
    scene.add(fillLight);

    // Card Dimensions (ISO CR80 aspect ratio ~ 1.586:1)
    const cw = 3.8;
    const ch = 2.38;
    const radius = 0.22;
    const depth = 0.065;

    const shape = new THREE.Shape();
    shape.moveTo(-cw / 2 + radius, -ch / 2);
    shape.lineTo(cw / 2 - radius, -ch / 2);
    shape.quadraticCurveTo(cw / 2, -ch / 2, cw / 2, -ch / 2 + radius);
    shape.lineTo(cw / 2, ch / 2 - radius);
    shape.quadraticCurveTo(cw / 2, ch / 2, cw / 2 - radius, ch / 2);
    shape.lineTo(-cw / 2 + radius, ch / 2);
    shape.quadraticCurveTo(-cw / 2, ch / 2, -cw / 2, ch / 2 - radius);
    shape.lineTo(-cw / 2, -ch / 2 + radius);
    shape.quadraticCurveTo(-cw / 2, -ch / 2, -cw / 2 + radius, -ch / 2);

    const finish = CARD_FINISHES[finishId];
    const bodyGeo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.016,
      bevelSegments: 4,
    });
    bodyGeo.center();

    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(finish.baseColor),
      metalness: finish.metalness,
      roughness: finish.roughness,
      clearcoat: finish.clearcoat,
      clearcoatRoughness: 0.16,
    });

    const cardGroup = new THREE.Group();
    const slab = new THREE.Mesh(bodyGeo, bodyMat);
    cardGroup.add(slab);

    // Rounded face shape normalized UVs for front/back artwork
    const faceShapeGeo = new THREE.ShapeGeometry(shape, 16);
    const pos = faceShapeGeo.attributes.position;
    const uvs = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uvs[i * 2] = (pos.getX(i) + cw / 2) / cw;
      uvs[i * 2 + 1] = (pos.getY(i) + ch / 2) / ch;
    }
    faceShapeGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));

    const frontTex = buildFrontTexture(profile, finishId);
    const backTex = buildBackTexture(profile, finishId);

    const frontMat = new THREE.MeshPhysicalMaterial({
      map: frontTex,
      metalness: finish.metalness * 0.65,
      roughness: Math.max(0.16, finish.roughness),
      clearcoat: finish.clearcoat,
      clearcoatRoughness: 0.15,
    });
    const frontMesh = new THREE.Mesh(faceShapeGeo, frontMat);
    frontMesh.position.z = depth / 2 + 0.02;
    cardGroup.add(frontMesh);

    const backMat = new THREE.MeshPhysicalMaterial({
      map: backTex,
      metalness: finish.metalness * 0.65,
      roughness: Math.max(0.16, finish.roughness),
      clearcoat: finish.clearcoat,
      clearcoatRoughness: 0.15,
    });
    const backMesh = new THREE.Mesh(faceShapeGeo, backMat);
    backMesh.rotation.y = Math.PI;
    backMesh.position.z = -(depth / 2 + 0.02);
    cardGroup.add(backMesh);

    materialsRef.current = { body: bodyMat, front: frontMat, back: backMat };
    scene.add(cardGroup);

    // NFC Shockwave Rings emitted from card chip when tapped
    const rings: THREE.Mesh[] = [];
    const ringGeo = new THREE.RingGeometry(0.45, 0.5, 64);
    for (let i = 0; i < 3; i++) {
      const rMat = new THREE.MeshBasicMaterial({
        color: 0xff1e2d,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(ringGeo, rMat);
      ring.position.set(-1.12, 0.12, 0.12);
      cardGroup.add(ring);
      rings.push(ring);
    }

    // Orbit platform subtle ring below card
    const baseRingGeo = new THREE.TorusGeometry(2.6, 0.01, 8, 96);
    const baseRingMat = new THREE.MeshBasicMaterial({
      color: 0xff1e2d,
      transparent: true,
      opacity: 0.25,
    });
    const baseRing = new THREE.Mesh(baseRingGeo, baseRingMat);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = -1.78;
    scene.add(baseRing);

    // Drag interactions
    const onDown = (e: PointerEvent) => {
      stateRef.current.dragging = true;
      stateRef.current.lastX = e.clientX;
      stateRef.current.lastY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (!stateRef.current.dragging) return;
      const dx = e.clientX - stateRef.current.lastX;
      const dy = e.clientY - stateRef.current.lastY;
      stateRef.current.lastX = e.clientX;
      stateRef.current.lastY = e.clientY;
      stateRef.current.targetRotY += dx * 0.0085;
      stateRef.current.targetRotX = THREE.MathUtils.clamp(
        stateRef.current.targetRotX + dy * 0.0065,
        -0.75,
        0.75
      );
    };
    const onUp = () => {
      stateRef.current.dragging = false;
    };
    const onDblClick = () => {
      stateRef.current.targetRotY += Math.PI;
    };

    const el = renderer.domElement;
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('dblclick', onDblClick);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 460;
      const aspect = Math.max(0.5, w / Math.max(1, h));
      camera.aspect = aspect;
      // Pull camera back on narrow portrait containers so full metal card fits cleanly
      camera.position.z = aspect < 1.25 ? 7.2 * (1.28 / aspect) : 7.2;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    onResize();
    const ro = new ResizeObserver(onResize);
    ro.observe(container);
    window.addEventListener('resize', onResize);

    let raf = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const s = stateRef.current;

      // Subtle idle sway when not dragging
      if (!s.dragging) {
        s.targetRotY += Math.sin(t * 0.55) * 0.0008;
      }
      s.rotY += (s.targetRotY - s.rotY) * 0.09;
      s.rotX += (s.targetRotX - s.rotX) * 0.09;

      cardGroup.rotation.y = s.rotY;
      cardGroup.rotation.x = s.rotX + Math.sin(t * 1.1) * 0.03;
      cardGroup.position.y = Math.sin(t * 1.3) * 0.09;

      baseRing.rotation.z = t * 0.16;

      // Expanding NFC tap shockwave
      if (s.pulseProgress < 1.35) {
        s.pulseProgress += dt * 0.95;
        rings.forEach((ring, idx) => {
          const p = Math.max(0, s.pulseProgress - idx * 0.18);
          const mat = ring.material as THREE.MeshBasicMaterial;
          if (p > 0 && p < 1) {
            const sc = 1 + p * 7.5;
            ring.scale.set(sc, sc, 1);
            mat.opacity = (1 - p) * 0.85;
            ring.position.z = 0.12 + p * 0.55;
          } else {
            mat.opacity = 0;
          }
        });
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('dblclick', onDblClick);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      ro.disconnect();
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      envTex.dispose();
      bodyGeo.dispose();
      faceShapeGeo.dispose();
      bodyMat.dispose();
      frontMat.dispose();
      backMat.dispose();
      frontTex.dispose();
      backTex.dispose();
      ringGeo.dispose();
      baseRingGeo.dispose();
      baseRingMat.dispose();
      if (container.contains(el)) {
        container.removeChild(el);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="h-full w-full cursor-grab active:cursor-grabbing select-none touch-none"
      aria-label="Interactive 3D NOID ORBIT metal card"
    />
  );
}
