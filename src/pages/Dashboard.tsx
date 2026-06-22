import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DollarSign, Users, Fish, AlertTriangle, TrendingUp, ArrowUpRight,
  Package, ShoppingCart, Wallet, FishSymbol
} from 'lucide-react';
import { api } from '@/lib/api';
import type { DashboardStats } from '@shared/types';

const StatCard = ({ icon: Icon, label, value, sub, gradient, delay = 0 }: any) => (
  <div
    className={`${gradient} rounded-2xl p-5 text-white shadow-lg card-hover fade-in-up relative overflow-hidden`}
    style={{ animationDelay: `${delay}ms` }}
  >
    <div className="absolute -right-4 -top-4 w-24 h-24 rounded-full bg-white/10" />
    <div className="absolute -right-8 bottom-0 w-20 h-20 rounded-full bg-white/5" />
    <div className="relative">
      <div className="flex items-start justify-between">
        <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-sm">
          <Icon className="w-5 h-5" />
        </div>
        {sub && <span className="text-[11px] bg-white/20 px-2 py-0.5 rounded-full flex items-center gap-1">
          <TrendingUp className="w-3 h-3" />{sub}
        </span>}
      </div>
      <div className="mt-4">
        <p className="text-xs text-white/80 font-medium mb-1">{label}</p>
        <p className="text-2xl font-bold tracking-tight">{value}</p>
      </div>
    </div>
  </div>
);

const QuickAction = ({ icon: Icon, label, desc, to, color, nav }: any) => (
  <button
    onClick={() => nav(to)}
    className="group flex items-center gap-4 p-4 rounded-xl bg-white border border-slate-200/70 hover:border-teal-300 hover:shadow-md transition-all text-left card-hover"
  >
    <div className={`w-12 h-12 rounded-xl ${color} text-white flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform`}>
      <Icon className="w-6 h-6" />
    </div>
    <div className="flex-1 min-w-0">
      <p className="font-semibold text-slate-800 flex items-center gap-1">
        {label}
        <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-teal-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
      </p>
      <p className="text-xs text-slate-500 mt-0.5">{desc}</p>
    </div>
  </button>
);

export default function Dashboard() {
  const nav = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);

  useEffect(() => {
    api.dashboard.stats().then(setStats).catch(() => {});
  }, []);

  const fmt = (n: number) => `¥${n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6 fade-in-up">
        <h1 className="text-2xl font-bold text-slate-800">欢迎回来 👋</h1>
        <p className="text-slate-500 text-sm mt-1">今天是 {new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
        <StatCard icon={DollarSign} label="今日总营收" value={fmt(stats?.todayRevenue || 0)} sub="综合收入" gradient="grad-teal" delay={50} />
        <StatCard icon={ShoppingCart} label="今日销售单" value={`${stats?.todaySalesCount || 0} 单`} sub={fmt(stats?.todaySales || 0)} gradient="grad-amber" delay={100} />
        <StatCard icon={Fish} label="当前在钓人数" value={`${stats?.fishingCount || 0} 人`} sub="实时更新" gradient="grad-blue" delay={150} />
        <StatCard icon={AlertTriangle} label="库存预警" value={`${stats?.lowStockCount || 0} 件`} sub="及时补货" gradient="grad-slate" delay={200} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="bg-white rounded-2xl border border-slate-200/70 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-800">快捷操作</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <QuickAction icon={ShoppingCart} label="收银台" desc="商品销售、扫码结算" to="/sales/checkout" color="grad-teal" nav={nav} />
              <QuickAction icon={Fish} label="钓场开单" desc="钓友入场、计时开单" to="/fishing/open" color="grad-blue" nav={nav} />
              <QuickAction icon={Package} label="入库登记" desc="渔具采购、补库登记" to="/inventory/stock-in" color="grad-amber" nav={nav} />
              <QuickAction icon={Wallet} label="会员充值" desc="储值赠送、余额管理" to="/members" color="grad-slate" nav={nav} />
              <QuickAction icon={FishSymbol} label="钓获登记" desc="称重、回塘、回鱼抵扣" to="/catches/new" color="bg-teal-600" nav={nav} />
              <QuickAction icon={Users} label="新增会员" desc="客户建档、等级设置" to="/members/new" color="bg-amber-600" nav={nav} />
            </div>
          </div>
        </div>

        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200/70 p-5 shadow-sm fade-in-up">
            <div className="flex items-center gap-2 mb-3">
              <Users className="w-4 h-4 text-teal-700" />
              <h3 className="font-bold text-slate-800">会员概况</h3>
            </div>
            <div className="flex items-baseline gap-3 mb-4">
              <span className="text-3xl font-bold text-slate-800">{stats?.memberCount || 0}</span>
              <span className="text-sm text-slate-500">位注册会员</span>
            </div>
            <button onClick={() => nav('/members')} className="w-full btn-secondary">
              <Users className="w-4 h-4" /> 会员管理
            </button>
          </div>

          <div className="bg-gradient-to-br from-teal-50 via-emerald-50 to-amber-50 rounded-2xl border border-teal-100/70 p-5 shadow-sm fade-in-up" style={{ animationDelay: '100ms' }}>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-lg bg-teal-700 flex items-center justify-center">
                <Fish className="w-4 h-4 text-white" />
              </div>
              <h3 className="font-bold text-slate-800">今日回鱼抵扣</h3>
            </div>
            <p className="text-3xl font-bold text-amber-600 mb-4">{fmt(stats?.todayRebate || 0)}</p>
            <p className="text-xs text-slate-600 bg-white/70 rounded-lg px-3 py-2">
              💡 钓获回塘按斤计费，自动抵扣钓场费用
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
