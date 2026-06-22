import { Request, Response } from 'express';
import { getDB, saveDB, memberRowToObj, saleOrderRowToObj, queryAll, queryOne, execute } from '../db/index.js';

export const getMembers = (req: Request, res: Response) => {
  const db = getDB();
  const { search } = req.query;
  let sql = `SELECT * FROM members WHERE 1=1`;
  const params: any[] = [];
  if (search) {
    sql += ` AND (name LIKE ? OR phone LIKE ?)`;
    const s = `%${search}%`;
    params.push(s, s);
  }
  sql += ` ORDER BY id DESC`;
  const rows = queryAll(db, sql, params);
  res.json({ success: true, data: rows.map((r: any[]) => memberRowToObj(r)) });
};

export const getMember = (req: Request, res: Response) => {
  const db = getDB();
  const id = Number(req.params.id);
  const row = queryOne(db, `SELECT * FROM members WHERE id = ?`, [id]);
  if (!row) {
    res.status(404).json({ success: false, error: '会员不存在' });
    return;
  }
  const recharges = queryAll(
    db,
    `SELECT * FROM recharge_records WHERE member_id = ? ORDER BY id DESC`,
    [id]
  );
  const orders = queryAll(
    db,
    `SELECT * FROM sale_orders WHERE member_id = ? ORDER BY id DESC`,
    [id]
  );

  res.json({
    success: true,
    data: {
      ...memberRowToObj(row),
      rechargeRecords: recharges.map(r => ({
        id: r[0],
        memberId: r[1],
        amount: r[2],
        bonus: r[3],
        operatorId: r[4],
        createdAt: r[5]
      })),
      saleOrders: orders.map(r => saleOrderRowToObj(r))
    }
  });
};

export const createMember = (req: Request, res: Response) => {
  const db = getDB();
  const { name, phone, level = 1 } = req.body;
  if (!name || !phone) {
    res.status(400).json({ success: false, error: '姓名和手机号必填' });
    return;
  }
  try {
    const { lastInsertRowid } = execute(
      db,
      `INSERT INTO members (name, phone, level, balance, total_recharge, total_consume) VALUES (?, ?, ?, 0, 0, 0)`,
      [name, phone, Number(level) || 1]
    );
    saveDB();
    const row = queryOne(db, `SELECT * FROM members WHERE id = ?`, [lastInsertRowid]);
    res.json({ success: true, data: memberRowToObj(row!) });
  } catch (e: any) {
    if (e.message?.includes('UNIQUE')) {
      res.status(400).json({ success: false, error: '手机号已存在' });
    } else {
      res.status(500).json({ success: false, error: '创建失败' });
    }
  }
};

export const rechargeMember = (req: Request, res: Response) => {
  const db = getDB();
  const id = Number(req.params.id);
  const { amount, bonus = 0 } = req.body;

  if (!amount || Number(amount) <= 0) {
    res.status(400).json({ success: false, error: '充值金额必填' });
    return;
  }

  const checkRow = queryOne(db, `SELECT id, balance, total_recharge FROM members WHERE id = ?`, [id]);
  if (!checkRow) {
    res.status(404).json({ success: false, error: '会员不存在' });
    return;
  }

  db.exec('BEGIN TRANSACTION');
  try {
    const amt = Number(amount);
    const bns = Number(bonus) || 0;

    execute(
      db,
      `INSERT INTO recharge_records (member_id, amount, bonus, operator_id) VALUES (?, ?, ?, 1)`,
      [id, amt, bns]
    );

    execute(
      db,
      `UPDATE members SET balance = balance + ?, total_recharge = total_recharge + ? WHERE id = ?`,
      [amt + bns, amt, id]
    );

    db.exec('COMMIT');
    saveDB();

    const row = queryOne(db, `SELECT * FROM members WHERE id = ?`, [id]);
    res.json({ success: true, data: memberRowToObj(row!) });
  } catch (e) {
    db.exec('ROLLBACK');
    res.status(500).json({ success: false, error: '充值失败' });
  }
};
