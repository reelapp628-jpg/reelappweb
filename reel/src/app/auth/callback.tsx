/**
 * Native auth callback route (creatorbook://auth/callback).
 *
 * expo-auth-session completes the PKCE code exchange inside the auth session,
 * so this screen only needs to exist as the native sibling of
 * callback.web.tsx (Expo Router requires a fallback for platform-only routes).
 * If the deep link is ever opened directly, send the user back to the app root
 * where AppContext restores their session.
 */
import { Redirect } from 'expo-router';

export default function AuthCallbackScreen() {
  return <Redirect href="/" />;
}
