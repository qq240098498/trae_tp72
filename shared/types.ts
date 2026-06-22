export type ProductCategory = 'rod' | 'line' | 'float' | 'hook' | 'bait' | 'box' | 'chair' | 'other';

export const PRODUCT_CATEGORY_LABELS: Record<ProductCategory, string> = {
  rod: '鱼竿',
  line: '鱼线',
  float: '鱼漂',
  hook: '鱼钩',
  bait: '鱼饵',
  box: '钓箱',
  chair: '钓椅',
  other: '其他'
};

export type SessionType = 'regular' | 'tou';
export const SESSION_TYPE_LABELS: Record<SessionType, string> = {
  regular: '正钓',
  tou: '偷驴'
};

export type BillingMode = 'per_rod' | 'per_hour';
export const BILLING_MODE_LABELS: Record<BillingMode, string> = {
  per_rod: '按竿计费',
  per_hour: '按小时计费'
};

export type PaymentMethod = 'cash' | 'balance' | 'qrcode';
export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: '现金',
  balance: '储值余额',
  qrcode: '扫码支付'
};

export type SessionStatus = 'fishing' | 'settled' | 'void';
export const SESSION_STATUS_LABELS: Record<SessionStatus, string> = {
  fishing: '在钓中',
  settled: '已结算',
  void: '已作废'
};

export interface Product {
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

export interface StockInRecord {
  id: number;
  productId: number;
  productName?: string;
  quantity: number;
  unitCost: number;
  supplier?: string;
  operatorId: number;
  createdAt: string;
}

export interface SaleOrder {
  id: number;
  orderNo: string;
  memberId?: number;
  memberName?: string;
  items: SaleOrderItem[];
  subtotal: number;
  discount: number;
  total: number;
  paymentMethod: PaymentMethod;
  operatorId: number;
  createdAt: string;
}

export interface SaleOrderItem {
  id: number;
  saleOrderId: number;
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

export interface Member {
  id: number;
  name: string;
  phone: string;
  level: number;
  balance: number;
  totalRecharge: number;
  totalConsume: number;
  createdAt: string;
}

export interface RechargeRecord {
  id: number;
  memberId: number;
  memberName?: string;
  amount: number;
  bonus: number;
  operatorId: number;
  createdAt: string;
}

export interface FishingSession {
  id: number;
  sessionNo: string;
  memberId?: number;
  memberName?: string;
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
  recipeFee: number;
  totalAmount: number;
  paidAmount: number;
  paymentMethod?: PaymentMethod;
  status: SessionStatus;
  operatorId: number;
  createdAt: string;
  recipes?: Array<{ recipeId: number; recipeTitle: string; price: number }>;
}

export interface CatchRecord {
  id: number;
  fishingSessionId: number;
  sessionNo?: string;
  species: string;
  weight: number;
  returned: boolean;
  unitPrice: number;
  rebateAmount: number;
  operatorId: number;
  createdAt: string;
}

export interface FishSpecies {
  id: number;
  name: string;
  rebatePrice: number;
}

export interface PriceConfig {
  regularPerRod: number;
  touPerHour: number;
  defaultPegCount: number;
}

export type RecipeSeason = 'spring' | 'summer' | 'autumn' | 'winter' | 'all';
export const RECIPE_SEASON_LABELS: Record<RecipeSeason, string> = {
  spring: '春季',
  summer: '夏季',
  autumn: '秋季',
  winter: '冬季',
  all: '四季通用'
};

export type RecipeWaterType = 'pond' | 'river' | 'lake' | 'reservoir' | 'sea' | 'blackpit';
export const RECIPE_WATER_TYPE_LABELS: Record<RecipeWaterType, string> = {
  pond: '池塘',
  river: '江河',
  lake: '湖泊',
  reservoir: '水库',
  sea: '海钓',
  blackpit: '黑坑'
};

export type RecipeAccessType = 'free' | 'points' | 'paid';
export const RECIPE_ACCESS_TYPE_LABELS: Record<RecipeAccessType, string> = {
  free: '免费',
  points: '积分兑换',
  paid: '付费查看'
};

export interface BaitRecipe {
  id: number;
  title: string;
  authorId?: number;
  authorName?: string;
  description: string;
  ingredients: string;
  steps: string;
  tips?: string;
  season: RecipeSeason;
  waterType: RecipeWaterType;
  targetSpecies: string;
  accessType: RecipeAccessType;
  price: number;
  pointsCost: number;
  viewCount: number;
  likeCount: number;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RecipePurchase {
  id: number;
  recipeId: number;
  recipeTitle?: string;
  memberId: number;
  memberName?: string;
  purchaseType: 'points' | 'paid';
  amount: number;
  createdAt: string;
}

export interface DashboardStats {
  todaySales: number;
  todaySalesCount: number;
  memberCount: number;
  fishingCount: number;
  lowStockCount: number;
  todayRevenue: number;
  todayRebate: number;
}
