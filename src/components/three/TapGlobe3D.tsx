import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Minus, Pause, Play, Plus, RotateCcw } from 'lucide-react';
import { WORLD_CONTINENTS } from '../../data/worldGeo';
import type { GlobalCityNode } from '../../types/orbit';

interface TapGlobe3DProps {
  cities: GlobalCityNode[];
  selectedCityId: string;
  onSelectCity: (cityId: string) => void;
}

function latLonToVec3(lat: number, lon: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -(radius * Math.sin(phi) * Math.cos(theta)),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

// High-res equirectangular world map texture: translucent oceans, graticule grid,
// dot-matrix land shading, and glowing crimson continent borders!
function createWorldMeshTexture(): THREE.CanvasTexture {
  const W = 2048;
  const H = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const toXY = (lon: number, lat: number): [number, number] => [
    ((lon + 180) / 360) * W,
    ((90 - lat) / 180) * H,
  ];

  // Deep translucent ocean base
  ctx.fillStyle = '#07070c';
  ctx.fillRect(0, 0, W, H);

  // Fine equirectangular graticule mesh lines
  ctx.strokeStyle = 'rgba(255, 30, 45, 0.14)';
  ctx.lineWidth = 1;
  for (let lon = -180; lon <= 180; lon += 15) {
    const [x] = toXY(lon, 0);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    const [, y] = toXY(0, lat);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Build halftone dot-pattern fill for landmasses (gives iconic meshy tech map look!)
  const patCanvas = document.createElement('canvas');
  patCanvas.width = 14;
  patCanvas.height = 14;
  const pctx = patCanvas.getContext('2d')!;
  pctx.fillStyle = 'rgba(255, 38, 54, 0.28)';
  pctx.beginPath();
  pctx.arc(4, 4, 2.1, 0, Math.PI * 2);
  pctx.fill();
  pctx.fillStyle = 'rgba(220, 224, 236, 0.18)';
  pctx.beginPath();
  pctx.arc(11, 11, 1.3, 0, Math.PI * 2);
  pctx.fill();
  const landPattern = ctx.createPattern(patCanvas, 'repeat');

  // Fill + outline every continent polygon
  WORLD_CONTINENTS.forEach((ring, idx) => {
    const isAntarctica = idx === WORLD_CONTINENTS.length - 1;
    ctx.beginPath();
    ring.forEach(([lon, lat], i) => {
      const [x, y] = toXY(lon, lat);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    if (!isAntarctica) {
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 28, 44, 0.16)';
      ctx.fill();
      if (landPattern) {
        ctx.fillStyle = landPattern;
        ctx.fill();
      }
    }
    ctx.strokeStyle = isAntarctica ? 'rgba(199, 201, 209, 0.28)' : 'rgba(255, 58, 72, 0.85)';
    ctx.lineWidth = isAntarctica ? 1.5 : 2.6;
    ctx.stroke();
  });

  // Equator subtle silver accent
  const [, eqY] = toXY(0, 0);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.setLineDash([8, 8]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, eqY);
  ctx.lineTo(W, eqY);
  ctx.stroke();
  ctx.setLineDash([]);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export function TapGlobe3D({ cities, selectedCityId, onSelectCity }: TapGlobe3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const selectedRef = useRef(selectedCityId);
  const onSelectRef = useRef(onSelectCity);
  const [autoSpin, setAutoSpin] = useState(true);
  const autoSpinRef = useRef(true);
  const zoomMulRef = useRef(1.0);
  const resetReqRef = useRef(0);

  useEffect(() => {
    selectedRef.current = selectedCityId;
  }, [selectedCityId]);

  useEffect(() => {
    onSelectRef.current = onSelectCity;
  }, [onSelectCity]);

  useEffect(() => {
    autoSpinRef.current = autoSpin;
  }, [autoSpin]);

  // Center on selected city when changed from outside click
  const targetRotYRef = useRef<number | null>(null);
  const targetRotXRef = useRef<number | null>(null);

  useEffect(() => {
    const city = cities.find((c) => c.id === selectedCityId);
    if (!city) return;
    // Rotate globe gently to face the selected city longitude/latitude
    const theta = (city.lon + 90) * (Math.PI / 180);
    targetRotYRef.current = -theta;
    targetRotXRef.current = THREE.MathUtils.clamp((city.lat * Math.PI) / 180 * 0.65, -0.55, 0.65);
  }, [selectedCityId, cities]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 560;
    const height = container.clientHeight || 440;

    const scene = new THREE.Scene();
    const fovDeg = 38;
    const camera = new THREE.PerspectiveCamera(fovDeg, width / height, 0.1, 100);

    const R = 2.35;

    const computeFitDistance = (w: number, h: number) => {
      const aspect = Math.max(0.45, w / Math.max(1, h));
      const vFov = (fovDeg * Math.PI) / 180;
      const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
      const minFov = Math.min(vFov, hFov);
      // Generous padding (1.48x radius) guarantees FULL globe + elevated arcs + halos fit 100% inside viewport!
      return (R * 1.48) / Math.sin(minFov / 2);
    };

    let baseDist = computeFitDistance(width, height);
    camera.position.set(0, 0, baseDist);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const globeGroup = new THREE.Group();
    // Initial orientation showing India, Asia, Europe, Africa clearly
    globeGroup.rotation.y = -2.9;
    globeGroup.rotation.x = 0.24;
    scene.add(globeGroup);

    // 1. World Map Textured Sphere (Meshy continents + graticule)
    const mapTex = createWorldMeshTexture();
    const sphereGeo = new THREE.SphereGeometry(R, 64, 48);
    const sphereMat = new THREE.MeshBasicMaterial({
      map: mapTex,
      transparent: true,
      opacity: 0.94,
    });
    globeGroup.add(new THREE.Mesh(sphereGeo, sphereMat));

    // 2. Elevated 3D Vector Continent Borders (True 3D holographic relief!)
    const borderGroup = new THREE.Group();
    const borderMat = new THREE.LineBasicMaterial({
      color: 0xff3b49,
      transparent: true,
      opacity: 0.78,
    });
    const borderGeos: THREE.BufferGeometry[] = [];
    WORLD_CONTINENTS.forEach((ring, idx) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < ring.length; i++) {
        pts.push(latLonToVec3(ring[i][1], ring[i][0], R + 0.018));
      }
      const g = new THREE.BufferGeometry().setFromPoints(pts);
      borderGeos.push(g);
      const isAnt = idx === WORLD_CONTINENTS.length - 1;
      borderGroup.add(
        new THREE.Line(
          g,
          isAnt
            ? new THREE.LineBasicMaterial({ color: 0x9a9eab, transparent: true, opacity: 0.28 })
            : borderMat
        )
      );
    });
    globeGroup.add(borderGroup);

    // 3. Outer Geodesic Triangular Mesh Cage (meshy tactical look!)
    const meshGeo = new THREE.IcosahedronGeometry(R + 0.032, 3);
    const meshMat = new THREE.MeshBasicMaterial({
      color: 0xff1e2d,
      wireframe: true,
      transparent: true,
      opacity: 0.14,
    });
    globeGroup.add(new THREE.Mesh(meshGeo, meshMat));

    // 4. Outer Atmospheric Fresnel Rim Glow Shell
    const atmoGeo = new THREE.SphereGeometry(R * 1.13, 48, 36);
    const atmoMat = new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mv.xyz;
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          float intensity = pow(0.66 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.2);
          gl_FragColor = vec4(1.0, 0.12, 0.2, clamp(intensity * 0.85, 0.0, 0.85));
        }
      `,
    });
    scene.add(new THREE.Mesh(atmoGeo, atmoMat));

    // 5. Tilted Equatorial Orbital Ring
    const eqRingGeo = new THREE.TorusGeometry(R * 1.24, 0.012, 8, 128);
    const eqRingMat = new THREE.MeshBasicMaterial({
      color: 0xff1e2d,
      transparent: true,
      opacity: 0.28,
    });
    const eqRing = new THREE.Mesh(eqRingGeo, eqRingMat);
    eqRing.rotation.set(Math.PI * 0.48, 0.12, 0);
    globeGroup.add(eqRing);

    // 6. City Beacons + Pulsing Halos + Animated Energy Arcs
    const markers: Array<{ id: string; mesh: THREE.Mesh; halo: THREE.Mesh; baseScale: number }> = [];
    const markerGeo = new THREE.SphereGeometry(0.068, 16, 16);
    const haloGeo = new THREE.RingGeometry(0.09, 0.135, 24);
    const cityVecs: Record<string, THREE.Vector3> = {};

    cities.forEach((city) => {
      const pos = latLonToVec3(city.lat, city.lon, R + 0.055);
      cityVecs[city.id] = pos;
      const baseScale = 0.82 + (city.share / 35) * 0.85;

      const mat = new THREE.MeshBasicMaterial({ color: 0xff2a38 });
      const mesh = new THREE.Mesh(markerGeo, mat);
      mesh.position.copy(pos);
      mesh.scale.setScalar(baseScale);
      mesh.userData = { cityId: city.id };
      globeGroup.add(mesh);

      const hMat = new THREE.MeshBasicMaterial({
        color: 0xff1e2d,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
      });
      const halo = new THREE.Mesh(haloGeo, hMat);
      halo.position.copy(pos.clone().multiplyScalar(1.01));
      halo.lookAt(pos.clone().multiplyScalar(2));
      globeGroup.add(halo);

      markers.push({ id: city.id, mesh, halo, baseScale });
    });

    const hub = cityVecs['blr'] || cityVecs[cities[0]?.id];
    const packets: Array<{ curve: THREE.QuadraticBezierCurve3; mesh: THREE.Mesh; speed: number; offset: number }> = [];
    const packetGeo = new THREE.SphereGeometry(0.04, 8, 8);
    const packetMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    cities.forEach((city, idx) => {
      if (city.id === 'blr' || !hub) return;
      const dest = cityVecs[city.id];
      const mid = hub.clone().add(dest).multiplyScalar(0.5);
      const dist = hub.distanceTo(dest);
      mid.normalize().multiplyScalar(R + 0.3 + dist * 0.24);

      const curve = new THREE.QuadraticBezierCurve3(hub, mid, dest);
      const arcGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(40));
      const arcMat = new THREE.LineBasicMaterial({
        color: 0xff2a38,
        transparent: true,
        opacity: 0.52,
      });
      globeGroup.add(new THREE.Line(arcGeo, arcMat));

      const pkt = new THREE.Mesh(packetGeo, packetMat);
      globeGroup.add(pkt);
      packets.push({ curve, mesh: pkt, speed: 0.2 + (idx % 4) * 0.055, offset: idx * 0.16 });
    });

    // Touch-safe Pointer Drag + Click Raycast + Wheel Zoom
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let dragging = false;
    let moved = false;
    let lastX = 0;
    let lastY = 0;
    let lastReset = resetReqRef.current;

    const el = renderer.domElement;

    const onDown = (e: PointerEvent) => {
      dragging = true;
      moved = false;
      targetRotYRef.current = null;
      targetRotXRef.current = null;
      lastX = e.clientX;
      lastY = e.clientY;
      el.setPointerCapture?.(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
      lastX = e.clientX;
      lastY = e.clientY;
      globeGroup.rotation.y += dx * 0.0085;
      globeGroup.rotation.x = THREE.MathUtils.clamp(globeGroup.rotation.x + dy * 0.007, -1.05, 1.05);
    };
    const onUp = (e: PointerEvent) => {
      if (dragging && !moved) {
        const rect = el.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(markers.map((m) => m.mesh));
        if (hits.length > 0 && hits[0].object.userData.cityId) {
          onSelectRef.current(hits[0].object.userData.cityId);
        }
      }
      dragging = false;
      el.releasePointerCapture?.(e.pointerId);
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomMulRef.current = THREE.MathUtils.clamp(zoomMulRef.current + e.deltaY * 0.0008, 0.72, 1.38);
    };

    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    el.addEventListener('wheel', onWheel, { passive: false });

    const resize = () => {
      if (!container) return;
      const w = container.clientWidth || 560;
      const h = container.clientHeight || 440;
      camera.aspect = w / h;
      baseDist = computeFitDistance(w, h);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let raf = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;

      if (resetReqRef.current !== lastReset) {
        lastReset = resetReqRef.current;
        zoomMulRef.current = 1.0;
        targetRotYRef.current = -2.9;
        targetRotXRef.current = 0.24;
      }

      // Smooth zoom camera distance
      const goalZ = baseDist * zoomMulRef.current;
      camera.position.z += (goalZ - camera.position.z) * 0.1;

      if (!dragging) {
        if (targetRotYRef.current !== null && targetRotXRef.current !== null) {
          const diffY = ((targetRotYRef.current - globeGroup.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
          globeGroup.rotation.y += diffY * 0.06;
          globeGroup.rotation.x += (targetRotXRef.current - globeGroup.rotation.x) * 0.06;
          if (Math.abs(diffY) < 0.015) {
            targetRotYRef.current = null;
            targetRotXRef.current = null;
          }
        } else if (autoSpinRef.current) {
          globeGroup.rotation.y += dt * 0.09;
        }
      }

      eqRing.rotation.z = t * 0.06;

      markers.forEach((m, idx) => {
        const isSel = m.id === selectedRef.current;
        const pulse = Math.sin(t * 3.5 + idx) * 0.5 + 0.5;
        m.mesh.scale.setScalar(m.baseScale * (isSel ? 1.55 + pulse * 0.25 : 0.95 + pulse * 0.12));
        (m.mesh.material as THREE.MeshBasicMaterial).color.setHex(isSel ? 0xffffff : 0xff2a38);
        const hs = (isSel ? 1.85 : 1.05) + pulse * 0.95;
        m.halo.scale.setScalar(hs);
        (m.halo.material as THREE.MeshBasicMaterial).opacity = isSel ? 0.92 - pulse * 0.3 : 0.5 - pulse * 0.25;
      });

      packets.forEach((p) => {
        const u = (t * p.speed + p.offset) % 1;
        p.mesh.position.copy(p.curve.getPoint(u));
      });

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      el.removeEventListener('wheel', onWheel);
      renderer.dispose();
      mapTex.dispose();
      sphereGeo.dispose();
      sphereMat.dispose();
      meshGeo.dispose();
      meshMat.dispose();
      atmoGeo.dispose();
      atmoMat.dispose();
      eqRingGeo.dispose();
      eqRingMat.dispose();
      markerGeo.dispose();
      haloGeo.dispose();
      packetGeo.dispose();
      packetMat.dispose();
      borderMat.dispose();
      borderGeos.forEach((g) => g.dispose());
      if (container.contains(el)) {
        container.removeChild(el);
      }
    };
  }, [cities]);

  return (
    <div className="relative h-full w-full">
      <div
        ref={containerRef}
        className="h-full w-full cursor-grab active:cursor-grabbing select-none touch-none"
        role="img"
        aria-label="Interactive 3D meshy world map globe showing global NOID tap signals"
      />

      {/* Accessible Mobile & Desktop Globe Controls */}
      <div className="absolute right-3 top-3 z-10 flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#08080c]/85 p-1 backdrop-blur-md">
        <button
          type="button"
          onClick={() => {
            zoomMulRef.current = Math.max(0.72, zoomMulRef.current - 0.14);
          }}
          aria-label="Zoom in globe"
          className="flex h-8 w-8 items-center justify-center rounded text-[#d4d6de] hover:bg-[#ff1e2d]/20 hover:text-white cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            zoomMulRef.current = Math.min(1.38, zoomMulRef.current + 0.14);
          }}
          aria-label="Zoom out globe"
          className="flex h-8 w-8 items-center justify-center rounded text-[#d4d6de] hover:bg-[#ff1e2d]/20 hover:text-white cursor-pointer"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setAutoSpin((v) => !v)}
          aria-label={autoSpin ? 'Pause globe rotation' : 'Resume globe rotation'}
          className="flex h-8 w-8 items-center justify-center rounded text-[#d4d6de] hover:bg-[#ff1e2d]/20 hover:text-white cursor-pointer"
        >
          {autoSpin ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
        </button>
        <button
          type="button"
          onClick={() => {
            resetReqRef.current += 1;
          }}
          aria-label="Reset globe view"
          className="flex h-8 w-8 items-center justify-center rounded text-[#ff5a66] hover:bg-[#ff1e2d]/20 hover:text-white cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
