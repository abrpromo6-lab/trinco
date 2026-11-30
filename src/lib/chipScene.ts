/**
 * Cena 3D da abertura: um chip de cenoura TRINCÔ entra girando, racha e explode em pedaços.
 * Carregado sob demanda (import dinâmico de three) para não pesar no restante do site.
 */
import type * as THREE_NS from "three";
import { isLiteDevice } from "./device";

type Three = typeof THREE_NS;
type V2 = [number, number];

export type ChipSceneEvents = {
  onBreak?: () => void;
  onReveal?: () => void;
  onEnd?: () => void;
};

/** Momentos da animação (segundos). */
export const TIMELINE = {
  enter: 1.0,
  crack: 1.15,
  burst: 1.5,
  reveal: 1.78,
  end: 3.3,
};

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);
const easeOutBack = (x: number) => {
  const c1 = 1.5;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/* ───────────── Forma do chip (triângulo arredondado, borda irregular) ───────────── */
export function chipOutline(): V2[] {
  const V: V2[] = [
    [0, 1.05],
    [-1.0, -0.68],
    [1.0, -0.68],
  ];
  const r = 0.2;
  const pts: V2[] = [];
  const unit = (a: V2, b: V2): V2 => {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy);
    return [dx / l, dy / l];
  };
  for (let i = 0; i < 3; i++) {
    const cur = V[i];
    const prev = V[(i + 2) % 3];
    const next = V[(i + 1) % 3];
    const up = unit(cur, prev);
    const un = unit(cur, next);
    const a: V2 = [cur[0] + up[0] * r, cur[1] + up[1] * r];
    const b: V2 = [cur[0] + un[0] * r, cur[1] + un[1] * r];
    // canto arredondado (Bézier quadrática)
    for (let s = 0; s <= 8; s++) {
      const t = s / 8;
      const x = (1 - t) ** 2 * a[0] + 2 * (1 - t) * t * cur[0] + t * t * b[0];
      const y = (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * cur[1] + t * t * b[1];
      pts.push([x, y]);
    }
    // aresta até o próximo canto, com leve ondulação orgânica
    const un2 = unit(next, cur);
    const end: V2 = [next[0] + un2[0] * r, next[1] + un2[1] * r];
    const dir = unit(b, end);
    const normal: V2 = [dir[1], -dir[0]];
    const N = 40;
    for (let s = 1; s < N; s++) {
      const t = s / N;
      const wob = Math.sin(t * Math.PI) * (Math.sin(t * 23 + i * 2) * 0.012 + Math.sin(t * 57 + i) * 0.006);
      pts.push([b[0] + (end[0] - b[0]) * t + normal[0] * wob, b[1] + (end[1] - b[1]) * t + normal[1] * wob]);
    }
  }
  return pts;
}

/* ───────────── Fratura: fatias radiais + anel interno ───────────── */
function shatter(outline: V2[], rand: () => number): V2[][] {
  const C: V2 = [0.04, 0.02];
  const angleOf = (p: V2) => Math.atan2(p[1] - C[1], p[0] - C[0]);
  const angles = outline.map(angleOf);
  const K = 7;
  const step = (Math.PI * 2) / K;
  const base = rand() * step;
  const idx: number[] = [];
  for (let k = 0; k < K; k++) {
    const target = base + k * step + (rand() - 0.5) * step * 0.45 - Math.PI;
    let best = 0;
    let bestD = Infinity;
    angles.forEach((a, i) => {
      const d = Math.abs(Math.atan2(Math.sin(a - target), Math.cos(a - target)));
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    if (!idx.includes(best)) idx.push(best);
  }
  idx.sort((a, b) => a - b);

  const J: V2[] = idx.map((i) => {
    const B = outline[i];
    const t = 0.4 + rand() * 0.18;
    const dx = B[0] - C[0];
    const dy = B[1] - C[1];
    const j = (rand() - 0.5) * 0.09;
    return [C[0] + dx * t - dy * j, C[1] + dy * t + dx * j];
  });

  const pieces: V2[][] = [];
  const n = idx.length;
  for (let k = 0; k < n; k++) {
    const i0 = idx[k];
    const i1 = idx[(k + 1) % n];
    const Jk = J[k];
    const Jn = J[(k + 1) % n];
    const mid: V2 = [(Jk[0] + Jn[0]) / 2, (Jk[1] + Jn[1]) / 2];
    const sc = 1.05 + rand() * 0.15;
    const M: V2 = [C[0] + (mid[0] - C[0]) * sc + (rand() - 0.5) * 0.05, C[1] + (mid[1] - C[1]) * sc + (rand() - 0.5) * 0.05];

    pieces.push([C, Jk, M, Jn]);

    const seg: V2[] = [];
    let i = i0;
    for (let guard = 0; guard < outline.length + 1; guard++) {
      seg.push(outline[i]);
      if (i === i1) break;
      i = (i + 1) % outline.length;
    }
    pieces.push([Jk, ...seg, Jn, M]);
  }
  return pieces;
}

/* ───────────── Textura do chip (pintada em canvas) ───────────── */
function chipTexture(THREE: Three) {
  const size = 1024;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const rand = seeded(11);

  const grad = g.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, "#f7a13a");
  grad.addColorStop(0.45, "#e8701d");
  grad.addColorStop(1, "#b8460f");
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);

  // áreas tostadas
  for (let i = 0; i < 14; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 40 + rand() * 120;
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, `rgba(120,40,10,${0.18 + rand() * 0.22})`);
    rg.addColorStop(1, "rgba(120,40,10,0)");
    g.fillStyle = rg;
    g.fillRect(0, 0, size, size);
  }
  // brilho dourado
  for (let i = 0; i < 8; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 60 + rand() * 110;
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, "rgba(255,200,120,0.18)");
    rg.addColorStop(1, "rgba(255,214,140,0)");
    g.fillStyle = rg;
    g.fillRect(0, 0, size, size);
  }
  // grão / tempero
  const specks = ["#7a2a0c", "#a8461a", "#ffd08a", "#5a1f0a", "#c2410c", "#fff0d0"];
  for (let i = 0; i < 9000; i++) {
    g.globalAlpha = 0.25 + rand() * 0.55;
    g.fillStyle = specks[Math.floor(rand() * specks.length)];
    const s = 0.8 + rand() * 2.6;
    g.fillRect(rand() * size, rand() * size, s, s);
  }
  // orégano
  g.globalAlpha = 0.85;
  for (let i = 0; i < 70; i++) {
    g.save();
    g.translate(rand() * size, rand() * size);
    g.rotate(rand() * Math.PI);
    g.fillStyle = rand() > 0.5 ? "#3d5a1c" : "#55702a";
    g.fillRect(-4, -1.5, 6 + rand() * 6, 3 + rand() * 2);
    g.restore();
  }
  // pimenta-do-reino
  for (let i = 0; i < 90; i++) {
    g.fillStyle = "#24140c";
    g.beginPath();
    g.arc(rand() * size, rand() * size, 1.5 + rand() * 2.2, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  // Assim que carregar, troca a pintura pela foto real da superfície do chip TRINCÔ.
  const photo = new Image();
  photo.decoding = "async";
  photo.onload = () => {
    g.globalAlpha = 1;
    g.drawImage(photo, 0, 0, size, size);
    tex.needsUpdate = true;
  };
  photo.src = "/images/real/textura-chip.webp";
  return tex;
}

type Shard = {
  mesh: THREE_NS.Mesh;
  home: THREE_NS.Vector3;
  dir: THREE_NS.Vector2;
  vel: THREE_NS.Vector3;
  spin: THREE_NS.Vector3;
  dist: number;
};

export function createChipScene(THREE: Three, mount: HTMLElement, events: ChipSceneEvents = {}) {
  const rand = seeded(2024);

  // no celular: sem antialias e resolução 1x (a cena dura 3 s e fica muito mais leve)
  const lite = isLiteDevice();
  const renderer = new THREE.WebGLRenderer({ antialias: !lite, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, lite ? 1 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  renderer.domElement.setAttribute("aria-hidden", "true");
  mount.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 6);

  // Luz quente, como fotografia gastronômica
  scene.add(new THREE.HemisphereLight(0xffe2c2, 0x3a0d06, 0.7));
  const key = new THREE.DirectionalLight(0xffecd2, 2.1);
  key.position.set(2.5, 3.5, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xff7a26, 2.2);
  rim.position.set(-4, -1.5, -2);
  scene.add(rim);
  const fill = new THREE.PointLight(0xffa24d, 6, 12);
  fill.position.set(-2, 1, 3);
  scene.add(fill);

  const tex = chipTexture(THREE);
  const faceMat = new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 2.2, roughness: 0.72, metalness: 0 });
  // laterais (e rachaduras) em tom tostado escuro
  const sideMat = new THREE.MeshStandardMaterial({ color: 0x7a2c0e, roughness: 0.95, metalness: 0 });

  const outline = chipOutline();
  const pieces = shatter(outline, rand);
  const group = new THREE.Group();
  scene.add(group);

  const DEPTH = 0.075;
  const UV = (x: number) => x * 0.46 + 0.5;
  const shards: Shard[] = pieces.map((poly): Shard => {
    const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length;
    const cy = poly.reduce((s, p) => s + p[1], 0) / poly.length;
    const shape = new THREE.Shape(poly.map(([x, y]) => new THREE.Vector2(x - cx, y - cy)));
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: DEPTH,
      // sem bisel: antes do estalo, as emendas entre os pedaços ficam invisíveis
      bevelEnabled: false,
      curveSegments: 1,
    });
    geo.translate(0, 0, -DEPTH / 2);
    const pos = geo.attributes.position as THREE_NS.BufferAttribute;
    const uv = geo.attributes.uv as THREE_NS.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i) + cx;
      const wy = pos.getY(i) + cy;
      // leve curvatura, como um chip de verdade
      pos.setZ(i, pos.getZ(i) - 0.22 * (wx * wx + wy * wy) + 0.07 * Math.sin(wx * 2.4 + wy));
      uv.setXY(i, UV(wx), UV(wy));
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, [faceMat, sideMat]);
    mesh.position.set(cx, cy, 0);
    group.add(mesh);
    const d = new THREE.Vector2(cx - 0.04, cy - 0.02);
    if (d.lengthSq() < 1e-4) d.set(rand() - 0.5, rand() - 0.5);
    d.normalize();
    const dist = Math.hypot(cx, cy);
    return {
      mesh,
      home: mesh.position.clone(),
      dir: d,
      vel: new THREE.Vector3(),
      spin: new THREE.Vector3(),
      dist,
    };
  });

  // Farelos
  const CRUMBS = 140;
  const crumbGeo = new THREE.IcosahedronGeometry(0.028, 0);
  const crumbMat = new THREE.MeshStandardMaterial({ color: 0xef8a33, roughness: 0.8 });
  const crumbs = new THREE.InstancedMesh(crumbGeo, crumbMat, CRUMBS);
  crumbs.visible = false;
  group.add(crumbs);
  const crumbPos = Array.from({ length: CRUMBS }, () => new THREE.Vector3());
  const crumbVel = Array.from({ length: CRUMBS }, () => new THREE.Vector3());
  const crumbScale = Array.from({ length: CRUMBS }, () => 0.5 + rand() * 1.6);
  const crumbRot = Array.from({ length: CRUMBS }, () => new THREE.Euler(rand() * 6, rand() * 6, rand() * 6));
  const tmp = new THREE.Object3D();
  const crumbColor = new THREE.Color();
  for (let i = 0; i < CRUMBS; i++) {
    crumbColor.setHSL(0.06 + rand() * 0.04, 0.85, 0.42 + rand() * 0.2);
    crumbs.setColorAt(i, crumbColor);
  }

  let baseScale = 1;
  const resize = () => {
    const w = mount.clientWidth || window.innerWidth;
    const h = mount.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    baseScale = Math.min(1, 1.45 * camera.aspect);
  };
  resize();
  window.addEventListener("resize", resize);

  let raf = 0;
  let last = performance.now();
  const start = last;
  let broken = false;
  let revealed = false;

  const burst = () => {
    broken = true;
    shards.forEach((s) => {
      const speed = 2.2 + s.dist * 2.6 + rand() * 1.4;
      s.vel.set(s.dir.x * speed, s.dir.y * speed + 1.2 + rand() * 1.2, 1.2 + rand() * 3.2);
      s.spin.set((rand() - 0.5) * 9, (rand() - 0.5) * 9, (rand() - 0.5) * 6);
    });
    crumbs.visible = true;
    for (let i = 0; i < CRUMBS; i++) {
      const a = rand() * Math.PI * 2;
      const r = rand() * 0.6;
      crumbPos[i].set(0.04 + Math.cos(a) * r, 0.02 + Math.sin(a) * r, (rand() - 0.5) * 0.1);
      const sp = 1.5 + rand() * 4.5;
      crumbVel[i].set(Math.cos(a) * sp, Math.sin(a) * sp + 1.5, (rand() - 0.2) * 4);
    }
    events.onBreak?.();
  };

  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = (now - start) / 1000;

    if (!broken) {
      const e = easeOutCubic(clamp01(t / TIMELINE.enter));
      const eb = easeOutBack(clamp01(t / TIMELINE.enter));
      const s = (0.25 + 0.75 * eb) * baseScale;
      group.scale.setScalar(s);
      group.rotation.set(-1.15 + 0.75 * e + Math.sin(t * 1.6) * 0.05, 2.9 - 2.45 * e + Math.sin(t * 1.3) * 0.12, -0.5 + 0.42 * e);
      group.position.set(0, -0.7 + 0.85 * e + Math.sin(t * 2) * 0.03, 0);

      // pressão: os pedaços se afastam um pouco e o chip treme
      const p = smooth(TIMELINE.crack, TIMELINE.burst, t);
      shards.forEach((sh) => {
        sh.mesh.position.set(sh.home.x + sh.dir.x * p * 0.035, sh.home.y + sh.dir.y * p * 0.035, sh.home.z + p * 0.01);
      });
      if (p > 0) {
        group.position.x += Math.sin(t * 95) * 0.018 * p;
        group.rotation.z += Math.sin(t * 80) * 0.03 * p;
      }
      if (t >= TIMELINE.burst) burst();
    } else {
      const since = t - TIMELINE.burst;
      group.rotation.y += dt * 0.25;
      shards.forEach((sh) => {
        sh.vel.y -= 5.5 * dt;
        sh.mesh.position.addScaledVector(sh.vel, dt);
        sh.mesh.rotation.x += sh.spin.x * dt;
        sh.mesh.rotation.y += sh.spin.y * dt;
        sh.mesh.rotation.z += sh.spin.z * dt;
      });
      for (let i = 0; i < CRUMBS; i++) {
        crumbVel[i].y -= 6.5 * dt;
        crumbPos[i].addScaledVector(crumbVel[i], dt);
        crumbRot[i].x += dt * 6;
        crumbRot[i].y += dt * 4;
        tmp.position.copy(crumbPos[i]);
        tmp.rotation.copy(crumbRot[i]);
        tmp.scale.setScalar(crumbScale[i]);
        tmp.updateMatrix();
        crumbs.setMatrixAt(i, tmp.matrix);
      }
      crumbs.instanceMatrix.needsUpdate = true;

      // tremida de câmera no impacto
      const shake = Math.max(0, 0.3 - since) * 0.25;
      camera.position.x = (rand() - 0.5) * shake;
      camera.position.y = (rand() - 0.5) * shake;
      camera.position.z = 6 - easeOutCubic(clamp01(since / 1.2)) * 0.6;
    }

    if (!revealed && t >= TIMELINE.reveal) {
      revealed = true;
      events.onReveal?.();
    }

    renderer.render(scene, camera);

    if (t >= TIMELINE.end) {
      events.onEnd?.();
      return;
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  return {
    dispose() {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      shards.forEach((s) => s.mesh.geometry.dispose());
      crumbGeo.dispose();
      crumbMat.dispose();
      faceMat.dispose();
      sideMat.dispose();
      tex.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
