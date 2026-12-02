const express = require('express');
const cors = require('cors');
require('dotenv').config();

const pool = require('./db');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// List items (optional search by name, sku, or category)
app.get('/api/items', async (req, res) => {
  try {
    const search = (req.query.search || '').trim();
    let sql = 'SELECT * FROM items ORDER BY updated_at DESC, id DESC';
    let params = [];

    if (search) {
      sql =
        'SELECT * FROM items WHERE name LIKE ? OR sku LIKE ? OR category LIKE ? ORDER BY updated_at DESC, id DESC';
      const like = `%${search}%`;
      params = [like, like, like];
    }

    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Gagal mengambil data barang', error: error.message });
  }
});

// Get single item
app.get('/api/items/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM items WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Barang tidak ditemukan' });
    }
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ message: 'Gagal mengambil detail barang', error: error.message });
  }
});

// Create item
app.post('/api/items', async (req, res) => {
  const { sku, name, category = 'Umum', stock = 0, unit = 'pcs', min_stock = 5, notes = '' } =
    req.body;

  if (!sku || !sku.trim() || !name || !name.trim()) {
    return res.status(400).json({ message: 'SKU dan nama barang wajib diisi' });
  }

  const parsedStock = Number(stock);
  const parsedMinStock = Number(min_stock);
  if (Number.isNaN(parsedStock) || parsedStock < 0) {
    return res.status(400).json({ message: 'Stok awal harus berupa angka >= 0' });
  }

  try {
    const [result] = await pool.query(
      'INSERT INTO items (sku, name, category, stock, unit, min_stock, notes) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [
        sku.trim(),
        name.trim(),
        category.trim() || 'Umum',
        parsedStock,
        unit.trim() || 'pcs',
        Number.isNaN(parsedMinStock) ? 5 : parsedMinStock,
        notes,
      ],
    );
    const [created] = await pool.query('SELECT * FROM items WHERE id = ?', [result.insertId]);
    res.status(201).json(created[0]);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Kode SKU sudah terdaftar' });
    }
    res.status(500).json({ message: 'Gagal menambah barang', error: error.message });
  }
});

// Update item
app.put('/api/items/:id', async (req, res) => {
  const { sku, name, category, stock, unit, min_stock, notes } = req.body;

  if (!sku || !sku.trim() || !name || !name.trim()) {
    return res.status(400).json({ message: 'SKU dan nama barang wajib diisi' });
  }

  try {
    const [result] = await pool.query(
      'UPDATE items SET sku = ?, name = ?, category = ?, stock = ?, unit = ?, min_stock = ?, notes = ? WHERE id = ?',
      [
        sku.trim(),
        name.trim(),
        (category || 'Umum').trim(),
        Number(stock) || 0,
        (unit || 'pcs').trim(),
        Number(min_stock) || 5,
        notes || '',
        req.params.id,
      ],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Barang tidak ditemukan' });
    }

    const [updated] = await pool.query('SELECT * FROM items WHERE id = ?', [req.params.id]);
    res.json(updated[0]);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Kode SKU sudah digunakan barang lain' });
    }
    res.status(500).json({ message: 'Gagal memperbarui barang', error: error.message });
  }
});

// Delete item
app.delete('/api/items/:id', async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM items WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Barang tidak ditemukan' });
    }
    res.json({ message: 'Barang berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ message: 'Gagal menghapus barang', error: error.message });
  }
});

// Stock IN / OUT transaction
app.post('/api/items/:id/stock', async (req, res) => {
  const { type, quantity, notes = '' } = req.body;
  const qty = Number(quantity);

  if (!['IN', 'OUT'].includes(type)) {
    return res.status(400).json({ message: 'Tipe transaksi harus IN atau OUT' });
  }
  if (Number.isNaN(qty) || qty <= 0) {
    return res.status(400).json({ message: 'Jumlah harus lebih dari 0' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [items] = await connection.query('SELECT * FROM items WHERE id = ? FOR UPDATE', [
      req.params.id,
    ]);
    if (items.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Barang tidak ditemukan' });
    }

    const currentStock = items[0].stock;
    const newStock = type === 'IN' ? currentStock + qty : currentStock - qty;

    if (newStock < 0) {
      await connection.rollback();
      return res.status(400).json({
        message: `Stok tidak mencukupi (tersedia: ${currentStock} ${items[0].unit})`,
      });
    }

    await connection.query('UPDATE items SET stock = ? WHERE id = ?', [newStock, req.params.id]);
    await connection.query(
      'INSERT INTO stock_transactions (item_id, type, quantity, notes) VALUES (?, ?, ?, ?)',
      [req.params.id, type, qty, notes],
    );

    await connection.commit();
    const [updated] = await pool.query('SELECT * FROM items WHERE id = ?', [req.params.id]);
    res.json(updated[0]);
  } catch (error) {
    await connection.rollback();
    res.status(500).json({ message: 'Gagal memproses transaksi stok', error: error.message });
  } finally {
    connection.release();
  }
});

// List recent stock transactions
app.get('/api/transactions', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT t.*, i.name AS item_name, i.sku AS item_sku, i.unit AS item_unit
       FROM stock_transactions t
       JOIN items i ON t.item_id = i.id
       ORDER BY t.created_at DESC, t.id DESC
       LIMIT 50`,
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Gagal mengambil riwayat transaksi', error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Inventory API server berjalan di http://localhost:${PORT}`);
});
