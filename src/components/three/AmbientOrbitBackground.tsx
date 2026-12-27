import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { NOID_SPACESHIP_DOTS } from '../../data/noidSpaceshipDots';
import type { DashboardRoute } from '../../types/orbit';

interface AmbientOrbitBackgroundProps {
  enabled: boolean;
  highQuality: boolean;
  reducedMotion: boolean;
  route: DashboardRoute;
  warpSignal: number;
}

const ROUTE_TARGETS: Record<
  DashboardRoute,
  { camX: number; camY: number; camZ: number; logoX: number; logoY: number; logoScale: number }
> = {
  overview: { camX: 0, camY: 0.15, camZ: 15.2, logoX: 0.6, logoY: 0.35, logoScale: 1.05 },
  'card-studio': { camX: -1.3, camY: 0.6, camZ: 14.4, logoX: -0.6, logoY: 0.9, logoScale: 0.92 },
  profile: { camX: 1.1, camY: -0.2, camZ: 15.8, logoX: 1.2, logoY: 0.7, logoScale: 0.88 },
  analytics: { camX: 0.2, camY: 0.9, camZ: 14.2, logoX: 0.2, logoY: 1.1, logoScale: 0.94 },
  connections: { camX: -0.8, camY: 0.1, camZ: 16.0, logoX: 0.8, logoY: 0.85, logoScale: 0.9 },
  hardware: { camX: 1.0, camY: 0.4, camZ: 14.6, logoX: -0.3, logoY: 0.95, logoScale: 0.95 },
  settings: { camX: 0, camY: 1.2, camZ: 16.8, logoX: 0.5, logoY: 0.6, logoScale: 0.85 },
};

function createDotGlowTexture(isHot: boolean): THREE.CanvasTexture {
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  if (isHot) {
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.28, 'rgba(255,68,82,0.95)');
    g.addColorStop(0.55, 'rgba(255,20,34,0.42)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
  } else {
    g.addColorStop(0, 'rgba(255,215,220,1)');
    g.addColorStop(0.24, 'rgba(255,34,48,0.88)');
    g.addColorStop(0.6, 'rgba(255,14,28,0.16)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}

// Crisp solid glowing disc texture so the exact NOID spaceship dot grid stays razor sharp!
function createCrispDotTexture(): THREE.CanvasTexture {
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  // Outer soft crimson halo
  const halo = ctx.createRadialGradient(s / 2, s / 2, s * 0.14, s / 2, s / 2, s / 2);
  halo.addColorStop(0, 'rgba(255, 45, 58, 0.95)');
  halo.addColorStop(0.45, 'rgba(255, 22, 36, 0.42)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, s, s);
  // Crisp inner circular dot core matching the uploaded logo
  ctx.beginPath();
  ctx.arc(s / 2, s / 2, s * 0.25, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  const t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}

export function AmbientOrbitBackground({
  enabled,
  highQuality,
  reducedMotion,
  route,
  warpSignal,
}: AmbientOrbitBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const routeRef = useRef<DashboardRoute>(route);
  const warpBoostRef = useRef(0);
  const shockwaveRef = useRef(1.5);

  useEffect(() => {
    routeRef.current = route;
    warpBoostRef.current = Math.max(warpBoostRef.current, 0.6);
  }, [route]);

  useEffect(() => {
    if (warpSignal > 0) {
      warpBoostRef.current = 1.85;
      shockwaveRef.current = 0;
    }
  }, [warpSignal]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !enabled) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x040406, 0.02);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 140);
    camera.position.set(0, 0.15, 15.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: highQuality,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, highQuality ? 2 : 1.25));
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const crispDotTex = createCrispDotTexture();
    const glowCrimson = createDotGlowTexture(false);
    const glowHot = createDotGlowTexture(true);

    // =========================================================================
    // 1. FULL-BLEED CUSTOM GLSL VOLUMETRIC NEBULA BACKDROP
    // =========================================================================
    const nebulaGeo = new THREE.PlaneGeometry(82, 48, 1, 1);
    const nebulaMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0, 0) },
        uWarp: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec2 uMouse;
        uniform float uWarp;
        varying vec2 vUv;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }
        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
          for (int i = 0; i < 4; i++) {
            v += a * noise(p);
            p = rot * p * 2.02;
            a *= 0.5;
          }
          return v;
        }
        void main() {
          vec2 uv = (vUv - 0.5) * 2.0;
          vec2 p = uv * vec2(1.6, 1.0) - uMouse * 0.14;
          float t = uTime * 0.13;
          vec2 q = vec2(fbm(p + vec2(0.0, t)), fbm(p + vec2(4.2, -t * 0.8)));
          float f = fbm(p + 1.8 * q + vec2(t * 0.4, 2.3));
          float aura = exp(-length(uv - vec2(0.08, 0.05) - uMouse * 0.06) * 1.45);
          float bottomAura = exp(-length(uv - vec2(0.0, -0.95)) * 1.6);

          vec3 col = vec3(0.018, 0.018, 0.026);
          col = mix(col, vec3(0.28, 0.02, 0.055), smoothstep(0.26, 0.84, f) * (0.38 + aura * 0.68));
          col += vec3(0.95, 0.09, 0.17) * pow(max(0.0, f - 0.46), 2.2) * (0.5 + uWarp * 0.75) * (0.28 + aura * 1.05 + bottomAura * 0.45);

          float vig = smoothstep(1.95, 0.3, length(uv * vec2(0.92, 1.0)));
          gl_FragColor = vec4(col * vig, 0.94);
        }
      `,
    });
    const nebulaMesh = new THREE.Mesh(nebulaGeo, nebulaMat);
    nebulaMesh.position.set(0, 0, -24);
    scene.add(nebulaMesh);

    // =========================================================================
    // 2. SPATIAL WARP GRID FLOOR
    // =========================================================================
    const gridGeo = new THREE.PlaneGeometry(88, 64, highQuality ? 48 : 28, highQuality ? 34 : 20);
    const gridMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uWarp: { value: 0 },
      },
      vertexShader: `
        uniform float uTime;
        uniform float uWarp;
        varying vec2 vUv;
        varying float vElev;
        void main() {
          vUv = uv;
          vec3 pos = position;
          float wave = sin(pos.x * 0.18 + uTime * 0.75) * cos(pos.y * 0.22 - uTime * 1.05);
          float ripple = sin(length(pos.xy) * 0.28 - uTime * (1.4 + uWarp * 2.4));
          pos.z += wave * 0.95 + ripple * (0.28 + uWarp * 0.8);
          vElev = pos.z;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uWarp;
        varying vec2 vUv;
        varying float vElev;
        void main() {
          vec2 g = abs(fract(vUv * vec2(38.0, 28.0) - vec2(0.0, uTime * 0.34)) - 0.5) / fwidth(vUv * vec2(38.0, 28.0));
          float line = min(g.x, g.y);
          float gridMask = 1.0 - min(line, 1.0);
          float fadeEdge = smoothstep(0.0, 0.28, vUv.x) * smoothstep(1.0, 0.72, vUv.x);
          float fadeDepth = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.22, vUv.y);
          vec3 col = mix(vec3(0.45, 0.04, 0.08), vec3(1.0, 0.16, 0.24), clamp((vElev + 1.1) * 0.45, 0.0, 1.0));
          gl_FragColor = vec4(col, gridMask * fadeEdge * fadeDepth * (0.22 + uWarp * 0.2));
        }
      `,
    });
    const gridMesh = new THREE.Mesh(gridGeo, gridMat);
    gridMesh.rotation.x = -Math.PI * 0.43;
    gridMesh.position.set(0, -6.2, -10);
    scene.add(gridMesh);

    // =========================================================================
    // 3. EXACT OFFICIAL NOID DOT-MATRIX SPACESHIP LOGO (185 exact centroids!)
    // =========================================================================
    const logoGroup = new THREE.Group();
    logoGroup.position.set(0.6, 0.35, -5.2);
    scene.add(logoGroup);

    const spread = 8.4; // Half-width in world units (16.8 wide total!)
    const nodes = NOID_SPACESHIP_DOTS.map(([nx, ny], idx) => {
      const x = nx * spread;
      const y = ny * spread;
      const z = Math.cos(nx * 0.9) * 0.95; // Subtle curved 3D holographic bow
      const v = new THREE.Vector3(x, y, z);
      return {
        home: v.clone(),
        pos: v.clone(),
        vel: new THREE.Vector3(),
        phase: idx * 0.12 + nx * 1.4,
      };
    });

    const nodePositions = new Float32Array(nodes.length * 3);
    const nodeColors = new Float32Array(nodes.length * 3);
    const nodeGeo = new THREE.BufferGeometry();
    nodeGeo.setAttribute('position', new THREE.BufferAttribute(nodePositions, 3));
    nodeGeo.setAttribute('color', new THREE.BufferAttribute(nodeColors, 3));

    // Crisp glowing red circles matching the exact uploaded NOID emblem
    const nodeMat = new THREE.PointsMaterial({
      size: highQuality ? 0.98 : 0.9,
      map: crispDotTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    logoGroup.add(new THREE.Points(nodeGeo, nodeMat));

    // Subtle hexagonal constellation lines linking adjacent dots
    const linePairs: Array<[number, number]> = [];
    for (let i = 0; i < nodes.length; i++) {
      const dists: Array<{ j: number; d: number }> = [];
      for (let j = i + 1; j < nodes.length; j++) {
        const d = nodes[i].home.distanceTo(nodes[j].home);
        if (d < 0.98) dists.push({ j, d });
      }
      dists.sort((a, b) => a.d - b.d);
      dists.slice(0, 3).forEach(({ j }) => linePairs.push([i, j]));
    }
    const linePositions = new Float32Array(linePairs.length * 6);
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
    const lineMat = new THREE.LineBasicMaterial({
      color: 0xff1e2d,
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    logoGroup.add(new THREE.LineSegments(lineGeo, lineMat));

    // Soft ambient crimson halo behind the spaceship emblem
    const logoHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowCrimson,
        color: 0xff1e2d,
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    logoHalo.scale.set(22, 11, 1);
    logoHalo.position.z = -1.6;
    logoGroup.add(logoHalo);

    // Expanding warp shockwave ring behind emblem on Warp Pulse / tab switch
    const shockGeo = new THREE.RingGeometry(2.4, 2.72, 72);
    const shockMat = new THREE.MeshBasicMaterial({
      color: 0xff2a3a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const shockRing = new THREE.Mesh(shockGeo, shockMat);
    shockRing.position.z = -1.4;
    logoGroup.add(shockRing);

    // =========================================================================
    // 4. DEEP 3D PARALLAX STARFIELD + FLOATING WIREFRAME SHARDS
    // =========================================================================
    const starCount = highQuality ? 760 : 340;
    const starPos = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 56;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 32;
      starPos[i * 3 + 2] = -2 - Math.random() * 26;
      const pick = Math.random();
      if (pick > 0.78) {
        starColors[i * 3] = 1.0;
        starColors[i * 3 + 1] = 0.26;
        starColors[i * 3 + 2] = 0.34;
      } else if (pick > 0.48) {
        starColors[i * 3] = 0.8;
        starColors[i * 3 + 1] = 0.82;
        starColors[i * 3 + 2] = 0.88;
      } else {
        starColors[i * 3] = 0.92;
        starColors[i * 3 + 1] = 0.1;
        starColors[i * 3 + 2] = 0.18;
      }
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starMat = new THREE.PointsMaterial({
      size: highQuality ? 0.24 : 0.2,
      map: glowHot,
      vertexColors: true,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    scene.add(new THREE.Points(starGeo, starMat));

    const shardMat = new THREE.MeshBasicMaterial({
      color: 0xff1e2d,
      wireframe: true,
      transparent: true,
      opacity: 0.24,
    });
    const shards: Array<{ mesh: THREE.Mesh; baseY: number; speed: number; rx: number; ry: number }> = [];
    for (let i = 0; i < (highQuality ? 12 : 7); i++) {
      const g = i % 2 === 0 ? new THREE.OctahedronGeometry(0.24 + Math.random() * 0.24, 0) : new THREE.TetrahedronGeometry(0.22 + Math.random() * 0.24, 0);
      const m = new THREE.Mesh(g, shardMat);
      const y = (Math.random() - 0.5) * 14;
      m.position.set((Math.random() - 0.5) * 30, y, -3.5 - Math.random() * 10);
      scene.add(m);
      shards.push({
        mesh: m,
        baseY: y,
        speed: 0.35 + Math.random() * 0.5,
        rx: (Math.random() - 0.5) * 0.014,
        ry: (Math.random() - 0.5) * 0.016,
      });
    }

    // Pointer & resize handling
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = (e: PointerEvent) => {
      mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.ty = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    const resize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', resize);
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let raf = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const mul = reducedMotion ? 0.25 : 1;

      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;

      warpBoostRef.current = Math.max(0, warpBoostRef.current - dt * 1.15);
      const warp = warpBoostRef.current;

      const isMobile = (container.clientWidth || window.innerWidth) < 768;
      const target = ROUTE_TARGETS[routeRef.current] || ROUTE_TARGETS.overview;

      camera.position.x += (target.camX + mouse.x * 1.0 - camera.position.x) * 0.04;
      camera.position.y += (target.camY + mouse.y * 0.6 - camera.position.y) * 0.04;
      camera.position.z += ((target.camZ + (isMobile ? 4.8 : 0) - warp * 1.2) - camera.position.z) * 0.05;
      camera.lookAt(mouse.x * 0.22, 0.1 + mouse.y * 0.14, -5.2);

      // Fit full spaceship dot-matrix logo cleanly on both desktop and mobile
      const mobileScale = isMobile ? 0.62 : 1;
      logoGroup.position.x += ((isMobile ? 0 : target.logoX) - logoGroup.position.x) * 0.04;
      logoGroup.position.y += (target.logoY + Math.sin(t * 0.55) * 0.22 - logoGroup.position.y) * 0.04;
      const sTarget = target.logoScale * mobileScale;
      logoGroup.scale.setScalar(logoGroup.scale.x + (sTarget - logoGroup.scale.x) * 0.05);
      logoGroup.rotation.y = mouse.x * 0.16 + Math.sin(t * 0.35) * 0.06;
      logoGroup.rotation.x = -mouse.y * 0.08 + Math.cos(t * 0.28) * 0.025;

      nebulaMat.uniforms.uTime.value = t * mul;
      nebulaMat.uniforms.uMouse.value.set(mouse.x, mouse.y);
      nebulaMat.uniforms.uWarp.value = warp;
      gridMat.uniforms.uTime.value = t * mul;
      gridMat.uniforms.uWarp.value = warp;

      // Update exact 185 spaceship dot-matrix nodes
      const posAttr = nodeGeo.getAttribute('position') as THREE.BufferAttribute;
      const colAttr = nodeGeo.getAttribute('color') as THREE.BufferAttribute;
      const cx = mouse.x * 8.2;
      const cy = mouse.y * 4.4;

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const tx = n.home.x + Math.sin(t * 0.9 + n.phase) * 0.03 * mul;
        const ty = n.home.y + Math.cos(t * 1.15 + n.home.x * 0.4) * 0.04 * mul;
        const tz = n.home.z + Math.sin(t * 1.2 + n.home.x * 0.5) * 0.12 * mul;

        n.vel.x += (tx - n.pos.x) * 6.5 * dt;
        n.vel.y += (ty - n.pos.y) * 6.5 * dt;
        n.vel.z += (tz - n.pos.z) * 6.5 * dt;

        // Cursor subtle repulsion
        const dx = n.pos.x - cx;
        const dy = n.pos.y - cy;
        const dSq = dx * dx + dy * dy;
        if (dSq < 4.0 && dSq > 0.01) {
          const d = Math.sqrt(dSq);
          const f = (1 - d / 2.0) * 2.0 * dt;
          n.vel.x += (dx / d) * f;
          n.vel.y += (dy / d) * f;
        }
        n.vel.multiplyScalar(0.85);
        n.pos.add(n.vel);
        posAttr.setXYZ(i, n.pos.x, n.pos.y, n.pos.z);

        // Signature white-hot crimson sweep across the arrow silhouette (matching frame_10.jpg!)
        const sweep = Math.sin(n.home.x * 0.46 - t * (1.8 + warp * 2.4)) * 0.5 + 0.5;
        const hot = sweep > 0.82;
        const r = 1.0;
        const g = hot ? 0.55 + (sweep - 0.82) * 2.4 : 0.11 + sweep * 0.14;
        const b = hot ? 0.6 + (sweep - 0.82) * 2.2 : 0.14 + sweep * 0.12;
        colAttr.setXYZ(i, r, Math.min(1, g), Math.min(1, b));
      }
      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;

      const lineAttr = lineGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < linePairs.length; i++) {
        const a = nodes[linePairs[i][0]].pos;
        const b = nodes[linePairs[i][1]].pos;
        lineAttr.setXYZ(i * 2, a.x, a.y, a.z);
        lineAttr.setXYZ(i * 2 + 1, b.x, b.y, b.z);
      }
      lineAttr.needsUpdate = true;

      // Subtle warp pulse scale on logo halo
      logoHalo.scale.set(22 + warp * 5, 11 + warp * 3, 1);

      if (shockwaveRef.current < 1.35) {
        shockwaveRef.current += dt * 0.85;
        const p = Math.min(1, shockwaveRef.current);
        shockRing.scale.setScalar(1 + p * 6.5);
        shockMat.opacity = (1 - p) * 0.82;
      } else {
        shockMat.opacity = 0;
      }

      const sArr = starGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < starCount; i++) {
        let z = sArr.getZ(i) + dt * (0.58 + warp * 12.0) * mul;
        if (z > 4) z = -26;
        sArr.setZ(i, z);
      }
      sArr.needsUpdate = true;

      for (const sh of shards) {
        sh.mesh.rotation.x += sh.rx * mul;
        sh.mesh.rotation.y += sh.ry * mul;
        sh.mesh.position.y = sh.baseY + Math.sin(t * sh.speed + sh.mesh.position.x) * 0.4 * mul;
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', resize);
      renderer.dispose();
      nebulaGeo.dispose();
      nebulaMat.dispose();
      gridGeo.dispose();
      gridMat.dispose();
      nodeGeo.dispose();
      nodeMat.dispose();
      lineGeo.dispose();
      lineMat.dispose();
      shockGeo.dispose();
      shockMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      shardMat.dispose();
      crispDotTex.dispose();
      glowCrimson.dispose();
      glowHot.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [enabled, highQuality, reducedMotion]);

  if (!enabled) return null;
  return (
    <div
      ref={containerRef}
      className="pointer-events-none fixed inset-0 z-0"
      aria-hidden="true"
    />
  );
}
