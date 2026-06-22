import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, Package } from 'lucide-react';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';
import { PRODUCT_CATEGORY_LABELS } from '@shared/types';
import type { Product, ProductCategory } from '@shared/types';

export default function InventoryForm() {
  const nav = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const setToast = useAppStore(s => s.setToast);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    category: 'rod' as ProductCategory,
    brand: '',
    model: '',
    spec: '',
    costPrice: 0,
    sellPrice: 0,
    stock: 0,
    minStock: 5,
  });

  useEffect(() => {
    if (isEdit && id) {
      setLoading(true);
      api.inventory.get(Number(id))
        .then((data: Product) => {
          setForm({
            category: data.category,
            brand: data.brand,
            model: data.model,
            spec: data.spec || '',
            costPrice: data.costPrice,
            sellPrice: data.sellPrice,
            stock: data.stock,
            minStock: data.minStock,
          });
          setLoading(false);
        })
        .catch(() => {
          setLoading(false);
          setToast({ message: '加载商品信息失败', type: 'error' });
        });
    }
  }, [id, isEdit]);

  const update = (key: keyof typeof form, value: any) => {
    setForm({ ...form, [key]: value });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.brand.trim()) {
      setToast({ message: '请输入品牌', type: 'error' });
      return;
    }
    if (!form.model.trim()) {
      setToast({ message: '请输入型号', type: 'error' });
      return;
    }
    if (form.costPrice < 0) {
      setToast({ message: '进价不能为负数', type: 'error' });
      return;
    }
    if (form.sellPrice < 0) {
      setToast({ message: '售价不能为负数', type: 'error' });
      return;
    }

    setSubmitting(true);
    const payload = {
      ...form,
      costPrice: Number(form.costPrice),
      sellPrice: Number(form.sellPrice),
      stock: Number(form.stock),
      minStock: Number(form.minStock),
    };

    const promise = isEdit
      ? api.inventory.update(Number(id), payload)
      : api.inventory.create(payload);

    promise
      .then(() => {
        setToast({ message: isEdit ? '更新成功' : '创建成功', type: 'success' });
        nav('/inventory');
      })
      .catch((err: any) => {
        setToast({ message: err?.message || (isEdit ? '更新失败' : '创建失败'), type: 'error' });
      })
      .finally(() => {
        setSubmitting(false);
      });
  };

  return (
    <div className="p-6 max-w-4xl mx-auto fade-in-up">
      <div className="mb-6 flex items-center gap-4">
        <Link to="/inventory" className="p-2 rounded-lg hover:bg-white hover:shadow-sm text-slate-600 transition-all">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            {isEdit ? '编辑商品' : '新增商品'}
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            {isEdit ? '修改商品信息' : '添加新商品到库存'}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/70 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200/70 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl grad-teal flex items-center justify-center">
            <Package className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="font-bold text-slate-800">商品信息</h2>
            <p className="text-xs text-slate-500">填写商品的详细信息</p>
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-400">加载中...</div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="md:col-span-2">
                <label className="label">商品分类 <span className="text-red-500">*</span></label>
                <select
                  className="input"
                  value={form.category}
                  onChange={(e) => update('category', e.target.value as ProductCategory)}
                >
                  {(Object.entries(PRODUCT_CATEGORY_LABELS) as [ProductCategory, string][]).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label">品牌 <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  className="input"
                  placeholder="例如：化氏、天元"
                  value={form.brand}
                  onChange={(e) => update('brand', e.target.value)}
                />
              </div>

              <div>
                <label className="label">型号 <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  className="input"
                  placeholder="例如：龙纹鲤四代"
                  value={form.model}
                  onChange={(e) => update('model', e.target.value)}
                />
              </div>

              <div className="md:col-span-2">
                <label className="label">规格</label>
                <input
                  type="text"
                  className="input"
                  placeholder="例如：5.4m / 3号 / 100m"
                  value={form.spec}
                  onChange={(e) => update('spec', e.target.value)}
                />
              </div>

              <div>
                <label className="label">进价 (元) <span className="text-red-500">*</span></label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="input"
                  placeholder="0.00"
                  value={form.costPrice}
                  onChange={(e) => update('costPrice', e.target.value)}
                />
              </div>

              <div>
                <label className="label">售价 (元) <span className="text-red-500">*</span></label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="input"
                  placeholder="0.00"
                  value={form.sellPrice}
                  onChange={(e) => update('sellPrice', e.target.value)}
                />
              </div>

              <div>
                <label className="label">{isEdit ? '当前库存' : '初始库存'}</label>
                <input
                  type="number"
                  step="1"
                  min="0"
                  className="input"
                  placeholder="0"
                  value={form.stock}
                  onChange={(e) => update('stock', e.target.value)}
                />
                {isEdit && (
                  <p className="text-xs text-slate-500 mt-1">
                    提示：建议通过入库登记调整库存
                  </p>
                )}
              </div>

              <div>
                <label className="label">最低库存预警</label>
                <input
                  type="number"
                  step="1"
                  min="0"
                  className="input"
                  placeholder="5"
                  value={form.minStock}
                  onChange={(e) => update('minStock', e.target.value)}
                />
                <p className="text-xs text-slate-500 mt-1">
                  库存低于该值时显示预警
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 mt-8 pt-5 border-t border-slate-100">
              <Link to="/inventory" className="btn-secondary">
                取消
              </Link>
              <button
                type="submit"
                className="btn-primary"
                disabled={submitting}
              >
                <Save className="w-4 h-4" />
                {submitting ? '提交中...' : (isEdit ? '保存修改' : '创建商品')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
