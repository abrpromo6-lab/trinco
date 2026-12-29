// Montagem: tudo é função do tempo. b = batidas a partir da virada da música.
const $ = (s) => document.querySelector(s);
export const BT = 0.7685, V0 = 3.105;
const PARAM = new URLSearchParams(location.search);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, k) => a + (b - a) * k;
const k01 = (x, a, b) => cl((x - a) / (b - a));
const sai = (k) => 1 - (1 - cl(k)) ** 4;
const ent = (k) => cl(k) ** 3;
const io = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
const pula = (k) => { k = cl(k); return k === 0 ? 0 : 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2; };

/* ── quadros gravados do site ── */
const QTD = { abre: 876, tampa: 132, projeto: 132, novo: 192, pc: 102, eu: +(PARAM.get("eu") || 0) };
const cache = new Map();
async function quadro(clipe, t) {
  const i = cl(Math.round(t * 60), 0, QTD[clipe] - 1);
  const u = `/q/${clipe}/${String(i).padStart(4, "0")}.jpg`;
  if (!cache.has(u)) {
    if (cache.size > 14) { const [a, v] = cache.entries().next().value; cache.delete(a); v.then((x) => x.close?.()); }
    cache.set(u, fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.blob(); }).then((x) => createImageBitmap(x)));
  }
  return cache.get(u);
}
const chaves = (c, x) => { for (let i = 1; i < c.length; i++) if (x <= c[i][0]) return mix(c[i - 1][1], c[i][1], cl((x - c[i - 1][0]) / (c[i][0] - c[i - 1][0]))); return c.at(-1)[1]; };

/* ── cenas em tela cheia: [batida, segundo do clipe] + câmera [batida, zoom, x, y] ── */
const CENAS = [
  { b0: -0.02, b1: 4, clipe: "abre", tempo: [[0, 1.46], [0.75, 1.8], [1.5, 2.3], [4, 4.3]], cam: [[0, 1, 0.5, 0.5], [1.5, 1, 0.5, 0.5], [1.51, 1.75, 0.5, 0.4], [2.25, 1.62, 0.5, 0.4], [2.26, 1.12, 0.5, 0.5], [4, 1, 0.5, 0.5]] },
  { b0: 4, b1: 7, clipe: "abre", tempo: [[4, 4.98], [4.75, 5.35], [7, 6.55]], cam: [[4, 1.3, 0.5, 0.45], [4.75, 1.08, 0.5, 0.5], [7, 1, 0.5, 0.5]] },
  { b0: 7, b1: 10.5, clipe: "abre", tempo: [[7, 6.78], [8, 7.29], [8.75, 7.7], [9.5, 8.34], [10.5, 9.1]], cam: [[7, 1.25, 0.45, 0.5], [8.7, 1.4, 0.47, 0.51], [10.5, 1.6, 0.55, 0.53]] },
  { b0: 10.5, b1: 13, clipe: "abre", tempo: [[10.5, 9.68], [12, 10.15], [13, 10.95]], cam: [[10.5, 1.35, 0.5, 0.5], [11.25, 1.04, 0.5, 0.5], [13, 1.14, 0.5, 0.48]] },
  { b0: 13, b1: 16, clipe: "abre", tempo: [[13, 10.98], [13.7, 11.32], [14.05, 11.8], [15.05, 12.6], [15.5, 13.02], [16, 13.45]], cam: [[13, 1.2, 0.5, 0.5], [13.75, 1, 0.5, 0.5], [16, 1.22, 0.5, 0.46]] },
  { b0: 18.5, b1: 20.5, clipe: "projeto", tempo: [[18.5, 0.12], [19.25, 0.62], [20.5, 1.9]], cam: [[18.5, 1, 0.4, 0.4], [19.25, 1.06, 0.36, 0.4], [19.26, 1.26, 0.39, 0.38], [20.5, 1.31, 0.385, 0.37]] },
  { b0: 20.5, b1: 23, clipe: "novo", tempo: [[20.5, 0.42], [21.25, 0.86], [21.6, 1.15], [23, 2.6]], cam: [[20.5, 1.3, 0.5, 0.42], [21.25, 1.45, 0.5, 0.46], [21.26, 1.12, 0.5, 0.45], [23, 1, 0.5, 0.45]] },
];
// pancadas: [batida, força]
const PANC = [[0, 1.5], [0.75, 0.5], [1.5, 0.9], [2.26, 0.6], [4, 1], [4.75, 0.5], [5.5, 0.45], [7, 0.8], [8, 0.9], [8.75, 0.9], [9.5, 0.9], [10.5, 1], [11.25, 0.5], [12, 0.6], [13, 1.5], [13.75, 0.5], [14.5, 0.45], [15.5, 0.8], [16, 1.1], [16.75, 0.4], [17.25, 0.7], [18.5, 0.9], [19.26, 0.8], [20.5, 0.8], [21.26, 1.3], [22, 0.4], [23, 1.2], [23.75, 0.4], [24.5, 0.4]];
const golpe = (b) => PANC.reduce((s, [x, f]) => s + (b >= x ? f * Math.exp(-(b - x) * 7) : 0), 0);
// golpes de espada que cortam a tela: [batida, ângulo]
const MARCA = [[0.6, 852], [0.6667, 847], [0.7333, 844], [0.8, 838], [0.8667, 829], [0.9333, 822], [1.0, 813], [1.0667, 806], [1.1333, 796], [1.2, 786], [1.2667, 776], [1.3333, 766], [1.4, 753], [1.4667, 743], [1.5333, 733], [1.6, 723], [1.6667, 713], [1.7333, 706], [1.8, 696], [1.8667, 688], [1.9333, 683], [2.0, 678], [2.0667, 673], [2.1333, 671]];
const CORTES = [[8, -0.62], [8.75, 0.5], [9.5, -0.2], [10.5, -0.62]];

/* ── shader: zoom, tremor, borrão radial, cor separada, clarão e corte de espada ── */
const gl = $("#gl").getContext("webgl2", { preserveDrawingBuffer: true, antialias: false });
const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
const pr = gl.createProgram();
gl.attachShader(pr, sh(gl.VERTEX_SHADER, `#version 300 es
in vec2 a;out vec2 v;void main(){v=a*.5+.5;v.y=1.-v.y;gl_Position=vec4(a,0,1);}`));
gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D A,B;uniform vec4 cA,cB;uniform float bl,ca,cl,ang,ab,fio;
vec2 cam(vec2 p,vec4 c){float s=sin(c.w),k=cos(c.w);vec2 d=(p-.5)*vec2(1.,16./9.);d=mat2(k,-s,s,k)*d/vec2(1.,16./9.);return d/c.z+c.xy;}
vec2 esp(vec2 u){u=abs(u);return 1.-abs(1.-u);}
vec3 pega(sampler2D T,vec2 u,vec2 c){vec3 r=vec3(0);float n=0.;float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
 int N=bl>.002?18:1;for(int i=0;i<N;i++){float t=N>1?(float(i)+j)/18.-.5:0.;vec2 q=c+(u-c)*(1.+t*bl);vec2 d=(u-c)*ca;
 r+=vec3(texture(T,esp(q+d)).r,texture(T,esp(q)).g,texture(T,esp(q-d)).b);n+=1.;}return r/n;}
void main(){
 vec2 p=(v-.5)*vec2(1.,16./9.);vec2 dir=vec2(cos(ang),sin(ang)),nor=vec2(-dir.y,dir.x);
 vec3 c;float l=dot(p,nor);
 if(ab>0.){float s=sign(l);vec2 q=p-nor*s*ab-dir*s*ab*.45;bool mesma=dot(q,nor)*s>0.;
  if(mesma){c=pega(A,cam(q/vec2(1.,16./9.)+.5,cA),vec2(.5));c*=1.-.55*exp(-abs(dot(q,nor))*26.);}
  else if(cB.z<0.)c=mix(vec3(1.,.42,.08),vec3(1.,.86,.55),exp(-abs(l)*40.))*(1.-.35*abs(dot(p,dir)));
  else c=pega(B,cam(v,cB),vec2(.5));
 }else c=pega(A,cam(v,cA),vec2(.5));
 float L=exp(-abs(l)*mix(900.,90.,fio))*fio*step(-1.,0.);c+=vec3(1.,.93,.8)*L*2.2*smoothstep(1.25,.1,abs(dot(p,dir)));
 c*=1.-.34*smoothstep(.55,1.15,length(p));c=mix(c,vec3(1.,.93,.82),cl);o=vec4(c,1);}`));
gl.linkProgram(pr); gl.useProgram(pr);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
const la = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(la); gl.vertexAttribPointer(la, 2, gl.FLOAT, false, 0, 0);
const U = (n) => gl.getUniformLocation(pr, n);
const tex = ["A", "B"].map((n, i) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x); gl.uniform1i(U(n), i); return t; });
const sobe = (i, im) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); };

/* ── textos ── */
const FRASES = [
  { b0: -1, b1: -0.12, y: 250, t: ["mas olha", "no que deu"], tam: 230, cor: "l" },
  { b0: 0.1, b1: 1.3, y: 1290, t: ["virou", "um site"], tam: 250, cor: "l" },
  { b0: 7.05, b1: 9.0, y: 330, t: ["com mascote", "samurai"], tam: 170 },
  { b0: 14.25, b1: 15.9, y: 300, t: ["tudo no scroll"], tam: 150, cor: "l" },
  { b0: 16.1, b1: 17.2, y: 210, t: ["no celular"], tam: 210, cor: "l" },
  { b0: 17.35, b1: 18.45, y: 330, t: ["e no pc"], tam: 230, cor: "l" },
];
for (const f of FRASES) {
  f.el = document.createElement("div"); f.el.className = "tx"; f.el.style.cssText = `top:${f.y}px;font-size:${f.tam}px`;
  f.ls = f.t.map((l, i) => { const d = document.createElement("div"); const s = document.createElement("span"); s.textContent = l; if (f.solto) s.style.textShadow = "0 10px 0 #350c05, 0 0 60px #230702"; else s.className = "cx " + (f.cor || (i % 2 ? "l" : "")); s.style.display = "inline-block"; d.style.marginTop = i ? (f.solto ? "0" : "-6px") : 0; d.append(s); f.el.append(d); return s; });
  $("#txt").append(f.el);
}
const mao = document.createElement("div"); mao.className = "mao"; mao.textContent = "👇"; mao.style.top = "770px"; $("#txt").append(mao);

/* ── aparelhos ── */
const FONES = [0, 1, 2, 3].map(() => { const d = document.createElement("div"); d.className = "fone"; const c = document.createElement("canvas"); c.width = 1080; c.height = 1920; d.append(c); $("#fones").append(d); return { d, x: c.getContext("2d") }; });
const tela = async (f, clipe, t, tr) => { f.x.drawImage(await quadro(clipe, t), 0, 0, 1080, 1920); f.d.style.transform = tr; f.d.classList.remove("some"); };
const pcx = $("#pc canvas").getContext("2d");

/* ── encerramento ── */
const R = "/site/images/real/";
$("#fim").innerHTML = `<div class="fundo"></div><div class="giro" style="top:120px">CROCANTE</div><div class="giro" style="top:1290px">CROCANTE</div>
${[1, 2, 5, 4, 3, 1, 4, 2].map((n) => `<img class="ch" src="${R}chips/chip-0${n}-${["", "frontal", "inclinado", "lateral", "diagonal", "quebrado"][n]}.webp">`).join("")}
<img id="cen" src="${R}cenouritos.webp" style="left:240px;top:760px;width:600px;transform-origin:50% 100%">
<div class="tx" style="top:235px;font-size:165px"><span style="display:inline-block">e era só um</span><br><span class="cx l" style="font-size:145px;margin-top:10px">trabalho de</span><br><span class="cx l" style="font-size:145px;margin-top:-8px">escola</span></div>
<div class="url" style="top:1430px"><span>trincoo.netlify.app</span></div>`;
const chips = [...document.querySelectorAll(".ch")];
const POS = [[-150, 150, 290, -20], [880, 90, 260, 25], [-90, 980, 280, 40], [880, 900, 300, -35], [40, 1500, 250, 10], [760, 1530, 330, -15], [-20, 620, 170, 60], [930, 560, 170, -50]];

const camera = (c, b) => { const ks = c.cam; let i = 1; while (i < ks.length - 1 && b > ks[i][0]) i++; const a = ks[i - 1], z = ks[i], k = cl((b - a[0]) / (z[0] - a[0])); const e = sai(k) * 0.6 + k * 0.4; return [1, 2, 3].map((j) => mix(a[j], z[j], e)); };
const ver = (s, on) => $(s).classList.toggle("some", !on);

window.pinta = async (v) => {
  const b = (v - V0) / BT;
  const g = golpe(b);
  const tr = (n) => Math.sin(v * 97 + n * 2.1) * Math.sin(v * 61 + n) * g;
  /* tela cheia */
  const cena = CENAS.find((c) => b >= c.b0 && b < c.b1);
  ver("#gl", !!cena);
  ver("#cam", !!cena && cena.clipe === "projeto");
  if (cena) {
    const [z, x, y] = camera(cena, b);
    const zz = z * (1 + 0.055 * g);
    const mx = 0.5 / zz, cx = cl(x + tr(1) * 0.014, mx, 1 - mx), cy = cl(y + tr(2) * 0.009, mx, 1 - mx), rot = tr(3) * 0.016;
    sobe(0, await quadro(cena.clipe, chaves(cena.tempo, b)));
    const corte = CORTES.find(([x]) => b >= x - 0.1 && b < x + 0.5);
    let ab = 0, fio = 0, ang = 0;
    let cB = [cx, cy, zz, rot];
    if (corte) {
      const d = b - corte[0]; ang = corte[1];
      fio = d < 0 ? ent((d + 0.1) / 0.1) : Math.exp(-d * 9);
      // a metade abre e fecha; no último golpe ela não volta e revela a cena seguinte
      ab = d > 0 ? 0.042 * sai(d / 0.08) * (1 - io(cl((d - 0.1) / 0.32))) : 0;
      if (corte[0] === 10.5) {
        ab = d > 0 ? 1.25 * ent(d / 0.5) + 0.05 * sai(d / 0.06) : 0;
        if (d >= 0) { sobe(1, await quadro(cena.clipe, chaves(cena.tempo, b))); sobe(0, await quadro("abre", 9.1)); }
      } else sobe(1, await quadro(cena.clipe, chaves(cena.tempo, b) + 0.12));
      cB = [cx, cy, corte[0] === 10.5 ? zz : -1, rot];
    }
    const cA = corte && corte[0] === 10.5 && b >= 10.5 ? [0.55, 0.53, 1.6, rot] : [cx, cy, zz, rot];
    // borrão nas entradas e na estourada
    const entra = Math.exp(-(b - cena.b0) * 13) * (cena.b0 > 0 && cena.b0 !== 10.5 ? 0.32 : 0.2);
    gl.uniform4f(U("cA"), ...cA); gl.uniform4f(U("cB"), ...cB);
    gl.uniform1f(U("bl"), entra + g * 0.05); gl.uniform1f(U("ca"), g * 0.014);
    gl.uniform1f(U("cl"), 0); gl.uniform1f(U("ang"), ang); gl.uniform1f(U("ab"), ab); gl.uniform1f(U("fio"), fio);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (cena.clipe === "projeto") {
      // marca-texto preso à mesma câmera
      $("#cam").style.transformOrigin = "0 0";
      $("#cam").style.transform = `translate(540px,960px) rotate(${rot}rad) scale(${zz}) translate(${-cx * 1080}px,${-cy * 1920}px)`;
      const m = $("#marca");
      const y = chaves(MARCA, chaves(cena.tempo, b)); m.style.cssText = `left:36px;top:${y - 10}px;width:664px;height:118px;transform:scaleX(${sai((b - 19.26) / 0.45)})`;
    }
  }
  /* caderno */
  const pap = b < 0;
  ver("#papel", pap);
  if (pap) {
    const pe = document.querySelectorAll(".pal i");
    [-4, -3, -2].forEach((x, i) => { const k = pula((b - x + 0.04) / 0.28); pe[i].style.transform = `scale(${b < x - 0.04 ? 0 : mix(1.9, 1, cl(k))}) rotate(${mix(-9, [-3, 2, -2][i], cl(k))}deg)`; pe[i].style.opacity = b < x - 0.04 ? 0 : 1; });
    const bate = [-4, -3, -2, -1].reduce((s, x) => s + (b >= x - 0.02 ? Math.exp(-(b - x) * 6) : 0), 0);
    const f = ent(k01(b, -1, 0));
    $("#papel").style.transform = `scale(${1.03 + 0.045 * bate + k01(b, -4, -1) * 0.06 + f * 0.25}) rotate(${-2.2 + k01(b, -4, 0) * 2.6}deg)`;
    $("#papel").style.filter = b > -1 ? `blur(${sai(k01(b, -1, -0.5)) * 9}px) brightness(${mix(1, 0.42, sai(k01(b, -1, -0.5)))})` : "none";
    if (QTD.eu) { ver("#eu", true); ver("#folha", false); $("#eu").getContext("2d").drawImage(await quadro("eu", v), 0, 0, 1080, 1920); }
  }
  /* aparelhos */
  FONES.forEach((f) => f.d.classList.add("some"));
  const sobeFone = b >= -1 && b < 0;
  const tres = b >= 16 && b < 17.25;
  ver("#fones", sobeFone || tres);
  if (sobeFone) {
    const s = pula(k01(b, -1, -0.55)), z = ent(k01(b, -0.62, 0));
    const e = mix(0.52, 1, z);
    await tela(FONES[0], "abre", Math.max(0, 1.46 + b * BT * 1.25), `translate3d(0,${mix(1500, mix(420, 0, z), s)}px,0) rotateX(${mix(24, 0, z)}deg) rotateY(${mix(-20, 0, z)}deg) rotateZ(${mix(7, 0, z)}deg) scale(${e})`);
  }
  if (tres) {
    const k = sai((b - 16) / 0.5), q = (b - 16) / 1.25, s = ent(k01(b, 17.02, 17.25));
    const V = [["tampa", 0.95 + q * 0.9, -1], ["novo", 1.5 + q, 1], ["abre", 2.6 + q * 1.4, 0]];
    for (const [i, [c, t, l]] of V.entries())
      await tela(FONES[i], c, t, `translate3d(${l * mix(200, 390, k) - s * 1500}px,${mix(1300, l ? 60 : 200, k) + Math.sin(v * 3 + i) * 10}px,${l ? -520 : -60}px) rotateY(${l * -30 + mix(34, -8, q)}deg) rotateX(6deg) rotateZ(${l * 5 + s * -8}deg) scale(${0.62 * (1 + 0.03 * g)})`);
  }
  const pc = b >= 17.05 && b < 18.5;
  ver("#pc", pc);
  if (pc) {
    const k = sai((b - 17.05) / 0.5), q = (b - 17.05) / 1.45;
    pcx.drawImage(await quadro("pc", q * 1.65), 0, 0, 1440, 810);
    $(".note").style.transform = `translate3d(${mix(1700, 0, k)}px,${mix(120, 60, k)}px,0) rotateX(${mix(18, 8, q)}deg) rotateY(${mix(46, -13, sai(q * 1.2))}deg) rotateZ(${mix(6, -1.5, k)}deg) scale(${(0.66 + 0.05 * q) * (1 + 0.03 * g)})`;
  }
  ver("#palco", b >= 16 && b < 18.5);
  document.querySelectorAll("#palco .giro").forEach((e, i) => (e.style.transform = `translateX(${-900 + (i ? 1 : -1) * (b - 17.2) * 260}px)`));
  /* textos */
  for (const f of FRASES) {
    const on = b >= f.b0 && b < f.b1;
    f.el.classList.toggle("some", !on);
    if (!on) continue;
    f.ls.forEach((l, i) => {
      const k = pula((b - f.b0 - i * 0.16) / 0.3), s = ent(k01(b, f.b1 - 0.16, f.b1));
      l.style.opacity = b - f.b0 - i * 0.16 < 0 ? 0 : 1;
      l.style.transform = `translateX(${s * (i % 2 ? 900 : -900)}px) scale(${mix(0.3, 1, k) * (1 + 0.04 * g)}) rotate(${mix(i % 2 ? 9 : -9, i % 2 ? 1.6 : -1.6, cl(k)) + tr(i + 5) * 1.2}deg)`;
    });
  }
  mao.classList.toggle("some", !(b >= -0.8 && b < -0.2) || !!QTD.eu);
  mao.style.transform = `translateY(${Math.abs(Math.sin((b + 0.8) * Math.PI * 3.3)) * -60}px) scale(${pula((b + 0.8) / 0.25)})`;
  /* fim */
  const fim = b >= 23;
  ver("#fim", fim);
  if (fim) {
    const d = b - 23;
    const pul = [0, 1, 2, 3].reduce((s, x) => { const q = d - x - 0.02; return q > 0 && q < 0.55 ? s + Math.sin((q / 0.55) * Math.PI) : s; }, 0);
    const ch = Math.exp(-(d % 1) * 8);
    $("#cen").style.transform = `translateY(${mix(900, 0, sai(d / 0.45)) - pul * 70}px) rotate(${Math.sin(d * Math.PI) * 3}deg) scale(${1 + 0.05 * ch * cl(d)},${1 - 0.06 * ch * cl(d)})`;
    $("#fim").querySelectorAll(".tx span").forEach((e, i) => { const q = d - i * 0.17; e.style.opacity = q < 0 ? 0 : 1; e.style.transform = `scale(${mix(1.8, 1, cl(pula(q / 0.28)))}) rotate(${[-2, 1.5, -1.5][i]}deg)`; });
    const u = pula((d - 0.75) / 0.35); $("#fim .url span").style.transform = `scale(${d < 0.75 ? 0 : u * (1 + 0.035 * Math.exp(-(d % 1) * 6))})`;
    $("#fim").querySelectorAll(".giro").forEach((e, i) => (e.style.transform = `translateX(${-1300 + (i ? 1 : -1) * d * 130}px)`));
    chips.forEach((c, i) => { const [x, y, w, r] = POS[i]; const k = sai((d - 0.04 * i) / 0.6); c.style.cssText = `width:${w}px;left:${mix(540 - w / 2, x, k)}px;top:${mix(900, y, k)}px;transform:rotate(${r + d * (i % 2 ? 24 : -20)}deg) scale(${k});filter:${w < 200 ? "blur(4px) brightness(.8)" : "drop-shadow(0 24px 24px #0006)"}`; });
  }
  /* clarão das viradas */
  const cla = [[0, 0.95, 7], [13, 0.7, 8], [16, 0.6, 10], [18.5, 0.45, 12], [21.26, 0.75, 7], [23, 0.75, 9]].reduce((s, [x, f, q]) => Math.max(s, b >= x ? f * Math.exp(-(b - x) * q) : 0), 0);
  $("#branco").style.opacity = cla;
  await Promise.all([...document.images].map((i) => (i.complete ? 0 : i.decode().catch(() => 0))));
};
await document.fonts.load("900 100px BS", "A").then(() => document.fonts.load("100px Mao", "a"));
window.pronto = true;
