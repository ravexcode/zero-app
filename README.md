# Zero App

React Native client for [Ravexzero](https://zero.ravexcode.com), based on [ravexcode/zero](https://github.com/ravexcode/zero) at commit `353d195aaa0fa4398cea01acc7c4b3883a003920`.

## Platforms

- **Android:** Expo SDK 54, React Native, Kotlin/Gradle generated with Expo prebuild.
- **Linux:** React Native Web inside Electron (AppImage and Debian package, x64). Linux is not an official native React Native target.
- Shared TypeScript UI and API client. No separate backend or direct Supabase credentials. Requests use the existing Zero API at `https://zero.ravexcode.com`.

## Features

The client follows the signed-in Ravexzero website: collapsible sidebar, dashboard, projects, to-do lists, AI chat, and a project workspace with integrants, issues, Kanban, calendar, diagrams, flowchart, GitHub repository issues, and project settings. Slack lives in project settings, as on the website. GitHub and the other paid tools follow the same plan gates as the website. The first launch shows a short “Welcome to RavexZero” animation.

Email sign in/register, persisted session and refresh, AI-generated project plans, profiles, AI provider settings, team management, support forms and MCP token generation stay on the existing Zero API. The server remains authoritative for permissions and plans.

The web application's landing pages, documentation, insiders, pricing and legal pages are intentionally not ported. Billing and GitHub OAuth sign-in are not implemented in the native client, because the website callback finishes on zero.ravexcode.com. Diagram editing uses a structured visual canvas with position controls rather than drag-and-drop. Existing project and chat records are accessed through the API; no offline database or sample production data is used.

## Development

Node.js 22 (LTS), npm, and Android SDK/JDK 17 for Android.

```bash
npm ci
npm run typecheck
npm test
npm start
npm run android
npm run linux
```

`npm run web` is useful for UI development; direct calls to the hosted API in an ordinary browser require the server to allow that origin. The packaged Electron client uses a restricted IPC transport to avoid browser CORS restrictions without disabling web security.

### Builds

```bash
npm run prebuild:android
cd android && ./gradlew :app:assembleRelease
# APK in android/app/build/outputs/apk/release/

# From the repository root:
npm run build:linux
# packages in release/
```

Android preview APKs (release JS bundle, debug signing) are installable for development and testing, not signed production releases for Google Play. Linux uses the system keyring when available; if secure storage is unavailable, session persistence is disabled instead of storing tokens in plaintext. Android uses Expo SecureStore.

CI runs typecheck, unit tests and web export. Build workflows run after validation, upload the APK, AppImage and DEB as Actions artifacts for manual download (including tagged builds). Production Android signing and store deployment require a separate signing setup; no credentials are committed.

## License

Ravexzero Community License 1.0. See [LICENSE.md](LICENSE.md).
