import type {
  Product, StockInRecord, SaleOrder, Member, FishingSession,
  CatchRecord, FishSpecies, PriceConfig, DashboardStats,
  BaitRecipe, RecipePurchase
} from '@shared/types';

const BASE = '/api';

async function req<T = any>(path: string, options: RequestInit = {}): Promise<{ success: boolean; data: T; error?: string }> {
  const res = await fetch(BASE + path, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.error || '请求失败');
  return json;
}

export const api = {
  dashboard: {
    stats: () => req<DashboardStats>('/dashboard/stats').then(r => r.data),
  },
  inventory: {
    list: (params?: { category?: string; search?: string; lowStock?: boolean }) => {
      const q = new URLSearchParams();
      if (params?.category) q.set('category', params.category);
      if (params?.search) q.set('search', params.search);
      if (params?.lowStock) q.set('lowStock', 'true');
      return req<Product[]>(`/inventory?${q.toString()}`).then(r => r.data);
    },
    get: (id: number) => req<Product>(`/inventory/${id}`).then(r => r.data),
    create: (data: Partial<Product>) => req<Product>('/inventory', { method: 'POST', body: JSON.stringify(data) }).then(r => r.data),
    update: (id: number, data: Partial<Product>) => req<Product>(`/inventory/${id}`, { method: 'PUT', body: JSON.stringify(data) }).then(r => r.data),
    remove: (id: number) => req(`/inventory/${id}`, { method: 'DELETE' }),
    stockIn: (data: any) => req<Product>('/stock-in', { method: 'POST', body: JSON.stringify(data) }).then(r => r.data),
    stockRecords: () => req<StockInRecord[]>('/stock-in/records').then(r => r.data),
  },
  sales: {
    list: () => req<SaleOrder[]>('/sales').then(r => r.data),
    create: (data: any) => req<any>('/sales', { method: 'POST', body: JSON.stringify(data) }).then(r => r.data),
  },
  members: {
    list: (search?: string) => {
      const q = search ? `?search=${encodeURIComponent(search)}` : '';
      return req<Member[]>(`/members${q}`).then(r => r.data);
    },
    get: (id: number) => req<any>(`/members/${id}`).then(r => r.data),
    create: (data: Partial<Member>) => req<Member>('/members', { method: 'POST', body: JSON.stringify(data) }).then(r => r.data),
    recharge: (id: number, data: { amount: number; bonus?: number }) =>
      req<Member>(`/members/${id}/recharge`, { method: 'POST', body: JSON.stringify(data) }).then(r => r.data),
  },
  fishing: {
    sessions: (status?: string) => {
      const q = status ? `?status=${status}` : '';
      return req<FishingSession[]>(`/fishing/sessions${q}`).then(r => r.data);
    },
    prices: () => req<PriceConfig>('/fishing/prices').then(r => r.data),
    updatePrices: (data: Partial<PriceConfig>) =>
      req<PriceConfig>('/fishing/prices', { method: 'PUT', body: JSON.stringify(data) }).then(r => r.data),
    open: (data: any) => req<FishingSession>('/fishing/sessions', { method: 'POST', body: JSON.stringify(data) }).then(r => r.data),
    settle: (id: number, data: { paymentMethod: string }) =>
      req<FishingSession>(`/fishing/sessions/${id}/settle`, { method: 'POST', body: JSON.stringify(data) }).then(r => r.data),
  },
  catches: {
    list: (sessionId?: number) => {
      const q = sessionId ? `?sessionId=${sessionId}` : '';
      return req<CatchRecord[]>(`/catches${q}`).then(r => r.data);
    },
    species: () => req<FishSpecies[]>('/config/fish-species').then(r => r.data),
    addSpecies: (data: Partial<FishSpecies>) =>
      req<FishSpecies[]>('/config/fish-species', { method: 'POST', body: JSON.stringify(data) }).then(r => r.data),
    create: (data: any) => req<CatchRecord>('/catches', { method: 'POST', body: JSON.stringify(data) }).then(r => r.data),
  },
  recipes: {
    list: (params?: {
      season?: string;
      waterType?: string;
      species?: string;
      accessType?: string;
      search?: string;
      sortBy?: string;
    }) => {
      const q = new URLSearchParams();
      if (params?.season) q.set('season', params.season);
      if (params?.waterType) q.set('waterType', params.waterType);
      if (params?.species) q.set('species', params.species);
      if (params?.accessType) q.set('accessType', params.accessType);
      if (params?.search) q.set('search', params.search);
      if (params?.sortBy) q.set('sortBy', params.sortBy);
      const query = q.toString();
      return req<BaitRecipe[]>(`/recipes${query ? `?${query}` : ''}`).then(r => r.data);
    },
    get: (id: number, memberId?: number) => {
      const q = new URLSearchParams();
      if (memberId) q.set('memberId', String(memberId));
      const query = q.toString();
      return req<BaitRecipe & { canView?: boolean; purchased?: boolean }>(
        `/recipes/${id}${query ? `?${query}` : ''}`
      ).then(r => r.data);
    },
    create: (data: Partial<BaitRecipe>) =>
      req<BaitRecipe>('/recipes', { method: 'POST', body: JSON.stringify(data) }).then(r => r.data),
    update: (id: number, data: Partial<BaitRecipe>) =>
      req<BaitRecipe>(`/recipes/${id}`, { method: 'PUT', body: JSON.stringify(data) }).then(r => r.data),
    remove: (id: number) => req(`/recipes/${id}`, { method: 'DELETE' }),
    like: (id: number) =>
      req<BaitRecipe>(`/recipes/${id}/like`, { method: 'POST' }).then(r => r.data),
    purchase: (id: number, data: { memberId: number; purchaseType: string }) =>
      req<BaitRecipe & { canView?: boolean; purchased?: boolean }>(
        `/recipes/${id}/purchase`,
        { method: 'POST', body: JSON.stringify(data) }
      ).then(r => r.data),
    purchases: (memberId?: number) => {
      const q = memberId ? `?memberId=${memberId}` : '';
      return req<RecipePurchase[]>(`/recipe-purchases${q}`).then(r => r.data);
    },
  },
};
