import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'workout_v4';

const DEFAULT_DATA = {
  xp: 0,
  history: {},
};

export async function loadData() {
  try {
    const json = await AsyncStorage.getItem(KEY);
    if (!json) return { ...DEFAULT_DATA, history: {} };
    return JSON.parse(json);
  } catch {
    return { ...DEFAULT_DATA, history: {} };
  }
}

export async function saveData(data) {
  await AsyncStorage.setItem(KEY, JSON.stringify(data));
}

export function getToday() {
  return new Date().toISOString().split('T')[0];
}

export function formatDate(dateStr) {
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateShort(dateStr) {
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
}
