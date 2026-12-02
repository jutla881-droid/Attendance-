# Attendance Assistant (Android Kotlin & Jetpack Compose)

## Option 1: Build an Installable APK in the Cloud (No Android Studio Needed)

1. Create a new repository on GitHub (private or public).
2. Upload the contents of this `AttendanceAssistant` folder to the repository's `main` branch.
3. Open the **Actions** tab on GitHub and click **Build Attendance Assistant APK**.
4. Wait ~2 minutes for the job to finish, then download **`AttendanceAssistant-debug-apk`** from the **Artifacts** section.
5. Unzip and tap `app-debug.apk` on your Android phone to install.

## Option 2: Build an Installable APK Locally in Android Studio

1. Open this `AttendanceAssistant` folder in **Android Studio** (Ladybug / 2024.2+ with JDK 17).
2. Wait for Gradle Sync to finish.
3. Click **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
4. Copy `app/build/outputs/apk/debug/app-debug.apk` to your Android device and install.

## First-Time Setup on Android Device

1. Open **Attendance Assistant**.
2. In the **Permissions & Status** card, enable:
   - **Accessibility Service** (Settings → Accessibility → Attendance Assistant)
   - **Exact Alarm Permission** (Alarms & reminders)
   - **Battery Optimization Exemption** (Unrestricted)
3. Select your target attendance app, check-in time, and active days (Mon–Sun).
4. Tap **Test Run Now** to verify before turning on the Master schedule switch.
