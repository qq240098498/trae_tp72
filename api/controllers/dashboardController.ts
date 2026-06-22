import { Request, Response } from 'express';
import { getDB } from '../db/index.js';

export const getDashboardStats = (_req: Request, res: Response) => {
  const db = getDB();
  const today = new Date();
  const todayStr = today.toISOString().substring(0, 10);

  const todaySalesStmt = db.prepare(
    `SELECT COALESCE(SUM(total), 0), COUNT(*) FROM sale_orders WHERE DATE(created_at) = ?`
  );
  const todaySalesRow = todaySalesStmt.get(todayStr) as any[];
  const todaySales = todaySalesRow[0] || 0;
  const todaySalesCount = todaySalesRow[1] || 0;

  const memberCountStmt = db.prepare(`SELECT COUNT(*) FROM members`);
  const memberCount = (memberCountStmt.get() as any[])[0] || 0;

  const fishingCountStmt = db.prepare(`SELECT COUNT(*) FROM fishing_sessions WHERE status = 'fishing'`);
  const fishingCount = (fishingCountStmt.get() as any[])[0] || 0;

  const lowStockStmt = db.prepare(`SELECT COUNT(*) FROM products WHERE stock <= min_stock`);
  const lowStockCount = (lowStockStmt.get() as any[])[0] || 0;

  const fishingStmt = db.prepare(
    `SELECT COALESCE(SUM(paid_amount), 0), COALESCE(SUM(catch_rebate), 0) FROM fishing_sessions WHERE DATE(created_at) = ?`
  );
  const fishingRow = fishingStmt.get(todayStr) as any[];
  const todayFishingRevenue = fishingRow[0] || 0;
  const todayRebate = fishingRow[1] || 0;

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
