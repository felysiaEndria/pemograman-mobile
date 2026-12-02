// Home.js — Dashboard & Daftar Inventory

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getItems, deleteItem, updateStock } from './src/services/api';

export default function Home({ navigation }) {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Modal state untuk transaksi stok cepat
  const [stockModal, setStockModal] = useState({
    visible: false,
    item: null,
    type: 'IN',
    quantity: '',
    notes: '',
  });

  const fetchItems = useCallback(async (keyword = search) => {
    setErrorMsg('');
    try {
      const data = await getItems(keyword);
      setItems(data);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal memuat data inventory');
    }
  }, [search]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      fetchItems(search).finally(() => setLoading(false));
    }, [fetchItems, search]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchItems(search);
    setRefreshing(false);
  };

  const handleDelete = item => {
    Alert.alert(
      'Hapus Barang',
      `Yakin ingin menghapus "${item.name}" (${item.sku})?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteItem(item.id);
              fetchItems(search);
            } catch (err) {
              Alert.alert('Gagal', err.message);
            }
          },
        },
      ],
    );
  };

  const openStockModal = (item, type) => {
    setStockModal({
      visible: true,
      item,
      type,
      quantity: '1',
      notes: '',
    });
  };

  const submitStockChange = async () => {
    const qty = Number(stockModal.quantity);
    if (Number.isNaN(qty) || qty <= 0) {
      Alert.alert('Validasi', 'Jumlah harus lebih dari 0');
      return;
    }
    try {
      await updateStock(stockModal.item.id, {
        type: stockModal.type,
        quantity: qty,
        notes: stockModal.notes,
      });
      setStockModal({ ...stockModal, visible: false });
      fetchItems(search);
    } catch (err) {
      Alert.alert('Gagal', err.message);
    }
  };

  const totalStock = items.reduce((sum, item) => sum + Number(item.stock || 0), 0);
  const lowStockCount = items.filter(item => item.stock <= item.min_stock).length;

  const renderItem = ({ item }) => {
    const isLow = item.stock <= item.min_stock;
    return (
      <View style={[styles.card, isLow && styles.cardLow]}>
        <View style={styles.cardHeader}>
          <View style={styles.flex1}>
            <Text style={styles.itemName}>{item.name}</Text>
            <Text style={styles.itemMeta}>
              SKU: {item.sku} • {item.category}
            </Text>
          </View>
          <View style={[styles.stockBadge, isLow ? styles.badgeLow : styles.badgeOk]}>
            <Text style={styles.stockText}>
              {item.stock} {item.unit}
            </Text>
          </View>
        </View>

        {isLow && (
          <Text style={styles.lowWarning}>
            Stok menipis (min: {item.min_stock} {item.unit})
          </Text>
        )}

        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.btnIn]}
            onPress={() => openStockModal(item, 'IN')}>
            <Text style={styles.actionText}>+ Masuk</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, styles.btnOut]}
            onPress={() => openStockModal(item, 'OUT')}>
            <Text style={styles.actionText}>- Keluar</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, styles.btnEdit]}
            onPress={() => navigation.navigate('Manage', { item })}>
            <Text style={styles.actionText}>Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, styles.btnDelete]}
            onPress={() => handleDelete(item)}>
            <Text style={styles.actionText}>Hapus</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Ringkasan */}
      <View style={styles.summaryRow}>
        <View style={styles.summaryBox}>
          <Text style={styles.summaryValue}>{items.length}</Text>
          <Text style={styles.summaryLabel}>Jenis Barang</Text>
        </View>
        <View style={styles.summaryBox}>
          <Text style={styles.summaryValue}>{totalStock}</Text>
          <Text style={styles.summaryLabel}>Total Stok</Text>
        </View>
        <View style={[styles.summaryBox, lowStockCount > 0 && styles.summaryAlert]}>
          <Text style={styles.summaryValue}>{lowStockCount}</Text>
          <Text style={styles.summaryLabel}>Stok Menipis</Text>
        </View>
      </View>

      {/* Pencarian */}
      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          placeholder="Cari nama, SKU, atau kategori..."
          value={search}
          onChangeText={setSearch}
          onSubmitEditing={() => fetchItems(search)}
        />
        <TouchableOpacity style={styles.searchBtn} onPress={() => fetchItems(search)}>
          <Text style={styles.searchBtnText}>Cari</Text>
        </TouchableOpacity>
      </View>

      {errorMsg !== '' && <Text style={styles.errorText}>{errorMsg}</Text>}

      {loading ? (
        <ActivityIndicator size="large" color="#2563eb" style={styles.loader} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={item => String(item.id)}
          renderItem={renderItem}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              Belum ada data barang. Tambahkan melalui tab Kelola.
            </Text>
          }
          contentContainerStyle={styles.listContent}
        />
      )}

      {/* Modal Transaksi Stok */}
      <Modal visible={stockModal.visible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>
              {stockModal.type === 'IN' ? 'Stok Masuk' : 'Stok Keluar'} —{' '}
              {stockModal.item?.name}
            </Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Jumlah"
              keyboardType="numeric"
              value={stockModal.quantity}
              onChangeText={text => setStockModal({ ...stockModal, quantity: text })}
            />
            <TextInput
              style={styles.modalInput}
              placeholder="Catatan (opsional)"
              value={stockModal.notes}
              onChangeText={text => setStockModal({ ...stockModal, notes: text })}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.actionBtn, styles.btnCancel]}
                onPress={() => setStockModal({ ...stockModal, visible: false })}>
                <Text style={styles.actionText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, styles.btnIn]}
                onPress={submitStockChange}>
                <Text style={styles.actionText}>Simpan</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6', padding: 12 },
  flex1: { flex: 1 },
  summaryRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  summaryBox: {
    flex: 1,
    backgroundColor: '#ffffff',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    elevation: 1,
  },
  summaryAlert: { backgroundColor: '#fef2f2', borderWidth: 1, borderColor: '#fca5a5' },
  summaryValue: { fontSize: 20, fontWeight: 'bold', color: '#111827' },
  summaryLabel: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  searchRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  searchInput: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  searchBtn: {
    backgroundColor: '#2563eb',
    borderRadius: 8,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  searchBtnText: { color: '#ffffff', fontWeight: '600' },
  errorText: { color: '#dc2626', marginBottom: 8, textAlign: 'center' },
  loader: { marginTop: 32 },
  listContent: { paddingBottom: 24 },
  emptyText: { textAlign: 'center', color: '#6b7280', marginTop: 32 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    padding: 12,
    marginBottom: 10,
    elevation: 1,
  },
  cardLow: { borderLeftWidth: 4, borderLeftColor: '#ef4444' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  itemName: { fontSize: 16, fontWeight: 'bold', color: '#111827' },
  itemMeta: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  stockBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeOk: { backgroundColor: '#dcfce7' },
  badgeLow: { backgroundColor: '#fee2e2' },
  stockText: { fontWeight: 'bold', fontSize: 13, color: '#111827' },
  lowWarning: { color: '#dc2626', fontSize: 12, marginTop: 6 },
  actionsRow: { flexDirection: 'row', gap: 6, marginTop: 10 },
  actionBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 6,
    alignItems: 'center',
  },
  btnIn: { backgroundColor: '#16a34a' },
  btnOut: { backgroundColor: '#d97706' },
  btnEdit: { backgroundColor: '#2563eb' },
  btnDelete: { backgroundColor: '#dc2626' },
  btnCancel: { backgroundColor: '#6b7280' },
  actionText: { color: '#ffffff', fontSize: 12, fontWeight: '600' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    padding: 20,
  },
  modalBox: { backgroundColor: '#ffffff', borderRadius: 10, padding: 16 },
  modalTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 12, color: '#111827' },
  modalInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
  },
  modalActions: { flexDirection: 'row', gap: 8, marginTop: 4 },
});
