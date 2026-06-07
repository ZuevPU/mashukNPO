import bridge from '@vkontakte/vk-bridge';

const VK_GROUP_ID = Number(import.meta.env.VITE_VK_GROUP_ID || 0);
const MESSAGES_KEY = 'nfo_messages_from_group';
const NOTIFICATIONS_KEY = 'nfo_notifications_enabled';

export function getVkGroupId(): number {
  return VK_GROUP_ID;
}

async function getStorage(key: string): Promise<string | null> {
  if (bridge.isEmbedded()) {
    try {
      const result = await bridge.send('VKWebAppStorageGet', { keys: [key] });
      const entry = result.keys?.find((k) => k.key === key);
      return entry?.value ?? null;
    } catch (e) {
      console.warn('VKWebAppStorageGet failed:', e);
    }
  }
  return localStorage.getItem(key);
}

async function setStorage(key: string, value: string): Promise<void> {
  if (bridge.isEmbedded()) {
    try {
      await bridge.send('VKWebAppStorageSet', { key, value });
      return;
    } catch (e) {
      console.warn('VKWebAppStorageSet failed:', e);
    }
  }
  localStorage.setItem(key, value);
}

export async function requestVkUserInfo(): Promise<{ firstName: string; lastName?: string } | null> {
  if (!bridge.isEmbedded()) return null;
  try {
    const info = await bridge.send('VKWebAppGetUserInfo');
    return {
      firstName: info.first_name || '',
      lastName: info.last_name || undefined,
    };
  } catch (e) {
    console.warn('VKWebAppGetUserInfo failed:', e);
    return null;
  }
}

export async function requestMessagesFromGroup(): Promise<boolean> {
  if (!bridge.isEmbedded() || !VK_GROUP_ID) return false;
  try {
    const result = await bridge.send('VKWebAppAllowMessagesFromGroup', { group_id: VK_GROUP_ID });
    if (result.result) {
      await setStorage(MESSAGES_KEY, 'true');
      return true;
    }
  } catch (e) {
    console.warn('VKWebAppAllowMessagesFromGroup failed:', e);
  }
  return false;
}

export async function requestNotifications(): Promise<boolean> {
  if (!bridge.isEmbedded()) return false;
  try {
    const result = await bridge.send('VKWebAppAllowNotifications');
    if (result.result) {
      await setStorage(NOTIFICATIONS_KEY, 'true');
      return true;
    }
  } catch (e) {
    console.warn('VKWebAppAllowNotifications failed:', e);
  }
  return false;
}

export async function getMessagesPermission(): Promise<boolean> {
  return (await getStorage(MESSAGES_KEY)) === 'true';
}

export async function getNotificationsPermission(): Promise<boolean> {
  return (await getStorage(NOTIFICATIONS_KEY)) === 'true';
}

export async function clearMessagesPermission(): Promise<void> {
  await setStorage(MESSAGES_KEY, 'false');
}

export async function clearNotificationsPermission(): Promise<void> {
  await setStorage(NOTIFICATIONS_KEY, 'false');
}
