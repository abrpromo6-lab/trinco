/**
 * Pote TRINCÔ em 3D: tigela transparente com gomos, base com pé e aba plana,
 * tampa em domo com o rótulo oficial e chips reais (textura da foto macro).
 *
 * Estado controlável:
 *   open  0 = tampa fechada · 1 = tampa aberta, flutuando ao lado
 *   fill  0 = pote vazio    · 1 = cheio (os chips caem um a um)
 *   frame 0 = câmera no pote fechado · 1 = câmera mais aberta (cabe a tampa erguida)
 *   yaw   giro do pote em torno do eixo vertical (rad)
 *   sheen posição do brilho que passa pelo plástico (-1.6 … 1.6, fora disso some)
 *
 * Carregado sob demanda junto com three (import dinâmico).
 */
import type * as THREE_NS from "three";
import { chipOutline } from "./chipScene";
import { isLiteDevice } from "./device";

type Three = typeof THREE_NS;

import { POT_CLOSED, type PotState } from "./potState";
export type { PotState };

export type PotScene = {
  set: (s: Partial<PotState>) => void;
  render: () => void;
  resize: (w?: number, h?: number) => void;
  dispose: () => void;
  canvas: HTMLCanvasElement;
};

type Options = { onReady?: () => void; preserveDrawingBuffer?: boolean };

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/* ───────────── medidas do pote (unidades da cena) ───────────── */
const LID_Y = 1.03; // onde a tampa encaixa
const LID_TOP_Y = 0.606; // altura do topo da tampa (local)
const LABEL_R = 0.67;

/** Raio interno da tigela numa altura y (sem os gomos). */
function bowlRadius(y: number) {
  if (y <= 0.13) return 0.66;
  return 0.68 + (1.18 - 0.68) * Math.pow(Math.sin((clamp01((y - 0.13) / 0.77) * Math.PI) / 2), 0.75);
}

/** Intensidade dos gomos da tigela (somem perto do pé e da boca). */
const bowlFlutes = (y: number) => 0.13 * Math.pow(clamp01((y - 0.12) / 0.14), 0.8) * clamp01((0.9 - y) / 0.16);
/** Gomos discretos na parede da tampa. */
const lidFlutes = (y: number) => 0.075 * clamp01((y - 0.17) / 0.08) * clamp01((0.54 - y) / 0.1);

/* ───────────── perfis (raio, altura) para tornear ───────────── */
function bowlProfile(): [number, number][] {
  const p: [number, number][] = [
    [0.0, 0.004],
    [0.56, 0.004],
    [0.6, 0.012],
    [0.62, 0.03],
    [0.625, 0.085],
    [0.645, 0.1],
    [0.67, 0.115],
    [0.68, 0.13],
  ];
  for (let i = 1; i <= 30; i++) {
    const y = 0.13 + (i / 30) * 0.87;
    p.push([bowlRadius(y), y]);
  }
  // boca com a aba plana onde a tampa encaixa
  p.push([1.2, 1.006], [1.205, 1.032], [1.44, 1.036], [1.45, 1.046], [1.44, 1.054], [1.21, 1.056]);
  return p;
}

function lidProfile(): [number, number][] {
  const p: [number, number][] = [
    [1.45, 0.024],
    [1.455, 0.034],
    [1.44, 0.044],
    [1.235, 0.048],
    [1.215, 0.07],
    [1.207, 0.17],
  ];
  for (let i = 1; i <= 22; i++) {
    const t = i / 22;
    p.push([mix(1.207, 0.75, Math.pow(t, 1.35)), 0.17 + (0.57 - 0.17) * Math.sin((t * Math.PI) / 2)]);
  }
  // platô do topo, onde fica o rótulo
  p.push([0.72, 0.588], [0.71, 0.6], [0.67, 0.604], [0, LID_TOP_Y]);
  return p;
}

/** Torneia um perfil; `flutes(y)` dá a intensidade dos gomos verticais em cada altura. */
function lathe(THREE: Three, profile: [number, number][], segments: number, flutes?: (y: number) => number) {
  const pos: number[] = [];
  const idx: number[] = [];
  const cols = segments + 1;
  for (let j = 0; j < profile.length; j++) {
    const [r0, y] = profile[j];
    const amp = flutes ? flutes(y) : 0;
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      // gomos arredondados com vincos finos entre eles
      const r = r0 * (1 + amp * (Math.pow(Math.abs(Math.cos((a * 12) / 2)), 0.6) - 0.78));
      pos.push(Math.cos(a) * r, y, Math.sin(a) * r);
    }
  }
  for (let j = 0; j < profile.length - 1; j++) {
    for (let i = 0; i < segments; i++) {
      const a = j * cols + i;
      const b = a + cols;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* ───────────── plástico transparente (shader leve, sem transmissão) ───────────── */
function plasticMaterial(THREE: Three, uniforms: Record<string, THREE_NS.IUniform>, side: THREE_NS.Side) {
  return new THREE.ShaderMaterial({
    uniforms,
    side,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vN;
      varying vec3 vV;
      varying float vSx;
      varying float vFlat;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vFlat = abs(normalize(mat3(modelMatrix) * normal).y);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
        vSx = gl_Position.x / gl_Position.w;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uEdge;
      uniform float uSheen;
      uniform float uAlpha;
      varying vec3 vN;
      varying vec3 vV;
      varying float vSx;
      varying float vFlat;
      void main() {
        vec3 n = normalize(vN);
        if (!gl_FrontFacing) n = -n;
        float ndv = clamp(abs(dot(n, vV)), 0.0, 1.0);
        float fr = pow(1.0 - ndv, 2.4);
        vec3 r = reflect(-vV, n);
        // "softboxes" de estúdio refletidos no plástico
        float top = smoothstep(0.35, 0.8, r.y) * (1.0 - smoothstep(0.25, 0.75, abs(r.x + 0.15)));
        float side = smoothstep(0.55, 0.9, r.x) * (1.0 - smoothstep(0.2, 0.6, abs(r.y - 0.1)));
        float side2 = smoothstep(0.7, 0.95, -r.x) * (1.0 - smoothstep(0.1, 0.5, abs(r.y))) * 0.5;
        float spec = clamp(top * 0.85 + side * 0.75 + side2, 0.0, 1.0);
        float sheen = exp(-pow((vSx - uSheen) * 5.0, 2.0)) * 0.55;
        // superfícies planas (aba, platô): o plástico fino é quase invisível, só um brilho leve
        float flatK = mix(1.0, 0.18, smoothstep(0.88, 0.99, vFlat));
        float hi = clamp(spec + sheen, 0.0, 1.0) * flatK;
        // luz quente rebatida do ambiente laranja nas bordas (o plástico "pega" a cor do cenário)
        float bounce = smoothstep(0.1, 0.9, -r.y * 0.6 + 0.4) * fr;
        vec3 edge = mix(uEdge, vec3(1.0, 0.62, 0.32), bounce * 0.55);
        vec3 col = mix(edge, vec3(1.0), hi);
        // filete claro no contorno: espessura do plástico vista de lado
        float rim = smoothstep(0.82, 0.97, 1.0 - ndv) * flatK;
        col = mix(col, vec3(1.0, 0.96, 0.9), rim * 0.5);
        float a = 0.03 + fr * 0.55 * flatK + hi * 0.6 + rim * 0.12;
        gl_FragColor = vec4(col, clamp(a, 0.0, 0.92) * uAlpha);
      }
    `,
  });
}

function shadowTexture(THREE: Three) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  grad.addColorStop(0, "rgba(30,8,3,0.42)");
  grad.addColorStop(0.4, "rgba(30,8,3,0.2)");
  grad.addColorStop(0.72, "rgba(30,8,3,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  const core = g.createRadialGradient(128, 128, 30, 128, 128, 66);
  core.addColorStop(0, "rgba(25,6,2,0.5)");
  core.addColorStop(0.7, "rgba(25,6,2,0.28)");
  core.addColorStop(1, "rgba(25,6,2,0)");
  g.fillStyle = core;
  g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ───────────── chips empilhados dentro do pote ───────────── */
type ChipSlot = {
  target: THREE_NS.Vector3;
  targetQ: THREE_NS.Quaternion;
  spawn: THREE_NS.Vector3;
  spawnQ: THREE_NS.Quaternion;
  start: number;
  scale: number;
};

function buildPile(THREE: Three): ChipSlot[] {
  const rand = seeded(42);
  const slots: Omit<ChipSlot, "start">[] = [];
  for (let y = 0.09; y <= 0.84; y += 0.055) {
    const rr = bowlRadius(y) - 0.27;
    const n = Math.max(3, Math.round(12 * rr * rr));
    for (let k = 0; k < n; k++) {
      const rad = Math.sqrt(rand()) * rr;
      const ang = rand() * Math.PI * 2;
      const target = new THREE.Vector3(Math.cos(ang) * rad, y + rand() * 0.03, Math.sin(ang) * rad);
      const tilt = y > 0.7 ? 0.7 : 1.5; // perto da boca, mais deitados (a tampa precisa fechar)
      const e = new THREE.Euler((rand() - 0.5) * tilt, rand() * Math.PI * 2, (rand() - 0.5) * tilt);
      const targetQ = new THREE.Quaternion().setFromEuler(e);
      const spawn = new THREE.Vector3(target.x * 0.3 - 0.25 + (rand() - 0.5) * 0.4, 3.4 + rand() * 0.8, target.z * 0.3 + (rand() - 0.5) * 0.4);
      const spawnQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(rand() * 6.28, rand() * 6.28, rand() * 6.28));
      slots.push({ target, targetQ, spawn, spawnQ, scale: 0.85 + rand() * 0.3 });
    }
  }
  slots.sort((a, b) => a.target.y - b.target.y);
  const N = slots.length;
  return slots.map((s, i) => ({ ...s, start: (i / N) * 0.8 }));
}

export function createPotScene(THREE: Three, mount: HTMLElement, opts: Options = {}): PotScene {
  const renderer = new THREE.WebGLRenderer({
    antialias: !isLiteDevice(),
    alpha: true,
    powerPreference: "high-performance",
    preserveDrawingBuffer: !!opts.preserveDrawingBuffer,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isLiteDevice() ? 1 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.style.display = "block";
  canvas.setAttribute("aria-hidden", "true");
  mount.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);

  scene.add(new THREE.HemisphereLight(0xfff1dc, 0x4a1a08, 1.25));
  const key = new THREE.DirectionalLight(0xffeedd, 2.4);
  key.position.set(2.5, 5, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xff9a4d, 1.4);
  rim.position.set(-4, 1.5, -3);
  scene.add(rim);

  const root = new THREE.Group();
  scene.add(root);

  /* sombra suave no chão */
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 3.6),
    new THREE.MeshBasicMaterial({ map: shadowTexture(THREE), transparent: true, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.002;
  shadow.renderOrder = -1;
  root.add(shadow);

  /* plástico */
  const uniforms = {
    uEdge: { value: new THREE.Color(0.52, 0.47, 0.45) },
    uSheen: { value: -2 },
    uAlpha: { value: 1 },
  };
  const backMat = plasticMaterial(THREE, uniforms, THREE.BackSide);
  const frontMat = plasticMaterial(THREE, uniforms, THREE.FrontSide);

  const bowlGeo = lathe(THREE, bowlProfile(), 192, bowlFlutes);
  const bowlBack = new THREE.Mesh(bowlGeo, backMat);
  const bowlFront = new THREE.Mesh(bowlGeo, frontMat);
  bowlBack.renderOrder = 1;
  bowlFront.renderOrder = 3;
  root.add(bowlBack, bowlFront);

  const lid = new THREE.Group();
  const lidGeo = lathe(THREE, lidProfile(), 192, lidFlutes);
  const lidBack = new THREE.Mesh(lidGeo, backMat);
  const lidFront = new THREE.Mesh(lidGeo, frontMat);
  lidBack.renderOrder = 2;
  lidFront.renderOrder = 4;
  lid.add(lidBack, lidFront);
  // quatro abinhas na borda da tampa (para abrir)
  const tabGeo = new THREE.BoxGeometry(0.075, 0.014, 0.17);
  for (let t = 0; t < 4; t++) {
    const a = Math.PI / 4 + (t * Math.PI) / 2;
    const tab = new THREE.Mesh(tabGeo, frontMat);
    tab.position.set(Math.cos(a) * 1.48, 0.034, Math.sin(a) * 1.48);
    tab.rotation.y = -a;
    tab.renderOrder = 4;
    lid.add(tab);
  }

  /* rótulo oficial no topo da tampa */
  const loader = new THREE.TextureLoader();
  let pending = 2;
  const loaded = () => {
    pending -= 1;
    render();
    if (pending === 0) opts.onReady?.();
  };
  const labelTex = loader.load("/images/rotulo-frontal-circ.webp", loaded, undefined, loaded);
  labelTex.colorSpace = THREE.SRGBColorSpace;
  labelTex.anisotropy = 8;
  // círculo útil do rótulo: raio 589 px numa imagem de 1254 px
  const k = 1178 / 1254;
  labelTex.repeat.set(k, k);
  labelTex.offset.set((1 - k) / 2, (1 - k) / 2);
  const label = new THREE.Mesh(
    new THREE.CircleGeometry(LABEL_R, 96),
    new THREE.MeshBasicMaterial({ map: labelTex, toneMapped: false }),
  );
  label.rotation.x = -Math.PI / 2;
  label.position.y = LID_TOP_Y + 0.002;
  label.renderOrder = 5;
  lid.add(label);
  root.add(lid);

  /* chips */
  const chipTex = loader.load("/images/real/textura-chip.webp", loaded, undefined, loaded);
  chipTex.colorSpace = THREE.SRGBColorSpace;
  chipTex.wrapS = chipTex.wrapT = THREE.RepeatWrapping;
  chipTex.repeat.set(1.2, 1.2);
  const outline = chipOutline();
  const S = 0.27;
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x * S, y * S)));
  const chipGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.018, bevelEnabled: false, curveSegments: 1 });
  chipGeo.translate(0, 0, -0.009);
  {
    const p = chipGeo.attributes.position as THREE_NS.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      p.setZ(i, p.getZ(i) - 0.55 * (x * x) + 0.12 * y * y); // leve curvatura, como o chip real
    }
    chipGeo.computeVertexNormals();
  }
  chipGeo.rotateX(-Math.PI / 2);
  const chipFace = new THREE.MeshStandardMaterial({ map: chipTex, bumpMap: chipTex, bumpScale: 1.6, roughness: 0.78 });
  const chipSide = new THREE.MeshStandardMaterial({ color: 0x8a3510, roughness: 0.9 });
  const pile = buildPile(THREE);
  const chips = new THREE.InstancedMesh(chipGeo, [chipFace, chipSide], pile.length);
  chips.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  chips.frustumCulled = false;
  chips.renderOrder = 0;
  root.add(chips);

  /* poses da tampa */
  const lidClosedPos = new THREE.Vector3(0, LID_Y, 0);
  const lidOpenPos = new THREE.Vector3(1.6, 2.15, -0.8);
  const lidClosedQ = new THREE.Quaternion();
  const lidOpenQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5, 0.25, 0.5));

  const state: PotState = { ...POT_CLOSED };
  const tmpM = new THREE.Matrix4();
  const tmpP = new THREE.Vector3();
  const tmpQ = new THREE.Quaternion();
  const tmpS = new THREE.Vector3();
  const lookAt = new THREE.Vector3();

  function update() {
    root.rotation.y = state.yaw;

    const o = easeInOut(clamp01(state.open));
    lid.position.lerpVectors(lidClosedPos, lidOpenPos, o);
    lid.quaternion.slerpQuaternions(lidClosedQ, lidOpenQ, o);

    for (let i = 0; i < pile.length; i++) {
      const c = pile[i];
      const t = clamp01((state.fill - c.start) / 0.2);
      if (t <= 0) {
        tmpS.setScalar(0);
        tmpP.copy(c.spawn);
        tmpQ.copy(c.spawnQ);
      } else {
        tmpP.set(mix(c.spawn.x, c.target.x, 1 - (1 - t) * (1 - t)), mix(c.spawn.y, c.target.y, t * t), mix(c.spawn.z, c.target.z, 1 - (1 - t) * (1 - t)));
        tmpQ.slerpQuaternions(c.spawnQ, c.targetQ, Math.min(1, t * 1.15));
        tmpS.setScalar(c.scale);
      }
      tmpM.compose(tmpP, tmpQ, tmpS);
      chips.setMatrixAt(i, tmpM);
    }
    chips.instanceMatrix.needsUpdate = true;

    uniforms.uSheen.value = state.sheen;

    // câmera: enquadra o pote fechado ou o pote com a tampa erguida
    const f = easeInOut(clamp01(state.frame));
    const aspect = camera.aspect || 1;
    const narrow = aspect < 0.9 ? (0.9 / aspect) * 0.92 : 1;
    const dist = mix(6.9, 11.2, f) * Math.max(1, narrow);
    const elev = mix(0.4, 0.52, f);
    lookAt.set(mix(0, 0.35, f), mix(0.76, 1.4, f), 0);
    camera.position.set(lookAt.x, lookAt.y + Math.sin(elev) * dist, Math.cos(elev) * dist);
    camera.lookAt(lookAt);
  }

  function render() {
    update();
    renderer.render(scene, camera);
  }

  function resize(fw?: number, fh?: number) {
    const w = fw ?? (mount.clientWidth || 1);
    const h = fh ?? (mount.clientHeight || 1);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    render();
  }

  resize();

  return {
    canvas,
    set(s) {
      Object.assign(state, s);
    },
    render,
    resize,
    dispose() {
      renderer.dispose();
      [bowlGeo, lidGeo, tabGeo, chipGeo, shadow.geometry, label.geometry].forEach((g) => g.dispose());
      [backMat, frontMat, chipFace, chipSide, label.material as THREE_NS.Material, shadow.material as THREE_NS.Material].forEach((m) =>
        m.dispose(),
      );
      labelTex.dispose();
      chipTex.dispose();
      canvas.remove();
    },
  };
}
