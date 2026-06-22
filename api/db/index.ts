import initSqlJs, { Database } from 'sql.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let db: Database | null = null;
const DB_FILE_PATH = path.join(__dirname, '..', '..', 'data.sqlite');

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category TEXT NOT NULL,
  brand TEXT NOT NULL,
  model TEXT NOT NULL,
  spec TEXT,
  cost_price REAL NOT NULL DEFAULT 0,
  sell_price REAL NOT NULL DEFAULT 0,
  stock INTEGER NOT NULL DEFAULT 0,
  min_stock INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand);

CREATE TABLE IF NOT EXISTS stock_in_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL,
  quantity INTEGER NOT NULL,
  unit_cost REAL NOT NULL,
  supplier TEXT,
  operator_id INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS sale_orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_no TEXT NOT NULL UNIQUE,
  member_id INTEGER,
  subtotal REAL NOT NULL DEFAULT 0,
  discount REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL DEFAULT 0,
  payment_method TEXT NOT NULL,
  operator_id INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS sale_order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sale_order_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  product_name TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  unit_price REAL NOT NULL,
  amount REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  level INTEGER NOT NULL DEFAULT 1,
  balance REAL NOT NULL DEFAULT 0,
  total_recharge REAL NOT NULL DEFAULT 0,
  total_consume REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS recharge_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id INTEGER NOT NULL,
  amount REAL NOT NULL,
  bonus REAL NOT NULL DEFAULT 0,
  operator_id INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS fishing_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_no TEXT NOT NULL UNIQUE,
  member_id INTEGER,
  customer_name TEXT,
  customer_phone TEXT,
  session_type TEXT NOT NULL,
  billing_mode TEXT NOT NULL,
  rod_count INTEGER NOT NULL DEFAULT 1,
  peg_no TEXT,
  unit_price REAL NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT,
  hours REAL,
  fishing_fee REAL NOT NULL DEFAULT 0,
  catch_rebate REAL NOT NULL DEFAULT 0,
  recipe_fee REAL NOT NULL DEFAULT 0,
  total_amount REAL NOT NULL DEFAULT 0,
  paid_amount REAL NOT NULL DEFAULT 0,
  payment_method TEXT,
  status TEXT NOT NULL DEFAULT 'fishing',
  operator_id INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS session_recipes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id INTEGER NOT NULL,
  recipe_id INTEGER NOT NULL,
  recipe_title TEXT,
  price REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS catch_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fishing_session_id INTEGER NOT NULL,
  species TEXT NOT NULL,
  weight REAL NOT NULL,
  returned INTEGER NOT NULL DEFAULT 0,
  unit_price REAL NOT NULL DEFAULT 0,
  rebate_amount REAL NOT NULL DEFAULT 0,
  operator_id INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS fish_species (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  rebate_price REAL NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS price_configs (
  config_key TEXT PRIMARY KEY,
  config_value REAL NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS bait_recipes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  author_id INTEGER,
  author_name TEXT,
  description TEXT NOT NULL DEFAULT '',
  ingredients TEXT NOT NULL DEFAULT '',
  steps TEXT NOT NULL DEFAULT '',
  tips TEXT,
  season TEXT NOT NULL DEFAULT 'all',
  water_type TEXT NOT NULL DEFAULT 'pond',
  target_species TEXT NOT NULL DEFAULT '',
  access_type TEXT NOT NULL DEFAULT 'free',
  price REAL NOT NULL DEFAULT 0,
  points_cost INTEGER NOT NULL DEFAULT 0,
  view_count INTEGER NOT NULL DEFAULT 0,
  like_count INTEGER NOT NULL DEFAULT 0,
  is_public INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE INDEX IF NOT EXISTS idx_bait_recipes_season ON bait_recipes(season);
CREATE INDEX IF NOT EXISTS idx_bait_recipes_water_type ON bait_recipes(water_type);
CREATE INDEX IF NOT EXISTS idx_bait_recipes_access_type ON bait_recipes(access_type);
CREATE INDEX IF NOT EXISTS idx_bait_recipes_is_public ON bait_recipes(is_public);

CREATE TABLE IF NOT EXISTS recipe_purchases (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  recipe_id INTEGER NOT NULL,
  recipe_title TEXT,
  member_id INTEGER NOT NULL,
  member_name TEXT,
  purchase_type TEXT NOT NULL,
  amount REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE INDEX IF NOT EXISTS idx_recipe_purchases_recipe ON recipe_purchases(recipe_id);
CREATE INDEX IF NOT EXISTS idx_recipe_purchases_member ON recipe_purchases(member_id);
`;

const SEED_DATA_SQL = `
INSERT OR IGNORE INTO price_configs (config_key, config_value) VALUES
  ('regular_per_rod', 200),
  ('tou_per_hour', 30),
  ('default_peg_count', 30);

INSERT OR IGNORE INTO fish_species (name, rebate_price) VALUES
  ('鲤鱼', 4),
  ('鲫鱼', 3),
  ('草鱼', 5),
  ('青鱼', 8),
  ('鲢鱼', 3),
  ('鳙鱼', 3),
  ('罗非', 4),
  ('鲈鱼', 10),
  ('黑鱼', 6),
  ('鳊鱼', 4);

INSERT OR IGNORE INTO products (category, brand, model, spec, cost_price, sell_price, stock, min_stock) VALUES
  ('rod', '达亿瓦', '波纹极', '5.4m 28调', 1800, 2580, 5, 2),
  ('rod', '禧玛诺', '爽风', '4.5m 19调', 1200, 1780, 8, 3),
  ('rod', '化氏', '一味 EX', '6.3m 28调', 450, 699, 12, 5),
  ('line', '美人鱼', '金牌', '3.0号 100m', 35, 68, 50, 10),
  ('line', '中西', '影蚕', '2.0号 50m', 28, 55, 80, 20),
  ('float', '阿卢', 'C08', '2号芦苇', 80, 150, 20, 5),
  ('float', '黄金眼', 'R-009', '3号纳米', 40, 80, 30, 8),
  ('hook', '钩尖江湖', '新关东', '0.5号 50枚', 12, 25, 100, 20),
  ('hook', '土肥富', '伊势尼', '5号 100枚', 18, 35, 80, 15),
  ('bait', '老鬼', '九一八', '腥香 300g', 8, 18, 200, 30),
  ('bait', '龙王恨', '野战蓝鲫', '香腥 300g', 7, 15, 250, 40),
  ('box', '连球', 'LQ-226', '32L 四脚升降', 280, 458, 10, 3),
  ('box', '佳钓尼', 'MC-01', '29L 靠背款', 180, 328, 15, 5),
  ('chair', '汇川', 'HC-888', '大号 铝合金', 150, 268, 18, 5);

INSERT OR IGNORE INTO members (name, phone, level, balance, total_recharge, total_consume) VALUES
  ('张三', '13800138001', 2, 1580.00, 3000.00, 1420.00),
  ('李四', '13800138002', 1, 320.00, 1000.00, 680.00),
  ('王五', '13800138003', 3, 5280.00, 8000.00, 2720.00);

INSERT OR IGNORE INTO bait_recipes (title, author_name, description, ingredients, steps, tips, season, water_type, target_species, access_type, price, points_cost, view_count, like_count, is_public) VALUES
  ('野钓鲫鱼经典配方', '老钓手', '经过多年实践验证的野钓鲫鱼神饵，适口性强，诱鱼快',
    '九一八腥香 30%、野战蓝鲫 30%、速攻2号 20%、拉丝粉 20%',
    '1. 按比例混合所有粉饵\n2. 加入1:1的水快速搅拌\n3. 静置5分钟让饵料充分吸水\n4. 打揉成团即可使用',
    '水温低时可适当增加腥饵比例，水温高时减少腥味',
    'spring', 'pond', '鲫鱼', 'free', 0, 0, 128, 32, 1),
  ('黑坑鲤鱼爆护配方', '黑坑王', '专门针对黑坑鲤鱼的秘制配方，上过百斤鱼获',
    '小黄面 60%、红薯膏 10%、大麦膏 10%、药酒 5%、雪花粉 15%',
    '1. 小黄面为主料\n2. 加入小药混合均匀\n3. 加水调成散炮状态\n4. 作钓时可配合软黏饵使用',
    '建议提前打窝，诱钓结合效果更佳',
    'summer', 'blackpit', '鲤鱼', 'paid', 29.9, 0, 256, 89, 1),
  ('夏季草鱼草饵配方', '草鱼杀手', '夏季高温天气专攻草鱼的天然饵料',
    '新鲜玉米粒 50%、嫩草叶 30%、麦麸 20%、酵母粉少许',
    '1. 玉米粒煮熟\n2. 嫩草叶切碎\n3. 麦麸炒香\n4. 混合后发酵24小时',
    '发酵时间越长味道越浓，但注意不要变质',
    'summer', 'lake', '草鱼', 'points', 0, 50, 89, 21, 1),
  ('冬季大棚鲫鱼配方', '大棚高手', '冬季室内大棚钓鲫鱼的专用小药配方',
    '红虫粉 40%、虾粉 20%、奶香粉 15%、状态粉 25%',
    '1. 所有粉饵混合均匀\n2. 加入温水搅拌\n3. 静置3-5分钟\n4. 打揉至合适状态',
    '冬季水温低，饵料醒饵时间要加长',
    'winter', 'blackpit', '鲫鱼', 'paid', 19.9, 0, 167, 45, 1),
  ('江河野钓综合饵', '江河猎人', '适用于江河各种鱼种的广谱性饵料',
    '螺鲤 30%、九一八 30%、速攻 20%、酒米 20%',
    '1. 粉饵混合\n2. 加水搅拌\n3. 加入酒米\n4. 打揉成团',
    '走水区域饵料要打黏一些，减少雾化',
    'all', 'river', '综合鱼种', 'free', 0, 0, 203, 56, 1),
  ('水库大青鱼秘制', '大物猎手', '专攻水库大青鱼的重窝配方',
    '田螺肉 40%、蚕蛹粉 20%、玉米 20%、麦麸 20%、红糖适量',
    '1. 田螺肉搅碎\n2. 玉米煮熟\n3. 所有材料混合\n4. 密封发酵48小时',
    '提前2-3天打重窝效果最佳',
    'autumn', 'reservoir', '青鱼', 'points', 0, 100, 78, 34, 1);
`;

export function queryAll(db: Database, sql: string, params: any[] = []): any[][] {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows: any[][] = [];
  while (stmt.step()) {
    rows.push(stmt.get());
  }
  stmt.free();
  return rows;
}

export function queryOne(db: Database, sql: string, params: any[] = []): any[] | undefined {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  let result: any[] | undefined;
  if (stmt.step()) {
    result = stmt.get();
  }
  stmt.free();
  return result;
}

export function execute(db: Database, sql: string, params: any[] = []): { changes: number; lastInsertRowid: number } {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  stmt.step();
  stmt.free();
  const changes = db.getRowsModified();
  const idRow = queryOne(db, 'SELECT last_insert_rowid()');
  const lastInsertRowid = idRow ? Number(idRow[0]) : 0;
  return { changes, lastInsertRowid };
}

function productRowToObj(row: any[]) {
  return {
    id: row[0],
    category: row[1],
    brand: row[2],
    model: row[3],
    spec: row[4],
    costPrice: row[5],
    sellPrice: row[6],
    stock: row[7],
    minStock: row[8],
    createdAt: row[9],
    updatedAt: row[10]
  };
}

function memberRowToObj(row: any[]) {
  return {
    id: row[0],
    name: row[1],
    phone: row[2],
    level: row[3],
    balance: row[4],
    totalRecharge: row[5],
    totalConsume: row[6],
    createdAt: row[7]
  };
}

function saleOrderRowToObj(row: any[]) {
  return {
    id: row[0],
    orderNo: row[1],
    memberId: row[2],
    subtotal: row[3],
    discount: row[4],
    total: row[5],
    paymentMethod: row[6],
    operatorId: row[7],
    createdAt: row[8]
  };
}

function fishingSessionRowToObj(row: any[]) {
  return {
    id: row[0],
    sessionNo: row[1],
    memberId: row[2],
    customerName: row[3],
    customerPhone: row[4],
    sessionType: row[5],
    billingMode: row[6],
    rodCount: row[7],
    pegNo: row[8],
    unitPrice: row[9],
    startTime: row[10],
    endTime: row[11],
    hours: row[12],
    fishingFee: row[13],
    catchRebate: row[14],
    recipeFee: row[15],
    totalAmount: row[16],
    paidAmount: row[17],
    paymentMethod: row[18],
    status: row[19],
    operatorId: row[20],
    createdAt: row[21]
  };
}

function catchRowToObj(row: any[]) {
  return {
    id: row[0],
    fishingSessionId: row[1],
    species: row[2],
    weight: row[3],
    returned: row[4] === 1,
    unitPrice: row[5],
    rebateAmount: row[6],
    operatorId: row[7],
    createdAt: row[8]
  };
}

function baitRecipeRowToObj(row: any[]) {
  return {
    id: row[0],
    title: row[1],
    authorId: row[2],
    authorName: row[3],
    description: row[4],
    ingredients: row[5],
    steps: row[6],
    tips: row[7],
    season: row[8],
    waterType: row[9],
    targetSpecies: row[10],
    accessType: row[11],
    price: row[12],
    pointsCost: row[13],
    viewCount: row[14],
    likeCount: row[15],
    isPublic: row[16] === 1,
    createdAt: row[17],
    updatedAt: row[18]
  };
}

function recipePurchaseRowToObj(row: any[]) {
  return {
    id: row[0],
    recipeId: row[1],
    recipeTitle: row[2],
    memberId: row[3],
    memberName: row[4],
    purchaseType: row[5],
    amount: row[6],
    createdAt: row[7]
  };
}

export async function initDB(): Promise<Database> {
  if (db) return db;

  const SQL = await initSqlJs({
    locateFile: (file) => path.join(__dirname, '..', '..', 'node_modules', 'sql.js', 'dist', file)
  });

  if (fs.existsSync(DB_FILE_PATH)) {
    const buf = fs.readFileSync(DB_FILE_PATH);
    db = new SQL.Database(new Uint8Array(buf));
    
    // 数据库迁移：添加新列
    try {
      // 检查并添加 recipe_fee 列
      const cols = db.exec("PRAGMA table_info(fishing_sessions)");
      const colNames = cols[0]?.values.map((c: any[]) => c[1]) || [];
      if (!colNames.includes('recipe_fee')) {
        db.exec('ALTER TABLE fishing_sessions ADD COLUMN recipe_fee REAL NOT NULL DEFAULT 0');
      }
    } catch (e) {
      console.log('Migration note:', e);
    }
    
    db.exec(SCHEMA_SQL);
    db.exec(SEED_DATA_SQL);
    saveDB();
  } else {
    db = new SQL.Database();
    db.exec(SCHEMA_SQL);
    db.exec(SEED_DATA_SQL);
    saveDB();
  }

  return db;
}

export function saveDB(): void {
  if (!db) return;
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_FILE_PATH, buffer);
}

export function getDB(): Database {
  if (!db) throw new Error('Database not initialized');
  return db;
}

export { productRowToObj, memberRowToObj, saleOrderRowToObj, fishingSessionRowToObj, catchRowToObj, baitRecipeRowToObj, recipePurchaseRowToObj };
