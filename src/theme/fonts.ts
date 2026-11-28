import { useFonts } from 'expo-font';
import { Fraunces_300Light, Fraunces_400Regular, Fraunces_400Regular_Italic } from '@expo-google-fonts/fraunces';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { DancingScript_500Medium, DancingScript_600SemiBold } from '@expo-google-fonts/dancing-script';

/** Loads Fraunces (headlines, italic accent), Plus Jakarta Sans (body) and Dancing Script (script accents). True once ready, or on error so the app never blocks. */
export function useAppFonts(): boolean {
  const [loaded, error] = useFonts({
    Fraunces_300Light,
    Fraunces_400Regular,
    Fraunces_400Regular_Italic,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    DancingScript_500Medium,
    DancingScript_600SemiBold,
  });
  return loaded || !!error;
}
