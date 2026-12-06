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
