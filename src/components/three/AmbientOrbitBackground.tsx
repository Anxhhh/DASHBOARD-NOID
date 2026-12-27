import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface AmbientOrbitBackgroundProps {
  enabled: boolean;
  highQuality: boolean;
  reducedMotion: boolean;
}

export function AmbientOrbitBackground({
  enabled,
  highQuality,
  reducedMotion,
}: AmbientOrbitBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !enabled) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0, 15);

    const renderer = new THREE.WebGLRenderer({
      antialias: highQuality,
      alpha: true,
      powerPreference: 'low-power',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, highQuality ? 1.75 : 1));
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    // Subtle right-bottom crimson geodesic core
    const orbitGroup = new THREE.Group();
    orbitGroup.position.set(5.4, -3.6, -5);
    scene.add(orbitGroup);

    const sphereGeo = new THREE.SphereGeometry(5.6, 26, 18);
    const sphereMat = new THREE.MeshBasicMaterial({
      color: 0xff1e2d,
      wireframe: true,
      transparent: true,
      opacity: 0.08,
    });
    const sphereMesh = new THREE.Mesh(sphereGeo, sphereMat);
    orbitGroup.add(sphereMesh);

    const ringGeo1 = new THREE.TorusGeometry(7.2, 0.014, 6, 120);
    const ringMat1 = new THREE.MeshBasicMaterial({
      color: 0xff1e2d,
      transparent: true,
      opacity: 0.22,
    });
    const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
    ring1.rotation.set(Math.PI * 0.42, 0.25, 0);
    orbitGroup.add(ring1);

    const ringGeo2 = new THREE.TorusGeometry(8.9, 0.01, 6, 120);
    const ringMat2 = new THREE.MeshBasicMaterial({
      color: 0xc7c9d1,
      transparent: true,
      opacity: 0.08,
    });
    const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
    ring2.rotation.set(Math.PI * 0.56, -0.35, 0.1);
    orbitGroup.add(ring2);

    // Orbiting signal bead
    const beadGeo = new THREE.SphereGeometry(0.11, 12, 12);
    const beadMat = new THREE.MeshBasicMaterial({ color: 0xff3b49 });
    const bead = new THREE.Mesh(beadGeo, beadMat);
    ring1.add(bead);

    // Sparse ambient dust
    const count = highQuality ? 160 : 80;
    const pts = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pts[i * 3] = (Math.random() - 0.5) * 32;
      pts[i * 3 + 1] = (Math.random() - 0.5) * 18;
      pts[i * 3 + 2] = -2 - Math.random() * 14;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0xff2a38,
      size: 0.09,
      transparent: true,
      opacity: 0.38,
    });
    const dust = new THREE.Points(dustGeo, dustMat);
    scene.add(dust);

    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = (e: PointerEvent) => {
      mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.ty = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener('pointermove', onMove, { passive: true });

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
      const mul = reducedMotion ? 0.2 : 1;

      mouse.x += (mouse.tx - mouse.x) * 0.04;
      mouse.y += (mouse.ty - mouse.y) * 0.04;

      sphereMesh.rotation.y += dt * 0.045 * mul;
      ring1.rotation.z += dt * 0.05 * mul;
      ring2.rotation.z -= dt * 0.028 * mul;
      bead.position.set(Math.cos(t * 0.65 * mul) * 7.2, Math.sin(t * 0.65 * mul) * 7.2, 0);

      dust.rotation.y = t * 0.01 * mul;
      camera.position.x = mouse.x * 0.45;
      camera.position.y = mouse.y * 0.28;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      sphereGeo.dispose();
      sphereMat.dispose();
      ringGeo1.dispose();
      ringMat1.dispose();
      ringGeo2.dispose();
      ringMat2.dispose();
      beadGeo.dispose();
      beadMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [enabled, highQuality, reducedMotion]);

  if (!enabled) return null;
  return (
    <div
      ref={containerRef}
      className="pointer-events-none fixed inset-0 z-0 opacity-90"
      aria-hidden="true"
    />
  );
}
