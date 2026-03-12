import { NativeModules, Platform } from 'react-native';

const { BlocklistModule } = NativeModules;

export const syncBlocklist = (numbers) => {
  if (Platform.OS !== 'android' || !BlocklistModule) return;
  try {
    BlocklistModule.setBlocklist(numbers);
  } catch (e) {
    console.warn('Blocklist sync failed:', e);
  }
};

export const syncAllowlist = (numbers) => {
  if (Platform.OS !== 'android' || !BlocklistModule?.setAllowlist) return;
  try {
    BlocklistModule.setAllowlist(numbers);
  } catch (e) {
    console.warn('Allowlist sync failed:', e);
  }
};

export const syncBlockAll = (enabled) => {
  if (Platform.OS !== 'android' || !BlocklistModule?.setBlockAll) return;
  try {
    BlocklistModule.setBlockAll(enabled);
  } catch (e) {
    console.warn('Block all sync failed:', e);
  }
};

export const syncBlockRegional = (enabled, homeRegion) => {
  if (Platform.OS !== 'android' || !BlocklistModule?.setBlockRegional) return;
  try {
    BlocklistModule.setBlockRegional(enabled, homeRegion || '+1');
  } catch (e) {
    console.warn('Regional block sync failed:', e);
  }
};

export const requestCallScreeningRole = async () => {
  if (Platform.OS !== 'android' || !BlocklistModule) return false;
  try {
    return await BlocklistModule.requestCallScreeningRole();
  } catch {
    return false;
  }
};

export const getCallLogs = async (limit = 50) => {
  if (Platform.OS !== 'android' || !BlocklistModule) return [];
  try {
    const logs = await BlocklistModule.getCallLogs(limit);
    return logs || [];
  } catch {
    return [];
  }
};
