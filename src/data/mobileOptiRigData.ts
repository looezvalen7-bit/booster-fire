import {MobileOptiRigOption, MobileOptiRigState} from '../types/optimizer';

export interface MobileOptiRigPageMeta {
  page: number;
  shortTitle: string;
  title: string;
  subtitle: string;
}

export const MOBILE_OPTIRIG_PAGES: MobileOptiRigPageMeta[] = [
  {
    page: 1,
    shortTitle: 'Sistema',
    title: '1. Ajustes de Android',
    subtitle: 'Desactiva efectos pesados, animaciones y procesos del sistema que consumen RAM.',
  },
  {
    page: 2,
    shortTitle: 'Basura',
    title: '2. Archivos basura y caché',
    subtitle: 'Borra cachés ocultas, miniaturas, logs y temporales del sistema.',
  },
  {
    page: 3,
    shortTitle: 'Apps',
    title: '3. Borrar apps secundarias',
    subtitle: 'Desinstala apps preinstaladas o secundarias que roban RAM y espacio.',
  },
  {
    page: 4,
    shortTitle: 'Espacio',
    title: '4. Almacenamiento + Lista libre',
    subtitle: 'Recupera GB libres y agrega carpetas o archivos específicos para borrar.',
  },
  {
    page: 5,
    shortTitle: '2do Plano',
    title: '5. Congelar 2do plano',
    subtitle: 'Bloquea para siempre el auto-inicio y la ejecución oculta de apps pesadas.',
  },
  {
    page: 6,
    shortTitle: 'Red/Ping',
    title: '6. Red, Wi-Fi y DNS Gaming',
    subtitle: 'Reduce el ping y evita microcortes en juegos online.',
  },
  {
    page: 7,
    shortTitle: 'CPU/RAM',
    title: '7. RAM +2 GB y CPU',
    subtitle: 'Purga la memoria RAM ocupada y activa rendimiento sostenido.',
  },
  {
    page: 8,
    shortTitle: '200 FPS',
    title: '8. Gráficos y fluidez 200 FPS',
    subtitle: 'Desbloquea los Hz máximos y optimiza juegos con calidad aceptable y máxima fluidez.',
  },
  {
    page: 9,
    shortTitle: 'Privacidad',
    title: '9. Telemetría y anuncios',
    subtitle: 'Apaga rastreadores, diagnóstico en segundo plano y anuncios del sistema.',
  },
  {
    page: 10,
    shortTitle: 'Aplicar',
    title: '10. Resumen y Aplicar Todo',
    subtitle: 'Revisá lo seleccionado, aplicá todo directo en Android o restaurá de fábrica.',
  },
];

export const MOBILE_OPTIRIG_OPTIONS: MobileOptiRigOption[] = [
  // Página 1: Ajustes de Android
  {
    id: 'm1_animations_zero',
    page: 1,
    title: 'Quitar animaciones del sistema (0x)',
    detail: 'Hace que abrir apps, cambiar pantallas y volver al juego sea instantáneo.',
    ramMb: 120,
    risk: 'seguro',
    recommended: true,
  },
  {
    id: 'm1_disable_blurs',
    page: 1,
    title: 'Desactivar desenfoques de GPU (Window Blur)',
    detail: 'Quita el desenfoque gaussiano pesado de la interfaz para ahorrar GPU y bajar calor.',
    ramMb: 140,
    risk: 'seguro',
    recommended: true,
  },
  {
    id: 'm1_cached_freezer',
    page: 1,
    title: 'Activar congelador de apps en caché',
    detail: 'Congela automáticamente las apps que quedan abiertas para que no gasten CPU ni RAM.',
    ramMb: 350,
    risk: 'seguro',
    recommended: true,
  },
  {
    id: 'm1_wifi_bt_scan_off',
    page: 1,
    title: 'Apagar búsqueda continua de Wi-Fi y Bluetooth',
    detail: 'Evita que Android escanee redes y dispositivos en segundo plano todo el día.',
    ramMb: 90,
    risk: 'seguro',
    recommended: true,
  },
  {
    id: 'm1_haptics_sounds_off',
    page: 1,
    title: 'Desactivar vibración y sonidos del sistema al tocar',
    detail: 'Reduce latencia táctil y consumo eléctrico en cada toque.',
    ramMb: 30,
    risk: 'seguro',
    recommended: false,
  },

  // Página 2: Archivos basura y caché
  {
    id: 'm2_trim_caches',
    page: 2,
    title: 'Vaciar caché global de todas las apps',
    detail: 'Ejecuta pm trim-caches para limpiar cientos de MB o GB de caché acumulada.',
    diskMb: 1400,
    risk: 'seguro',
    recommended: true,
  },
  {
    id: 'm2_sdcard_app_caches',
    page: 2,
    title: 'Limpiar carpetas caché en Android/data',
    detail: 'Elimina carpetas cache y code_cache residuales en almacenamiento interno.',
    diskMb: 650,
    risk: 'seguro',
    recommended: true,
  },
  {
    id: 'm2_thumbnails',
    page: 2,
    title: 'Borrar miniaturas ocultas de galería (.thumbnails)',
    detail: 'Borra archivos pesados de previsualización (no borra tus fotos reales).',
    diskMb: 480,
    risk: 'seguro',
    recommended: true,
  },
  {
    id: 'm2_logcat_dumps',
    page: 2,
    title: 'Limpiar registros internos del sistema (Logcat)',
    detail: 'Vacía buffers de diagnóstico y archivos .log temporales.',
    diskMb: 120,
    ramMb: 60,
    risk: 'seguro',
    recommended: true,
  },
  {
    id: 'm2_download_tmp',
    page: 2,
    title: 'Borrar temporales .tmp y .bak en Descargas',
    detail: 'Limpia descargas incompletas y archivos basura en /sdcard/Download.',
    diskMb: 220,
    risk: 'seguro',
    recommended: true,
  },

  // Página 3: Borrar apps secundarias (Debloater Android)
  {
    id: 'm3_fb_bloat',
    page: 3,
    title: 'Quitar Facebook Services / AppManager / Installer',
    detail: 'Elimina servicios preinstalados ocultos de Meta que corren siempre en 2do plano.',
    ramMb: 260,
    diskMb: 180,
    risk: 'seguro',
    recommended: true,
  },
  {
    id: 'm3_digital_wellbeing',
    page: 3,
    title: 'Quitar Bienestar Digital (Digital Wellbeing)',
    detail: 'Deja de registrar estadísticas constantes de uso que consumen RAM y batería.',
    ramMb: 140,
    diskMb: 75,
    risk: 'seguro',
    recommended: true,
  },
  {
    id: 'm3_google_tv_meet',
    page: 3,
    title: 'Quitar Google TV / Películas y Google Meet',
    detail: 'Desinstala apps multimedia secundarias preinstaladas para el usuario actual.',
    ramMb: 160,
    diskMb: 240,
    risk: 'seguro',
    recommended: false,
  },
  {
    id: 'm3_oem_ads',
    page: 3,
    title: 'Quitar publicidad y analytics del fabricante (MSA / Bixby / Daemon)',
    detail: 'Elimina anuncios integrados en Xiaomi/MIUI/HyperOS y servicios Bixby/AR en Samsung.',
    ramMb: 280,
    diskMb: 210,
    risk: 'moderado',
    recommended: true,
  },
  {
    id: 'm3_android_auto',
    page: 3,
    title: 'Quitar Android Auto y Servicios de Impresión',
    detail: 'Libera memoria de servicios de auto e impresoras si no los usás.',
    ramMb: 110,
    diskMb: 130,
    risk: 'seguro',
    recommended: false,
  },
  {
    id: 'm3_youtube_music',
    page: 3,
    title: 'Quitar YouTube Music preinstalado',
    detail: 'Desinstala la app secundaria YouTube Music (podés reinstalarla desde Play Store).',
    ramMb: 120,
    diskMb: 140,
    risk: 'seguro',
    recommended: false,
  },

  // Página 4: Almacenamiento + Lista libre
  {
    id: 'm4_empty_dirs',
    page: 4,
    title: 'Eliminar carpetas vacías en almacenamiento',
    detail: 'Borra carpetas vacías dejadas por apps desinstaladas en /sdcard.',
    diskMb: 50,
    risk: 'seguro',
    recommended: true,
  },
  {
    id: 'm4_old_apks',
    page: 4,
    title: 'Borrar instaladores .apk viejos en Descargas',
    detail: 'Elimina archivos .apk ya instalados guardados en /sdcard/Download.',
    diskMb: 550,
    risk: 'moderado',
    recommended: false,
  },
  {
    id: 'm4_whatsapp_temp',
    page: 4,
    title: 'Limpiar caché y estados temporales de WhatsApp',
    detail: 'Limpia archivos temporales de .Statuses y cachés internas sin tocar tus chats.',
    diskMb: 380,
    risk: 'seguro',
    recommended: true,
  },
  {
    id: 'm4_telegram_cache',
    page: 4,
    title: 'Limpiar caché temporal de Telegram',
    detail: 'Elimina videos y fotos cacheadas de canales en /sdcard/Android/data/org.telegram.messenger/cache.',
    diskMb: 620,
    risk: 'seguro',
    recommended: true,
  },

  // Página 5: Congelar 2do plano para siempre
  {
    id: 'm5_block_bg_forever',
    page: 5,
    title: 'Bloquear 2do plano permanentemente en apps de usuario',
    detail: 'Aplica RUN_IN_BACKGROUND ignore y RUN_ANY_IN_BACKGROUND ignore para que no vuelvan a abrirse solas.',
    ramMb: 950,
    risk: 'moderado',
    recommended: true,
  },
  {
    id: 'm5_bg_limit_zero',
    page: 5,
    title: 'Límite de procesos en 2do plano a 0',
    detail: 'Fuerza a Android a no retener apps inactivas comiendo memoria RAM.',
    ramMb: 520,
    risk: 'moderado',
    recommended: true,
  },
  {
    id: 'm5_standby_restricted',
    page: 5,
    title: 'Mover apps pesadas a Standby Restringido',
    detail: 'Restringe redes sociales y streaming para que no despierten el procesador.',
    ramMb: 340,
    risk: 'seguro',
    recommended: true,
  },

  // Página 6: Red, Ping y DNS Gaming
  {
    id: 'm6_wifi_no_sleep',
    page: 6,
    title: 'Evitar ahorro de energía en Wi-Fi durante juegos',
    detail: 'Mantiene la antena Wi-Fi estable sin microcortes ni subidas de ping.',
    risk: 'seguro',
    recommended: true,
  },
  {
    id: 'm6_disable_wifi_throttle',
    page: 6,
    title: 'Desactivar limitación agresiva de Wi-Fi',
    detail: 'Reduce picos de latencia y mejora la respuesta de paquetes en partidas online.',
    risk: 'seguro',
    recommended: true,
  },
  {
    id: 'm6_network_scoring_off',
    page: 6,
    title: 'Desactivar evaluación constante de redes abiertas',
    detail: 'Evita que Android busque redes abiertas mientras jugás.',
    ramMb: 45,
    risk: 'seguro',
    recommended: true,
  },

  // Página 7: CPU, RAM +2GB y Fluidez
  {
    id: 'm7_kill_all_ram',
    page: 7,
    title: 'Purga total de RAM (Force-Stop + Kill-All)',
    detail: 'Cierra todas las apps secundarias y vacía procesos en caché para liberar más de 2 GB de RAM.',
    ramMb: 1200,
    risk: 'seguro',
    recommended: true,
  },
  {
    id: 'm7_fixed_perf',
    page: 7,
    title: 'Activar Modo Rendimiento Fijo de Android',
    detail: 'Mantiene las frecuencias de CPU/GPU estables sin bajones bruscos de FPS.',
    risk: 'moderado',
    recommended: true,
  },
  {
    id: 'm7_max_cached_zero',
    page: 7,
    title: 'Cero procesos cacheados en memoria (max_cached_processes=0)',
    detail: 'Impide que Android llene la mitad de tu RAM con apps viejas.',
    ramMb: 600,
    risk: 'moderado',
    recommended: true,
  },

  // Página 8: Gráficos, Pantalla y 200 FPS
  {
    id: 'm8_unlock_max_fps',
    page: 8,
    title: 'Desbloquear FPS y Hz máximos (hasta 200 FPS / Máx. Hz)',
    detail: 'Elimina el tope de 60 Hz y habilita la máxima tasa de refresco y FPS del panel.',
    risk: 'seguro',
    recommended: true,
  },
  {
    id: 'm8_game_overlay_balanced',
    page: 8,
    title: 'Activar Game Mode Rendimiento + Calidad Aceptable Fluida',
    detail: 'Aplica perfil de alto rendimiento con escala de renderizado limpia para que todos los juegos vuelen.',
    risk: 'seguro',
    recommended: true,
  },
  {
    id: 'm8_msaa_off',
    page: 8,
    title: 'Desactivar 4x MSAA forzado y overlays pesados',
    detail: 'Libera carga directa de GPU manteniendo buena nitidez en juegos 3D.',
    risk: 'seguro',
    recommended: true,
  },
  {
    id: 'm8_hw_renderer',
    page: 8,
    title: 'Priorizar aceleración de hardware en GPU',
    detail: 'Optimiza la cola de renderizado para reducir tirones (stuttering).',
    risk: 'seguro',
    recommended: true,
  },

  // Página 9: Privacidad y Telemetría
  {
    id: 'm9_ad_tracking_off',
    page: 9,
    title: 'Desactivar personalización y rastreo de anuncios',
    detail: 'Apaga servicios de perfilado publicitario en segundo plano.',
    ramMb: 70,
    risk: 'seguro',
    recommended: true,
  },
  {
    id: 'm9_usage_diag_off',
    page: 9,
    title: 'Desactivar envío de uso y diagnósticos del sistema',
    detail: 'Reduce tráfico de red oculto y procesos de telemetría.',
    ramMb: 85,
    risk: 'seguro',
    recommended: true,
  },
  {
    id: 'm9_nearby_scan_off',
    page: 9,
    title: 'Apagar búsqueda de dispositivos cercanos (Nearby)',
    detail: 'Ahorra batería y evita activaciones constantes de radio en segundo plano.',
    ramMb: 60,
    risk: 'seguro',
    recommended: true,
  },
];

export const DEFAULT_MOBILE_OPTIRIG_STATE: MobileOptiRigState = {
  selectedIds: MOBILE_OPTIRIG_OPTIONS.filter((o) => o.recommended).map((o) => o.id),
  customPackagesToRemove: [],
  customDeletePaths: [],
  dnsMode: 'cloudflare',
  targetFps: 200,
  gameQualityScale: '75',
};

const SAFE_KEEP_PACKAGES_CASE =
  'com.boosterfire.app|moe.shizuku.privileged.api|com.android.systemui|com.android.settings|com.android.phone|com.android.launcher*|com.google.android.inputmethod*|com.samsung.android.honeyboard|com.miui.home|com.sec.android.app.launcher';

const COMMON_GAME_PACKAGES = [
  'com.dts.freefireth',
  'com.dts.freefiremax',
  'com.tencent.ig',
  'com.pubg.krmobile',
  'com.activision.callofduty.shooter',
  'com.garena.game.codm',
  'com.roblox.client',
  'com.mojang.minecraftpe',
  'com.supercell.brawlstars',
  'com.supercell.clashroyale',
  'com.mobile.legends',
  'com.miHoYo.GenshinImpact',
  'com.epicgames.fortnite',
  'com.ea.gp.fifamobile',
  'jp.konami.pesam',
  'com.innersloth.spacemafia',
  'com.kiloo.subwaysurf',
  'com.kitkagames.fallbuddies',
  'com.axlebolt.standoff2',
  'com.criticalforceentertainment.criticalops',
  'com.riotgames.league.wildrift',
  'com.carxtech.carxdr2',
  'com.netease.newspike',
];

const HEAVY_BG_BLOAT_PACKAGES = [
  'com.facebook.katana',
  'com.facebook.orca',
  'com.facebook.appmanager',
  'com.facebook.services',
  'com.facebook.system',
  'com.instagram.android',
  'com.zhiliaoapp.musically',
  'com.ss.android.ugc.trill',
  'com.snapchat.android',
  'com.twitter.android',
  'com.spotify.music',
  'com.netflix.mediaclient',
  'com.amazon.avod.thirdpartyclient',
  'com.google.android.youtube',
  'com.android.chrome',
  'com.google.android.googlequicksearchbox',
  'com.google.android.apps.photos',
  'com.google.android.apps.docs',
  'com.google.android.apps.tachyon',
  'com.google.android.apps.wellbeing',
  'com.microsoft.teams',
  'com.mercadolibre',
  'com.shopee.ar',
  'com.temu.app',
  'com.miui.analytics',
  'com.miui.msa.global',
  'com.samsung.android.bixby.agent',
];

function sanitizePackageName(pkg: string): string {
  return pkg.trim().replace(/[^a-zA-Z0-9._]/g, '');
}

function sanitizeSdcardPath(rawPath: string): string | null {
  const cleaned = rawPath.trim().replace(/['"`$;&|<>\\]/g, '');
  if (!cleaned || cleaned.includes('..')) return null;
  if (
    cleaned.startsWith('/sdcard/') ||
    cleaned.startsWith('/storage/emulated/0/')
  ) {
    // Prevent wiping the entire sdcard root
    const normalized = cleaned.replace(/\/+$/, '');
    if (normalized === '/sdcard' || normalized === '/storage/emulated/0') {
      return null;
    }
    return normalized;
  }
  return null;
}

export function getMobileOptionShellCommands(
  id: string,
  state: MobileOptiRigState,
): string[] {
  const fps = state.targetFps || 200;
  const downscale = (Number(state.gameQualityScale || '75') / 100).toFixed(2);

  switch (id) {
    // Page 1
    case 'm1_animations_zero':
      return [
        'settings put global window_animation_scale 0 >/dev/null 2>&1 || true',
        'settings put global transition_animation_scale 0 >/dev/null 2>&1 || true',
        'settings put global animator_duration_scale 0 >/dev/null 2>&1 || true',
      ];
    case 'm1_disable_blurs':
      return [
        'settings put global disable_window_blurs 1 >/dev/null 2>&1 || true',
        'settings put secure accessibility_reduce_transparency 1 >/dev/null 2>&1 || true',
      ];
    case 'm1_cached_freezer':
      return [
        'settings put global cached_apps_freezer enabled >/dev/null 2>&1 || true',
      ];
    case 'm1_wifi_bt_scan_off':
      return [
        'settings put global wifi_scan_always_enabled 0 >/dev/null 2>&1 || true',
        'settings put global ble_scan_always_enabled 0 >/dev/null 2>&1 || true',
      ];
    case 'm1_haptics_sounds_off':
      return [
        'settings put system haptic_feedback_enabled 0 >/dev/null 2>&1 || true',
        'settings put system sound_effects_enabled 0 >/dev/null 2>&1 || true',
      ];

    // Page 2
    case 'm2_trim_caches':
      return ['pm trim-caches 999999999999 >/dev/null 2>&1 || true'];
    case 'm2_sdcard_app_caches':
      return [
        'rm -rf /sdcard/Android/data/*/cache/* >/dev/null 2>&1 || true',
        'rm -rf /sdcard/Android/data/*/code_cache/* >/dev/null 2>&1 || true',
      ];
    case 'm2_thumbnails':
      return [
        'rm -rf /sdcard/DCIM/.thumbnails/* >/dev/null 2>&1 || true',
        'rm -rf /sdcard/Pictures/.thumbnails/* >/dev/null 2>&1 || true',
      ];
    case 'm2_logcat_dumps':
      return [
        'logcat -c >/dev/null 2>&1 || true',
        'rm -rf /sdcard/*.log /sdcard/Download/*.log >/dev/null 2>&1 || true',
      ];
    case 'm2_download_tmp':
      return [
        'rm -rf /sdcard/Download/*.tmp /sdcard/Download/*.bak /sdcard/Download/*.crdownload >/dev/null 2>&1 || true',
      ];

    // Page 3
    case 'm3_fb_bloat':
      return [
        'for p in com.facebook.services com.facebook.appmanager com.facebook.system; do pm uninstall -k --user 0 "$p" >/dev/null 2>&1 || true; done',
      ];
    case 'm3_digital_wellbeing':
      return [
        'pm uninstall -k --user 0 com.google.android.apps.wellbeing >/dev/null 2>&1 || true',
        'pm uninstall -k --user 0 com.samsung.android.forest >/dev/null 2>&1 || true',
      ];
    case 'm3_google_tv_meet':
      return [
        'pm uninstall -k --user 0 com.google.android.videos >/dev/null 2>&1 || true',
        'pm uninstall -k --user 0 com.google.android.apps.tachyon >/dev/null 2>&1 || true',
      ];
    case 'm3_oem_ads':
      return [
        'for p in com.miui.msa.global com.miui.analytics com.miui.daemon com.samsung.android.bixby.agent com.samsung.android.arzone com.samsung.android.app.spage; do pm uninstall -k --user 0 "$p" >/dev/null 2>&1 || true; done',
      ];
    case 'm3_android_auto':
      return [
        'pm uninstall -k --user 0 com.google.android.projection.gearhead >/dev/null 2>&1 || true',
        'pm uninstall -k --user 0 com.android.bips >/dev/null 2>&1 || true',
      ];
    case 'm3_youtube_music':
      return [
        'pm uninstall -k --user 0 com.google.android.apps.youtube.music >/dev/null 2>&1 || true',
      ];

    // Page 4
    case 'm4_empty_dirs':
      return ['find /sdcard -maxdepth 3 -type d -empty -delete 2>/dev/null || true'];
    case 'm4_old_apks':
      return ['rm -f /sdcard/Download/*.apk >/dev/null 2>&1 || true'];
    case 'm4_whatsapp_temp':
      return [
        'rm -rf "/sdcard/Android/media/com.whatsapp/WhatsApp/Media/.Statuses/"* >/dev/null 2>&1 || true',
        'rm -rf "/sdcard/WhatsApp/Media/.Statuses/"* >/dev/null 2>&1 || true',
        'rm -rf "/sdcard/Android/data/com.whatsapp/cache/"* >/dev/null 2>&1 || true',
      ];
    case 'm4_telegram_cache':
      return [
        'rm -rf /sdcard/Android/data/org.telegram.messenger/cache/* >/dev/null 2>&1 || true',
        'rm -rf /sdcard/Android/data/org.telegram.messenger.web/cache/* >/dev/null 2>&1 || true',
      ];

    // Page 5
    case 'm5_block_bg_forever':
      return [
        `for p in $(pm list packages -3 2>/dev/null | sed 's/^package://'); do case "$p" in ${SAFE_KEEP_PACKAGES_CASE}) continue ;; esac; cmd appops set "$p" RUN_IN_BACKGROUND ignore >/dev/null 2>&1 || true; cmd appops set "$p" RUN_ANY_IN_BACKGROUND ignore >/dev/null 2>&1 || true; am set-inactive "$p" true >/dev/null 2>&1 || true; am make-uid-idle "$p" >/dev/null 2>&1 || true; done`,
      ];
    case 'm5_bg_limit_zero':
      return [
        'settings put global background_process_limit 0 >/dev/null 2>&1 || true',
      ];
    case 'm5_standby_restricted':
      return [
        `for p in ${HEAVY_BG_BLOAT_PACKAGES.join(' ')}; do am set-standby-bucket "$p" restricted >/dev/null 2>&1 || true; cmd appops set "$p" RUN_IN_BACKGROUND ignore >/dev/null 2>&1 || true; am force-stop "$p" >/dev/null 2>&1 || true; done`,
      ];

    // Page 6
    case 'm6_wifi_no_sleep':
      return [
        'settings put global wifi_sleep_policy 2 >/dev/null 2>&1 || true',
        'settings put global wifi_power_save 0 >/dev/null 2>&1 || true',
      ];
    case 'm6_disable_wifi_throttle':
      return [
        'settings put global wifi_scan_throttle_enabled 0 >/dev/null 2>&1 || true',
      ];
    case 'm6_network_scoring_off':
      return [
        'settings put global network_recommendations_enabled 0 >/dev/null 2>&1 || true',
        'settings put global wifi_networks_available_notification_on 0 >/dev/null 2>&1 || true',
      ];

    // Page 7
    case 'm7_kill_all_ram':
      return [
        `for p in $(pm list packages -3 2>/dev/null | sed 's/^package://'); do case "$p" in ${SAFE_KEEP_PACKAGES_CASE}) continue ;; esac; am force-stop "$p" >/dev/null 2>&1 || true; done`,
        'am kill-all >/dev/null 2>&1 || true',
        'pm trim-caches 999999999999 >/dev/null 2>&1 || true',
      ];
    case 'm7_fixed_perf':
      return [
        'cmd power set-fixed-performance-mode-enabled true >/dev/null 2>&1 || true',
        'cmd thermalservice override-status 0 >/dev/null 2>&1 || true',
      ];
    case 'm7_max_cached_zero':
      return [
        'settings put global activity_manager_constants max_cached_processes=0 >/dev/null 2>&1 || true',
      ];

    // Page 8
    case 'm8_unlock_max_fps':
      return [
        `settings put system peak_refresh_rate ${fps}.0 >/dev/null 2>&1 || true`,
        `settings put system min_refresh_rate ${Math.min(fps, 120)}.0 >/dev/null 2>&1 || true`,
        `settings put secure user_refresh_rate ${fps} >/dev/null 2>&1 || true`,
        'settings put secure refresh_rate_mode 2 >/dev/null 2>&1 || true',
      ];
    case 'm8_game_overlay_balanced':
      return [
        `for g in ${COMMON_GAME_PACKAGES.join(' ')}; do cmd game mode performance "$g" >/dev/null 2>&1 || true; device_config put game_overlay "$g" "mode=2,downscaleFactor=${downscale},fps=${fps}" >/dev/null 2>&1 || true; done`,
      ];
    case 'm8_msaa_off':
      return [
        'settings put global force_msaa 0 >/dev/null 2>&1 || true',
        'settings put global show_touches 0 >/dev/null 2>&1 || true',
      ];
    case 'm8_hw_renderer':
      return [
        'settings put global force_gpu_rendering 1 >/dev/null 2>&1 || true',
        'settings put global debug.hwui.renderer skiagl >/dev/null 2>&1 || true',
      ];

    // Page 9
    case 'm9_ad_tracking_off':
      return [
        'settings put secure limit_ad_tracking 1 >/dev/null 2>&1 || true',
        'settings put global ad_aaid_disabled 1 >/dev/null 2>&1 || true',
      ];
    case 'm9_usage_diag_off':
      return [
        'settings put global multi_sim_data_call_subscription 0 >/dev/null 2>&1 || true',
        'settings put secure send_action_app_error 0 >/dev/null 2>&1 || true',
        'settings put global upload_apk_enable 0 >/dev/null 2>&1 || true',
      ];
    case 'm9_nearby_scan_off':
      return [
        'settings put system nearby_scanning_enabled 0 >/dev/null 2>&1 || true',
        'settings put system nearby_scanning_permission_allowed 0 >/dev/null 2>&1 || true',
      ];
    default:
      return [];
  }
}

export function buildMobileOptiRigScript(
  state: MobileOptiRigState,
  onlyPage?: number,
): string {
  const cmds: string[] = [];
  const selectedSet = new Set(state.selectedIds);

  const optionsToRun = MOBILE_OPTIRIG_OPTIONS.filter(
    (opt) => selectedSet.has(opt.id) && (!onlyPage || onlyPage === 10 || opt.page === onlyPage),
  );

  for (const opt of optionsToRun) {
    cmds.push(...getMobileOptionShellCommands(opt.id, state));
  }

  // Page 3 custom packages to uninstall
  if (!onlyPage || onlyPage === 3 || onlyPage === 10) {
    for (const item of state.customPackagesToRemove) {
      if (!item.selected) continue;
      const pkg = sanitizePackageName(item.packageName);
      if (pkg && pkg !== 'com.boosterfire.app' && pkg !== 'moe.shizuku.privileged.api') {
        cmds.push(`am force-stop "${pkg}" >/dev/null 2>&1 || true`);
        cmds.push(`pm uninstall -k --user 0 "${pkg}" >/dev/null 2>&1 || true`);
      }
    }
  }

  // Page 4 custom paths to delete
  if (!onlyPage || onlyPage === 4 || onlyPage === 10) {
    for (const item of state.customDeletePaths) {
      if (!item.selected) continue;
      const safePath = sanitizeSdcardPath(item.path);
      if (safePath) {
        cmds.push(`rm -rf "${safePath}" >/dev/null 2>&1 || true`);
      }
    }
  }

  // Page 6 DNS Gaming
  if (!onlyPage || onlyPage === 6 || onlyPage === 10) {
    if (state.dnsMode === 'cloudflare') {
      cmds.push('settings put global private_dns_mode hostname >/dev/null 2>&1 || true');
      cmds.push('settings put global private_dns_specifier one.one.one.one >/dev/null 2>&1 || true');
    } else if (state.dnsMode === 'google') {
      cmds.push('settings put global private_dns_mode hostname >/dev/null 2>&1 || true');
      cmds.push('settings put global private_dns_specifier dns.google >/dev/null 2>&1 || true');
    }
  }

  cmds.push('exit 0');
  return cmds.join('\n');
}

export function buildMobileOptiRigRestoreScript(state?: MobileOptiRigState): string {
  const cmds: string[] = [
    'wm size reset >/dev/null 2>&1 || true',
    'wm density reset >/dev/null 2>&1 || true',
    'settings delete system min_refresh_rate >/dev/null 2>&1 || true',
    'settings delete system peak_refresh_rate >/dev/null 2>&1 || true',
    'settings delete secure user_refresh_rate >/dev/null 2>&1 || true',
    'settings put global window_animation_scale 1 >/dev/null 2>&1 || true',
    'settings put global transition_animation_scale 1 >/dev/null 2>&1 || true',
    'settings put global animator_duration_scale 1 >/dev/null 2>&1 || true',
    'settings put global disable_window_blurs 0 >/dev/null 2>&1 || true',
    'settings put global background_process_limit -1 >/dev/null 2>&1 || true',
    'settings delete global activity_manager_constants >/dev/null 2>&1 || true',
    'settings put global private_dns_mode opportunistic >/dev/null 2>&1 || true',
    'cmd power set-fixed-performance-mode-enabled false >/dev/null 2>&1 || true',
    'cmd thermalservice reset >/dev/null 2>&1 || true',
    `for p in $(pm list packages -3 2>/dev/null | sed 's/^package://'); do cmd appops set "$p" RUN_IN_BACKGROUND allow >/dev/null 2>&1 || true; cmd appops set "$p" RUN_ANY_IN_BACKGROUND allow >/dev/null 2>&1 || true; am set-inactive "$p" false >/dev/null 2>&1 || true; am set-standby-bucket "$p" active >/dev/null 2>&1 || true; done`,
  ];

  if (state) {
    for (const item of state.customPackagesToRemove) {
      const pkg = sanitizePackageName(item.packageName);
      if (pkg) {
        cmds.push(`pm install-existing "${pkg}" >/dev/null 2>&1 || true`);
      }
    }
  }

  cmds.push('exit 0');
  return cmds.join('\n');
}

export interface Ultra100MobileConfig {
  targetFps: 120 | 144 | 200;
  qualityPreset: 'balanced75' | 'sharp85' | 'extreme65';
  blockBackgroundForever: boolean;
  purgeRamAggressive: boolean;
  unlockMaxHz: boolean;
  optimizeAllGames: boolean;
}

export function buildUltra100MobileScript(config: Ultra100MobileConfig): string {
  const downscale =
    config.qualityPreset === 'sharp85'
      ? '0.85'
      : config.qualityPreset === 'extreme65'
        ? '0.65'
        : '0.75';
  const fps = config.targetFps || 200;

  const cmds: string[] = [
    // 1. Zero animation lag + disable heavy GPU blurs
    'settings put global window_animation_scale 0 >/dev/null 2>&1 || true',
    'settings put global transition_animation_scale 0 >/dev/null 2>&1 || true',
    'settings put global animator_duration_scale 0 >/dev/null 2>&1 || true',
    'settings put global disable_window_blurs 1 >/dev/null 2>&1 || true',
    'settings put global wifi_scan_always_enabled 0 >/dev/null 2>&1 || true',
    'settings put global ble_scan_always_enabled 0 >/dev/null 2>&1 || true',
    'settings put global force_msaa 0 >/dev/null 2>&1 || true',
  ];

  // 2. Permanent background kill & block so >2GB RAM stays free
  if (config.blockBackgroundForever) {
    cmds.push(
      'settings put global background_process_limit 0 >/dev/null 2>&1 || true',
      'settings put global cached_apps_freezer enabled >/dev/null 2>&1 || true',
      'settings put global activity_manager_constants max_cached_processes=0 >/dev/null 2>&1 || true',
      `for p in $(pm list packages -3 2>/dev/null | sed 's/^package://'); do case "$p" in ${SAFE_KEEP_PACKAGES_CASE}) continue ;; esac; cmd appops set "$p" RUN_IN_BACKGROUND ignore >/dev/null 2>&1 || true; cmd appops set "$p" RUN_ANY_IN_BACKGROUND ignore >/dev/null 2>&1 || true; am set-standby-bucket "$p" restricted >/dev/null 2>&1 || true; am set-inactive "$p" true >/dev/null 2>&1 || true; am make-uid-idle "$p" >/dev/null 2>&1 || true; am force-stop "$p" >/dev/null 2>&1 || true; done`,
      `for p in ${HEAVY_BG_BLOAT_PACKAGES.join(' ')}; do cmd appops set "$p" RUN_IN_BACKGROUND ignore >/dev/null 2>&1 || true; am force-stop "$p" >/dev/null 2>&1 || true; done`,
    );
  }

  // 3. Aggressive RAM & Cache purge (+2 GB target)
  if (config.purgeRamAggressive) {
    cmds.push(
      'am kill-all >/dev/null 2>&1 || true',
      'pm trim-caches 999999999999 >/dev/null 2>&1 || true',
      'rm -rf /sdcard/Android/data/*/cache/* >/dev/null 2>&1 || true',
      'rm -rf /sdcard/DCIM/.thumbnails/* >/dev/null 2>&1 || true',
      'logcat -c >/dev/null 2>&1 || true',
    );
  }

  // 4. Unlock up to 200 FPS / Max Hardware Refresh Rate
  if (config.unlockMaxHz) {
    cmds.push(
      `settings put system peak_refresh_rate ${fps}.0 >/dev/null 2>&1 || true`,
      `settings put system min_refresh_rate ${Math.min(fps, 120)}.0 >/dev/null 2>&1 || true`,
      `settings put secure user_refresh_rate ${fps} >/dev/null 2>&1 || true`,
      'settings put secure refresh_rate_mode 2 >/dev/null 2>&1 || true',
      'cmd power set-fixed-performance-mode-enabled true >/dev/null 2>&1 || true',
      'cmd thermalservice override-status 0 >/dev/null 2>&1 || true',
    );
  }

  // 5. Apply smooth acceptable-quality Game Driver & Game Overlay to all games
  if (config.optimizeAllGames) {
    cmds.push(
      `for g in ${COMMON_GAME_PACKAGES.join(' ')}; do cmd game mode performance "$g" >/dev/null 2>&1 || true; device_config put game_overlay "$g" "mode=2,downscaleFactor=${downscale},fps=${fps}" >/dev/null 2>&1 || true; done`,
      // Also apply performance game overlay to every installed 3rd-party game detected on device
      `for p in $(pm list packages -3 2>/dev/null | sed 's/^package://'); do case "$p" in *game*|*freefire*|*pubg*|*codm*|*roblox*|*minecraft*|*brawl*|*clash*|*legends*|*genshin*|*fortnite*|*fifa*|*pes*|*standoff*|*wildrift*|*carx*|*drift*|*racing*|*shoot*) cmd game mode performance "$p" >/dev/null 2>&1 || true; device_config put game_overlay "$p" "mode=2,downscaleFactor=${downscale},fps=${fps}" >/dev/null 2>&1 || true; cmd appops set "$p" RUN_IN_BACKGROUND allow >/dev/null 2>&1 || true ;; esac; done`,
    );
  }

  cmds.push('exit 0');
  return cmds.join('\n');
}

export interface BoosterFireMobileConfig {
  cleanGlobalCache: boolean;
  cleanAppSdcardCache: boolean;
  cleanThumbnailsAndTemp: boolean;
  cleanOldApks: boolean;
  batteryDeepDoze: boolean;
  batteryStopScans: boolean;
  batteryRestrictBg: boolean;
  coolingStopHotApps: boolean;
  coolingDisableGpuBlur: boolean;
  coolingThermalMode: boolean;
  coolingCap60Hz: boolean;
}

export function buildBoosterFireMobileScript(
  config: BoosterFireMobileConfig,
  scope: 'all' | 'storage' | 'battery' | 'cooling' = 'all',
): string {
  const cmds: string[] = [];

  if (scope === 'all' || scope === 'storage') {
    if (config.cleanGlobalCache) {
      cmds.push('pm trim-caches 999999999999 >/dev/null 2>&1 || true');
    }
    if (config.cleanAppSdcardCache) {
      cmds.push(
        'rm -rf /sdcard/Android/data/*/cache/* >/dev/null 2>&1 || true',
        'rm -rf /sdcard/Android/data/*/code_cache/* >/dev/null 2>&1 || true',
      );
    }
    if (config.cleanThumbnailsAndTemp) {
      cmds.push(
        'rm -rf /sdcard/DCIM/.thumbnails/* /sdcard/Pictures/.thumbnails/* >/dev/null 2>&1 || true',
        'rm -rf /sdcard/Download/*.tmp /sdcard/Download/*.log /sdcard/Download/*.bak >/dev/null 2>&1 || true',
        'find /sdcard -maxdepth 3 -type d -empty -delete 2>/dev/null || true',
        'logcat -c >/dev/null 2>&1 || true',
      );
    }
    if (config.cleanOldApks) {
      cmds.push('rm -f /sdcard/Download/*.apk >/dev/null 2>&1 || true');
    }
  }

  if (scope === 'all' || scope === 'battery') {
    if (config.batteryDeepDoze) {
      cmds.push(
        'settings put global app_standby_enabled 1 >/dev/null 2>&1 || true',
        'settings put global cached_apps_freezer enabled >/dev/null 2>&1 || true',
        'dumpsys deviceidle enable >/dev/null 2>&1 || true',
      );
    }
    if (config.batteryStopScans) {
      cmds.push(
        'settings put global wifi_scan_always_enabled 0 >/dev/null 2>&1 || true',
        'settings put global ble_scan_always_enabled 0 >/dev/null 2>&1 || true',
        'settings put system nearby_scanning_enabled 0 >/dev/null 2>&1 || true',
        'settings put system haptic_feedback_enabled 0 >/dev/null 2>&1 || true',
      );
    }
    if (config.batteryRestrictBg) {
      cmds.push(
        'settings put global background_process_limit 1 >/dev/null 2>&1 || true',
        `for p in ${HEAVY_BG_BLOAT_PACKAGES.join(' ')}; do am set-standby-bucket "$p" restricted >/dev/null 2>&1 || true; cmd appops set "$p" RUN_IN_BACKGROUND ignore >/dev/null 2>&1 || true; done`,
      );
    }
  }

  if (scope === 'all' || scope === 'cooling') {
    if (config.coolingStopHotApps) {
      cmds.push(
        `for p in $(pm list packages -3 2>/dev/null | sed 's/^package://'); do case "$p" in ${SAFE_KEEP_PACKAGES_CASE}) continue ;; esac; am force-stop "$p" >/dev/null 2>&1 || true; done`,
        'am kill-all >/dev/null 2>&1 || true',
      );
    }
    if (config.coolingDisableGpuBlur) {
      cmds.push(
        'settings put global disable_window_blurs 1 >/dev/null 2>&1 || true',
        'settings put global window_animation_scale 0.5 >/dev/null 2>&1 || true',
        'settings put global transition_animation_scale 0.5 >/dev/null 2>&1 || true',
        'settings put global animator_duration_scale 0.5 >/dev/null 2>&1 || true',
      );
    }
    if (config.coolingThermalMode) {
      cmds.push(
        'cmd power set-fixed-performance-mode-enabled false >/dev/null 2>&1 || true',
        'cmd thermalservice reset >/dev/null 2>&1 || true',
        `for g in ${COMMON_GAME_PACKAGES.join(' ')}; do cmd game mode battery "$g" >/dev/null 2>&1 || true; done`,
      );
    }
    if (config.coolingCap60Hz) {
      cmds.push(
        'settings put system peak_refresh_rate 60.0 >/dev/null 2>&1 || true',
        'settings put system min_refresh_rate 60.0 >/dev/null 2>&1 || true',
      );
    }
  }

  cmds.push('exit 0');
  return cmds.join('\n');
}
