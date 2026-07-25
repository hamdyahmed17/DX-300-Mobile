import React, { useState, useEffect } from 'react';
import {
  Modal, View, Text, StyleSheet, TouchableOpacity, FlatList, ScrollView,
} from 'react-native';
import { useTelemetry, LogEntry } from '../hooks/useTelemetry';
import { COLORS } from '../utils/colors';

const CAT_COLORS: Record<string, string> = {
  ERR: COLORS.danger,
  ODID: COLORS.accent,
  LORA: COLORS.purple,
  BLE: COLORS.warning,
  SYS: COLORS.safe,
};

interface Props { visible: boolean; onClose: () => void; }

export default function SystemLogModal({ visible, onClose }: Props) {
  const { logs, clearLogs } = useTelemetry();
  const [filter, setFilter] = useState('ALL');

  const filtered = filter === 'ALL' ? logs : logs.filter((l) => l.cat.toUpperCase() === filter);
  const categories = ['ALL', 'SYS', 'ODID', 'BLE', 'LORA', 'ERR'];

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>📋 DX-300 System Log Console</Text>
          <Text style={styles.logCount}>{logs.length} entries</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Text style={styles.closeBtnText}>✕</Text>
          </TouchableOpacity>
        </View>

        {/* Filter bar */}
        <View style={styles.filterRow}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }}>
            {categories.map((cat) => (
              <TouchableOpacity key={cat} onPress={() => setFilter(cat)}
                style={[styles.filterBtn, filter === cat && styles.filterBtnActive]}>
                <Text style={[styles.filterText, filter === cat && { color: COLORS.textwhite }]}>{cat}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <TouchableOpacity onPress={clearLogs} style={styles.clearBtn}>
            <Text style={styles.clearBtnText}>🗑 Clear</Text>
          </TouchableOpacity>
        </View>

        {/* Log entries */}
        {filtered.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No log entries. Connect to backend to stream logs.</Text>
          </View>
        ) : (
          <FlatList
            data={[...filtered].reverse()}
            keyExtractor={(l) => l.id.toString()}
            renderItem={({ item }) => (
              <View style={styles.logRow}>
                <Text style={styles.logTime}>{item.time}</Text>
                <View style={[styles.catBadge, { borderColor: `${CAT_COLORS[item.cat] || COLORS.safe}60`, backgroundColor: `${CAT_COLORS[item.cat] || COLORS.safe}20` }]}>
                  <Text style={[styles.catText, { color: CAT_COLORS[item.cat] || COLORS.safe }]}>{item.cat}</Text>
                </View>
                <Text style={styles.logMsg} numberOfLines={2}>{item.msg}</Text>
              </View>
            )}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            contentContainerStyle={{ paddingBottom: 20 }}
          />
        )}

        <View style={styles.footer}>
          <Text style={styles.footerText}>DX-300 Real-Time Telemetry Stream Logger</Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.appbg },
  header: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.panelheader, padding: 14, borderBottomWidth: 1, borderBottomColor: COLORS.panelborder, gap: 8 },
  headerTitle: { color: COLORS.textwhite, fontWeight: 'bold', fontSize: 13, flex: 1, fontFamily: 'monospace' },
  logCount: { color: COLORS.accent, fontSize: 12, fontFamily: 'monospace' },
  closeBtn: { padding: 6 },
  closeBtnText: { color: COLORS.textmuted, fontSize: 16, fontWeight: 'bold' },
  filterRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.appbg, paddingHorizontal: 10, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: COLORS.panelborder, gap: 8 },
  filterBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 3, borderWidth: 1, borderColor: COLORS.panelborder, marginRight: 4 },
  filterBtnActive: { backgroundColor: COLORS.accent, borderColor: COLORS.accent },
  filterText: { color: COLORS.textmuted, fontSize: 10, fontWeight: 'bold', fontFamily: 'monospace' },
  clearBtn: { paddingHorizontal: 10, paddingVertical: 5, backgroundColor: 'rgba(239,68,68,0.15)', borderWidth: 1, borderColor: 'rgba(239,68,68,0.4)', borderRadius: 3 },
  clearBtnText: { color: COLORS.danger, fontSize: 10, fontWeight: 'bold', fontFamily: 'monospace' },
  logRow: { flexDirection: 'row', alignItems: 'flex-start', padding: 8, gap: 6 },
  logTime: { color: COLORS.textmuted, fontSize: 10, fontFamily: 'monospace', minWidth: 70 },
  catBadge: { borderWidth: 1, paddingHorizontal: 5, paddingVertical: 2, borderRadius: 3, minWidth: 38, alignItems: 'center' },
  catText: { fontSize: 9, fontWeight: 'bold', fontFamily: 'monospace' },
  logMsg: { color: COLORS.textbody, fontSize: 10, fontFamily: 'monospace', flex: 1 },
  separator: { height: 1, backgroundColor: 'rgba(26,54,93,0.3)' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { color: COLORS.textmuted, fontFamily: 'monospace', fontSize: 12, textAlign: 'center', padding: 20 },
  footer: { backgroundColor: COLORS.panelheader, padding: 10, borderTopWidth: 1, borderTopColor: COLORS.panelborder },
  footerText: { color: COLORS.textmuted, fontSize: 10, fontFamily: 'monospace', textAlign: 'right' },
});
