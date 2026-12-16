import {Platform} from '../types/optimizer';

export interface KnownGameShortcut {
  name: string;
  platform: Platform;
  identifier: string;
  genre: string;
}

export const KNOWN_GAME_EXECUTABLES: KnownGameShortcut[] = [
  {name: 'Roblox', platform: 'pc', identifier: 'RobloxPlayerBeta.exe', genre: 'Sandbox'},
  {name: 'GTA V', platform: 'pc', identifier: 'GTA5.exe', genre: 'Mundo abierto'},
  {name: 'Call of Duty: Warzone', platform: 'pc', identifier: 'cod.exe', genre: 'Battle Royale'},
  {name: 'League of Legends', platform: 'pc', identifier: 'League of Legends.exe', genre: 'MOBA'},
  {name: 'Apex Legends', platform: 'pc', identifier: 'r5apex.exe', genre: 'Battle Royale'},
  {name: 'Rocket League', platform: 'pc', identifier: 'RocketLeague.exe', genre: 'Deportes'},
  {name: 'EA Sports FC 25', platform: 'pc', identifier: 'FC25.exe', genre: 'Deportes'},
  {name: 'Counter-Strike 1.6', platform: 'pc', identifier: 'hl.exe', genre: 'Shooter'},
  {name: 'Left 4 Dead 2', platform: 'pc', identifier: 'left4dead2.exe', genre: 'Shooter'},
  {name: 'Elden Ring', platform: 'pc', identifier: 'eldenring.exe', genre: 'Action RPG'},
  {name: 'Cyberpunk 2077', platform: 'pc', identifier: 'Cyberpunk2077.exe', genre: 'Action RPG'},
  {name: 'Terraria', platform: 'pc', identifier: 'Terraria.exe', genre: 'Sandbox'},
  {name: 'Roblox Mobile', platform: 'mobile', identifier: 'com.roblox.client', genre: 'Sandbox'},
  {name: 'Brawl Stars', platform: 'mobile', identifier: 'com.supercell.brawlstars', genre: 'Acción'},
  {name: 'Clash Royale', platform: 'mobile', identifier: 'com.supercell.clashroyale', genre: 'Estrategia'},
  {name: 'Blood Strike', platform: 'mobile', identifier: 'com.netease.newspike', genre: 'Battle Royale'},
  {name: 'Stumble Guys', platform: 'mobile', identifier: 'com.kitkagames.fallbuddies', genre: 'Party'},
  {name: 'eFootball', platform: 'mobile', identifier: 'jp.konami.pesam', genre: 'Deportes'},
  {name: 'Arena Breakout', platform: 'mobile', identifier: 'com.proximabeta.mf.uamo', genre: 'Shooter'},
  {name: 'Minecraft Bedrock', platform: 'mobile', identifier: 'com.mojang.minecraftpe', genre: 'Sandbox'},
];

export function parseExecutableFile(fileName: string): {
  identifier: string;
  suggestedName: string;
  platform: Platform;
} {
  const lower = fileName.toLowerCase();
  const isApk = lower.endsWith('.apk');
  const platform: Platform = isApk ? 'mobile' : 'pc';

  let identifier = fileName;
  if (lower.endsWith('.lnk')) {
    identifier = `${fileName.slice(0, -4)}.exe`;
  }

  const baseName = fileName
    .replace(/\.(exe|lnk|bat|apk)$/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\b(win64|shipping|client|beta|player)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  return {
    identifier,
    suggestedName: baseName || fileName,
    platform,
  };
}

export interface FolderExecutableCandidate {
  fileName: string;
  relativePath: string; // relative inside chosen folder, e.g. Binaries\Win64\Game.exe
  platform: Platform;
  sizeBytes: number;
}

export interface FolderScanResult {
  folderName: string;
  suggestedGameName: string;
  candidates: FolderExecutableCandidate[];
  bestCandidate: FolderExecutableCandidate | null;
}

const IGNORED_EXE_PATTERNS =
  /(unins|setup|redist|vcredist|dxsetup|crash|reporter|ue4prereq|ueprereq|easyanticheat_setup|battleye|uninstall|dotnet|webview)/i;

export function scanGameFolderFiles(files: FileList): FolderScanResult {
  const fileArray = Array.from(files);
  const firstRel = fileArray[0]?.webkitRelativePath || '';
  const folderName = firstRel.includes('/') ? firstRel.split('/')[0] : 'Carpeta seleccionada';

  const candidates: FolderExecutableCandidate[] = [];

  for (const file of fileArray) {
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.exe') && !lower.endsWith('.apk')) continue;

    const rel = file.webkitRelativePath || file.name;
    const strippedRel = rel.includes('/') ? rel.split('/').slice(1).join('\\') : file.name;

    candidates.push({
      fileName: file.name,
      relativePath: strippedRel,
      platform: lower.endsWith('.apk') ? 'mobile' : 'pc',
      sizeBytes: file.size,
    });
  }

  candidates.sort((a, b) => {
    const aIgnored = IGNORED_EXE_PATTERNS.test(a.fileName) ? 1 : 0;
    const bIgnored = IGNORED_EXE_PATTERNS.test(b.fileName) ? 1 : 0;
    if (aIgnored !== bIgnored) return aIgnored - bIgnored;

    // Prefer executables closer to root and larger binary size
    const aDepth = a.relativePath.split('\\').length;
    const bDepth = b.relativePath.split('\\').length;
    if (aDepth !== bDepth) return aDepth - bDepth;
    return b.sizeBytes - a.sizeBytes;
  });

  const bestCandidate = candidates[0] || null;
  const cleanFolderTitle = folderName
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return {
    folderName,
    suggestedGameName:
      cleanFolderTitle ||
      (bestCandidate ? parseExecutableFile(bestCandidate.fileName).suggestedName : 'Mi juego'),
    candidates: candidates.slice(0, 12),
    bestCandidate,
  };
}
