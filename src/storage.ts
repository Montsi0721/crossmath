import AsyncStorage from '@react-native-async-storage/async-storage';

const PROGRESS_KEY = 'crossmath.progress.v1';
const SETTINGS_KEY = 'crossmath.settings.v1';

export interface Progress {
  /** The level the player is on (the next one to play). */
  level: number;
  /** Highest level cleared so far. */
  cleared: number;
}

export interface Settings {
  vibration: boolean;
}

const DEFAULT_PROGRESS: Progress = { level: 1, cleared: 0 };
const DEFAULT_SETTINGS: Settings = { vibration: true };

// If native storage isn't available, the game still runs; values just last for the session.
let memoryProgress: Progress = DEFAULT_PROGRESS;
let memorySettings: Settings = DEFAULT_SETTINGS;

export async function loadProgress(): Promise<Progress> {
  try {
    const raw = await AsyncStorage.getItem(PROGRESS_KEY);
    if (!raw) return memoryProgress;
    const parsed = JSON.parse(raw) as Partial<Progress>;
    memoryProgress = {
      level: Math.max(1, Math.floor(parsed.level ?? 1)),
      cleared: Math.max(0, Math.floor(parsed.cleared ?? 0)),
    };
  } catch {
    // keep in-memory value
  }
  return memoryProgress;
}

export async function saveProgress(p: Progress): Promise<void> {
  memoryProgress = p;
  try {
    await AsyncStorage.setItem(PROGRESS_KEY, JSON.stringify(p));
  } catch {
    // in-memory copy still holds it
  }
}

export async function loadSettings(): Promise<Settings> {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    if (!raw) return memorySettings;
    const parsed = JSON.parse(raw) as Partial<Settings>;
    memorySettings = { vibration: parsed.vibration ?? true };
  } catch {
    // keep in-memory value
  }
  return memorySettings;
}

export async function saveSettings(s: Settings): Promise<void> {
  memorySettings = s;
  try {
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    // in-memory copy still holds it
  }
}
