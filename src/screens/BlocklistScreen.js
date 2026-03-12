import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Switch,
  ScrollView,
  Platform,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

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
  warning: '#FF9500',
};

const REGIONS = [
  { code: '+1', label: 'US/Canada' },
  { code: '+44', label: 'UK' },
  { code: '+33', label: 'France' },
  { code: '+49', label: 'Germany' },
  { code: '+81', label: 'Japan' },
  { code: '+86', label: 'China' },
  { code: '+91', label: 'India' },
  { code: '+7', label: 'Russia' },
  { code: '+61', label: 'Australia' },
  { code: '+34', label: 'Spain' },
  { code: '+39', label: 'Italy' },
  { code: '+55', label: 'Brazil' },
  { code: '+52', label: 'Mexico' },
];

export default function BlocklistScreen({
  blockerEnabled,
  onBlockerChange,
  onRequestCallScreening,
  activeCount,
  reports,
  blocklist,
  allowlistSet,
  serverOnline,
  lastBlocklistUpdate,
  onRefreshBlocklist,
  serverConfig,
  blockAll,
  onBlockAllChange,
  rateBasedBlock,
  onRateBasedBlockChange,
  blockSurelySpam,
  blockSurelyTelemarketer,
  blockSurelyHarassment,
  blockSurelyScam,
  onBlockSurelySpamChange,
  onBlockSurelyTelemarketerChange,
  onBlockSurelyHarassmentChange,
  onBlockSurelyScamChange,
  blockRegional,
  onBlockRegionalChange,
  homeRegion,
  onHomeRegionChange,
  loading,
  onSearch,
  onReport,
  onVote,
  onUnblock,
  onReBlock,
  onRemoveReport,
  personalBlocklist,
  onAddPersonalBlock,
  onRemovePersonalBlock,
  showAddPersonal,
  setShowAddPersonal,
  personalNumber,
  setPersonalNumber,
  allowlist,
  onAddTrusted,
  onRemoveTrusted,
  showAddTrusted,
  setShowAddTrusted,
  trustedNumber,
  setTrustedNumber,
  servers,
  onAddServer,
  onToggleServer,
  onRemoveServer,
}) {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <Ionicons name="shield-checkmark" size={32} color={COLORS.accent} />
        </View>
        <Text style={styles.title}>Anticall</Text>
        <Text style={styles.subtitle}>Blocklist & settings</Text>
      </View>

      <View style={styles.card}>
        <View style={styles.cardRow}>
          <View style={styles.cardLabel}>
            <Ionicons name="call" size={20} color={COLORS.textMuted} />
            <Text style={styles.cardTitle}>Block unknown calls</Text>
          </View>
          <Switch
            value={blockerEnabled}
            onValueChange={onBlockerChange}
            trackColor={{ false: COLORS.border, true: COLORS.accentDim }}
            thumbColor={blockerEnabled ? COLORS.accent : COLORS.textMuted}
          />
        </View>
        <View style={[styles.statusBadge, blockerEnabled && styles.statusBadgeOn]}>
          <View style={[styles.statusDot, blockerEnabled && styles.statusDotOn]} />
          <Text style={styles.statusText}>
            {blockerEnabled ? 'Active – blocking spam & scam calls' : 'Paused'}
          </Text>
        </View>
        {Platform.OS === 'android' && blockerEnabled && (
          <TouchableOpacity style={styles.callScreeningBtn} onPress={onRequestCallScreening}>
            <Ionicons name="call" size={16} color={COLORS.accent} />
            <Text style={styles.callScreeningBtnText}>Set as call screening app</Text>
          </TouchableOpacity>
        )}
      </View>

      {blockerEnabled && (
        <View style={[styles.card, { marginTop: 16 }]}>
          <View style={styles.cardRow}>
            <View style={styles.cardLabel}>
              <Ionicons name="ban" size={20} color={COLORS.textMuted} />
              <Text style={styles.cardTitle}>Block all unknown calls</Text>
            </View>
            <Switch
              value={blockAll}
              onValueChange={onBlockAllChange}
              trackColor={{ false: COLORS.border, true: COLORS.accentDim }}
              thumbColor={blockAll ? COLORS.accent : COLORS.textMuted}
            />
          </View>
          <Text style={styles.regionalHint}>Block every call except trusted numbers</Text>
        </View>
      )}

      {blockerEnabled && (
        <View style={[styles.card, { marginTop: 16 }]}>
          <View style={styles.cardRow}>
            <View style={styles.cardLabel}>
              <Ionicons name="globe-outline" size={20} color={COLORS.textMuted} />
              <Text style={styles.cardTitle}>Block international calls</Text>
            </View>
            <Switch
              value={blockRegional}
              onValueChange={onBlockRegionalChange}
              trackColor={{ false: COLORS.border, true: COLORS.accentDim }}
              thumbColor={blockRegional ? COLORS.accent : COLORS.textMuted}
            />
          </View>
          <Text style={styles.regionalHint}>Block calls from outside your region</Text>
          {blockRegional && onHomeRegionChange && (
            <View style={styles.regionRow}>
              <Text style={styles.regionLabel}>Home region:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.regionScroll}>
                {REGIONS.map((r) => (
                  <TouchableOpacity
                    key={r.code}
                    style={[styles.regionChip, homeRegion === r.code && styles.regionChipActive]}
                    onPress={() => onHomeRegionChange(r.code)}
                  >
                    <Text style={[styles.regionChipText, homeRegion === r.code && styles.regionChipTextActive]}>{r.code} {r.label}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </View>
      )}

      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <Text style={styles.statValue}>{activeCount}</Text>
          <Text style={styles.statLabel}>Servers</Text>
        </View>
      </View>

      <View style={styles.serverStatusCard}>
        <View style={styles.serverStatusRow}>
          <View style={styles.serverStatusLabel}>
            <View style={[styles.statusDot, serverOnline === true && styles.statusDotOnline, serverOnline === false && styles.statusDotOffline]} />
            <Text style={styles.serverStatusText}>
              {serverOnline === true ? 'Server online' : serverOnline === false ? 'Server offline (using cache)' : activeCount === 0 ? 'No active server' : 'Checking…'}
            </Text>
          </View>
          {onRefreshBlocklist && (
            <TouchableOpacity style={styles.refreshBlocklistBtn} onPress={onRefreshBlocklist}>
              <Ionicons name="refresh" size={18} color={COLORS.accent} />
              <Text style={styles.refreshBlocklistText}>Refresh</Text>
            </TouchableOpacity>
          )}
        </View>
        {lastBlocklistUpdate != null && (
          <Text style={styles.lastUpdateText}>
            Last update: {new Date(lastBlocklistUpdate).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
          </Text>
        )}
      </View>

      {blockerEnabled && (
        <View style={[styles.card, { marginTop: 16 }]}>
          <View style={styles.configRow}>
            <Text style={styles.configLabel}>Rate-based block</Text>
            <Switch
              value={rateBasedBlock}
              onValueChange={onRateBasedBlockChange}
              trackColor={{ false: COLORS.border, true: COLORS.accentDim }}
              thumbColor={rateBasedBlock ? COLORS.accent : COLORS.textMuted}
            />
          </View>
          <Text style={styles.configDesc}>Block reported numbers when vote ratio meets threshold</Text>
          <Text style={[styles.configDesc, { marginTop: 4 }]}>Block by category (when rate-based is on):</Text>
          <View style={styles.configRow}>
            <Text style={styles.configLabel}>Surely spam</Text>
            <Switch
              value={blockSurelySpam}
              onValueChange={onBlockSurelySpamChange}
              trackColor={{ false: COLORS.border, true: COLORS.accentDim }}
              thumbColor={blockSurelySpam ? COLORS.accent : COLORS.textMuted}
            />
          </View>
          <View style={styles.configRow}>
            <Text style={styles.configLabel}>Surely telemarketer</Text>
            <Switch
              value={blockSurelyTelemarketer}
              onValueChange={onBlockSurelyTelemarketerChange}
              trackColor={{ false: COLORS.border, true: COLORS.accentDim }}
              thumbColor={blockSurelyTelemarketer ? COLORS.accent : COLORS.textMuted}
            />
          </View>
          <View style={styles.configRow}>
            <Text style={styles.configLabel}>Surely harassment</Text>
            <Switch
              value={blockSurelyHarassment}
              onValueChange={onBlockSurelyHarassmentChange}
              trackColor={{ false: COLORS.border, true: COLORS.accentDim }}
              thumbColor={blockSurelyHarassment ? COLORS.accent : COLORS.textMuted}
            />
          </View>
          <View style={styles.configRow}>
            <Text style={styles.configLabel}>Surely scam</Text>
            <Switch
              value={blockSurelyScam}
              onValueChange={onBlockSurelyScamChange}
              trackColor={{ false: COLORS.border, true: COLORS.accentDim }}
              thumbColor={blockSurelyScam ? COLORS.accent : COLORS.textMuted}
            />
          </View>
          {serverConfig && (
            <Text style={styles.configHint}>Min votes: spam {serverConfig.minVotesSpam ?? 3}, telemarketer {serverConfig.minVotesTelemarketer ?? 3}, harassment {serverConfig.minVotesHarassment ?? 3}</Text>
          )}
        </View>
      )}

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Trusted numbers</Text>
          <TouchableOpacity style={styles.addBtn} onPress={() => setShowAddTrusted?.(true)}>
            <Ionicons name="add" size={20} color={COLORS.success} />
            <Text style={[styles.addBtnText, { color: COLORS.success }]}>Add</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.sectionDesc}>Always allow calls from these numbers, even if blocked or from another region.</Text>
        {showAddTrusted && (
          <View style={styles.addTrustedRow}>
            <TextInput
              style={styles.trustedInput}
              placeholder="+1 555 123 4567"
              placeholderTextColor={COLORS.textMuted}
              value={trustedNumber}
              onChangeText={setTrustedNumber}
              keyboardType="phone-pad"
              autoFocus
            />
            <TouchableOpacity
              style={[styles.trustedAddBtn, (!trustedNumber || trustedNumber.replace(/\D/g, '').length < 10) && styles.trustedAddBtnDisabled]}
              onPress={() => onAddTrusted && onAddTrusted(trustedNumber)}
              disabled={!trustedNumber || trustedNumber.replace(/\D/g, '').length < 10}
            >
              <Text style={styles.trustedAddBtnText}>Add</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.trustedCancelBtn} onPress={() => setShowAddTrusted?.(false)}>
              <Ionicons name="close" size={20} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>
        )}
        <View style={styles.trustedList}>
          {(allowlist || []).map((num) => (
            <View key={num} style={styles.trustedItem}>
              <Ionicons name="call" size={18} color={COLORS.success} />
              <Text style={styles.trustedNumber}>{num}</Text>
              <TouchableOpacity style={styles.trustedRemove} onPress={() => onRemoveTrusted && onRemoveTrusted(num)} hitSlop={12}>
                <Ionicons name="trash-outline" size={18} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
        {(allowlist || []).length === 0 && !showAddTrusted && (
          <Text style={styles.emptyTrusted}>No trusted numbers yet</Text>
        )}
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Personal blocklist</Text>
          <TouchableOpacity style={styles.addBtn} onPress={() => setShowAddPersonal?.(true)}>
            <Ionicons name="add" size={20} color={COLORS.accent} />
            <Text style={styles.addBtnText}>Add</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.sectionDesc}>Block numbers you add here. Stored on the server for this device.</Text>
        {showAddPersonal && (
          <View style={styles.addTrustedRow}>
            <TextInput
              style={styles.trustedInput}
              placeholder="+1 555 123 4567"
              placeholderTextColor={COLORS.textMuted}
              value={personalNumber}
              onChangeText={setPersonalNumber}
              keyboardType="phone-pad"
              autoFocus
            />
            <TouchableOpacity
              style={[styles.trustedAddBtn, (!personalNumber || personalNumber.replace(/\D/g, '').length < 10) && styles.trustedAddBtnDisabled]}
              onPress={() => {
                if (onAddPersonalBlock && personalNumber && personalNumber.replace(/\D/g, '').length >= 10) {
                  onAddPersonalBlock(personalNumber);
                  setPersonalNumber?.('');
                  setShowAddPersonal?.(false);
                }
              }}
              disabled={!personalNumber || personalNumber.replace(/\D/g, '').length < 10}
            >
              <Text style={styles.trustedAddBtnText}>Add</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.trustedCancelBtn} onPress={() => setShowAddPersonal?.(false)}>
              <Ionicons name="close" size={20} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>
        )}
        <View style={styles.trustedList}>
          {(personalBlocklist || []).map((e) => (
            <View key={e.number} style={styles.trustedItem}>
              <Ionicons name="ban" size={18} color={COLORS.accent} />
              <Text style={styles.trustedNumber}>{e.number}</Text>
              <TouchableOpacity style={styles.trustedRemove} onPress={() => onRemovePersonalBlock?.(e.number)} hitSlop={12}>
                <Ionicons name="trash-outline" size={18} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
        {(personalBlocklist || []).length === 0 && !showAddPersonal && (
          <Text style={styles.emptyTrusted}>No personal blocks yet</Text>
        )}
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Blocklist servers</Text>
          <TouchableOpacity style={styles.addBtn} onPress={onAddServer}>
            <Ionicons name="add" size={22} color={COLORS.accent} />
            <Text style={styles.addBtnText}>Add</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.sectionDesc}>Federated servers sync blocklist data.</Text>
        <View style={styles.serverList}>
          {servers.map((s) => (
            <View key={s.id} style={styles.serverItem}>
              <TouchableOpacity style={styles.serverToggle} onPress={() => onToggleServer(s.id)} activeOpacity={0.7}>
                <View style={[styles.serverDot, s.isActive && styles.serverDotActive]} />
                <View style={styles.serverInfo}>
                  <Text style={styles.serverName}>{s.name}</Text>
                  <Text style={styles.serverUrl} numberOfLines={1}>{s.endpoint}</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity style={styles.serverRemove} onPress={() => onRemoveServer(s.id)} hitSlop={12}>
                <Ionicons name="trash-outline" size={20} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </View>

      <Text style={styles.footerHint}>Tiers: regional (block international), surely spam/scam/harassment</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 24, paddingBottom: 48 },
  header: { alignItems: 'center', marginTop: 24, marginBottom: 32 },
  headerIcon: {
    width: 64, height: 64, borderRadius: 20, backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center', justifyContent: 'center', marginBottom: 16,
  },
  title: { fontSize: 28, fontWeight: '700', color: COLORS.text },
  subtitle: { fontSize: 15, color: COLORS.textMuted, marginTop: 4 },
  card: {
    backgroundColor: COLORS.surface, borderRadius: 16, padding: 20,
    borderWidth: 1, borderColor: COLORS.border,
  },
  cardRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardLabel: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cardTitle: { fontSize: 17, fontWeight: '600', color: COLORS.text },
  statusBadge: {
    flexDirection: 'row', alignItems: 'center', marginTop: 16,
    paddingVertical: 10, paddingHorizontal: 14, backgroundColor: COLORS.bg, borderRadius: 10, gap: 10,
  },
  statusBadgeOn: { backgroundColor: 'rgba(52, 199, 89, 0.12)' },
  statusDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.textMuted },
  statusDotOn: { backgroundColor: COLORS.success },
  statusText: { fontSize: 14, color: COLORS.textMuted },
  callScreeningBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12,
    paddingVertical: 10, paddingHorizontal: 14, backgroundColor: COLORS.bg, borderRadius: 10,
  },
  callScreeningBtnText: { fontSize: 14, fontWeight: '600', color: COLORS.accent },
  regionalHint: { fontSize: 13, color: COLORS.textMuted, marginTop: 8 },
  regionRow: { marginTop: 12 },
  regionLabel: { fontSize: 14, color: COLORS.textMuted, marginBottom: 8 },
  regionScroll: { marginHorizontal: -4 },
  regionChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, backgroundColor: COLORS.bg, borderWidth: 1, borderColor: COLORS.border, marginRight: 8 },
  regionChipActive: { backgroundColor: COLORS.accent, borderColor: COLORS.accent },
  regionChipText: { fontSize: 13, color: COLORS.textMuted },
  regionChipTextActive: { color: '#fff', fontWeight: '600' },
  statsRow: {
    flexDirection: 'row', backgroundColor: COLORS.surface, borderRadius: 16, marginTop: 16,
    padding: 20, borderWidth: 1, borderColor: COLORS.border,
  },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 24, fontWeight: '700', color: COLORS.text },
  statLabel: { fontSize: 13, color: COLORS.textMuted, marginTop: 4 },
  statDivider: { width: 1, backgroundColor: COLORS.border },
  serverStatusCard: {
    marginTop: 16,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  serverStatusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  serverStatusLabel: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusDotOnline: { backgroundColor: COLORS.success },
  statusDotOffline: { backgroundColor: COLORS.accent },
  serverStatusText: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  refreshBlocklistBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  refreshBlocklistText: { fontSize: 14, fontWeight: '600', color: COLORS.accent },
  lastUpdateText: { fontSize: 13, color: COLORS.textMuted, marginTop: 8 },
  configTitle: { fontSize: 15, fontWeight: '600', color: COLORS.text, marginBottom: 4 },
  configDesc: { fontSize: 12, color: COLORS.textMuted, marginBottom: 12 },
  configRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10 },
  configHint: { fontSize: 11, color: COLORS.textMuted, marginTop: 8 },
  configLabel: { fontSize: 14, color: COLORS.textMuted },
  configValue: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  section: { marginTop: 32 },
  addTrustedRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  trustedInput: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: COLORS.text,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  trustedAddBtn: { paddingHorizontal: 16, paddingVertical: 14, borderRadius: 12, backgroundColor: COLORS.success },
  trustedAddBtnDisabled: { opacity: 0.5 },
  trustedAddBtnText: { fontSize: 15, fontWeight: '600', color: '#fff' },
  trustedCancelBtn: { padding: 8 },
  trustedList: { gap: 8 },
  trustedItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.surface,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  trustedNumber: { flex: 1, fontSize: 16, fontWeight: '500', color: COLORS.text },
  trustedRemove: { padding: 4 },
  emptyTrusted: { fontSize: 14, color: COLORS.textMuted, fontStyle: 'italic', marginTop: 8 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: COLORS.text },
  sectionActions: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  addBtnText: { fontSize: 15, fontWeight: '600', color: COLORS.accent },
  sectionDesc: { fontSize: 14, color: COLORS.textMuted, marginBottom: 16, lineHeight: 20 },
  votesList: { gap: 10 },
  voteItem: {
    backgroundColor: COLORS.surface, padding: 16, borderRadius: 12, marginBottom: 10, borderWidth: 1, borderColor: COLORS.border,
    position: 'relative',
    minHeight: 90,
  },
  voteMain: { flex: 1, flexDirection: 'column' },
  voteMainRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 4, paddingRight: 100 },
  voteMainLeft: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  voteTypeBadgeWrap: {
    position: 'absolute', top: 12, right: 12, flexDirection: 'row', alignItems: 'center', gap: 6,
  },
  voteNumber: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  voteTypeBadge: {
    backgroundColor: COLORS.surfaceElevated, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 10,
    minWidth: 80, alignItems: 'center',
  },
  voteTypeText: { fontSize: 12, color: COLORS.textMuted, textTransform: 'uppercase', fontWeight: '600' },
  voteDescription: { fontSize: 13, color: COLORS.textMuted, marginTop: 4, fontStyle: 'italic', paddingRight: 16 },
  tierBadge: { backgroundColor: 'rgba(255,59,48,0.2)' },
  tierText: { fontSize: 11, color: COLORS.accent, textTransform: 'capitalize', fontWeight: '600' },
  receivedCountBadge: { fontSize: 12, color: COLORS.accent, fontWeight: '600' },
  removeReportBtn: { padding: 4, marginRight: 4 },
  unblockBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, marginRight: 8, borderRadius: 8, backgroundColor: 'rgba(52,199,89,0.15)' },
  unblockBtnText: { fontSize: 12, fontWeight: '600', color: COLORS.success },
  reblockBtn: { paddingHorizontal: 8, paddingVertical: 4, marginRight: 8, borderRadius: 8, backgroundColor: 'rgba(255,59,48,0.15)' },
  reblockBtnText: { fontSize: 12, fontWeight: '600', color: COLORS.accent },
  voteDebugScore: { fontSize: 11, color: COLORS.warning, marginTop: 4, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  voteActions: {
    alignSelf: 'flex-end',
    marginTop: 4,
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: COLORS.surfaceElevated, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20,
  },
  voteReadOnly: {
    flexDirection: 'row', alignItems: 'center', gap: 8, opacity: 0.7,
  },
  voteBtn: { padding: 4 },
  voteScoreDivider: { width: 1, height: 14, backgroundColor: COLORS.border, marginHorizontal: 4 },
  voteCountText: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  serverList: { gap: 8 },
  serverItem: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.surface, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: COLORS.border,
  },
  serverToggle: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  serverDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.textMuted, opacity: 0.5 },
  serverDotActive: { backgroundColor: COLORS.success, opacity: 1 },
  serverInfo: { flex: 1 },
  serverName: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  serverUrl: { fontSize: 13, color: COLORS.textMuted, marginTop: 2 },
  serverRemove: { padding: 8 },
  footerHint: { fontSize: 13, color: COLORS.textMuted, textAlign: 'center', marginTop: 32, opacity: 0.8 },
});
