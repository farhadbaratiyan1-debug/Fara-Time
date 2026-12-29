import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const metaPath = path.join(root, 'build-meta.json');
const meta = fs.existsSync(metaPath)
  ? JSON.parse(fs.readFileSync(metaPath, 'utf8'))
  : { appNameFa: 'فرا تایم', versionName: '1.0.0', versionCode: 1, themeColor: '#060b18' };

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, "\\'");
}

// 1. Update AndroidManifest.xml permissions & RTL flags
const manifestPath = path.join(root, 'android/app/src/main/AndroidManifest.xml');
if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, 'utf8');

  const permissions = [
    'android.permission.INTERNET',
    'android.permission.POST_NOTIFICATIONS',
    'android.permission.SCHEDULE_EXACT_ALARM',
    'android.permission.RECEIVE_BOOT_COMPLETED',
    'android.permission.VIBRATE',
    'android.permission.WAKE_LOCK',
  ];

  const missing = permissions.filter((p) => !manifest.includes(`name="${p}"`));
  if (missing.length > 0) {
    const tags = missing.map((p) => `    <uses-permission android:name="${p}" />`).join('\n');
    manifest = manifest.replace('</manifest>', `${tags}\n</manifest>`);
  }

  if (!manifest.includes('android:supportsRtl=')) {
    manifest = manifest.replace('<application', '<application\n        android:supportsRtl="true"');
  }
  if (!manifest.includes('android:usesCleartextTraffic=')) {
    manifest = manifest.replace('<application', '<application\n        android:usesCleartextTraffic="true"');
  }

  fs.writeFileSync(manifestPath, manifest, 'utf8');
  console.log('Patched AndroidManifest.xml');
}

// 2. Update versionCode & versionName in android/app/build.gradle
const gradlePath = path.join(root, 'android/app/build.gradle');
if (fs.existsSync(gradlePath)) {
  let gradle = fs.readFileSync(gradlePath, 'utf8');
  gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${Number(meta.versionCode) || 1}`);
  gradle = gradle.replace(/versionName\s+"[^"]*"/, `versionName "${meta.versionName || '1.0.0'}"`);
  fs.writeFileSync(gradlePath, gradle, 'utf8');
  console.log('Updated app version in build.gradle');
}

// 3. Update strings.xml with Persian app name
const stringsPath = path.join(root, 'android/app/src/main/res/values/strings.xml');
if (fs.existsSync(stringsPath)) {
  let xml = fs.readFileSync(stringsPath, 'utf8');
  const safeName = escapeXml(meta.appNameFa || 'فرا تایم');
  xml = xml.replace(/<string name="app_name">[^<]*<\/string>/, `<string name="app_name">${safeName}</string>`);
  xml = xml.replace(
    /<string name="title_activity_main">[^<]*<\/string>/,
    `<string name="title_activity_main">${safeName}</string>`
  );
  fs.writeFileSync(stringsPath, xml, 'utf8');
  console.log('Updated strings.xml');
}

// 4. Set dark background color to match splash screen (zero white flash)
const resValuesDir = path.join(root, 'android/app/src/main/res/values');
if (fs.existsSync(resValuesDir)) {
  const bgColor = meta.themeColor || '#060b18';
  const icBgPath = path.join(resValuesDir, 'ic_launcher_background.xml');
  fs.writeFileSync(
    icBgPath,
    `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${bgColor}</color>\n</resources>\n`,
    'utf8'
  );
  const stylesPath = path.join(resValuesDir, 'styles.xml');
  if (fs.existsSync(stylesPath)) {
    let styles = fs.readFileSync(stylesPath, 'utf8');
    if (!styles.includes('android:windowBackground')) {
      styles = styles.replace(
        '<style name="AppTheme.NoActionBarLaunch"',
        `<style name="AppTheme.NoActionBarLaunch"`
      );
      styles = styles.replace(
        /(<style name="AppTheme\.NoActionBarLaunch"[\s\S]*?>)/,
        `$1\n        <item name="android:windowBackground">@color/ic_launcher_background</item>`
      );
    }
    fs.writeFileSync(stylesPath, styles, 'utf8');
  }
}

// 5. Generate Android launcher & adaptive foreground icons from assets/icon.{png,jpg}
const iconCandidates = [
  path.join(root, 'assets/icon.png'),
  path.join(root, 'assets/icon.jpg'),
  path.join(root, 'assets/icon.jpeg'),
];
const iconSrc = iconCandidates.find((p) => fs.existsSync(p));
if (iconSrc) {
  const pyCode = `
import os, sys
from PIL import Image, ImageDraw

src_path = sys.argv[1]
res_dir = sys.argv[2]
bg_hex = sys.argv[3]

img = Image.open(src_path).convert('RGBA')
w, h = img.size
side = min(w, h)
img = img.crop(((w - side) // 2, (h - side) // 2, (w + side) // 2, (h + side) // 2))

densities = {
    'mdpi': (48, 108),
    'hdpi': (72, 162),
    'xhdpi': (96, 216),
    'xxhdpi': (144, 324),
    'xxxhdpi': (192, 432),
}

for d, (legacy_px, fg_px) in densities.items():
    out_dir = os.path.join(res_dir, f'mipmap-{d}')
    os.makedirs(out_dir, exist_ok=True)

    # Legacy square icon
    legacy = img.resize((legacy_px, legacy_px), Image.Resampling.LANCZOS)
    legacy.save(os.path.join(out_dir, 'ic_launcher.png'), 'PNG')

    # Legacy round icon
    mask = Image.new('L', (legacy_px, legacy_px), 0)
    draw = ImageDraw.Draw(mask)
    draw.ellipse((0, 0, legacy_px - 1, legacy_px - 1), fill=255)
    round_img = Image.new('RGBA', (legacy_px, legacy_px), (0, 0, 0, 0))
    round_img.paste(legacy, (0, 0), mask)
    round_img.save(os.path.join(out_dir, 'ic_launcher_round.png'), 'PNG')

    # Adaptive foreground icon (logo centered inside safe 66% zone)
    fg = Image.new('RGBA', (fg_px, fg_px), (0, 0, 0, 0))
    inner = int(fg_px * 0.68)
    resized = img.resize((inner, inner), Image.Resampling.LANCZOS)
    offset = (fg_px - inner) // 2
    fg.paste(resized, (offset, offset), resized)
    fg.save(os.path.join(out_dir, 'ic_launcher_foreground.png'), 'PNG')

print('Generated launcher icons for all densities')
`;
  try {
    execFileSync('python3', ['-c', pyCode, iconSrc, path.join(root, 'android/app/src/main/res'), meta.themeColor || '#060b18'], {
      stdio: 'inherit',
    });
  } catch (err) {
    console.warn('Icon generation skipped:', err.message);
  }
} else {
  console.warn('No assets/icon file found; keeping default Capacitor icon.');
}
