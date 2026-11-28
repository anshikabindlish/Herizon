import * as Print from 'expo-print';
import { Platform } from 'react-native';

/**
 * "Download PDF". Phones: the system print sheet (Save as PDF / Share).
 * Web: expo-print would print the whole app, so print the resume HTML from a hidden iframe instead.
 * Returns false if it couldn't open (never throws).
 */
export async function downloadResumePdf(html: string): Promise<boolean> {
  try {
    if (Platform.OS === 'web') {
      const frame = document.createElement('iframe');
      frame.setAttribute('aria-hidden', 'true');
      Object.assign(frame.style, { position: 'fixed', right: '0', bottom: '0', width: '0', height: '0', border: '0' });
      document.body.appendChild(frame);
      const doc = frame.contentWindow?.document;
      if (!doc || !frame.contentWindow) return false;
      doc.open();
      doc.write(html);
      doc.close();
      await new Promise((r) => setTimeout(r, 150));
      frame.contentWindow.focus();
      frame.contentWindow.print();
      setTimeout(() => frame.remove(), 60_000);
      return true;
    }
    await Print.printAsync({ html });
    return true;
  } catch (err) {
    if (__DEV__) console.warn('[resume] PDF failed:', err);
    return false;
  }
}
