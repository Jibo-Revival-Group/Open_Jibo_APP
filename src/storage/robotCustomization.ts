import * as SecureStore from 'expo-secure-store';

const KEY = 'jibo_robot_custom_v1';

export type RobotCustomization = {
  name?: string;
  avatarIndex?: number;
};

export type RobotCustomizationMap = Record<string, RobotCustomization>;

export async function loadCustomizations(): Promise<RobotCustomizationMap> {
  try {
    const raw = await SecureStore.getItemAsync(KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as RobotCustomizationMap;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export async function saveCustomization(
  loopId: string,
  patch: RobotCustomization,
): Promise<RobotCustomizationMap> {
  const current = await loadCustomizations();
  const next: RobotCustomizationMap = {
    ...current,
    [loopId]: {...current[loopId], ...patch},
  };
  try {
    await SecureStore.setItemAsync(KEY, JSON.stringify(next));
  } catch {
    // best-effort; UI still reflects the in-memory value handed back
  }
  return next;
}
