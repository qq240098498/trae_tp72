import { Request, Response } from 'express';
import { getDB, saveDB, fishingSessionRowToObj, queryAll, queryOne, execute } from '../db/index.js';
import type { PaymentMethod, SessionType, BillingMode } from '../../shared/types.js';

export const getSessions = (req: Request, res: Response) => {
  const db = getDB();
  const { status } = req.query;
  let sql = `SELECT s.id, s.session_no, s.member_id, s.customer_name, s.customer_phone,
                    s.session_type, s.billing_mode, s.rod_count, s.peg_no, s.unit_price,
                    s.start_time, s.end_time, s.hours, s.fishing_fee, s.catch_rebate,
                    s.recipe_fee, s.total_amount, s.paid_amount, s.payment_method,
                    s.status, s.operator_id, s.created_at,
                    m.name as member_name
             FROM fishing_sessions s
             LEFT JOIN members m ON s.member_id = m.id`;
  const params: any[] = [];
  if (status && status !== 'all') {
    sql += ` WHERE s.status = ?`;
    params.push(status);
  }
  sql += ` ORDER BY s.id DESC LIMIT 100`;
  const rows = queryAll(db, sql, params);
  const sessions = rows.map(r => {
    const s = fishingSessionRowToObj(r.slice(0, 22));
    (s as any).memberName = r[22];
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
    sessionType, billingMode, rodCount = 1, pegNo, unitPrice,
    recipeIds = [], paymentMethod
  } = req.body;

  if (!sessionType || !billingMode || !unitPrice) {
    res.status(400).json({ success: false, error: '场次类型、计费方式、单价必填' });
    return;
  }

  const sessionNo = `FS${Date.now()}${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;
  const startTime = new Date().toISOString().replace('T', ' ').substring(0, 19);

  let recipeFee = 0;
  const recipes: Array<{ id: number; title: string; price: number; accessType: string; pointsCost: number; isPurchased: boolean }> = [];

  if (recipeIds.length > 0) {
    const placeholders = recipeIds.map(() => '?').join(',');
    const recipeRows = queryAll(
      db,
      `SELECT id, title, price, access_type, points_cost FROM bait_recipes WHERE id IN (${placeholders})`,
      recipeIds
    );
    for (const r of recipeRows) {
      const accessType = r[3] as string;
      const price = Number(r[2]);
      const pointsCost = Number(r[4]);
      const recipeId = r[0] as number;

      let isPurchased = false;
      if (memberId) {
        const existingPurchase = queryOne(
          db,
          `SELECT id FROM recipe_purchases WHERE recipe_id = ? AND member_id = ?`,
          [recipeId, memberId]
        );
        isPurchased = !!existingPurchase;
      }

      if (accessType === 'paid') {
        if (!isPurchased) {
          recipeFee += price;
        }
      } else if (accessType === 'points' && !memberId) {
        res.status(400).json({ success: false, error: '积分配方仅限会员兑换' });
        return;
      }

      recipes.push({
        id: recipeId,
        title: r[1] as string,
        price,
        accessType,
        pointsCost,
        isPurchased
      });
    }
  }

  const unitPriceNum = Number(unitPrice);
  const fishingFee = unitPriceNum * Number(rodCount);
  const totalAmount = fishingFee + recipeFee;

  db.exec('BEGIN TRANSACTION');
  try {
    if (paymentMethod === 'balance' && memberId) {
      const member = queryOne(db, `SELECT balance FROM members WHERE id = ?`, [memberId]);
      if (!member || (member[0] as number) < totalAmount) {
        throw new Error('余额不足');
      }
    }

    const { lastInsertRowid } = execute(
      db,
      `INSERT INTO fishing_sessions 
       (session_no, member_id, customer_name, customer_phone, session_type, billing_mode, rod_count, peg_no, unit_price, start_time, status, operator_id, fishing_fee, recipe_fee, total_amount, paid_amount, payment_method)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'fishing', 1, ?, ?, ?, ?, ?)`,
      [
        sessionNo,
        memberId || null,
        customerName || null,
        customerPhone || null,
        sessionType as SessionType,
        billingMode as BillingMode,
        Number(rodCount),
        pegNo || null,
        unitPriceNum,
        startTime,
        fishingFee,
        recipeFee,
        totalAmount,
        totalAmount,
        paymentMethod || null
      ]
    );

    const sessionId = lastInsertRowid as number;

    for (const recipe of recipes) {
      execute(
        db,
        `INSERT INTO session_recipes (session_id, recipe_id, recipe_title, price) VALUES (?, ?, ?, ?)`,
        [
          sessionId,
          recipe.id,
          recipe.title,
          recipe.isPurchased ? 0 : (recipe.accessType === 'paid' ? recipe.price : recipe.pointsCost)
        ]
      );

      if (memberId && !recipe.isPurchased) {
        execute(
          db,
          `INSERT INTO recipe_purchases (recipe_id, recipe_title, member_id, member_name, purchase_type, amount)
           VALUES (?, ?, ?, (SELECT name FROM members WHERE id = ?), ?, ?)`,
          [
            recipe.id,
            recipe.title,
            memberId,
            memberId,
            recipe.accessType === 'paid' ? 'paid' : 'points',
            recipe.accessType === 'paid' ? recipe.price : recipe.pointsCost
          ]
        );

        if (recipe.accessType === 'points') {
          execute(
            db,
            `UPDATE members SET balance = balance - ?, total_consume = total_consume + ? WHERE id = ?`,
            [recipe.pointsCost, recipe.pointsCost, memberId]
          );
        }
      }
    }

    if (paymentMethod === 'balance' && memberId && recipeFee > 0) {
      execute(
        db,
        `UPDATE members SET balance = balance - ?, total_consume = total_consume + ? WHERE id = ?`,
        [recipeFee, recipeFee, memberId]
      );
    } else if (memberId && paymentMethod !== 'balance') {
      execute(
        db,
        `UPDATE members SET total_consume = total_consume + ? WHERE id = ?`,
        [recipeFee, memberId]
      );
    }

    db.exec('COMMIT');
    saveDB();

    const row = queryOne(
      db,
      `SELECT s.id, s.session_no, s.member_id, s.customer_name, s.customer_phone,
              s.session_type, s.billing_mode, s.rod_count, s.peg_no, s.unit_price,
              s.start_time, s.end_time, s.hours, s.fishing_fee, s.catch_rebate,
              s.recipe_fee, s.total_amount, s.paid_amount, s.payment_method,
              s.status, s.operator_id, s.created_at,
              m.name as member_name
       FROM fishing_sessions s
       LEFT JOIN members m ON s.member_id = m.id
       WHERE s.id = ?`,
      [sessionId]
    );
    if (!row) {
      res.status(500).json({ success: false, error: '创建失败' });
      return;
    }
    const s = fishingSessionRowToObj(row.slice(0, 22));
    (s as any).memberName = row[22];
    (s as any).recipes = recipes.map(r => ({
      id: r.id,
      title: r.title,
      price: r.isPurchased ? 0 : (r.accessType === 'paid' ? r.price : r.pointsCost),
      accessType: r.accessType,
      isPurchased: r.isPurchased
    }));
    res.json({ success: true, data: s });
  } catch (e: any) {
    db.exec('ROLLBACK');
    res.status(400).json({ success: false, error: e.message || '创建失败' });
  }
};

export const settleSession = (req: Request, res: Response) => {
  const db = getDB();
  const id = Number(req.params.id);
  const { paymentMethod } = req.body;

  const session = queryOne(db, `SELECT id, session_no, member_id, customer_name, customer_phone,
                                            session_type, billing_mode, rod_count, peg_no, unit_price,
                                            start_time, end_time, hours, fishing_fee, catch_rebate,
                                            recipe_fee, total_amount, paid_amount, payment_method,
                                            status, operator_id, created_at
                                     FROM fishing_sessions WHERE id = ? AND status = 'fishing'`, [id]);
  if (!session) {
    res.status(404).json({ success: false, error: '场次不存在或已结算' });
    return;
  }

  const sessionType = session[5] as SessionType;
  const billingMode = session[6] as BillingMode;
  const rodCount = session[7];
  const unitPrice = session[9];
  const startTime = new Date(session[10] as string);
  const recipeFee = Number(session[15]) || 0;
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

  const totalAmount = Math.max(0, fishingFee - (catchRebate as number)) + recipeFee;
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
      `UPDATE fishing_sessions SET end_time=?, hours=?, fishing_fee=?, catch_rebate=?, recipe_fee=?, total_amount=?, paid_amount=?, payment_method=?, status='settled' WHERE id=?`,
      [
        endTime.toISOString().replace('T', ' ').substring(0, 19),
        hours,
        fishingFee,
        catchRebate,
        recipeFee,
        totalAmount,
        totalAmount,
        paymentMethod as PaymentMethod,
        id
      ]
    );

    db.exec('COMMIT');
    saveDB();

    const row = queryOne(db, `SELECT id, session_no, member_id, customer_name, customer_phone,
                                          session_type, billing_mode, rod_count, peg_no, unit_price,
                                          start_time, end_time, hours, fishing_fee, catch_rebate,
                                          recipe_fee, total_amount, paid_amount, payment_method,
                                          status, operator_id, created_at
                                   FROM fishing_sessions WHERE id = ?`, [id]);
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
