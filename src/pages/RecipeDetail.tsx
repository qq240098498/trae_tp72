import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, Home, Eye, Heart, Clock, Fish, Droplets, Sun,
  BookOpen, Sparkles, Lock, Coins, ShoppingCart, CreditCard,
  ThumbsUp, Edit, Trash2, ChefHat, ListOrdered, Lightbulb
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';
import type { BaitRecipe, Member } from '@shared/types';
import {
  RECIPE_SEASON_LABELS, RECIPE_WATER_TYPE_LABELS, RECIPE_ACCESS_TYPE_LABELS,
  type RecipeSeason, type RecipeWaterType, type RecipeAccessType
} from '@shared/types';

const fmtMoney = (n: number) => `¥${n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fmtTime = (s: string) => new Date(s).toLocaleDateString('zh-CN');

export default function RecipeDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const setToast = useAppStore(s => s.setToast);
  const [recipe, setRecipe] = useState<(BaitRecipe & { canView?: boolean; purchased?: boolean }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [members, setMembers] = useState<Member[]>([]);
  const [selectedMember, setSelectedMember] = useState<number | null>(null);
  const [purchaseType, setPurchaseType] = useState<'points' | 'paid'>('paid');

  const recipeId = Number(id);

  useEffect(() => {
    loadRecipe();
    loadMembers();
  }, [recipeId]);

  const loadRecipe = () => {
    setLoading(true);
    api.recipes.get(recipeId)
      .then(setRecipe)
      .catch(() => setToast({ message: '加载失败', type: 'error' }))
      .finally(() => setLoading(false));
  };

  const loadMembers = () => {
    api.members.list()
      .then(setMembers)
      .catch(() => {});
  };

  const handleLike = async () => {
    try {
      const updated = await api.recipes.like(recipeId);
      setRecipe({ ...recipe!, likeCount: updated.likeCount });
      setToast({ message: '点赞成功', type: 'success' });
    } catch {
      setToast({ message: '点赞失败', type: 'error' });
    }
  };

  const handlePurchase = async () => {
    if (!selectedMember) {
      setToast({ message: '请选择会员', type: 'error' });
      return;
    }
    try {
      const result = await api.recipes.purchase(recipeId, {
        memberId: selectedMember,
        purchaseType
      });
      setRecipe(result);
      setShowPurchaseModal(false);
      setToast({ message: purchaseType === 'paid' ? '购买成功' : '兑换成功', type: 'success' });
    } catch (e: any) {
      setToast({ message: e.message || '操作失败', type: 'error' });
    }
  };

  const handleDelete = () => {
    if (!confirm('确定要删除这个配方吗？')) return;
    api.recipes.remove(recipeId)
      .then(() => {
        setToast({ message: '删除成功', type: 'success' });
        nav('/recipes');
      })
      .catch(() => setToast({ message: '删除失败', type: 'error' }));
  };

  const selectedMemberData = members.find(m => m.id === selectedMember);

  if (loading) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="text-center py-20 text-slate-400">加载中...</div>
      </div>
    );
  }

  if (!recipe) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="text-center py-20 text-slate-400">
          <BookOpen className="w-12 h-12 mx-auto mb-3 text-slate-300" />
          <p>配方不存在</p>
          <button onClick={() => nav('/recipes')} className="btn-primary mt-4">
            返回列表
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6 fade-in-up">
        <div className="flex items-center gap-2 text-xs text-slate-500 mb-3">
          <button onClick={() => nav('/')} className="flex items-center gap-1 hover:text-teal-700 transition-colors">
            <Home className="w-3.5 h-3.5" /> 仪表板
          </button>
          <span>/</span>
          <button onClick={() => nav('/recipes')} className="hover:text-teal-700 transition-colors">饵料配方</button>
          <span>/</span>
          <span className="text-slate-700 font-medium">配方详情</span>
        </div>
        <div className="flex items-center justify-between">
          <div>
            <button onClick={() => nav('/recipes')} className="text-slate-400 hover:text-teal-700 mb-1 inline-flex items-center gap-1 text-sm transition-colors">
              <ArrowLeft className="w-4 h-4" /> 返回列表
            </button>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-slate-800">{recipe.title}</h1>
              <span className={`badge ${
                recipe.accessType === 'free' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                recipe.accessType === 'points' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                'bg-rose-50 text-rose-700 border border-rose-200'
              }`}>
                {RECIPE_ACCESS_TYPE_LABELS[recipe.accessType as RecipeAccessType]}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => nav(`/recipes/${recipeId}/edit`)} className="btn-secondary">
              <Edit className="w-4 h-4" /> 编辑
            </button>
            <button onClick={handleDelete} className="btn-danger">
              <Trash2 className="w-4 h-4" /> 删除
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/70 shadow-sm overflow-hidden fade-in-up">
        <div className="p-6 border-b border-slate-100">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <span className="badge bg-green-50 text-green-700 border border-green-200">
              <Sun className="w-3 h-3" /> {RECIPE_SEASON_LABELS[recipe.season as RecipeSeason]}
            </span>
            <span className="badge bg-cyan-50 text-cyan-700 border border-cyan-200">
              <Droplets className="w-3 h-3" /> {RECIPE_WATER_TYPE_LABELS[recipe.waterType as RecipeWaterType]}
            </span>
            <span className="badge bg-fish-50 text-fish-700 border border-fish-200">
              <Fish className="w-3 h-3" /> {recipe.targetSpecies || '综合鱼种'}
            </span>
          </div>

          <p className="text-slate-600 mb-4">{recipe.description || '暂无描述'}</p>

          <div className="flex items-center gap-6 text-sm text-slate-500">
            <span className="flex items-center gap-1.5">
              <Eye className="w-4 h-4" /> {recipe.viewCount} 次浏览
            </span>
            <span className="flex items-center gap-1.5">
              <Heart className="w-4 h-4" /> {recipe.likeCount} 个赞
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="w-4 h-4" /> {fmtTime(recipe.createdAt)} 发布
            </span>
          </div>
        </div>

        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center text-white font-bold">
              {(recipe.authorName || '匿')[0]}
            </div>
            <div>
              <p className="font-medium text-slate-800">{recipe.authorName || '匿名钓友'}</p>
              <p className="text-xs text-slate-500">配方作者</p>
            </div>
          </div>
          <button onClick={handleLike} className="btn-secondary">
            <ThumbsUp className="w-4 h-4" /> 点赞
          </button>
        </div>

        {!recipe.canView && recipe.accessType !== 'free' && (
          <div className="p-8 text-center bg-gradient-to-br from-slate-50 to-slate-100/50">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-slate-200 flex items-center justify-center">
              <Lock className="w-8 h-8 text-slate-500" />
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">该配方为付费内容</h3>
            <p className="text-slate-500 mb-6">
              {recipe.accessType === 'paid'
                ? `支付 ${fmtMoney(recipe.price)} 即可解锁完整配方`
                : `使用 ${recipe.pointsCost} 积分即可兑换完整配方`}
            </p>
            <div className="flex items-center justify-center gap-3">
              {recipe.accessType === 'paid' && (
                <button onClick={() => { setPurchaseType('paid'); setShowPurchaseModal(true); }} className="btn-primary">
                  <CreditCard className="w-4 h-4" /> 立即购买 {fmtMoney(recipe.price)}
                </button>
              )}
              {recipe.accessType === 'points' && (
                <button onClick={() => { setPurchaseType('points'); setShowPurchaseModal(true); }} className="btn-amber">
                  <Coins className="w-4 h-4" /> 积分兑换 {recipe.pointsCost} 积分
                </button>
              )}
            </div>
          </div>
        )}

        {recipe.canView && (
          <>
            <div className="p-6 border-b border-slate-100">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center">
                  <ChefHat className="w-4 h-4 text-emerald-700" />
                </div>
                <h3 className="font-bold text-slate-800">饵料配方</h3>
              </div>
              <div className="bg-emerald-50/50 rounded-xl p-4 border border-emerald-100">
                <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">
                  {recipe.ingredients || '暂无配方成分信息'}
                </p>
              </div>
            </div>

            <div className="p-6 border-b border-slate-100">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
                  <ListOrdered className="w-4 h-4 text-blue-700" />
                </div>
                <h3 className="font-bold text-slate-800">制作步骤</h3>
              </div>
              <div className="bg-blue-50/50 rounded-xl p-4 border border-blue-100">
                <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">
                  {recipe.steps || '暂无制作步骤信息'}
                </p>
              </div>
            </div>

            {recipe.tips && (
              <div className="p-6">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center">
                    <Lightbulb className="w-4 h-4 text-amber-700" />
                  </div>
                  <h3 className="font-bold text-slate-800">钓鱼技巧</h3>
                </div>
                <div className="bg-amber-50/50 rounded-xl p-4 border border-amber-100">
                  <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">
                    {recipe.tips}
                  </p>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {showPurchaseModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 fade-in-up">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
            <div className="p-6 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-800">
                {purchaseType === 'paid' ? '购买配方' : '积分兑换'}
              </h3>
              <p className="text-sm text-slate-500 mt-1">{recipe.title}</p>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="label">选择会员</label>
                <select
                  value={selectedMember || ''}
                  onChange={e => setSelectedMember(Number(e.target.value) || null)}
                  className="input"
                >
                  <option value="">请选择会员</option>
                  {members.map(m => (
                    <option key={m.id} value={m.id}>
                      {m.name} - {m.phone} (余额: ¥{m.balance.toFixed(2)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-slate-50 rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">
                    {purchaseType === 'paid' ? '配方价格' : '所需积分'}
                  </span>
                  <span className={`text-xl font-bold ${
                    purchaseType === 'paid' ? 'text-rose-600' : 'text-amber-600'
                  }`}>
                    {purchaseType === 'paid' ? fmtMoney(recipe.price) : `${recipe.pointsCost} 积分`}
                  </span>
                </div>
                {purchaseType === 'points' && selectedMemberData && (
                  <div className="flex items-center justify-between mt-2 text-sm">
                    <span className="text-slate-500">当前积分</span>
                    <span className={selectedMemberData.balance < recipe.pointsCost ? 'text-red-500' : 'text-slate-700'}>
                      {selectedMemberData.balance} 积分
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 bg-slate-50 flex items-center justify-end gap-3">
              <button onClick={() => setShowPurchaseModal(false)} className="btn-secondary">
                取消
              </button>
              <button onClick={handlePurchase} className="btn-primary">
                <ShoppingCart className="w-4 h-4" />
                确认{purchaseType === 'paid' ? '购买' : '兑换'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
