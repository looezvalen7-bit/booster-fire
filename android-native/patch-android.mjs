import fs from 'node:fs';
import path from 'node:path';

const androidRoot = path.resolve('android');
const javaPkgDir = path.join(androidRoot, 'app', 'src', 'main', 'java', 'com', 'boosterfire', 'app');
fs.mkdirSync(javaPkgDir, {recursive: true});

fs.copyFileSync(
  path.resolve('android-native', 'MainActivity.java'),
  path.join(javaPkgDir, 'MainActivity.java'),
);
fs.copyFileSync(
  path.resolve('android-native', 'ShizukuBridgePlugin.java'),
  path.join(javaPkgDir, 'ShizukuBridgePlugin.java'),
);

// 1. Ensure minSdkVersion >= 24 (required by dev.rikka.shizuku:api 13.1.5)
const variablesGradlePath = path.join(androidRoot, 'variables.gradle');
if (fs.existsSync(variablesGradlePath)) {
  let varsContent = fs.readFileSync(variablesGradlePath, 'utf8');
  varsContent = varsContent.replace(/minSdkVersion\s*=\s*\d+/, 'minSdkVersion = 24');
  fs.writeFileSync(variablesGradlePath, varsContent, 'utf8');
}

// 2. Add Shizuku API & Provider dependencies to android/app/build.gradle
const appBuildGradlePath = path.join(androidRoot, 'app', 'build.gradle');
if (fs.existsSync(appBuildGradlePath)) {
  let gradleContent = fs.readFileSync(appBuildGradlePath, 'utf8');
  if (!gradleContent.includes('dev.rikka.shizuku:api')) {
    gradleContent = gradleContent.replace(
      /dependencies\s*\{/,
      `dependencies {\n    implementation "dev.rikka.shizuku:api:13.1.5"\n    implementation "dev.rikka.shizuku:provider:13.1.5"`,
    );
    fs.writeFileSync(appBuildGradlePath, gradleContent, 'utf8');
  }
}

// 3. Patch AndroidManifest.xml with ShizukuProvider, queries, and API permission
const manifestPath = path.join(androidRoot, 'app', 'src', 'main', 'AndroidManifest.xml');
if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, 'utf8');

  if (!manifest.includes('moe.shizuku.manager.permission.API')) {
    manifest = manifest.replace(
      /<application/,
      `    <uses-permission android:name="moe.shizuku.manager.permission.API" />\n\n    <queries>\n        <package android:name="moe.shizuku.privileged.api" />\n    </queries>\n\n    <application`,
    );
  }

  if (!manifest.includes('rikka.shizuku.ShizukuProvider')) {
    manifest = manifest.replace(
      /<\/application>/,
      `        <provider\n            android:name="rikka.shizuku.ShizukuProvider"\n            android:authorities="\${applicationId}.shizuku"\n            android:enabled="true"\n            android:exported="true"\n            android:multiprocess="false"\n            android:permission="android.permission.INTERACT_ACROSS_USERS_FULL" />\n    </application>`,
    );
  }

  fs.writeFileSync(manifestPath, manifest, 'utf8');
}

// 4. Prepend Google's Maven Central mirror before mavenCentral() to prevent HTTP 429 rate-limit failures in CI
const gradleMirrorSnippet =
  'maven { url "https://maven-central.storage-download.googleapis.com/maven2/" }\n        mavenCentral()';

const gradleFilesToPatch = [
  path.join(androidRoot, 'build.gradle'),
  path.join(androidRoot, 'app', 'build.gradle'),
  path.join(androidRoot, 'capacitor-cordova-android-plugins', 'build.gradle'),
  path.resolve('node_modules', '@capacitor', 'android', 'capacitor', 'build.gradle'),
];

for (const gradleFile of gradleFilesToPatch) {
  if (fs.existsSync(gradleFile)) {
    let content = fs.readFileSync(gradleFile, 'utf8');
    if (
      content.includes('mavenCentral()') &&
      !content.includes('maven-central.storage-download.googleapis.com')
    ) {
      content = content.replace(/mavenCentral\(\)/g, gradleMirrorSnippet);
      fs.writeFileSync(gradleFile, content, 'utf8');
    }
  }
}

console.log('Patched Capacitor Android project with ShizukuBridgePlugin, Shizuku SDK 13.1.5, and Maven Central mirror.');
