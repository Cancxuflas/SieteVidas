import { audioOutput } from '../../engine/audio';
import type { Figure, Mood } from './types';

type Who = Figure | 'secretario';

/** Tono de cada cual, en hercios, y timbre. Lo grande habla grave y lo pequeño, agudo. */
const VOICES: Record<Who, readonly [pitch: number, type: OscillatorType]> = {
  secretario: [210, 'triangle'],
  tostadora: [300, 'square'],
  pan: [250, 'triangle'],
  mantequilla: [370, 'sine'],
  cafetera: [430, 'square'],
  calcetin: [340, 'triangle'],
  lavadora: [130, 'square'],
  pinza: [480, 'square'],
  detergente: [290, 'sine'],
  despertador: [520, 'square'],
  almohada: [165, 'sine'],
  oveja: [320, 'sawtooth'],
  taza: [390, 'triangle'],
  muneco: [185, 'triangle'],
  sol: [150, 'sine'],
  zanahoria: [440, 'triangle'],
  nube: [280, 'sine'],
  paraguas: [235, 'sawtooth'],
  charco: [350, 'sine'],
  bota: [120, 'triangle'],
  luna: [310, 'sine'],
  queso: [175, 'sawtooth'],
  raton: [620, 'triangle'],
  telescopio: [200, 'square'],
  lunes: [110, 'triangle'],
  fantasma: [270, 'sine'],
  lupa: [330, 'triangle'],
};
const LIFT: Record<Mood, number> = { normal: 1, enfado: 1.12, pena: 0.86, nervios: 1.2, alegria: 1.16, sorpresa: 1.34, sueno: 0.7 };
const LOUD: Record<OscillatorType, number> = { sine: 0.07, triangle: 0.06, square: 0.018, sawtooth: 0.02, custom: 0 };

function syllable(audio: AudioContext, out: AudioNode, pitch: number, type: OscillatorType, start: number, length: number, gain: number) {
  const voice = audio.createOscillator();
  const level = audio.createGain();
  voice.type = type;
  voice.frequency.setValueAtTime(pitch, start);
  voice.frequency.exponentialRampToValueAtTime(pitch * 0.9, start + length);
  level.gain.setValueAtTime(0.0001, start);
  level.gain.exponentialRampToValueAtTime(gain, start + 0.012);
  level.gain.exponentialRampToValueAtTime(0.0001, start + length);
  voice.connect(level).connect(out);
  voice.start(start);
  voice.stop(start + length + 0.02);
}

/** Segundos que se tarda en decir algo. */
export const speechTime = (text: string) => Math.min(4.2, 0.5 + text.length * 0.034);

/** Balbuceo: una sílaba por cada par de letras, con el tono de quien habla. Devuelve cómo cortarlo. */
export function babble(who: Who, text: string, mood: Mood): () => void {
  const output = audioOutput();
  if (!output) return () => {};
  const { audio } = output;
  const out = audio.createGain();
  out.connect(output.out);
  const [pitch, type] = VOICES[who];
  const end = speechTime(text);
  const letters = text.replace(/[^\p{L}¿?¡!.,…]/gu, '');
  const step = 0.088;
  for (let i = 0, at = 0.02; at < end - 0.1; i++, at += step) {
    const code = letters.charCodeAt((i * 2) % letters.length);
    // En las pausas se calla.
    if ('.,…'.includes(letters[(i * 2) % letters.length]!)) continue;
    const melody = 1 + ((code % 9) - 4) * 0.035 + (text.endsWith('?') ? (at / end) * 0.22 : 0);
    syllable(audio, out, pitch * LIFT[mood] * melody, type, audio.currentTime + at, step * 0.82, LOUD[type]);
  }
  return () => {
    out.gain.setTargetAtTime(0, audio.currentTime, 0.015);
    setTimeout(() => out.disconnect(), 200);
  };
}

const CROWD = (Object.keys(VOICES) as Who[]).filter((who) => who !== 'secretario');
/** El público murmurando; devuelve cómo callarlo. */
export function murmur(): () => void {
  const timer = setInterval(() => {
    const output = audioOutput();
    if (!output) return;
    const [pitch, type] = VOICES[CROWD[Math.floor(Math.random() * CROWD.length)]!];
    syllable(output.audio, output.out, pitch * (0.85 + Math.random() * 0.3), type, output.audio.currentTime, 0.1, LOUD[type] * 0.55);
  }, 55);
  return () => clearInterval(timer);
}
