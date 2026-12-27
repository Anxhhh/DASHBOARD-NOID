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

const ROUTE_CAMERA_TARGETS: Record<
  DashboardRoute,
  { camX: number; camY: number; camZ: number; coreX: number; coreY: number; coreZ: number; coreScale: number }
> = {
  overview: { camX: 0, camY: 0.4, camZ: 15.5, coreX: 5.2, coreY: -0.6, coreZ: -6.5, coreScale: 1.05 },
  'card-studio': { camX: -1.8, camY: 1.1, camZ: 14.0, coreX: -6.2, coreY: -1.8, coreZ: -7.5, coreScale: 0.92 },
  profile: { camX: 1.4, camY: -0.3, camZ: 16.0, coreX: 6.4, coreY: 1.6, coreZ: -8.0, coreScale: 0.88 },
  analytics: { camX: 0.3, camY: 1.8, camZ: 13.4, coreX: 0.0, coreY: -3.2, coreZ: -7.2, coreScale: 1.25 },
  connections: { camX: -1.0, camY: 0.2, camZ: 16.2, coreX: 6.8, coreY: -2.0, coreZ: -7.5, coreScale: 0.95 },
  hardware: { camX: 1.6, camY: 0.8, camZ: 14.4, coreX: -5.4, coreY: 1.2, coreZ: -6.8, coreScale: 1.08 },
  settings: { camX: 0, camY: 2.2, camZ: 17.5, coreX: 0.0, coreY: -1.0, coreZ: -9.5, coreScale: 0.85 },
};

function createSoftGlowSprite(inner: string, mid: string, outer: string): THREE.CanvasTexture {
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
    // Gentle camera warp feel when switching views
    warpBoostRef.current = Math.max(warpBoostRef.current, 0.72);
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
    scene.fog = new THREE.FogExp2(0x040406, 0.022);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 140);
    camera.position.set(0, 0.4, 15.5);

    const renderer = new THREE.WebGLRenderer({
      antialias: highQuality,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, highQuality ? 2 : 1.25));
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const glowCrimson = createSoftGlowSprite(
      'rgba(255,215,220,1)',
      'rgba(255,30,45,0.88)',
      'rgba(255,14,28,0.16)'
    );
    const glowWhite = createSoftGlowSprite(
      'rgba(255,255,255,1)',
      'rgba(210,218,235,0.75)',
      'rgba(180,30,45,0.08)'
    );

    // =========================================================================
    // 1. FULL-BLEED CUSTOM GLSL VOLUMETRIC NEBULA / PLASMA HORIZON BACKDROP
    // =========================================================================
    const nebulaGeo = new THREE.PlaneGeometry(76, 46, 1, 1);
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
          vec2 p = uv * vec2(1.6, 1.0);
          p -= uMouse * 0.14;

          float t = uTime * 0.14;
          vec2 q = vec2(
            fbm(p + vec2(0.0, t)),
            fbm(p + vec2(4.2, -t * 0.8))
          );
          float f = fbm(p + 1.8 * q + vec2(t * 0.4, 2.3));

          float radial = length(uv - vec2(0.28, -0.45) - uMouse * 0.08);
          float aura = exp(-radial * 1.45);
          float secondAura = exp(-length(uv - vec2(-0.68, 0.58)) * 2.0);

          vec3 voidCol = vec3(0.02, 0.02, 0.03);
          vec3 deepCrimson = vec3(0.32, 0.02, 0.06);
          vec3 hotCrimson = vec3(0.95, 0.10, 0.18);
          vec3 silverMist = vec3(0.16, 0.18, 0.24);

          vec3 col = voidCol;
          col = mix(col, deepCrimson, smoothstep(0.28, 0.82, f) * (0.45 + aura * 0.72));
          col += hotCrimson * pow(max(0.0, f - 0.44), 2.1) * (0.65 + uWarp * 0.75) * (0.35 + aura * 1.25);
          col += silverMist * smoothstep(0.42, 0.88, q.x) * secondAura * 0.35;

          float vig = smoothstep(1.9, 0.35, length(uv * vec2(0.9, 1.0)));
          gl_FragColor = vec4(col * vig, 0.92);
        }
      `,
    });
    const nebulaMesh = new THREE.Mesh(nebulaGeo, nebulaMat);
    nebulaMesh.position.set(0, 0, -24);
    scene.add(nebulaMesh);

    // =========================================================================
    // 2. INFINITE SPATIAL WARP GRID FLOOR (Synth-Tactical Horizon Plane)
    // =========================================================================
    const gridGeo = new THREE.PlaneGeometry(88, 64, highQuality ? 52 : 30, highQuality ? 38 : 24);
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
          float ripple = sin(length(pos.xy) * 0.28 - uTime * (1.4 + uWarp * 2.5));
          pos.z += wave * 1.15 + ripple * (0.35 + uWarp * 0.95);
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
          vec2 g = abs(fract(vUv * vec2(38.0, 28.0) - vec2(0.0, uTime * 0.32)) - 0.5) / fwidth(vUv * vec2(38.0, 28.0));
          float line = min(g.x, g.y);
          float gridMask = 1.0 - min(line, 1.0);
          float fadeEdge = smoothstep(0.0, 0.3, vUv.x) * smoothstep(1.0, 0.7, vUv.x);
          float fadeDepth = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
          vec3 col = mix(vec3(0.45, 0.04, 0.08), vec3(1.0, 0.16, 0.24), clamp((vElev + 1.2) * 0.45, 0.0, 1.0));
          float alpha = gridMask * fadeEdge * fadeDepth * (0.24 + uWarp * 0.22);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    const gridMesh = new THREE.Mesh(gridGeo, gridMat);
    gridMesh.rotation.x = -Math.PI * 0.43;
    gridMesh.position.set(0, -6.2, -10);
    scene.add(gridMesh);

    // =========================================================================
    // 3. MULTI-RING SPATIAL ASTROLABE & QUANTUM PLASMA CORE
    // =========================================================================
    const coreGroup = new THREE.Group();
    coreGroup.position.set(5.2, -0.6, -6.5);
    scene.add(coreGroup);

    // Inner obsidian sphere with animated crimson plasma veins & Fresnel rim
    const coreGeo = new THREE.SphereGeometry(2.85, highQuality ? 64 : 36, highQuality ? 48 : 28);
    const coreMat = new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        uTime: { value: 0 },
        uWarp: { value: 0 },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        varying vec3 vLocal;
        void main() {
          vLocal = position;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mv.xyz;
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uWarp;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        varying vec3 vLocal;
        void main() {
          float ndotv = clamp(dot(vNormal, normalize(vViewPos)), 0.0, 1.0);
          float fresnel = pow(1.0 - ndotv, 2.35);
          float bands = sin(vLocal.y * 8.0 - uTime * 2.1 + sin(vLocal.x * 3.0 + uTime)) * 0.5 + 0.5;
          float vein = smoothstep(0.84, 0.99, bands);
          float lat = smoothstep(0.94, 1.0, abs(sin(vLocal.y * 3.5)));
          vec3 col = vec3(0.03, 0.02, 0.03);
          col += vec3(0.95, 0.08, 0.16) * (fresnel * (1.25 + uWarp * 0.7));
          col += vec3(1.0, 0.25, 0.32) * (vein * 0.28 + lat * 0.14) * (0.4 + fresnel);
          gl_FragColor = vec4(col, 0.88);
        }
      `,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreGroup.add(coreMesh);

    // Outer geodesic icosahedron energy cage
    const cageGeo = new THREE.IcosahedronGeometry(3.45, 2);
    const cageMat = new THREE.MeshBasicMaterial({
      color: 0xff1e2d,
      wireframe: true,
      transparent: true,
      opacity: 0.18,
    });
    const cage = new THREE.Mesh(cageGeo, cageMat);
    coreGroup.add(cage);

    // Halo sprite behind core
    const coreHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowCrimson,
        color: 0xff1e2d,
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    coreHalo.scale.set(16, 16, 1);
    coreGroup.add(coreHalo);

    // Counter-rotating Gyroscope Astrolabe Rings
    const ringSpecs = [
      { r: 4.3, tube: 0.024, color: 0xff1e2d, opacity: 0.55, rx: 1.15, ry: 0.2, speed: 0.26 },
      { r: 5.4, tube: 0.015, color: 0xc7c9d1, opacity: 0.22, rx: 0.62, ry: -0.45, speed: -0.18 },
      { r: 6.5, tube: 0.02, color: 0xff3b49, opacity: 0.32, rx: 1.48, ry: 0.35, speed: 0.12 },
    ];
    const rings: Array<{ mesh: THREE.Mesh; speed: number; bead: THREE.Mesh; radius: number }> = [];
    const beadGeo = new THREE.SphereGeometry(0.11, 12, 12);

    ringSpecs.forEach((spec, idx) => {
      const rGeo = new THREE.TorusGeometry(spec.r, spec.tube, 10, 128);
      const rMat = new THREE.MeshBasicMaterial({
        color: spec.color,
        transparent: true,
        opacity: spec.opacity,
        blending: THREE.AdditiveBlending,
      });
      const ring = new THREE.Mesh(rGeo, rMat);
      ring.rotation.set(spec.rx, spec.ry, idx * 0.7);
      coreGroup.add(ring);

      const bMat = new THREE.MeshBasicMaterial({ color: idx === 1 ? 0xffffff : 0xff3b49 });
      const bead = new THREE.Mesh(beadGeo, bMat);
      ring.add(bead);
      rings.push({ mesh: ring, speed: spec.speed, bead, radius: spec.r });
    });

    // Expanding Warp Shockwave Ring emitted on route change / Warp Pulse click
    const shockGeo = new THREE.RingGeometry(2.6, 2.95, 72);
    const shockMat = new THREE.MeshBasicMaterial({
      color: 0xff2a3a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const shockRing = new THREE.Mesh(shockGeo, shockMat);
    coreGroup.add(shockRing);

    // =========================================================================
    // 4. DEEP 3D PARALLAX STARFIELD + CRIMSON PHOTON EMBERS
    // =========================================================================
    const starCount = highQuality ? 820 : 380;
    const starPos = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 56;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 32;
      starPos[i * 3 + 2] = -2 - Math.random() * 26;
      const isHot = Math.random() > 0.78;
      const isSilver = Math.random() > 0.55;
      if (isHot) {
        starColors[i * 3] = 1.0;
        starColors[i * 3 + 1] = 0.25;
        starColors[i * 3 + 2] = 0.32;
      } else if (isSilver) {
        starColors[i * 3] = 0.78;
        starColors[i * 3 + 1] = 0.8;
        starColors[i * 3 + 2] = 0.86;
      } else {
        starColors[i * 3] = 0.92;
        starColors[i * 3 + 1] = 0.12;
        starColors[i * 3 + 2] = 0.18;
      }
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starMat = new THREE.PointsMaterial({
      size: highQuality ? 0.28 : 0.24,
      map: glowWhite,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // =========================================================================
    // 5. FLOATING WIREFRAME POLYHEDRAL SHARDS (Spatial Depth Foreground)
    // =========================================================================
    const shardMat = new THREE.MeshBasicMaterial({
      color: 0xff1e2d,
      wireframe: true,
      transparent: true,
      opacity: 0.28,
    });
    const silverShardMat = new THREE.MeshBasicMaterial({
      color: 0xc7c9d1,
      wireframe: true,
      transparent: true,
      opacity: 0.16,
    });
    const shards: Array<{
      mesh: THREE.Mesh;
      baseY: number;
      speed: number;
      rx: number;
      ry: number;
    }> = [];
    const shardCount = highQuality ? 18 : 10;
    for (let i = 0; i < shardCount; i++) {
      const geo =
        i % 3 === 0
          ? new THREE.OctahedronGeometry(0.28 + Math.random() * 0.34, 0)
          : i % 3 === 1
            ? new THREE.TetrahedronGeometry(0.26 + Math.random() * 0.28, 0)
            : new THREE.IcosahedronGeometry(0.22 + Math.random() * 0.22, 0);
      const mesh = new THREE.Mesh(geo, i % 3 === 0 ? silverShardMat : shardMat);
      const y = (Math.random() - 0.5) * 16;
      mesh.position.set((Math.random() - 0.5) * 32, y, -3.5 - Math.random() * 11);
      scene.add(mesh);
      shards.push({
        mesh,
        baseY: y,
        speed: 0.35 + Math.random() * 0.55,
        rx: (Math.random() - 0.5) * 0.015,
        ry: (Math.random() - 0.5) * 0.018,
      });
    }

    // Pointer & Scroll tracking
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    let scrollNorm = 0;
    const onMove = (e: PointerEvent) => {
      mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.ty = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    const onScroll = () => {
      const maxS = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollNorm = Math.min(1, window.scrollY / maxS);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let raf = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const mul = reducedMotion ? 0.25 : 1;

      mouse.x += (mouse.tx - mouse.x) * 0.045;
      mouse.y += (mouse.ty - mouse.y) * 0.045;

      // Decay warp pulse smoothly
      warpBoostRef.current = Math.max(0, warpBoostRef.current - dt * 1.15);
      const warp = warpBoostRef.current;

      // Route-reactive spatial camera & core gliding
      const target = ROUTE_CAMERA_TARGETS[routeRef.current] || ROUTE_CAMERA_TARGETS.overview;
      const targetCamX = target.camX + mouse.x * 1.15;
      const targetCamY = target.camY + mouse.y * 0.72 - scrollNorm * 1.4;
      const targetCamZ = target.camZ - warp * 1.25;

      camera.position.x += (targetCamX - camera.position.x) * 0.04;
      camera.position.y += (targetCamY - camera.position.y) * 0.04;
      camera.position.z += (targetCamZ - camera.position.z) * 0.05;
      camera.lookAt(mouse.x * 0.35, -0.4 + mouse.y * 0.2, -5.5);

      coreGroup.position.x += (target.coreX - coreGroup.position.x) * 0.035;
      coreGroup.position.y += (target.coreY + Math.sin(t * 0.7) * 0.28 - coreGroup.position.y) * 0.035;
      coreGroup.position.z += (target.coreZ - coreGroup.position.z) * 0.035;
      const curScale = coreGroup.scale.x + (target.coreScale - coreGroup.scale.x) * 0.04;
      coreGroup.scale.setScalar(curScale);

      // Update shaders
      nebulaMat.uniforms.uTime.value = t * mul;
      nebulaMat.uniforms.uMouse.value.set(mouse.x, mouse.y);
      nebulaMat.uniforms.uWarp.value = warp;

      gridMat.uniforms.uTime.value = t * mul;
      gridMat.uniforms.uWarp.value = warp;

      coreMat.uniforms.uTime.value = t * mul;
      coreMat.uniforms.uWarp.value = warp;

      // Rotate astrolabe & core
      coreMesh.rotation.y += dt * (0.12 + warp * 0.8) * mul;
      cage.rotation.y -= dt * (0.09 + warp * 0.5) * mul;
      cage.rotation.x += dt * 0.045 * mul;
      coreHalo.scale.setScalar(15.5 + Math.sin(t * 1.4) * 1.2 + warp * 4.5);
      (coreHalo.material as THREE.SpriteMaterial).opacity = 0.42 + warp * 0.26;

      rings.forEach((r, idx) => {
        r.mesh.rotation.z += dt * (r.speed + warp * (idx % 2 === 0 ? 1.1 : -0.9)) * mul;
        const ang = t * (0.7 + idx * 0.22) * mul;
        r.bead.position.set(Math.cos(ang) * r.radius, Math.sin(ang) * r.radius, 0);
      });

      // Warp Shockwave ring
      if (shockwaveRef.current < 1.35) {
        shockwaveRef.current += dt * 0.82;
        const p = Math.min(1, shockwaveRef.current);
        shockRing.scale.setScalar(1 + p * 6.5);
        shockRing.lookAt(camera.position);
        shockMat.opacity = (1 - p) * 0.82;
      } else {
        shockMat.opacity = 0;
      }

      // Forward-streaming parallax starfield
      const sArr = starGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < starCount; i++) {
        let z = sArr.getZ(i) + dt * (0.55 + warp * 12.0) * mul;
        if (z > 4) z = -26;
        sArr.setZ(i, z);
      }
      sArr.needsUpdate = true;
      stars.rotation.z += dt * 0.009 * mul;

      // Floating shards
      for (const sh of shards) {
        sh.mesh.rotation.x += sh.rx * (1 + warp * 2) * mul;
        sh.mesh.rotation.y += sh.ry * (1 + warp * 2) * mul;
        sh.mesh.position.y = sh.baseY + Math.sin(t * sh.speed + sh.mesh.position.x) * 0.45 * mul;
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      nebulaGeo.dispose();
      nebulaMat.dispose();
      gridGeo.dispose();
      gridMat.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      cageGeo.dispose();
      cageMat.dispose();
      beadGeo.dispose();
      shockGeo.dispose();
      shockMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      shardMat.dispose();
      silverShardMat.dispose();
      glowCrimson.dispose();
      glowWhite.dispose();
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
