import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus, Scale, FileText, TrendingDown, Filter, Calendar, Fish,
  Tag, MapPin, RefreshCw
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';
import type { CatchRecord, FishSpecies, FishingSession } from '@shared/types';

export default function CatchList() {
  const nav = useNavigate();
  const setToast = useAppStore(s => s.setToast);

  const [catches, setCatches] = useState<CatchRecord[]>([]);
  const [sessions, setSessions] = useState<FishingSession[]>([]);
  const [species, setSpecies] = useState<FishSpecies[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<number | ''>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [c, s, sp] = await Promise.all([
        api.catches.list(),
        api.fishing.sessions(),
        api.catches.species(),
      ]);
      setCatches(c);
      setSessions(s);
      setSpecies(sp);
    } catch (e: any) {
      setToast({ message: e.message || '加载失败', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const filteredCatches = useMemo(() => {
    if (selectedSessionId === '') return catches;
    return catches.filter(c => c.fishingSessionId === selectedSessionId);
  }, [catches, selectedSessionId]);

  const stats = useMemo(() => {
    const totalCount = filteredCatches.length;
    const totalWeight = filteredCatches.reduce((s, c) => s + c.weight, 0);
    const totalRebate = filteredCatches.reduce((s, c) => s + c.rebateAmount, 0);
    return { totalCount, totalWeight, totalRebate };
  }, [filteredCatches]);

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
  };

  const fmt = (n: number) => `¥${n.toFixed(2)}`;

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="flex items-center justify-between mb-6 fade-in-up">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Fish className="w-7 h-7 text-teal-700" />
            钓获记录
          </h1>
          <p className="text-slate-500 text-sm mt-1">查看和管理所有钓获登记记录</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={loadData} className="btn-secondary">
            <RefreshCw className="w-4 h-4" /> 刷新
          </button>
          <button onClick={() => nav('/catches/new')} className="btn-primary">
            <Plus className="w-4 h-4" /> 新增钓获
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-6">
        <div className="grad-teal rounded-2xl p-5 text-white shadow-lg card-hover fade-in-up relative overflow-hidden">
          <div className="absolute -right-4 -top-4 w-24 h-24 rounded-full bg-white/10" />
          <div className="absolute -right-8 bottom-0 w-20 h-20 rounded-full bg-white/5" />
          <div className="relative">
            <div className="flex items-start justify-between">
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-sm">
                <FileText className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-4">
              <p className="text-xs text-white/80 font-medium mb-1">总条数</p>
              <p className="text-2xl font-bold tracking-tight">{stats.totalCount} 条</p>
            </div>
          </div>
        </div>

        <div className="grad-blue rounded-2xl p-5 text-white shadow-lg card-hover fade-in-up relative overflow-hidden" style={{ animationDelay: '50ms' }}>
          <div className="absolute -right-4 -top-4 w-24 h-24 rounded-full bg-white/10" />
          <div className="absolute -right-8 bottom-0 w-20 h-20 rounded-full bg-white/5" />
          <div className="relative">
            <div className="flex items-start justify-between">
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-sm">
                <Scale className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-4">
              <p className="text-xs text-white/80 font-medium mb-1">总重量</p>
              <p className="text-2xl font-bold tracking-tight">{stats.totalWeight.toFixed(1)} kg</p>
            </div>
          </div>
        </div>

        <div className="grad-amber rounded-2xl p-5 text-white shadow-lg card-hover fade-in-up relative overflow-hidden" style={{ animationDelay: '100ms' }}>
          <div className="absolute -right-4 -top-4 w-24 h-24 rounded-full bg-white/10" />
          <div className="absolute -right-8 bottom-0 w-20 h-20 rounded-full bg-white/5" />
          <div className="relative">
            <div className="flex items-start justify-between">
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-sm">
                <TrendingDown className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-4">
              <p className="text-xs text-white/80 font-medium mb-1">总抵扣金额</p>
              <p className="text-2xl font-bold tracking-tight">{fmt(stats.totalRebate)}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/70 shadow-sm p-5 mb-6 fade-in-up">
        <div className="flex items-center gap-3">
          <Filter className="w-4 h-4 text-slate-500" />
          <label className="label mb-0 whitespace-nowrap">按场次筛选</label>
          <div className="max-w-xs">
            <select
              value={selectedSessionId}
              onChange={(e) => setSelectedSessionId(e.target.value === '' ? '' : Number(e.target.value))}
              className="input"
            >
              <option value="">全部场次</option>
              {sessions.map(s => (
                <option key={s.id} value={s.id}>
                  {s.sessionNo} - {s.customerName || s.memberName || '未知'} {s.pegNo ? `· ${s.pegNo}` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200/70 p-12 text-center text-slate-500">
          加载中...
        </div>
      ) : filteredCatches.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/70 p-16 text-center">
          <Fish className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-500 mb-4">暂无钓获记录</p>
          <button onClick={() => nav('/catches/new')} className="btn-primary">
            <Plus className="w-4 h-4" /> 新增第一条钓获
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredCatches.map((c, idx) => {
            const session = sessions.find(s => s.id === c.fishingSessionId);
            return (
              <div
                key={c.id}
                className="bg-white rounded-2xl border border-slate-200/70 shadow-sm p-5 card-hover fade-in-up"
                style={{ animationDelay: `${idx * 20}ms` }}
              >
                <div className="flex items-center gap-4">
                  <div className="shrink-0 w-16 h-16 rounded-2xl bg-gradient-to-br from-teal-50 to-emerald-50 border border-teal-100 flex items-center justify-center text-3xl">
                    🐟
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-lg font-bold text-slate-800">{c.species}</span>
                      {c.returned && (
                        <span className="badge bg-emerald-100 text-emerald-700">
                          <RefreshCw className="w-3 h-3" /> 回塘
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-4 text-sm">
                      <span className="flex items-center gap-1 text-slate-600">
                        <Scale className="w-3.5 h-3.5 text-teal-600" />
                        <span className="font-semibold text-slate-800">{c.weight.toFixed(1)} kg</span>
                      </span>
                      <span className="flex items-center gap-1 text-slate-500">
                        <Calendar className="w-3.5 h-3.5" />
                        {formatTime(c.createdAt)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-2 text-xs text-slate-400">
                      <Tag className="w-3 h-3" />
                      <span>场次: {c.sessionNo || session?.sessionNo || '-'}</span>
                      {session?.pegNo && (
                        <>
                          <MapPin className="w-3 h-3 ml-1" />
                          <span>钓位: {session.pegNo}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    {c.returned ? (
                      <>
                        <div className="text-xs text-slate-500 mb-1">
                          ¥{c.unitPrice.toFixed(2)} × {c.weight.toFixed(1)}kg
                        </div>
                        <div className="text-2xl font-bold text-red-600">
                          -{fmt(c.rebateAmount)}
                        </div>
                      </>
                    ) : (
                      <div className="text-lg font-semibold text-slate-400">
                        未回塘
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
