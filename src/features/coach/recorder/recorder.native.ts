/**
 * Owner: Ishika. Phone recorder (iOS/Android, works in Expo Go) with expo-audio.
 * Same Recorder interface as recorder.web.ts. Metering drives the live waveform.
 */
import {
  AudioModule,
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  type AudioRecorder,
  type RecordingOptions,
} from 'expo-audio';
import { Platform } from 'react-native';

import { MicPermissionDeniedError, WAVEFORM_BARS, type RecordedAudio, type Recorder } from './types';

const OPTIONS: RecordingOptions = { ...RecordingPresets.HIGH_QUALITY, isMeteringEnabled: true };

/** expo-audio's recorder takes flattened, platform-specific options (as its useAudioRecorder hook does). */
function platformOptions(o: RecordingOptions) {
  const common = {
    extension: o.extension,
    sampleRate: o.sampleRate,
    numberOfChannels: o.numberOfChannels,
    bitRate: o.bitRate,
    isMeteringEnabled: o.isMeteringEnabled ?? false,
  };
  return Platform.OS === 'ios' ? { ...common, ...o.ios } : { ...common, ...o.android };
}

/** Metering is in dBFS (about -160 silent .. 0 loudest); speech sits roughly in -50..-10. */
const levelFromDb = (db: number | undefined) => (db === undefined ? 0 : Math.max(0, Math.min(1, (db + 55) / 45)));

let rec: AudioRecorder | null = null;
let poll: ReturnType<typeof setInterval> | null = null;
let startedAt = 0;

async function teardown() {
  if (poll) clearInterval(poll);
  poll = null;
  const r = rec;
  rec = null;
  try {
    r?.release();
  } catch {
    // already released
  }
  await setAudioModeAsync({ allowsRecording: false }).catch(() => {});
}

export const recorder: Recorder = {
  isSupported: () => Platform.OS === 'ios' || Platform.OS === 'android',

  async start(onLevels) {
    if (rec) return;
    const permission = await requestRecordingPermissionsAsync();
    if (!permission.granted) throw new MicPermissionDeniedError(permission.canAskAgain);

    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    const r = new AudioModule.AudioRecorder(platformOptions(OPTIONS));
    await r.prepareToRecordAsync();
    r.record();
    rec = r;
    startedAt = Date.now();

    // A rolling window of recent levels reads as a waveform moving with her voice.
    const levels = Array.from({ length: WAVEFORM_BARS }, () => 0);
    poll = setInterval(() => {
      if (!rec) return;
      levels.shift();
      levels.push(levelFromDb(rec.getStatus().metering));
      onLevels([...levels]);
    }, 80);
  },

  async stop() {
    const r = rec;
    if (!r) return null;
    if (poll) clearInterval(poll);
    await r.stop();
    const uri = r.uri;
    const durationMs = Date.now() - startedAt;
    await teardown();
    if (!uri) return null;
    // HIGH_QUALITY records AAC in an .m4a (MPEG-4) container on both iOS and Android.
    return { mimeType: 'audio/mp4', formPart: { uri, name: 'gap-story.m4a', type: 'audio/mp4' }, durationMs } satisfies RecordedAudio;
  },

  cancel() {
    const r = rec;
    if (!r) return;
    r.stop()
      .catch(() => {})
      .finally(() => teardown());
  },
};
