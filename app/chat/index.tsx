/** Owner: Ishika. /chat without a companion goes back to HerCircle. */
import { Redirect } from 'expo-router';

export default function ChatIndex() {
  return <Redirect href="/circle" />;
}
