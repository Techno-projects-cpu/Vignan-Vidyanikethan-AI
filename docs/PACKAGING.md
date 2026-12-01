# Getting Vignan Vidyanikethan AI onto a phone or a laptop

The app is a website that installs itself, plus two optional build routes for a
real `.apk` or `.exe`. This page says exactly what works today, what needs a
build machine, and what does **not** exist, so nobody downloads a promise.

---

## 1. Install it today — no build, no store, no account

This is a Progressive Web App (PWA). Installing it gives you:

- an icon on the home screen or Start menu,
- a full-screen window with no browser address bar,
- the app cached after a successful online visit, so supported offline tools can reopen,
- the same data as the browser tab (books, decks, chats stay on the device).

**Android (Chrome, Edge, Samsung Internet)**

1. Open the site while online.
2. Tap the **⋮** menu (Chrome) or **⋯** (Samsung) → **Add to Home screen** /
   **Install app**.
3. Confirm. The icon appears with the rest of your apps.

**iPhone / iPad (Safari)**

1. Open the site in Safari (not an in-app browser).
2. Tap **Share** → **Add to Home Screen**.
3. Confirm.

**Windows / macOS / Linux (Chrome or Edge)**

1. Open the site.
2. Click the **install** icon in the address bar (a small screen with an arrow),
   or **⋮** → **Cast, save and share** → **Install page as app** in Chrome,
   **⋯** → **Apps** → **Install this site as an app** in Edge.

The same sheet is inside the app: **logo (bottom-left) → Install the app**. If
the browser offers its own install prompt, a button appears there too.

---

## 2. A real Android `.apk`

The `android/` project now builds an installable **preview** APK with GitHub
Actions (JDK17, Gradle8.9, Android SDK35). The Start screen offers the built download
once its release asset exists. See `android/README.md` for security and limitations.

- The app opens the deployed Render site. Browser/PWA and WebView local storage
  are separate; local books and sessions do not automatically transfer.
- An isolated keyword-based offline note finder is bundled for first-launch offline
  use. **It is not a neural LLM.** Browser LLM weights still require optional downloads
  and compatible hardware; Android WebView inference is not established here.
- This is debug-signed preview distribution, not production signing. Later builds
  may require uninstalling, which deletes app-local data. Export first.
- Production needs a persistent private signing key, physical-device validation,
  a supported download/update policy and verification of WebView feature support.
- No native JavaScript bridge, TLS bypass, cleartext traffic or bundled provider keys.
- CI compiles/lints; that is not proof of install, offline inference or successful
  hosted deployment on a physical phone. Use the PWA/browser for features not yet
  validated in WebView (printing, downloads, microphone and popups).

## 3. A real Windows `.exe`

Same idea, different wrapper. Tauri produces a small installer (a few MB) using
the system WebView2; Electron produces a large one but needs nothing installed.

```bash
# Tauri (recommended: small, uses the Windows WebView2 runtime)
npm install --no-save @tauri-apps/cli
npx tauri init --app-name "Vignan Vidyanikethan AI" --frontend-dist . --dev-url http://localhost:8787
npx tauri build
# src-tauri/target/release/bundle/msi/*.msi and *.exe
```

- Tauri's window and WebView2 both support service workers, so the offline cache
  works. Start the local server with `npm start` during `tauri dev`, or point
  `--frontend-dist` at this folder for the packaged build.
- Electron works too (`npx electron-packager .`), but the installer is ~100 MB
  before the app does anything.

## 4. What a packaged build would **not** change

Being an `.apk` or an `.exe` does not make answers better or offline answers
bigger. What it changes is how the app is delivered:

| | Website / PWA | APK | EXE |
| --- | --- | --- | --- |
| Opens full screen | yes, after install | yes | yes |
| Works offline | yes, cached on first visit | yes | yes |
| Local model | downloaded once | downloaded once (or bundled) | downloaded once (or bundled) |
| Updates | automatic, every visit | you publish a new APK | you publish a new installer |
| Store listing | none | needs a Play Console account | none (or the Microsoft Store) |
| Cost | $0 | $25 one-off for Play | $0 (or ~$19 for a code-signing certificate) |

That last row is why the website stays the primary build: it reaches every
student, updates itself, and costs nothing. The APK and the EXE are packaging
choices for a school that wants an icon it can hand out, not a different app.

---

## 5. Checking a build

Whatever the wrapper, the same checks apply:

1. Open the app with the network off — the starter shelf and cited answers must
   still work.
2. **Logo → Settings → App & offline → Check offline readiness** should read
   *Ready · N/N files*.
3. Ask one question from a starter page and open its citation.
4. If the local model is bundled, disconnect the network before opening
   **Settings → Real local model** and confirm it reports the cached model.

## Published Android preview (name unchanged)

A compiled Android APK is published at:
https://github.com/Techno-projects-cpu/Vignan-Vidyanikethan-AI/releases/download/android-preview-v2.53.0/vignan-study-preview.apk

This is an 11,346-byte platform Java WebView wrapper with an isolated offline note
finder, not HTML renamed to APK, a full native learning engine or bundled LLM.
Its small size does not include the website/books/model weights. Android CI ran
assembleDebug and lintDebug. Debug signing/physical device/update limitations above
still apply. This pass did not rebuild or replace that published binary. The name
Vignan Vidyanikethan AI is retained; suggested Sanskrit names are not applied.
