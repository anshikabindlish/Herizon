/** Owner: Ishika. Web recorder: MediaRecorder for the audio, a Web Audio AnalyserNode for the live waveform. */
import { WAVEFORM_BARS, type RecordedAudio, type Recorder } from './types';

const PREFERRED_TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'];

let media: MediaRecorder | null = null;
let stream: MediaStream | null = null;
let ctx: AudioContext | null = null;
let raf = 0;
let chunks: Blob[] = [];
let startedAt = 0;

function teardown() {
  cancelAnimationFrame(raf);
  stream?.getTracks().forEach((t) => t.stop());
  ctx?.close().catch(() => {});
  media = null;
  stream = null;
  ctx = null;
}

export const recorder: Recorder = {
  isSupported: () =>
    typeof window !== 'undefined' &&
    typeof MediaRecorder !== 'undefined' &&
    !!navigator.mediaDevices?.getUserMedia &&
    typeof AudioContext !== 'undefined',

  async start(onLevels) {
    if (media) return;
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mimeType = PREFERRED_TYPES.find((t) => MediaRecorder.isTypeSupported(t));
    media = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    chunks = [];
    media.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    media.start(250);
    startedAt = Date.now();

    ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.75;
    ctx.createMediaStreamSource(stream).connect(analyser);
    const bins = new Uint8Array(analyser.frequencyBinCount);
    const tick = () => {
      analyser.getByteFrequencyData(bins);
      // Voice sits in the lower bins: spread the first ~2/3 across the bars.
      const usable = Math.floor(bins.length * 0.66);
      const per = usable / WAVEFORM_BARS;
      const levels = Array.from({ length: WAVEFORM_BARS }, (_, i) => {
        let sum = 0;
        for (let j = Math.floor(i * per); j < Math.floor((i + 1) * per); j++) sum += bins[j];
        return Math.min(1, sum / Math.max(1, Math.floor(per)) / 200);
      });
      onLevels(levels);
      raf = requestAnimationFrame(tick);
    };
    tick();
  },

  stop() {
    return new Promise<RecordedAudio | null>((resolve) => {
      const m = media;
      if (!m) return resolve(null);
      m.onstop = () => {
        const type = (m.mimeType || 'audio/webm').split(';')[0];
        const blob = new Blob(chunks, { type });
        const durationMs = Date.now() - startedAt;
        teardown();
        resolve(blob.size ? { mimeType: type, formPart: blob, durationMs } : null);
      };
      m.stop();
    });
  },

  cancel() {
    if (media && media.state !== 'inactive') {
      media.onstop = null;
      media.stop();
    }
    chunks = [];
    teardown();
  },
};
