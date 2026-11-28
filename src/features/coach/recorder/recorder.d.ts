/**
 * Type for `import { recorder } from './recorder/recorder'`. TypeScript reads this file; Metro and
 * Jest pick recorder.web.ts or recorder.native.ts by platform.
 */
import type { Recorder } from './types';

export declare const recorder: Recorder;
