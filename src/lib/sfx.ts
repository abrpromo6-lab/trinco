/**
 * Efeitos sonoros sintetizados (Web Audio, sem arquivos): vento do golpe, "shing" da lâmina,
 * crocância da cenoura cortada, impulso do salto, pouso e as palmas de "dever cumprido".
 * DESLIGADOS por padrão: só tocam depois que o visitante liga o botão "Som" (e nada é lembrado entre visitas).
 */
export type Sfx = "whoosh" | "slash" | "chop" | "jump" | "land" | "clap";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;
let enabled = false;
const listeners = new Set<(on: boolean) => void>();

export const sfxEnabled = () => enabled;

export function onSfxChange(fn: (on: boolean) => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** Liga/desliga. Chamar a partir de um clique (o navegador só libera o áudio depois de um gesto). */
export function setSfx(on: boolean) {
  enabled = on;
  if (on) {
    if (!ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AC) {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.45;
        master.connect(ctx.destination);
        noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const d = noise.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
    }
    void ctx?.resume();
  } else void ctx?.suspend();
  listeners.forEach((fn) => fn(on));
}

function env(g: GainNode, t: number, peak: number, attack: number, decay: number) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
}

function noiseBurst(t: number, type: BiquadFilterType, f0: number, f1: number, q: number, peak: number, attack: number, decay: number) {
  if (!ctx || !master || !noise) return;
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const filt = ctx.createBiquadFilter();
  filt.type = type;
  filt.Q.value = q;
  filt.frequency.setValueAtTime(f0, t);
  filt.frequency.exponentialRampToValueAtTime(f1, t + attack + decay);
  const g = ctx.createGain();
  env(g, t, peak, attack, decay);
  src.connect(filt).connect(g).connect(master);
  src.start(t, Math.random() * 0.5);
  src.stop(t + attack + decay + 0.05);
}

function tone(t: number, type: OscillatorType, f0: number, f1: number, peak: number, attack: number, decay: number) {
  if (!ctx || !master) return;
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + attack + decay);
  const g = ctx.createGain();
  env(g, t, peak, attack, decay);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + attack + decay + 0.05);
}

export function playSfx(kind: Sfx) {
  if (!enabled || !ctx || ctx.state !== "running") return;
  const t = ctx.currentTime + 0.005;
  switch (kind) {
    case "whoosh":
      noiseBurst(t, "bandpass", 350, 2600, 1.4, 0.5, 0.07, 0.2);
      break;
    case "slash":
      // "shing" metálico: parciais inarmônicos que somem rápido + estalo agudo
      tone(t, "triangle", 2650, 2500, 0.12, 0.004, 0.45);
      tone(t, "sine", 3920, 3800, 0.08, 0.004, 0.35);
      tone(t, "sine", 5310, 5200, 0.05, 0.004, 0.25);
      noiseBurst(t, "highpass", 4000, 6000, 0.7, 0.25, 0.003, 0.06);
      break;
    case "chop":
      // crocância: estalos curtos de ruído + baque grave
      noiseBurst(t, "lowpass", 2600, 900, 0.8, 0.5, 0.003, 0.08);
      noiseBurst(t + 0.035, "bandpass", 1800, 700, 1.2, 0.3, 0.003, 0.06);
      tone(t, "sine", 190, 70, 0.35, 0.004, 0.14);
      break;
    case "jump":
      tone(t, "sine", 260, 720, 0.16, 0.02, 0.16);
      noiseBurst(t, "bandpass", 500, 1500, 1, 0.15, 0.02, 0.12);
      break;
    case "clap":
      noiseBurst(t, "bandpass", 1700, 1200, 1.1, 0.45, 0.002, 0.07);
      noiseBurst(t + 0.008, "highpass", 2500, 3000, 0.7, 0.15, 0.002, 0.04);
      break;
    case "land":
      tone(t, "sine", 140, 45, 0.45, 0.004, 0.22);
      noiseBurst(t, "lowpass", 900, 250, 0.7, 0.3, 0.004, 0.12);
      break;
  }
}
