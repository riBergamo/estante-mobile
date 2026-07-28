import AsyncStorage from "@react-native-async-storage/async-storage";
import { Work } from "../types/work";

const STORAGE_KEY = "estante-works-v1";

export async function loadWorks(): Promise<Work[]> {
  const saved = await AsyncStorage.getItem(STORAGE_KEY);

  if (!saved) {
    return [];
  }

  try {
    return JSON.parse(saved);
  } catch {
    return [];
  }
}

export async function saveWorks(works: Work[]) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(works));
}