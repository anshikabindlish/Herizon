/**
 * Owner: Ishika. The one recording interface the Gap Coach uses.
 *
 * Platform files (Metro picks one automatically):
 *   recorder.web.ts     MediaRecorder + Web Audio AnalyserNode (works today, no package)
 *   recorder.native.ts  expo-audio (iOS/Android, works in Expo Go)
 * Either way, "Type it instead" is always available, and is where a refused mic lands.
 */

export interface RecordedAudio {
  mimeType: string;
  /** What to append to FormData under "audio": a Blob on web, { uri, name, type } on native. */
  formPart: Blob | { uri: string; name: string; type: string };
  durationMs: number;
}

export interface Recorder {
  /** True when this platform/browser can record right now. */
  isSupported(): boolean;
  /**
   * Ask for the microphone and start recording. `onLevels` receives bar heights (0-1),
   * about 30 times a second, for the live waveform. Rejects if permission is refused.
   */
  start(onLevels: (levels: number[]) => void): Promise<void>;
  /** Stop and return the recording (null if nothing was captured). */
  stop(): Promise<RecordedAudio | null>;
  /** Stop and throw the recording away. */
  cancel(): void;
}

/** Number of waveform bars every implementation reports. */
export const WAVEFORM_BARS = 24;

/** Thrown by start() when she declines microphone access. */
export class MicPermissionDeniedError extends Error {
  constructor(readonly canAskAgain = true) {
    super('Microphone permission was not granted');
    this.name = 'MicPermissionDeniedError';
  }
}

/** Permission refusals from either platform (browsers throw a DOMException named NotAllowedError). */
export const isMicPermissionDenied = (err: unknown) =>
  err instanceof MicPermissionDeniedError || (err instanceof Error && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError'));
