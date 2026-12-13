# Fossil Arcade privacy policy

Fossil Arcade has no ads, no analytics and no crash reporting. You don't need an account to play.

## What stays on your device

- **Your progress:** best scores, stars, unlocked worlds and runners, embers and settings are saved on your device (in the app's own storage, or in your browser for the web version).

## What goes over the internet

Only what you choose:

- **Cloud save (optional).** If you tap **Sign in** and continue with Google, Firebase (by Google) signs you in and your saved progress is stored in a Firestore database under your account ID, together with your display name and which sign-in you used, so it can follow you to your other devices. *Sign out* stops syncing; your progress stays on the device.
- **The web version** loads the three.js library from the jsDelivr CDN. The Android, Windows and Linux apps include everything and work offline.

## Permissions (Android)

| Permission | Why |
|---|---|
| Internet | Only for the optional cloud save |
| Vibrate | Controller-style rumble feedback |
| Use credentials (and biometric, used by Android's account picker) | Lets you sign in with a Google account already on the phone |

Questions: [open an issue](https://github.com/ilukezippo/Fossil-Dash/issues).
