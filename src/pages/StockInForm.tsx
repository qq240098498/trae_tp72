import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, ArrowLeftRight, Package, Search, ChevronDown, CheckCircle2 } from 'lucide-react';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';
import type { Product, StockInRecord } from '@shared/types';

export default function StockInForm() {
  const location = useLocation();
  const state = location.state as { productId?: number } | null;
  const setToast = useAppStore(s => s.setToast);
  const [products, setProducts] = useState<Product[]>([]);
  const [records, setRecords] = useState<StockInRecord[]>([]);
  const [loadingRecords, setLoadingRecords] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [form, setForm] = useState({
    productId: 0,
    quantity: 1,
    unitCost: 0,
    supplier: '',
  });

  const selectedProduct = products.find((p) => p.id === form.productId);

  useEffect(() => {
    api.inventory.list()
      .then((data) => {
        setProducts(data);
        if (state?.productId) {
          const p = data.find((x) => x.id === state.productId);
          if (p) {
            setForm((f) => ({
              ...f,
              productId: p.id,
              unitCost: p.costPrice,
            }));
          }
        }
      })
      .catch(() => {
        setToast({ message: '加载商品列表失败', type: 'error' });
      });

    loadRecords();
  }, [state?.productId]);

  const loadRecords = () => {
    setLoadingRecords(true);
    api.inventory.stockRecords()
      .then((data) => {
        setRecords(data);
        setLoadingRecords(false);
      })
      .catch(() => {
        setLoadingRecords(false);
      });
  };

  const filteredProducts = products.filter((p) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      p.brand.toLowerCase().includes(q) ||
      p.model.toLowerCase().includes(q) ||
      (p.spec || '').toLowerCase().includes(q)
    );
  });

  const update = (key: keyof typeof form, value: any) => {
    setForm({ ...form, [key]: value });
  };

  const selectProduct = (p: Product) => {
    setForm((f) => ({
      ...f,
      productId: p.id,
      unitCost: f.unitCost || p.costPrice,
    }));
    setSearchQuery(`${p.brand} ${p.model}${p.spec ? ' ' + p.spec : ''}`);
    setShowDropdown(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.productId) {
      setToast({ message: '请选择商品', type: 'error' });
      return;
    }
    if (form.quantity <= 0) {
      setToast({ message: '数量必须大于0', type: 'error' });
      return;
    }
    if (form.unitCost < 0) {
      setToast({ message: '单价不能为负数', type: 'error' });
      return;
    }

    setSubmitting(true);
    const payload = {
      productId: Number(form.productId),
      quantity: Number(form.quantity),
      unitCost: Number(form.unitCost),
      supplier: form.supplier.trim() || undefined,
    };

    api.inventory.stockIn(payload)
      .then(() => {
        setToast({ message: '入库登记成功', type: 'success' });
        setForm({
          productId: 0,
          quantity: 1,
          unitCost: 0,
          supplier: '',
        });
        setSearchQuery('');
        loadRecords();
      })
      .catch((err: any) => {
        setToast({ message: err?.message || '入库登记失败', type: 'error' });
      })
      .finally(() => {
        setSubmitting(false);
      });
  };

  const fmt = (n: number) => `¥${n.toFixed(2)}`;
  const fmtTime = (t: string) => new Date(t).toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="p-6 max-w-6xl mx-auto fade-in-up">
      <div className="mb-6 flex items-center gap-4">
        <Link to="/inventory" className="p-2 rounded-lg hover:bg-white hover:shadow-sm text-slate-600 transition-all">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-800">入库登记</h1>
          <p className="text-slate-500 text-sm mt-1">登记商品入库，更新库存数量</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-2">
          <div className="bg-white rounded-2xl border border-slate-200/70 shadow-sm overflow-hidden sticky top-6">
            <div className="p-5 border-b border-slate-200/70 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl grad-amber flex items-center justify-center">
                <ArrowLeftRight className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="font-bold text-slate-800">入库信息</h2>
                <p className="text-xs text-slate-500">填写入库商品信息</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div>
                <label className="label">选择商品 <span className="text-red-500">*</span></label>
                <div className="relative">
                  <div className="relative">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 z-10" />
                    <input
                      type="text"
                      className="input pl-9 pr-9"
                      placeholder="搜索商品品牌、型号..."
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setShowDropdown(true);
                      }}
                      onFocus={() => setShowDropdown(true)}
                    />
                    <ChevronDown className={`w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition-transform ${showDropdown ? 'rotate-180' : ''}`} />
                  </div>
                  {showDropdown && (
                    <div className="absolute z-20 top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-64 overflow-y-auto">
                      {filteredProducts.length === 0 ? (
                        <div className="p-4 text-sm text-slate-400 text-center">
                          {searchQuery ? '未找到匹配的商品' : '暂无商品，请先添加商品'}
                        </div>
                      ) : (
                        filteredProducts.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => selectProduct(p)}
                            className={`w-full text-left px-4 py-3 text-sm border-b border-slate-100 last:border-0 hover:bg-teal-50 transition-all flex items-center justify-between gap-2 ${
                              form.productId === p.id ? 'bg-teal-50' : ''
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="font-medium text-slate-800 truncate">
                                {p.brand} {p.model}
                              </div>
                              {p.spec && (
                                <div className="text-xs text-slate-500 mt-0.5">
                                  规格：{p.spec}
                                </div>
                              )}
                            </div>
                            <div className="text-right shrink-0">
                              <div className="text-xs text-slate-500">库存</div>
                              <div className="text-sm font-medium text-slate-700">{p.stock}</div>
                            </div>
                            {form.productId === p.id && (
                              <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                            )}
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>
                {showDropdown && (
                  <div className="fixed inset-0 z-10" onClick={() => setShowDropdown(false)} />
                )}
              </div>

              {selectedProduct && (
                <div className="rounded-xl bg-slate-50 p-4 border border-slate-200/70">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg grad-teal flex items-center justify-center shrink-0">
                      <Package className="w-5 h-5 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-slate-800 text-sm">
                        {selectedProduct.brand} {selectedProduct.model}
                      </div>
                      {selectedProduct.spec && (
                        <div className="text-xs text-slate-500 mt-0.5">
                          规格：{selectedProduct.spec}
                        </div>
                      )}
                      <div className="flex items-center gap-4 mt-2 text-xs">
                        <span className="text-slate-500">
                          当前库存：<span className="font-medium text-slate-700">{selectedProduct.stock}</span>
                        </span>
                        <span className="text-slate-500">
                          参考进价：<span className="font-medium text-slate-700">{fmt(selectedProduct.costPrice)}</span>
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">数量 <span className="text-red-500">*</span></label>
                  <input
                    type="number"
                    step="1"
                    min="1"
                    className="input"
                    placeholder="1"
                    value={form.quantity}
                    onChange={(e) => update('quantity', e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">单价 (元) <span className="text-red-500">*</span></label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="input"
                    placeholder="0.00"
                    value={form.unitCost}
                    onChange={(e) => update('unitCost', e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="label">供应商</label>
                <input
                  type="text"
                  className="input"
                  placeholder="选填，供应商名称"
                  value={form.supplier}
                  onChange={(e) => update('supplier', e.target.value)}
                />
              </div>

              <div className="rounded-xl bg-teal-50 border border-teal-100 p-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600">入库合计：</span>
                  <span className="text-lg font-bold text-teal-700">
                    {fmt(Number(form.quantity) * Number(form.unitCost || 0))}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs mt-1 text-slate-500">
                  <span>{form.quantity} 件 × {fmt(Number(form.unitCost || 0))}</span>
                </div>
              </div>

              <button
                type="submit"
                className="w-full btn-primary py-2.5"
                disabled={submitting}
              >
                <ArrowLeftRight className="w-4 h-4" />
                {submitting ? '提交中...' : '确认入库'}
              </button>
            </form>
          </div>
        </div>

        <div className="lg:col-span-3">
          <div className="bg-white rounded-2xl border border-slate-200/70 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-200/70">
              <h2 className="font-bold text-slate-800">最近入库记录</h2>
              <p className="text-xs text-slate-500 mt-0.5">最新的入库操作记录</p>
            </div>
            <div className="overflow-x-auto">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>商品</th>
                    <th>数量</th>
                    <th>单价</th>
                    <th>合计</th>
                    <th>供应商</th>
                    <th>时间</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingRecords ? (
                    <tr>
                      <td colSpan={6} className="text-center py-12 text-slate-400">
                        加载中...
                      </td>
                    </tr>
                  ) : records.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-12 text-slate-400">
                        <div className="flex flex-col items-center gap-2">
                          <Package className="w-12 h-12 text-slate-300" />
                          <p>暂无入库记录</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    records.map((r, idx) => (
                      <tr key={r.id} className="fade-in-up" style={{ animationDelay: `${idx * 20}ms` }}>
                        <td className="font-medium text-slate-800">
                          {r.productName || `商品 #${r.productId}`}
                        </td>
                        <td>
                          <span className="badge bg-teal-100 text-teal-700">
                            +{r.quantity}
                          </span>
                        </td>
                        <td className="text-slate-600">{fmt(r.unitCost)}</td>
                        <td className="font-medium text-slate-800">
                          {fmt(r.quantity * r.unitCost)}
                        </td>
                        <td className="text-slate-500 text-xs">
                          {r.supplier || '-'}
                        </td>
                        <td className="text-slate-500 text-xs whitespace-nowrap">
                          {fmtTime(r.createdAt)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
