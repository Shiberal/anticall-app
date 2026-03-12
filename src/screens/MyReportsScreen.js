import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Platform,
  StyleSheet,
  Keyboard,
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

function normalizePhoneNumber(num) {
  const digits = (num || '').toString().replace(/\D/g, '');
  if (digits.length < 10) return digits;
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith('1')) return `+1${digits.slice(1)}`;
  return `+${digits}`;
}

export default function MyReportsScreen({
  reports,
  blocklist,
  allowlistSet,
  loading,
  onVote,
  onUnblock,
  onReBlock,
  onRemoveReport,
  openReportForNumber,
}) {
  const [searchQuery, setSearchQuery] = useState('');

  const blocklistByNumber = new Map();
  (blocklist || []).forEach((e) => {
    const n = normalizePhoneNumber(e.number);
    if (!blocklistByNumber.has(n)) blocklistByNumber.set(n, e);
  });

  const sortedReports = [...reports].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
  const q = searchQuery.trim().toLowerCase();
  const filteredReports = q
    ? sortedReports.filter(
        (r) =>
          (r.number || '').toLowerCase().includes(q) ||
          (r.type || '').toLowerCase().includes(q) ||
          (r.description || '').toLowerCase().includes(q)
      )
    : sortedReports;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <Ionicons name="flag" size={32} color={COLORS.accent} />
        </View>
        <Text style={styles.title}>My reports</Text>
        <Text style={styles.subtitle}>Numbers you reported</Text>
      </View>

      {loading && <ActivityIndicator color={COLORS.accent} style={{ marginBottom: 16 }} />}

      {reports.length > 0 && (
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={22} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by number, type, or description..."
            placeholderTextColor={COLORS.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
            onSubmitEditing={() => Keyboard.dismiss()}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={12}>
              <Ionicons name="close-circle" size={22} color={COLORS.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      )}

      {!loading && sortedReports.length === 0 && (
        <View style={styles.emptyState}>
          <Ionicons name="flag-outline" size={48} color={COLORS.textMuted} />
          <Text style={styles.emptyTitle}>No reports yet</Text>
          <Text style={styles.emptyDesc}>
            Report spam or scam numbers from your Recent calls to add them here.
          </Text>
        </View>
      )}

      {!loading && sortedReports.length > 0 && filteredReports.length === 0 && (
        <Text style={styles.noResults}>No matching reports</Text>
      )}

      <View style={styles.list}>
        {!loading &&
          filteredReports.map((r) => {
            const blockEntry = blocklistByNumber.get(normalizePhoneNumber(r.number));
            const isBlocked = !!blockEntry;
            const isUnblocked = allowlistSet && allowlistSet.has(normalizePhoneNumber(r.number));
            const tier = blockEntry?.tier;

            return (
              <View key={r.id} style={styles.voteItem}>
                <View style={styles.voteTypeBadgeWrap}>
                  <View style={styles.voteTypeBadge}>
                    <Text style={styles.voteTypeText}>{r.type}</Text>
                  </View>
                  {tier && tier !== 'default' && (
                    <View style={[styles.voteTypeBadge, styles.tierBadge]}>
                      <Text style={styles.tierText}>{tier.replace(/_/g, ' ')}</Text>
                    </View>
                  )}
                </View>
                <View style={styles.voteMain}>
                  <View style={styles.voteMainRow}>
                    <View style={styles.voteMainLeft}>
                      <Text style={styles.voteNumber} numberOfLines={1}>
                        {r.number}
                      </Text>
                      {r.receivedCount > 0 && (
                        <Text style={styles.receivedCountBadge}>
                          {r.receivedCount} call{r.receivedCount !== 1 ? 's' : ''}
                        </Text>
                      )}
                    </View>
                  </View>
                  {r.description ? (
                    <Text style={styles.voteDescription} numberOfLines={2}>
                      {r.description}
                    </Text>
                  ) : null}
                  {r.scoreRatio != null && (
                    <Text style={styles.voteDebugScore}>
                      {r.scoreRatio.toFixed(2)} · {r.scoreStatus}
                    </Text>
                  )}
                </View>
                <View style={styles.voteActions}>
                  {onRemoveReport && (
                    <TouchableOpacity style={styles.removeBtn} onPress={() => onRemoveReport(r.id)}>
                      <Ionicons name="trash-outline" size={16} color={COLORS.accent} />
                    </TouchableOpacity>
                  )}
                  {isBlocked && !isUnblocked && onUnblock && (
                    <TouchableOpacity style={styles.unblockBtn} onPress={() => onUnblock(r.number)}>
                      <Ionicons name="call" size={14} color={COLORS.success} />
                      <Text style={styles.unblockBtnText}>Unblock</Text>
                    </TouchableOpacity>
                  )}
                  {isUnblocked && onReBlock && (
                    <TouchableOpacity style={styles.reblockBtn} onPress={() => onReBlock(r.number)}>
                      <Text style={styles.reblockBtnText}>Block</Text>
                    </TouchableOpacity>
                  )}
                  {openReportForNumber && r.receivedCount > 0 && (
                    <TouchableOpacity
                      style={styles.reportBtn}
                      onPress={() => openReportForNumber(r.number)}
                    >
                      <Ionicons name="flag-outline" size={14} color={COLORS.textMuted} />
                    </TouchableOpacity>
                  )}
                  {r.receivedCount > 0 ? (
                    <>
                      <TouchableOpacity style={styles.voteBtn} onPress={() => onVote(r.id, 1)}>
                        <Ionicons name="thumbs-up" size={14} color={COLORS.textMuted} />
                      </TouchableOpacity>
                      <Text style={styles.voteCountText}>{r.votesUp ?? 0}</Text>
                      <View style={styles.voteScoreDivider} />
                      <TouchableOpacity style={styles.voteBtn} onPress={() => onVote(r.id, -1)}>
                        <Ionicons name="thumbs-down" size={14} color={COLORS.textMuted} />
                      </TouchableOpacity>
                      <Text style={styles.voteCountText}>{r.votesDown ?? 0}</Text>
                    </>
                  ) : (
                    <View style={styles.voteReadOnly}>
                      <Ionicons name="thumbs-up" size={14} color={COLORS.textMuted} />
                      <Text style={styles.voteCountText}>{r.votesUp ?? 0}</Text>
                      <View style={styles.voteScoreDivider} />
                      <Ionicons name="thumbs-down" size={14} color={COLORS.textMuted} />
                      <Text style={styles.voteCountText}>{r.votesDown ?? 0}</Text>
                    </View>
                  )}
                </View>
              </View>
            );
          })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 24, paddingBottom: 48 },
  header: { alignItems: 'center', marginTop: 24, marginBottom: 24 },
  headerIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: { fontSize: 28, fontWeight: '700', color: COLORS.text },
  subtitle: { fontSize: 15, color: COLORS.textMuted, marginTop: 4 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: COLORS.text,
    paddingVertical: 4,
  },
  noResults: { fontSize: 15, color: COLORS.textMuted, textAlign: 'center', marginBottom: 16 },
  emptyState: { alignItems: 'center', paddingVertical: 48 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: COLORS.text, marginTop: 16 },
  emptyDesc: {
    fontSize: 14,
    color: COLORS.textMuted,
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 32,
  },
  list: { gap: 10 },
  voteItem: {
    backgroundColor: COLORS.surface,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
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
    backgroundColor: COLORS.surfaceElevated,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 10,
    minWidth: 80,
    alignItems: 'center',
  },
  voteTypeText: { fontSize: 12, color: COLORS.textMuted, textTransform: 'uppercase' },
  tierBadge: { backgroundColor: 'rgba(255,59,48,0.2)' },
  tierText: { fontSize: 11, color: COLORS.accent, textTransform: 'capitalize' },
  receivedCountBadge: { fontSize: 12, color: COLORS.accent },
  voteDescription: { fontSize: 13, color: COLORS.textMuted, fontStyle: 'italic' },
  voteDebugScore: {
    fontSize: 11,
    color: COLORS.warning,
    marginTop: 4,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  voteActions: {
    alignSelf: 'flex-end',
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surfaceElevated,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  removeBtn: { padding: 4, marginRight: 4 },
  unblockBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(52,199,89,0.15)',
  },
  unblockBtnText: { fontSize: 12, fontWeight: '600', color: COLORS.success },
  reblockBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(255,59,48,0.15)',
  },
  reblockBtnText: { fontSize: 12, fontWeight: '600', color: COLORS.accent },
  reportBtn: { padding: 4 },
  voteBtn: { padding: 4 },
  voteCountText: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  voteScoreDivider: { width: 1, height: 14, backgroundColor: COLORS.border, marginHorizontal: 4 },
  voteReadOnly: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    opacity: 0.7,
  },
});
