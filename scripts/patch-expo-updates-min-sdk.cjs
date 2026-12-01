const fs = require("node:fs");
const path = require("node:path");

const packagePath = require.resolve("expo-updates/package.json");
const gradlePath = path.join(path.dirname(packagePath), "android", "build.gradle");
let source = fs.readFileSync(gradlePath, "utf8");

if (!source.includes("ndkVersion rootProject.ext.ndkVersion")) {
  source = source.replace(
    "android {\n",
    "android {\n  ndkVersion rootProject.ext.ndkVersion\n",
  );
}

const defaultConfigAnchor = "  defaultConfig {\n    versionCode 31";
if (!source.includes("minSdkVersion rootProject.ext.minSdkVersion")) {
  if (!source.includes(defaultConfigAnchor)) {
    throw new Error("expo-updates Android Gradle configuration changed; review its minimum SDK before building.");
  }
  source = source.replace(
    defaultConfigAnchor,
    "  defaultConfig {\n    minSdkVersion rootProject.ext.minSdkVersion\n    versionCode 31",
  );
}

const cmakeAnchor = `        arguments "-DANDROID_STL=c++_shared",
          "-DANDROID_SUPPORT_FLEXIBLE_PAGE_SIZES=ON"`;
if (!source.includes('"-DCMAKE_SYSTEM_VERSION=24"')) {
  if (!source.includes(cmakeAnchor)) {
    throw new Error("expo-updates CMake arguments changed; review the Android platform passed to CMake.");
  }
  source = source.replace(
    cmakeAnchor,
    `        arguments "-DANDROID_STL=c++_shared",
          "-DANDROID_SUPPORT_FLEXIBLE_PAGE_SIZES=ON",
          "-DANDROID_PLATFORM=android-24",
          "-DCMAKE_SYSTEM_VERSION=24"`,
  );
}

// ponytail: expo-updates otherwise selects the older side-by-side NDK and CMake API 22; align its native build with the app's API 24 / NDK 27.1.
fs.writeFileSync(gradlePath, source);