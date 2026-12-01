# Vignan Android preview

Build on JDK 17, Gradle 8.9 and Android SDK 35: `gradle -p android assembleDebug lintDebug`.
GitHub Actions builds an installable **preview/debug-signed** APK artifact. No
private signing key or AI credentials are tracked. Different CI debug keys mean
updates may require uninstall/reinstall; export app data first. Production needs
a persistent private signing key and physical-device testing before distribution.

Online: fixed HTTPS Render origin in a WebView, no native JS bridge, no cleartext,
no TLS bypass, external sites delegated to the browser, PDF/text file picker.
Offline: bundled, isolated note excerpt finder available on first launch. It is
**not a neural LLM**. WebGPU/weight downloads are not guaranteed inside WebView.
No claim of bundled language-model inference is made. Website/PWA data and native
WebView data are separate; signing into the same server does not sync local books.
APK build does not verify hosted deployment, real model quality or all WebView
features (e.g. browser printing, downloads, microphone, popups). Use the browser
for those until physically validated. No remote device permissions are auto-granted.

Reference inspected: AgentContext-Storage's Namaz & Azan build uses JDK17/Gradle
GitHub-hosted Android SDK runners. We reuse that build approach, not its code,
prayer logic, signing key or app identity. No source changes made in that repo.
