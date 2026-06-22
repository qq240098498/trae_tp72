import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, User, Users, CreditCard, MapPin, Calculator,
  Check, Search, Zap, Timer, Plus, Minus, Phone
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';
import {
  SESSION_TYPE_LABELS,
  BILLING_MODE_LABELS,
} from '@shared/types';
import type { SessionType, BillingMode, Member, PriceConfig, FishingSession } from '@shared/types';

function fmtMoney(n: number): string {
  return `¥${n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

const TOTAL_PEGS = 30;

export default function FishingOpen() {
  const nav = useNavigate();
  const setToast = useAppStore(s => s.setToast);

  const [sessionType, setSessionType] = useState<SessionType>('regular');
  const [prices, setPrices] = useState<PriceConfig | null>(null);
  const [rodCount, setRodCount] = useState<number>(1);

  const [customerType, setCustomerType] = useState<'guest' | 'member'>('guest');
  const [memberSearch, setMemberSearch] = useState('');
  const [memberList, setMemberList] = useState<Member[]>([]);
  const [memberDropdownOpen, setMemberDropdownOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');

  const [occupiedPegs, setOccupiedPegs] = useState<string[]>([]);
  const [selectedPeg, setSelectedPeg] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);

  const billingMode: BillingMode = sessionType === 'regular' ? 'per_rod' : 'per_hour';

  const estimatedFee = useMemo(() => {
    if (!prices) return 0;
    const unit = sessionType === 'regular' ? prices.regularPerRod : prices.touPerHour;
    return unit * rodCount;
  }, [sessionType, rodCount, prices]);

  useEffect(() => {
    api.fishing.prices().then(setPrices).catch(() => {});
  }, []);

  useEffect(() => {
    if (!memberSearch.trim()) {
      setMemberList([]);
      return;
    }
    const t = setTimeout(() => {
      api.members.list(memberSearch).then(data => {
        setMemberList(data);
        setMemberDropdownOpen(true);
      }).catch(() => {});
    }, 300);
    return () => clearTimeout(t);
  }, [memberSearch]);

  useEffect(() => {
    api.fishing.sessions('fishing').then(sessions => {
      const occupied = sessions
        .filter(s => s.pegNo)
        .map(s => String(s.pegNo));
      setOccupiedPegs(occupied);
    }).catch(() => {});
  }, []);

  const handleSelectMember = (m: Member) => {
    setSelectedMember(m);
    setMemberSearch(m.name);
    setMemberDropdownOpen(false);
  };

  const clearMember = () => {
    setSelectedMember(null);
    setMemberSearch('');
  };

  const canSubmit = selectedPeg && rodCount >= 1 && (
    customerType === 'member' ? selectedMember !== null : true
  );

  const handleSubmit = async () => {
    if (!canSubmit) {
      setToast({ message: '请完善必填信息', type: 'error' });
      return;
    }
    if (!prices) return;

    const unitPrice = sessionType === 'regular' ? prices.regularPerRod : prices.touPerHour;
    const fishingFee = unitPrice * rodCount;

    const data: any = {
      sessionType,
      billingMode,
      rodCount,
      pegNo: selectedPeg,
      unitPrice,
      fishingFee,
      catchRebate: 0,
      totalAmount: fishingFee,
      paidAmount: fishingFee,
    };

    if (customerType === 'member' && selectedMember) {
      data.memberId = selectedMember.id;
      data.memberName = selectedMember.name;
    } else {
      if (guestName.trim()) data.customerName = guestName.trim();
      if (guestPhone.trim()) data.customerPhone = guestPhone.trim();
    }

    try {
      setSubmitting(true);
      await api.fishing.open(data);
      setToast({ message: '开单成功！钓友已入场', type: 'success' });
      nav('/fishing');
    } catch (e: any) {
      setToast({ message: e.message || '开单失败', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center gap-4 mb-6 fade-in-up">
        <button onClick={() => nav('/fishing')} className="btn-secondary !px-3 !py-2">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Plus className="w-6 h-6 text-teal-700" />
            开单入场
          </h1>
          <p className="text-slate-500 text-sm mt-1">填写场次信息并为钓友安排钓位</p>
        </div>
      </div>

      <div className="space-y-6">
        <div className="bg-white rounded-2xl border border-slate-200/70 p-6 shadow-sm fade-in-up">
          <h2 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
            <Zap className="w-5 h-5 text-teal-700" />
            场次类型
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label
              className={`cursor-pointer rounded-2xl p-5 border-2 transition-all ${
                sessionType === 'regular'
                  ? 'border-teal-600 bg-gradient-to-br from-teal-50 to-emerald-50 shadow-md shadow-teal-700/10'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <input
                type="radio"
                className="hidden"
                checked={sessionType === 'regular'}
                onChange={() => setSessionType('regular')}
              />
              <div className="flex items-start gap-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                  sessionType === 'regular' ? 'grad-teal' : 'bg-slate-100 text-slate-400'
                }`}>
                  <Zap className={sessionType === 'regular' ? 'w-6 h-6 text-white' : 'w-6 h-6'} />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-slate-800 text-lg">{SESSION_TYPE_LABELS.regular}</span>
                    {sessionType === 'regular' && (
                      <span className="badge bg-teal-700 text-white"><Check className="w-3 h-3" /> 已选</span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mb-2">新鱼开放日，按竿数计费</p>
                  <div className="flex items-center gap-2 text-sm">
                    <span className="badge bg-teal-100 text-teal-700">{BILLING_MODE_LABELS.per_rod}</span>
                    <span className="font-bold text-teal-700">{fmtMoney(prices?.regularPerRod || 0)}/竿</span>
                  </div>
                </div>
              </div>
            </label>

            <label
              className={`cursor-pointer rounded-2xl p-5 border-2 transition-all ${
                sessionType === 'tou'
                  ? 'border-amber-500 bg-gradient-to-br from-amber-50 to-orange-50 shadow-md shadow-amber-600/10'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <input
                type="radio"
                className="hidden"
                checked={sessionType === 'tou'}
                onChange={() => setSessionType('tou')}
              />
              <div className="flex items-start gap-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                  sessionType === 'tou' ? 'grad-amber' : 'bg-slate-100 text-slate-400'
                }`}>
                  <Timer className={sessionType === 'tou' ? 'w-6 h-6 text-white' : 'w-6 h-6'} />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-slate-800 text-lg">{SESSION_TYPE_LABELS.tou}</span>
                    {sessionType === 'tou' && (
                      <span className="badge bg-amber-600 text-white"><Check className="w-3 h-3" /> 已选</span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mb-2">日常练竿，按时计费</p>
                  <div className="flex items-center gap-2 text-sm">
                    <span className="badge bg-amber-100 text-amber-700">{BILLING_MODE_LABELS.per_hour}</span>
                    <span className="font-bold text-amber-700">{fmtMoney(prices?.touPerHour || 0)}/小时/竿</span>
                  </div>
                </div>
              </div>
            </label>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/70 p-6 shadow-sm fade-in-up" style={{ animationDelay: '50ms' }}>
          <h2 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
            <Calculator className="w-5 h-5 text-teal-700" />
            价格配置
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-end">
            <div>
              <label className="label">竿数</label>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setRodCount(Math.max(1, rodCount - 1))}
                  className="w-11 h-11 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  type="number"
                  min={1}
                  value={rodCount}
                  onChange={e => setRodCount(Math.max(1, parseInt(e.target.value) || 1))}
                  className="input text-center !w-20 !py-2.5 text-lg font-bold"
                />
                <button
                  onClick={() => setRodCount(rodCount + 1)}
                  className="w-11 h-11 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                </button>
                <span className="text-slate-500 text-sm ml-2">竿</span>
              </div>
            </div>

            <div className={`rounded-xl p-4 ${sessionType === 'regular' ? 'bg-gradient-to-br from-teal-50 to-emerald-50 border border-teal-200/50' : 'bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200/50'}`}>
              <p className="text-xs text-slate-500 mb-1">预估费用</p>
              <div className="flex items-baseline gap-2">
                <span className={`text-3xl font-bold ${sessionType === 'regular' ? 'text-teal-700' : 'text-amber-700'}`}>
                  {fmtMoney(estimatedFee)}
                </span>
                <span className="text-xs text-slate-500">
                  {sessionType === 'regular'
                    ? `${fmtMoney(prices?.regularPerRod || 0)} × ${rodCount}竿`
                    : `${fmtMoney(prices?.touPerHour || 0)} × ${rodCount}竿/小时`
                  }
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/70 p-6 shadow-sm fade-in-up" style={{ animationDelay: '100ms' }}>
          <h2 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
            <Users className="w-5 h-5 text-teal-700" />
            客户信息
          </h2>

          <div className="flex gap-2 mb-5">
            <button
              onClick={() => setCustomerType('guest')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                customerType === 'guest'
                  ? 'bg-slate-800 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <User className="w-4 h-4 inline mr-1.5 -mt-0.5" />
              散客
            </button>
            <button
              onClick={() => setCustomerType('member')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                customerType === 'member'
                  ? 'bg-amber-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <CreditCard className="w-4 h-4 inline mr-1.5 -mt-0.5" />
              会员
            </button>
          </div>

          {customerType === 'member' ? (
            <div className="relative">
              <label className="label">搜索会员</label>
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={memberSearch}
                  onChange={e => { setMemberSearch(e.target.value); setMemberDropdownOpen(true); }}
                  onFocus={() => memberSearch && setMemberDropdownOpen(true)}
                  onBlur={() => setTimeout(() => setMemberDropdownOpen(false), 200)}
                  placeholder="输入姓名或手机号搜索会员"
                  className="input pl-10 pr-20"
                />
                {selectedMember && (
                  <button
                    onClick={clearMember}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-red-500"
                  >
                    清除
                  </button>
                )}
              </div>

              {memberDropdownOpen && memberList.length > 0 && (
                <div className="absolute z-20 w-full mt-2 bg-white rounded-xl border border-slate-200 shadow-lg overflow-hidden max-h-60 overflow-y-auto">
                  {memberList.map(m => (
                    <button
                      key={m.id}
                      onMouseDown={() => handleSelectMember(m)}
                      className="w-full px-4 py-3 text-left hover:bg-teal-50 border-b border-slate-100 last:border-0 flex items-center justify-between"
                    >
                      <div>
                        <div className="font-medium text-slate-800">{m.name}</div>
                        <div className="text-xs text-slate-500">{m.phone} · Lv.{m.level}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-bold text-amber-600">{fmtMoney(m.balance)}</div>
                        <div className="text-xs text-slate-400">余额</div>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {selectedMember && (
                <div className="mt-4 p-4 rounded-xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200/50">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-white font-bold">
                      {selectedMember.name.charAt(0)}
                    </div>
                    <div className="flex-1">
                      <div className="font-semibold text-slate-800">{selectedMember.name}</div>
                      <div className="text-xs text-slate-500">{selectedMember.phone} · Lv.{selectedMember.level}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-amber-600">{fmtMoney(selectedMember.balance)}</div>
                      <div className="text-xs text-slate-400">储值余额</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">姓名 <span className="text-slate-400">(可选)</span></label>
                <input
                  type="text"
                  value={guestName}
                  onChange={e => setGuestName(e.target.value)}
                  placeholder="散客姓名，可不填"
                  className="input"
                />
              </div>
              <div>
                <label className="label">手机号 <span className="text-slate-400">(可选)</span></label>
                <div className="relative">
                  <Phone className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="tel"
                    value={guestPhone}
                    onChange={e => setGuestPhone(e.target.value)}
                    placeholder="便于联系钓友"
                    className="input pl-10"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/70 p-6 shadow-sm fade-in-up" style={{ animationDelay: '150ms' }}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-slate-800 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-teal-700" />
              钓位选择
            </h2>
            <div className="flex items-center gap-4 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded border-2 border-slate-200 bg-white" />
                <span className="text-slate-500">空闲</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded border-2 border-teal-600 bg-teal-600" />
                <span className="text-slate-500">已选</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded border-2 border-red-200 bg-red-50" />
                <span className="text-slate-500">占用</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-6 gap-2">
            {Array.from({ length: TOTAL_PEGS }, (_, i) => i + 1).map(num => {
              const numStr = String(num);
              const occupied = occupiedPegs.includes(numStr);
              const selected = selectedPeg === numStr;
              return (
                <button
                  key={num}
                  disabled={occupied}
                  onClick={() => setSelectedPeg(selected ? null : numStr)}
                  className={`relative aspect-square rounded-xl text-sm font-bold transition-all ${
                    occupied
                      ? 'bg-red-50 border-2 border-red-200 text-red-300 cursor-not-allowed line-through'
                      : selected
                      ? 'grad-teal text-white shadow-md shadow-teal-700/30 scale-105'
                      : 'bg-white border-2 border-slate-200 text-slate-600 hover:border-teal-400 hover:bg-teal-50 hover:scale-105'
                  }`}
                >
                  {num}
                  {selected && (
                    <Check className="w-3 h-3 absolute top-1 right-1" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="sticky bottom-6 bg-white rounded-2xl border border-slate-200/70 p-5 shadow-xl fade-in-up" style={{ animationDelay: '200ms' }}>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <p className="text-xs text-slate-500 mb-1">预估费用</p>
              <p className={`text-3xl font-bold ${sessionType === 'regular' ? 'text-teal-700' : 'text-amber-700'}`}>
                {fmtMoney(estimatedFee)}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={() => nav('/fishing')} className="btn-secondary">取消</button>
              <button
                onClick={handleSubmit}
                disabled={!canSubmit || submitting}
                className="btn-primary !px-8 !py-3 text-base disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Check className="w-5 h-5" />
                {submitting ? '提交中...' : '确认开单入场'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
