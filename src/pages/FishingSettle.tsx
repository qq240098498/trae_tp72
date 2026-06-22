import { useEffect, useState, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, Clock, Calendar, Check, Wallet, CreditCard, QrCode,
  Banknote, MapPin, Zap, Timer, Scale, AlertTriangle, Receipt
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';
import {
  SESSION_TYPE_LABELS,
  BILLING_MODE_LABELS,
  PAYMENT_METHOD_LABELS,
} from '@shared/types';
import type { FishingSession, PaymentMethod, Member, CatchRecord } from '@shared/types';

function fmtMoney(n: number): string {
  return `¥${n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatDurationHours(hours: number): string {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return `${h}小时${m > 0 ? m + '分钟' : ''}`;
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export default function FishingSettle() {
  const { id } = useParams<{ id: string }>();
  const nav = useNavigate();
  const setToast = useAppStore(s => s.setToast);

  const [session, setSession] = useState<FishingSession | null>(null);
  const [member, setMember] = useState<Member | null>(null);
  const [catches, setCatches] = useState<CatchRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [submitting, setSubmitting] = useState(false);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const sessions = await api.fishing.sessions();
        const found = sessions.find(s => String(s.id) === id);
        if (!found) {
          setToast({ message: '场次不存在', type: 'error' });
          nav('/fishing');
          return;
        }
        setSession(found);

        if (found.memberId) {
          try {
            const m = await api.members.get(found.memberId);
            setMember(m);
          } catch {}
        }

        try {
          const c = await api.catches.list(found.id);
          setCatches(c);
        } catch {}
      } catch (e: any) {
        setToast({ message: e.message || '加载失败', type: 'error' });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const {
    totalHours,
    fishingFee,
    catchRebate,
    paidAmount
  } = useMemo(() => {
    if (!session) return { totalHours: 0, fishingFee: 0, catchRebate: 0, paidAmount: 0 };
    const start = new Date(session.startTime).getTime();
    const end = now.getTime();
    const hours = Math.max(0.01, (end - start) / 3600000);
    const roundedHours = Math.ceil(hours * 4) / 4;

    let fee = 0;
    if (session.billingMode === 'per_rod') {
      fee = session.unitPrice * session.rodCount;
    } else {
      fee = session.unitPrice * session.rodCount * roundedHours;
    }

    const rebate = catches.reduce((sum, c) => sum + (c.returned ? c.rebateAmount : 0), 0);
    const total = Math.max(0, fee - rebate);

    return {
      totalHours: roundedHours,
      fishingFee: Math.round(fee * 100) / 100,
      catchRebate: Math.round(rebate * 100) / 100,
      paidAmount: Math.round(total * 100) / 100,
    };
  }, [session, catches, now]);

  const balanceAfterPay = useMemo(() => {
    if (!member) return 0;
    return Math.round((member.balance - paidAmount) * 100) / 100;
  }, [member, paidAmount]);

  const insufficientBalance = paymentMethod === 'balance' && member && member.balance < paidAmount;

  const handleSettle = async () => {
    if (!session) return;
    if (insufficientBalance) {
      setToast({ message: '余额不足，请选择其他支付方式', type: 'error' });
      return;
    }
    try {
      setSubmitting(true);
      await api.fishing.settle(session.id, { paymentMethod });
      setToast({ message: '结算成功！', type: 'success' });
      nav('/fishing');
    } catch (e: any) {
      setToast({ message: e.message || '结算失败', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 max-w-5xl mx-auto">
        <div className="p-12 text-center text-slate-400">加载中...</div>
      </div>
    );
  }

  if (!session) return null;

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center gap-4 mb-6 fade-in-up">
        <button onClick={() => nav('/fishing')} className="btn-secondary !px-3 !py-2">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Receipt className="w-6 h-6 text-teal-700" />
            结算离场
          </h1>
          <p className="text-slate-500 text-sm mt-1">场次号 <span className="font-mono text-teal-700 font-semibold">{session.sessionNo}</span></p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 space-y-6">
          <div className={`rounded-2xl p-6 shadow-sm border-2 fade-in-up ${
            session.sessionType === 'regular'
              ? 'bg-gradient-to-br from-teal-50 via-white to-emerald-50 border-teal-200/70'
              : 'bg-gradient-to-br from-amber-50 via-white to-orange-50 border-amber-200/70'
          }`}>
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                  session.sessionType === 'regular' ? 'grad-teal' : 'grad-amber'
                }`}>
                  {session.sessionType === 'regular' ? (
                    <Zap className="w-6 h-6 text-white" />
                  ) : (
                    <Timer className="w-6 h-6 text-white" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-bold text-slate-800 text-lg">
                      {session.memberName || session.customerName || '散客'}
                    </h2>
                    {session.memberName && (
                      <span className="badge bg-amber-100 text-amber-700">会员</span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 font-mono">{session.sessionNo}</p>
                </div>
              </div>
              <span className={`badge px-3 py-1 ${
                session.sessionType === 'regular' ? 'bg-teal-100 text-teal-700' : 'bg-amber-100 text-amber-700'
              }`}>
                {SESSION_TYPE_LABELS[session.sessionType]} · {BILLING_MODE_LABELS[session.billingMode]}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
              <div className="rounded-xl bg-white/70 p-3 backdrop-blur">
                <div className="flex items-center gap-1.5 text-slate-500 text-xs mb-1">
                  <MapPin className="w-3.5 h-3.5" />
                  钓位
                </div>
                <div className="font-bold text-slate-800 text-lg">
                  {session.pegNo ? <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-slate-800 text-white">{session.pegNo}</span> : '-'}
                </div>
              </div>
              <div className="rounded-xl bg-white/70 p-3 backdrop-blur">
                <div className="flex items-center gap-1.5 text-slate-500 text-xs mb-1">
                  <Zap className="w-3.5 h-3.5" />
                  竿数
                </div>
                <div className="font-bold text-slate-800 text-lg">{session.rodCount} 竿</div>
              </div>
              <div className="rounded-xl bg-white/70 p-3 backdrop-blur">
                <div className="flex items-center gap-1.5 text-slate-500 text-xs mb-1">
                  <Calendar className="w-3.5 h-3.5" />
                  入场
                </div>
                <div className="font-bold text-slate-800 text-sm">{formatDateTime(session.startTime)}</div>
              </div>
              <div className="rounded-xl bg-white/70 p-3 backdrop-blur">
                <div className="flex items-center gap-1.5 text-slate-500 text-xs mb-1">
                  <Clock className="w-3.5 h-3.5" />
                  当前时长
                </div>
                <div className="font-bold text-teal-700 text-lg">{formatDurationHours(totalHours)}</div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/70 p-6 shadow-sm fade-in-up" style={{ animationDelay: '50ms' }}>
            <h2 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
              <Scale className="w-5 h-5 text-teal-700" />
              费用明细
            </h2>

            <div className="space-y-4">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                    {session.billingMode === 'per_rod' ? (
                      <Zap className="w-5 h-5 text-slate-600" />
                    ) : (
                      <Timer className="w-5 h-5 text-slate-600" />
                    )}
                  </div>
                  <div>
                    <div className="font-medium text-slate-800">钓鱼费</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {session.billingMode === 'per_rod'
                        ? `${fmtMoney(session.unitPrice)} × ${session.rodCount}竿`
                        : `${fmtMoney(session.unitPrice)} × ${session.rodCount}竿 × ${totalHours.toFixed(2)}小时`
                      }
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-slate-800">{fmtMoney(fishingFee)}</div>
                </div>
              </div>

              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
                    <Scale className="w-5 h-5 text-amber-600" />
                  </div>
                  <div>
                    <div className="font-medium text-slate-800">回鱼抵扣</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {catches.length > 0
                        ? `${catches.filter(c => c.returned).length} 条回鱼记录`
                        : '暂无钓获登记'
                      }
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-amber-600">-{fmtMoney(catchRebate)}</div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <div>
                  <div className="text-xs text-slate-500 mb-1">实付金额</div>
                  <div className={`text-4xl font-extrabold tracking-tight ${
                    paidAmount === 0 ? 'text-emerald-600' : 'text-teal-700'
                  }`}>
                    {fmtMoney(paidAmount)}
                  </div>
                  {paidAmount === 0 && catchRebate > 0 && (
                    <div className="text-xs text-emerald-600 mt-1">回鱼抵扣已覆盖全部费用 🎉</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200/70 p-6 shadow-sm fade-in-up" style={{ animationDelay: '100ms' }}>
            <h2 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
              <Banknote className="w-5 h-5 text-teal-700" />
              支付方式
            </h2>

            <div className="space-y-3">
              {(['cash', 'balance', 'qrcode'] as PaymentMethod[]).map(method => {
                const disabled = method === 'balance' && !member;
                const isSelected = paymentMethod === method;
                return (
                  <label
                    key={method}
                    className={`cursor-pointer block rounded-xl p-4 border-2 transition-all ${
                      disabled
                        ? 'border-slate-100 bg-slate-50 opacity-50 cursor-not-allowed'
                        : isSelected
                        ? 'border-teal-600 bg-teal-50/50 shadow-sm'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="pay"
                      className="hidden"
                      checked={isSelected}
                      disabled={disabled}
                      onChange={() => !disabled && setPaymentMethod(method)}
                    />
                    <div className="flex items-center gap-3">
                      <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'grad-teal'
                          : method === 'cash'
                          ? 'bg-green-100 text-green-700'
                          : method === 'balance'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}>
                        {method === 'cash' && <Banknote className={`w-5 h-5 ${isSelected ? 'text-white' : ''}`} />}
                        {method === 'balance' && <Wallet className={`w-5 h-5 ${isSelected ? 'text-white' : ''}`} />}
                        {method === 'qrcode' && <QrCode className={`w-5 h-5 ${isSelected ? 'text-white' : ''}`} />}
                      </div>
                      <div className="flex-1">
                        <div className="font-semibold text-slate-800 flex items-center gap-2">
                          {PAYMENT_METHOD_LABELS[method]}
                          {disabled && <span className="text-xs text-slate-400">(非会员)</span>}
                          {isSelected && <Check className="w-4 h-4 text-teal-700" />}
                        </div>
                        {method === 'balance' && member && (
                          <div className="text-xs text-slate-500 mt-0.5">
                            当前余额：<span className="font-bold text-amber-600">{fmtMoney(member.balance)}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>

            {paymentMethod === 'balance' && member && (
              <div className={`mt-4 p-4 rounded-xl border-2 ${
                insufficientBalance
                  ? 'bg-red-50 border-red-200'
                  : 'bg-gradient-to-br from-amber-50 to-orange-50 border-amber-200/50'
              }`}>
                {insufficientBalance ? (
                  <div className="flex items-center gap-2 text-red-600">
                    <AlertTriangle className="w-5 h-5 shrink-0" />
                    <div className="text-sm">
                      <div className="font-semibold">余额不足</div>
                      <div className="text-xs mt-0.5 opacity-80">差额：{fmtMoney(paidAmount - member.balance)}</div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between text-slate-600">
                      <span>当前余额</span>
                      <span className="font-semibold">{fmtMoney(member.balance)}</span>
                    </div>
                    <div className="flex items-center justify-between text-red-500">
                      <span>本次消费</span>
                      <span className="font-semibold">-{fmtMoney(paidAmount)}</span>
                    </div>
                    <div className="pt-2 border-t border-amber-200/50 flex items-center justify-between">
                      <span className="text-slate-700 font-medium">支付后余额</span>
                      <span className="font-bold text-amber-700 text-lg">{fmtMoney(balanceAfterPay)}</span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="sticky bottom-6 bg-white rounded-2xl border border-slate-200/70 p-5 shadow-xl fade-in-up" style={{ animationDelay: '150ms' }}>
            <div className="mb-4 pb-4 border-b border-slate-100">
              <div className="flex items-center justify-between mb-2">
                <span className="text-slate-500 text-sm">应付金额</span>
                <span className={`text-3xl font-extrabold ${
                  paidAmount === 0 ? 'text-emerald-600' : 'text-teal-700'
                }`}>
                  {fmtMoney(paidAmount)}
                </span>
              </div>
              {paymentMethod === 'balance' && member && !insufficientBalance && (
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>支付方式</span>
                  <span>储值余额扣除</span>
                </div>
              )}
            </div>
            <div className="flex items-center gap-3">
              <button onClick={() => nav('/fishing')} className="btn-secondary flex-1">取消</button>
              <button
                onClick={handleSettle}
                disabled={submitting || insufficientBalance}
                className="btn-primary flex-1 !py-3 text-base disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Check className="w-5 h-5" />
                {submitting ? '结算中...' : '确认结算'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
