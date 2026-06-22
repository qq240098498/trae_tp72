import { Request, Response } from 'express';
import { getDB, saveDB, catchRowToObj, queryAll, queryOne, execute } from '../db/index.js';

export const getCatches = (req: Request, res: Response) => {
  const db = getDB();
  const { sessionId } = req.query;
  let sql = `SELECT c.*, s.session_no FROM catch_records c
             LEFT JOIN fishing_sessions s ON c.fishing_session_id = s.id`;
  const params: any[] = [];
  if (sessionId) {
    sql += ` WHERE c.fishing_session_id = ?`;
    params.push(Number(sessionId));
  }
  sql += ` ORDER BY c.id DESC LIMIT 200`;
  const rows = queryAll(db, sql, params);
  const records = rows.map(r => {
    const c = catchRowToObj(r.slice(0, 9));
    (c as any).sessionNo = r[9];
    return c;
  });
  res.json({ success: true, data: records });
};

export const getFishSpecies = (_req: Request, res: Response) => {
  const db = getDB();
  const rows = queryAll(db, `SELECT * FROM fish_species ORDER BY name`);
  const species = rows.map(r => ({
    id: r[0],
    name: r[1],
    rebatePrice: r[2]
  }));
  res.json({ success: true, data: species });
};

export const createCatch = (req: Request, res: Response) => {
  const db = getDB();
  const { fishingSessionId, species, weight, returned = false, unitPrice } = req.body;

  if (!fishingSessionId || !species || !weight) {
    res.status(400).json({ success: false, error: '场次、鱼种、重量必填' });
    return;
  }

  const session = queryOne(db, `SELECT id, status FROM fishing_sessions WHERE id = ?`, [Number(fishingSessionId)]);
  if (!session) {
    res.status(404).json({ success: false, error: '场次不存在' });
    return;
  }

  const w = Number(weight);
  const price = Number(unitPrice) || 0;
  const rebate = returned ? w * price : 0;

  const { lastInsertRowid } = execute(
    db,
    `INSERT INTO catch_records (fishing_session_id, species, weight, returned, unit_price, rebate_amount, operator_id)
     VALUES (?, ?, ?, ?, ?, ?, 1)`,
    [
      Number(fishingSessionId),
      species,
      w,
      returned ? 1 : 0,
      price,
      rebate
    ]
  );

  if (returned && rebate > 0) {
    execute(
      db,
      `UPDATE fishing_sessions SET catch_rebate = (SELECT COALESCE(SUM(rebate_amount),0) FROM catch_records WHERE fishing_session_id = ?) WHERE id = ?`,
      [Number(fishingSessionId), Number(fishingSessionId)]
    );
  }
  saveDB();

  const row = queryOne(db, `SELECT * FROM catch_records WHERE id = ?`, [lastInsertRowid]);
  res.json({ success: true, data: catchRowToObj(row!) });
};

export const addFishSpecies = (req: Request, res: Response) => {
  const db = getDB();
  const { name, rebatePrice } = req.body;
  if (!name) {
    res.status(400).json({ success: false, error: '鱼种名称必填' });
    return;
  }
  try {
    execute(
      db,
      `INSERT INTO fish_species (name, rebate_price) VALUES (?, ?)`,
      [name, Number(rebatePrice) || 0]
    );
    saveDB();
    getFishSpecies(req, res);
  } catch (e: any) {
    if (e.message?.includes('UNIQUE')) {
      res.status(400).json({ success: false, error: '鱼种已存在' });
    } else {
      res.status(500).json({ success: false, error: '添加失败' });
    }
  }
};
