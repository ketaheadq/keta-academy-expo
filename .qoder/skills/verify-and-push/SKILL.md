---
name: verify-and-push
description: Finish KetaLearn Expo coding tasks only after full static, device, and update checks. Use when the user asks to test everything before completion, commit and push verified work, or check for updates after a successful task.
---

# Verify and Push

## Overview

Run the project’s full verification gates, preserve a working phone build, and publish only work that passes every gate. Never treat a successful typecheck as proof that native or UI behavior works.

## Authorization

- Commit and push only when the user explicitly authorizes both actions for the current task or a durable instruction grants that scope.
- Push the current branch to its tracked remote. Never force-push, skip hooks, amend published commits, or publish an Expo update without separate approval.
- If any required gate fails, stop before committing or pushing and report the failing check.

## Verification Gates

1. Inspect the work:
   - Run `git status --short`, `git diff`, and `git diff --cached`.
   - Identify user changes, generated files, credentials, and unrelated work before staging.
   - Review recent commits with `git log -5 --oneline` for message style.
2. Run static checks:
   - `pnpm typecheck`
   - `pnpm lint:ci`
   - `pnpm dlx expo-doctor`
3. Test the real surface:
   - For native or UI changes, build and install on the connected Android phone and exercise the changed flow plus startup and main navigation.
   - For web UI changes, use a visible browser and verify the golden path, reload/persistence, and console errors.
   - For timing-sensitive UI, require a visible browser or awake physical device.
   - Inspect device logs for `FATAL EXCEPTION`, `ReactNoCrashSoftException`, `CppException`, and unhandled Worklets errors.
4. Verify project-specific flows when relevant:
   - App package: `com.anonymous.ketaakademi`
   - Metro port: `8081`; run `adb reverse tcp:8081 tcp:8081` for USB.
   - Check Home, Dersler, Blog, Profil, authentication gates, theme persistence, API-backed content, and the complete exam submission/result flow.
5. Confirm the final installed APK matches the current source and dependencies. Repeat startup after a cold launch and keep the app in the foreground during touch tests.

## Android Build on This Windows Machine

The repository lives under OneDrive, and long pnpm/CMake paths can trigger `manifest 'build.ninja' still dirty after 100 tries`.

- Build from a short physical path such as `C:\qbuild\expo`, not a drive-root mapping or junction.
- Copy the current source without `node_modules`, `android`, `.git`, `.expo`, or `dist`.
- Run `pnpm install --frozen-lockfile --node-linker=hoisted`.
- Run `pnpm exec expo prebuild --platform android --no-install`.
- Re-run `pnpm install --frozen-lockfile --node-linker=hoisted --force` because prebuild can restore isolated links.
- Build only the phone ABI: `gradlew.bat assembleDebug -PreactNativeArchitectures=arm64-v8a --no-parallel --max-workers=2`.
- Install with ADB, test, copy the verified APK to `dist/`, then remove temporary build copies and generated caches created by the session.

## Update Checks

After all gates pass:

- Run `git fetch --prune`, then inspect `git status -sb` and `git log HEAD..@{upstream}` when an upstream exists.
- Check Expo Updates configuration with `pnpm exec expo-updates --help` and the project’s configured channel/project ID. If authentication or configuration is missing, report that updates could not be checked.
- Report available upstream or app updates. Do not rebase, merge, or publish an update unless the user asks.

## Commit and Push

- Stage explicit relevant paths only; re-check `git status` and the staged diff before committing.
- Exclude secrets, local environment files, build outputs, and unrelated user work.
- Write a concise conventional commit message that explains the fix and its impact, for example `fix: prevent native splash crash on Android`.
- Create a new commit, verify it with `git status` and `git log -1`, then run `git push` only within the authorized scope.
- Report the commit hash, branch, push result, completed verification gates, and any update-check limitation.
