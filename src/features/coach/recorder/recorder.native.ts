/**
 * Owner: Ishika. Phone recorder: not available yet (expo-audio isn't installed), so the Gap Coach
 * shows "Type it instead". To enable recording on phones, `npx expo install expo-audio` and rewrite
 * this one file against the Recorder interface in ./types.
 */
import type { Recorder } from './types';

export const recorder: Recorder = {
  isSupported: () => false,
  start: () => Promise.reject(new Error('Recording on phones needs expo-audio (not installed yet).')),
  stop: () => Promise.resolve(null),
  cancel: () => {},
};
