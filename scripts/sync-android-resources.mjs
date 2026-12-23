import { cpSync, readFileSync, writeFileSync } from "node:fs";

const source = new URL("../src-tauri/icons/android/", import.meta.url);
const destination = new URL("../src-tauri/gen/android/app/src/main/res/", import.meta.url);

// AI Agent Manager by DigiSub Hub: the Android launcher label is always "AI Agent Manager"
// and no values-zh resources are generated.
const appLabel = "AI Agent Manager";

cpSync(source, destination, { recursive: true });

const stringsPath = new URL("values/strings.xml", destination);
const strings = readFileSync(stringsPath, "utf8");
const defaultStrings = strings.replace(
  /(<string name="(?:app_name|main_activity_title)">)[^<]*(<\/string>)/g,
  (_match, openingTag, closingTag) => `${openingTag}"${appLabel}"${closingTag}`,
);
if (defaultStrings !== strings) {
  writeFileSync(stringsPath, defaultStrings);
}
