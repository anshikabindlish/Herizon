import { useFonts } from 'expo-font';
import { Fraunces_300Light, Fraunces_400Regular, Fraunces_400Regular_Italic } from '@expo-google-fonts/fraunces';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
} from '@expo-google-fonts/plus-jakarta-sans';

/** Loads Fraunces (headlines, italic accent) + Plus Jakarta Sans (body). True once ready, or on error so the app never blocks. */
export function useAppFonts(): boolean {
  const [loaded, error] = useFonts({
    Fraunces_300Light,
    Fraunces_400Regular,
    Fraunces_400Regular_Italic,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
  });
  return loaded || !!error;
}
