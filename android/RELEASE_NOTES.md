# Vignan Vidyanikethan AI — Android 2.59.0 preview

## Android-specific changes
- Original Vignan logo on the launcher, adaptive icon, Android 12+ splash and native toolbar.
- Original app name; softer porcelain toolbar, loading progress and clear offline/retry labels.
- Native multi-document picker: 1–10 PDF/text books, up to 50 MB total. No silent truncation.
  Known document sizes checked natively; the web importer validates the complete batch too.
- Restore online WebView navigation after activity recreation; cancel pending picker cleanly.
- Isolated offline notes page polished; still a keyword excerpt finder, NOT a bundled LLM.

Online opens the existing Render deployment with server-side Groq/OpenRouter routing.
New server search adapters support Brave, Tavily and Serper (Google-backed) when
separate server-owned search credentials are configured. Wikipedia and DuckDuckGo
Instant Answers remain limited keyless fallback sources. Redeploy Render for these
server changes; installing an APK does not deploy or configure the server.

## Validation and distribution limits
Debug-signed preview APK, not a production-signed store release. CI compilation and
Android lint must pass before publishing. Physical Android devices, native file
provider URI behaviour, Android WebView model support, microphone and downloads
are not verified by compilation. No native bridge, cleartext, TLS bypass or bundled
provider credentials. Keep using a browser for unsupported WebView features.

CI debug signing keys can differ from previous previews: updating may require an
uninstall, which erases local app books/chats. EXPORT FIRST. Browser/PWA storage is
separate from WebView storage. A persistent private signing key and device testing
are still required for a durable production release.
