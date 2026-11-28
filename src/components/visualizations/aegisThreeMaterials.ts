import * as THREE from 'three';

/**
 * Generates a radial Gaussian soft-glow CanvasTexture so particles, lens flares,
 * and volumetric floor halos render as silky optical light orbs instead of square pixels.
 */
export function createSoftGlowTexture(size = 128): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    grad.addColorStop(0.18, 'rgba(255, 255, 255, 0.85)');
    grad.addColorStop(0.45, 'rgba(255, 255, 255, 0.28)');
    grad.addColorStop(0.75, 'rgba(255, 255, 255, 0.06)');
    grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a spherical gradient Studio Environment Texture so metallic chrome,
 * gold medallions, and glass bevels reflect bright pearlescent sky highlights instead of black voids.
 */
export function createStudioDomeTexture(isDark: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    if (isDark) {
      grad.addColorStop(0.0, '#E0F2FE');
      grad.addColorStop(0.28, '#3B82F6');
      grad.addColorStop(0.55, '#1E1B4B');
      grad.addColorStop(0.82, '#312E81');
      grad.addColorStop(1.0, '#0F172A');
    } else {
      grad.addColorStop(0.0, '#FFFFFF');
      grad.addColorStop(0.25, '#E0ECFF');
      grad.addColorStop(0.52, '#C7D2FE');
      grad.addColorStop(0.78, '#DDD6FE');
      grad.addColorStop(1.0, '#93C5FD');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Creates a custom GLSL Fresnel Crystal Glass ShaderMaterial that creates bright
 * luminous refracted rims around curved beveled surfaces while keeping interiors translucent.
 */
export function createFresnelGlassMaterial(options: {
  rimColor: string;
  coreColor: string;
  opacity?: number;
  power?: number;
}): THREE.ShaderMaterial {
  const { rimColor, coreColor, opacity = 0.55, power = 2.4 } = options;
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uRimColor: { value: new THREE.Color(rimColor) },
      uCoreColor: { value: new THREE.Color(coreColor) },
      uOpacity: { value: opacity },
      uPower: { value: power },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vNormalW;
      varying vec3 vViewDirW;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDirW = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uRimColor;
      uniform vec3 uCoreColor;
      uniform float uOpacity;
      uniform float uPower;
      uniform float uTime;
      varying vec3 vNormalW;
      varying vec3 vViewDirW;
      varying vec3 vLocalPos;
      void main() {
        float ndotv = clamp(abs(dot(normalize(vNormalW), normalize(vViewDirW))), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, uPower);
        float scan = 0.5 + 0.5 * sin(vLocalPos.y * 4.5 - uTime * 2.1);
        vec3 col = mix(uCoreColor, uRimColor, clamp(fresnel * 1.15 + scan * 0.14, 0.0, 1.0));
        float alpha = clamp(uOpacity * (0.28 + fresnel * 0.95), 0.0, 0.95);
        gl_FragColor = vec4(col + uRimColor * fresnel * 0.55, alpha);
      }
    `,
  });
}

/**
 * Custom GLSL iridescent silk aurora ribbon shader with soft edge fade and shimmering crests.
 */
export function createSilkWaveMaterial(
  colorA: string,
  colorB: string,
  colorC: string,
  opacity = 0.34
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uColorA: { value: new THREE.Color(colorA) },
      uColorB: { value: new THREE.Color(colorB) },
      uColorC: { value: new THREE.Color(colorC) },
      uOpacity: { value: opacity },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying float vElev;
      void main() {
        vUv = uv;
        vElev = position.z;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform vec3 uColorC;
      uniform float uOpacity;
      uniform float uTime;
      varying vec2 vUv;
      varying float vElev;
      void main() {
        float edgeV = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
        float edgeU = smoothstep(0.0, 0.15, vUv.x) * smoothstep(1.0, 0.85, vUv.x);
        float crest = clamp(0.5 + vElev * 0.65, 0.0, 1.0);
        float shimmer = pow(crest, 2.2) * 0.45;
        vec3 base = mix(uColorA, uColorB, vUv.x);
        vec3 col = mix(base, uColorC, crest) + vec3(0.85, 0.92, 1.0) * shimmer;
        float alpha = uOpacity * edgeV * edgeU * (0.55 + crest * 0.55);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Builds the signature sculpted Aegis shield 2D shape.
 */
export function createSculptedShieldShape(scale = 1): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(0, 1.46 * scale);
  shape.bezierCurveTo(
    0.5 * scale,
    1.46 * scale,
    1.0 * scale,
    1.22 * scale,
    1.16 * scale,
    0.96 * scale
  );
  shape.bezierCurveTo(
    1.2 * scale,
    0.22 * scale,
    0.98 * scale,
    -0.66 * scale,
    0,
    -1.5 * scale
  );
  shape.bezierCurveTo(
    -0.98 * scale,
    -0.66 * scale,
    -1.2 * scale,
    0.22 * scale,
    -1.16 * scale,
    0.96 * scale
  );
  shape.bezierCurveTo(
    -1.0 * scale,
    1.22 * scale,
    -0.5 * scale,
    1.46 * scale,
    0,
    1.46 * scale
  );
  return shape;
}

/**
 * Builds a sleek 3D metallic perimeter tube matching the sculpted shield silhouette
 * for gold/chrome framing around crystal glass shields.
 */
export function createShieldRimTubeGeometry(
  scale = 1,
  tubeRadius = 0.042,
  radialSegments = 16
): THREE.TubeGeometry {
  const shape = createSculptedShieldShape(scale);
  const pts2d = shape.getSpacedPoints(88);
  const pts3d = pts2d.map((p) => new THREE.Vector3(p.x, p.y, 0));
  const curve = new THREE.CatmullRomCurve3(pts3d, true);
  const geom = new THREE.TubeGeometry(curve, 120, tubeRadius, radialSegments, true);
  geom.center();
  return geom;
}

/**
 * Extrudes a rounded rectangle prism with smooth chamfered corners for realistic 3D padlocks & holographic cards.
 */
export function createRoundedBoxGeometry(
  width: number,
  height: number,
  depth: number,
  radius = 0.24,
  bevelSize = 0.075
): THREE.ExtrudeGeometry {
  const w = width * 0.5;
  const h = height * 0.5;
  const r = Math.min(radius, w * 0.45, h * 0.45);
  const s = new THREE.Shape();
  s.moveTo(-w + r, -h);
  s.lineTo(w - r, -h);
  s.quadraticCurveTo(w, -h, w, -h + r);
  s.lineTo(w, h - r);
  s.quadraticCurveTo(w, h, w - r, h);
  s.lineTo(-w + r, h);
  s.quadraticCurveTo(-w, h, -w, h - r);
  s.lineTo(-w, -h + r);
  s.quadraticCurveTo(-w, -h, -w + r, -h);

  const geom = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelSegments: 8,
    steps: 2,
    bevelSize,
    bevelThickness: bevelSize,
  });
  geom.center();
  return geom;
}

/**
 * Builds a smooth 3D CatmullRom energy conduit tube between keyframes for real 3D piping.
 */
export function createConduitTubeGeometry(
  points: [number, number, number][],
  radius = 0.022
): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(p[0], p[1], p[2]))
  );
  return new THREE.TubeGeometry(curve, 56, radius, 10, false);
}
