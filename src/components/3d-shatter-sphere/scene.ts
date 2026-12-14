import * as THREE from "three";

import {
  LATITUDE_RAILS_RAD,
  MERIDIAN_COUNT,
  MOTION_CONFIG,
  SPHERE_BANDS,
  type AtlasItem,
  type SphereTile,
} from "./config";

const CELL_MARGIN_RATIO = 0.11;
const COVER_ASPECT_RATIO = 1.0;

export interface ArmillaryUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  uDim: THREE.IUniform<number>;
  uReveal: THREE.IUniform<number>;
}

export interface ArmillaryCage {
  lines: THREE.LineSegments;
  geometry: THREE.BufferGeometry;
  material: THREE.ShaderMaterial;
  uniforms: ArmillaryUniforms;
}

export interface SphereTilesBuild {
  tiles: SphereTile[];
  geometries: THREE.BufferGeometry[];
}

const ARMILLARY_VERTEX_SHADER = /* glsl */ `
  attribute float aWeight;

  varying float vFrontFactor;
  varying float vWeight;
  varying float vLatNorm;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vec3 localNorm = normalize(position);
    vec3 worldRadial = normalize(mat3(modelMatrix) * localNorm);
    vec3 toCam = normalize(cameraPosition - worldPos.xyz);

    vFrontFactor = clamp(dot(worldRadial, toCam) * 0.5 + 0.5, 0.0, 1.0);
    vWeight = aWeight;
    vLatNorm = clamp((localNorm.y + 1.0) * 0.5, 0.0, 1.0);

    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const ARMILLARY_FRAGMENT_SHADER = /* glsl */ `
  uniform float uDim;
  uniform float uReveal;

  varying float vFrontFactor;
  varying float vWeight;
  varying float vLatNorm;

  void main() {
    float depthFade = mix(0.025, 0.24, smoothstep(0.22, 0.86, vFrontFactor));
    // Pole-to-pole architectural draw sweep (North Pole 1.0 -> South Pole 0.0)
    float sweepEdge = 1.0 - uReveal * 1.18;
    float revealMask = smoothstep(sweepEdge, sweepEdge + 0.14, vLatNorm);
    float alpha = clamp(depthFade * vWeight * uDim * revealMask, 0.0, 0.42);
    gl_FragColor = vec4(0.92, 0.94, 0.98, alpha);
  }
`;

function spherePoint(
  yaw: number,
  pitch: number,
  radius: number,
  out: THREE.Vector3,
): THREE.Vector3 {
  const cosP = Math.cos(pitch);
  return out.set(
    -Math.sin(yaw) * cosP * radius,
    Math.sin(pitch) * radius,
    -Math.cos(yaw) * cosP * radius,
  );
}

/**
 * Builds an exact parametric spherical-cell BufferGeometry whose 4 edges curve strictly
 * parallel to the latitude rails and meridian arcs, inset uniformly by CELL_MARGIN_RATIO.
 */
function createSphericalCellGeometry(
  pitchMin: number,
  pitchMax: number,
  yawSpan: number,
  radius: number,
): THREE.BufferGeometry {
  const pitchInset = (pitchMax - pitchMin) * CELL_MARGIN_RATIO;
  const p0 = pitchMin + pitchInset;
  const p1 = pitchMax - pitchInset;
  const midPitch = (p0 + p1) * 0.5;

  const yawInset = yawSpan * CELL_MARGIN_RATIO;
  const halfYaw = (yawSpan - yawInset * 2) * 0.5;

  const center = spherePoint(0, midPitch, radius, new THREE.Vector3());
  const segU = 10;
  const segV = 8;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const pt = new THREE.Vector3();

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const pitch = p0 + (p1 - p0) * v;
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const yaw = (0.5 - u) * (halfYaw * 2);
      spherePoint(yaw, pitch, radius, pt);
      positions.push(pt.x - center.x, pt.y - center.y, pt.z - center.z);
      uvs.push(u, v);
    }
  }

  const stride = segU + 1;
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Builds a single-draw-call depth-faded armillary grid aligned 1:1 with the curved photo cells,
 * complete with clean 12° architectural polar oculi at north & south poles.
 */
export function createArmillaryCage(sphereGroup: THREE.Group, radius: number): ArmillaryCage {
  const cageRadius = radius * MOTION_CONFIG.ARMILLARY_RADIUS_RATIO;
  const vertices: number[] = [];
  const weights: number[] = [];
  const pA = new THREE.Vector3();
  const pB = new THREE.Vector3();

  const pushSegment = (a: THREE.Vector3, b: THREE.Vector3, weight: number) => {
    vertices.push(a.x, a.y, a.z, b.x, b.y, b.z);
    weights.push(weight, weight);
  };

  // 1. Latitude hairline rails + delicate ±84° inner polar oculus rings
  const ringSegments = 96;
  const allRings = [...LATITUDE_RAILS_RAD, -1.466, 1.466];
  for (const pitch of allRings) {
    const weight = Math.abs(pitch) < 0.3 ? 1.2 : Math.abs(pitch) > 1.4 ? 1.15 : 0.82;
    for (let i = 0; i < ringSegments; i++) {
      const y0 = (i / ringSegments) * Math.PI * 2;
      const y1 = ((i + 1) / ringSegments) * Math.PI * 2;
      spherePoint(y0, pitch, cageRadius, pA);
      spherePoint(y1, pitch, cageRadius, pB);
      pushSegment(pA, pB, weight);
    }
  }

  // 2. 12 Meridian longitude arcs (every 30°) + Swiss drafting cross-ticks (+) at cell corners
  const meridianSegments = 64;
  const tickHalf = radius * 0.017;
  const tickPitches = [-1.082, -0.663, -0.244, 0.244, 0.663, 1.082];

  for (let m = 0; m < MERIDIAN_COUNT; m++) {
    const yaw = (m / MERIDIAN_COUNT) * Math.PI * 2;
    const weight = m % 3 === 0 ? 1.1 : 0.72;

    for (let i = 0; i < meridianSegments; i++) {
      const p0 = -Math.PI / 2 + (i / meridianSegments) * Math.PI;
      const p1 = -Math.PI / 2 + ((i + 1) / meridianSegments) * Math.PI;
      spherePoint(yaw, p0, cageRadius, pA);
      spherePoint(yaw, p1, cageRadius, pB);
      pushSegment(pA, pB, weight);
    }

    const sinY = Math.sin(yaw);
    const cosY = Math.cos(yaw);
    for (const pitch of tickPitches) {
      spherePoint(yaw, pitch, cageRadius, pA);
      const hx = -cosY * tickHalf;
      const hz = sinY * tickHalf;
      vertices.push(pA.x - hx, pA.y, pA.z - hz, pA.x + hx, pA.y, pA.z + hz);
      weights.push(1.75, 1.75);

      const vy = Math.cos(pitch) * tickHalf;
      const vr = Math.sin(pitch) * tickHalf;
      vertices.push(
        pA.x + sinY * vr,
        pA.y - vy,
        pA.z + cosY * vr,
        pA.x - sinY * vr,
        pA.y + vy,
        pA.z - cosY * vr,
      );
      weights.push(1.75, 1.75);
    }
  }

  // 3. Delicate outer equatorial reference ring (tilted 18° like an armillary gimbal)
  const outerRadius = radius * MOTION_CONFIG.OUTER_RING_RADIUS_RATIO;
  const outerTilt = new THREE.Euler(0.2, 0, -0.31);
  const outerSegments = 112;
  for (let i = 0; i < outerSegments; i++) {
    const a0 = (i / outerSegments) * Math.PI * 2;
    const a1 = ((i + 1) / outerSegments) * Math.PI * 2;
    pA.set(Math.cos(a0) * outerRadius, 0, Math.sin(a0) * outerRadius).applyEuler(outerTilt);
    pB.set(Math.cos(a1) * outerRadius, 0, Math.sin(a1) * outerRadius).applyEuler(outerTilt);
    pushSegment(pA, pB, 1.2);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("aWeight", new THREE.Float32BufferAttribute(weights, 1));

  const uniforms: ArmillaryUniforms = {
    uDim: { value: 1 },
    uReveal: { value: 0 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: ARMILLARY_VERTEX_SHADER,
    fragmentShader: ARMILLARY_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
  });

  const lines = new THREE.LineSegments(geometry, material);
  sphereGroup.add(lines);

  return { lines, geometry, material, uniforms };
}

/**
 * Loads pure SRGB cover-fitted textures with zero color filters, borders, or frames.
 */
export function loadCoverTextures(sources: string[]): THREE.Texture[] {
  const loader = new THREE.TextureLoader();

  return sources.map((src) => {
    const texture = loader.load(src, (loaded) => {
      const image = loaded.image as HTMLImageElement | undefined;
      if (!image?.width || !image?.height) return;

      const imageAspect = image.width / image.height;
      if (imageAspect > COVER_ASPECT_RATIO) {
        loaded.repeat.set(COVER_ASPECT_RATIO / imageAspect, 1);
        loaded.offset.set((1 - loaded.repeat.x) / 2, 0);
      } else {
        loaded.repeat.set(1, imageAspect / COVER_ASPECT_RATIO);
        loaded.offset.set(0, (1 - loaded.repeat.y) / 2);
      }
      loaded.needsUpdate = true;
    });

    texture.colorSpace = THREE.SRGBColorSpace;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    return texture;
  });
}

/**
 * Mounts 72 exact curved spherical-cell photos locked cleanly inside the armillary grid.
 */
export function buildSphereTiles(
  sphereGroup: THREE.Group,
  textures: THREE.Texture[],
  items: AtlasItem[],
  radius: number,
): SphereTilesBuild {
  const tiles: SphereTile[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const meridianStep = (Math.PI * 2) / MERIDIAN_COUNT;
  let tileIndex = 0;

  for (const band of SPHERE_BANDS) {
    const yawSpan = meridianStep * band.cellSpan;
    const midPitch = (band.pitchMin + band.pitchMax) * 0.5;
    const bandGeo = createSphericalCellGeometry(band.pitchMin, band.pitchMax, yawSpan, radius);
    geometries.push(bandGeo);

    for (let slot = 0; slot < band.count; slot++) {
      const yaw = (slot + 0.5) * yawSpan;
      const localDirection = spherePoint(yaw, midPitch, 1, new THREE.Vector3()).normalize();
      const localUp = new THREE.Vector3(
        Math.sin(yaw) * Math.sin(midPitch),
        Math.cos(midPitch),
        Math.cos(yaw) * Math.sin(midPitch),
      ).normalize();

      const poolIdx = tileIndex % textures.length;
      const item = items[poolIdx];
      const material = new THREE.MeshBasicMaterial({
        map: textures[poolIdx],
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 1,
        depthWrite: true,
      });

      const mesh = new THREE.Mesh(bandGeo, material);
      mesh.position.copy(localDirection).multiplyScalar(radius);
      mesh.rotation.y = yaw;
      mesh.userData.tileIndex = tileIndex;

      const latOrder = Math.max(0, Math.min(1, (1 - localDirection.y) * 0.5));
      const introOrder = Math.min(1, latOrder * 0.88 + (slot / band.count) * 0.12);

      sphereGroup.add(mesh);
      tiles.push({
        index: tileIndex,
        imageSrc: item.src,
        title: item.title,
        mesh,
        material,
        localDirection,
        localUp,
        baseYaw: yaw,
        baseScale: 1,
        introOrder,
        hoverPop: 0,
      });

      tileIndex += 1;
    }
  }

  return { tiles, geometries };
}

/**
 * Loads crisp 3D sculpted people & emoji PNG textures with CORS enabled.
 */
export function createEmojiTextures(items: readonly AtlasItem[]): THREE.Texture[] {
  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin("anonymous");

  return items.map((item) => {
    const texture = loader.load(item.src ?? "");
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    return texture;
  });
}

// Compact 144x72 Natural Earth 110m equirectangular landmask (2.5° resolution, 1296 bytes)
const LANDMASK_W = 144;
const LANDMASK_H = 72;
const LANDMASK_B64 =
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPCf//8HAAAAAAAAAAAAAAAAyPzz//8A4AAAAAADAAAAAACAlAnw//8AAAAAB4AfAAAAAADAAywA/P8AAABgAP4fAAEAAQKAPvYH+H8AAABguP//7x8A////////////f4BfKAAAAAAA8P//////////H0ADAAAAAAAAAP///684+AAB8P7///////9/wP///wMGcAAAfP7//////38fgAf+/wdeAAAAfP7//////wEBAAH4/x9+AABAKP//////f8ABAADw/3//AQCw+P///////8AAAADg////AwDA/////////wAAAADA//8vBwDA/////////wAAAADA//8/AACA/6/v////fwAAAADA//8PAACA1wf3////PwIAAADA//8HAADwYW/P////DwEAAACA//8DAADwQPnP//9/BAEAAACA//8DAAAAD+D/////yAAAAAAA/v8BAADgD8D/////IAAAAAAA+n8AAADwf9f/////AQAAAAAA/IMAAADw///3////AQAAAAAA8IEAAAD8/7/P////AAAAAAAA4AEAAAD8/79/+P9/AQAAAAAAwBEAAAD+/3//8OcHAAAAAAAAwBsYAAD8/39/4MMLAAAAAAAAAB4AAAD+//8e4IEHAQAAAAAAAHAAAAD+//8HwIAPAwAAAAAAAAAUAAD8//8JwIAGAAAAAAAAAID+AAD4//8PAIAABAAAAAAAAAD+AQDw/f8PAAEBAAAAAAAAAAD+DwAA8P8HAIBhAAAAAAAAAAD/DwAA8P8DAABzAAAAAAAAAAD/PwAA8P8BAABzMQAAAAAAAAD//wEA8P8AAAACwQMAAAAAAAD//wMA4P8AAAAEgAcAAAAAAAD//wMA4P8AAACABQEAAAAAAAD+/wEA4P8AAAAAAAAAAAAAAAD+/wAA4P8IAAAAMAAAAAAAAAD4/wAA4P8MAAAAfgIAAAAAAADw/wAA4D8MAAAA/gcAAAAAAADw/wAA4D8GAADA/w8AAAAAAADwPwAAwD8GAADg/w8AAAAAAADwHwAAwB8AAADg/x8AAAAAAAD4DwAAgB8AAADA/x8AAAAAAAD4DwAAgA8AAADA/x8AAAAAAAD4BwAAgAMAAADAwx8AAAAAAAD4AQAAAAAAAAAAAA8AAAAAAAD4AAAAAAAAAAAAAARAAAAAAAA8AAAAAAAAAAAAAAQgAAAAAAA4AAAAAAAAAAAAAAAQAAAAAAAcAAAAAAAAAAAAAAAIAAAAAAAcAAAAAAAAAAAAAAAAAAAAAAAMAQAAAAAAAAAAAAAAAAAAAAAYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";

let decodedLandmask: Uint8Array | null = null;

function getLandmask(): Uint8Array {
  if (decodedLandmask) return decodedLandmask;
  const bin = typeof atob === "function" ? atob(LANDMASK_B64) : "";
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  decodedLandmask = bytes;
  return bytes;
}

function isEarthLand(latDeg: number, lonDeg: number): boolean {
  const bytes = getLandmask();
  if (bytes.length === 0) return false;
  const row = Math.max(0, Math.min(LANDMASK_H - 1, Math.floor(((90 - latDeg) / 180) * LANDMASK_H)));
  const col = Math.max(
    0,
    Math.min(LANDMASK_W - 1, Math.floor(((lonDeg + 180) / 360) * LANDMASK_W)),
  );
  const bit = row * LANDMASK_W + col;
  return (bytes[bit >> 3] & (1 << (bit & 7))) !== 0;
}

/**
 * Places tight, crisp Apple smiley sprites strictly across real Natural Earth continents.
 */
export function buildEmojiCluster(
  sphereGroup: THREE.Group,
  textures: THREE.Texture[],
  items: readonly AtlasItem[],
  radius: number,
): SphereTilesBuild {
  const tiles: SphereTile[] = [];
  const goldenRatio = (1 + Math.sqrt(5)) / 2;
  const clusterRadius = radius * 0.96;
  const spriteSize = radius * 0.064;
  const candidateSamples = 2100;
  let tileIndex = 0;

  for (let i = 0; i < candidateSamples; i++) {
    const theta = Math.acos(1 - (2 * (i + 0.5)) / candidateSamples);
    const phi = (2 * Math.PI * i) / goldenRatio;

    const latRad = Math.PI / 2 - theta;
    const latDeg = (latRad * 180) / Math.PI;
    // Wrap longitude cleanly to [-180, 180]
    const rawLon = ((((phi * 180) / Math.PI) % 360) + 360) % 360;
    const lonDeg = rawLon > 180 ? rawLon - 360 : rawLon;

    if (!isEarthLand(latDeg, lonDeg)) continue;

    // Standard Earth globe projection: +Y north, lon=0 facing +Z (Europe/Africa front-ish)
    const lonRad = (lonDeg * Math.PI) / 180;
    const cosLat = Math.cos(latRad);
    const localDirection = new THREE.Vector3(
      Math.sin(lonRad) * cosLat,
      Math.sin(latRad),
      Math.cos(lonRad) * cosLat,
    ).normalize();

    const poolIdx = tileIndex % textures.length;
    const item = items[poolIdx];
    const material = new THREE.SpriteMaterial({
      map: textures[poolIdx],
      transparent: true,
      opacity: 1,
      depthWrite: false,
    });

    const sprite = new THREE.Sprite(material);
    sprite.position.copy(localDirection).multiplyScalar(clusterRadius);
    sprite.scale.set(spriteSize, spriteSize, 1);
    sprite.userData.tileIndex = tileIndex;

    // West -> East meridian sweep order across Earth's continents (Americas -> Europe/Africa -> Asia -> Australia)
    const lonOrder = Math.max(0, Math.min(1, (lonDeg + 180) / 360));

    sphereGroup.add(sprite);
    tiles.push({
      index: tileIndex,
      imageSrc: item.src,
      title: item.title,
      mesh: sprite,
      material,
      localDirection,
      localUp: new THREE.Vector3(0, 1, 0),
      baseYaw: 0,
      baseScale: spriteSize,
      introOrder: lonOrder,
      hoverPop: 0,
    });

    tileIndex += 1;
  }

  return { tiles, geometries: [] };
}
