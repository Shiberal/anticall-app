import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import 'react-native-get-random-values';
import { v4 as uuidv4 } from 'uuid';

const DEVICE_UUID_KEY = 'device_uuid';
const BLOCKER_ENABLED_KEY = 'blocker_enabled';
const ALLOWLIST_KEY = 'allowlist'; // numbers user unblocked (JSON array)
const BLOCK_REGIONAL_KEY = 'block_regional';
const HOME_REGION_KEY = 'home_region';
const BLOCK_ALL_KEY = 'block_all';
const BLOCKLIST_CACHE_KEY = 'blocklist_cache';
const REPORTS_CACHE_KEY = 'reports_cache';
const BLOCKLIST_LAST_UPDATE_KEY = 'blocklist_last_update';

const getStorage = () => {
  if (Platform.OS === 'web') {
    return {
      getItemAsync: async (key) => localStorage.getItem(key),
      setItemAsync: async (key, value) => localStorage.setItem(key, value),
    };
  }
  return SecureStore;
};

export const getDeviceUuid = async () => {
  const storage = getStorage();
  let uuid = await storage.getItemAsync(DEVICE_UUID_KEY);
  if (!uuid) {
    uuid = uuidv4();
    await storage.setItemAsync(DEVICE_UUID_KEY, uuid);
  }
  return uuid;
};

export const getBlockerEnabled = async () => {
  const storage = getStorage();
  const value = await storage.getItemAsync(BLOCKER_ENABLED_KEY);
  return value === null ? true : value === 'true';
};

export const saveBlockerEnabled = async (enabled) => {
  const storage = getStorage();
  await storage.setItemAsync(BLOCKER_ENABLED_KEY, String(enabled));
};

export const getAllowlist = async () => {
  const storage = getStorage();
  const raw = await storage.getItemAsync(ALLOWLIST_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
};

export const saveAllowlist = async (numbers) => {
  const storage = getStorage();
  await storage.setItemAsync(ALLOWLIST_KEY, JSON.stringify(numbers));
};

export const addToAllowlist = async (normalizedNumber) => {
  const list = await getAllowlist();
  if (!list.includes(normalizedNumber)) {
    list.push(normalizedNumber);
    await saveAllowlist(list);
  }
  return list;
};

const RATE_BASED_BLOCK_KEY = 'rate_based_block';
const BLOCK_SURELY_SPAM_KEY = 'block_surely_spam';
const BLOCK_SURELY_TELEMARKETER_KEY = 'block_surely_telemarketer';
const BLOCK_SURELY_HARASSMENT_KEY = 'block_surely_harassment';
const BLOCK_SURELY_SCAM_KEY = 'block_surely_scam';

export const getRateBasedBlock = async () => {
  const storage = getStorage();
  const v = await storage.getItemAsync(RATE_BASED_BLOCK_KEY);
  return v === null ? true : v === 'true';
};

export const saveRateBasedBlock = async (enabled) => {
  const storage = getStorage();
  await storage.setItemAsync(RATE_BASED_BLOCK_KEY, String(enabled));
};

export const getBlockSurely = async (key) => {
  const storage = getStorage();
  const v = await storage.getItemAsync(key);
  return v === null ? true : v === 'true';
};

export const saveBlockSurely = async (key, enabled) => {
  const storage = getStorage();
  await storage.setItemAsync(key, String(enabled));
};

export const getBlockAll = async () => {
  const storage = getStorage();
  const v = await storage.getItemAsync(BLOCK_ALL_KEY);
  return v === 'true';
};

export const saveBlockAll = async (enabled) => {
  const storage = getStorage();
  await storage.setItemAsync(BLOCK_ALL_KEY, String(enabled));
};

export const getBlockRegional = async () => {
  const storage = getStorage();
  const v = await storage.getItemAsync(BLOCK_REGIONAL_KEY);
  return v === 'true';
};

export const saveBlockRegional = async (enabled) => {
  const storage = getStorage();
  await storage.setItemAsync(BLOCK_REGIONAL_KEY, String(enabled));
};

export const getHomeRegion = async () => {
  const storage = getStorage();
  return (await storage.getItemAsync(HOME_REGION_KEY)) || '+1';
};

export const saveHomeRegion = async (region) => {
  const storage = getStorage();
  await storage.setItemAsync(HOME_REGION_KEY, region || '+1');
};

export const removeFromAllowlist = async (normalizedNumber) => {
  const list = await getAllowlist();
  const digits = normalizedNumber.replace(/\D/g, '');
  const filtered = list.filter((n) => n !== normalizedNumber && n.replace(/\D/g, '') !== digits);
  await saveAllowlist(filtered);
  return filtered;
};

export const getCachedBlocklist = async () => {
  const storage = getStorage();
  const raw = await storage.getItemAsync(BLOCKLIST_CACHE_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
};

export const saveCachedBlocklist = async (data) => {
  const storage = getStorage();
  await storage.setItemAsync(BLOCKLIST_CACHE_KEY, JSON.stringify(data));
  await storage.setItemAsync(BLOCKLIST_LAST_UPDATE_KEY, String(Date.now()));
};

export const getBlocklistLastUpdate = async () => {
  const storage = getStorage();
  const raw = await storage.getItemAsync(BLOCKLIST_LAST_UPDATE_KEY);
  return raw ? parseInt(raw, 10) : null;
};

export const getCachedReports = async () => {
  const storage = getStorage();
  const raw = await storage.getItemAsync(REPORTS_CACHE_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
};

export const saveCachedReports = async (data) => {
  const storage = getStorage();
  await storage.setItemAsync(REPORTS_CACHE_KEY, JSON.stringify(data));
};

export const apiFetch = async (endpoint, options = {}) => {
  const uuid = await getDeviceUuid();
  const headers = {
    ...options.headers,
    'X-Device-UUID': uuid,
    'Content-Type': 'application/json',
  };

  const response = await fetch(endpoint, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || `HTTP error! status: ${response.status}`);
  }

  return response.json();
};
