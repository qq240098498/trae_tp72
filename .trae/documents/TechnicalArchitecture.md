## 1. 架构设计

```mermaid
graph TB
    subgraph "前端层"
        A["React 18 + TypeScript"] --> B["React Router 路由"]
        A --> C["Zustand 状态管理"]
        A --> D["Tailwind CSS 样式"]
        A --> E["Lucide React 图标"]
    end
    
    subgraph "API 网关"
        F["Vite 开发代理"]
    end
    
    subgraph "后端层"
        G["Express 4 + TypeScript"] --> H["REST API 控制器"]
        H --> I["业务服务层"]
        I --> J["数据访问层"]
    end
    
    subgraph "数据层"
        K["SQLite 数据库"] --> L["better-sqlite3 驱动"]
        J --> L
    end
    
    E --> F
    F --> G
```

---

## 2. 技术描述

- **前端**：React@18 + TypeScript@5 + Tailwind CSS@3 + Vite@5
- **状态管理**：Zustand@4（轻量、简洁、支持中间件持久化）
- **路由**：React Router DOM@6
- **图标**：Lucide React@0.344
- **后端**：Express@4 + TypeScript@5 + ts-node-dev
- **数据库**：SQLite（better-sqlite3 同步驱动，零配置，适合小型管理系统）
- **初始化工具**：vite-init（react-express-ts 模板）

---

## 3. 路由定义

### 前端路由

| 路由路径 | 页面组件 | 用途 |
|----------|----------|------|
| `/` | Dashboard | 仪表板首页 |
| `/inventory` | InventoryList | 库存商品列表 |
| `/inventory/new` | InventoryForm | 新增商品 |
| `/inventory/:id/edit` | InventoryForm | 编辑商品 |
| `/inventory/stock-in` | StockInForm | 入库登记 |
| `/sales` | SalesList | 销售记录 |
| `/sales/checkout` | Checkout | 收银台 |
| `/members` | MemberList | 会员列表 |
| `/members/new` | MemberForm | 新增会员 |
| `/members/:id` | MemberDetail | 会员详情/充值 |
| `/fishing` | FishingOverview | 钓场概览 |
| `/fishing/open` | FishingOpen | 开单入场 |
| `/fishing/settle/:id` | FishingSettle | 结算离场 |
| `/catches` | CatchList | 钓获记录 |
| `/catches/new` | CatchForm | 新增钓获 |
| `/config` | SystemConfig | 系统配置（价格/鱼种等） |

### 后端 API 路由

| 方法 | 路径 | 用途 |
|------|------|------|
| GET | `/api/inventory` | 获取商品列表（支持分类、搜索） |
| GET | `/api/inventory/:id` | 获取商品详情 |
| POST | `/api/inventory` | 新增商品 |
| PUT | `/api/inventory/:id` | 更新商品 |
| DELETE | `/api/inventory/:id` | 删除商品 |
| POST | `/api/stock-in` | 商品入库 |
| GET | `/api/sales` | 销售记录列表 |
| POST | `/api/sales` | 创建销售单 |
| GET | `/api/members` | 会员列表 |
| GET | `/api/members/:id` | 会员详情 |
| POST | `/api/members` | 新增会员 |
| POST | `/api/members/:id/recharge` | 会员充值 |
| GET | `/api/fishing/sessions` | 钓场场次列表（在钓/已结束） |
| POST | `/api/fishing/sessions` | 开单入场 |
| POST | `/api/fishing/sessions/:id/settle` | 结算离场 |
| GET | `/api/fishing/prices` | 获取价格配置 |
| GET | `/api/catches` | 钓获记录列表 |
| POST | `/api/catches` | 新增钓获记录 |
| GET | `/api/config/fish-species` | 获取鱼种列表 |
| GET | `/api/dashboard/stats` | 获取仪表板统计数据 |

---

## 4. API 类型定义

```typescript
// 商品分类
type ProductCategory = 'rod' | 'line' | 'float' | 'hook' | 'bait' | 'box' | 'chair' | 'other';

// 场次类型
type SessionType = 'regular' | 'tou'; // regular=正钓, tou=偷驴

// 计费方式
type BillingMode = 'per_rod' | 'per_hour';

// 支付方式
type PaymentMethod = 'cash' | 'balance' | 'qrcode';

interface Product {
  id: number;
  category: ProductCategory;
  brand: string;
  model: string;
  spec?: string;
  costPrice: number;
  sellPrice: number;
  stock: number;
  minStock: number;
  createdAt: string;
  updatedAt: string;
}

interface StockInRecord {
  id: number;
  productId: number;
  quantity: number;
  unitCost: number;
  supplier?: string;
  operatorId: number;
  createdAt: string;
}

interface SaleOrder {
  id: number;
  orderNo: string;
  memberId?: number;
  items: SaleOrderItem[];
  subtotal: number;
  discount: number;
  total: number;
  paymentMethod: PaymentMethod;
  operatorId: number;
  createdAt: string;
}

interface SaleOrderItem {
  id: number;
  saleOrderId: number;
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

interface Member {
  id: number;
  name: string;
  phone: string;
  level: number;
  balance: number;
  totalRecharge: number;
  totalConsume: number;
  createdAt: string;
}

interface RechargeRecord {
  id: number;
  memberId: number;
  amount: number;
  bonus: number;
  operatorId: number;
  createdAt: string;
}

interface FishingSession {
  id: number;
  sessionNo: string;
  memberId?: number;
  customerName?: string;
  customerPhone?: string;
  sessionType: SessionType;
  billingMode: BillingMode;
  rodCount: number;
  pegNo?: string;
  unitPrice: number;
  startTime: string;
  endTime?: string;
  hours?: number;
  fishingFee: number;
  catchRebate: number;
  totalAmount: number;
  paidAmount: number;
  paymentMethod?: PaymentMethod;
  status: 'fishing' | 'settled' | 'void';
  operatorId: number;
  createdAt: string;
}

interface CatchRecord {
  id: number;
  fishingSessionId: number;
  species: string;
  weight: number;
  returned: boolean;
  unitPrice: number;
  rebateAmount: number;
  operatorId: number;
  createdAt: string;
}

interface FishSpecies {
  id: number;
  name: string;
  rebatePrice: number;
}

interface PriceConfig {
  regularPerRod: number;      // 正钓按竿单价
  touPerHour: number;          // 偷驴按时单价
  defaultPegCount: number;     // 默认钓位数
}
```

---

## 5. 服务器架构图

```mermaid
graph TD
    A["Express App"] --> B["中间件层"]
    B --> B1["CORS"]
    B --> B2["JSON Body Parser"]
    B --> B3["错误处理"]
    
    A --> C["路由层 Controllers"]
    C --> C1["InventoryController"]
    C --> C2["SalesController"]
    C --> C3["MemberController"]
    C --> C4["FishingController"]
    C --> C5["CatchController"]
    C --> C6["DashboardController"]
    C --> C7["ConfigController"]
    
    C --> D["服务层 Services"]
    D --> D1["InventoryService"]
    D --> D2["SalesService"]
    D --> D3["MemberService"]
    D --> D4["FishingService"]
    D --> D5["CatchService"]
    D --> D6["PricingService"]
    
    D --> E["数据访问层 Repositories"]
    E --> E1["BaseRepository"]
    E --> E2["ProductRepo"]
    E --> E3["SaleOrderRepo"]
    E --> E4["MemberRepo"]
    E --> E5["FishingSessionRepo"]
    E --> E6["CatchRecordRepo"]
    
    E --> F["SQLite Database (better-sqlite3)"]
```

---

## 6. 数据模型

### 6.1 ER 图

```mermaid
erDiagram
    PRODUCT ||--o{ STOCK_IN_RECORD : "入库"
    PRODUCT ||--o{ SALE_ORDER_ITEM : "销售"
    SALE_ORDER ||--|{ SALE_ORDER_ITEM : "包含"
    MEMBER ||--o{ SALE_ORDER : "消费"
    MEMBER ||--o{ RECHARGE_RECORD : "充值"
    MEMBER ||--o{ FISHING_SESSION : "钓鱼"
    FISHING_SESSION ||--o{ CATCH_RECORD : "钓获"
    FISHING_SESSION ||--o| CATCH_RECORD : "回鱼抵扣"
    FISH_SPECIES ||--o{ CATCH_RECORD : "鱼种"

    PRODUCT {
        INTEGER id PK
        TEXT category
        TEXT brand
        TEXT model
        TEXT spec
        REAL cost_price
        REAL sell_price
        INTEGER stock
        INTEGER min_stock
        TEXT created_at
        TEXT updated_at
    }

    STOCK_IN_RECORD {
        INTEGER id PK
        INTEGER product_id FK
        INTEGER quantity
        REAL unit_cost
        TEXT supplier
        INTEGER operator_id
        TEXT created_at
    }

    SALE_ORDER {
        INTEGER id PK
        TEXT order_no
        INTEGER member_id FK
        REAL subtotal
        REAL discount
        REAL total
        TEXT payment_method
        INTEGER operator_id
        TEXT created_at
    }

    SALE_ORDER_ITEM {
        INTEGER id PK
        INTEGER sale_order_id FK
        INTEGER product_id FK
        TEXT product_name
        INTEGER quantity
        REAL unit_price
        REAL amount
    }

    MEMBER {
        INTEGER id PK
        TEXT name
        TEXT phone
        INTEGER level
        REAL balance
        REAL total_recharge
        REAL total_consume
        TEXT created_at
    }

    RECHARGE_RECORD {
        INTEGER id PK
        INTEGER member_id FK
        REAL amount
        REAL bonus
        INTEGER operator_id
        TEXT created_at
    }

    FISHING_SESSION {
        INTEGER id PK
        TEXT session_no
        INTEGER member_id FK
        TEXT customer_name
        TEXT customer_phone
        TEXT session_type
        TEXT billing_mode
        INTEGER rod_count
        TEXT peg_no
        REAL unit_price
        TEXT start_time
        TEXT end_time
        REAL hours
        REAL fishing_fee
        REAL catch_rebate
        REAL total_amount
        REAL paid_amount
        TEXT payment_method
        TEXT status
        INTEGER operator_id
        TEXT created_at
    }

    CATCH_RECORD {
        INTEGER id PK
        INTEGER fishing_session_id FK
        TEXT species
        REAL weight
        INTEGER returned
        REAL unit_price
        REAL rebate_amount
        INTEGER operator_id
        TEXT created_at
    }

    FISH_SPECIES {
        INTEGER id PK
        TEXT name
        REAL rebate_price
    }

    PRICE_CONFIG {
        TEXT config_key PK
        REAL config_value
    }
```

### 6.2 DDL 初始化语句

```sql
-- 商品表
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

-- 入库记录表
CREATE TABLE IF NOT EXISTS stock_in_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL,
  quantity INTEGER NOT NULL,
  unit_cost REAL NOT NULL,
  supplier TEXT,
  operator_id INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  FOREIGN KEY (product_id) REFERENCES products(id)
);

-- 销售单表
CREATE TABLE IF NOT EXISTS sale_orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_no TEXT NOT NULL UNIQUE,
  member_id INTEGER,
  subtotal REAL NOT NULL DEFAULT 0,
  discount REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL DEFAULT 0,
  payment_method TEXT NOT NULL,
  operator_id INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  FOREIGN KEY (member_id) REFERENCES members(id)
);

-- 销售明细表
CREATE TABLE IF NOT EXISTS sale_order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sale_order_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  product_name TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  unit_price REAL NOT NULL,
  amount REAL NOT NULL,
  FOREIGN KEY (sale_order_id) REFERENCES sale_orders(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);

-- 会员表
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

-- 充值记录表
CREATE TABLE IF NOT EXISTS recharge_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id INTEGER NOT NULL,
  amount REAL NOT NULL,
  bonus REAL NOT NULL DEFAULT 0,
  operator_id INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  FOREIGN KEY (member_id) REFERENCES members(id)
);

-- 钓场场次表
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
  total_amount REAL NOT NULL DEFAULT 0,
  paid_amount REAL NOT NULL DEFAULT 0,
  payment_method TEXT,
  status TEXT NOT NULL DEFAULT 'fishing',
  operator_id INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  FOREIGN KEY (member_id) REFERENCES members(id)
);

-- 钓获记录表
CREATE TABLE IF NOT EXISTS catch_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fishing_session_id INTEGER NOT NULL,
  species TEXT NOT NULL,
  weight REAL NOT NULL,
  returned INTEGER NOT NULL DEFAULT 0,
  unit_price REAL NOT NULL DEFAULT 0,
  rebate_amount REAL NOT NULL DEFAULT 0,
  operator_id INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  FOREIGN KEY (fishing_session_id) REFERENCES fishing_sessions(id)
);

-- 鱼种表
CREATE TABLE IF NOT EXISTS fish_species (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  rebate_price REAL NOT NULL DEFAULT 0
);

-- 配置表
CREATE TABLE IF NOT EXISTS price_configs (
  config_key TEXT PRIMARY KEY,
  config_value REAL NOT NULL DEFAULT 0
);

-- 初始价格配置
INSERT OR IGNORE INTO price_configs (config_key, config_value) VALUES
  ('regular_per_rod', 200),
  ('tou_per_hour', 30),
  ('default_peg_count', 30);

-- 初始鱼种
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

-- 初始商品数据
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

-- 初始会员数据
INSERT OR IGNORE INTO members (name, phone, level, balance, total_recharge, total_consume) VALUES
  ('张三', '13800138001', 2, 1580.00, 3000.00, 1420.00),
  ('李四', '13800138002', 1, 320.00, 1000.00, 680.00),
  ('王五', '13800138003', 3, 5280.00, 8000.00, 2720.00);
```
