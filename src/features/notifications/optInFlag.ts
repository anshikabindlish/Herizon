import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'herizon-notifications-optin-seen';

/** Whether the opt-in sheet has been shown (kept outside the shared store on purpose). */
export async function hasSeenOptIn(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(KEY)) === '1';
  } catch {
    return false;
  }
}

export async function markOptInSeen(): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, '1');
  } catch {}
}

export async function clearOptInSeen(): Promise<void> {
  try {
    await AsyncStorage.removeItem(KEY);
  } catch {}
}
