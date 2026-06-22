import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Home, Users, UserPlus, Phone, Shield } from 'lucide-react';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';

const LEVEL_OPTIONS = [
  { value: 1, label: '1 - 普通会员' },
  { value: 2, label: '2 - 银卡会员' },
  { value: 3, label: '3 - 金卡会员' },
];

export default function MemberForm() {
  const nav = useNavigate();
  const setToast = useAppStore(s => s.setToast);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [level, setLevel] = useState(1);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setToast({ message: '请输入姓名', type: 'error' });
      return;
    }
    if (!phone.trim() || !/^1[3-9]\d{9}$/.test(phone.trim())) {
      setToast({ message: '请输入正确的手机号', type: 'error' });
      return;
    }
    setLoading(true);
    try {
      await api.members.create({
        name: name.trim(),
        phone: phone.trim(),
        level,
      });
      setToast({ message: '会员创建成功', type: 'success' });
      nav('/members');
    } catch (e: any) {
      setToast({ message: e.message || '创建失败', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="mb-6 fade-in-up">
        <div className="flex items-center gap-2 text-xs text-slate-500 mb-3">
          <button onClick={() => nav('/')} className="flex items-center gap-1 hover:text-teal-700 transition-colors">
            <Home className="w-3.5 h-3.5" /> 仪表板
          </button>
          <span>/</span>
          <button onClick={() => nav('/members')} className="hover:text-teal-700 transition-colors">会员储值</button>
          <span>/</span>
          <span className="text-slate-700 font-medium">新增会员</span>
        </div>
        <div>
          <button onClick={() => nav('/members')} className="text-slate-400 hover:text-teal-700 mb-1 inline-flex items-center gap-1 text-sm transition-colors">
            <ArrowLeft className="w-4 h-4" /> 返回会员列表
          </button>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <UserPlus className="w-6 h-6 text-teal-700" /> 新增会员
          </h1>
          <p className="text-slate-500 text-sm mt-1">填写会员基本信息建立档案</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200/70 shadow-sm p-8 fade-in-up">
        <div className="flex items-start gap-4 mb-8 pb-6 border-b border-slate-100">
          <div className="w-14 h-14 rounded-2xl grad-teal flex items-center justify-center shadow-md shadow-teal-700/20 shrink-0">
            <Users className="w-7 h-7 text-white" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-800">会员信息</h2>
            <p className="text-sm text-slate-500 mt-0.5">会员注册成功后可在详情页进行充值操作</p>
          </div>
        </div>

        <div className="space-y-5 max-w-lg">
          <div>
            <label className="label">
              <Users className="w-4 h-4 inline mr-1.5 text-teal-700" /> 会员姓名
            </label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="请输入姓名"
              className="input"
              autoFocus
            />
          </div>

          <div>
            <label className="label">
              <Phone className="w-4 h-4 inline mr-1.5 text-teal-700" /> 手机号码
            </label>
            <input
              type="tel"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="请输入11位手机号"
              maxLength={11}
              className="input"
            />
          </div>

          <div>
            <label className="label">
              <Shield className="w-4 h-4 inline mr-1.5 text-teal-700" /> 会员等级
            </label>
            <select
              value={level}
              onChange={e => setLevel(parseInt(e.target.value))}
              className="input"
            >
              {LEVEL_OPTIONS.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            <p className="text-xs text-slate-500 mt-1.5">等级越高可享受更多优惠权益</p>
          </div>
        </div>

        <div className="flex gap-3 mt-8 pt-6 border-t border-slate-100">
          <button
            type="button"
            onClick={() => nav('/members')}
            className="btn-secondary"
          >
            取消
          </button>
          <button
            type="submit"
            disabled={loading}
            className="btn-primary disabled:opacity-50"
          >
            {loading ? (
              <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <UserPlus className="w-4 h-4" />
                创建会员
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
