// About.js — Pengaturan Server API & Informasi Aplikasi

import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { getBaseUrl, setBaseUrl, checkHealth } from './src/services/api';

export default function About() {
  const [urlInput, setUrlInput] = useState(getBaseUrl());
  const [statusText, setStatusText] = useState('');

  const handleSaveAndTest = async () => {
    setBaseUrl(urlInput);
    setStatusText('Memeriksa koneksi...');
    try {
      const res = await checkHealth();
      setStatusText(`Terhubung (${res.database})`);
      Alert.alert('Berhasil', 'Koneksi ke server Express & MySQL berhasil.');
    } catch (err) {
      setStatusText(`Gagal: ${err.message}`);
      Alert.alert('Koneksi Gagal', err.message);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Pengaturan Server API</Text>
        <Text style={styles.desc}>
          Default Android Emulator: http://10.0.2.2:3000/api{'\n'}
          Untuk perangkat fisik, gunakan IP LAN komputer Anda.
        </Text>
        <TextInput
          style={styles.input}
          value={urlInput}
          onChangeText={setUrlInput}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TouchableOpacity style={styles.btn} onPress={handleSaveAndTest}>
          <Text style={styles.btnText}>Simpan & Tes Koneksi</Text>
        </TouchableOpacity>
        {statusText !== '' && <Text style={styles.status}>{statusText}</Text>}
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Tentang Aplikasi</Text>
        <Text style={styles.desc}>
          Aplikasi Android Inventory Management{'\n'}
          Dibangun dengan React Native (JavaScript), Express.js, dan MySQL (mysql2).
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6', padding: 14 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 16,
    marginBottom: 14,
    elevation: 1,
  },
  title: { fontSize: 17, fontWeight: 'bold', color: '#111827', marginBottom: 8 },
  desc: { fontSize: 13, color: '#4b5563', marginBottom: 12, lineHeight: 20 },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 10,
    backgroundColor: '#f9fafb',
  },
  btn: {
    backgroundColor: '#2563eb',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  btnText: { color: '#ffffff', fontWeight: 'bold' },
  status: { marginTop: 10, fontSize: 13, color: '#111827', fontWeight: '600' },
});
