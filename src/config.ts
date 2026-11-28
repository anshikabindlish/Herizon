/**
 * App config. Shared file: changes go through Anshika.
 * Values come from .env (see .env.example). EXPO_PUBLIC_* vars are inlined at build time,
 * so restart `npx expo start` after changing them.
 */
export const API_BASE_URL: string = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8787';

export const BASE44_APP_ID: string = process.env.EXPO_PUBLIC_BASE44_APP_ID || '';

/** Every network call (our server or Base44) must fall back to mock data within this many ms. */
export const NETWORK_TIMEOUT_MS = 4000;
