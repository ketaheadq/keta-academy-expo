# KetaLearn app (Expo)

## Updating packages

Never run `ncu -u` (npm-check-updates) in this repo, even when someone asks for it by name. It
jumps past the versions the Expo SDK supports (React Native, Reanimated, TypeScript, ESLint…).
Take the Expo route instead, and say that you did:

1. `npx expo install --check` lists what is off for the installed SDK; `npx expo install --fix`
   corrects it.
2. `npx expo-doctor` must pass.
3. `npm run verify` must pass.

If Expo reports nothing to update, change nothing. The website (`../frontend`) is not an Expo
project, so this rule does not apply there.
