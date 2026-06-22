import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search, Plus, ArrowLeftRight, Edit, Trash2, Package, AlertTriangle, FilterX
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';
import { PRODUCT_CATEGORY_LABELS } from '@shared/types';
import type { Product, ProductCategory } from '@shared/types';

const CATEGORY_TABS = [
  { key: '', label: '全部' },
  ...(Object.entries(PRODUCT_CATEGORY_LABELS) as [ProductCategory, string][]).map(([key, label]) => ({ key, label }))
];

const CATEGORY_BADGE_COLORS: Record<ProductCategory, string> = {
  rod: 'bg-teal-100 text-teal-700',
  line: 'bg-blue-100 text-blue-700',
  float: 'bg-amber-100 text-amber-700',
  hook: 'bg-red-100 text-red-700',
  bait: 'bg-lime-100 text-lime-700',
  box: 'bg-indigo-100 text-indigo-700',
  chair: 'bg-purple-100 text-purple-700',
  other: 'bg-slate-100 text-slate-700',
};

function getStockBadge(stock: number, minStock: number) {
  if (stock === 0) {
    return { label: '缺货', className: 'bg-red-100 text-red-700' };
  }
  if (stock <= minStock) {
    return { label: '预警', className: 'bg-amber-100 text-amber-700' };
  }
  return { label: '正常', className: 'bg-teal-100 text-teal-700' };
}

export default function InventoryList() {
  const nav = useNavigate();
  const setToast = useAppStore(s => s.setToast);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const loadData = () => {
    setLoading(true);
    api.inventory.list({
      category: activeCategory || undefined,
      search: searchQuery || undefined,
      lowStock: lowStockOnly || undefined,
    })
      .then((data) => {
        setProducts(data);
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
        setToast({ message: '加载库存列表失败', type: 'error' });
      });
  };

  useEffect(() => {
    loadData();
  }, [activeCategory, searchQuery, lowStockOnly]);

  const handleDelete = (id: number) => {
    if (!confirm('确定要删除该商品吗？')) return;
    api.inventory.remove(id)
      .then(() => {
        setToast({ message: '删除成功', type: 'success' });
        loadData();
      })
      .catch(() => {
        setToast({ message: '删除失败', type: 'error' });
      });
  };

  const fmt = (n: number) => `¥${n.toFixed(2)}`;

  return (
    <div className="p-6 max-w-7xl mx-auto fade-in-up">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">库存管理</h1>
        <p className="text-slate-500 text-sm mt-1">管理渔具商品库存、入库登记</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/70 shadow-sm overflow-hidden mb-6">
        <div className="p-5 border-b border-slate-200/70">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="relative max-w-md flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="搜索商品名称、品牌、型号..."
                className="input pl-9"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setLowStockOnly(!lowStockOnly)}
                className={`btn ${lowStockOnly ? 'btn-amber' : 'btn-secondary'}`}
              >
                <AlertTriangle className="w-4 h-4" />
                库存预警
              </button>
              <button onClick={() => nav('/inventory/stock-in')} className="btn-secondary">
                <ArrowLeftRight className="w-4 h-4" />
                入库登记
              </button>
              <button onClick={() => nav('/inventory/new')} className="btn-primary">
                <Plus className="w-4 h-4" />
                新增商品
              </button>
            </div>
          </div>
        </div>

        <div className="px-5 py-3 border-b border-slate-200/70 bg-slate-50/50 overflow-x-auto">
          <div className="flex items-center gap-2 min-w-max">
            {CATEGORY_TABS.map((tab) => (
              <button
                key={tab.key || 'all'}
                onClick={() => setActiveCategory(tab.key)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                  activeCategory === tab.key
                    ? 'bg-teal-700 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-white hover:shadow-sm'
                }`}
              >
                {tab.label}
              </button>
            ))}
            {(activeCategory || searchQuery || lowStockOnly) && (
              <button
                onClick={() => {
                  setActiveCategory('');
                  setSearchQuery('');
                  setLowStockOnly(false);
                }}
                className="ml-auto px-3 py-1.5 rounded-lg text-sm font-medium text-slate-500 hover:bg-white hover:text-slate-700 transition-all flex items-center gap-1"
              >
                <FilterX className="w-4 h-4" />
                清除筛选
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="tbl">
            <thead>
              <tr>
                <th>商品信息</th>
                <th>分类</th>
                <th>进价</th>
                <th>售价</th>
                <th>库存</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400">
                    加载中...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400">
                    <div className="flex flex-col items-center gap-2">
                      <Package className="w-12 h-12 text-slate-300" />
                      <p>暂无商品数据</p>
                    </div>
                  </td>
                </tr>
              ) : (
                products.map((p) => {
                  const stockBadge = getStockBadge(p.stock, p.minStock);
                  const catColor = CATEGORY_BADGE_COLORS[p.category];
                  return (
                    <tr key={p.id} className="fade-in-up">
                      <td>
                        <div className="font-medium text-slate-800">
                          {p.brand} {p.model}
                        </div>
                        {p.spec && (
                          <div className="text-xs text-slate-500 mt-0.5">
                            规格：{p.spec}
                          </div>
                        )}
                      </td>
                      <td>
                        <span className={`badge ${catColor}`}>
                          {PRODUCT_CATEGORY_LABELS[p.category]}
                        </span>
                      </td>
                      <td className="text-slate-600">{fmt(p.costPrice)}</td>
                      <td className="font-medium text-slate-800">{fmt(p.sellPrice)}</td>
                      <td>
                        <div className="flex items-center gap-2">
                          <span className={`badge ${stockBadge.className}`}>
                            {stockBadge.label}
                          </span>
                          <span className="text-slate-700 font-medium">
                            {p.stock}
                          </span>
                          <span className="text-xs text-slate-400">
                            / 预警值 {p.minStock}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => nav(`/inventory/${p.id}/edit`)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-teal-50 hover:text-teal-700 transition-all"
                            title="编辑"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => nav('/inventory/stock-in', { state: { productId: p.id } })}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-amber-50 hover:text-amber-700 transition-all"
                            title="入库"
                          >
                            <ArrowLeftRight className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(p.id)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-700 transition-all"
                            title="删除"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
