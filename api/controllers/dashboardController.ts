import { Request, Response } from 'express';
import { getDB, queryOne } from '../db/index.js';

export const getDashboardStats = (_req: Request, res: Response) => {
  const db = getDB();
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  const todayStr = `${year}-${month}-${day}`;

  const todaySalesRow = queryOne(
    db,
    `SELECT COALESCE(SUM(total), 0), COUNT(*) FROM sale_orders WHERE DATE(created_at) = ?`,
    [todayStr]
  );
  const todaySales = todaySalesRow ? todaySalesRow[0] : 0;
  const todaySalesCount = todaySalesRow ? todaySalesRow[1] : 0;

  const memberCountRow = queryOne(db, `SELECT COUNT(*) FROM members`);
  const memberCount = memberCountRow ? memberCountRow[0] : 0;

  const fishingCountRow = queryOne(db, `SELECT COUNT(*) FROM fishing_sessions WHERE status = 'fishing'`);
  const fishingCount = fishingCountRow ? fishingCountRow[0] : 0;

  const lowStockRow = queryOne(db, `SELECT COUNT(*) FROM products WHERE stock <= min_stock`);
  const lowStockCount = lowStockRow ? lowStockRow[0] : 0;

  const fishingRow = queryOne(
    db,
    `SELECT COALESCE(SUM(paid_amount), 0), COALESCE(SUM(catch_rebate), 0) FROM fishing_sessions WHERE DATE(created_at) = ?`,
    [todayStr]
  );
  const todayFishingRevenue = fishingRow ? fishingRow[0] : 0;
  const todayRebate = fishingRow ? fishingRow[1] : 0;

  res.json({
    success: true,
    data: {
      todaySales,
      todaySalesCount,
      memberCount,
      fishingCount,
      lowStockCount,
      todayRevenue: todaySales + todayFishingRevenue,
      todayRebate
    }
  });
};
