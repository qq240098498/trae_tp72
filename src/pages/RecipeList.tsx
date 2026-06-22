import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, Plus, ArrowLeft, Home, BookOpen, Eye, Heart, Clock, Fish, Droplets, Sun, Sparkles, Lock, Coins
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';
import type { BaitRecipe } from '@shared/types';
import {
  RECIPE_SEASON_LABELS, RECIPE_WATER_TYPE_LABELS, RECIPE_ACCESS_TYPE_LABELS,
  type RecipeSeason, type RecipeWaterType, type RecipeAccessType
} from '@shared/types';

const fmtMoney = (n: number) => `¥${n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fmtTime = (s: string) => new Date(s).toLocaleDateString('zh-CN');

const seasonIcon = (season: RecipeSeason) => {
  const colors: Record<RecipeSeason, string> = {
    spring: 'text-green-600 bg-green-50',
    summer: 'text-orange-600 bg-orange-50',
    autumn: 'text-amber-700 bg-amber-50',
    winter: 'text-blue-600 bg-blue-50',
    all: 'text-slate-600 bg-slate-50'
  };
  return colors[season] || colors.all;
};

const accessBadge = (access: RecipeAccessType) => {
  if (access === 'free') {
    return <span className="badge bg-emerald-50 text-emerald-700 border border-emerald-200"><Sparkles className="w-3 h-3" /> 免费</span>;
  }
  if (access === 'points') {
    return <span className="badge bg-amber-50 text-amber-700 border border-amber-200"><Coins className="w-3 h-3" /> 积分</span>;
  }
  return <span className="badge bg-rose-50 text-rose-700 border border-rose-200"><Lock className="w-3 h-3" /> 付费</span>;
};

export default function RecipeList() {
  const nav = useNavigate();
  const setToast = useAppStore(s => s.setToast);
  const [recipes, setRecipes] = useState<BaitRecipe[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [season, setSeason] = useState<string>('');
  const [waterType, setWaterType] = useState<string>('');
  const [accessType, setAccessType] = useState<string>('');
  const [sortBy, setSortBy] = useState('newest');

  useEffect(() => {
    setLoading(true);
    const timer = setTimeout(() => {
      api.recipes.list({
        season: season || undefined,
        waterType: waterType || undefined,
        accessType: accessType || undefined,
        search: search.trim() || undefined,
        sortBy: sortBy === 'newest' ? undefined : sortBy
      })
        .then(setRecipes)
        .catch(() => setToast({ message: '加载失败', type: 'error' }))
        .finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(timer);
  }, [search, season, waterType, accessType, sortBy]);

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6 fade-in-up">
        <div className="flex items-center gap-2 text-xs text-slate-500 mb-3">
          <button onClick={() => nav('/')} className="flex items-center gap-1 hover:text-teal-700 transition-colors">
            <Home className="w-3.5 h-3.5" /> 仪表板
          </button>
          <span>/</span>
          <span className="text-slate-700 font-medium">饵料配方</span>
        </div>
        <div className="flex items-center justify-between">
          <div>
            <button onClick={() => nav('/')} className="text-slate-400 hover:text-teal-700 mb-1 inline-flex items-center gap-1 text-sm transition-colors">
              <ArrowLeft className="w-4 h-4" /> 返回
            </button>
            <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
              <BookOpen className="w-6 h-6 text-teal-700" /> 饵料配方库
            </h1>
            <p className="text-slate-500 text-sm mt-1">钓友分享的私人饵料配方，按季节、水域、鱼种分类</p>
          </div>
          <button onClick={() => nav('/recipes/new')} className="btn-primary">
            <Plus className="w-4 h-4" /> 发布配方
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/70 shadow-sm p-4 mb-4 fade-in-up">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="搜索配方名称、描述..."
              className="input pl-9"
            />
          </div>

          <div className="flex items-center gap-2">
            <Sun className="w-4 h-4 text-slate-400" />
            <select value={season} onChange={e => setSeason(e.target.value)} className="input w-28">
              <option value="">全部季节</option>
              {Object.entries(RECIPE_SEASON_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Droplets className="w-4 h-4 text-slate-400" />
            <select value={waterType} onChange={e => setWaterType(e.target.value)} className="input w-28">
              <option value="">全部水域</option>
              {Object.entries(RECIPE_WATER_TYPE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-slate-400" />
            <select value={accessType} onChange={e => setAccessType(e.target.value)} className="input w-28">
              <option value="">全部类型</option>
              {Object.entries(RECIPE_ACCESS_TYPE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <span className="text-sm text-slate-500">排序:</span>
            <select value={sortBy} onChange={e => setSortBy(e.target.value)} className="input w-28">
              <option value="newest">最新</option>
              <option value="views">最热</option>
              <option value="likes">最赞</option>
              <option value="price">价格</option>
            </select>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/70 shadow-sm overflow-hidden fade-in-up">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <span className="text-sm text-slate-500">
            共 <span className="font-semibold text-slate-700">{recipes.length}</span> 个配方
          </span>
        </div>

        {loading && recipes.length === 0 && (
          <div className="py-16 text-center text-slate-400">加载中...</div>
        )}

        {!loading && recipes.length === 0 && (
          <div className="py-16 text-center text-slate-400">
            <BookOpen className="w-12 h-12 mx-auto mb-3 text-slate-300" />
            <p>暂无配方数据</p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
          {recipes.map(recipe => (
            <div
              key={recipe.id}
              className="group bg-gradient-to-br from-slate-50 to-white rounded-xl border border-slate-200 p-4 cursor-pointer card-hover"
              onClick={() => nav(`/recipes/${recipe.id}`)}
            >
              <div className="flex items-start justify-between mb-3">
                <h3 className="font-bold text-slate-800 text-lg group-hover:text-teal-700 transition-colors line-clamp-1">
                  {recipe.title}
                </h3>
                {accessBadge(recipe.accessType as RecipeAccessType)}
              </div>

              <p className="text-sm text-slate-500 mb-4 line-clamp-2 h-10">
                {recipe.description || '暂无描述'}
              </p>

              <div className="flex flex-wrap gap-2 mb-3">
                <span className={`badge ${seasonIcon(recipe.season as RecipeSeason)}`}>
                  {RECIPE_SEASON_LABELS[recipe.season as RecipeSeason]}
                </span>
                <span className="badge bg-cyan-50 text-cyan-700 border border-cyan-200">
                  {RECIPE_WATER_TYPE_LABELS[recipe.waterType as RecipeWaterType]}
                </span>
                <span className="badge bg-fish-50 text-fish-700 border border-fish-200">
                  <Fish className="w-3 h-3" /> {recipe.targetSpecies || '综合'}
                </span>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5" /> {recipe.viewCount}
                  </span>
                  <span className="flex items-center gap-1">
                    <Heart className="w-3.5 h-3.5" /> {recipe.likeCount}
                  </span>
                </div>
                <div className="text-sm">
                  {recipe.accessType === 'free' && (
                    <span className="text-emerald-600 font-medium">免费查看</span>
                  )}
                  {recipe.accessType === 'paid' && (
                    <span className="text-rose-600 font-bold">{fmtMoney(recipe.price)}</span>
                  )}
                  {recipe.accessType === 'points' && (
                    <span className="text-amber-600 font-bold">{recipe.pointsCost} 积分</span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 mt-3 pt-3 border-t border-slate-100">
                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center text-white text-xs font-bold">
                  {(recipe.authorName || '匿')[0]}
                </div>
                <span className="text-xs text-slate-500">{recipe.authorName || '匿名钓友'}</span>
                <span className="text-xs text-slate-400 ml-auto flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {fmtTime(recipe.createdAt)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
