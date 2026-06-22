import { Request, Response } from 'express';
import { getDB, saveDB, saleOrderRowToObj, queryAll, queryOne, execute } from '../db/index.js';

export const getSales = (req: Request, res: Response) => {
  const db = getDB();
  const rows = queryAll(
    db,
    `SELECT o.*, m.name as member_name
     FROM sale_orders o
     LEFT JOIN members m ON o.member_id = m.id
     ORDER BY o.id DESC LIMIT 100`
  );

  const orders = rows.map(r => {
    const order = saleOrderRowToObj(r.slice(0, 9));
    (order as any).memberName = r[9];
    return order;
  });

  for (const order of orders) {
    const itemRows = queryAll(db, `SELECT * FROM sale_order_items WHERE sale_order_id = ?`, [order.id]);
    (order as any).items = itemRows.map(ir => ({
      id: ir[0],
      saleOrderId: ir[1],
      productId: ir[2],
      productName: ir[3],
      quantity: ir[4],
      unitPrice: ir[5],
      amount: ir[6]
    }));
  }

  res.json({ success: true, data: orders });
};

export const createSale = (req: Request, res: Response) => {
  const db = getDB();
  const { items, memberId, discount = 0, paymentMethod } = req.body;

  if (!items || items.length === 0) {
    res.status(400).json({ success: false, error: '购物车为空' });
    return;
  }
  if (!paymentMethod) {
    res.status(400).json({ success: false, error: '支付方式必填' });
    return;
  }

  const orderNo = `SO${Date.now()}${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;

  let subtotal = 0;
  for (const item of items) {
    subtotal += Number(item.unitPrice) * Number(item.quantity);
  }
  const disc = Number(discount) || 0;
  const total = Math.max(0, subtotal - disc);

  db.exec('BEGIN TRANSACTION');
  try {
    if (memberId) {
      const member = queryOne(db, `SELECT balance FROM members WHERE id = ?`, [memberId]);
      if (!member) {
        throw new Error('会员不存在');
      }
      if (paymentMethod === 'balance' && member[0] < total) {
        throw new Error('余额不足');
      }
    }

    for (const item of items) {
      const stockRow = queryOne(db, `SELECT stock FROM products WHERE id = ?`, [item.productId]);
      if (!stockRow || stockRow[0] < Number(item.quantity)) {
        throw new Error(`商品库存不足: ${item.productName}`);
      }
    }

    const { lastInsertRowid: orderId } = execute(
      db,
      `INSERT INTO sale_orders (order_no, member_id, subtotal, discount, total, payment_method, operator_id) VALUES (?, ?, ?, ?, ?, ?, 1)`,
      [orderNo, memberId || null, subtotal, disc, total, paymentMethod]
    );

    for (const item of items) {
      const qty = Number(item.quantity);
      const price = Number(item.unitPrice);
      const amt = qty * price;
      execute(
        db,
        `INSERT INTO sale_order_items (sale_order_id, product_id, product_name, quantity, unit_price, amount) VALUES (?, ?, ?, ?, ?, ?)`,
        [orderId, item.productId, item.productName, qty, price, amt]
      );
      execute(
        db,
        `UPDATE products SET stock = stock - ?, updated_at=datetime('now','localtime') WHERE id = ?`,
        [qty, item.productId]
      );
    }

    if (paymentMethod === 'balance' && memberId) {
      execute(
        db,
        `UPDATE members SET balance = balance - ?, total_consume = total_consume + ? WHERE id = ?`,
        [total, total, memberId]
      );
    } else if (memberId) {
      execute(
        db,
        `UPDATE members SET total_consume = total_consume + ? WHERE id = ?`,
        [total, memberId]
      );
    }

    db.exec('COMMIT');
    saveDB();
    res.json({ success: true, data: { orderNo, total, id: orderId } });
  } catch (e: any) {
    db.exec('ROLLBACK');
    res.status(400).json({ success: false, error: e.message || '创建订单失败' });
  }
};
