# Gradovia Academy Android

This Trusted Web Activity launches the live Gradovia Academy web app at
https://amanmehta1352.github.io/DIPLOMA-BOY/.

## Build

Use JDK 17 or newer, Gradle 8.13, Android SDK Platform 36 and Build Tools
35.0.0. Point ANDROID_HOME at the Android SDK, then run:

```sh
gradle :app:assembleDebug :app:bundleRelease
```

The debug APK is for installation testing. The release AAB is unsigned.
The starter application ID is `com.gradovia.academy`. Before signing a
Play release, verify whether a Play Console listing already exists and
preserve its application ID and version-code sequence if it does.

## Direct APK (no Play Store)

- Signing key: `gradovia-upload.p12` (PKCS12), kept by the owner outside the repository.
  Its SHA-256 is `61:B9:BF:CF:14:38:15:DE:01:65:CC:B0:13:FC:50:D0:AE:C2:4A:D9:9E:6A:B9:F8:9E:A6:3B:8D:E0:75:3A:03`,
  published in https://amanmehta1352.github.io/.well-known/assetlinks.json for `com.gradovia.academy`
  (this is what lets the app open full-screen, without the browser address bar).
- Repository secrets: `ANDROID_KEYSTORE_B64` (the .p12, base64) and `ANDROID_KEYSTORE_PASSWORD`.
- Actions → "Android release (APK for direct sharing)" → Run workflow with a version (1.0.0) and a
  version code (1, then 2, 3 … for each new APK). It builds, checks the signature against the
  fingerprint above, and attaches `Gradovia-Academy-<version>.apk` to a GitHub Release.
- Every APK must be signed with the same key, or phones will refuse to update the installed app.
- If the app is later put on Play with Play App Signing, add Play's app-signing fingerprint to
  assetlinks.json as a second entry (keep this one too).

## Before an internal Play release

1. Configure signing with the approved upload key outside the repository.
2. Obtain the Play app-signing certificate SHA-256 fingerprint in
   Play Console App integrity. For direct device builds, use their signing
   certificate fingerprints independently.
3. Publish the Digital Asset Links statement for the confirmed package and
   certificate at https://amanmehta1352.github.io/.well-known/assetlinks.json.
   The file is hosted at the origin root. The current web app is under
   /DIPLOMA-BOY/.
4. On a phone with a compatible browser, check launch and the installed
   name/icon. Confirm verified full-screen display, sign-in and sign-out,
   opening a lesson, returning after going offline, and Android back.
5. Prepare a signed AAB and the Play listing. Review actual data collection
   and account deletion behavior when completing Play Console declarations.
