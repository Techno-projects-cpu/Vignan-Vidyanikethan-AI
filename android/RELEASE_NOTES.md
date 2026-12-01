# Android preview — not production

Debug-signed test APK. GitHub CI compiles and runs Android lint; physical hardware
has not been validated. Opens the deployed Render website (web deploy is separate).
Includes an offline keyword excerpt finder, **NOT a bundled LLM**. Model weights
still require an optional download and compatible WebGPU; WebView support varies.

Separate Android WebView data, not automatic browser/PWA book/session transfer.
Preview keys may change, requiring uninstall/reinstall and deleting app data.
Export first. Do not use this as a durable production distribution/signing channel.
No native bridge, cleartext network or TLS bypass. See android/README.md and the
website privacy/terms. Downloads/printing/microphone features should use the browser
until verified on the target Android device. No provider keys bundled.
