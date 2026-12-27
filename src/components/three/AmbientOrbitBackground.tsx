import { useEffect, useRef } from 'react';
import * as THREE from 'three';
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
  overview: { camX: 0, camY: 0.2, camZ: 15.6, logoX: 0.9, logoY: 0.95, logoScale: 1.0 },
  'card-studio': { camX: -1.4, camY: 0.7, camZ: 14.5, logoX: -1.0, logoY: 1.85, logoScale: 0.88 },
  profile: { camX: 1.2, camY: -0.2, camZ: 16.0, logoX: 1.5, logoY: 1.4, logoScale: 0.85 },
  analytics: { camX: 0.2, camY: 1.1, camZ: 14.2, logoX: 0.4, logoY: 2.0, logoScale: 0.9 },
  connections: { camX: -0.8, camY: 0.1, camZ: 16.2, logoX: 0.9, logoY: 1.5, logoScale: 0.86 },
  hardware: { camX: 1.1, camY: 0.5, camZ: 14.8, logoX: -0.4, logoY: 1.6, logoScale: 0.92 },
  settings: { camX: 0, camY: 1.4, camZ: 17.2, logoX: 0.6, logoY: 1.2, logoScale: 0.82 },
};

function createGlowTexture(inner: string, mid: string, outer: string): THREE.CanvasTexture {
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, inner);
  g.addColorStop(0.24, mid);
  g.addColorStop(0.62, outer);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}

// Samples the iconic NOID. dot-matrix logo into 3D coordinates (same as earlier landing hero)
function sampleNoidDotMatrix(): THREE.Vector3[] {
  const canvas = document.createElement('canvas');
  const w = 180;
  const h = 48;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#fff';
  ctx.font = '900 35px "Space Grotesk", Arial Black, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('NOID.', w / 2, h / 2 + 1);

  const img = ctx.getImageData(0, 0, w, h).data;
  const pts: THREE.Vector3[] = [];
  const stepX = 3.2;
  const stepY = 3.2;
  for (let y = 2; y < h - 2; y += stepY) {
    for (let x = 4; x < w - 4; x += stepX) {
      const ix = Math.floor(x);
      const iy = Math.floor(y);
      if (img[(iy * w + ix) * 4] > 110) {
        const nx = (x / w - 0.5) * 16.2;
        const ny = -(y / h - 0.5) * 4.5;
        const nz = Math.cos((nx / 10.5) * 0.85) * 1.1;
        pts.push(new THREE.Vector3(nx, ny, nz));
      }
    }
  }
  return pts;
}

// Builds the sleek wireframe NOID landing spaceship/interceptor craft
function buildSpaceship(glowTex: THREE.CanvasTexture): THREE.Group {
  const ship = new THREE.Group();

  const bodyVerts = new Float32Array([
    // Nose to wings (top delta silhouette)
    0, 0, 1.05, -0.78, -0.05, -0.62, 0, 0.22, -0.25,
    0, 0, 1.05, 0.78, -0.05, -0.62, 0, 0.22, -0.25,
    // Underbelly
    0, 0, 1.05, -0.78, -0.05, -0.62, 0, -0.14, -0.35,
    0, 0, 1.05, 0.78, -0.05, -0.62, 0, -0.14, -0.35,
    // Tail stabilizers
    -0.36, 0.02, -0.35, -0.68, 0.34, -0.75, -0.45, -0.04, -0.68,
    0.36, 0.02, -0.35, 0.68, 0.34, -0.75, 0.45, -0.04, -0.68,
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(bodyVerts, 3));
  geo.computeVertexNormals();

  const hull = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({
      color: 0x0e0e14,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    })
  );
  const wire = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({
      color: 0xff2b3a,
      wireframe: true,
      transparent: true,
      opacity: 0.92,
    })
  );
  ship.add(hull);
  ship.add(wire);

  // Twin crimson thruster glow sprites
  [-0.22, 0.22].forEach((tx) => {
    const thruster = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xff1e2d,
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      })
    );
    thruster.position.set(tx, 0.0, -0.78);
    thruster.scale.set(0.55, 0.55, 1);
    ship.add(thruster);
  });

  // Silver center cockpit glint
  const glint = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffffff,
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    })
  );
  glint.position.set(0, 0.22, 0.1);
  glint.scale.set(0.32, 0.32, 1);
  ship.add(glint);

  return ship;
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
    warpBoostRef.current = Math.max(warpBoostRef.current, 0.65);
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
    camera.position.set(0, 0.2, 15.6);

    const renderer = new THREE.WebGLRenderer({
      antialias: highQuality,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, highQuality ? 2 : 1.25));
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const glowCrimson = createGlowTexture(
      'rgba(255,220,225,1)',
      'rgba(255,34,48,0.9)',
      'rgba(255,14,28,0.18)'
    );
    const glowHot = createGlowTexture(
      'rgba(255,255,255,1)',
      'rgba(255,65,80,0.92)',
      'rgba(255,20,36,0.22)'
    );

    // =========================================================================
    // 1. FULL-BLEED CUSTOM GLSL VOLUMETRIC NEBULA BACKDROP (No Planet!)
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
          float t = uTime * 0.14;
          vec2 q = vec2(fbm(p + vec2(0.0, t)), fbm(p + vec2(4.2, -t * 0.8)));
          float f = fbm(p + 1.8 * q + vec2(t * 0.4, 2.3));
          float aura = exp(-length(uv - vec2(0.15, 0.08) - uMouse * 0.08) * 1.45);
          float bottomAura = exp(-length(uv - vec2(0.0, -0.95)) * 1.6);

          vec3 col = vec3(0.018, 0.018, 0.028);
          col = mix(col, vec3(0.30, 0.02, 0.06), smoothstep(0.26, 0.84, f) * (0.4 + aura * 0.7));
          col += vec3(0.95, 0.09, 0.17) * pow(max(0.0, f - 0.45), 2.15) * (0.55 + uWarp * 0.75) * (0.3 + aura * 1.1 + bottomAura * 0.5);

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
          pos.z += wave * 1.0 + ripple * (0.3 + uWarp * 0.85);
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
          gl_FragColor = vec4(col, gridMask * fadeEdge * fadeDepth * (0.24 + uWarp * 0.22));
        }
      `,
    });
    const gridMesh = new THREE.Mesh(gridGeo, gridMat);
    gridMesh.rotation.x = -Math.PI * 0.43;
    gridMesh.position.set(0, -6.2, -10);
    scene.add(gridMesh);

    // =========================================================================
    // 3. ICONIC DOT-MATRIX NOID. CONSTELLATION LOGO (Replaces Planet!)
    // =========================================================================
    const logoGroup = new THREE.Group();
    logoGroup.position.set(0.9, 0.95, -5.8);
    scene.add(logoGroup);

    const rawPts = sampleNoidDotMatrix();
    const nodes = rawPts.map((p, idx) => ({
      home: p.clone(),
      pos: p.clone(),
      vel: new THREE.Vector3(),
      phase: idx * 0.13 + Math.random() * 1.1,
    }));

    const nodePositions = new Float32Array(nodes.length * 3);
    const nodeColors = new Float32Array(nodes.length * 3);
    const nodeGeo = new THREE.BufferGeometry();
    nodeGeo.setAttribute('position', new THREE.BufferAttribute(nodePositions, 3));
    nodeGeo.setAttribute('color', new THREE.BufferAttribute(nodeColors, 3));

    const nodeMat = new THREE.PointsMaterial({
      size: highQuality ? 0.6 : 0.54,
      map: glowHot,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const nodePoints = new THREE.Points(nodeGeo, nodeMat);
    logoGroup.add(nodePoints);

    // Delicate constellation lines connecting nearby dot-matrix nodes
    const linePairs: Array<[number, number]> = [];
    for (let i = 0; i < nodes.length; i++) {
      let c = 0;
      for (let j = i + 1; j < nodes.length; j++) {
        if (nodes[i].home.distanceTo(nodes[j].home) < 0.76 && c < 3) {
          linePairs.push([i, j]);
          c++;
        }
      }
    }
    const linePositions = new Float32Array(linePairs.length * 6);
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
    const lineMat = new THREE.LineBasicMaterial({
      color: 0xff1e2d,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const lineSegments = new THREE.LineSegments(lineGeo, lineMat);
    logoGroup.add(lineSegments);

    // Expanding warp shockwave ring behind logo on tab switch / Warp Pulse
    const shockGeo = new THREE.RingGeometry(2.2, 2.55, 72);
    const shockMat = new THREE.MeshBasicMaterial({
      color: 0xff2a3a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const shockRing = new THREE.Mesh(shockGeo, shockMat);
    shockRing.position.z = -1.2;
    logoGroup.add(shockRing);

    // =========================================================================
    // 4. NOID LANDING WIREFRAME SPACESHIP CRAFT + GLOWING TRAIL
    // =========================================================================
    const ship = buildSpaceship(glowHot);
    ship.scale.setScalar(1.15);
    scene.add(ship);

    // Subtle trail ribbon behind spaceship
    const trailLen = 28;
    const trailPositions = new Float32Array(trailLen * 3);
    const trailPts: THREE.Vector3[] = Array.from({ length: trailLen }, () => new THREE.Vector3(-4, -2, -2));
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
    const trailMat = new THREE.LineBasicMaterial({
      color: 0xff2b3a,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const trailLine = new THREE.Line(trailGeo, trailMat);
    scene.add(trailLine);

    // =========================================================================
    // 5. DEEP 3D PARALLAX STARFIELD + FLOATING WIREFRAME SHARDS
    // =========================================================================
    const starCount = highQuality ? 780 : 340;
    const starPos = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 56;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 32;
      starPos[i * 3 + 2] = -2 - Math.random() * 26;
      const pick = Math.random();
      if (pick > 0.78) {
        starColors[i * 3] = 1.0;
        starColors[i * 3 + 1] = 0.25;
        starColors[i * 3 + 2] = 0.34;
      } else if (pick > 0.48) {
        starColors[i * 3] = 0.8;
        starColors[i * 3 + 1] = 0.82;
        starColors[i * 3 + 2] = 0.88;
      } else {
        starColors[i * 3] = 0.9;
        starColors[i * 3 + 1] = 0.1;
        starColors[i * 3 + 2] = 0.18;
      }
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starMat = new THREE.PointsMaterial({
      size: highQuality ? 0.26 : 0.22,
      map: glowCrimson,
      vertexColors: true,
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    const shardMat = new THREE.MeshBasicMaterial({
      color: 0xff1e2d,
      wireframe: true,
      transparent: true,
      opacity: 0.26,
    });
    const shards: Array<{ mesh: THREE.Mesh; baseY: number; speed: number; rx: number; ry: number }> = [];
    for (let i = 0; i < (highQuality ? 14 : 8); i++) {
      const g = i % 2 === 0 ? new THREE.OctahedronGeometry(0.24 + Math.random() * 0.26, 0) : new THREE.TetrahedronGeometry(0.22 + Math.random() * 0.24, 0);
      const m = new THREE.Mesh(g, shardMat);
      const y = (Math.random() - 0.5) * 15;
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
      // Scale dot-matrix logo cleanly on narrow mobile viewports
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

      camera.position.x += (target.camX + mouse.x * 1.05 - camera.position.x) * 0.04;
      camera.position.y += (target.camY + mouse.y * 0.65 - camera.position.y) * 0.04;
      camera.position.z += ((target.camZ + (isMobile ? 4.5 : 0) - warp * 1.2) - camera.position.z) * 0.05;
      camera.lookAt(mouse.x * 0.25, 0.2 + mouse.y * 0.15, -5.5);

      const mobileScale = isMobile ? 0.68 : 1;
      logoGroup.position.x += ((isMobile ? 0 : target.logoX) - logoGroup.position.x) * 0.04;
      logoGroup.position.y += (target.logoY + Math.sin(t * 0.55) * 0.18 - logoGroup.position.y) * 0.04;
      const sTarget = target.logoScale * mobileScale;
      logoGroup.scale.setScalar(logoGroup.scale.x + (sTarget - logoGroup.scale.x) * 0.05);
      logoGroup.rotation.y = mouse.x * 0.12 + Math.sin(t * 0.35) * 0.05;
      logoGroup.rotation.x = -mouse.y * 0.06;

      // Update shaders
      nebulaMat.uniforms.uTime.value = t * mul;
      nebulaMat.uniforms.uMouse.value.set(mouse.x, mouse.y);
      nebulaMat.uniforms.uWarp.value = warp;
      gridMat.uniforms.uTime.value = t * mul;
      gridMat.uniforms.uWarp.value = warp;

      // Animate NOID. dot-matrix nodes with traveling white-hot crimson wave + cursor repulsion
      const posAttr = nodeGeo.getAttribute('position') as THREE.BufferAttribute;
      const colAttr = nodeGeo.getAttribute('color') as THREE.BufferAttribute;
      const cx = mouse.x * 7.8;
      const cy = mouse.y * 4.2;

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const tx = n.home.x + Math.sin(t * 1.05 + n.phase) * 0.055 * mul;
        const ty = n.home.y + Math.cos(t * 1.35 + n.home.x * 0.45) * 0.07 * mul;
        const tz = n.home.z;

        n.vel.x += (tx - n.pos.x) * 6.0 * dt;
        n.vel.y += (ty - n.pos.y) * 6.0 * dt;
        n.vel.z += (tz - n.pos.z) * 6.0 * dt;

        const dx = n.pos.x - cx;
        const dy = n.pos.y - cy;
        const dSq = dx * dx + dy * dy;
        if (dSq < 4.2 && dSq > 0.01) {
          const d = Math.sqrt(dSq);
          const f = (1 - d / 2.05) * 2.2 * dt;
          n.vel.x += (dx / d) * f;
          n.vel.y += (dy / d) * f;
        }
        n.vel.multiplyScalar(0.86);
        n.pos.add(n.vel);
        posAttr.setXYZ(i, n.pos.x, n.pos.y, n.pos.z);

        const sweep = Math.sin(n.home.x * 0.52 - t * (2.0 + warp * 2.5)) * 0.5 + 0.5;
        const hot = sweep > 0.8;
        colAttr.setXYZ(
          i,
          1.0,
          Math.min(1, hot ? 0.55 + (sweep - 0.8) * 2.2 : 0.12 + sweep * 0.16),
          Math.min(1, hot ? 0.62 + (sweep - 0.8) * 1.9 : 0.15 + sweep * 0.12)
        );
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

      // Animate NOID landing spaceship cruising on a graceful figure-8 orbital arc
      const orbitT = t * (0.48 + warp * 0.55) * mul;
      const sx = Math.sin(orbitT) * (isMobile ? 4.4 : 7.8);
      const sy = -2.1 + Math.sin(orbitT * 2.0) * 1.35 + mouse.y * 0.35;
      const sz = -1.6 + Math.cos(orbitT) * 2.8;

      const nx = Math.sin(orbitT + 0.08) * (isMobile ? 4.4 : 7.8);
      const ny = -2.1 + Math.sin((orbitT + 0.08) * 2.0) * 1.35 + mouse.y * 0.35;
      const nz = -1.6 + Math.cos(orbitT + 0.08) * 2.8;

      ship.position.set(sx, sy, sz);
      ship.lookAt(nx, ny, nz);
      ship.rotateZ(-Math.cos(orbitT) * 0.45);

      // Update glowing engine trail
      trailPts.pop();
      trailPts.unshift(ship.position.clone());
      const tAttr = trailGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < trailLen; i++) {
        tAttr.setXYZ(i, trailPts[i].x, trailPts[i].y, trailPts[i].z);
      }
      tAttr.needsUpdate = true;

      // Warp Shockwave ring
      if (shockwaveRef.current < 1.35) {
        shockwaveRef.current += dt * 0.85;
        const p = Math.min(1, shockwaveRef.current);
        shockRing.scale.setScalar(1 + p * 6.5);
        shockMat.opacity = (1 - p) * 0.82;
      } else {
        shockMat.opacity = 0;
      }

      // Forward-streaming parallax starfield
      const sArr = starGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < starCount; i++) {
        let z = sArr.getZ(i) + dt * (0.6 + warp * 12.5) * mul;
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
      trailGeo.dispose();
      trailMat.dispose();
      shockGeo.dispose();
      shockMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      shardMat.dispose();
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
