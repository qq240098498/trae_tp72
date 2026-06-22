import { Request, Response } from 'express';
import { getDB, saveDB, productRowToObj, queryAll, queryOne, execute } from '../db/index.js';
import type { Product, ProductCategory } from '../../shared/types.js';

export const getProducts = (req: Request, res: Response) => {
  const db = getDB();
  const { category, search, lowStock } = req.query;
  
  let sql = `SELECT * FROM products WHERE 1=1`;
  const params: any[] = [];

  if (category && category !== 'all') {
    sql += ` AND category = ?`;
    params.push(category);
  }
  if (search) {
    sql += ` AND (brand LIKE ? OR model LIKE ? OR spec LIKE ?)`;
    const s = `%${search}%`;
    params.push(s, s, s);
  }
  if (lowStock === 'true') {
    sql += ` AND stock <= min_stock`;
  }
  sql += ` ORDER BY id DESC`;

  const rows = queryAll(db, sql, params);
  const products = rows.map((r: any[]) => productRowToObj(r));
  res.json({ success: true, data: products });
};

export const getProduct = (req: Request, res: Response) => {
  const db = getDB();
  const id = Number(req.params.id);
  const row = queryOne(db, `SELECT * FROM products WHERE id = ?`, [id]);
  if (!row) {
    res.status(404).json({ success: false, error: '商品不存在' });
    return;
  }
  res.json({ success: true, data: productRowToObj(row) });
};

export const createProduct = (req: Request, res: Response) => {
  const db = getDB();
  const { category, brand, model, spec, costPrice, sellPrice, stock, minStock } = req.body;

  if (!category || !brand || !model) {
    res.status(400).json({ success: false, error: '商品分类、品牌、型号必填' });
    return;
  }

  const { lastInsertRowid } = execute(
    db,
    `INSERT INTO products (category, brand, model, spec, cost_price, sell_price, stock, min_stock) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [category, brand, model, spec || null, Number(costPrice) || 0, Number(sellPrice) || 0, Number(stock) || 0, Number(minStock) || 0]
  );
  saveDB();

  const row = queryOne(db, `SELECT * FROM products WHERE id = ?`, [lastInsertRowid]);
  res.json({ success: true, data: productRowToObj(row!) });
};

export const updateProduct = (req: Request, res: Response) => {
  const db = getDB();
  const id = Number(req.params.id);
  const { category, brand, model, spec, costPrice, sellPrice, stock, minStock } = req.body;

  const checkRow = queryOne(db, `SELECT id FROM products WHERE id = ?`, [id]);
  if (!checkRow) {
    res.status(404).json({ success: false, error: '商品不存在' });
    return;
  }

  execute(
    db,
    `UPDATE products SET category=?, brand=?, model=?, spec=?, cost_price=?, sell_price=?, stock=?, min_stock=?, updated_at=datetime('now','localtime') WHERE id=?`,
    [category, brand, model, spec || null, Number(costPrice) || 0, Number(sellPrice) || 0, Number(stock) || 0, Number(minStock) || 0, id]
  );
  saveDB();

  const row = queryOne(db, `SELECT * FROM products WHERE id = ?`, [id]);
  res.json({ success: true, data: productRowToObj(row!) });
};

export const deleteProduct = (req: Request, res: Response) => {
  const db = getDB();
  const id = Number(req.params.id);
  const { changes } = execute(db, `DELETE FROM products WHERE id = ?`, [id]);
  if (changes === 0) {
    res.status(404).json({ success: false, error: '商品不存在' });
    return;
  }
  saveDB();
  res.json({ success: true });
};

export const stockIn = (req: Request, res: Response) => {
  const db = getDB();
  const { productId, quantity, unitCost, supplier } = req.body;

  if (!productId || !quantity) {
    res.status(400).json({ success: false, error: '商品和数量必填' });
    return;
  }

  const product = queryOne(db, `SELECT id, stock FROM products WHERE id = ?`, [productId]);
  if (!product) {
    res.status(404).json({ success: false, error: '商品不存在' });
    return;
  }

  db.exec('BEGIN TRANSACTION');
  try {
    execute(
      db,
      `INSERT INTO stock_in_records (product_id, quantity, unit_cost, supplier, operator_id) VALUES (?, ?, ?, ?, 1)`,
      [productId, Number(quantity), Number(unitCost) || 0, supplier || null]
    );

    execute(
      db,
      `UPDATE products SET stock = stock + ?, updated_at=datetime('now','localtime') WHERE id = ?`,
      [Number(quantity), productId]
    );

    db.exec('COMMIT');
    saveDB();

    const row = queryOne(db, `SELECT * FROM products WHERE id = ?`, [productId]);
    res.json({ success: true, data: productRowToObj(row!) });
  } catch (e) {
    db.exec('ROLLBACK');
    res.status(500).json({ success: false, error: '入库失败' });
  }
};

export const getStockInRecords = (req: Request, res: Response) => {
  const db = getDB();
  const rows = queryAll(
    db,
    `SELECT r.id, r.product_id, r.quantity, r.unit_cost, r.supplier, r.created_at, p.brand, p.model
     FROM stock_in_records r
     LEFT JOIN products p ON r.product_id = p.id
     ORDER BY r.id DESC LIMIT 100`
  );
  const records = rows.map(r => ({
    id: r[0],
    productId: r[1],
    quantity: r[2],
    unitCost: r[3],
    supplier: r[4],
    createdAt: r[5],
    productName: `${r[6]} ${r[7]}`
  }));
  res.json({ success: true, data: records });
};
