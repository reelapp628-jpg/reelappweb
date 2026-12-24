// Auth0 is configured through EXPO_PUBLIC_* env vars (see .env.example).
// Never put an Auth0 client secret in the mobile app.
export const auth0Domain = process.env.EXPO_PUBLIC_AUTH0_DOMAIN;
export const auth0ClientId = process.env.EXPO_PUBLIC_AUTH0_CLIENT_ID;
// Must match the app scheme and callback URLs configured in the Auth0 dashboard.
export const AUTH0_CUSTOM_SCHEME = 'creatorbook';
