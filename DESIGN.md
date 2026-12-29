# Design — KetaLearn mobil

The mobile app shares its visual language, palette **"Gece Mavisi"** (night blue), with the
Next.js web frontend (`../frontend`, see its `DESIGN.md` and `SPEC.md`). A screen here should look like the matching web page,
adapted to a phone. When the two disagree, the web is the reference: change the web first,
then port the change here.

All user-facing copy is Turkish.

## Principles

- **Calm and readable.** Cool paper backgrounds, plain cards, soft shadows. No ambient glows,
  grids, aurora effects or monospace labels — these belonged to an older palette.
- **Blue acts, amber highlights.** Primary blue is for actions, links and the active state.
  Amber is for highlights only (a "Popüler" badge, a status dot, an emphasised number) and is
  not a button color. The one exception is a drawing tool that is switched on in the exam.
- **Ink for emphasis.** The few blocks that must stand out (the profile header) use the always-dark
  ink panel, `Console`, in both themes.
- **Subjects carry color.** Course covers, chips and section markers are colored by subject,
  so a course is recognisable at a glance.
- **Respect the platform.** Safe areas, reduced motion, accessibility roles and labels on every
  interactive element.

## Where the tokens live

| File | Holds | Used by |
| --- | --- | --- |
| `src/global.css` | Tailwind v4 / Uniwind theme: colors, radii, fonts, light + dark variants | every `className` |
| `src/lib/theme.ts` | The same values as literals: `BRAND`, `THEME`, `NAV_THEME`, `useThemeColors()` | SVG colors, React Navigation, native props that take no class names |
| `src/lib/subject-style.ts` | `subjectColor()` and grade helpers | course cards, chips |

`global.css` and `theme.ts` must be edited **together** — nothing keeps them in sync
automatically. The web equivalent is `../frontend/src/app/globals.css`.

## Color

### Brand constants (theme-independent)

Historical names are kept, matching the web.

| Token | Hex | Meaning |
| --- | --- | --- |
| `ink` | `#0f172a` | Near-black navy; dark panels, text on amber |
| `bone` | `#f7f8fc` | Cool paper; text on ink |
| `lime` | `#f5a524` | **Amber** highlight (not lime any more) |
| `violet` | `#2952e3` | **Action blue** (not violet any more) |
| `lilac` | `#8fa8ff` | Light blue for text and accents on dark panels |
| `coral` | `#ff795b` | Rare warm accent |

### Semantic tokens

Always style with semantic tokens (`bg-card`, `text-muted-foreground`), never raw hex, so dark
mode works for free.

| Token | Light | Dark |
| --- | --- | --- |
| `background` | `#f7f8fc` | `#0b1120` |
| `foreground` | `#0f172a` | `#e2e8f0` |
| `card` | `#ffffff` | `#111a2e` |
| `popover` | `#ffffff` | `#16213a` |
| `primary` / `-foreground` | `#2952e3` / `#ffffff` | `#6b8cff` / `#0b1120` |
| `secondary` / `-foreground` | `#eef1f7` / `#1e293b` | `#1e293b` / `#cbd5e1` |
| `muted` / `-foreground` | `#eef1f7` / `#5b6478` | `#16213a` / `#94a3b8` |
| `accent` / `-foreground` | `#f5a524` / `#0f172a` | `#fbbf24` / `#0f172a` |
| `electric` (labels, links) | `#2952e3` | `#8fa8ff` |
| `hero` / `-foreground` | `#0f172a` / `#f7f8fc` | same |
| `destructive` | `#c4321f` | `#ff8a78` |
| `success` | `#2b8a3e` | `#4ade80` |
| `warning` | `#b45309` | `#fbbf24` |
| `info` | `#2952e3` | `#8fa8ff` |
| `border` | `#d8deea` | `#2b3955` |
| `input` | `#b9c2d4` | `#3b4b6e` |
| `ring` | `#2952e3` | `#8fa8ff` |
| `chart-1…5` | blue, amber, ink, slate `#8792a8`, `#e8eeff` | `#6b8cff`, `#fbbf24`, `#e2e8f0`, `#8792a8`, `#243049` |

Text on `primary` or `destructive` uses the matching `-foreground`; text on `accent` is always ink.

### Subject colors

From `subjectColor()`; every color carries white text at 4.5:1 or better. Same table as the web.

| Subject | Hex |
| --- | --- |
| Matematik, Geometri | `#364FC7` |
| Fen | `#0B7285` |
| Kimya | `#C2410C` |
| Biyoloji | `#2B7A3B` |
| Fizik | `#5F3DC4` |
| İngilizce / yabancı dil | `#A61E4D` |
| Türkçe, Edebiyat | `#9C36B5` |
| Tarih, Sosyal, İnkılap | `#8F5B00` |
| Coğrafya | `#1864AB` |
| Unknown subject | hashed into the first six above |
| No subject | `#0F172A` |

Add new subjects to the table in `subject-style.ts` (and the web's copy), not ad hoc.

## Typography

Headings use **Plus Jakarta Sans**, loaded through `@expo-google-fonts/plus-jakarta-sans` in
`src/app/_layout.tsx`. Body text uses the platform system font (the web uses Manrope). Font
loading never blocks startup for long: on failure the system font is used.

| Class | Font | Use |
| --- | --- | --- |
| `font-display` | Jakarta 700 | Card titles, `h1` |
| `font-display-bold` | Jakarta 800 | Page and section titles, big numbers, header titles |
| `font-mono` | Jakarta 600 | Small uppercase labels (`Eyebrow`) — a label face, not monospace |
| `CODE_FONT` (from `theme.ts`) | Menlo / monospace | Real code only |

Type scale in use:

| Role | Style |
| --- | --- |
| Page title (`PageTitle`) | `font-display-bold text-[28px] leading-[33px] tracking-tight` |
| Section title (`SectionHeading`) | `font-display-bold text-[22px] leading-[27px] tracking-tight` |
| Navigation header title | Jakarta 800, 17 px |
| Card title | `font-display text-[17px] leading-snug tracking-tight` |
| Body | `text-base` (16), `leading-relaxed` for paragraphs |
| Secondary / description | `text-sm text-muted-foreground leading-relaxed` |
| Chip / badge | `font-semibold text-xs` |
| Eyebrow label | `font-mono text-[11px] uppercase tracking-[0.9px]` |
| Tab label | `text-[10px]`, bold when active |

`Text` from `@/components/ui/text` also offers the variants `h1…h4`, `p`, `lead`, `large`,
`small`, `muted`, `code`, `blockquote`, with accessibility roles and heading levels set.

## Shape, spacing and elevation

Radii (`global.css`): base `--radius` 14 px; `sm` 8, `md` 10, `lg` 14, `xl` 18, `2xl` 22,
`3xl` 28.

| Radius | Use |
| --- | --- |
| `rounded-full` | Chips, badges, pill buttons, tab highlight |
| `rounded-xl` | Inputs, list rows, small cards |
| `rounded-2xl` | Medium cards |
| `rounded-3xl` | Feature cards, `Console` panels, course cards |
| `rounded-[26px]` | The floating tab bar |

Spacing follows the Tailwind 4 px scale. Screens use `px-5` side padding; cards use `p-4`/`p-5`;
stacks use `gap-2`/`gap-3` (tight) and `gap-4` (sections).

Elevation is a single soft shadow, `SHADOW_FLOAT` from `components/shared/fx.tsx`
(the web `--shadow-float`). Do not add stronger shadows or colored glows. Cards are
`bg-card` with `border border-border`.

## Building blocks

Reuse these before writing new UI.

| Component | File | Purpose |
| --- | --- | --- |
| `ScreenShell` | `shared/fx.tsx` | Opaque `bg-background` screen wrapper |
| `Console` | `shared/fx.tsx` | Always-dark ink panel with faint blue and amber light |
| `Eyebrow` | `shared/fx.tsx` | Uppercase label with a blue→amber lead-in line; tones `muted`, `lime`, `console` |
| `SignalDot` | `shared/fx.tsx` | Pulsing amber status dot |
| `PageTitle` | `shared/states.tsx` | Top of an inner screen; optional blue `highlight` word |
| `SectionHeading` | `shared/states.tsx` | Section title, optional eyebrow, description and pill action |
| `LoadingState`, `ErrorState`, `EmptyState` | `shared/states.tsx` | Standard async states, Turkish copy |
| `Skeleton`, `CardSkeleton`, `CardSkeletonList` | `shared/skeleton.tsx` | Placeholder cards while a list loads; `cover` for course and blog cards |
| `SearchField` | `shared/search-field.tsx` | The one search box: icon, field, clear button; `lg` on the home hero |
| `Field`, `FormButton`, `FormMessage`, `FORM_SCROLL` | `shared/form.tsx` | A labelled input with its hint (a password gets a show/hide eye; `next` moves the cursor to the following field), the save button with its busy state, the line that says what went wrong or was saved, and the props every scroll view around text fields takes so the keyboard never covers the field |
| `SettingsSection` | `features/settings/settings-section.tsx` | One card of the account settings |
| `LegalText` | `shared/legal-text.tsx` | The legal pages: rich text with its date |
| `Kazanc`, `MisafirKazanci` | `features/puan/kazanc.tsx` | "+50 puan kazandın" for a member; what a guest would have earned |
| `Reveal` | `shared/motion.tsx` | Fade-and-rise entrance |
| `AnimatedProgress` | `shared/motion.tsx` | Progress bar, `primary` or `success` tone |
| `Pop`, `Bump`, `CountUp` | `shared/motion.tsx` | A small part that jumps into place, a figure that bounces when it changes, a number that counts up |
| `useEntrance` | `shared/motion.tsx` | The 0 → 1 behind every one-time entrance; handles reduced motion and waits for the splash |
| `PenPath`, `PenRing`, `PenFrame` | `shared/pen.tsx` | A line that draws itself, the ring around a picked option, the line around exam cards |
| `FlyingText`, `Doodles` | `shared/flying-text.tsx`, `shared/doodles.tsx` | The home headline's words and the school doodles around it |
| `NotFoundDrawing` | `shared/not-found-drawing.tsx` | The drawn 404 with a face; a tap makes it jump and smile |
| `LearningLoader`, `Celebration` | `shared/motion.tsx` | Branded loader, success moment |
| `CourseCard` | `shared/course-card.tsx` | Course cover (photo or subject color + grade number) |
| `BrandMark` | `shared/brand-mark.tsx` | The blue "K" app icon |
| `Button` | `ui/button.tsx` | Variants `default`, `secondary`, `outline`, `ghost`, `destructive`, `link`; sizes `sm`, `default`, `lg`, `icon` |
| `Text`, `Icon`, `Image` | `ui/` | React Native Reusables primitives |

New primitives come from [React Native Reusables](https://reactnativereusables.com)
(shadcn "new-york" style, `components.json`) and go in `src/components/ui/`. Feature-specific
components go in `src/components/features/<feature>/`.

## Patterns

- **Navigation.** Four tabs — Ana Sayfa, Dersler, Blog, Profil — in a floating card capsule
  above the home indicator. The active tab shows a `bg-primary/12` pill that scales in, a
  blue icon (stroke 2.4) and a bold label; inactive ones are muted. Headers are flat
  (`background` color, no border or shadow).
- **Chips and badges.** `rounded-full px-3 py-1` with `font-semibold text-xs`. Subject chips
  use the subject color with white text; on a colored cover use `bg-white/20`. "Popüler" is
  `bg-accent text-accent-foreground`.
- **Pill actions** ("Tümünü gör"): `rounded-full border border-border bg-card px-3.5 py-2`,
  `ArrowRight` in primary, `active:bg-muted`.
- **Course cover without a photo.** Subject color fill, a huge faint grade number
  (`text-[180px] opacity-15`) bleeding off the corner, the grade at `text-[44px]`.
- **Lists.** A list keeps its search box on screen while it loads and shows `CardSkeletonList`
  in place of the cards; a full-screen `LoadingState` is for detail screens only. Under the
  search box a muted line counts the results (`24 ders`, `4 / 24 ders` when narrowed) with a
  `Temizle` action. Every tab list has pull-to-refresh, which also drops the request cache, and
  tapping the active tab scrolls it back to the top (`useScrollToTop`).
- **Empty results.** Say why the list is empty and offer the way out (`Filtreleri temizle`,
  `Tekrar Dene`), never a bare "not found".
- **Forms.** The scroll view takes `{...FORM_SCROLL}`; fields chain with `next` and the last one
  submits from the keyboard. Search boxes are always `SearchField`, never a bare `TextInput`.
- **Screen titles.** The navigation header names the screen; do not repeat it as the first
  line of the content.
- **Haptics.** `selectionFeedback()` from `src/lib/haptics.ts` on a selection change only
  (tab switch, filter chip, theme choice), never on plain navigation taps.
- **Press feedback.** `active:` classes on `Pressable` (`active:bg-muted`,
  `active:bg-primary/90`). `hover:` only behind `Platform.select({ web })`.
- **Icons.** `lucide-react-native` only. Subject and course icons come from `src/lib/icons.ts`.
  Pass colors from `useThemeColors()`, since icons do not take class names.

## Motion

Motion is short and eased: Reanimated `withTiming` with `Easing.out(Easing.cubic)`,
about 300–450 ms (entrances 440 ms, tab pill 320 ms). Loops (signal dot) run 2.4 s.

Every animation checks `useReducedMotion()` and, when it is on, jumps straight to the end
state. Animate `opacity` and `transform` only; the exceptions are pen lines (`strokeDashoffset`)
and the work space that opens under a question (`height`).

Pen-on-paper touches come from the website: lines draw themselves once, in amber or in the
colour of what they mark, and then stay. `PenPath` needs the line's length, because
`react-native-svg` has no `pathLength`. Nothing loops for good on a tab screen: tabs stay
mounted, so the home doodles stop drifting after about 15 seconds.

## Drawing on a question

`features/deneme/karalama.tsx`, the app's version of the website's pen:

- One finger or a stylus draws, two fingers scroll, and a tap still picks the option under it.
  Once a stylus has been used, a finger only scrolls.
- A line around one option's letter or answer picks it and fades into the option's ring.
- The line being drawn runs on the UI thread (Gesture Handler + Reanimated); it becomes state
  when the finger lifts.
- Drawings are kept in memory per question, until the exam is handed in or the app is closed.
  Nothing is stored on the device or sent.
- Ink is `violet` on the light card and `#f0592b` on the dark one, as on the website.

## Theming

- Theme preference is `system | light | dark`, stored by `src/stores/theme-store.ts`
  (zustand + secure storage) and applied through Uniwind. The app waits for it to hydrate
  before hiding the splash, so the wrong theme never flashes.
- Classes resolve light/dark automatically. Imperative code reads `useThemeColors()`.
- `NAV_THEME` keeps React Navigation's colors in step; the status bar is light on dark and
  on the splash, dark otherwise.

## Accessibility

- Set `accessibilityRole` and `accessibilityLabel` (Turkish) on every custom pressable;
  tabs set `accessibilityState.selected`.
- Keep text contrast at 4.5:1 or better; check new subject or accent colors before adding them.
- Decorative images and SVG backgrounds get `pointerEvents="none"` and no label; photos get
  `accessibilityIgnoresInvertColors`.
- Honour reduced motion (see Motion).

## Changing the design

1. Change the web frontend first, or confirm the change is mobile-only.
2. Update `src/global.css` **and** `src/lib/theme.ts` (and `subject-style.ts` if relevant).
3. Update this file.
4. Check light and dark mode, on web (`npm run web`) and on a device or emulator.
