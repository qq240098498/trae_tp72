import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShoppingCart, Search, Minus, Plus, Trash2, User, Wallet, QrCode,
  Banknote, ArrowLeft, Home, Package, CheckCircle2, X
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';
import {
  PRODUCT_CATEGORY_LABELS, PAYMENT_METHOD_LABELS,
  type Product, type ProductCategory, type PaymentMethod, type Member
} from '@shared/types';

const CATEGORIES: ProductCategory[] = ['rod', 'line', 'float', 'hook', 'bait', 'box', 'chair', 'other'];
const fmtMoney = (n: number) => `¥${n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function Checkout() {
  const nav = useNavigate();
  const cart = useAppStore(s => s.cart);
  const selectedMember = useAppStore(s => s.selectedMember);
  const addToCart = useAppStore(s => s.addToCart);
  const updateCartQty = useAppStore(s => s.updateCartQty);
  const removeFromCart = useAppStore(s => s.removeFromCart);
  const clearCart = useAppStore(s => s.clearCart);
  const setSelectedMember = useAppStore(s => s.setSelectedMember);
  const setToast = useAppStore(s => s.setToast);

  const [products, setProducts] = useState<Product[]>([]);
  const [category, setCategory] = useState<ProductCategory | 'all'>('all');
  const [productSearch, setProductSearch] = useState('');
  const [memberSearch, setMemberSearch] = useState('');
  const [showMemberDropdown, setShowMemberDropdown] = useState(false);
  const [memberResults, setMemberResults] = useState<Member[]>([]);
  const [discount, setDiscount] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const load = () => {
      api.inventory.list({
        category: category === 'all' ? undefined : category,
        search: productSearch || undefined,
      }).then(setProducts).catch(() => {});
    };
    const timer = setTimeout(load, 200);
    return () => clearTimeout(timer);
  }, [category, productSearch]);

  useEffect(() => {
    if (memberSearch.trim()) {
      const timer = setTimeout(() => {
        api.members.list(memberSearch.trim()).then(r => {
          setMemberResults(r.slice(0, 8));
          setShowMemberDropdown(true);
        }).catch(() => {});
      }, 250);
      return () => clearTimeout(timer);
    } else {
      setMemberResults([]);
      setShowMemberDropdown(false);
    }
  }, [memberSearch]);

  const subtotal = useMemo(() =>
    cart.reduce((s, c) => s + c.unitPrice * c.quantity, 0),
    [cart]);

  const discountNum = useMemo(() => {
    const d = parseFloat(discount) || 0;
    return Math.max(0, Math.min(d, subtotal));
  }, [discount, subtotal]);

  const total = useMemo(() => Math.max(0, subtotal - discountNum), [subtotal, discountNum]);
  const itemCount = useMemo(() => cart.reduce((s, c) => s + c.quantity, 0), [cart]);

  const levelBadge = (lv: number) => {
    if (lv >= 3) return <span className="badge bg-amber-50 text-amber-700">金卡会员</span>;
    if (lv >= 2) return <span className="badge bg-slate-100 text-slate-700">银卡会员</span>;
    return <span className="badge bg-teal-50 text-teal-700">普通会员</span>;
  };

  const selectMember = (m: Member) => {
    setSelectedMember(m);
    setMemberSearch('');
    setShowMemberDropdown(false);
  };

  const handleCheckout = async () => {
    if (cart.length === 0) {
      setToast({ message: '购物车为空', type: 'error' });
      return;
    }
    if (paymentMethod === 'balance' && !selectedMember) {
      setToast({ message: '储值支付请先选择会员', type: 'error' });
      return;
    }
    if (paymentMethod === 'balance' && selectedMember && selectedMember.balance < total) {
      setToast({ message: '储值余额不足', type: 'error' });
      return;
    }
    setLoading(true);
    try {
      await api.sales.create({
        memberId: selectedMember?.id,
        items: cart.map(c => ({
          productId: c.productId,
          productName: c.productName,
          quantity: c.quantity,
          unitPrice: c.unitPrice,
          amount: c.unitPrice * c.quantity,
        })),
        subtotal,
        discount: discountNum,
        total,
        paymentMethod,
      });
      setToast({ message: '结算成功！', type: 'success' });
      clearCart();
      setDiscount('0');
      setPaymentMethod('cash');
    } catch (e: any) {
      setToast({ message: e.message || '结算失败', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-full flex flex-col">
      <div className="px-6 pt-5 pb-3 border-b border-slate-200/70 bg-white/60 backdrop-blur-sm fade-in-up shrink-0">
        <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
          <button onClick={() => nav('/')} className="flex items-center gap-1 hover:text-teal-700 transition-colors">
            <Home className="w-3.5 h-3.5" /> 仪表板
          </button>
          <span>/</span>
          <button onClick={() => nav('/sales')} className="hover:text-teal-700 transition-colors">销售出库</button>
          <span>/</span>
          <span className="text-slate-700 font-medium">收银台</span>
        </div>
        <div className="flex items-center justify-between">
          <div>
            <button onClick={() => nav('/sales')} className="text-slate-400 hover:text-teal-700 mb-1 inline-flex items-center gap-1 text-sm transition-colors">
              <ArrowLeft className="w-4 h-4" /> 返回销售列表
            </button>
            <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
              <ShoppingCart className="w-6 h-6 text-teal-700" /> 收银台
            </h1>
          </div>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 flex flex-col overflow-hidden p-5">
          <div className="flex items-center gap-3 mb-4 shrink-0">
            <div className="flex items-center gap-1 bg-white rounded-xl border border-slate-200/70 p-1 shadow-sm overflow-x-auto">
              <button
                onClick={() => setCategory('all')}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
                  category === 'all'
                    ? 'bg-teal-700 text-white shadow'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                全部
              </button>
              {CATEGORIES.map(c => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
                    category === c
                      ? 'bg-teal-700 text-white shadow'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {PRODUCT_CATEGORY_LABELS[c]}
                </button>
              ))}
            </div>
            <div className="relative flex-1 max-w-xs ml-auto">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={productSearch}
                onChange={e => setProductSearch(e.target.value)}
                placeholder="搜索商品品牌/型号..."
                className="input pl-9"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto pr-1">
            {products.length === 0 ? (
              <div className="h-full flex items-center justify-center">
                <div className="text-center text-slate-400">
                  <Package className="w-16 h-16 mx-auto mb-3 text-slate-300" />
                  <p>暂无该分类商品</p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {products.map(p => (
                  <div
                    key={p.id}
                    onClick={() => {
                      if (p.stock <= 0) {
                        setToast({ message: '库存不足', type: 'error' });
                        return;
                      }
                      addToCart(p);
                      setToast({ message: `已加入购物车: ${p.brand} ${p.model}`, type: 'info' });
                    }}
                    className={`bg-white rounded-2xl border p-4 card-hover cursor-pointer relative overflow-hidden ${
                      p.stock <= 0
                        ? 'border-red-200 opacity-60'
                        : p.stock <= p.minStock
                        ? 'border-amber-300'
                        : 'border-slate-200/70 hover:border-teal-300'
                    } shadow-sm`}
                  >
                    <div className="absolute top-3 right-3">
                      {p.stock <= 0 ? (
                        <span className="badge bg-red-50 text-red-600">售罄</span>
                      ) : p.stock <= p.minStock ? (
                        <span className="badge bg-amber-50 text-amber-700">库存低</span>
                      ) : null}
                    </div>
                    <div className="w-12 h-12 rounded-xl grad-teal flex items-center justify-center mb-3 shadow-md shadow-teal-700/20">
                      <Package className="w-6 h-6 text-white" />
                    </div>
                    <p className="text-xs text-slate-500 font-medium">{p.brand}</p>
                    <p className="font-bold text-slate-800 mt-0.5 mb-1 truncate">
                      {p.model}{p.spec ? ` ${p.spec}` : ''}
                    </p>
                    <div className="flex items-end justify-between mt-2">
                      <div>
                        <p className="text-lg font-bold text-teal-700">{fmtMoney(p.sellPrice)}</p>
                        <p className="text-xs text-slate-400 mt-0.5">库存: {p.stock}</p>
                      </div>
                      <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                        <Plus className="w-4 h-4" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="w-[380px] shrink-0 bg-white border-l border-slate-200/70 flex flex-col shadow-xl shadow-slate-900/5">
          <div className="p-5 border-b border-slate-100 shrink-0">
            <div className="mb-4">
              <label className="label flex items-center gap-1">
                <User className="w-4 h-4 text-teal-700" /> 会员选择
              </label>
              {selectedMember ? (
                <div className="flex items-center justify-between p-3 rounded-xl bg-gradient-to-r from-teal-50 to-emerald-50 border border-teal-200/60">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-800 truncate">{selectedMember.name}</span>
                      {levelBadge(selectedMember.level)}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{selectedMember.phone}</p>
                    <p className="text-sm font-bold text-amber-600 mt-1">
                      <Wallet className="w-3.5 h-3.5 inline mr-1" /> 余额 {fmtMoney(selectedMember.balance)}
                    </p>
                  </div>
                  <button
                    onClick={() => setSelectedMember(null)}
                    className="w-7 h-7 rounded-lg bg-white hover:bg-red-50 flex items-center justify-center text-slate-400 hover:text-red-600 transition-colors shrink-0 ml-2"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    value={memberSearch}
                    onChange={e => setMemberSearch(e.target.value)}
                    onFocus={() => memberSearch && setShowMemberDropdown(true)}
                    onBlur={() => setTimeout(() => setShowMemberDropdown(false), 150)}
                    placeholder="搜索会员姓名/手机号..."
                    className="input pl-9"
                  />
                  {showMemberDropdown && memberResults.length > 0 && (
                    <div className="absolute z-20 w-full mt-2 bg-white rounded-xl border border-slate-200 shadow-lg overflow-hidden">
                      {memberResults.map(m => (
                        <div
                          key={m.id}
                          onMouseDown={() => selectMember(m)}
                          className="px-3 py-2.5 hover:bg-teal-50 cursor-pointer border-b border-slate-50 last:border-0"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-slate-800">{m.name}</span>
                            {levelBadge(m.level)}
                          </div>
                          <div className="flex items-center justify-between text-xs mt-0.5">
                            <span className="text-slate-500">{m.phone}</span>
                            <span className="text-amber-600 font-medium">{fmtMoney(m.balance)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="relative">
              <h3 className="font-bold text-slate-800 flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <ShoppingCart className="w-4 h-4 text-teal-700" /> 购物清单
                </span>
                {cart.length > 0 && (
                  <span className="badge bg-teal-100 text-teal-700">{itemCount} 件</span>
                )}
              </h3>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-2">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 py-12">
                <ShoppingCart className="w-14 h-14 mb-3 text-slate-200" />
                <p className="text-sm">点击左侧商品加入购物车</p>
              </div>
            ) : (
              <div className="space-y-2 py-2">
                {cart.map(item => (
                  <div key={item.productId} className="p-3 rounded-xl bg-slate-50/70 border border-slate-100">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <p className="font-medium text-slate-800 text-sm flex-1 min-w-0 truncate">{item.productName}</p>
                      <button
                        onClick={() => removeFromCart(item.productId)}
                        className="w-6 h-6 rounded-md hover:bg-red-50 flex items-center justify-center text-slate-400 hover:text-red-600 transition-colors shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-500">{fmtMoney(item.unitPrice)}</span>
                      <div className="flex items-center gap-2 bg-white rounded-lg border border-slate-200 p-0.5">
                        <button
                          onClick={() => updateCartQty(item.productId, item.quantity - 1)}
                          className="w-7 h-7 rounded-md hover:bg-slate-100 flex items-center justify-center text-slate-500 transition-colors"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center font-semibold text-slate-800 text-sm">{item.quantity}</span>
                        <button
                          onClick={() => updateCartQty(item.productId, item.quantity + 1)}
                          className="w-7 h-7 rounded-md hover:bg-slate-100 flex items-center justify-center text-slate-500 transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="font-bold text-slate-800 text-sm min-w-[70px] text-right">
                        {fmtMoney(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="p-5 border-t border-slate-100 bg-slate-50/50 shrink-0">
            <div className="space-y-2 mb-4">
              <div>
                <label className="label text-xs">折扣金额</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">¥</span>
                  <input
                    type="number"
                    value={discount}
                    onChange={e => setDiscount(e.target.value)}
                    min={0}
                    max={subtotal}
                    className="input pl-7"
                  />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200/70 p-4 mb-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">商品数量</span>
                <span className="font-medium text-slate-700">{itemCount} 件</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">小计</span>
                <span className="font-medium text-slate-700">{fmtMoney(subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">折扣</span>
                <span className="text-amber-600 font-medium">-{fmtMoney(discountNum)}</span>
              </div>
              <div className="border-t border-slate-100 my-2" />
              <div className="flex justify-between items-baseline">
                <span className="font-semibold text-slate-700">应付金额</span>
                <span className="text-2xl font-bold text-teal-700">{fmtMoney(total)}</span>
              </div>
            </div>

            <div className="mb-4">
              <label className="label text-xs">支付方式</label>
              <div className="grid grid-cols-3 gap-2">
                {(['cash', 'qrcode', 'balance'] as PaymentMethod[]).map(m => {
                  const Icon = m === 'cash' ? Banknote : m === 'qrcode' ? QrCode : Wallet;
                  const disabled = m === 'balance' && (!selectedMember || selectedMember.balance < total);
                  return (
                    <button
                      key={m}
                      onClick={() => !disabled && setPaymentMethod(m)}
                      disabled={disabled}
                      className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border transition-all ${
                        paymentMethod === m
                          ? 'border-teal-500 bg-teal-50 text-teal-700 shadow-sm'
                          : disabled
                          ? 'border-slate-200 bg-slate-50 text-slate-300 cursor-not-allowed'
                          : 'border-slate-200 hover:border-teal-300 text-slate-600 bg-white'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                      <span className="text-xs font-medium">{PAYMENT_METHOD_LABELS[m]}</span>
                    </button>
                  );
                })}
              </div>
              {paymentMethod === 'balance' && selectedMember && selectedMember.balance < total && (
                <p className="text-xs text-red-600 mt-2 flex items-center gap-1">
                  <X className="w-3 h-3" /> 余额不足
                </p>
              )}
            </div>

            <div className="flex gap-2">
              <button onClick={clearCart} className="btn-secondary flex-1" disabled={cart.length === 0}>
                清空
              </button>
              <button
                onClick={handleCheckout}
                disabled={loading || cart.length === 0}
                className="btn-primary flex-[2] disabled:opacity-50"
              >
                {loading ? (
                  <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    结算 {fmtMoney(total)}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
