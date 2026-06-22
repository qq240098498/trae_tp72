import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, Home, BookOpen, Save, Eye, Sun, Droplets, Fish,
  Sparkles, Coins, Lock
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';
import type { BaitRecipe } from '@shared/types';
import {
  RECIPE_SEASON_LABELS, RECIPE_WATER_TYPE_LABELS, RECIPE_ACCESS_TYPE_LABELS,
  type RecipeSeason, type RecipeWaterType, type RecipeAccessType
} from '@shared/types';

export default function RecipeForm() {
  const { id } = useParams();
  const nav = useNavigate();
  const setToast = useAppStore(s => s.setToast);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const isEdit = !!id;

  const [form, setForm] = useState({
    title: '',
    description: '',
    ingredients: '',
    steps: '',
    tips: '',
    season: 'all' as RecipeSeason,
    waterType: 'pond' as RecipeWaterType,
    targetSpecies: '',
    accessType: 'free' as RecipeAccessType,
    price: 0,
    pointsCost: 0,
    authorName: '',
    isPublic: true
  });

  useEffect(() => {
    if (isEdit) {
      setLoading(true);
      api.recipes.get(Number(id))
        .then(r => {
          setForm({
            title: r.title,
            description: r.description,
            ingredients: r.ingredients,
            steps: r.steps,
            tips: r.tips || '',
            season: r.season as RecipeSeason,
            waterType: r.waterType as RecipeWaterType,
            targetSpecies: r.targetSpecies,
            accessType: r.accessType as RecipeAccessType,
            price: r.price,
            pointsCost: r.pointsCost,
            authorName: r.authorName || '',
            isPublic: r.isPublic
          });
        })
        .catch(() => setToast({ message: '加载失败', type: 'error' }))
        .finally(() => setLoading(false));
    }
  }, [id, isEdit]);

  const handleChange = (field: string, value: any) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setToast({ message: '请输入配方标题', type: 'error' });
      return;
    }

    setSaving(true);
    try {
      if (isEdit) {
        await api.recipes.update(Number(id), form);
        setToast({ message: '更新成功', type: 'success' });
      } else {
        await api.recipes.create(form);
        setToast({ message: '发布成功', type: 'success' });
      }
      nav('/recipes');
    } catch (e: any) {
      setToast({ message: e.message || '保存失败', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 max-w-3xl mx-auto">
        <div className="text-center py-20 text-slate-400">加载中...</div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="mb-6 fade-in-up">
        <div className="flex items-center gap-2 text-xs text-slate-500 mb-3">
          <button onClick={() => nav('/')} className="flex items-center gap-1 hover:text-teal-700 transition-colors">
            <Home className="w-3.5 h-3.5" /> 仪表板
          </button>
          <span>/</span>
          <button onClick={() => nav('/recipes')} className="hover:text-teal-700 transition-colors">饵料配方</button>
          <span>/</span>
          <span className="text-slate-700 font-medium">{isEdit ? '编辑配方' : '发布配方'}</span>
        </div>
        <div>
          <button onClick={() => nav('/recipes')} className="text-slate-400 hover:text-teal-700 mb-1 inline-flex items-center gap-1 text-sm transition-colors">
            <ArrowLeft className="w-4 h-4" /> 返回列表
          </button>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-teal-700" />
            {isEdit ? '编辑饵料配方' : '发布饵料配方'}
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            {isEdit ? '修改配方信息，保存后立即生效' : '分享你的私人饵料配方，帮助更多钓友'}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200/70 shadow-sm overflow-hidden fade-in-up">
        <div className="p-6 space-y-5">
          <div>
            <label className="label">配方标题 <span className="text-red-500">*</span></label>
            <input
              type="text"
              value={form.title}
              onChange={e => handleChange('title', e.target.value)}
              placeholder="如：野钓鲫鱼经典配方"
              className="input"
              maxLength={50}
            />
          </div>

          <div>
            <label className="label">作者名称</label>
            <input
              type="text"
              value={form.authorName}
              onChange={e => handleChange('authorName', e.target.value)}
              placeholder="你的昵称（留空显示匿名钓友）"
              className="input"
              maxLength={20}
            />
          </div>

          <div>
            <label className="label">配方描述</label>
            <textarea
              value={form.description}
              onChange={e => handleChange('description', e.target.value)}
              placeholder="简单介绍一下这个配方的特点和适用场景..."
              className="input h-20 resize-none"
              maxLength={200}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="label"><Sun className="w-3.5 h-3.5 inline mr-1" /> 适用季节</label>
              <select
                value={form.season}
                onChange={e => handleChange('season', e.target.value)}
                className="input"
              >
                {Object.entries(RECIPE_SEASON_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label"><Droplets className="w-3.5 h-3.5 inline mr-1" /> 水域类型</label>
              <select
                value={form.waterType}
                onChange={e => handleChange('waterType', e.target.value)}
                className="input"
              >
                {Object.entries(RECIPE_WATER_TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label"><Fish className="w-3.5 h-3.5 inline mr-1" /> 目标鱼种</label>
              <input
                type="text"
                value={form.targetSpecies}
                onChange={e => handleChange('targetSpecies', e.target.value)}
                placeholder="如：鲫鱼、鲤鱼"
                className="input"
                maxLength={30}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="label">访问类型</label>
              <select
                value={form.accessType}
                onChange={e => handleChange('accessType', e.target.value)}
                className="input"
              >
                {Object.entries(RECIPE_ACCESS_TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            {form.accessType === 'paid' && (
              <div>
                <label className="label">价格（元）</label>
                <input
                  type="number"
                  value={form.price}
                  onChange={e => handleChange('price', Number(e.target.value))}
                  min="0"
                  step="0.01"
                  className="input"
                />
              </div>
            )}
            {form.accessType === 'points' && (
              <div>
                <label className="label">积分数量</label>
                <input
                  type="number"
                  value={form.pointsCost}
                  onChange={e => handleChange('pointsCost', Number(e.target.value))}
                  min="0"
                  className="input"
                />
              </div>
            )}
            <div className="flex items-end">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isPublic}
                  onChange={e => handleChange('isPublic', e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                />
                <span className="text-sm text-slate-700">公开发布</span>
              </label>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100">
            <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" /> 配方内容
            </h3>

            <div className="space-y-4">
              <div>
                <label className="label">饵料配方（成分及比例）</label>
                <textarea
                  value={form.ingredients}
                  onChange={e => handleChange('ingredients', e.target.value)}
                  placeholder="例如：&#10;九一八腥香 30%&#10;野战蓝鲫 30%&#10;速攻2号 20%&#10;拉丝粉 20%"
                  className="input h-32 resize-none font-mono text-sm"
                />
              </div>

              <div>
                <label className="label">制作步骤</label>
                <textarea
                  value={form.steps}
                  onChange={e => handleChange('steps', e.target.value)}
                  placeholder="例如：&#10;1. 按比例混合所有粉饵&#10;2. 加入1:1的水快速搅拌&#10;3. 静置5分钟让饵料充分吸水&#10;4. 打揉成团即可使用"
                  className="input h-40 resize-none font-mono text-sm"
                />
              </div>

              <div>
                <label className="label">钓鱼技巧 / 使用心得</label>
                <textarea
                  value={form.tips}
                  onChange={e => handleChange('tips', e.target.value)}
                  placeholder="分享一些使用这个配方的技巧和注意事项..."
                  className="input h-24 resize-none"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3">
          <button type="button" onClick={() => nav('/recipes')} className="btn-secondary">
            取消
          </button>
          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="w-4 h-4" />
            {saving ? '保存中...' : (isEdit ? '保存修改' : '发布配方')}
          </button>
        </div>
      </form>
    </div>
  );
}
