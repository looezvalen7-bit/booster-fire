const fs = require('fs');
const path = require('path');

const pkgPath = path.join(__dirname, '..', 'package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
const electronPkgPath = path.join(__dirname, '..', 'node_modules', 'electron', 'package.json');

let electronVersion = '33.2.1';
if (fs.existsSync(electronPkgPath)) {
  const electronPkg = JSON.parse(fs.readFileSync(electronPkgPath, 'utf8'));
  if (electronPkg.version) {
    electronVersion = electronPkg.version;
  }
}

pkg.name = 'boosterfire-pc';
pkg.productName = 'BoosterFire PC';
pkg.version = '2.0.0';
pkg.description = 'Optimizador de PC Windows con BoosterFire y OptiRig (10 paginas)';
pkg.author = 'BoosterFire';
pkg.main = 'pc-desktop/main.cjs';

// Keep only electron in devDependencies so electron-builder bundles zero unused node_modules
pkg.dependencies = {};
pkg.devDependencies = {
  electron: electronVersion,
};

pkg.build = {
  appId: 'com.boosterfire.pc',
  productName: 'BoosterFire PC',
  electronVersion,
  asar: true,
  directories: {
    output: 'release-pc',
  },
  files: [
    'dist/**/*',
    'pc-desktop/main.cjs',
    'pc-desktop/preload.cjs',
    'public/pwa-512x512.png',
    'package.json',
    '!node_modules/**/*',
  ],
  win: {
    target: [
      {
        target: 'portable',
        arch: ['x64'],
      },
    ],
    icon: 'public/pwa-512x512.png',
    artifactName: 'BoosterFire-PC.exe',
  },
  portable: {
    artifactName: 'BoosterFire-PC.exe',
  },
};

fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2), 'utf8');
console.log(`Prepared package.json for BoosterFire-PC.exe (Electron ${electronVersion}).`);
