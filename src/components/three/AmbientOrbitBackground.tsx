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
  variant?: 'dashboard' | 'auth';
}

interface Meteor {
  line: THREE.Line;
  head: THREE.Sprite;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  length: number;
  life: number;
  maxLife: number;
}

const ROUTE_SHIFT: Record<DashboardRoute, { x: number; y: number }> = {
  overview: { x: 0, y: 0 },
  'card-studio': { x: -0.9, y: 0.4 },
  profile: { x: 0.8, y: -0.3 },
  analytics: { x: 0.1, y: 0.7 },
  connections: { x: -0.6, y: -0.2 },
  hardware: { x: 0.7, y: 0.3 },
  settings: { x: 0, y: 0.8 },
};

function createSoftStarTexture(inner: string, mid: string, outer: string): THREE.CanvasTexture {
  const s = 64;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, inner);
  g.addColorStop(0.28, mid);
  g.addColorStop(0.7, outer);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}

function createCrispDotTexture(): THREE.CanvasTexture {
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const halo = ctx.createRadialGradient(s / 2, s / 2, s * 0.14, s / 2, s / 2, s / 2);
  halo.addColorStop(0, 'rgba(255, 45, 58, 0.95)');
  halo.addColorStop(0.45, 'rgba(255, 22, 36, 0.42)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, s, s);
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
  variant = 'dashboard',
}: AmbientOrbitBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const routeRef = useRef<DashboardRoute>(route);
  const warpBoostRef = useRef(0);
  const showerReqRef = useRef(0);

  useEffect(() => {
    routeRef.current = route;
  }, [route]);

  useEffect(() => {
    if (warpSignal > 0) {
      warpBoostRef.current = 1.0;
      showerReqRef.current += 1;
    }
  }, [warpSignal]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !enabled) return;

    const isAuth = variant === 'auth';
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x040406, 0.018);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 140);
    camera.position.set(0, 0, 15.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: highQuality,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, highQuality ? 2 : 1.25));
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const starWhiteTex = createSoftStarTexture(
      'rgba(255,255,255,1)',
      'rgba(218,224,242,0.58)',
      'rgba(180,190,220,0.08)'
    );
    const starCrimsonTex = createSoftStarTexture(
      'rgba(255,220,224,0.95)',
      'rgba(255,34,52,0.55)',
      'rgba(255,16,32,0.06)'
    );
    const bokehTex = createSoftStarTexture(
      'rgba(255,40,56,0.22)',
      'rgba(180,14,30,0.1)',
      'rgba(80,4,14,0.02)'
    );
    const crispDotTex = createCrispDotTexture();

    // =========================================================================
    // 1. CALM, DEEP VOLUMETRIC NEBULA SKY (Subtle, high-contrast for HUD reading)
    // =========================================================================
    const nebulaGeo = new THREE.PlaneGeometry(82, 48, 1, 1);
    const nebulaMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0, 0) },
        uBoost: { value: 0 },
        uIntensity: { value: isAuth ? 0.95 : 0.62 },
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
        uniform float uBoost;
        uniform float uIntensity;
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
          vec2 p = uv * vec2(1.55, 1.0) - uMouse * 0.08;
          float t = uTime * 0.08;
          vec2 q = vec2(fbm(p + vec2(0.0, t)), fbm(p + vec2(3.8, -t * 0.65)));
          float f = fbm(p + 1.5 * q + vec2(t * 0.3, 1.9));

          float glowA = exp(-length(uv - vec2(0.35, -0.55) - uMouse * 0.06) * 1.45);
          float glowB = exp(-length(uv - vec2(-0.55, 0.45) + uMouse * 0.05) * 1.7);

          vec3 col = vec3(0.016, 0.017, 0.026);
          col = mix(col, vec3(0.20, 0.018, 0.045), smoothstep(0.3, 0.85, f) * (0.35 + glowA * 0.72) * uIntensity);
          col += vec3(0.68, 0.07, 0.14) * pow(max(0.0, f - 0.48), 2.3) * (0.38 + uBoost * 0.45) * glowA * uIntensity;
          col += vec3(0.08, 0.1, 0.17) * smoothstep(0.35, 0.85, q.x) * glowB * 0.55;

          float vig = smoothstep(1.9, 0.25, length(uv * vec2(0.92, 1.0)));
          gl_FragColor = vec4(col * vig, 0.96);
        }
      `,
    });
    const nebulaMesh = new THREE.Mesh(nebulaGeo, nebulaMat);
    nebulaMesh.position.set(0, 0, -26);
    scene.add(nebulaMesh);

    // =========================================================================
    // 2. MULTI-LAYER INTERACTIVE STARDUST (Calm, tactile parallax + cursor drift)
    // =========================================================================
    const dustCount = isAuth ? 420 : highQuality ? 1050 : 520;
    const dustBaseX = new Float32Array(dustCount);
    const dustBaseY = new Float32Array(dustCount);
    const dustBaseZ = new Float32Array(dustCount);
    const dustPos = new Float32Array(dustCount * 3);
    const dustCol = new Float32Array(dustCount * 3);
    const dustPhase = new Float32Array(dustCount);
    const dustSpeed = new Float32Array(dustCount);

    for (let i = 0; i < dustCount; i++) {
      const x = (Math.random() - 0.5) * 44;
      const y = (Math.random() - 0.5) * 26;
      const z = -1.5 - Math.random() * 24;
      dustBaseX[i] = x;
      dustBaseY[i] = y;
      dustBaseZ[i] = z;
      dustPos[i * 3] = x;
      dustPos[i * 3 + 1] = y;
      dustPos[i * 3 + 2] = z;
      dustPhase[i] = Math.random() * Math.PI * 2;
      dustSpeed[i] = 0.22 + Math.random() * 0.65;

      const pick = Math.random();
      if (pick > 0.86) {
        // Subtle warm crimson ember mote
        dustCol[i * 3] = 0.98;
        dustCol[i * 3 + 1] = 0.24;
        dustCol[i * 3 + 2] = 0.34;
      } else if (pick > 0.62) {
        // Soft ice-silver star
        dustCol[i * 3] = 0.84;
        dustCol[i * 3 + 1] = 0.88;
        dustCol[i * 3 + 2] = 0.98;
      } else {
        // Quiet dim silver dust
        const dim = 0.42 + Math.random() * 0.36;
        dustCol[i * 3] = dim;
        dustCol[i * 3 + 1] = dim * 1.02;
        dustCol[i * 3 + 2] = dim * 1.1;
      }
    }

    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    dustGeo.setAttribute('color', new THREE.BufferAttribute(dustCol, 3));
    const dustMat = new THREE.PointsMaterial({
      size: highQuality ? 0.2 : 0.18,
      map: starWhiteTex,
      vertexColors: true,
      transparent: true,
      opacity: isAuth ? 0.62 : 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    scene.add(new THREE.Points(dustGeo, dustMat));

    // Distant soft crimson nebula dust clouds (large ultra-faint bokeh orbs)
    const bokehGroup = new THREE.Group();
    const bokehCount = isAuth ? 3 : 6;
    const bokehItems: Array<{ sprite: THREE.Sprite; bx: number; by: number; sp: number; ph: number }> = [];
    for (let i = 0; i < bokehCount; i++) {
      const mat = new THREE.SpriteMaterial({
        map: bokehTex,
        transparent: true,
        opacity: isAuth ? 0.3 : 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sp = new THREE.Sprite(mat);
      const bx = (Math.random() - 0.5) * 28;
      const by = (Math.random() - 0.5) * 14;
      const sz = 9 + Math.random() * 10;
      sp.scale.set(sz, sz, 1);
      sp.position.set(bx, by, -14 - Math.random() * 8);
      bokehGroup.add(sp);
      bokehItems.push({ sprite: sp, bx, by, sp: 0.15 + Math.random() * 0.2, ph: Math.random() * 6.28 });
    }
    scene.add(bokehGroup);

    // =========================================================================
    // 3. INTERACTIVE METEORS / SHOOTING STARS (Dashboard starfield centerpiece!)
    // =========================================================================
    const meteors: Meteor[] = [];
    const meteorGroup = new THREE.Group();
    scene.add(meteorGroup);

    const spawnMeteor = (customOrigin?: THREE.Vector3, isAccent = false) => {
      const start =
        customOrigin ||
        new THREE.Vector3(
          8 + Math.random() * 16,
          6 + Math.random() * 10,
          -4 - Math.random() * 12
        );
      const speed = 13 + Math.random() * 10;
      const angle = Math.PI * (0.76 + Math.random() * 0.08); // graceful diagonal down-left sweep
      const vel = new THREE.Vector3(Math.cos(angle) * speed, Math.sin(angle) * speed, 0);
      const length = 2.4 + Math.random() * 2.8;

      const geo = new THREE.BufferGeometry();
      const verts = new Float32Array(6);
      const colors = new Float32Array(
        isAccent
          ? [1.0, 0.94, 0.96, 1.0, 0.12, 0.22]
          : [1.0, 1.0, 1.0, 0.45, 0.1, 0.18]
      );
      geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      const mat = new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const line = new THREE.Line(geo, mat);
      meteorGroup.add(line);

      const head = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: isAccent ? starCrimsonTex : starWhiteTex,
          transparent: true,
          opacity: 0.92,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      head.scale.setScalar(isAccent ? 0.85 : 0.65);
      head.position.copy(start);
      meteorGroup.add(head);

      meteors.push({
        line,
        head,
        pos: start.clone(),
        vel,
        length,
        life: 0,
        maxLife: 1.15 + Math.random() * 0.85,
      });
    };

    // Subtle initial meteors in dashboard sky so users see spatial depth right away
    if (!isAuth) {
      spawnMeteor(new THREE.Vector3(6, 5.5, -7), true);
      spawnMeteor(new THREE.Vector3(-1, 8, -11), false);
    }

    // =========================================================================
    // 4. AUTH-ONLY: EXACT 185-DOT NOID SPACESHIP EMBLEM (Cleanly hidden on dashboard!)
    // =========================================================================
    let logoGroup: THREE.Group | null = null;
    let nodeGeo: THREE.BufferGeometry | null = null;
    let nodeMat: THREE.PointsMaterial | null = null;
    let lineGeo: THREE.BufferGeometry | null = null;
    let lineMat: THREE.LineBasicMaterial | null = null;
    const logoNodes: Array<{ home: THREE.Vector3; pos: THREE.Vector3; vel: THREE.Vector3; phase: number }> = [];
    const logoLinePairs: Array<[number, number]> = [];

    if (isAuth) {
      logoGroup = new THREE.Group();
      logoGroup.position.set(-2.2, 0.25, -4.5);
      scene.add(logoGroup);

      const spread = 7.4;
      NOID_SPACESHIP_DOTS.forEach(([nx, ny], idx) => {
        const v = new THREE.Vector3(nx * spread, ny * spread, Math.cos(nx * 0.88) * 0.85);
        logoNodes.push({ home: v.clone(), pos: v.clone(), vel: new THREE.Vector3(), phase: idx * 0.12 + nx });
      });

      const nPos = new Float32Array(logoNodes.length * 3);
      const nCol = new Float32Array(logoNodes.length * 3);
      nodeGeo = new THREE.BufferGeometry();
      nodeGeo.setAttribute('position', new THREE.BufferAttribute(nPos, 3));
      nodeGeo.setAttribute('color', new THREE.BufferAttribute(nCol, 3));
      nodeMat = new THREE.PointsMaterial({
        size: highQuality ? 0.94 : 0.86,
        map: crispDotTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.84,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      logoGroup.add(new THREE.Points(nodeGeo, nodeMat));

      for (let i = 0; i < logoNodes.length; i++) {
        const dists: Array<{ j: number; d: number }> = [];
        for (let j = i + 1; j < logoNodes.length; j++) {
          const d = logoNodes[i].home.distanceTo(logoNodes[j].home);
          if (d < 0.88) dists.push({ j, d });
        }
        dists.sort((a, b) => a.d - b.d);
        dists.slice(0, 3).forEach(({ j }) => logoLinePairs.push([i, j]));
      }
      lineGeo = new THREE.BufferGeometry();
      lineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(logoLinePairs.length * 6), 3));
      lineMat = new THREE.LineBasicMaterial({
        color: 0xff1e2d,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      logoGroup.add(new THREE.LineSegments(lineGeo, lineMat));
    }

    // Pointer interactivity (gentle gravity drift + click empty background spawns meteor!)
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = (e: PointerEvent) => {
      mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.ty = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    const onClick = (e: PointerEvent) => {
      if (isAuth) return;
      const target = e.target as HTMLElement | null;
      if (target && target.closest('button, a, input, select, textarea, [role="button"]')) return;
      const wx = ((e.clientX / window.innerWidth) * 2 - 1) * 14 + 3.5;
      const wy = (-(e.clientY / window.innerHeight) * 2 + 1) * 8 + 3.5;
      spawnMeteor(new THREE.Vector3(wx, wy, -5 - Math.random() * 5), true);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onClick, { passive: true });

    const resize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(container);
    window.addEventListener('resize', resize);

    let raf = 0;
    let meteorCooldown = 2.6;
    let lastShower = showerReqRef.current;
    const clock = new THREE.Clock();

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const mul = reducedMotion ? 0.25 : 1;

      mouse.x += (mouse.tx - mouse.x) * 0.04;
      mouse.y += (mouse.ty - mouse.y) * 0.04;

      warpBoostRef.current = Math.max(0, warpBoostRef.current - dt * 0.8);
      const boost = warpBoostRef.current;

      // Trigger meteor shower on Warp Pulse
      if (showerReqRef.current !== lastShower) {
        lastShower = showerReqRef.current;
        for (let i = 0; i < (isAuth ? 3 : 6); i++) {
          spawnMeteor(
            new THREE.Vector3(4 + Math.random() * 18, 4 + Math.random() * 10, -4 - Math.random() * 10),
            i % 2 === 0
          );
        }
      }

      // Periodic calm ambient meteors
      meteorCooldown -= dt;
      if (meteorCooldown <= 0 && !reducedMotion) {
        spawnMeteor(undefined, Math.random() > 0.65);
        meteorCooldown = isAuth ? 4.8 + Math.random() * 3.5 : 2.8 + Math.random() * 2.8;
      }

      // Gentle camera parallax shifted subtly by route
      const shift = isAuth ? { x: 0, y: 0 } : ROUTE_SHIFT[routeRef.current] || ROUTE_SHIFT.overview;
      camera.position.x += (shift.x + mouse.x * 0.72 - camera.position.x) * 0.032;
      camera.position.y += (shift.y + mouse.y * 0.45 - camera.position.y) * 0.032;
      camera.lookAt(mouse.x * 0.12, mouse.y * 0.08, -6);

      nebulaMat.uniforms.uTime.value = t * mul;
      nebulaMat.uniforms.uMouse.value.set(mouse.x, mouse.y);
      nebulaMat.uniforms.uBoost.value = boost;

      // Animate drifting interactive stardust (gentle mouse swirl + slow forward drift)
      const dAttr = dustGeo.attributes.position as THREE.BufferAttribute;
      const mxWorld = mouse.x * 13.5;
      const myWorld = mouse.y * 7.8;

      for (let i = 0; i < dustCount; i++) {
        dustBaseZ[i] += dt * (0.28 + dustSpeed[i] * 0.35 + boost * 5.2) * mul;
        if (dustBaseZ[i] > 3) {
          dustBaseZ[i] = -24;
        }
        const bx = dustBaseX[i] + Math.sin(t * 0.25 + dustPhase[i]) * 0.28;
        const by = dustBaseY[i] + Math.cos(t * 0.22 + dustPhase[i]) * 0.28;

        // Subtle interactive cursor deflection so space feels alive & gentle
        let ox = 0;
        let oy = 0;
        const dx = bx - mxWorld;
        const dy = by - myWorld;
        const dSq = dx * dx + dy * dy;
        if (dSq < 18 && dSq > 0.04) {
          const d = Math.sqrt(dSq);
          const push = (1 - d / 4.24) * 0.85;
          ox = (dx / d) * push;
          oy = (dy / d) * push;
        }
        dAttr.setXYZ(i, bx + ox, by + oy, dustBaseZ[i]);
      }
      dAttr.needsUpdate = true;

      // Soft bokeh drift
      bokehItems.forEach((b) => {
        b.sprite.position.x = b.bx + Math.sin(t * b.sp + b.ph) * 1.4;
        b.sprite.position.y = b.by + Math.cos(t * b.sp * 0.8 + b.ph) * 0.9;
      });

      // Update Meteors / Shooting Stars
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.life += dt;
        if (m.life >= m.maxLife) {
          meteorGroup.remove(m.line);
          meteorGroup.remove(m.head);
          m.line.geometry.dispose();
          (m.line.material as THREE.Material).dispose();
          (m.head.material as THREE.Material).dispose();
          meteors.splice(i, 1);
          continue;
        }
        m.pos.addScaledVector(m.vel, dt);
        m.head.position.copy(m.pos);

        const dir = m.vel.clone().normalize();
        const tail = m.pos.clone().addScaledVector(dir, -m.length);
        const attr = m.line.geometry.attributes.position as THREE.BufferAttribute;
        attr.setXYZ(0, m.pos.x, m.pos.y, m.pos.z);
        attr.setXYZ(1, tail.x, tail.y, tail.z);
        attr.needsUpdate = true;

        const prog = m.life / m.maxLife;
        const fade = prog < 0.15 ? prog / 0.15 : 1 - (prog - 0.15) / 0.85;
        (m.line.material as THREE.LineBasicMaterial).opacity = fade * 0.78;
        (m.head.material as THREE.SpriteMaterial).opacity = fade * 0.92;
      }

      // Auth-only exact 185-dot NOID spaceship logo update
      if (logoGroup && nodeGeo && lineGeo) {
        const isMobile = (container.clientWidth || window.innerWidth) < 1024;
        logoGroup.position.x = isMobile ? 0 : -2.6;
        logoGroup.position.y = isMobile ? 0.4 : 0.25 + Math.sin(t * 0.5) * 0.2;
        logoGroup.scale.setScalar(isMobile ? 0.62 : 1.0);
        logoGroup.rotation.y = mouse.x * 0.16 + Math.sin(t * 0.35) * 0.05;
        logoGroup.rotation.x = -mouse.y * 0.08;

        const pAttr = nodeGeo.attributes.position as THREE.BufferAttribute;
        const cAttr = nodeGeo.attributes.color as THREE.BufferAttribute;
        for (let i = 0; i < logoNodes.length; i++) {
          const n = logoNodes[i];
          const tx = n.home.x + Math.sin(t * 0.9 + n.phase) * 0.03 * mul;
          const ty = n.home.y + Math.cos(t * 1.15 + n.phase) * 0.04 * mul;
          const tz = n.home.z + Math.sin(t * 1.2 + n.home.x * 0.5) * 0.12 * mul;
          n.vel.x += (tx - n.pos.x) * 6.0 * dt;
          n.vel.y += (ty - n.pos.y) * 6.0 * dt;
          n.vel.z += (tz - n.pos.z) * 6.0 * dt;
          n.vel.multiplyScalar(0.86);
          n.pos.add(n.vel);
          pAttr.setXYZ(i, n.pos.x, n.pos.y, n.pos.z);

          const sweep = Math.sin(n.home.x * 0.48 - t * 1.8) * 0.5 + 0.5;
          const hot = sweep > 0.82;
          cAttr.setXYZ(
            i,
            1.0,
            Math.min(1, hot ? 0.55 + (sweep - 0.82) * 2.4 : 0.12 + sweep * 0.14),
            Math.min(1, hot ? 0.6 + (sweep - 0.82) * 2.2 : 0.14 + sweep * 0.12)
          );
        }
        pAttr.needsUpdate = true;
        cAttr.needsUpdate = true;

        const lAttr = lineGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < logoLinePairs.length; i++) {
          const a = logoNodes[logoLinePairs[i][0]].pos;
          const b = logoNodes[logoLinePairs[i][1]].pos;
          lAttr.setXYZ(i * 2, a.x, a.y, a.z);
          lAttr.setXYZ(i * 2 + 1, b.x, b.y, b.z);
        }
        lAttr.needsUpdate = true;
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onClick);
      window.removeEventListener('resize', resize);
      renderer.dispose();
      nebulaGeo.dispose();
      nebulaMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      nodeGeo?.dispose();
      nodeMat?.dispose();
      lineGeo?.dispose();
      lineMat?.dispose();
      meteors.forEach((m) => {
        m.line.geometry.dispose();
        (m.line.material as THREE.Material).dispose();
        (m.head.material as THREE.Material).dispose();
      });
      starWhiteTex.dispose();
      starCrimsonTex.dispose();
      bokehTex.dispose();
      crispDotTex.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [enabled, highQuality, reducedMotion, variant]);

  if (!enabled) return null;
  return (
    <div
      ref={containerRef}
      className="pointer-events-none fixed inset-0 z-0"
      aria-hidden="true"
    />
  );
}
