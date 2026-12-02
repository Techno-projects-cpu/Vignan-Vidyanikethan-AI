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

## 2.59.0 native finish
The launcher/adaptive icon, Android 12+ splash and header use the original vector
logo. Online remains the fixed Render HTTPS origin, backed by its server keys;
no credentials are packaged in the APK. Document selection supports up to ten
files, with a strict 50,000,000-byte combined limit for known sizes and web-side
validation for every selection. A provider reporting unknown sizes is not trusted
to bypass web validation. Native keyless offline notes are explicitly not neural AI.

Broader search is a SERVER feature, shared by Android and browsers. Optional env
`STUDY_AI_BRAVE_SEARCH_API_KEY`, `STUDY_AI_TAVILY_API_KEY`, and
`STUDY_AI_SERPER_API_KEY` enable supported web indexes. These are separate accounts
from Groq/OpenRouter and may have quotas or charges. No keys were configured by
this change. Render must run the matching main revision.

Preview publishing requires an explicit manual publish input or a trusted push whose
commit message includes `[publish-android-preview]`. This builds/verifies the exact
revision and creates the new immutable prerelease; it never replaces older assets.

## 2.60.0 DOCX and selected-document access
Install the 2.60 preview for DOCX MIME support in the native picker. WebView content
access is enabled for system-selected content URIs; Android permission grants still
apply, no broad storage permission is requested, and file:// access remains disabled.
Hosted code validates package content/size, never executes documents, and adds bounded
chat/file waits. Redeploy Render too. No physical-device verification is claimed.
