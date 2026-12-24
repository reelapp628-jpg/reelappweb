# CreatorBook — Business App (Expo)

## Google sign-in (Auth0)

Business signup and login use Auth0 Universal Login with Google through
Authorization Code + PKCE. The API verifies the short-lived Auth0 access token
with the Auth0 UserInfo endpoint and issues the normal CreatorBook session.
Google signups create the account immediately; users can complete their phone
and business details later from **Profile → Finish your business profile**.

- Set `EXPO_PUBLIC_AUTH0_DOMAIN` and `EXPO_PUBLIC_AUTH0_CLIENT_ID` in this
  app's `.env`.
- Set `AUTH0_DOMAIN` in `backend/.env`.
- Enable the Google (`google-oauth2`) connection for the Auth0 application.
- Register the web callback for local development (`https://localhost:8081/auth/callback`)
  and the deployed website URL in Auth0's Allowed Callback URLs. Also register
  the native `creatorbook://auth/callback` callback for the mobile app.
- Keep the Auth0 Client Secret server-side only; this app uses a public client
  with PKCE and must not contain a client secret.

For web Google sign-in, start Expo over HTTPS (`npx expo start --web --https`)
so the browser can securely run the PKCE flow. Native Google sign-in uses the
same Auth0 flow and returns to the app using the `creatorbook` URL scheme.

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **src/app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **example** directory and create a blank **src/app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
