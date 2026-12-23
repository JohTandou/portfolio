/* ============================================================
   La boucle de seize pas, synthétisée sur place : aucun fichier son.
   Rien ne sonne tant que le visiteur n'a pas lancé la boucle.
   ============================================================ */

/** 0 : silence. 1 : grosse caisse. 2 : claquement. */
export type Hit = 0 | 1 | 2;

export const STEP_COUNT = 16;
export const TEMPO = 88;
/** Une double croche, en secondes. */
export const STEP_LENGTH = 60 / TEMPO / 4;

/** Un rythme déjà en place : on écoute d'abord, on modifie ensuite. */
export const FIRST_PATTERN: readonly Hit[] = [1, 0, 0, 0, 2, 0, 0, 1, 0, 0, 1, 0, 2, 0, 0, 0];

export const nextHit = (hit: Hit): Hit => ((hit + 1) % 3) as Hit;

function createNoise(context: AudioContext) {
  const buffer = context.createBuffer(1, context.sampleRate * 0.25, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  return buffer;
}

export function createDrums(context: AudioContext) {
  const output = context.createGain();
  output.gain.value = 0.55;
  output.connect(context.destination);
  const noise = createNoise(context);

  function envelope(time: number, peak: number, length: number) {
    const gain = context.createGain();
    gain.gain.setValueAtTime(peak, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + length);
    gain.connect(output);
    return gain;
  }
  function hiss(time: number, frequency: number, type: BiquadFilterType, peak: number, length: number) {
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    source.buffer = noise;
    filter.type = type;
    filter.frequency.value = frequency;
    source.connect(filter).connect(envelope(time, peak, length));
    source.start(time);
    source.stop(time + length);
  }
  function tone(time: number, from: number, to: number, peak: number, length: number) {
    const source = context.createOscillator();
    source.frequency.setValueAtTime(from, time);
    source.frequency.exponentialRampToValueAtTime(to, time + length * 0.5);
    source.connect(envelope(time, peak, length));
    source.start(time);
    source.stop(time + length);
  }

  return {
    play(hit: Hit, step: number, time: number) {
      if (step % 2 === 0) hiss(time, 8200, "highpass", 0.13, 0.045);
      if (hit === 1) tone(time, 145, 44, 0.95, 0.34);
      if (hit === 2) {
        hiss(time, 1900, "bandpass", 0.75, 0.17);
        tone(time, 230, 150, 0.35, 0.11);
      }
    },
  };
}
