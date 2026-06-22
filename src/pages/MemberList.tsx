import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, Plus, ArrowLeft, Home, Users, Eye, Wallet
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';
import type { Member } from '@shared/types';

const fmtMoney = (n: number) => `¥${n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fmtTime = (s: string) => new Date(s).toLocaleDateString('zh-CN');

const levelBadge = (lv: number) => {
  if (lv >= 3) return <span className="badge bg-amber-50 text-amber-700 border border-amber-200">金卡</span>;
  if (lv >= 2) return <span className="badge bg-slate-100 text-slate-700 border border-slate-200">银卡</span>;
  return <span className="badge bg-teal-50 text-teal-700 border border-teal-200">普通</span>;
};

export default function MemberList() {
  const nav = useNavigate();
  const setToast = useAppStore(s => s.setToast);
  const [members, setMembers] = useState<Member[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    const timer = setTimeout(() => {
      api.members.list(search.trim() || undefined)
        .then(setMembers)
        .catch(() => setToast({ message: '加载失败', type: 'error' }))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6 fade-in-up">
        <div className="flex items-center gap-2 text-xs text-slate-500 mb-3">
          <button onClick={() => nav('/')} className="flex items-center gap-1 hover:text-teal-700 transition-colors">
            <Home className="w-3.5 h-3.5" /> 仪表板
          </button>
          <span>/</span>
          <span className="text-slate-700 font-medium">会员储值</span>
        </div>
        <div className="flex items-center justify-between">
          <div>
            <button onClick={() => nav('/')} className="text-slate-400 hover:text-teal-700 mb-1 inline-flex items-center gap-1 text-sm transition-colors">
              <ArrowLeft className="w-4 h-4" /> 返回
            </button>
            <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
              <Users className="w-6 h-6 text-teal-700" /> 会员管理
            </h1>
            <p className="text-slate-500 text-sm mt-1">会员档案、储值充值、消费记录</p>
          </div>
          <button onClick={() => nav('/members/new')} className="btn-primary">
            <Plus className="w-4 h-4" /> 新增会员
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/70 shadow-sm overflow-hidden fade-in-up">
        <div className="p-4 border-b border-slate-100 flex items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="搜索会员姓名或手机号..."
              className="input pl-9"
            />
          </div>
          <span className="text-sm text-slate-500">
            共 <span className="font-semibold text-slate-700">{members.length}</span> 位会员
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="tbl">
            <thead>
              <tr>
                <th>会员</th>
                <th>手机号</th>
                <th>等级</th>
                <th className="text-right">账户余额</th>
                <th className="text-right">累计充值</th>
                <th className="text-right">累计消费</th>
                <th>注册时间</th>
                <th className="text-right">操作</th>
              </tr>
            </thead>
            <tbody>
              {loading && members.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">加载中...</td>
                </tr>
              )}
              {!loading && members.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-slate-400">
                    <Users className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                    <p>暂无会员数据</p>
                  </td>
                </tr>
              )}
              {members.map(m => (
                <tr key={m.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center text-white text-sm font-bold shadow-sm">
                        {m.name.slice(0, 1)}
                      </div>
                      <span className="font-medium text-slate-800">{m.name}</span>
                    </div>
                  </td>
                  <td className="text-slate-600">{m.phone}</td>
                  <td>{levelBadge(m.level)}</td>
                  <td className="text-right">
                    <span className="font-bold text-amber-600 flex items-center justify-end gap-1">
                      <Wallet className="w-3.5 h-3.5" />
                      {fmtMoney(m.balance)}
                    </span>
                  </td>
                  <td className="text-right text-teal-600 font-medium">{fmtMoney(m.totalRecharge)}</td>
                  <td className="text-right text-slate-600">{fmtMoney(m.totalConsume)}</td>
                  <td className="text-slate-500 text-xs">{fmtTime(m.createdAt)}</td>
                  <td className="text-right">
                    <button
                      onClick={() => nav(`/members/${m.id}`)}
                      className="btn-ghost text-xs py-1.5 px-3"
                    >
                      <Eye className="w-3.5 h-3.5" /> 详情
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
