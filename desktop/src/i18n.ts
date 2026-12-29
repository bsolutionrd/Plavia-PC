import { app } from 'electron';

export type DesktopLocale = 'es' | 'en';

const EN = {
  play: 'Play',
  pause: 'Pause',
  previous: 'Previous',
  next: 'Next',
  shuffle: 'Shuffle',
  shuffleOn: 'Shuffle: On',
  shuffleOff: 'Shuffle: Off',
  repeat: 'Repeat',
  repeatOff: 'Off',
  repeatAll: 'Repeat All',
  repeatOne: 'Repeat One',
  repeatTitleOff: 'Repeat: Off',
  repeatTitleAll: 'Repeat: All',
  repeatTitleOne: 'Repeat: One',
  mute: 'Mute',
  unmute: 'Unmute',
  muted: 'Muted',
  like: 'Like',
  unlike: 'Unlike',
  addToPlaylist: 'Add to Playlist',
  startRadio: 'Start Radio',
  openPlavia: 'Open Plavia',
  minimizeToTray: 'Minimize to Tray',
  quitPlavia: 'Quit Plavia',
  openSong: 'Open song',
  nothingPlaying: 'Nothing playing',
  nowPlaying: 'Now Playing',
  back: 'Back',
  loadingPlaylists: 'Loading playlists…',
  couldntLoadPlaylists: 'Couldn’t load playlists',
  noPlaylists: 'No playlists yet',
  adding: 'Adding…',
  added: 'Added',
  failed: 'Failed',
  stillRunning: 'Plavia is still running',
  stillRunningDetail: 'Music keeps playing. Click the tray icon to bring Plavia back, or right-click it to quit.',
  downloadIncomplete: 'The download is incomplete. Try again.',
  downloadSha: 'The download failed its SHA-256 check.',
  downloadFailed: 'Download failed',
  downloadHttp: 'Download failed: HTTP {status}',
  couldntStartInstaller: 'Couldn’t start the installer',
  addonBadUrl: 'That is not a usable address',
  addonHttpOnly: 'Addons are reached over HTTP(S)',
  addonTimeout: 'The addon didn’t answer in time',
  addonUnreachable: 'Couldn’t reach the addon: {error}',
  addonNoAuthService: 'This build of Plavia has no addon verification service configured',
  addonNeedsHttps: 'This addon asks for Plavia verification but isn’t using HTTPS',
  addonStaleProof: 'This addon rejected the request because its clock, or this computer’s, is wrong',
  addonAuthUnavailable: 'This addon couldn’t check Plavia’s verification right now',
  addonAuthRejected: 'This addon didn’t accept Plavia’s verification',
  addonAuthRejectedCode: 'This addon didn’t accept Plavia’s verification ({code})',
} as const;

const ES: Record<keyof typeof EN, string> = {
  play: 'Reproducir',
  pause: 'Pausar',
  previous: 'Anterior',
  next: 'Siguiente',
  shuffle: 'Aleatorio',
  shuffleOn: 'Aleatorio: activado',
  shuffleOff: 'Aleatorio: desactivado',
  repeat: 'Repetir',
  repeatOff: 'Desactivado',
  repeatAll: 'Repetir todo',
  repeatOne: 'Repetir una',
  repeatTitleOff: 'Repetir: desactivado',
  repeatTitleAll: 'Repetir: todo',
  repeatTitleOne: 'Repetir: una',
  mute: 'Silenciar',
  unmute: 'Activar sonido',
  muted: 'Silenciado',
  like: 'Me gusta',
  unlike: 'Ya no me gusta',
  addToPlaylist: 'Añadir a una lista',
  startRadio: 'Iniciar radio',
  openPlavia: 'Abrir Plavia',
  minimizeToTray: 'Minimizar a la bandeja',
  quitPlavia: 'Salir de Plavia',
  openSong: 'Abrir canción',
  nothingPlaying: 'Nada en reproducción',
  nowPlaying: 'Reproduciendo',
  back: 'Atrás',
  loadingPlaylists: 'Cargando listas…',
  couldntLoadPlaylists: 'No se pudieron cargar las listas',
  noPlaylists: 'Aún no hay listas',
  adding: 'Añadiendo…',
  added: 'Añadida',
  failed: 'Error',
  stillRunning: 'Plavia sigue en ejecución',
  stillRunningDetail: 'La música sigue sonando. Haz clic en el icono de la bandeja para volver a Plavia, o clic derecho para salir.',
  downloadIncomplete: 'La descarga está incompleta. Inténtalo de nuevo.',
  downloadSha: 'La descarga no superó la comprobación SHA-256.',
  downloadFailed: 'Error al descargar',
  downloadHttp: 'Error al descargar: HTTP {status}',
  couldntStartInstaller: 'No se pudo iniciar el instalador',
  addonBadUrl: 'Esa no es una dirección usable',
  addonHttpOnly: 'Los addons se consultan por HTTP(S)',
  addonTimeout: 'El addon no respondió a tiempo',
  addonUnreachable: 'No se pudo conectar con el addon: {error}',
  addonNoAuthService: 'Esta versión de Plavia no tiene configurado el servicio de verificación de addons',
  addonNeedsHttps: 'Este addon pide verificación de Plavia pero no usa HTTPS',
  addonStaleProof: 'Este addon rechazó la petición porque su reloj, o el de este ordenador, está mal',
  addonAuthUnavailable: 'Este addon no pudo comprobar ahora la verificación de Plavia',
  addonAuthRejected: 'Este addon no aceptó la verificación de Plavia',
  addonAuthRejectedCode: 'Este addon no aceptó la verificación de Plavia ({code})',
};

function initialLocale(): DesktopLocale {
  try {
    return app.getLocale().toLowerCase().startsWith('es') ? 'es' : 'en';
  } catch {
    return 'en';
  }
}

let locale: DesktopLocale = initialLocale();

export function desktopLocale(): DesktopLocale {
  return locale;
}

export function setDesktopLocale(next: DesktopLocale): void {
  locale = next;
}

export function dt(key: keyof typeof EN, vars?: Record<string, string | number>): string {
  const template = (locale === 'es' ? ES : EN)[key] ?? EN[key];
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = vars[name];
    return value === undefined || value === null ? match : String(value);
  });
}

export function trayLabels() {
  return {
    locale,
    play: dt('play'),
    pause: dt('pause'),
    previous: dt('previous'),
    next: dt('next'),
    shuffle: dt('shuffle'),
    shuffleOn: dt('shuffleOn'),
    shuffleOff: dt('shuffleOff'),
    repeat: dt('repeat'),
    repeatTitleOff: dt('repeatTitleOff'),
    repeatTitleAll: dt('repeatTitleAll'),
    repeatTitleOne: dt('repeatTitleOne'),
    mute: dt('mute'),
    unmute: dt('unmute'),
    muted: dt('muted'),
    like: dt('like'),
    unlike: dt('unlike'),
    addToPlaylist: dt('addToPlaylist'),
    startRadio: dt('startRadio'),
    openPlavia: dt('openPlavia'),
    minimizeToTray: dt('minimizeToTray'),
    quitPlavia: dt('quitPlavia'),
    openSong: dt('openSong'),
    nothingPlaying: dt('nothingPlaying'),
    nowPlaying: dt('nowPlaying'),
    back: dt('back'),
    loadingPlaylists: dt('loadingPlaylists'),
    couldntLoadPlaylists: dt('couldntLoadPlaylists'),
    noPlaylists: dt('noPlaylists'),
    adding: dt('adding'),
    added: dt('added'),
    failed: dt('failed'),
  };
}

export type TrayLabels = ReturnType<typeof trayLabels>;
