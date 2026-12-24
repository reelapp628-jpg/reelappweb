/**
 * Auth0 web popup callback. Closes the popup after the PKCE redirect returns.
 */
import * as WebBrowser from 'expo-web-browser';

WebBrowser.maybeCompleteAuthSession();

export default function AuthCallbackScreen() {
  return null;
}
