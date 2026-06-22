import { Request, Response } from 'express';
import {
  getDB, saveDB, baitRecipeRowToObj, recipePurchaseRowToObj,
  memberRowToObj, queryAll, queryOne, execute
} from '../db/index.js';

export const getRecipes = (req: Request, res: Response) => {
  const db = getDB();
  const { season, waterType, species, accessType, search, sortBy } = req.query;

  let sql = `SELECT * FROM bait_recipes WHERE is_public = 1`;
  const params: any[] = [];

  if (season) {
    sql += ` AND (season = ? OR season = 'all')`;
    params.push(season);
  }
  if (waterType) {
    sql += ` AND water_type = ?`;
    params.push(waterType);
  }
  if (species) {
    sql += ` AND target_species LIKE ?`;
    params.push(`%${species}%`);
  }
  if (accessType) {
    sql += ` AND access_type = ?`;
    params.push(accessType);
  }
  if (search) {
    sql += ` AND (title LIKE ? OR description LIKE ? OR ingredients LIKE ?)`;
    const s = `%${search}%`;
    params.push(s, s, s);
  }

  if (sortBy === 'views') {
    sql += ` ORDER BY view_count DESC`;
  } else if (sortBy === 'likes') {
    sql += ` ORDER BY like_count DESC`;
  } else if (sortBy === 'price') {
    sql += ` ORDER BY price ASC`;
  } else {
    sql += ` ORDER BY id DESC`;
  }

  const rows = queryAll(db, sql, params);
  const recipes = rows.map(r => baitRecipeRowToObj(r));

  const list = recipes.map(r => {
    if (r.accessType === 'free') return r;
    return {
      ...r,
      ingredients: '',
      steps: '',
      tips: ''
    };
  });

  res.json({ success: true, data: list });
};

export const getRecipe = (req: Request, res: Response) => {
  const db = getDB();
  const id = Number(req.params.id);
  const { memberId } = req.query;

  const row = queryOne(db, `SELECT * FROM bait_recipes WHERE id = ?`, [id]);
  if (!row) {
    res.status(404).json({ success: false, error: '配方不存在' });
    return;
  }

  const recipe = baitRecipeRowToObj(row);

  let canView = recipe.accessType === 'free';
  let purchased = false;

  if (memberId && !canView) {
    const purchaseRow = queryOne(
      db,
      `SELECT id FROM recipe_purchases WHERE recipe_id = ? AND member_id = ?`,
      [id, Number(memberId)]
    );
    if (purchaseRow) {
      canView = true;
      purchased = true;
    }
  }

  execute(db, `UPDATE bait_recipes SET view_count = view_count + 1 WHERE id = ?`, [id]);
  saveDB();

  if (!canView) {
    res.json({
      success: true,
      data: {
        ...recipe,
        ingredients: '',
        steps: '',
        tips: '',
        canView: false,
        purchased: false
      }
    });
    return;
  }

  res.json({
    success: true,
    data: {
      ...recipe,
      canView: true,
      purchased
    }
  });
};

export const createRecipe = (req: Request, res: Response) => {
  const db = getDB();
  const {
    title, description, ingredients, steps, tips,
    season, waterType, targetSpecies,
    accessType, price, pointsCost, authorName, authorId, isPublic
  } = req.body;

  if (!title) {
    res.status(400).json({ success: false, error: '配方标题必填' });
    return;
  }

  try {
    const { lastInsertRowid } = execute(
      db,
      `INSERT INTO bait_recipes (
        title, author_id, author_name, description, ingredients, steps, tips,
        season, water_type, target_species, access_type, price, points_cost, is_public
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title,
        authorId || null,
        authorName || '匿名钓友',
        description || '',
        ingredients || '',
        steps || '',
        tips || null,
        season || 'all',
        waterType || 'pond',
        targetSpecies || '',
        accessType || 'free',
        Number(price) || 0,
        Number(pointsCost) || 0,
        isPublic !== false ? 1 : 0
      ]
    );
    saveDB();

    const row = queryOne(db, `SELECT * FROM bait_recipes WHERE id = ?`, [lastInsertRowid]);
    res.json({ success: true, data: baitRecipeRowToObj(row!) });
  } catch (e) {
    res.status(500).json({ success: false, error: '创建失败' });
  }
};

export const updateRecipe = (req: Request, res: Response) => {
  const db = getDB();
  const id = Number(req.params.id);
  const {
    title, description, ingredients, steps, tips,
    season, waterType, targetSpecies,
    accessType, price, pointsCost, isPublic
  } = req.body;

  const checkRow = queryOne(db, `SELECT id FROM bait_recipes WHERE id = ?`, [id]);
  if (!checkRow) {
    res.status(404).json({ success: false, error: '配方不存在' });
    return;
  }

  try {
    execute(
      db,
      `UPDATE bait_recipes SET
        title = ?, description = ?, ingredients = ?, steps = ?, tips = ?,
        season = ?, water_type = ?, target_species = ?,
        access_type = ?, price = ?, points_cost = ?, is_public = ?,
        updated_at = datetime('now','localtime')
        WHERE id = ?`,
      [
        title,
        description || '',
        ingredients || '',
        steps || '',
        tips || null,
        season || 'all',
        waterType || 'pond',
        targetSpecies || '',
        accessType || 'free',
        Number(price) || 0,
        Number(pointsCost) || 0,
        isPublic !== false ? 1 : 0,
        id
      ]
    );
    saveDB();

    const row = queryOne(db, `SELECT * FROM bait_recipes WHERE id = ?`, [id]);
    res.json({ success: true, data: baitRecipeRowToObj(row!) });
  } catch (e) {
    res.status(500).json({ success: false, error: '更新失败' });
  }
};

export const deleteRecipe = (req: Request, res: Response) => {
  const db = getDB();
  const id = Number(req.params.id);

  const checkRow = queryOne(db, `SELECT id FROM bait_recipes WHERE id = ?`, [id]);
  if (!checkRow) {
    res.status(404).json({ success: false, error: '配方不存在' });
    return;
  }

  execute(db, `DELETE FROM bait_recipes WHERE id = ?`, [id]);
  saveDB();

  res.json({ success: true });
};

export const likeRecipe = (req: Request, res: Response) => {
  const db = getDB();
  const id = Number(req.params.id);

  const checkRow = queryOne(db, `SELECT id FROM bait_recipes WHERE id = ?`, [id]);
  if (!checkRow) {
    res.status(404).json({ success: false, error: '配方不存在' });
    return;
  }

  execute(db, `UPDATE bait_recipes SET like_count = like_count + 1 WHERE id = ?`, [id]);
  saveDB();

  const row = queryOne(db, `SELECT * FROM bait_recipes WHERE id = ?`, [id]);
  res.json({ success: true, data: baitRecipeRowToObj(row!) });
};

export const purchaseRecipe = (req: Request, res: Response) => {
  const db = getDB();
  const id = Number(req.params.id);
  const { memberId, purchaseType } = req.body;

  if (!memberId) {
    res.status(400).json({ success: false, error: '请选择会员' });
    return;
  }

  const recipeRow = queryOne(db, `SELECT * FROM bait_recipes WHERE id = ?`, [id]);
  if (!recipeRow) {
    res.status(404).json({ success: false, error: '配方不存在' });
    return;
  }
  const recipe = baitRecipeRowToObj(recipeRow);

  if (recipe.accessType === 'free') {
    res.status(400).json({ success: false, error: '该配方是免费的' });
    return;
  }

  const memberRow = queryOne(db, `SELECT * FROM members WHERE id = ?`, [Number(memberId)]);
  if (!memberRow) {
    res.status(404).json({ success: false, error: '会员不存在' });
    return;
  }
  const member = memberRowToObj(memberRow);

  const existingPurchase = queryOne(
    db,
    `SELECT id FROM recipe_purchases WHERE recipe_id = ? AND member_id = ?`,
    [id, Number(memberId)]
  );
  if (existingPurchase) {
    res.status(400).json({ success: false, error: '您已购买过该配方' });
    return;
  }

  let amount = 0;
  if (purchaseType === 'paid') {
    if (recipe.accessType !== 'paid') {
      res.status(400).json({ success: false, error: '该配方不支持付费购买' });
      return;
    }
    amount = recipe.price;
  } else if (purchaseType === 'points') {
    if (recipe.accessType !== 'points') {
      res.status(400).json({ success: false, error: '该配方不支持积分兑换' });
      return;
    }
    if (member.balance < recipe.pointsCost) {
      res.status(400).json({ success: false, error: '积分余额不足' });
      return;
    }
    amount = recipe.pointsCost;
  } else {
    res.status(400).json({ success: false, error: '无效的购买方式' });
    return;
  }

  db.exec('BEGIN TRANSACTION');
  try {
    if (purchaseType === 'points') {
      execute(
        db,
        `UPDATE members SET balance = balance - ?, total_consume = total_consume + ? WHERE id = ?`,
        [amount, amount, Number(memberId)]
      );
    }

    execute(
      db,
      `INSERT INTO recipe_purchases (recipe_id, recipe_title, member_id, member_name, purchase_type, amount)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, recipe.title, Number(memberId), member.name, purchaseType, amount]
    );

    db.exec('COMMIT');
    saveDB();

    const updatedRecipe = queryOne(db, `SELECT * FROM bait_recipes WHERE id = ?`, [id]);
    res.json({
      success: true,
      data: {
        ...baitRecipeRowToObj(updatedRecipe!),
        canView: true,
        purchased: true
      }
    });
  } catch (e) {
    db.exec('ROLLBACK');
    res.status(500).json({ success: false, error: '购买失败' });
  }
};

export const getPurchases = (req: Request, res: Response) => {
  const db = getDB();
  const { memberId } = req.query;

  let sql = `SELECT * FROM recipe_purchases WHERE 1=1`;
  const params: any[] = [];

  if (memberId) {
    sql += ` AND member_id = ?`;
    params.push(Number(memberId));
  }

  sql += ` ORDER BY id DESC`;

  const rows = queryAll(db, sql, params);
  res.json({ success: true, data: rows.map(r => recipePurchaseRowToObj(r)) });
};
