import { constants } from 'node:fs'
import {
  access,
  copyFile,
  mkdir,
  readFile,
  readdir,
  writeFile,
} from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

if (process.env.TAURI_ENV_PLATFORM !== 'android') {
  process.exit(0)
}

const rootDir = resolve(import.meta.dirname, '..')
const coreSource = resolve(
  rootDir,
  'src-tauri',
  'sidecar',
  'verge-mihomo-aarch64-linux-android',
)
const appDir = resolve(rootDir, 'src-tauri', 'gen', 'android', 'app')
const coreDestination = resolve(
  appDir,
  'src',
  'main',
  'jniLibs',
  'arm64-v8a',
  'libverge_mihomo.so',
)
const manifestPath = resolve(appDir, 'src', 'main', 'AndroidManifest.xml')

await access(coreSource, constants.R_OK)
await mkdir(dirname(coreDestination), { recursive: true })
await copyFile(coreSource, coreDestination)

let manifest = await readFile(manifestPath, 'utf8')
if (!manifest.includes('android:extractNativeLibs')) {
  manifest = manifest.replace(
    '<application',
    '<application android:extractNativeLibs="true"',
  )
  await writeFile(manifestPath, manifest)
}

// Tauri omits gen/android from source control. Keep the native inset code
// beside the tracked app sources and reapply it after android init.
const javaDir = resolve(appDir, 'src', 'main', 'java')
const activities = (await readdir(javaDir, { recursive: true })).filter(
  (name) => name.split(/[\\/]/).at(-1) === 'MainActivity.kt',
)
if (activities.length !== 1) {
  throw new Error(
    `Expected one generated MainActivity.kt, found ${activities.length}`,
  )
}
const activityPath = resolve(javaDir, activities[0])
const activity = await readFile(activityPath, 'utf8')
const kotlinPackage = activity.match(
  /^package[ 	]+([A-Za-z_][\w.]*)[ 	]*$/m,
)?.[1]
if (!kotlinPackage)
  throw new Error('Android activity package declaration not found')

const template = await readFile(
  resolve(rootDir, 'src-tauri', 'android', 'RedClashSafeArea.kt'),
  'utf8',
)
await writeFile(
  resolve(dirname(activityPath), 'RedClashSafeArea.kt'),
  template.replace('__REDCLASH_ANDROID_PACKAGE__', kotlinPackage),
)

if (!/^\s*applyRedClashSafeArea\(\)[ 	]*$/m.test(activity)) {
  const onCreateSuper = /^([ 	]*)super\.onCreate\(savedInstanceState\)[ 	]*$/m
  if (!onCreateSuper.test(activity)) {
    throw new Error(
      'Android MainActivity.onCreate changed; apply safe-area hook after super.onCreate',
    )
  }
  await writeFile(
    activityPath,
    activity.replace(onCreateSuper, '$&\n$1applyRedClashSafeArea()'),
  )
}
