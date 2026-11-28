import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

const KEY = 'herizon-opportunities-city';
export const DEFAULT_CITY = 'Waterloo, ON';
export const CITY_SUGGESTIONS = ['Waterloo, ON', 'Kitchener, ON', 'Toronto, ON', 'Mississauga, ON', 'Ottawa, ON', 'Vancouver, BC', 'Calgary, AB', 'Montréal, QC'];

/** Her city for "Happening near you", remembered on this device. */
export function useCity() {
  const [city, setCityState] = useState<string | null>(null);
  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => setCityState(v?.trim() || DEFAULT_CITY))
      .catch(() => setCityState(DEFAULT_CITY));
  }, []);
  const setCity = (next: string) => {
    const v = next.trim().replace(/\s+/g, ' ').slice(0, 80);
    if (v.length < 2) return;
    setCityState(v);
    AsyncStorage.setItem(KEY, v).catch(() => {});
  };
  return { city, setCity };
}
