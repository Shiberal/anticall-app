import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  Keyboard,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiFetch } from '../utils/api';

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

export default function NumberSearchScreen({
  servers,
  blocklist,
  allowlistSet,
  recentCalls,
  onVote,
  onUnblock,
  onReBlock,
  onRemoveReport,
  openReportForNumber,
  refreshTrigger,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);

  const fetchSearchResults = useCallback(async () => {
    const activeServer = servers.find((s) => s.isActive);
    if (!activeServer) return;
    try {
      setSearchLoading(true);
      const params = new URLSearchParams({ limit: '200' });
      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      const data = await apiFetch(`${activeServer.endpoint}/reports?${params}`);
      const withVotes = data.map((r) => ({
        ...r,
        votes: r.votes ?? 0,
        votesUp: r.votesUp ?? 0,
        votesDown: r.votesDown ?? 0,
        scoreRatio: r.scoreRatio,
        scoreStatus: r.scoreStatus,
      }));
      setSearchResults([...withVotes].sort((a, b) => (b.votes || 0) - (a.votes || 0)));
    } catch (error) {
      console.error('Failed to search reports:', error);
      setSearchResults([]);
    } finally {
      setSearchLoading(false);
    }
  }, [servers, searchQuery]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchSearchResults();
    }, 300);
    return () => clearTimeout(timer);
  }, [fetchSearchResults, refreshTrigger]);

  const recentCallNumbers = new Set(recentCalls.map((c) => normalizePhoneNumber(c.number || '')));
  const canInteractWithReport = (r) => r.isMine || recentCallNumbers.has(normalizePhoneNumber(r.number || ''));
  const receivedCallsCountMap = recentCalls
    .filter((c) => c.type === 'incoming' || c.type === 'missed')
    .reduce((acc, c) => {
      const n = normalizePhoneNumber(c.number || '');
      acc.set(n, (acc.get(n) || 0) + 1);
      return acc;
    }, new Map());
  const blocklistByNumber = new Map();
  (blocklist || []).forEach((e) => {
    const n = normalizePhoneNumber(e.number);
    if (!blocklistByNumber.has(n)) blocklistByNumber.set(n, e);
  });

  const resultsWithMeta = searchResults
    .filter(canInteractWithReport)
    .map((r) => ({
      ...r,
      receivedCount: receivedCallsCountMap.get(normalizePhoneNumber(r.number || '')) ?? 0,
    }));

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <Ionicons name="search" size={32} color={COLORS.accent} />
        </View>
        <Text style={styles.title}>Number search</Text>
        <Text style={styles.subtitle}>Look up reported numbers</Text>
      </View>

      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={22} color={COLORS.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Enter phone number or partial..."
          placeholderTextColor={COLORS.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
          keyboardType="phone-pad"
          returnKeyType="search"
          onSubmitEditing={() => Keyboard.dismiss()}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={12}>
            <Ionicons name="close-circle" size={22} color={COLORS.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      {searchLoading && (
        <ActivityIndicator color={COLORS.accent} size="large" style={styles.loader} />
      )}

      <ScrollView
        style={styles.resultsScroll}
        contentContainerStyle={styles.resultsContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {!searchLoading && resultsWithMeta.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="call-outline" size={48} color={COLORS.textMuted} />
            <Text style={styles.emptyTitle}>
              {searchQuery.trim() ? 'No results found' : 'Search for a number'}
            </Text>
            <Text style={styles.emptyDesc}>
              {searchQuery.trim()
                ? 'Try a different number or partial match (e.g. area code)'
                : 'Enter a phone number to check if it has been reported'}
            </Text>
          </View>
        )}

        {!searchLoading &&
          resultsWithMeta.map((r) => {
            const n = normalizePhoneNumber(r.number || '');
            const blockEntry = blocklistByNumber.get(n);
            const isInBlocklist = !!blockEntry;
            const isUnblocked = allowlistSet && allowlistSet.has(n);
            const tier = blockEntry?.tier;

            return (
              <View key={r.id} style={styles.resultItem}>
                <View style={styles.typeBadgeWrap}>
                  <View style={styles.typeBadge}>
                    <Text style={styles.typeText}>{r.type}</Text>
                  </View>
                  {tier && tier !== 'default' && (
                    <View style={[styles.typeBadge, styles.tierBadge]}>
                      <Text style={styles.tierText}>{tier.replace(/_/g, ' ')}</Text>
                    </View>
                  )}
                </View>
                <View style={styles.resultMain}>
                  <View style={styles.resultRow}>
                    <View style={styles.resultRowLeft}>
                      <Text style={styles.resultNumber} numberOfLines={1}>
                        {r.number}
                      </Text>
                      {r.receivedCount > 0 && (
                        <Text style={styles.receivedBadge}>
                          {r.receivedCount} call{r.receivedCount !== 1 ? 's' : ''}
                        </Text>
                      )}
                    </View>
                  </View>
                  {r.description ? (
                    <Text style={styles.resultDesc} numberOfLines={2}>
                      {r.description}
                    </Text>
                  ) : null}
                  {r.scoreRatio != null && (
                    <Text style={styles.scoreText}>
                      {r.scoreRatio.toFixed(2)} · {r.scoreStatus}
                    </Text>
                  )}
                </View>
                <View style={styles.resultActions}>
                  {r.isMine && onRemoveReport && (
                    <TouchableOpacity style={styles.removeBtn} onPress={() => onRemoveReport(r.id)}>
                      <Ionicons name="trash-outline" size={16} color={COLORS.accent} />
                    </TouchableOpacity>
                  )}
                  {isInBlocklist && !isUnblocked && onUnblock && (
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
                      <Text style={styles.voteCount}>{r.votesUp ?? 0}</Text>
                      <View style={styles.voteDivider} />
                      <TouchableOpacity style={styles.voteBtn} onPress={() => onVote(r.id, -1)}>
                        <Ionicons name="thumbs-down" size={14} color={COLORS.textMuted} />
                      </TouchableOpacity>
                      <Text style={styles.voteCount}>{r.votesDown ?? 0}</Text>
                    </>
                  ) : (
                    <View style={styles.voteReadOnly}>
                      <Ionicons name="thumbs-up" size={14} color={COLORS.textMuted} />
                      <Text style={styles.voteCount}>{r.votesUp ?? 0}</Text>
                      <View style={styles.voteDivider} />
                      <Ionicons name="thumbs-down" size={14} color={COLORS.textMuted} />
                      <Text style={styles.voteCount}>{r.votesDown ?? 0}</Text>
                    </View>
                  )}
                </View>
              </View>
            );
          })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { alignItems: 'center', marginTop: 24, marginBottom: 20 },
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
    marginHorizontal: 24,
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
  loader: { marginVertical: 24 },
  resultsScroll: { flex: 1 },
  resultsContent: { paddingHorizontal: 24, paddingBottom: 48 },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: COLORS.text, marginTop: 16 },
  emptyDesc: {
    fontSize: 14,
    color: COLORS.textMuted,
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 32,
  },
  resultItem: {
    backgroundColor: COLORS.surface,
    padding: 16,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    position: 'relative',
    minHeight: 90,
  },
  resultMain: { flex: 1, flexDirection: 'column' },
  resultRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 4, paddingRight: 100 },
  resultRowLeft: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  typeBadgeWrap: {
    position: 'absolute', top: 12, right: 12, flexDirection: 'row', alignItems: 'center', gap: 6,
  },
  resultNumber: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  typeBadge: {
    backgroundColor: COLORS.surfaceElevated,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 10,
    minWidth: 80,
    alignItems: 'center',
  },
  typeText: { fontSize: 12, color: COLORS.textMuted, textTransform: 'uppercase' },
  tierBadge: { backgroundColor: 'rgba(255,59,48,0.2)' },
  tierText: { fontSize: 11, color: COLORS.accent, textTransform: 'capitalize' },
  receivedBadge: { fontSize: 12, color: COLORS.accent },
  resultDesc: { fontSize: 13, color: COLORS.textMuted, fontStyle: 'italic' },
  scoreText: {
    fontSize: 11,
    color: COLORS.warning,
    marginTop: 4,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  resultActions: {
    alignSelf: 'flex-end',
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  unblockBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(52,199,89,0.15)',
  },
  unblockBtnText: { fontSize: 12, fontWeight: '600', color: COLORS.success },
  removeBtn: { padding: 4, marginRight: 4 },
  reblockBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(255,59,48,0.15)',
  },
  reblockBtnText: { fontSize: 12, fontWeight: '600', color: COLORS.accent },
  reportBtn: { padding: 4 },
  voteBtn: { padding: 4 },
  voteCount: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  voteDivider: { width: 1, height: 14, backgroundColor: COLORS.border, marginHorizontal: 4 },
  voteReadOnly: {
    flexDirection: 'row', alignItems: 'center', gap: 8, opacity: 0.7,
  },
});
