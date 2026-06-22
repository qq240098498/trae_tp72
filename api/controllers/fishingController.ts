import { Request, Response } from 'express';
import { getDB, saveDB, fishingSessionRowToObj, queryAll, queryOne, execute } from '../db/index.js';
import type { PaymentMethod, SessionType, BillingMode } from '../../shared/types.js';

export const getSessions = (req: Request, res: Response) => {
  const db = getDB();
  const { status } = req.query;
  let sql = `SELECT s.*, m.name as member_name FROM fishing_sessions s LEFT JOIN members m ON s.member_id = m.id`;
  const params: any[] = [];
  if (status && status !== 'all') {
    sql += ` WHERE s.status = ?`;
    params.push(status);
  }
  sql += ` ORDER BY s.id DESC LIMIT 100`;
  const rows = queryAll(db, sql, params);
  const sessions = rows.map(r => {
    const s = fishingSessionRowToObj(r.slice(0, 21));
    (s as any).memberName = r[21];
    return s;
  });
  res.json({ success: true, data: sessions });
};

export const getPrices = (_req: Request, res: Response) => {
  const db = getDB();
  const rows = queryAll(db, `SELECT config_key, config_value FROM price_configs`);
  const config: Record<string, number> = {};
  for (const r of rows) {
    config[r[0] as string] = r[1] as number;
  }
  res.json({
    success: true,
    data: {
      regularPerRod: config['regular_per_rod'] || 200,
      touPerHour: config['tou_per_hour'] || 30,
      defaultPegCount: config['default_peg_count'] || 30
    }
  });
};

export const openSession = (req: Request, res: Response) => {
  const db = getDB();
  const {
    memberId, customerName, customerPhone,
    sessionType, billingMode, rodCount = 1, pegNo, unitPrice
  } = req.body;

  if (!sessionType || !billingMode || !unitPrice) {
    res.status(400).json({ success: false, error: '场次类型、计费方式、单价必填' });
    return;
  }

  const sessionNo = `FS${Date.now()}${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;
  const startTime = new Date().toISOString().replace('T', ' ').substring(0, 19);

  const { lastInsertRowid } = execute(
    db,
    `INSERT INTO fishing_sessions 
     (session_no, member_id, customer_name, customer_phone, session_type, billing_mode, rod_count, peg_no, unit_price, start_time, status, operator_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'fishing', 1)`,
    [
      sessionNo,
      memberId || null,
      customerName || null,
      customerPhone || null,
      sessionType as SessionType,
      billingMode as BillingMode,
      Number(rodCount),
      pegNo || null,
      Number(unitPrice),
      startTime
    ]
  );
  saveDB();

  const row = queryOne(
    db,
    `SELECT s.*, m.name as member_name FROM fishing_sessions s LEFT JOIN members m ON s.member_id = m.id WHERE s.id = ?`,
    [lastInsertRowid]
  );
  if (!row) {
    res.status(500).json({ success: false, error: '创建失败' });
    return;
  }
  const s = fishingSessionRowToObj(row.slice(0, 21));
  (s as any).memberName = row[21];
  res.json({ success: true, data: s });
};

export const settleSession = (req: Request, res: Response) => {
  const db = getDB();
  const id = Number(req.params.id);
  const { paymentMethod } = req.body;

  const session = queryOne(db, `SELECT * FROM fishing_sessions WHERE id = ? AND status = 'fishing'`, [id]);
  if (!session) {
    res.status(404).json({ success: false, error: '场次不存在或已结算' });
    return;
  }

  const sessionType = session[5] as SessionType;
  const billingMode = session[6] as BillingMode;
  const rodCount = session[7];
  const unitPrice = session[9];
  const startTime = new Date(session[10] as string);
  const endTime = new Date();
  const hours = Math.max(0.5, Math.ceil((endTime.getTime() - startTime.getTime()) / 1000 / 60 / 30) * 0.5);

  let fishingFee = 0;
  if (sessionType === 'regular' && billingMode === 'per_rod') {
    fishingFee = unitPrice * rodCount;
  } else if (sessionType === 'tou' && billingMode === 'per_hour') {
    fishingFee = unitPrice * rodCount * hours;
  } else {
    fishingFee = unitPrice * rodCount;
  }

  const catchRow = queryOne(
    db,
    `SELECT COALESCE(SUM(rebate_amount), 0) FROM catch_records WHERE fishing_session_id = ?`,
    [id]
  );
  const catchRebate = catchRow ? catchRow[0] : 0;

  const totalAmount = Math.max(0, fishingFee - (catchRebate as number));
  const memberId = session[2];

  db.exec('BEGIN TRANSACTION');
  try {
    if (paymentMethod === 'balance' && memberId) {
      const member = queryOne(db, `SELECT balance FROM members WHERE id = ?`, [memberId]);
      if (!member || (member[0] as number) < totalAmount) {
        throw new Error('余额不足');
      }
      execute(
        db,
        `UPDATE members SET balance = balance - ?, total_consume = total_consume + ? WHERE id = ?`,
        [totalAmount, totalAmount, memberId]
      );
    } else if (memberId) {
      execute(
        db,
        `UPDATE members SET total_consume = total_consume + ? WHERE id = ?`,
        [totalAmount, memberId]
      );
    }

    execute(
      db,
      `UPDATE fishing_sessions SET end_time=?, hours=?, fishing_fee=?, catch_rebate=?, total_amount=?, paid_amount=?, payment_method=?, status='settled' WHERE id=?`,
      [
        endTime.toISOString().replace('T', ' ').substring(0, 19),
        hours,
        fishingFee,
        catchRebate,
        totalAmount,
        totalAmount,
        paymentMethod as PaymentMethod,
        id
      ]
    );

    db.exec('COMMIT');
    saveDB();

    const row = queryOne(db, `SELECT * FROM fishing_sessions WHERE id = ?`, [id]);
    res.json({ success: true, data: fishingSessionRowToObj(row!) });
  } catch (e: any) {
    db.exec('ROLLBACK');
    res.status(400).json({ success: false, error: e.message || '结算失败' });
  }
};

export const updatePrices = (req: Request, res: Response) => {
  const db = getDB();
  const { regularPerRod, touPerHour, defaultPegCount } = req.body;
  const upsertSql = `INSERT INTO price_configs (config_key, config_value) VALUES (?, ?)
     ON CONFLICT(config_key) DO UPDATE SET config_value = excluded.config_value`;
  if (regularPerRod !== undefined) execute(db, upsertSql, ['regular_per_rod', Number(regularPerRod)]);
  if (touPerHour !== undefined) execute(db, upsertSql, ['tou_per_hour', Number(touPerHour)]);
  if (defaultPegCount !== undefined) execute(db, upsertSql, ['default_peg_count', Number(defaultPegCount)]);
  saveDB();
  getPrices(req, res);
};
