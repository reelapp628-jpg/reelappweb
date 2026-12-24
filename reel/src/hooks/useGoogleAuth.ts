/**
 * Google sign-in through Auth0 Universal Login using Authorization Code + PKCE.
 * The signed ID token is verified server-side before creating a CreatorBook session.
 */
import { useCallback, useMemo } from 'react';
import * as AuthSession from 'expo-auth-session';
import { AUTH0_CUSTOM_SCHEME, auth0ClientId, auth0Domain } from '@/services/auth0';

export function useGoogleAuth() {
  const discovery = useMemo<AuthSession.DiscoveryDocument | null>(() => {
    if (!auth0Domain) return null;
    const issuer = `https://${auth0Domain.replace(/^https?:\/\//i, '').replace(/\/+$/, '')}`;
    return {
      issuer: `${issuer}/`,
      authorizationEndpoint: `${issuer}/authorize`,
      tokenEndpoint: `${issuer}/oauth/token`,
    };
  }, []);
  const redirectUri = AuthSession.makeRedirectUri({
    scheme: AUTH0_CUSTOM_SCHEME,
    path: 'auth/callback',
  });
  const [request, , promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: auth0ClientId || '',
      redirectUri,
      responseType: AuthSession.ResponseType.Code,
      scopes: ['openid', 'profile', 'email'],
      usePKCE: true,
      extraParams: {
        connection: 'google-oauth2',
        prompt: 'select_account',
      },
    },
    discovery,
  );

  const signInWithGoogle = useCallback(async () => {
    if (!auth0Domain || !auth0ClientId || !request || !discovery) {
      throw new Error('Google sign-in is not configured yet. Please try again shortly.');
    }

    // Call immediately from the button handler; this is required for web popup blockers.
    const result = await promptAsync();
    if (result.type !== 'success') {
      if (result.type === 'error') {
        throw new Error(result.params.error_description || 'Google sign-in could not be completed.');
      }
      throw new Error('Google sign-in was cancelled.');
    }

    const code = result.params.code;
    if (!code || !request.codeVerifier || !discovery.tokenEndpoint) {
      throw new Error('Google sign-in returned an incomplete authorization response.');
    }

    const tokens = await AuthSession.exchangeCodeAsync(
      {
        clientId: auth0ClientId,
        code,
        redirectUri,
        extraParams: { code_verifier: request.codeVerifier },
      },
      discovery,
    );
    if (!tokens.idToken) throw new Error('Auth0 did not return a verified identity token.');
    return tokens.idToken;
  }, [discovery, promptAsync, redirectUri, request]);

  return { signInWithGoogle, ready: Boolean(request && discovery && auth0ClientId) };
}
