# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Remote game assets

The main menu displays the Email, Rank, and Friends shortcut icons beneath the
coin balance. Their image files are served from the Wild Paw storage release:

- `game/icons/email_1.png`
- `game/icons/rank_1.png`
- `game/icons/friends_1.png`

Hero metadata is loaded from the remote `game/constants/heroes.json` catalog.
To make the Fox hero available, add its catalog record there and upload its
portrait as `game/heroes/type/fox.png`. The updated Owl portrait replaces
`game/heroes/type/owl.png`; keep the existing Owl catalog record if its ID and
image filename remain unchanged.

After adding or replacing assets, regenerate the storage-release manifest so it
contains the new icon and Fox paths and the updated Owl file checksum. Publish
the manifest with the assets at `wild-paw/data/manifest.json`; keep the app's
`storage-release-manifest.json` snapshot in sync. The hero catalog itself is
published at `wild-paw/data/assets/game/constants/heroes.json`.

## Development inventory

`src/constants/development-config.ts` has a `grantAllStoreItems` switch enabled
for development builds. It grants the full store catalog to existing and new
development profiles, while keeping that inventory in a separate storage key
from production profiles.

## Android app updates

The Android loading screen checks `wild-paw/data/app_manifest.json` before
loading game assets. Publish an HTTPS EAS APK URL and a version greater than
the installed app's `expo.version`, for example:

```json
{
  "path": "https://expo.dev/artifacts/eas/<build-id>.apk",
  "version": "1.0.1"
}
```

Bump `expo.version` and build the APK with the same EAS signing credentials and
a higher Android `versionCode` (preview builds auto-increment it). Android
requires the user to confirm installation and may ask to allow installs from
Wild Paw. The app remains on its loading screen until the update is installed;
APK installation is only supported on Android, not iOS or Expo Go.

APK downloads pause when the app is backgrounded or the internet connection drops. The partial download and resume state are saved so startup can continue the same update when the app is reopened and connectivity returns.

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

## Rewarded ads

Google Mobile Ads is not included in Expo Go. The event screen remains usable
there, but ad rewards are unavailable until the app is rebuilt and installed
with the native ads module. For an Android development build, apply the config
plugin to the existing generated project with `npx expo prebuild --platform android`,
then build and install it with `npx expo run:android`. If using EAS, create and
install a new development build instead. Restarting Metro alone does not update
an installed native app. Back up any manual native changes before prebuilding.

The ad configuration currently uses Google's test app IDs. Before release, set
the platform app IDs in `app.json` and the separate rewarded ad unit IDs in
`src/constants/ads-config.ts`. App IDs contain `~`; ad unit IDs contain `/`.
Invalid or missing ad unit IDs fall back to Google's test ad unit.

## Online multiplayer

Online matches use a Node.js Socket.IO service and six-character room codes.
Players can use Wi-Fi or mobile data; neither phone hosts a server or needs
local-network access. The room host must keep the game open while the match is
active. Rooms are held in memory and disappear when the host disconnects or the
service restarts.

### Deploy the multiplayer service

1. Deploy this repository with `render.yaml` on Render. The blueprint creates
   the Node service from the `server` directory and exposes `/health`.
2. Copy the service's HTTPS URL, for example
   `https://wild-paw-multiplayer.onrender.com`.
3. Set `EXPO_PUBLIC_MULTIPLAYER_SERVER_URL` in each build profile in
   `eas.json` to the Render URL. The current profiles are already configured
   for `https://wild-paw-server.onrender.com`. For local development, create a
   root `.env.local` file with:

   ```env
   EXPO_PUBLIC_MULTIPLAYER_SERVER_URL=https://wild-paw-multiplayer.onrender.com
   ```

4. Restart Expo with `npx expo start -c`, then build and install an Android
   or iOS app so the configured URL is included. EAS uses the profile's `env`
   values when building remotely.
5. In **Play → Room Code Multiplayer**, one player creates a room. Players on
   the same public network can find open rooms in the join screen; this is a
   network-address approximation of same-Wi-Fi discovery. Room codes remain
   available for players on other networks.

Install the backend's test dependencies with `npm --prefix server install`,
then run `npm run multiplayer:test`. The deployed endpoint can be checked at
`<service-url>/health`. Online play cannot connect until the service is
deployed and its URL is configured in the app.

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **src/app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **example** directory and create a blank **src/app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
