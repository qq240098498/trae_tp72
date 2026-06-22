import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Clock, Scale, LogOut, Fish } from 'lucide-react';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';
import {
  SESSION_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
} from '@shared/types';
import type { FishingSession } from '@shared/types';

function formatDuration(ms: number): string {
  const totalMinutes = Math.floor(ms / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function fmtMoney(n: number): string {
  return `¥${n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

type TabKey = 'fishing' | 'settled';

export default function FishingOverview() {
  const nav = useNavigate();
  const setToast = useAppStore(s => s.setToast);
  const [activeTab, setActiveTab] = useState<TabKey>('fishing');
  const [sessions, setSessions] = useState<FishingSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [, setTick] = useState(0);

  const loadSessions = async (status?: string) => {
    try {
      setLoading(true);
      const data = await api.fishing.sessions(status);
      setSessions(data);
    } catch (e: any) {
      setToast({ message: e.message || '加载失败', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSessions(activeTab);
  }, [activeTab]);

  useEffect(() => {
    if (activeTab !== 'fishing') return;
    const id = setInterval(() => setTick(t => t + 1), 30000);
    return () => clearInterval(id);
  }, [activeTab]);

  const fishingList = useMemo(
    () => sessions.filter(s => s.status === 'fishing'),
    [sessions]
  );
  const settledList = useMemo(
    () => sessions.filter(s => s.status === 'settled'),
    [sessions]
  );

  const handleRegisterCatch = (s: FishingSession) => {
    sessionStorage.setItem('settleSessionId', String(s.id));
    nav(`/catches/new?sessionId=${s.id}`);
  };

  const handleSettle = (s: FishingSession) => {
    sessionStorage.setItem('settleSessionId', String(s.id));
    nav(`/fishing/settle/${s.id}`);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6 fade-in-up">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Fish className="w-7 h-7 text-teal-700" />
            钓场概览
          </h1>
          <p className="text-slate-500 text-sm mt-1">管理钓场入场、在钓状态与结算</p>
        </div>
        <button
          onClick={() => nav('/fishing/open')}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" />
          开单入场
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/70 shadow-sm overflow-hidden fade-in-up">
        <div className="flex border-b border-slate-200/70">
          <button
            onClick={() => setActiveTab('fishing')}
            className={`flex-1 px-6 py-4 font-medium text-sm transition-all flex items-center justify-center gap-2 ${
              activeTab === 'fishing'
                ? 'text-teal-700 border-b-2 border-teal-700 bg-teal-50/30'
                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Clock className="w-4 h-4" />
            在钓中
            <span className={`px-2 py-0.5 rounded-full text-xs ${activeTab === 'fishing' ? 'bg-teal-700 text-white' : 'bg-slate-200 text-slate-600'}`}>
              {fishingList.length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab('settled')}
            className={`flex-1 px-6 py-4 font-medium text-sm transition-all flex items-center justify-center gap-2 ${
              activeTab === 'settled'
                ? 'text-teal-700 border-b-2 border-teal-700 bg-teal-50/30'
                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
            }`}
          >
            <LogOut className="w-4 h-4" />
            已结算
            <span className={`px-2 py-0.5 rounded-full text-xs ${activeTab === 'settled' ? 'bg-teal-700 text-white' : 'bg-slate-200 text-slate-600'}`}>
              {settledList.length}
            </span>
          </button>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-12 text-center text-slate-400">加载中...</div>
          ) : activeTab === 'fishing' ? (
            fishingList.length === 0 ? (
              <div className="p-12 text-center text-slate-400">暂无在钓场次，点击右上角「开单入场」开始</div>
            ) : (
              <table className="tbl">
                <thead>
                  <tr>
                    <th>场次号</th>
                    <th>客户</th>
                    <th>场次类型</th>
                    <th>钓位</th>
                    <th>竿数</th>
                    <th>入场时间</th>
                    <th>已钓时长</th>
                    <th className="text-right">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {fishingList.map(s => {
                    const dur = Date.now() - new Date(s.startTime).getTime();
                    return (
                      <tr key={s.id} className="align-middle">
                        <td className="font-mono text-xs font-semibold text-teal-700">{s.sessionNo}</td>
                        <td>
                          {s.memberName ? (
                            <span className="font-medium text-slate-800">{s.memberName} <span className="text-xs text-amber-600">会员</span></span>
                          ) : (
                            <span className="text-slate-600">{s.customerName || '散客'}</span>
                          )}
                          {s.customerPhone && <div className="text-xs text-slate-400">{s.customerPhone}</div>}
                        </td>
                        <td>
                          <span className={`badge ${s.sessionType === 'regular' ? 'bg-teal-100 text-teal-700' : 'bg-amber-100 text-amber-700'}`}>
                            {SESSION_TYPE_LABELS[s.sessionType]}
                          </span>
                        </td>
                        <td className="font-medium">
                          {s.pegNo ? <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-100 text-slate-700 text-sm font-bold">{s.pegNo}</span> : '-'}
                        </td>
                        <td>{s.rodCount} 竿</td>
                        <td className="text-slate-600">{formatTime(s.startTime)}</td>
                        <td>
                          <span className="inline-flex items-center gap-1 text-teal-700 font-mono font-semibold bg-teal-50 px-2.5 py-1 rounded-lg">
                            <Clock className="w-3.5 h-3.5" />
                            {formatDuration(dur)}
                          </span>
                        </td>
                        <td className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleRegisterCatch(s)}
                              className="btn-secondary !px-3 !py-1.5 text-xs"
                            >
                              <Scale className="w-3.5 h-3.5" />
                              登记钓获
                            </button>
                            <button
                              onClick={() => handleSettle(s)}
                              className="btn-primary !px-3 !py-1.5 text-xs"
                            >
                              <LogOut className="w-3.5 h-3.5" />
                              结算离场
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )
          ) : settledList.length === 0 ? (
            <div className="p-12 text-center text-slate-400">暂无已结算记录</div>
          ) : (
            <table className="tbl">
              <thead>
                <tr>
                    <th>场次号</th>
                    <th>客户</th>
                    <th>场次类型</th>
                    <th>钓位</th>
                    <th>竿数</th>
                    <th>入场时间</th>
                    <th>钓鱼费</th>
                    <th>配方加购</th>
                    <th>回鱼抵扣</th>
                    <th>实付</th>
                    <th>支付方式</th>
                    <th>结算时间</th>
                  </tr>
              </thead>
              <tbody>
                {settledList.map(s => (
                  <tr key={s.id}>
                    <td className="font-mono text-xs font-semibold text-slate-500">{s.sessionNo}</td>
                    <td>
                      {s.memberName ? (
                        <span className="font-medium text-slate-800">{s.memberName} <span className="text-xs text-amber-600">会员</span></span>
                      ) : (
                        <span className="text-slate-600">{s.customerName || '散客'}</span>
                      )}
                    </td>
                    <td>
                      <span className={`badge ${s.sessionType === 'regular' ? 'bg-teal-100 text-teal-700' : 'bg-amber-100 text-amber-700'}`}>
                        {SESSION_TYPE_LABELS[s.sessionType]}
                      </span>
                    </td>
                    <td className="font-medium">
                      {s.pegNo ? <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-100 text-slate-700 text-sm font-bold">{s.pegNo}</span> : '-'}
                    </td>
                    <td>{s.rodCount} 竿</td>
                    <td className="text-slate-600">{formatDateTime(s.startTime)}</td>
                    <td className="text-slate-700">{fmtMoney(s.fishingFee)}</td>
                    <td className={s.recipeFee > 0 ? 'text-rose-600 font-medium' : 'text-slate-400'}>
                      {s.recipeFee > 0 ? fmtMoney(s.recipeFee) : '-'}
                    </td>
                    <td className="text-amber-600 font-medium">-{fmtMoney(s.catchRebate)}</td>
                    <td className="font-bold text-teal-700 text-base">{fmtMoney(s.paidAmount)}</td>
                    <td>
                      {s.paymentMethod && (
                        <span className="badge bg-slate-100 text-slate-700">
                          {PAYMENT_METHOD_LABELS[s.paymentMethod]}
                        </span>
                      )}
                    </td>
                    <td className="text-slate-500 text-xs">{s.endTime ? formatDateTime(s.endTime) : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
