import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Platform,
  StyleSheet,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

const COLORS = {
  bg: '#0A0A0C',
  surface: '#141418',
  border: '#2A2A32',
  text: '#F5F5F7',
  textMuted: '#8E8E93',
  accent: '#FF3B30',
  success: '#34C759',
};

function formatTimeAgo(date) {
  const now = Date.now();
  const diff = now - date.getTime();
  if (diff < 60000) return 'Just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  if (diff < 604800000) return `${Math.floor(diff / 86400000)}d ago`;
  return date.toLocaleDateString();
}

function normalizePhoneNumber(num) {
  const digits = (num || '').toString().replace(/\D/g, '');
  if (digits.length < 10) return digits;
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith('1')) return `+1${digits.slice(1)}`;
  return `+${digits}`;
}

export default function RecentCallsScreen({
  recentCalls,
  loading,
  onRefresh,
  onReport,
  onAddTrusted,
  onAddPersonalBlock,
  blockedOrReportedSet,
}) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Recent calls</Text>
        <Text style={styles.subtitle}>Tap Report to add a number to the blocklist</Text>
      </View>
      <TouchableOpacity style={styles.refreshBtn} onPress={onRefresh} disabled={loading}>
        <Ionicons name="refresh" size={20} color={COLORS.accent} />
        <Text style={styles.refreshBtnText}>Refresh</Text>
      </TouchableOpacity>
      {loading && <ActivityIndicator color={COLORS.accent} style={styles.loader} />}
      {!loading && recentCalls.length === 0 && Platform.OS === 'android' && (
        <Text style={styles.empty}>No recent calls</Text>
      )}
      {!loading && Platform.OS !== 'android' && (
        <Text style={styles.empty}>Call log available on Android only</Text>
      )}
      <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
        {!loading && recentCalls.map((call, idx) => {
          const date = new Date(call.date);
          const timeAgo = formatTimeAgo(date);
          const typeIcon = call.type === 'missed' ? 'call-missed' : call.type === 'outgoing' ? 'call-made' : 'call-received';
          const isBlockedOrReported = blockedOrReportedSet?.has(normalizePhoneNumber(call.number));
          return (
            <View key={`${call.number}-${idx}`} style={styles.callItem}>
              <View style={styles.callTypeBadgeWrap}>
                <View style={styles.callTypeBadge}>
                  <MaterialCommunityIcons name={typeIcon} size={16} color={call.type === 'missed' ? COLORS.accent : COLORS.textMuted} />
                  <Text style={styles.callTypeText}>{call.type}</Text>
                </View>
                <Text style={styles.timeBadge}>{timeAgo}</Text>
              </View>
              <View style={styles.callMain}>
                <View style={styles.callRow}>
                  <Text style={[styles.number, isBlockedOrReported && styles.numberBlocked]}>{call.number}</Text>
                </View>
                {isBlockedOrReported && (
                  <Text style={styles.statusText}>Blocked or reported</Text>
                )}
              </View>
              <View style={styles.callActions}>
                {onAddTrusted && (
                  <TouchableOpacity style={styles.trustedBtn} onPress={() => onAddTrusted(call.number)}>
                    <Ionicons name="shield-checkmark" size={18} color={COLORS.success} />
                  </TouchableOpacity>
                )}
                {onAddPersonalBlock && !isBlockedOrReported && (
                  <TouchableOpacity style={styles.blockBtn} onPress={() => onAddPersonalBlock(call.number)}>
                    <Ionicons name="ban" size={18} color={COLORS.accent} />
                  </TouchableOpacity>
                )}
                {(call.type === 'incoming' || call.type === 'missed') && (
                  <TouchableOpacity style={styles.reportBtn} onPress={() => onReport(call.number)}>
                    <Ionicons name="flag-outline" size={18} color={COLORS.accent} />
                  </TouchableOpacity>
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
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    padding: 24,
  },
  header: {
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 15,
    color: COLORS.textMuted,
    marginTop: 4,
  },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 20,
  },
  refreshBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.accent,
  },
  loader: {
    marginVertical: 24,
  },
  empty: {
    fontSize: 15,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 48,
  },
  list: {
    flex: 1,
  },
  callItem: {
    backgroundColor: COLORS.surface,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
    position: 'relative',
    minHeight: 120,
  },
  callMain: {
    flex: 1,
    flexDirection: 'column',
    gap: 4,
    paddingRight: 100,
  },
  callRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  callTypeBadgeWrap: {
    position: 'absolute',
    top: 12,
    right: 12,
    alignItems: 'flex-end',
    gap: 4,
  },
  callTypeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  callTypeText: {
    fontSize: 11,
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  timeBadge: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  number: {
    fontSize: 17,
    fontWeight: '600',
    color: COLORS.text,
  },
  numberBlocked: {
    color: COLORS.accent,
  },
  statusText: {
    fontSize: 13,
    color: COLORS.accent,
    fontStyle: 'italic',
  },
  callActions: {
    alignSelf: 'flex-end',
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  trustedBtn: {
    padding: 8,
    backgroundColor: 'rgba(52,199,89,0.12)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.success,
  },
  reportBtn: {
    padding: 8,
    backgroundColor: 'rgba(255,59,48,0.12)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.accent,
  },
  blockBtn: {
    padding: 8,
    backgroundColor: 'rgba(255,59,48,0.12)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.accent,
  },
});
