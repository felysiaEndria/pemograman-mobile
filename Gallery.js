// Gallery.js — Kelola Barang (Tambah/Edit) & Riwayat Transaksi Stok

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  StyleSheet,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { createItem, updateItem, getTransactions } from './src/services/api';

const EMPTY_FORM = {
  id: null,
  sku: '',
  name: '',
  category: 'Umum',
  stock: '0',
  unit: 'pcs',
  min_stock: '5',
  notes: '',
};

export default function Gallery({ route, navigation }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [transactions, setTransactions] = useState([]);

  useEffect(() => {
    const editItem = route.params?.item;
    if (editItem) {
      setForm({
        id: editItem.id,
        sku: editItem.sku || '',
        name: editItem.name || '',
        category: editItem.category || 'Umum',
        stock: String(editItem.stock ?? 0),
        unit: editItem.unit || 'pcs',
        min_stock: String(editItem.min_stock ?? 5),
        notes: editItem.notes || '',
      });
    }
  }, [route.params?.item]);

  const loadTransactions = useCallback(async () => {
    try {
      const data = await getTransactions();
      setTransactions(data);
    } catch {
      // Abaikan jika server belum aktif saat membuka tab
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadTransactions();
    }, [loadTransactions]),
  );

  const handleSubmit = async () => {
    if (!form.sku.trim() || !form.name.trim()) {
      Alert.alert('Validasi', 'Kode SKU dan Nama Barang wajib diisi.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        sku: form.sku.trim(),
        name: form.name.trim(),
        category: form.category.trim() || 'Umum',
        stock: Number(form.stock) || 0,
        unit: form.unit.trim() || 'pcs',
        min_stock: Number(form.min_stock) || 5,
        notes: form.notes.trim(),
      };

      if (form.id) {
        await updateItem(form.id, payload);
        Alert.alert('Sukses', 'Data barang berhasil diperbarui.');
      } else {
        await createItem(payload);
        Alert.alert('Sukses', 'Barang baru berhasil ditambahkan.');
      }

      setForm(EMPTY_FORM);
      navigation.setParams({ item: undefined });
      navigation.navigate('Home');
    } catch (err) {
      Alert.alert('Gagal', err.message);
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    navigation.setParams({ item: undefined });
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.title}>
          {form.id ? 'Edit Data Barang' : 'Tambah Barang Baru'}
        </Text>

        <Text style={styles.label}>Kode SKU *</Text>
        <TextInput
          style={styles.input}
          placeholder="Contoh: BRG-001"
          value={form.sku}
          onChangeText={val => setForm({ ...form, sku: val })}
        />

        <Text style={styles.label}>Nama Barang *</Text>
        <TextInput
          style={styles.input}
          placeholder="Contoh: Kertas A4"
          value={form.name}
          onChangeText={val => setForm({ ...form, name: val })}
        />

        <Text style={styles.label}>Kategori</Text>
        <TextInput
          style={styles.input}
          placeholder="Umum"
          value={form.category}
          onChangeText={val => setForm({ ...form, category: val })}
        />

        <View style={styles.row}>
          <View style={styles.half}>
            <Text style={styles.label}>Stok</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={form.stock}
              onChangeText={val => setForm({ ...form, stock: val })}
            />
          </View>
          <View style={styles.half}>
            <Text style={styles.label}>Satuan</Text>
            <TextInput
              style={styles.input}
              placeholder="pcs / rim / box"
              value={form.unit}
              onChangeText={val => setForm({ ...form, unit: val })}
            />
          </View>
        </View>

        <Text style={styles.label}>Batas Stok Minimum</Text>
        <TextInput
          style={styles.input}
          keyboardType="numeric"
          value={form.min_stock}
          onChangeText={val => setForm({ ...form, min_stock: val })}
        />

        <Text style={styles.label}>Catatan</Text>
        <TextInput
          style={styles.input}
          placeholder="Keterangan tambahan (opsional)"
          value={form.notes}
          onChangeText={val => setForm({ ...form, notes: val })}
        />

        <View style={styles.buttonRow}>
          {form.id && (
            <TouchableOpacity style={[styles.btn, styles.btnSecondary]} onPress={resetForm}>
              <Text style={styles.btnText}>Batal Edit</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[styles.btn, styles.btnPrimary]}
            onPress={handleSubmit}
            disabled={saving}>
            <Text style={styles.btnText}>
              {saving ? 'Menyimpan...' : form.id ? 'Simpan Perubahan' : 'Tambah Barang'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Riwayat Transaksi Stok */}
      <View style={styles.card}>
        <Text style={styles.title}>Riwayat Stok Terbaru</Text>
        {transactions.length === 0 ? (
          <Text style={styles.emptyText}>Belum ada riwayat transaksi stok.</Text>
        ) : (
          transactions.slice(0, 15).map(tx => (
            <View key={tx.id} style={styles.txRow}>
              <View style={styles.flex1}>
                <Text style={styles.txName}>
                  {tx.item_name} ({tx.item_sku})
                </Text>
                {tx.notes ? <Text style={styles.txNotes}>{tx.notes}</Text> : null}
              </View>
              <Text style={[styles.txQty, tx.type === 'IN' ? styles.txIn : styles.txOut]}>
                {tx.type === 'IN' ? '+' : '-'}
                {tx.quantity} {tx.item_unit}
              </Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6' },
  content: { padding: 12, paddingBottom: 32 },
  flex1: { flex: 1 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 14,
    marginBottom: 14,
    elevation: 1,
  },
  title: { fontSize: 17, fontWeight: 'bold', color: '#111827', marginBottom: 12 },
  label: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 10,
    backgroundColor: '#f9fafb',
  },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  buttonRow: { flexDirection: 'row', gap: 8, marginTop: 6 },
  btn: { flex: 1, paddingVertical: 12, borderRadius: 8, alignItems: 'center' },
  btnPrimary: { backgroundColor: '#2563eb' },
  btnSecondary: { backgroundColor: '#6b7280' },
  btnText: { color: '#ffffff', fontWeight: 'bold', fontSize: 14 },
  emptyText: { color: '#6b7280', fontSize: 13 },
  txRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  txName: { fontSize: 14, fontWeight: '600', color: '#111827' },
  txNotes: { fontSize: 12, color: '#6b7280' },
  txQty: { fontSize: 14, fontWeight: 'bold' },
  txIn: { color: '#16a34a' },
  txOut: { color: '#dc2626' },
});
