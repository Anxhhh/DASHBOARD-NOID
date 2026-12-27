import { useEffect, useRef } from 'react';
import * as THREE from 'three';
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

export function TapGlobe3D({ cities, selectedCityId, onSelectCity }: TapGlobe3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const selectedRef = useRef(selectedCityId);
  const onSelectRef = useRef(onSelectCity);

  useEffect(() => {
    selectedRef.current = selectedCityId;
  }, [selectedCityId]);

  useEffect(() => {
    onSelectRef.current = onSelectCity;
  }, [onSelectCity]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 560;
    const height = container.clientHeight || 420;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 80);
    camera.position.set(0, 0.8, 7.6);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const globeGroup = new THREE.Group();
    // Orient initially toward India/Europe/Asia cluster
    globeGroup.rotation.y = -2.75;
    globeGroup.rotation.x = 0.28;
    scene.add(globeGroup);

    const R = 2.35;

    // Dark obsidian core sphere with crimson Fresnel rim
    const coreGeo = new THREE.SphereGeometry(R * 0.99, 48, 36);
    const coreMat = new THREE.ShaderMaterial({
      uniforms: {
        uRim: { value: new THREE.Color('#ff1e2d') },
      },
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
        uniform vec3 uRim;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          float ndotv = clamp(dot(vNormal, normalize(vViewPos)), 0.0, 1.0);
          float fresnel = pow(1.0 - ndotv, 2.8);
          vec3 col = mix(vec3(0.035, 0.035, 0.05), uRim, fresnel * 0.72);
          gl_FragColor = vec4(col, 0.95);
        }
      `,
    });
    globeGroup.add(new THREE.Mesh(coreGeo, coreMat));

    // Wireframe lat/lon grid
    const wireGeo = new THREE.SphereGeometry(R, 28, 18);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0xff1e2d,
      wireframe: true,
      transparent: true,
      opacity: 0.11,
    });
    globeGroup.add(new THREE.Mesh(wireGeo, wireMat));

    // Fibonacci surface dot cloud
    const dotCount = 950;
    const dotPositions = new Float32Array(dotCount * 3);
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < dotCount; i++) {
      const y = 1 - (i / (dotCount - 1)) * 2;
      const rad = Math.sqrt(1 - y * y);
      const theta = golden * i;
      dotPositions[i * 3] = Math.cos(theta) * rad * (R + 0.01);
      dotPositions[i * 3 + 1] = y * (R + 0.01);
      dotPositions[i * 3 + 2] = Math.sin(theta) * rad * (R + 0.01);
    }
    const dotGeo = new THREE.BufferGeometry();
    dotGeo.setAttribute('position', new THREE.BufferAttribute(dotPositions, 3));
    const dotMat = new THREE.PointsMaterial({
      color: 0xc7c9d1,
      size: 0.032,
      transparent: true,
      opacity: 0.28,
    });
    globeGroup.add(new THREE.Points(dotGeo, dotMat));

    // City markers
    const markers: Array<{ id: string; mesh: THREE.Mesh; halo: THREE.Mesh; baseScale: number }> = [];
    const markerGeo = new THREE.SphereGeometry(0.065, 16, 16);
    const haloGeo = new THREE.RingGeometry(0.08, 0.12, 24);
    const cityVecs: Record<string, THREE.Vector3> = {};

    cities.forEach((city) => {
      const pos = latLonToVec3(city.lat, city.lon, R + 0.04);
      cityVecs[city.id] = pos;
      const baseScale = 0.8 + (city.share / 35) * 0.9;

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
        opacity: 0.65,
      });
      const halo = new THREE.Mesh(haloGeo, hMat);
      halo.position.copy(pos.clone().multiplyScalar(1.01));
      halo.lookAt(pos.clone().multiplyScalar(2));
      globeGroup.add(halo);

      markers.push({ id: city.id, mesh, halo, baseScale });
    });

    // Animated energy arcs from primary hub (Bengaluru) to other cities
    const hub = cityVecs['blr'] || cityVecs[cities[0]?.id];
    const packets: Array<{ curve: THREE.QuadraticBezierCurve3; mesh: THREE.Mesh; speed: number; offset: number }> = [];
    const packetGeo = new THREE.SphereGeometry(0.038, 8, 8);
    const packetMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    cities.forEach((city, idx) => {
      if (city.id === 'blr' || !hub) return;
      const dest = cityVecs[city.id];
      const mid = hub.clone().add(dest).multiplyScalar(0.5);
      const dist = hub.distanceTo(dest);
      mid.normalize().multiplyScalar(R + 0.35 + dist * 0.28);

      const curve = new THREE.QuadraticBezierCurve3(hub, mid, dest);
      const curvePts = curve.getPoints(36);
      const arcGeo = new THREE.BufferGeometry().setFromPoints(curvePts);
      const arcMat = new THREE.LineBasicMaterial({
        color: 0xff1e2d,
        transparent: true,
        opacity: 0.42,
      });
      globeGroup.add(new THREE.Line(arcGeo, arcMat));

      const pkt = new THREE.Mesh(packetGeo, packetMat);
      globeGroup.add(pkt);
      packets.push({
        curve,
        mesh: pkt,
        speed: 0.22 + (idx % 4) * 0.06,
        offset: idx * 0.17,
      });
    });

    // Drag & raycast interaction
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let dragging = false;
    let moved = false;
    let lastX = 0;
    let lastY = 0;

    const onDown = (e: PointerEvent) => {
      dragging = true;
      moved = false;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
      lastX = e.clientX;
      lastY = e.clientY;
      globeGroup.rotation.y += dx * 0.0075;
      globeGroup.rotation.x = THREE.MathUtils.clamp(globeGroup.rotation.x + dy * 0.006, -0.9, 0.9);
    };
    const onUp = (e: PointerEvent) => {
      if (dragging && !moved) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(markers.map((m) => m.mesh));
        if (hits.length > 0 && hits[0].object.userData.cityId) {
          onSelectRef.current(hits[0].object.userData.cityId);
        }
      }
      dragging = false;
    };

    const el = renderer.domElement;
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 560;
      const h = container.clientHeight || 420;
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

      if (!dragging) {
        globeGroup.rotation.y += dt * 0.085;
      }

      // Pulse beacons
      markers.forEach((m, idx) => {
        const isSel = m.id === selectedRef.current;
        const pulse = (Math.sin(t * 3.5 + idx) * 0.5 + 0.5);
        m.mesh.scale.setScalar(m.baseScale * (isSel ? 1.55 + pulse * 0.25 : 0.95 + pulse * 0.12));
        (m.mesh.material as THREE.MeshBasicMaterial).color.setHex(isSel ? 0xffffff : 0xff2a38);
        const hs = (isSel ? 1.7 : 1.0) + pulse * 0.9;
        m.halo.scale.setScalar(hs);
        (m.halo.material as THREE.MeshBasicMaterial).opacity = isSel ? 0.9 - pulse * 0.3 : 0.45 - pulse * 0.25;
      });

      // Move arc photons
      packets.forEach((p) => {
        const u = (t * p.speed + p.offset) % 1;
        p.mesh.position.copy(p.curve.getPoint(u));
      });

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      wireGeo.dispose();
      wireMat.dispose();
      dotGeo.dispose();
      dotMat.dispose();
      markerGeo.dispose();
      haloGeo.dispose();
      packetGeo.dispose();
      packetMat.dispose();
      if (container.contains(el)) {
        container.removeChild(el);
      }
    };
  }, [cities]);

  return (
    <div
      ref={containerRef}
      className="h-full w-full cursor-grab active:cursor-grabbing select-none"
      aria-label="Interactive 3D global tap topology globe"
    />
  );
}
