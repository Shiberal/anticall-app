import { useState, useEffect } from 'react';
import {
  View,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  PermissionsAndroid,
  StyleSheet,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { TouchableOpacity, Text, ScrollView } from 'react-native';
import { apiFetch, getBlockerEnabled, saveBlockerEnabled, getAllowlist, addToAllowlist, removeFromAllowlist, getBlockAll, saveBlockAll, getRateBasedBlock, saveRateBasedBlock, getBlockSurely, saveBlockSurely, getBlockRegional, saveBlockRegional, getHomeRegion, saveHomeRegion, getCachedBlocklist, saveCachedBlocklist, getBlocklistLastUpdate, getCachedReports, saveCachedReports } from './src/utils/api';

const getDefaultServerEndpoint = () => 'https://blocklist.cool.errline5.org';
import { syncBlocklist, syncAllowlist, syncBlockAll, syncBlockRegional, requestCallScreeningRole, getCallLogs } from './src/BlocklistBridge';
import RecentCallsScreen from './src/screens/RecentCallsScreen';
import BlocklistScreen from './src/screens/BlocklistScreen';
import NumberSearchScreen from './src/screens/NumberSearchScreen';
import MyReportsScreen from './src/screens/MyReportsScreen';

const COLORS = {
  bg: '#0A0A0C',
  surface: '#141418',
  surfaceElevated: '#1C1C22',
  border: '#2A2A32',
  text: '#F5F5F7',
  textMuted: '#8E8E93',
  accent: '#FF3B30',
  accentDim: '#FF6B63',
  success: '#34C759',
};

const BLOCK_TYPES = ['spam', 'scam', 'telemarketer', 'robocall', 'harassment', 'fraud', 'other'];

function normalizePhoneNumber(num) {
  const digits = (num || '').toString().replace(/\D/g, '');
  if (digits.length < 10) return digits;
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith('1')) return `+1${digits.slice(1)}`;
  return `+${digits}`;
}

const Tab = createBottomTabNavigator();

export default function App() {
  const [blockerEnabled, setBlockerEnabledState] = useState(true);
  const [servers, setServers] = useState([
    { id: '1', endpoint: getDefaultServerEndpoint(), name: 'Blocklist.cool', isActive: true },
  ]);
  const [showAddServer, setShowAddServer] = useState(false);
  const [newServerUrl, setNewServerUrl] = useState('');
  const [newServerName, setNewServerName] = useState('');
  const [showReport, setShowReport] = useState(false);
  const [reportNumber, setReportNumber] = useState('');
  const [reportType, setReportType] = useState('spam');
  const [reportDescription, setReportDescription] = useState('');
  const [reportServerId, setReportServerId] = useState(null);
  const [reports, setReports] = useState([]);
  const [blocklist, setBlocklist] = useState([]);
  const [loading, setLoading] = useState(false);
  const [recentCalls, setRecentCalls] = useState([]);
  const [recentCallsLoading, setRecentCallsLoading] = useState(false);
  const [allowlist, setAllowlist] = useState([]);
  const [showAddTrusted, setShowAddTrusted] = useState(false);
  const [trustedNumber, setTrustedNumber] = useState('');
  const [showAddPersonal, setShowAddPersonal] = useState(false);
  const [personalNumber, setPersonalNumber] = useState('');
  const [blockAll, setBlockAllState] = useState(false);
  const [rateBasedBlock, setRateBasedBlockState] = useState(true);
  const [blockSurelySpam, setBlockSurelySpamState] = useState(true);
  const [blockSurelyTelemarketer, setBlockSurelyTelemarketerState] = useState(true);
  const [blockSurelyHarassment, setBlockSurelyHarassmentState] = useState(true);
  const [blockSurelyScam, setBlockSurelyScamState] = useState(true);
  const [blockRegional, setBlockRegionalState] = useState(false);
  const [homeRegion, setHomeRegionState] = useState('+1');
  const [serverOnline, setServerOnline] = useState(null); // null=unknown, true=online, false=offline
  const [lastBlocklistUpdate, setLastBlocklistUpdate] = useState(null);
  const [serverConfig, setServerConfig] = useState(null); // { minVotesSpam, minVotesTelemarketer, minVotesHarassment }
  const [searchRefreshTrigger, setSearchRefreshTrigger] = useState(0);
  const navigationRef = createNavigationContainerRef();

  useEffect(() => {
    const load = async () => {
      getBlockerEnabled().then(setBlockerEnabledState);
      getAllowlist().then(setAllowlist);
    getBlockAll().then(setBlockAllState);
    getRateBasedBlock().then(setRateBasedBlockState);
    getBlockSurely('block_surely_spam').then(setBlockSurelySpamState);
    getBlockSurely('block_surely_telemarketer').then(setBlockSurelyTelemarketerState);
    getBlockSurely('block_surely_harassment').then(setBlockSurelyHarassmentState);
    getBlockSurely('block_surely_scam').then(setBlockSurelyScamState);
    getBlockRegional().then(setBlockRegionalState);
    getHomeRegion().then(setHomeRegionState);
      const [cachedBlocklist, cachedReports, lastUpdate] = await Promise.all([
        getCachedBlocklist(),
        getCachedReports(),
        getBlocklistLastUpdate(),
      ]);
      if (cachedBlocklist.length > 0) setBlocklist(cachedBlocklist);
      if (cachedReports.length > 0) setReports(cachedReports);
      setLastBlocklistUpdate(lastUpdate);
    };
    load();
  }, []);

  const setBlockerEnabled = (value) => {
    setBlockerEnabledState(value);
    saveBlockerEnabled(value);
  };

  useEffect(() => {
    fetchReports();
    fetchBlocklist();
  }, [servers]);

  useEffect(() => {
    const activeServer = servers.find((s) => s.isActive);
    if (!activeServer) return;
    apiFetch(`${activeServer.endpoint}/config`).then(setServerConfig).catch(() => setServerConfig(null));
  }, [servers]);

  const fetchRecentCalls = async () => {
    if (Platform.OS !== 'android') return;
    try {
      setRecentCallsLoading(true);
      const logs = await getCallLogs(30);
      setRecentCalls(logs);
    } catch (err) {
      console.warn('Failed to fetch call logs:', err);
    } finally {
      setRecentCallsLoading(false);
    }
  };

  useEffect(() => {
    fetchRecentCalls();
  }, []);

  useEffect(() => {
    const interval = setInterval(fetchBlocklist, 60 * 60 * 1000);
    return () => clearInterval(interval);
  }, [servers]);

  useEffect(() => {
    if (Platform.OS === 'android' && blockerEnabled) {
      let allBlocked = [];
      if (rateBasedBlock) {
        const tierEnabled = (tier) => {
          if (!tier || tier === 'default') return true;
          if (tier === 'personal') return true;
          if (tier === 'surely_spam') return blockSurelySpam;
          if (tier === 'surely_telemarketer') return blockSurelyTelemarketer;
          if (tier === 'surely_harassment') return blockSurelyHarassment;
          if (tier === 'surely_scam') return blockSurelyScam;
          return true;
        };
        const fromBlocklist = blocklist.filter((e) => tierEnabled(e.tier)).map((e) => e.number);
        const fromReports = reports.map((r) => r.number);
        allBlocked = [...new Set([...fromBlocklist, ...fromReports])];
      }
      const allowSet = new Set(allowlist.map((n) => normalizePhoneNumber(n)));
      const numbersToBlock = allBlocked.filter((n) => !allowSet.has(normalizePhoneNumber(n)));
      syncBlocklist(numbersToBlock);
    }
  }, [blockerEnabled, blocklist, reports, allowlist, rateBasedBlock, blockSurelySpam, blockSurelyTelemarketer, blockSurelyHarassment, blockSurelyScam]);

  useEffect(() => {
    if (Platform.OS === 'android') {
      syncAllowlist(allowlist);
    }
  }, [allowlist]);

  useEffect(() => {
    if (Platform.OS === 'android') {
      syncBlockAll(blockAll);
    }
  }, [blockAll]);

  useEffect(() => {
    if (Platform.OS === 'android') {
      syncBlockRegional(blockRegional, homeRegion);
    }
  }, [blockRegional, homeRegion]);

  useEffect(() => {
    if (showReport) {
      const active = servers.find((s) => s.isActive);
      setReportServerId(active ? active.id : null);
    }
  }, [showReport, servers]);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE,
      PermissionsAndroid.PERMISSIONS.READ_CALL_LOG,
      PermissionsAndroid.PERMISSIONS.READ_CONTACTS,
    ]).catch((err) => console.warn('Permission request error:', err));
  }, []);

  const fetchReports = async () => {
    const activeServer = servers.find((s) => s.isActive);
    if (!activeServer) return;
    try {
      setLoading(true);
      const data = await apiFetch(`${activeServer.endpoint}/reports`);
      const mapped = data.map((r) => ({
        ...r,
        votes: r.votes ?? 0,
        votesUp: r.votesUp ?? 0,
        votesDown: r.votesDown ?? 0,
        scoreRatio: r.scoreRatio,
        scoreStatus: r.scoreStatus,
      }));
      setReports(mapped);
      await saveCachedReports(mapped);
      setServerOnline(true);
    } catch (error) {
      console.error('Failed to fetch reports:', error);
      setServerOnline(false);
      const cached = await getCachedReports();
      if (cached.length > 0) setReports(cached);
    } finally {
      setLoading(false);
    }
  };

  const fetchBlocklist = async () => {
    const activeServer = servers.find((s) => s.isActive);
    if (!activeServer) return;
    try {
      const data = await apiFetch(`${activeServer.endpoint}/blocklist`);
      setBlocklist(data);
      await saveCachedBlocklist(data);
      setLastBlocklistUpdate(Date.now());
      setServerOnline(true);
    } catch (error) {
      console.error('Failed to fetch blocklist:', error);
      setServerOnline(false);
      const cached = await getCachedBlocklist();
      if (cached.length > 0) setBlocklist(cached);
    }
  };

  const handleRequestCallScreening = async () => {
    const launched = await requestCallScreeningRole();
    if (!launched) {
      Alert.alert('Call screening', 'Could not open call screening settings. Make sure you are on Android 10 or later.');
    }
  };

  const addServer = () => {
    const url = newServerUrl.trim();
    if (!url) return;
    let name = newServerName.trim();
    if (!name) {
      try {
        name = new URL(url).hostname;
      } catch {
        name = url.slice(0, 30);
      }
    }
    setServers((s) => [...s, { id: Date.now().toString(), endpoint: url, name, isActive: true }]);
    setNewServerUrl('');
    setNewServerName('');
    setShowAddServer(false);
  };

  const removeServer = (id) => {
    Alert.alert('Remove server', 'Remove this blocklist server?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => setServers((s) => s.filter((x) => x.id !== id)) },
    ]);
  };

  const submitReport = async () => {
    const num = reportNumber.trim().replace(/\D/g, '');
    if (!num) return;
    const normalized = normalizePhoneNumber(num);
    const receivedCallNums = new Set(
      recentCalls
        .filter((c) => c.type === 'incoming' || c.type === 'missed')
        .map((c) => normalizePhoneNumber(c.number || ''))
    );
    if (!receivedCallNums.has(normalized)) {
      Alert.alert('Cannot report', 'You can only report numbers you received calls from. Use Recent calls to report.');
      return;
    }
    const targetServer = reportServerId ? servers.find((s) => s.id === reportServerId) : servers.find((s) => s.isActive);
    if (!targetServer || !targetServer.isActive) {
      Alert.alert('Error', 'Select an active server to report to');
      return;
    }
    try {
      setLoading(true);
      await apiFetch(`${targetServer.endpoint}/reports`, {
        method: 'POST',
        body: JSON.stringify({ number: normalized, type: reportType, description: reportDescription.trim() || undefined }),
      });
      setReportNumber('');
      setReportType('spam');
      setReportDescription('');
      setShowReport(false);
      fetchReports();
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  const openReportForNumber = (number) => {
    setReportNumber(number);
    setReportType('spam');
    setReportDescription('');
    setShowReport(true);
  };

  const setRateBasedBlock = async (value) => {
    setRateBasedBlockState(value);
    await saveRateBasedBlock(value);
  };

  const setBlockSurely = (key) => async (value) => {
    if (key === 'block_surely_spam') setBlockSurelySpamState(value);
    else if (key === 'block_surely_telemarketer') setBlockSurelyTelemarketerState(value);
    else if (key === 'block_surely_harassment') setBlockSurelyHarassmentState(value);
    else if (key === 'block_surely_scam') setBlockSurelyScamState(value);
    await saveBlockSurely(key, value);
  };

  const setBlockAll = async (value) => {
    setBlockAllState(value);
    await saveBlockAll(value);
  };

  const setBlockRegional = async (value) => {
    setBlockRegionalState(value);
    await saveBlockRegional(value);
  };

  const setHomeRegion = async (value) => {
    const v = value || '+1';
    setHomeRegionState(v);
    await saveHomeRegion(v);
  };

  const handleUnblock = async (number) => {
    const n = normalizePhoneNumber(number || '');
    await addToAllowlist(n);
    setAllowlist(await getAllowlist());
  };

  const handleAddTrusted = async (number) => {
    const n = normalizePhoneNumber(number || '');
    if (!n || n.length < 10) return;
    await addToAllowlist(n);
    setAllowlist(await getAllowlist());
    setTrustedNumber('');
    setShowAddTrusted(false);
  };

  const handleRemoveTrusted = async (number) => {
    const n = normalizePhoneNumber(number || '');
    await removeFromAllowlist(n);
    setAllowlist(await getAllowlist());
  };

  const handleReBlock = async (number) => {
    const n = normalizePhoneNumber(number || '');
    await removeFromAllowlist(n);
    setAllowlist(await getAllowlist());
  };

  const voteOnReport = async (reportId, voteValue) => {
    const activeServer = servers.find((s) => s.isActive);
    if (!activeServer) return;
    try {
      await apiFetch(`${activeServer.endpoint}/reports/${reportId}/vote`, {
        method: 'POST',
        body: JSON.stringify({ vote: voteValue }),
      });
      fetchReports();
      setSearchRefreshTrigger((t) => t + 1);
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  const handleAddPersonalBlock = async (number) => {
    const activeServer = servers.find((s) => s.isActive);
    if (!activeServer) return;
    const normalized = normalizePhoneNumber(number);
    if (!normalized || normalized.length < 10) return;
    try {
      await apiFetch(`${activeServer.endpoint}/blocklist/personal`, {
        method: 'POST',
        body: JSON.stringify({ number: normalized }),
      });
      fetchBlocklist();
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  const handleRemovePersonalBlock = async (number) => {
    const activeServer = servers.find((s) => s.isActive);
    if (!activeServer) return;
    const normalized = normalizePhoneNumber(number);
    try {
      await apiFetch(`${activeServer.endpoint}/blocklist/personal/${encodeURIComponent(normalized)}`, {
        method: 'DELETE',
      });
      fetchBlocklist();
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  const handleRemoveReport = async (reportId) => {
    const activeServer = servers.find((s) => s.isActive);
    if (!activeServer) return;
    Alert.alert(
      'Remove report',
      'Remove this report? It will be deleted from the blocklist server.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await apiFetch(`${activeServer.endpoint}/reports/${reportId}`, { method: 'DELETE' });
              fetchReports();
              setSearchRefreshTrigger((t) => t + 1);
            } catch (error) {
              Alert.alert('Error', error.message);
            }
          },
        },
      ]
    );
  };

  const activeCount = servers.filter((s) => s.isActive).length;

  // Only show reports/votes for numbers user received calls from or reported
  const recentCallNumbers = new Set(recentCalls.map((c) => normalizePhoneNumber(c.number || '')));
  const canInteractWithReport = (r) => r.isMine || recentCallNumbers.has(normalizePhoneNumber(r.number || ''));
  const filteredReports = reports.filter(canInteractWithReport);

  // Count received calls (incoming + missed) per number, enrich reports with receivedCount
  const receivedCallsCountMap = recentCalls
    .filter((c) => c.type === 'incoming' || c.type === 'missed')
    .reduce((acc, c) => {
      const n = normalizePhoneNumber(c.number || '');
      acc.set(n, (acc.get(n) || 0) + 1);
      return acc;
    }, new Map());
  const reportsWithReceivedCount = filteredReports.map((r) => ({
    ...r,
    receivedCount: receivedCallsCountMap.get(normalizePhoneNumber(r.number || '')) ?? 0,
  }));
  const myReports = reportsWithReceivedCount.filter((r) => r.isMine);
  const allowlistSet = new Set(allowlist.map((n) => normalizePhoneNumber(n)));
  const personalBlocklist = blocklist.filter((e) => e.tier === 'personal' || e.sourceId === 'personal' || e.source_id === 'personal');

  return (
    <SafeAreaProvider>
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      <NavigationContainer ref={navigationRef}>
        <Tab.Navigator
          screenOptions={{
            headerShown: false,
            tabBarStyle: { backgroundColor: COLORS.surface, borderTopColor: COLORS.border },
            tabBarActiveTintColor: COLORS.accent,
            tabBarInactiveTintColor: COLORS.textMuted,
          }}
        >
          <Tab.Screen
            name="RecentCalls"
            options={{
              title: 'Recent calls',
              tabBarIcon: ({ color, size }) => <Ionicons name="call" size={size} color={color} />,
            }}
          >
            {() => (
              <RecentCallsScreen
                recentCalls={recentCalls}
                loading={recentCallsLoading}
                onRefresh={fetchRecentCalls}
                onReport={openReportForNumber}
                onAddTrusted={handleAddTrusted}
                onAddPersonalBlock={handleAddPersonalBlock}
                blockedOrReportedSet={new Set([
                  ...blocklist.map((e) => normalizePhoneNumber(e.number)),
                  ...reports.map((r) => normalizePhoneNumber(r.number)),
                ])}
              />
            )}
          </Tab.Screen>
          <Tab.Screen
            name="MyReports"
            options={{
              title: 'My reports',
              tabBarIcon: ({ color, size }) => <Ionicons name="flag" size={size} color={color} />,
            }}
          >
            {() => (
              <MyReportsScreen
                reports={myReports}
                blocklist={blocklist}
                allowlistSet={allowlistSet}
                loading={loading}
                onVote={voteOnReport}
                onUnblock={handleUnblock}
                onReBlock={handleReBlock}
                onRemoveReport={handleRemoveReport}
                openReportForNumber={openReportForNumber}
              />
            )}
          </Tab.Screen>
          <Tab.Screen
            name="NumberSearch"
            options={{
              title: 'Search',
              tabBarIcon: ({ color, size }) => <Ionicons name="search" size={size} color={color} />,
            }}
          >
            {() => (
              <NumberSearchScreen
                servers={servers}
                blocklist={blocklist}
                allowlistSet={allowlistSet}
                recentCalls={recentCalls}
                onVote={voteOnReport}
                onUnblock={handleUnblock}
                onReBlock={handleReBlock}
                onRemoveReport={handleRemoveReport}
                openReportForNumber={openReportForNumber}
                refreshTrigger={searchRefreshTrigger}
              />
            )}
          </Tab.Screen>
          <Tab.Screen
            name="Blocklist"
            options={{
              title: 'Blocklist',
              tabBarIcon: ({ color, size }) => <Ionicons name="shield-checkmark" size={size} color={color} />,
            }}
          >
            {() => (
              <BlocklistScreen
                blockerEnabled={blockerEnabled}
                onBlockerChange={setBlockerEnabled}
                onRequestCallScreening={handleRequestCallScreening}
                activeCount={activeCount}
                reports={reportsWithReceivedCount}
                blocklist={blocklist}
                allowlistSet={allowlistSet}
                serverOnline={serverOnline}
                lastBlocklistUpdate={lastBlocklistUpdate}
                onRefreshBlocklist={fetchBlocklist}
                serverConfig={serverConfig}
                blockAll={blockAll}
                rateBasedBlock={rateBasedBlock}
                onRateBasedBlockChange={setRateBasedBlock}
                blockSurelySpam={blockSurelySpam}
                blockSurelyTelemarketer={blockSurelyTelemarketer}
                blockSurelyHarassment={blockSurelyHarassment}
                blockSurelyScam={blockSurelyScam}
                onBlockSurelySpamChange={setBlockSurely('block_surely_spam')}
                onBlockSurelyTelemarketerChange={setBlockSurely('block_surely_telemarketer')}
                onBlockSurelyHarassmentChange={setBlockSurely('block_surely_harassment')}
                onBlockSurelyScamChange={setBlockSurely('block_surely_scam')}
                onBlockAllChange={setBlockAll}
                blockRegional={blockRegional}
                onBlockRegionalChange={setBlockRegional}
                homeRegion={homeRegion}
                onHomeRegionChange={setHomeRegion}
                loading={loading}
                onSearch={() => navigationRef.isReady() && navigationRef.navigate('NumberSearch')}
                onReport={() => setShowReport(true)}
                onVote={voteOnReport}
                onUnblock={handleUnblock}
                onReBlock={handleReBlock}
                onRemoveReport={handleRemoveReport}
                personalBlocklist={personalBlocklist}
                onAddPersonalBlock={handleAddPersonalBlock}
                onRemovePersonalBlock={handleRemovePersonalBlock}
                showAddPersonal={showAddPersonal}
                setShowAddPersonal={setShowAddPersonal}
                personalNumber={personalNumber}
                setPersonalNumber={setPersonalNumber}
                allowlist={allowlist}
                onAddTrusted={handleAddTrusted}
                onRemoveTrusted={handleRemoveTrusted}
                showAddTrusted={showAddTrusted}
                setShowAddTrusted={setShowAddTrusted}
                trustedNumber={trustedNumber}
                setTrustedNumber={setTrustedNumber}
                servers={servers}
                onAddServer={() => setShowAddServer(true)}
                onToggleServer={(id) => setServers((s) => s.map((x) => (x.id === id ? { ...x, isActive: !x.isActive } : x)))}
                onRemoveServer={removeServer}
              />
            )}
          </Tab.Screen>
        </Tab.Navigator>
      </NavigationContainer>

      <Modal visible={showAddServer} animationType="slide" transparent>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={modalStyles.overlay}>
          <View style={modalStyles.content}>
            <View style={modalStyles.handle} />
            <Text style={modalStyles.title}>Add blocklist server</Text>
            <Text style={modalStyles.desc}>Enter the federation endpoint URL</Text>
            <TextInput
              style={modalStyles.input}
              placeholder="https://blocklist.example.com"
              placeholderTextColor={COLORS.textMuted}
              value={newServerUrl}
              onChangeText={setNewServerUrl}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />
            <TextInput
              style={modalStyles.input}
              placeholder="Display name (optional)"
              placeholderTextColor={COLORS.textMuted}
              value={newServerName}
              onChangeText={setNewServerName}
            />
            <View style={modalStyles.actions}>
              <TouchableOpacity style={modalStyles.cancel} onPress={() => setShowAddServer(false)}>
                <Text style={modalStyles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[modalStyles.add, !newServerUrl.trim() && modalStyles.addDisabled]}
                onPress={addServer}
                disabled={!newServerUrl.trim()}
              >
                <Text style={modalStyles.addText}>Add server</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={showReport} animationType="slide" transparent>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={modalStyles.overlay}>
          <View style={modalStyles.content}>
            <View style={modalStyles.handle} />
            <Text style={modalStyles.title}>Report number</Text>
            <Text style={modalStyles.desc}>
              Report numbers from your recent received calls only (incoming or missed).
            </Text>
            <TextInput
              style={modalStyles.input}
              placeholder="+1 555 123 4567"
              placeholderTextColor={COLORS.textMuted}
              value={reportNumber}
              onChangeText={setReportNumber}
              keyboardType="phone-pad"
            />
            <Text style={modalStyles.typeLabel}>Description (optional)</Text>
            <TextInput
              style={[modalStyles.input, modalStyles.inputMultiline]}
              placeholder="e.g. Robot voice about car warranty"
              placeholderTextColor={COLORS.textMuted}
              value={reportDescription}
              onChangeText={setReportDescription}
              multiline
              numberOfLines={2}
            />
            <Text style={modalStyles.typeLabel}>Block type</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={modalStyles.typeScroll}>
              {BLOCK_TYPES.map((t) => (
                <TouchableOpacity
                  key={t}
                  style={[modalStyles.typeChip, reportType === t && modalStyles.typeChipActive]}
                  onPress={() => setReportType(t)}
                >
                  <Text style={[modalStyles.typeChipText, reportType === t && modalStyles.typeChipTextActive]}>{t}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <Text style={modalStyles.typeLabel}>Server</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={modalStyles.typeScroll}>
              {servers.filter((s) => s.isActive).map((s) => (
                <TouchableOpacity
                  key={s.id}
                  style={[modalStyles.typeChip, reportServerId === s.id && modalStyles.typeChipActive]}
                  onPress={() => setReportServerId(s.id)}
                >
                  <Text style={[modalStyles.typeChipText, reportServerId === s.id && modalStyles.typeChipTextActive]}>{s.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <View style={modalStyles.actions}>
              <TouchableOpacity style={modalStyles.cancel} onPress={() => setShowReport(false)}>
                <Text style={modalStyles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[modalStyles.add, !reportNumber.trim() && modalStyles.addDisabled]}
                onPress={submitReport}
                disabled={!reportNumber.trim()}
              >
                <Text style={modalStyles.addText}>Report & vote</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
});

const modalStyles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  content: {
    backgroundColor: COLORS.surfaceElevated,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  handle: { width: 36, height: 4, backgroundColor: COLORS.border, borderRadius: 2, alignSelf: 'center', marginBottom: 24 },
  title: { fontSize: 20, fontWeight: '700', color: COLORS.text, marginBottom: 8 },
  desc: { fontSize: 14, color: COLORS.textMuted, marginBottom: 20 },
  input: {
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: COLORS.text,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  inputMultiline: { minHeight: 60, textAlignVertical: 'top' },
  typeLabel: { fontSize: 15, fontWeight: '600', color: COLORS.text, marginBottom: 12 },
  typeScroll: { marginBottom: 24 },
  typeChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
  },
  typeChipActive: { backgroundColor: COLORS.accent, borderColor: COLORS.accent },
  typeChipText: { fontSize: 14, color: COLORS.textMuted },
  typeChipTextActive: { color: '#fff', fontWeight: '600' },
  actions: { flexDirection: 'row', gap: 12, marginTop: 8 },
  cancel: { flex: 1, padding: 16, alignItems: 'center', borderRadius: 12, backgroundColor: COLORS.surface },
  cancelText: { fontSize: 16, fontWeight: '600', color: COLORS.textMuted },
  add: { flex: 1, padding: 16, alignItems: 'center', borderRadius: 12, backgroundColor: COLORS.accent },
  addDisabled: { opacity: 0.5 },
  addText: { fontSize: 16, fontWeight: '600', color: '#fff' },
});
