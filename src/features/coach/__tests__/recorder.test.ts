/** Owner: Ishika. Native recorder (expo-audio, mocked): mockPermission handling + the Recorder contract. */
import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockPermission = { granted: true, canAskAgain: true };
const mockRecorder = {
  prepareToRecordAsync: jest.fn(async () => {}),
  record: jest.fn(),
  stop: jest.fn(async () => {}),
  release: jest.fn(),
  getStatus: jest.fn(() => ({ metering: -20 })),
  uri: 'file:///cache/gap-story.m4a' as string | null,
};

jest.mock('expo-audio', () => ({
  AudioModule: { AudioRecorder: jest.fn(() => mockRecorder) },
  RecordingPresets: { HIGH_QUALITY: { extension: '.m4a', sampleRate: 44100, numberOfChannels: 2, bitRate: 128000, ios: {}, android: {} } },
  requestRecordingPermissionsAsync: jest.fn(async () => mockPermission),
  setAudioModeAsync: jest.fn(async () => {}),
}));

import { isMicPermissionDenied, MicPermissionDeniedError, recorder } from '../recorder';

describe('native recorder (expo-audio)', () => {
  beforeEach(() => {
    mockPermission.granted = true;
    jest.clearAllMocks();
  });

  it('is supported on phones', () => {
    expect(recorder.isSupported()).toBe(true);
  });

  it('rejects kindly when she declines the microphone, so the UI can offer "Type it instead"', async () => {
    mockPermission.granted = false;
    const err = await recorder.start(() => {}).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(MicPermissionDeniedError);
    expect(isMicPermissionDenied(err)).toBe(true);
    expect(mockRecorder.record).not.toHaveBeenCalled();
  });

  it('records with metering for the waveform and returns an uploadable file', async () => {
    const levels: number[][] = [];
    await recorder.start((l) => levels.push(l));
    expect(mockRecorder.prepareToRecordAsync).toHaveBeenCalled();
    expect(mockRecorder.record).toHaveBeenCalled();
    await new Promise((r) => setTimeout(r, 200));
    expect(levels.length).toBeGreaterThan(0);
    expect(levels.at(-1)!.at(-1)).toBeGreaterThan(0); // -20 dB is speech-level, so the bar moves

    const audio = await recorder.stop();
    expect(mockRecorder.stop).toHaveBeenCalled();
    expect(mockRecorder.release).toHaveBeenCalled();
    expect(audio).toEqual({
      mimeType: 'audio/mp4',
      formPart: { uri: 'file:///cache/gap-story.m4a', name: 'gap-story.m4a', type: 'audio/mp4' },
      durationMs: expect.any(Number),
    });
  });

  it('treats a browser NotAllowedError as a mockPermission refusal too', () => {
    const domErr = Object.assign(new Error('denied'), { name: 'NotAllowedError' });
    expect(isMicPermissionDenied(domErr)).toBe(true);
    expect(isMicPermissionDenied(new Error('device busy'))).toBe(false);
  });
});
