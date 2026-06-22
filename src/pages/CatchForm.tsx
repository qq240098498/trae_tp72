import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Fish, ArrowLeft, Save, Scale, RefreshCw, Clock, MapPin, User,
  Plus, TrendingDown, CheckCircle, ListTodo
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';
import type { FishingSession, FishSpecies, CatchRecord } from '@shared/types';

export default function CatchForm() {
  const nav = useNavigate();
  const setToast = useAppStore(s => s.setToast);

  const [sessions, setSessions] = useState<FishingSession[]>([]);
  const [species, setSpecies] = useState<FishSpecies[]>([]);
  const [sessionCatches, setSessionCatches] = useState<CatchRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [sessionId, setSessionId] = useState<number | ''>('');
  const [speciesId, setSpeciesId] = useState<number | ''>('');
  const [weight, setWeight] = useState<string>('');
  const [returned, setReturned] = useState<boolean>(true);
  const [unitPrice, setUnitPrice] = useState<string>('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [s, sp] = await Promise.all([
        api.fishing.sessions('fishing'),
        api.catches.species(),
      ]);
      setSessions(s);
      setSpecies(sp);
    } catch (e: any) {
      setToast({ message: e.message || '加载失败', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (sessionId !== '') {
      api.catches.list(sessionId)
        .then(setSessionCatches)
        .catch(() => {});
    } else {
      setSessionCatches([]);
    }
  }, [sessionId]);

  useEffect(() => {
    if (returned && speciesId !== '') {
      const sp = species.find(s => s.id === speciesId);
      if (sp) {
        setUnitPrice(sp.rebatePrice.toFixed(2));
      }
    } else if (!returned) {
      setUnitPrice('0.00');
    }
  }, [speciesId, returned, species]);

  const rebateAmount = useMemo(() => {
    if (!returned) return 0;
    const w = parseFloat(weight) || 0;
    const p = parseFloat(unitPrice) || 0;
    return w * p;
  }, [weight, unitPrice, returned]);

  const selectedSpecies = species.find(s => s.id === speciesId);

  const resetForm = () => {
    setSpeciesId('');
    setWeight('');
    setReturned(true);
    setUnitPrice('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (sessionId === '') {
      setToast({ message: '请选择场次', type: 'error' });
      return;
    }
    if (speciesId === '') {
      setToast({ message: '请选择鱼种', type: 'error' });
      return;
    }
    const w = parseFloat(weight);
    if (!w || w <= 0) {
      setToast({ message: '请输入有效重量', type: 'error' });
      return;
    }
    if (returned) {
      const p = parseFloat(unitPrice);
      if (isNaN(p) || p < 0) {
        setToast({ message: '请输入有效单价', type: 'error' });
        return;
      }
    }

    setSubmitting(true);
    try {
      const sp = species.find(s => s.id === speciesId);
      await api.catches.create({
        fishingSessionId: sessionId,
        species: sp?.name || '',
        weight: w,
        returned,
        unitPrice: returned ? parseFloat(unitPrice) : 0,
        rebateAmount,
      });
      setToast({ message: '钓获登记成功', type: 'success' });

      if (typeof sessionId === 'number') {
        const updated = await api.catches.list(sessionId);
        setSessionCatches(updated);
      }

      resetForm();
    } catch (e: any) {
      setToast({ message: e.message || '提交失败', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
  };

  const fmt = (n: number) => `¥${n.toFixed(2)}`;

  const totalRebate = sessionCatches.reduce((s, c) => s + c.rebateAmount, 0);
  const totalWeight = sessionCatches.reduce((s, c) => s + c.weight, 0);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="bg-white rounded-2xl border border-slate-200/70 p-12 text-center text-slate-500">
          加载中...
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="mb-6 fade-in-up">
        <button onClick={() => nav('/catches')} className="btn-secondary mb-4">
          <ArrowLeft className="w-4 h-4" /> 返回列表
        </button>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Fish className="w-7 h-7 text-teal-700" />
            新增钓获登记
          </h1>
        </div>
        <p className="text-slate-500 text-sm mt-1">为在钓中的场次登记钓鱼成果</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3">
          <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200/70 shadow-sm p-6 fade-in-up">
            <div className="space-y-5">
              <div>
                <label className="label flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-teal-600" /> 选择场次
                </label>
                <select
                  value={sessionId}
                  onChange={(e) => setSessionId(e.target.value === '' ? '' : Number(e.target.value))}
                  className="input"
                >
                  <option value="">请选择在钓中的场次</option>
                  {sessions.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.sessionNo} · {s.customerName || s.memberName || '未知'} · {s.pegNo || '无钓位'}
                    </option>
                  ))}
                </select>
                {sessions.length === 0 && (
                  <p className="text-xs text-amber-600 mt-2 flex items-center gap-1">
                    ⚠️ 当前没有在钓中的场次，请先到「钓场管理」开单
                  </p>
                )}
              </div>

              <div>
                <label className="label flex items-center gap-1.5">
                  <Fish className="w-4 h-4 text-teal-600" /> 鱼种
                </label>
                <select
                  value={speciesId}
                  onChange={(e) => setSpeciesId(e.target.value === '' ? '' : Number(e.target.value))}
                  className="input"
                >
                  <option value="">请选择鱼种</option>
                  {species.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name}（回鱼价 ¥{s.rebatePrice.toFixed(2)}/kg）
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label flex items-center gap-1.5">
                  <Scale className="w-4 h-4 text-teal-600" /> 重量 (kg)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  placeholder="请输入重量，如 2.5"
                  className="input"
                />
              </div>

              <div>
                <label className="label flex items-center gap-1.5">
                  <RefreshCw className="w-4 h-4 text-teal-600" /> 是否回塘
                </label>
                <button
                  type="button"
                  onClick={() => setReturned(!returned)}
                  className={`relative inline-flex h-8 w-16 items-center rounded-full transition-colors ${
                    returned ? 'bg-emerald-500' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-sm transition-transform ${
                      returned ? 'translate-x-9' : 'translate-x-1'
                    }`}
                  />
                  <span className={`absolute text-[10px] font-bold ${returned ? 'left-2 text-white' : 'right-2 text-slate-600'}`}>
                    {returned ? '是' : '否'}
                  </span>
                </button>
                <p className="text-xs text-slate-500 mt-1.5">
                  {returned ? '回塘：按回鱼单价抵扣钓场费用' : '不回塘：带走/出售，不计入抵扣'}
                </p>
              </div>

              {returned && (
                <div>
                  <label className="label flex items-center gap-1.5">
                    <TrendingDown className="w-4 h-4 text-teal-600" /> 回鱼单价 (¥/kg)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(e.target.value)}
                    placeholder="0.00"
                    className="input"
                  />
                  {selectedSpecies && (
                    <p className="text-xs text-slate-500 mt-1.5">
                      「{selectedSpecies.name}」默认回鱼价：¥{selectedSpecies.rebatePrice.toFixed(2)}/kg
                    </p>
                  )}
                </div>
              )}

              <div className="rounded-xl border-2 border-dashed border-teal-200 bg-teal-50/50 p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-600 font-medium mb-1">实时计算 · 抵扣金额</p>
                    {returned && weight && unitPrice ? (
                      <p className="text-xs text-slate-500 mt-0.5">
                        {weight} kg × ¥{unitPrice} =
                      </p>
                    ) : !returned ? (
                      <p className="text-xs text-slate-500 mt-0.5">不回塘，无抵扣</p>
                    ) : null}
                  </div>
                  <div className={`text-3xl font-bold ${rebateAmount > 0 ? 'text-red-600' : 'text-slate-300'}`}>
                    {rebateAmount > 0 ? `-${fmt(rebateAmount)}` : fmt(0)}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 mt-8 pt-5 border-t border-slate-100">
              <button
                type="submit"
                disabled={submitting}
                className="btn-primary flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                {submitting ? '提交中...' : '保存并继续添加'}
              </button>
              <button
                type="button"
                onClick={() => nav('/catches')}
                className="btn-secondary"
              >
                完成，返回列表
              </button>
            </div>
          </form>
        </div>

        <div className="lg:col-span-2 space-y-5">
          {sessionId !== '' && (
            <>
              {(() => {
                const s = sessions.find(x => x.id === sessionId);
                if (!s) return null;
                return (
                  <div className="bg-gradient-to-br from-teal-50 via-emerald-50 to-cyan-50 rounded-2xl border border-teal-100 p-5 shadow-sm fade-in-up">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-8 h-8 rounded-lg bg-teal-700 flex items-center justify-center">
                        <Clock className="w-4 h-4 text-white" />
                      </div>
                      <h3 className="font-bold text-slate-800">当前场次</h3>
                    </div>
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">场次号</span>
                        <span className="font-semibold text-slate-800">{s.sessionNo}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 flex items-center gap-1">
                          <User className="w-3.5 h-3.5" /> 客户
                        </span>
                        <span className="font-semibold text-slate-800">
                          {s.customerName || s.memberName || '-'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" /> 钓位
                        </span>
                        <span className="font-semibold text-slate-800">{s.pegNo || '-'}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">入场时间</span>
                        <span className="text-slate-700 text-xs">
                          {new Date(s.startTime).toLocaleString('zh-CN')}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div className="bg-white rounded-2xl border border-slate-200/70 shadow-sm p-5 fade-in-up" style={{ animationDelay: '50ms' }}>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <ListTodo className="w-4 h-4 text-teal-700" />
                    <h3 className="font-bold text-slate-800">本场次已登记钓获</h3>
                  </div>
                  <span className="badge bg-teal-100 text-teal-700">
                    {sessionCatches.length} 条
                  </span>
                </div>

                {sessionCatches.length > 0 && (
                  <div className="grid grid-cols-2 gap-3 mb-4 p-3 rounded-xl bg-slate-50">
                    <div className="text-center">
                      <p className="text-xs text-slate-500 mb-0.5">总重量</p>
                      <p className="text-lg font-bold text-teal-700">{totalWeight.toFixed(1)} kg</p>
                    </div>
                    <div className="text-center">
                      <p className="text-xs text-slate-500 mb-0.5">总抵扣</p>
                      <p className="text-lg font-bold text-red-600">{fmt(totalRebate)}</p>
                    </div>
                  </div>
                )}

                <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                  {sessionCatches.length === 0 ? (
                    <div className="text-center py-8 text-slate-400">
                      <Fish className="w-10 h-10 mx-auto mb-2 opacity-40" />
                      <p className="text-sm">还没有登记记录</p>
                    </div>
                  ) : (
                    sessionCatches.map((c, i) => (
                      <div
                        key={c.id}
                        className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 bg-slate-50/40 card-hover fade-in-up"
                        style={{ animationDelay: `${i * 20}ms` }}
                      >
                        <div className="shrink-0 w-9 h-9 rounded-lg bg-gradient-to-br from-teal-100 to-emerald-100 flex items-center justify-center text-lg">
                          🐟
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-slate-800 text-sm truncate">{c.species}</span>
                            {c.returned && (
                              <span className="badge bg-emerald-100 text-emerald-700" style={{ fontSize: '10px' }}>
                                <CheckCircle className="w-2.5 h-2.5" /> 回塘
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {c.weight.toFixed(1)}kg · {formatTime(c.createdAt)}
                          </p>
                        </div>
                        <div className={`text-sm font-bold shrink-0 ${c.returned ? 'text-red-600' : 'text-slate-400'}`}>
                          {c.returned ? `-${fmt(c.rebateAmount)}` : '—'}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}

          {sessionId === '' && (
            <div className="bg-white rounded-2xl border border-slate-200/70 border-dashed p-10 text-center">
              <Plus className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500 text-sm">请先选择场次</p>
              <p className="text-slate-400 text-xs mt-1">将在此显示该场次的钓获记录</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
