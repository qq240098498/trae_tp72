import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, Home, Users, Wallet, Plus, Gift, Calendar,
  Phone, Shield, Receipt, History, ShoppingBag
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';
import type { Member, RechargeRecord, SaleOrder } from '@shared/types';

const fmtMoney = (n: number) => `¥${n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fmtTime = (s: string) => new Date(s).toLocaleString('zh-CN', { hour12: false });

const levelBadge = (lv: number) => {
  if (lv >= 3) return <span className="badge bg-amber-50 text-amber-700 border border-amber-200 px-3 py-1 text-xs">金卡会员</span>;
  if (lv >= 2) return <span className="badge bg-slate-100 text-slate-700 border border-slate-200 px-3 py-1 text-xs">银卡会员</span>;
  return <span className="badge bg-teal-50 text-teal-700 border border-teal-200 px-3 py-1 text-xs">普通会员</span>;
};

type MemberDetailResponse = Member & {
  rechargeRecords?: RechargeRecord[];
  saleOrders?: SaleOrder[];
};

export default function MemberDetail() {
  const nav = useNavigate();
  const { id } = useParams<{ id: string }>();
  const setToast = useAppStore(s => s.setToast);

  const [member, setMember] = useState<MemberDetailResponse | null>(null);
  const [rechargeAmount, setRechargeAmount] = useState('');
  const [bonus, setBonus] = useState('');
  const [recharging, setRecharging] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    api.members.get(parseInt(id))
      .then(setMember)
      .catch((e: any) => setToast({ message: e.message || '加载失败', type: 'error' }))
      .finally(() => setLoading(false));
  }, [id]);

  const handleRecharge = async () => {
    if (!member) return;
    const amount = parseFloat(rechargeAmount);
    const bonusNum = parseFloat(bonus) || 0;
    if (!amount || amount <= 0) {
      setToast({ message: '请输入充值金额', type: 'error' });
      return;
    }
    setRecharging(true);
    try {
      const updated = await api.members.recharge(member.id, {
        amount,
        bonus: bonusNum || undefined,
      });
      setMember(prev => prev ? { ...prev, ...(updated as Member) } : (updated as MemberDetailResponse));
      setToast({ message: `充值成功！到账 ${fmtMoney(amount + bonusNum)}`, type: 'success' });
      setRechargeAmount('');
      setBonus('');
      api.members.get(member.id).then(setMember).catch(() => {});
    } catch (e: any) {
      setToast({ message: e.message || '充值失败', type: 'error' });
    } finally {
      setRecharging(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 max-w-6xl mx-auto">
        <div className="h-64 bg-white rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (!member) {
    return (
      <div className="p-6 max-w-6xl mx-auto">
        <div className="bg-white rounded-2xl p-12 text-center text-slate-400">
          <Users className="w-16 h-16 mx-auto mb-3 text-slate-300" />
          <p>会员不存在</p>
          <button onClick={() => nav('/members')} className="btn-secondary mt-4">
            <ArrowLeft className="w-4 h-4" /> 返回列表
          </button>
        </div>
      </div>
    );
  }

  const rechargeRecords = member.rechargeRecords || [];
  const saleOrders = member.saleOrders || [];

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-6 fade-in-up">
        <div className="flex items-center gap-2 text-xs text-slate-500 mb-3">
          <button onClick={() => nav('/')} className="flex items-center gap-1 hover:text-teal-700 transition-colors">
            <Home className="w-3.5 h-3.5" /> 仪表板
          </button>
          <span>/</span>
          <button onClick={() => nav('/members')} className="hover:text-teal-700 transition-colors">会员储值</button>
          <span>/</span>
          <span className="text-slate-700 font-medium">会员详情</span>
        </div>
        <div>
          <button onClick={() => nav('/members')} className="text-slate-400 hover:text-teal-700 mb-1 inline-flex items-center gap-1 text-sm transition-colors">
            <ArrowLeft className="w-4 h-4" /> 返回会员列表
          </button>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Users className="w-6 h-6 text-teal-700" /> 会员详情
          </h1>
        </div>
      </div>

      <div className="bg-gradient-to-br from-teal-600 via-teal-700 to-emerald-700 rounded-3xl p-8 text-white shadow-xl shadow-teal-700/30 mb-6 fade-in-up relative overflow-hidden">
        <div className="absolute -right-12 -top-12 w-52 h-52 rounded-full bg-white/10" />
        <div className="absolute -right-20 bottom-0 w-40 h-40 rounded-full bg-white/5" />
        <div className="absolute right-32 top-8 w-6 h-6 rounded-full bg-amber-300/40" />

        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="w-20 h-20 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center border-2 border-white/30">
              <span className="text-3xl font-bold">{member.name.slice(0, 1)}</span>
            </div>
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h2 className="text-2xl font-bold">{member.name}</h2>
                {levelBadge(member.level)}
              </div>
              <div className="space-y-1.5 text-teal-100 text-sm">
                <p className="flex items-center gap-2">
                  <Phone className="w-4 h-4" /> {member.phone}
                </p>
                <p className="flex items-center gap-2">
                  <Shield className="w-4 h-4" /> 会员ID: {member.id}
                </p>
                <p className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" /> 注册于 {new Date(member.createdAt).toLocaleDateString('zh-CN')}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white/15 backdrop-blur rounded-2xl p-5 min-w-[220px] border border-white/20">
            <p className="text-teal-100 text-xs font-medium mb-1 flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5" /> 账户余额
            </p>
            <p className="text-4xl font-bold tracking-tight">{fmtMoney(member.balance)}</p>
            <div className="flex gap-6 mt-4 pt-4 border-t border-white/20 text-sm">
              <div>
                <p className="text-teal-200 text-xs">累计充值</p>
                <p className="font-semibold mt-0.5">{fmtMoney(member.totalRecharge)}</p>
              </div>
              <div>
                <p className="text-teal-200 text-xs">累计消费</p>
                <p className="font-semibold mt-0.5">{fmtMoney(member.totalConsume)}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/70 shadow-sm p-6 mb-6 fade-in-up">
        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
          <Wallet className="w-5 h-5 text-amber-600" /> 账户充值
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="label">
              <Plus className="w-4 h-4 inline mr-1 text-teal-700" /> 充值金额
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-medium">¥</span>
              <input
                type="number"
                value={rechargeAmount}
                onChange={e => setRechargeAmount(e.target.value)}
                placeholder="请输入充值金额"
                className="input pl-7"
              />
            </div>
          </div>
          <div>
            <label className="label">
              <Gift className="w-4 h-4 inline mr-1 text-amber-600" /> 赠送金额（选填）
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-medium">¥</span>
              <input
                type="number"
                value={bonus}
                onChange={e => setBonus(e.target.value)}
                placeholder="0"
                className="input pl-7"
              />
            </div>
          </div>
          <div className="flex items-end">
            <button
              onClick={handleRecharge}
              disabled={recharging || !rechargeAmount}
              className="btn-amber w-full h-[42px] disabled:opacity-50"
            >
              {recharging ? (
                <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  确认充值
                  {rechargeAmount && (
                    <span className="text-white/80 font-normal ml-1">
                      (+{fmtMoney(parseFloat(rechargeAmount) + (parseFloat(bonus) || 0))})
                    </span>
                  )}
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/70 shadow-sm overflow-hidden fade-in-up">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <History className="w-5 h-5 text-teal-600" /> 充值记录
            </h3>
            <span className="badge bg-teal-50 text-teal-700">{rechargeRecords.length} 条</span>
          </div>
          <div className="overflow-x-auto max-h-96 overflow-y-auto">
            {rechargeRecords.length === 0 ? (
              <div className="py-16 text-center text-slate-400">
                <Gift className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                <p className="text-sm">暂无充值记录</p>
              </div>
            ) : (
              <table className="tbl">
                <thead>
                  <tr>
                    <th className="text-left">金额</th>
                    <th className="text-left">赠送</th>
                    <th className="text-left">时间</th>
                  </tr>
                </thead>
                <tbody>
                  {rechargeRecords.map(r => (
                    <tr key={r.id}>
                      <td>
                        <span className="font-bold text-teal-700">+{fmtMoney(r.amount)}</span>
                      </td>
                      <td>
                        {r.bonus > 0 ? (
                          <span className="text-amber-600 font-medium">+{fmtMoney(r.bonus)}</span>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                      <td className="text-slate-500 text-xs">{fmtTime(r.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/70 shadow-sm overflow-hidden fade-in-up">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-amber-600" /> 消费记录
            </h3>
            <span className="badge bg-amber-50 text-amber-700">{saleOrders.length} 条</span>
          </div>
          <div className="overflow-x-auto max-h-96 overflow-y-auto">
            {saleOrders.length === 0 ? (
              <div className="py-16 text-center text-slate-400">
                <Receipt className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                <p className="text-sm">暂无消费记录</p>
              </div>
            ) : (
              <table className="tbl">
                <thead>
                  <tr>
                    <th className="text-left">单号</th>
                    <th className="text-right">金额</th>
                    <th className="text-left">时间</th>
                  </tr>
                </thead>
                <tbody>
                  {saleOrders.map(o => (
                    <tr key={o.id}>
                      <td className="font-mono text-teal-700 text-xs">{o.orderNo}</td>
                      <td className="text-right font-bold text-slate-700">{fmtMoney(o.total)}</td>
                      <td className="text-slate-500 text-xs">{fmtTime(o.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
