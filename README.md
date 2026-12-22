[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Expo](https://img.shields.io/badge/Expo-SDK%2058-blue?style=flat-square&logo=expo)](https://docs.expo.dev/)
[![CI](https://img.shields.io/github/actions/workflow/status/javidahmed64592/inabah/ci.yml?branch=main&style=flat-square&label=CI&logo=github)](https://github.com/javidahmed64592/inabah/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

# Inabah

A free, open-source app for Android and iOS that helps people learn to pray, keep up with daily practice, and keep a personal collection of Qur'an verses and hadith with their own notes.

_Inabah_ (إنابة) means turning back to Allah with the heart.

## Goal

Inabah helps people turn to their faith when they need it, and learn how to live by it.
It does this through learning and gentle reminders, not by trying to keep people in the app: there are no streaks, no scores and nothing that counts the time you spend in it.

## Who It's For

Anyone creating or strengthening their faith in Islam, wherever they are starting from:

- people who are new to Islam,
- people returning to it,
- people already practising who want to learn more or keep up with daily practice.

## Principles

- **Free**: no charges, no ads, no income of any kind.
- **Offline**: everything works without a connection.
- **Private**: no accounts, no server, no analytics or tracking. Your notes and settings stay on your phone.
- **Sourced**: religious text comes only from public, trusted sources, within their terms and with credit (see [THIRD_PARTY.md](THIRD_PARTY.md)). It is reviewed before release, because the developer is not a religious authority.
- **Open**: the code is MIT-licensed.

## What's in It

Inabah is at an early stage: so far, the app opens to its start screen.
The parts being built are:

- **Learn to Pray**: the positions and words of the prayer, step by step, starting with the Hanafi school.
- **Prayer times** for your location, by day, week and month, with Ramadan highlighted.
- **Qibla**: the direction of prayer.
- **Your collection**: Qur'an verses and hadith you save, with your own notes.

## Running the App

Inabah is built with [Expo](https://docs.expo.dev/) (SDK 58), React Native and TypeScript.
While developing, the app runs on your phone in **Expo Go**, an app that loads the project straight from your computer over your home network, with no build needed.

### Requirements

- [Node.js](https://nodejs.org/): 22.13 or later in the 22 series, 24.3 or later in the 24 series, or 26 and above. npm comes with it.
- [Git](https://git-scm.com/).
- An Android or iOS phone with [Expo Go](https://expo.dev/go) installed, on the same network as your computer. Expo Go must support SDK 58: if it says the project's SDK isn't supported, install the matching version from https://expo.dev/go.

Android Studio, a JDK and Xcode are not needed to run the app in Expo Go.

### Install and Start

```sh
git clone https://github.com/javidahmed64592/inabah.git
cd inabah
npm install
npm start
```

`npm start` starts the Expo development server (Metro, on port 8081) and prints a QR code.
Scan it with Expo Go on Android, or with the Camera app on iOS.
The first load takes a few seconds while the app is bundled; after that, saving a file reloads the app on the phone.

In the terminal running `npm start`, press `r` to reload the app and `m` to open the developer menu on the phone (shaking the phone opens it too). Press `Ctrl+C` to stop the server.

### Checks

Run every check, as CI does on each pull request and on `main`:

```sh
npm run check
```

Or one at a time:

```sh
# Type check
npm run typecheck

# Lint (ESLint with Expo's config; formatting problems are reported too)
npm run lint

# Check formatting (Prettier), or fix it with `npm run format`
npm run format:check

# Run the tests (Jest with jest-expo and React Native Testing Library)
npm test

# Run the tests again whenever a file changes
npm run test:watch
```

Tests live in `__tests__/` and are named `*-test.tsx`. They aren't put in `src/app/`, because every file there becomes a screen.

### If the Phone Can't Connect

- **Expo Go times out with "Failed to download remote update"**: a firewall on your computer is blocking port 8081. With `ufw` (common on Arch-based distributions such as CachyOS, and on Ubuntu), allow it from your home network only, replacing the range with your own:

  ```sh
  sudo ufw allow from 192.168.0.0/24 to any port 8081 proto tcp
  ```

  The rule stays after a restart. With `firewalld`, open `8081/tcp` in the zone your network uses.

- **The QR code points to the wrong address**: if your computer has other network interfaces (Docker, virtual machines or a VPN), Expo may advertise one the phone can't reach. Start it with your computer's address on the home network, which `ip -4 addr` shows:

  ```sh
  REACT_NATIVE_PACKAGER_HOSTNAME=192.168.0.40 npm start
  ```

- **Still no connection** (a guest network, or a router that keeps devices apart): use Expo's tunnel, which goes through the internet instead of your home network: `npx expo start --tunnel`. It is slower, and if it stops at the tunnel step, a DNS filter on your network may be blocking Expo's tunnel service.

## Project Layout

```
inabah/
├── .github/workflows/  # CI: type check, lint, format check and tests
├── __tests__/          # Tests (*-test.tsx)
├── app.json            # App name, version, identifiers, icons and Expo plugins
├── assets/images/      # App icon and splash image
└── src/app/            # Screens: each file is a screen (Expo Router), _layout.tsx wraps them
```

The `android/` and `ios/` folders are generated by Expo when a native build is made, and are not committed.

## License

The code is licensed under the MIT License; see the [LICENSE](LICENSE) file for details.
Third-party content keeps its own terms; see [THIRD_PARTY.md](THIRD_PARTY.md).
