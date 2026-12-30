# KetaLearn — mobil

The [KetaLearn](https://ketalearn.cloud) web app ported to React Native with [Expo](https://expo.dev/) (SDK 58, React Native 0.88) and [Expo Router](https://expo.dev/router). Every user-facing page of the Next.js frontend (`../frontend`) has a native screen here, backed by the same backend (see [Backend](#backend)).

Styled with [Tailwind CSS](https://tailwindcss.com/) via [Uniwind](https://uniwind.dev/); UI primitives from [React Native Reusables](https://reactnativereusables.com).
The design system is described in [DESIGN.md](DESIGN.md); what each screen must do follows the web spec, `../frontend/SPEC.md`.

## Getting Started

```bash
npm install
cp .env.example .env   # then edit if you need a non-default API URL
npm run dev
```

`npm run dev` starts Metro (with an 8 GB Node heap: the static web rendering bundles per request on a cold cache) and prints a QR code plus a menu. From there:

- press `w` to open the app in a browser — no emulator needed, the fastest way to check routing and rendering
- press `a` to launch on an Android emulator or connected device
- press `i` to launch on the iOS simulator (macOS only)
- scan the QR code with [Expo Go](https://expo.dev/go) on a physical phone

### Environment

| Variable | Default | Purpose |
| --- | --- | --- |
| `EXPO_PUBLIC_API_URL` | `https://ketalearn.cloud` | Address of the site, which is also the API (no `/api` at the end) |

Only `EXPO_PUBLIC_`-prefixed variables are inlined into the bundle, and they are baked in at build time — after changing `.env` you must restart Metro with `npm run dev` (the `-c` flag also clears the cache).

## Choosing a test target

Pick the cheapest target that can actually exercise what you changed.

| Target | Setup cost | Use it for | Cannot do |
| --- | --- | --- | --- |
| Web (`npm run web`) | none | routing, layout, data fetching, empty/error states | native modules, gestures, real video playback |
| Physical phone + Expo Go | none | quick UI checks, touch behaviour, camera-free flows | libraries whose native code is not bundled into Expo Go |
| Android emulator | medium | the default day-to-day target; works on Windows, Linux **and** macOS; `adb` access | iOS-only behaviour |
| iOS simulator | high (macOS + Xcode) | iOS layout, safe areas, navigation transitions | anything on Windows/Linux — Apple does not ship a simulator for them |
| Development build | medium | release-like behaviour, profiling, and **any** native module | — |

**Which one does this app need?** Today every native module actually imported by `src/` is part of Expo Go, so Expo Go and the emulator both work without extra setup. Adding any library with native code that Expo Go does not ship has the same effect: check with `npx expo install --check` after adding dependencies.

### When you need a development build

A development build is your own custom Expo Go containing this project's native code. You need one for native modules outside Expo Go, for release-mode profiling, and for anything involving `expo-updates`.

```bash
npm install expo-dev-client     # once
npm run ios                     # builds + installs on the simulator (macOS)
npm run android                 # builds + installs on the emulator/device
```

Both commands require the platform toolchain below. First run compiles native code and takes several minutes; afterwards it is incremental. Alternatively use [EAS Build](https://docs.expo.dev/build/introduction/) with a `development` profile to build in the cloud — that is the only way to get an iOS build without a Mac.

## Emulator setup

You need a JDK (17) and the Android SDK. Android Studio bundles both and is the easiest route; the CLI-only path is further down if you would rather not install an IDE.

### macOS

**iOS simulator**

```bash
xcode-select --install
```

Then install Xcode from the App Store, open it once so it installs its components, and accept the licence:

```bash
sudo xcodebuild -license accept
xcrun simctl list devices        # confirm a simulator runtime is present
```

In Xcode → Settings → Platforms, download an iOS runtime if none is listed.

**Android**

Install [Android Studio](https://developer.android.com/studio), then in Settings → Languages & Frameworks → Android SDK install **Android SDK Platform**, **Android Emulator** and **Android SDK Platform-Tools**. Create a device in Device Manager (a Pixel profile, newest stable API level, **arm64-v8a** image on Apple Silicon).

Add the SDK to your shell profile (`~/.zshrc`):

```bash
export ANDROID_HOME="$HOME/Library/Android/sdk"
export PATH="$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools:$PATH"
```

Acceleration uses Apple's Hypervisor.framework, which is built in — nothing to install.

### Windows

**Enable the emulator accelerator first.** Intel HAXM is deprecated (Intel stopped development in January 2023 and emulator 36.2+ refuses to use it). Use **WHPX** — the Windows Hypervisor Platform:

```powershell
# elevated PowerShell
Enable-WindowsOptionalFeature -Online -FeatureName HypervisorPlatform
```

Then reboot. WHPX needs CPU virtualisation enabled in BIOS/UEFI, and unlike the older AEHD driver it coexists happily with Hyper-V, WSL2 and Docker Desktop — so you do not have to choose between the emulator and your other tooling. If WHPX is genuinely unavailable on your machine, AEHD is the fallback, but it requires Hyper-V to be turned **off**.

There is no iOS simulator on Windows. Test Android and web locally, and use EAS Build or a macOS runner when you need iOS.

**Android**

Install [Android Studio](https://developer.android.com/studio) (bundles a JDK), install the same three SDK packages as above, and create a Pixel AVD on the newest stable API level with an **x86_64** image.

Set the environment variables (elevated PowerShell, then reopen your terminal):

```powershell
setx ANDROID_HOME "$env:LOCALAPPDATA\Android\Sdk"
setx PATH "$env:PATH;$env:LOCALAPPDATA\Android\Sdk\emulator;$env:LOCALAPPDATA\Android\Sdk\platform-tools"
```

Verify with `emulator -list-avds` and `adb devices`.

### Linux

**Enable KVM** — without it the emulator is unusably slow:

```bash
sudo apt install qemu-kvm libvirt-daemon-system   # Debian/Ubuntu
sudo usermod -aG kvm $USER
sudo usermod -aG libvirt $USER                     # Ubuntu 22.04+
```

Log out and back in, then confirm you can access the device without sudo:

```bash
ls -l /dev/kvm
```

**Android** — either Android Studio as above, or the CLI-only path (below), which is much lighter on a server or in CI. Set in `~/.bashrc`:

```bash
export ANDROID_HOME="$HOME/Android/Sdk"
export PATH="$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools:$PATH"
```

There is no iOS simulator on Linux; same guidance as Windows.

### CLI-only Android setup (no IDE)

Grab the [command-line tools](https://developer.android.com/studio#command-line-tools-only), unzip them to `$ANDROID_HOME/cmdline-tools/latest`, then:

```bash
sdkmanager "platform-tools" "emulator" \
  "platforms;android-35" \
  "system-images;android-35;google_apis;x86_64"

avdmanager create avd -n pixel -k "system-images;android-35;google_apis;x86_64" -d pixel_7

emulator -avd pixel
```

Swap `android-35` for the newest API level you installed, and `x86_64` → `arm64-v8a` on Apple Silicon. Prefer the `google_apis` image over `google_play`: Play images lock down `adb root` and the system partition, which you occasionally want while debugging.

For CI or a headless box, add `-no-window -no-audio -no-boot-anim`, and wait for boot before installing:

```bash
adb wait-for-device shell 'while [ "$(getprop sys.boot_completed)" != "1" ]; do sleep 2; done'
```

### Building on Windows: path length

`react-native-gesture-handler` 3 generates C++ object files whose path is longer than 260 characters. The CMake that the Android Gradle plugin picks by default (3.22.1) ships ninja 1.10, which stops there with `Filename longer than 260 characters`; ninja 1.12 (CMake 3.31) handles such paths. What a Windows machine needs once:

1. A newer CMake in the Android SDK: `sdkmanager "cmake;3.31.6"` (or Android Studio → SDK Manager → SDK Tools → CMake).
2. Long paths enabled in Windows (`LongPathsEnabled = 1` under `HKLM\SYSTEM\CurrentControlSet\Control\FileSystem`).

The rest is automatic: the config plugin `plugins/with-windows-cmake.js` runs on every `expo prebuild` on Windows and writes the newest CMake in the SDK into `android/local.properties` (`cmake.dir`). It does nothing on macOS, Linux or EAS. If no CMake 3.24+ is installed, prebuild prints a warning with the `sdkmanager` command.

Building from a short path such as `C:\qbuild\keta` still helps; a OneDrive path makes every native path longer.

### Running against the emulator

```bash
npm run android     # or press `a` in the Metro menu
```

Metro serves the bundle over the network. Emulators reach the host automatically, but a **physical device over USB** needs port forwarding:

```bash
adb reverse tcp:8081 tcp:8081
```

For a device on the same Wi-Fi, run `npm run dev` and scan the QR code, or press `s` in Metro to switch to tunnel mode if the network blocks the connection.

## Routes

Four tabs (`Ana Sayfa`, `Dersler`, `Blog`, `Profil`) plus a stack screen per web page. `Profil` is the hub for the stack screens.

| Screen | Web equivalent |
| --- | --- |
| `/` | `/` (home: free-exam button and grade chips, slider, shortcuts to the member's grade, saved reports, exams, yazılı, courses, guides, parents) |
| `/courses` | `/dersler` (the search also finds lessons inside the courses) |
| `/courses/[slug]` | `/dersler/[slug]` (lesson player + quiz, sharing a lesson) |
| `/konular/[slug]` | `/konular/[slug]` |
| `/derslerim` | `/derslerim` (points and weekly goal, inviting a friend, started courses, exam results) |
| `/davet/[kod]` | `/davet/[kod]`: remembers who invited the student, then opens `/kayit-ol` |
| `/deneme-sinavlari` | `/deneme-sinavlari` |
| `/deneme-sinavlari/[slug]` | `/deneme-sinavlari/[slug]` (exam runner + PDF report flow) |
| `/rapor/[key]/veli` | `/rapor/[key]/veli` |
| `/ozel-ders` | `/ozel-ders` |
| `/ozel-ders/[slug]` | `/ozel-ders/[slug]` |
| `/yazili-sorulari`, `/yazili-sorulari/[sinif]`, `…/[ders]`, `…/[yazili]` | same; the app groups the exam list itself (`src/lib/yazili.ts`) |
| `/hesaplama` and its eight calculators | same; they run on the device (`src/lib/hesaplama/`) |
| `/hosgeldin` | `/hosgeldin` (grade and goal, after a first sign-in) |
| `/ayarlar` | `/ayarlar` (username, e-mail with a code sent to it, grade and goal, password, a copy of the member's data) |
| `/hesabi-sil` | the "Hesabı sil" block of `/ayarlar`: the member deletes their account in the app |
| `/sayfalar` | `/blog` |
| `/sayfalar/[slug]` | `/blog/[slug]` (taban puanları / videolar / bloglar) |
| `/sayfalar/[slug]/[subSlug]` | `/blog/[slug]/[subSlug]` (a blog post has its contents list, a surprise question for members at the end, sharing and what to read next) |
| `/blog` | blogs, otherwise reached via `/sayfalar/[slug]` (web: `/blog/[slug]`) |
| `/sikca-sorulan-sorular` | `/sikca-sorulan-sorular` |
| `/iletisim` | `/iletisim` (with the contact form) |
| `/gizlilik-politikasi`, `/hizmet-sartlari` | same |
| `/cihazda-saklananlar` | the cookie preferences list: what the app keeps on the device, and the switch for usage statistics (shown only when Firebase is set up) |
| `/giris`, `/kayit-ol` | `/giris`, `/kayit-ol` (sign-in and sign-up with Google or e-mail; both ask the account texts first, `src/components/shared/account-consent.tsx`) |

Not ported, because they are web-only: `sitemap.ts`, `robots.ts`, `/api/*` route handlers and `/auth/callback` (native Google sign-in uses the deep-link handler in `src/app/_layout.tsx` instead). JSON-LD structured data is omitted. Analytics uses Firebase instead of the web's GA4 tag; see [Analytics](#analytics-firebase--ga4).

## Roadmap

What to build next in the app, in order. It follows the website's [feature roadmap](../frontend/README.md#-feature-roadmap) and the marketing roadmap of 2026-12-27; last matched on 2026-12-29. Before changing any text a user reads, read "Positioning and claims rules" in `../../marketing-mastermind/projects/ketalearn/profile.md`.

### 🟢 Now: say the same things as the website

- [x] **One name: KetaLearn** (2026-12-29), in `app.json`, the splash, the profile footer, `modal.tsx` and this file. The `ketaakademi://` scheme stays: sign-in depends on it.
- [x] **The text in `modal.tsx`** says what the app is (2026-12-29).
- [x] **Say only what the exam shows.** The result screen says the topic-by-topic report asks for a name and phone number (2026-12-29); since the same day the report opens without them, see below.
- [x] **Tutor ratings and reviews** are gone, as on the website (2026-12-29).
- [x] **The tutor screens describe the listing as it is** (2026-12-29): independent teachers who set their own price; KetaLearn does not give the lessons and takes no fee. Same wording as `/ozel-ders` on the website.
- [x] **Open the topic report right after the exam** (2026-12-29), as on the website: topics, solutions and the PDF report without a form. A parent's number is asked only for a call, with "Sonra" as the way out; sharing asks for nothing.
- [x] **Drawing on exam questions and the pen animations** (2026-12-29), as on the website but for touch: one finger draws, two scroll, circling an option picks it. See "Drawing on a question" in `DESIGN.md`.
- [x] **"Bu soruda hata var" button** in the exam runner and on the result screen (2026-12-29): question number, reason and a short note only. Same endpoint as the website.
- [x] **What the website had and the app did not** (2026-12-29): points with the weekly goal and invitations, account settings, e-mail sign-up, the contact form, the blog's filters, contents list, surprise question and sharing, the exam's PDF without an account, corrections on the exam page, and the teacher's free call after the report.
- [x] **Lesson search, video channels, questions per topic** (2026-12-30): the search on Dersler also finds lessons in every course, a lesson names the YouTube channel its video is from, and a written-exam page shows how many questions each topic has with the lessons to watch. They need the website version with `lesson-search`, `…/channel` and `…/topics` under `/api/mobile`; against an older one the app shows what it showed before.
- [x] **E-mail addresses are verified with a code** (2026-12-30): in Ayarlar a member verifies their address, or moves the account to another one, with the six-digit code sent to it (`src/components/features/settings/email-code.tsx`). E-mail sign-up asks for the code too, and the step can be skipped.
- [x] **The report is shared from the system share sheet** (2026-12-29).

### 🟡 Next

- [ ] **LGS first on the home tab.** The chosen group is 8th-grade students and their parents. The LGS exam now comes before the other exams (2026-12-29); it does not come before the slider yet.
- [ ] **The 12-question short test,** once the website has it: no form, a net range labelled as an estimate, weak topics, three lines of plan.
- [x] **The eight calculators as screens** (2026-12-29). They run on the device and store nothing.
- [x] **The written-exam pages** (`/yazili-sorulari`): grade → subject → exam, opening the exam runner (2026-12-29).
- [ ] **Solve your wrong answers again,** kept on the device, with no account.
- [ ] **Links to `ketalearn.cloud` open the app** when it is installed (Android App Links, iOS Universal Links) for the exam and report addresses, so a report sent on WhatsApp opens in the app.
- [ ] **Resume an exam after the app is closed,** and submit when the connection returns. The website resumes after a refresh; the app keeps the answers and the clock too (2026-12-29, `07-exam-resume.yaml`); submitting when the connection returns is still open.
- [x] **Maestro flows for the exam** (2026-12-29): start → answer → restart → resume, and finish → net in a flow of its own. The number form is never sent from a flow.

### 🔵 Later

- [ ] **The store release.** Deferred on purpose until analytics show that most visitors come by phone; the time goes to the website's search work and to more LGS exams. Before it:
  - the listing under the name KetaLearn, written for parents, with no "kurs", "dershane" or "etüt", no promised score or rank, and screenshots that show no student's name or result;
  - the stores' rules for apps used by children (Google Play Families policy, Apple's Kids and privacy rules) read first;
  - the data-safety form and the privacy labels match the privacy policy: Firebase analytics behind its switch, exam answers sent to an AI service, the transfer abroad (open in the legal notes);
  - nothing in the app takes payment or advertises paid lessons.
- [ ] **An exam downloaded to solve without a connection.**
- [ ] **Exam dates and a countdown,** from the website's page of nationwide mock-exam dates, each date with the day it was checked.
- [ ] **A progress chart across exams,** after the website has three or four LGS exams.
- [ ] **A separate small app per exam** (name, icon and listing of its own). Only after the first app is in a store and has reviews; a store may reject copies of one app.

### ⏸️ Not doing

- **Push notifications and reminders** until there is a consent of their own for them. Never a promotion.
- **Duels, leagues, chat, friend lists, a public leaderboard.** The users are minors; no names and no results in public.
- **Buying installs or reviews, asking for a rating in exchange for anything.**
- **In-app purchases.** Nothing is sold anywhere in KetaLearn today.

## Layout

```
src/
  app/            # expo-router screens
  components/
    features/     # per-domain components (deneme, quiz, puan, settings, tutoring, admission, blog, video)
    shared/       # cross-screen components (rich-text, course-card, cards, states, …)
    ui/           # React Native Reusables primitives
  hooks/          # use-async
  lib/            # API clients (api, auth, deneme), formatting, icons, routes
  stores/         # zustand stores: the account (persisted to SecureStore) and the member's points
```

Several API field names are misspelled upstream and are reproduced deliberately: `ApiDepartment.titile`, `ApiTutoringProfile.experties`, `ApiTutoringProfile.exprienceYears`.

Turkish dates and numbers are formatted by hand in `src/lib/utils.ts` — Hermes' `Intl` coverage is partial, and `toLocaleDateString('tr-TR')` silently falls back to an English layout.

## Backend

There is no separate backend server: the website (`../frontend`, Next.js on Vercel) is the backend too. Setup, the admin panel, every endpoint and the content scripts are described in [`../frontend/BACKEND.md`](../frontend/BACKEND.md). What the app uses:

| What | Address | Code |
| --- | --- | --- |
| Public content: courses, lessons, subjects, pages, blog, tutors, home slides, legal texts | `GET /api/mobile/…` | `src/lib/api.ts`, `src/lib/home.ts` |
| Sign-in (Google, e-mail), the signed-in user, their grade and goal | `GET /api/auth/google`, `POST /api/auth/local`, `GET /api/users/me`, `PUT /api/profil` | `src/lib/auth.ts` |
| E-mail sign-up, the code that verifies the address | `POST /api/auth/local/register`, `/api/hesap/eposta-kodu` | `src/lib/auth.ts`, `src/lib/account.ts` |
| Account settings, a copy of the data, deleting the account | `/api/hesap…` | `src/lib/account.ts` |
| Points, weekly goal, invitations | `/api/puan` | `src/lib/puan.ts`, `src/lib/davet.ts` |
| The surprise question at the end of a blog post | `/api/blog-sorusu/<documentId>` | `src/lib/puan.ts` |
| Contact form | `POST /api/iletisim-mesajlari` | `src/lib/contact.ts` |
| Lesson progress, started courses, quiz attempts | `/api/learning/…` | `src/lib/api.ts` |
| Mock exams and reports | `/api/denemeler/…`, `/api/raporlar/…` | `src/lib/deneme.ts` |

- Answers are `{ data }`, or `{ error: { status, name, message } }`. Per-user calls send `Authorization: Bearer <jwt>`; the token comes from Google sign-in and lasts 30 days.
- **Sign-in:** the app opens `/api/auth/google?mobile=true&redirect=ketaakademi://auth-callback/<state>` in the browser. After Google, the site returns to that address with `token` and `user`. The site accepts only `ketaakademi://` addresses, so the first entry of `scheme` in `app.json` must stay `ketaakademi`.
- Public content is cached in memory for 5 minutes (`src/lib/request-cache.ts`; pull-to-refresh drops it) and for a minute on Vercel, so an edit in the admin panel reaches the app within a few minutes.
- The app must never hold a secret. `/api/icerik` (the content API for scripts) needs one, so anything new the app should read goes into `../frontend/src/server/mobile-api.ts`.

To use a local backend, run the site (`pnpm dev` in `../frontend`) and set `EXPO_PUBLIC_API_URL=http://localhost:3000` in `.env`. On a phone connected by USB, also run `adb reverse tcp:3000 tcp:3000`.

## Tooling

Two linters, deliberately split so neither duplicates the other:

- **Biome** — formatter plus fast lint, and Tailwind class sorting (`useTailwindSortedClasses`, which reads the theme from `src/global.css`). Owns all formatting. Config in `biome.json`.
- **ESLint** with `eslint-config-expo` — Expo/React Native correctness that Biome has no rules for: Metro `require` semantics, env-var inlining, and the React hooks rules. Config in `eslint.config.js`. Formatting is left to Biome, and `react/no-unescaped-entities` is off because HTML entity escaping does not exist in React Native — `&apos;` would render literally inside a `<Text>`, and Turkish copy is full of apostrophes.

`src/uniwind-types.d.ts` is ignored by both: Uniwind's Metro plugin regenerates it on every build with formatting that contradicts the Biome config, so linting it only creates churn.

### Commands

```bash
npm run verify        # typecheck + biome + eslint — run before every commit
npm run typecheck     # tsc --noEmit
npm run lint          # biome --write (auto-fixes formatting and safe lint fixes)
npm run lint:eslint   # eslint only, no writes
npm run lint:ci       # biome check + eslint, no writes (what CI runs)
npm run doctor        # expo-doctor
npm run bundle:android  # builds the Android JS bundle; run after any dependency change
npm run e2e           # Maestro flows on a connected device (see below)
```

**How to work with them.** `npm run lint` rewrites files, so run it after finishing an edit and review the diff. It applies only *safe* fixes — unsafe ones (for example removing a hook dependency) are reported and must be handled by hand. `npm run lint:ci` never writes and exits non-zero on anything unresolved, which makes it the right gate for CI.

If a hook dependency warning is intentional, suppress it on the line directly above the hook with a reason attached:

```ts
// biome-ignore lint/correctity/useExhaustiveDependencies: depsKey and nonce are re-run triggers, not values read inside the effect.
```

**Upgrading the Expo SDK.** Go one SDK at a time with `npx expo install expo@^<sdk>.0.0 --fix`, and read that SDK's changelog first. `--fix` cannot edit `app.config.ts`; when it stops with "Cannot automatically write to dynamic config", add the plugins it lists to `app.json` and run `npx expo install --fix` again. What the 54 → 58 upgrade needed is in the commit messages (`git log --grep "Upgrade to Expo SDK"`). After each step run the checks below, then a web export (`npx expo export --platform web`) and a native build: neither the typecheck nor the Android bundle shows a page that is served without its scripts, or a native build that no longer compiles.

**After changing dependencies**, run `npm run doctor`, `npx expo install --check` and `npm run bundle:android`. The web preview is not enough: web resolves `react-native` to `react-native-web`, so a broken native dependency tree still bundles there. Use `npm update` for in-range updates and do not run `npm audit fix`: it has nested a second, newer `react-native` inside the installed one to satisfy a peer range, which breaks the Android bundle. The audit findings that remain come from the build tooling of the Expo SDK and go away with an SDK upgrade.

`npm run doctor` runs [expo-doctor](https://docs.expo.dev/workflow/expo-doctor/): checks covering dependency version alignment with the installed Expo SDK, native config sanity in `app.json`, and common misconfigurations. Run it after upgrading Expo, after adding a native dependency, and whenever a build fails for a reason you cannot explain. It is read-only — it reports, it never changes your project.

## End-to-end tests (Maestro)

[Maestro](https://maestro.dev) flows in `.maestro/` drive the installed Android app the way a student would: start it, switch tabs, search, change the theme, open the menu screens.

| Flow | Checks |
| --- | --- |
| `01-tabs.yaml` | the app starts and each tab shows its screen (tag `smoke`) |
| `02-course-search.yaml` | Dersler loads, filters open and close, an empty search offers "Filtreleri temizle" |
| `03-home-search.yaml` | a search on the home screen opens Dersler with the same query |
| `04-profile.yaml` | the theme choice survives a restart; menu rows open their screens |
| `05-sign-in-gate.yaml` | sign-in asks for the two account texts before going to Google |
| `06-exams.yaml` | Home → "Tüm denemeler" opens the exam list; its filters switch and clear |
| `07-exam-resume.yaml` | an exam starts without an account; its answers survive a restart |
| `08-yazili.yaml` | Yazılı Soruları → subject → yazılı page → the exam |
| `09-calculators.yaml` | the calculator hub opens; two calculators give exact results |
| `10-tutors.yaml` | tutors sort by price, a profile opens, no ratings anywhere |
| `11-exam-finish.yaml` | handing in an exam shows the net (tag `writes-result`, left out of the normal run) |
| `12-course-and-post.yaml` | a course page works signed out: next lesson, the way to sign in; a blog post opens |

`11-exam-finish.yaml` saves an anonymous result on the server the build points at. Run it only with a build whose `EXPO_PUBLIC_API_URL` is a test server; `config.yaml` excludes its tag, so take that line out for the run.

```bash
npm run e2e                               # every flow
maestro test .maestro/01-tabs.yaml        # one flow
maestro test --include-tags smoke .maestro
```

What they need:

- A device or emulator visible in `adb devices`, with the app (`cloud.ketalearn.app`) installed. Use a **release** build, or a debug build with Metro running: the flows start from cleared app storage (`subflows/launch.yaml`), so they never depend on an earlier run.
- The device unlocked with its screen on for the whole run. With a short screen timeout the phone locks while a flow waits and every later step fails on a black screen; turn on *Stay awake* in the developer options, or keep the screen on yourself.
- Starting from cleared storage also means the app on that device ends up signed out, with its saved choices gone.
- A network connection: lists come from the live site. The flows assert on the app's own text and on `testID`s (`tab-*`, `*-search`, `courses-count`, …), not on course or blog titles, so content changes do not break them.
- On Windows, Maestro installs to `%USERPROFILE%\.maestro\bin`; add it to `PATH` or call `maestro.bat` from there.

Typed text is ASCII on purpose: Maestro cannot type Turkish letters on Android. When a selector matters to a flow, give the element a `testID` rather than matching Turkish copy that may be reworded.

## Adding components

```bash
npx react-native-reusables/cli@latest add [...components]
```

> e.g. `npx react-native-reusables/cli@latest add input textarea`

Without component names you are prompted to select interactively; `--all` installs everything.

## Analytics (Firebase → GA4)

Usage statistics go to the website's GA4 property through Firebase Analytics (`@react-native-firebase` v26; on SDK 58 it compiles into a release build, checked with placeholder config files). Event names and parameters match the web (`src/lib/analytics-events.ts`): the exam funnel (`deneme_sayfasi_goruntuleme` … `rapor_paylas`, with `kaynak: mobil-uygulama`), `generate_lead` for tutor contacts, and `screen_view` for every route. Every event also carries `platform: app`.

**Nothing is sent without permission.** `firebase.json` turns collection, every consent signal, the advertising ID, SSAID, IDFV and automatic screen reporting off. After the splash screen, the app asks once (`src/components/shared/analytics-consent.tsx`); "İzin verme" and "İzin ver" have the same weight. The choice is kept for 12 months (`ANALITIK_METNI_SURUMU` in `src/lib/analytics-consent.ts`; bump it when the texts change). Profil → Cihazda Saklananlar has the switch; turning it off also deletes this device's analytics id. Only analytics storage is ever granted, never ad signals. iOS is built without the IDFA (`withoutAdIdSupport`), so no App Tracking Transparency prompt is needed; on Android the advertising-ID permissions that Google's measurement library adds are removed (`blockedPermissions` in `app.config.ts`), so Play's "does your app use an advertising ID?" answer is no.

**It is off until Firebase is set up.** `firebase.config.js` looks for `google-services.json` and `GoogleService-Info.plist`. Without both, `app.config.ts` leaves the Firebase plugins out, `react-native.config.js` keeps Firebase out of native linking, and every analytics call does nothing. Expo Go and the web build never send anything.

Setting it up:

1. In the [Firebase console](https://console.firebase.google.com), create a project and link it to the website's existing Google Analytics property (Project settings → Integrations → Google Analytics), so app and web share one property.
2. Add an Android app and an iOS app, both with the identifier `cloud.ketalearn.app` (`android.package` and `ios.bundleIdentifier` in `app.json`; Firebase apps are tied to it); download `google-services.json` and `GoogleService-Info.plist`.
3. Local builds: put both files in this folder (they are git-ignored). EAS: upload them as file environment variables named `GOOGLE_SERVICES_JSON` and `GOOGLE_SERVICE_INFO_PLIST` (`eas env:create --type file …`).
4. Build a development build (`eas build --profile development`); Firebase needs native code, so Expo Go cannot test it. Check events with GA4 DebugView: on Android `adb shell setprop debug.firebase.analytics.app cloud.ketalearn.app`, on iOS the `-FIRDebugEnabled` launch argument.
5. Declare analytics in the App Store privacy labels and the Google Play data safety form (usage data and an app-instance identifier, for analytics, not linked to the user's identity, not used for tracking).

## Deploy with EAS

- [EAS Build](https://docs.expo.dev/build/introduction/)
- [EAS Update](https://docs.expo.dev/eas-update/introduction/)
- [EAS Submit](https://docs.expo.dev/submit/introduction/)

## Learn More

- [React Native Docs](https://reactnative.dev/docs/getting-started)
- [Expo Docs](https://docs.expo.dev/)
- [Uniwind Docs](https://docs.uniwind.dev/)
- [React Native Reusables](https://reactnativereusables.com)
