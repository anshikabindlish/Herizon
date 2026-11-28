/**
 * Owner: Ishika. The one recording interface the Gap Coach uses.
 *
 * Platform files (Metro picks one automatically):
 *   recorder.web.ts     MediaRecorder + Web Audio AnalyserNode (works today, no package)
 *   recorder.native.ts  not supported yet -> the UI shows "Type it instead"
 * Adding phone recording later = rewrite recorder.native.ts with expo-audio. Nothing else changes.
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
