import { useEffect, useRef } from 'react';
import * as THREE from 'three';

function detectSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    if (!debugInfo) return false;
    const renderer = String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '');
    return /swiftshader|llvmpipe|software|mesa|basic render/i.test(renderer);
  } catch {
    return false;
  }
}

export function CyberMandalaCanvas() {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const gl = renderer.getContext();
    const isSoftwareGl = detectSoftwareWebGL(gl);

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 360;

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x040b14, 0);

    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 100);
    camera.position.set(0, 0.3, 8.6);

    const hemiLight = new THREE.HemisphereLight(0xfde68a, 0x064e3b, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xf59e0b, 1.4);
    keyLight.position.set(5, 6, 7);
    scene.add(keyLight);

    const mandalaGroup = new THREE.Group();
    scene.add(mandalaGroup);

    // 1. Primary silhouette: Gold-Orbit TorusKnot (~2,304 triangles)
    const knotGeo = new THREE.TorusKnotGeometry(1.95, 0.3, 96, 12, 2, 3);
    const knotMat = new THREE.MeshStandardMaterial({
      color: 0xe8b95c,
      emissive: 0x452b05,
      roughness: 0.35,
      metalness: 0.25,
      wireframe: true,
      transparent: true,
      opacity: 0.42,
    });
    const knotMesh = new THREE.Mesh(knotGeo, knotMat);
    mandalaGroup.add(knotMesh);

    // 2. Secondary read: Emerald Orbital Ring + Inner Core (~1,040 triangles)
    const ringGeo = new THREE.TorusGeometry(3.15, 0.035, 10, 48);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x065f46,
      roughness: 0.25,
      metalness: 0.2,
      transparent: true,
      opacity: 0.55,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI / 2.6;
    mandalaGroup.add(ringMesh);

    const coreGeo = new THREE.IcosahedronGeometry(0.95, 1);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xfcd34d,
      roughness: 0.65,
      metalness: 0.15,
      wireframe: true,
      transparent: true,
      opacity: 0.35,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    mandalaGroup.add(coreMesh);

    // 3. Accent detail: Orbital Spark Ring (160 points)
    const particleCount = 160;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2;
      const radius = 3.5 + ((i * 17) % 10) * 0.14;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = (((i * 29) % 20) - 10) * 0.12;
      positions[i * 3 + 2] = Math.sin(angle) * radius;
    }
    const pointsGeo = new THREE.BufferGeometry();
    pointsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pointsMat = new THREE.PointsMaterial({
      color: 0xf5c86b,
      size: 0.06,
      transparent: true,
      opacity: 0.55,
    });
    const pointsMesh = new THREE.Points(pointsGeo, pointsMat);
    mandalaGroup.add(pointsMesh);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let rafId = 0;
    let timerId = 0;
    let disposed = false;
    let lastTime = performance.now();

    const renderFrame = (now: number) => {
      if (disposed || !renderer) return;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!document.hidden) {
        knotMesh.rotation.y += dt * 0.22;
        knotMesh.rotation.x += dt * 0.08;
        ringMesh.rotation.z -= dt * 0.16;
        coreMesh.rotation.y -= dt * 0.3;
        pointsMesh.rotation.y += dt * 0.09;
        renderer.render(scene, camera);
      }

      if (prefersReducedMotion) return;

      if (isSoftwareGl) {
        timerId = window.setTimeout(() => {
          rafId = window.requestAnimationFrame(renderFrame);
        }, 70);
      } else {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    renderer.render(scene, camera);
    if (!prefersReducedMotion) {
      if (isSoftwareGl) {
        timerId = window.setTimeout(() => {
          rafId = window.requestAnimationFrame(renderFrame);
        }, 70);
      } else {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    }

    const handleResize = () => {
      if (!container || !renderer) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 360;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      window.removeEventListener('resize', handleResize);
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      knotGeo.dispose();
      knotMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      pointsGeo.dispose();
      pointsMat.dispose();
      if (renderer) {
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      data-testid="cyber-mandala-canvas"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden opacity-70"
    />
  );
}
