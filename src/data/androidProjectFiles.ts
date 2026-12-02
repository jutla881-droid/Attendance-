import settingsGradleRaw from '../../android/settings.gradle.kts?raw';
import rootBuildGradleRaw from '../../android/build.gradle.kts?raw';
import gradlePropertiesRaw from '../../android/gradle.properties?raw';
import appBuildGradleRaw from '../../android/app/build.gradle.kts?raw';
import manifestRaw from '../../android/app/src/main/AndroidManifest.xml?raw';
import accessibilityConfigRaw from '../../android/app/src/main/res/xml/accessibility_service_config.xml?raw';
import stringsXmlRaw from '../../android/app/src/main/res/values/strings.xml?raw';
import themesXmlRaw from '../../android/app/src/main/res/values/themes.xml?raw';
import dataExtractionRulesRaw from '../../android/app/src/main/res/xml/data_extraction_rules.xml?raw';
import appClassRaw from '../../android/app/src/main/java/com/attendanceassistant/app/AttendanceAssistantApp.kt?raw';
import mainActivityRaw from '../../android/app/src/main/java/com/attendanceassistant/app/MainActivity.kt?raw';
import logEntityRaw from '../../android/app/src/main/java/com/attendanceassistant/app/data/db/ActivityLogEntity.kt?raw';
import logDaoRaw from '../../android/app/src/main/java/com/attendanceassistant/app/data/db/ActivityLogDao.kt?raw';
import appDatabaseRaw from '../../android/app/src/main/java/com/attendanceassistant/app/data/db/AppDatabase.kt?raw';
import securePrefsRaw from '../../android/app/src/main/java/com/attendanceassistant/app/data/prefs/SecurePreferencesStore.kt?raw';
import permissionCheckerRaw from '../../android/app/src/main/java/com/attendanceassistant/app/permissions/PermissionStatusChecker.kt?raw';
import notificationHelperRaw from '../../android/app/src/main/java/com/attendanceassistant/app/notifications/NotificationHelper.kt?raw';
import coordinatorRaw from '../../android/app/src/main/java/com/attendanceassistant/app/automation/AutomationCoordinator.kt?raw';
import alarmSchedulerRaw from '../../android/app/src/main/java/com/attendanceassistant/app/automation/AttendanceAlarmScheduler.kt?raw';
import alarmReceiverRaw from '../../android/app/src/main/java/com/attendanceassistant/app/automation/AttendanceAlarmReceiver.kt?raw';
import bootReceiverRaw from '../../android/app/src/main/java/com/attendanceassistant/app/automation/BootCompletedReceiver.kt?raw';
import accessibilityServiceRaw from '../../android/app/src/main/java/com/attendanceassistant/app/automation/AttendanceAccessibilityService.kt?raw';
import themeKtRaw from '../../android/app/src/main/java/com/attendanceassistant/app/ui/theme/Theme.kt?raw';
import mainViewModelRaw from '../../android/app/src/main/java/com/attendanceassistant/app/ui/MainViewModel.kt?raw';
import setupScreenRaw from '../../android/app/src/main/java/com/attendanceassistant/app/ui/screens/SetupScheduleScreen.kt?raw';
import logScreenRaw from '../../android/app/src/main/java/com/attendanceassistant/app/ui/screens/ActivityLogScreen.kt?raw';
import icLauncherRaw from '../../android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml?raw';
import icLauncherRoundRaw from '../../android/app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml?raw';
import icLauncherBgRaw from '../../android/app/src/main/res/drawable/ic_launcher_background.xml?raw';
import icLauncherFgRaw from '../../android/app/src/main/res/drawable/ic_launcher_foreground.xml?raw';
import proguardRaw from '../../android/app/proguard-rules.pro?raw';
import gradleWrapperPropsRaw from '../../android/gradle/wrapper/gradle-wrapper.properties?raw';
import buildApkWorkflowRaw from '../../android/.github/workflows/build-apk.yml?raw';
import readmeRaw from '../../android/README.md?raw';

import { AndroidProjectFile, InstalledApp } from '../types/attendance';

export const ANDROID_PROJECT_FILES: AndroidProjectFile[] = [
  {
    path: 'app/src/main/AndroidManifest.xml',
    name: 'AndroidManifest.xml',
    folder: 'Manifest & XML',
    language: 'xml',
    summary: 'Declares exact alarm, battery exemption, boot, notification permissions, AccessibilityService, and BroadcastReceivers.',
    content: manifestRaw,
  },
  {
    path: 'app/src/main/res/xml/accessibility_service_config.xml',
    name: 'accessibility_service_config.xml',
    folder: 'Manifest & XML',
    language: 'xml',
    summary: 'Configures window event filtering, interactive window retrieval, and content inspection flags.',
    content: accessibilityConfigRaw,
  },
  {
    path: 'app/src/main/res/values/strings.xml',
    name: 'strings.xml',
    folder: 'Manifest & XML',
    language: 'xml',
    summary: 'Application name, Accessibility Service display label, and clear user-facing disclosure.',
    content: stringsXmlRaw,
  },
  {
    path: 'app/src/main/res/values/themes.xml',
    name: 'themes.xml',
    folder: 'Manifest & XML',
    language: 'xml',
    summary: 'Base Android window theme for Compose edge-to-edge rendering.',
    content: themesXmlRaw,
  },
  {
    path: 'app/src/main/res/xml/data_extraction_rules.xml',
    name: 'data_extraction_rules.xml',
    folder: 'Manifest & XML',
    language: 'xml',
    summary: 'Excludes EncryptedSharedPreferences and local Room database from cloud backups.',
    content: dataExtractionRulesRaw,
  },
  {
    path: 'app/src/main/java/com/attendanceassistant/app/automation/AttendanceAccessibilityService.kt',
    name: 'AttendanceAccessibilityService.kt',
    folder: 'Automation Engine',
    language: 'kotlin',
    summary: 'Traverses target app UI nodes, injects credentials via ACTION_SET_TEXT, clicks attendance buttons, and halts on lock/OTP/biometrics.',
    content: accessibilityServiceRaw,
  },
  {
    path: 'app/src/main/java/com/attendanceassistant/app/automation/AutomationCoordinator.kt',
    name: 'AutomationCoordinator.kt',
    folder: 'Automation Engine',
    language: 'kotlin',
    summary: 'Manages active run sessions, Keyguard lock checks, 15-second timeout watchdog, notifications, and Room logging.',
    content: coordinatorRaw,
  },
  {
    path: 'app/src/main/java/com/attendanceassistant/app/automation/AttendanceAlarmScheduler.kt',
    name: 'AttendanceAlarmScheduler.kt',
    folder: 'Automation Engine',
    language: 'kotlin',
    summary: 'Schedules next active Mon–Sun occurrence via AlarmManager.setExactAndAllowWhileIdle.',
    content: alarmSchedulerRaw,
  },
  {
    path: 'app/src/main/java/com/attendanceassistant/app/automation/AttendanceAlarmReceiver.kt',
    name: 'AttendanceAlarmReceiver.kt',
    folder: 'Automation Engine',
    language: 'kotlin',
    summary: 'Acquires brief partial WakeLock on exact alarm trigger, launches target app, and reschedules next day.',
    content: alarmReceiverRaw,
  },
  {
    path: 'app/src/main/java/com/attendanceassistant/app/automation/BootCompletedReceiver.kt',
    name: 'BootCompletedReceiver.kt',
    folder: 'Automation Engine',
    language: 'kotlin',
    summary: 'Restores exact alarms after device reboot, timezone change, or exact-alarm permission grant.',
    content: bootReceiverRaw,
  },
  {
    path: 'app/src/main/java/com/attendanceassistant/app/data/prefs/SecurePreferencesStore.kt',
    name: 'SecurePreferencesStore.kt',
    folder: 'Data & Security',
    language: 'kotlin',
    summary: 'Encrypts optional credentials and schedule config using Android Keystore AES256-GCM EncryptedSharedPreferences.',
    content: securePrefsRaw,
  },
  {
    path: 'app/src/main/java/com/attendanceassistant/app/permissions/PermissionStatusChecker.kt',
    name: 'PermissionStatusChecker.kt',
    folder: 'Data & Security',
    language: 'kotlin',
    summary: 'Checks Accessibility, Exact Alarm, and Battery Optimization status and builds exact Settings Intents.',
    content: permissionCheckerRaw,
  },
  {
    path: 'app/src/main/java/com/attendanceassistant/app/notifications/NotificationHelper.kt',
    name: 'NotificationHelper.kt',
    folder: 'Data & Security',
    language: 'kotlin',
    summary: 'Creates IMPORTANCE_HIGH manual-action alert channel with tap-to-open target app PendingIntent.',
    content: notificationHelperRaw,
  },
  {
    path: 'app/src/main/java/com/attendanceassistant/app/data/db/ActivityLogEntity.kt',
    name: 'ActivityLogEntity.kt',
    folder: 'Data & Security',
    language: 'kotlin',
    summary: 'Room entity storing run timestamp, target package, trigger source, status enum, and reason.',
    content: logEntityRaw,
  },
  {
    path: 'app/src/main/java/com/attendanceassistant/app/data/db/ActivityLogDao.kt',
    name: 'ActivityLogDao.kt',
    folder: 'Data & Security',
    language: 'kotlin',
    summary: 'Room DAO exposing reactive Flow queries for Activity Log UI and insert/clear operations.',
    content: logDaoRaw,
  },
  {
    path: 'app/src/main/java/com/attendanceassistant/app/data/db/AppDatabase.kt',
    name: 'AppDatabase.kt',
    folder: 'Data & Security',
    language: 'kotlin',
    summary: 'Thread-safe Room database singleton with enum TypeConverters.',
    content: appDatabaseRaw,
  },
  {
    path: 'app/src/main/java/com/attendanceassistant/app/MainActivity.kt',
    name: 'MainActivity.kt',
    folder: 'Jetpack Compose UI',
    language: 'kotlin',
    summary: 'Edge-to-edge Material 3 Scaffold with NavigationBar, ON_RESUME permission refresh, and Android 13 notification request.',
    content: mainActivityRaw,
  },
  {
    path: 'app/src/main/java/com/attendanceassistant/app/AttendanceAssistantApp.kt',
    name: 'AttendanceAssistantApp.kt',
    folder: 'Jetpack Compose UI',
    language: 'kotlin',
    summary: 'Application subclass initializing Room database, SecurePreferencesStore, and notification channels.',
    content: appClassRaw,
  },
  {
    path: 'app/src/main/java/com/attendanceassistant/app/ui/MainViewModel.kt',
    name: 'MainViewModel.kt',
    folder: 'Jetpack Compose UI',
    language: 'kotlin',
    summary: 'Holds StateFlows for schedule config, installed apps list, permission state, and Room activity logs.',
    content: mainViewModelRaw,
  },
  {
    path: 'app/src/main/java/com/attendanceassistant/app/ui/screens/SetupScheduleScreen.kt',
    name: 'SetupScheduleScreen.kt',
    folder: 'Jetpack Compose UI',
    language: 'kotlin',
    summary: 'Material 3 setup screen with Master Switch, Permissions Card, App Picker, TimePicker, Mon–Sun chips, credentials, and Test Run Now.',
    content: setupScreenRaw,
  },
  {
    path: 'app/src/main/java/com/attendanceassistant/app/ui/screens/ActivityLogScreen.kt',
    name: 'ActivityLogScreen.kt',
    folder: 'Jetpack Compose UI',
    language: 'kotlin',
    summary: 'Material 3 Activity Log tab with status filter chips, clear confirmation dialog, and timestamped cards.',
    content: logScreenRaw,
  },
  {
    path: 'app/src/main/java/com/attendanceassistant/app/ui/theme/Theme.kt',
    name: 'Theme.kt',
    folder: 'Jetpack Compose UI',
    language: 'kotlin',
    summary: 'Material 3 dynamic color (Android 12+) and tonal light/dark color scheme.',
    content: themeKtRaw,
  },
  {
    path: 'app/build.gradle.kts',
    name: 'app/build.gradle.kts',
    folder: 'Gradle',
    language: 'gradle',
    summary: 'App module Gradle config with Compose BOM, Material 3, Room KSP, and Security-Crypto.',
    content: appBuildGradleRaw,
  },
  {
    path: 'build.gradle.kts',
    name: 'build.gradle.kts',
    folder: 'Gradle',
    language: 'gradle',
    summary: 'Root project Gradle plugin versions (AGP 8.7.2, Kotlin 2.0.21, Compose Compiler, KSP).',
    content: rootBuildGradleRaw,
  },
  {
    path: 'settings.gradle.kts',
    name: 'settings.gradle.kts',
    folder: 'Gradle',
    language: 'gradle',
    summary: 'Gradle repositories and root project module declaration.',
    content: settingsGradleRaw,
  },
  {
    path: 'gradle.properties',
    name: 'gradle.properties',
    folder: 'Gradle',
    language: 'properties',
    summary: 'JVM heap and AndroidX build flags.',
    content: gradlePropertiesRaw,
  },
  {
    path: 'gradle/wrapper/gradle-wrapper.properties',
    name: 'gradle-wrapper.properties',
    folder: 'Gradle',
    language: 'properties',
    summary: 'Pins Gradle 8.9 distribution for AGP 8.7.2 compatibility.',
    content: gradleWrapperPropsRaw,
  },
  {
    path: 'app/proguard-rules.pro',
    name: 'proguard-rules.pro',
    folder: 'Gradle',
    language: 'properties',
    summary: 'ProGuard keep rules for Room entities and automation receivers.',
    content: proguardRaw,
  },
  {
    path: '.github/workflows/build-apk.yml',
    name: 'build-apk.yml',
    folder: 'Gradle',
    language: 'yaml',
    summary: 'GitHub Actions workflow that builds and exports an installable app-debug.apk in the cloud.',
    content: buildApkWorkflowRaw,
  },
  {
    path: 'README.md',
    name: 'README.md',
    folder: 'Gradle',
    language: 'markdown',
    summary: 'Step-by-step instructions to build an installable APK via GitHub Actions or Android Studio.',
    content: readmeRaw,
  },
  {
    path: 'app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml',
    name: 'ic_launcher.xml',
    folder: 'Manifest & XML',
    language: 'xml',
    summary: 'Adaptive app launcher icon resource.',
    content: icLauncherRaw,
  },
  {
    path: 'app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml',
    name: 'ic_launcher_round.xml',
    folder: 'Manifest & XML',
    language: 'xml',
    summary: 'Adaptive round app launcher icon resource.',
    content: icLauncherRoundRaw,
  },
  {
    path: 'app/src/main/res/drawable/ic_launcher_background.xml',
    name: 'ic_launcher_background.xml',
    folder: 'Manifest & XML',
    language: 'xml',
    summary: 'Adaptive launcher icon background vector.',
    content: icLauncherBgRaw,
  },
  {
    path: 'app/src/main/res/drawable/ic_launcher_foreground.xml',
    name: 'ic_launcher_foreground.xml',
    folder: 'Manifest & XML',
    language: 'xml',
    summary: 'Adaptive launcher icon foreground vector.',
    content: icLauncherFgRaw,
  },
];

export const SAMPLE_INSTALLED_APPS: InstalledApp[] = [
  {
    packageName: 'com.zoho.people',
    label: 'Zoho People',
    category: 'HR & Attendance',
    accentColor: '#0F766E',
  },
  {
    packageName: 'com.keka.hr',
    label: 'Keka HR',
    category: 'Workforce Management',
    accentColor: '#1D4ED8',
  },
  {
    packageName: 'com.greytip.ess',
    label: 'greytHR',
    category: 'Employee Self Service',
    accentColor: '#0369A1',
  },
  {
    packageName: 'com.darwinbox.mobile',
    label: 'Darwinbox',
    category: 'Enterprise HR',
    accentColor: '#4338CA',
  },
  {
    packageName: 'com.workday.workdroidapp',
    label: 'Workday',
    category: 'Time & Attendance',
    accentColor: '#B45309',
  },
  {
    packageName: 'com.bamboohr.android',
    label: 'BambooHR',
    category: 'HR Portal',
    accentColor: '#15803D',
  },
];
