import { useEffect, useState } from 'react';
import {
  Cog, Settings, Fish, Plus, Save, Trash2, RefreshCw,
  Clock, Layers, DollarSign, BadgeCheck, Zap
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';
import type { PriceConfig, FishSpecies } from '@shared/types';

export default function SystemConfig() {
  const setToast = useAppStore(s => s.setToast);
  const [activeTab, setActiveTab] = useState<'prices' | 'species'>('prices');

  const [prices, setPrices] = useState<PriceConfig>({
    regularPerRod: 0,
    touPerHour: 0,
    defaultPegCount: 0,
  });
  const [pricesSaving, setPricesSaving] = useState(false);
  const [pricesLoading, setPricesLoading] = useState(true);

  const [species, setSpecies] = useState<FishSpecies[]>([]);
  const [speciesLoading, setSpeciesLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [addingSpecies, setAddingSpecies] = useState(false);

  useEffect(() => {
    loadPrices();
  }, []);

  useEffect(() => {
    if (activeTab === 'species') {
      loadSpecies();
    }
  }, [activeTab]);

  const loadPrices = async () => {
    try {
      const data = await api.fishing.prices();
      setPrices(data);
    } catch (e: any) {
      setToast({ message: e.message || '加载价格配置失败', type: 'error' });
    } finally {
      setPricesLoading(false);
    }
  };

  const loadSpecies = async () => {
    try {
      const data = await api.catches.species();
      setSpecies(data);
    } catch (e: any) {
      setToast({ message: e.message || '加载鱼种失败', type: 'error' });
    } finally {
      setSpeciesLoading(false);
    }
  };

  const handleSavePrices = async () => {
    setPricesSaving(true);
    try {
      await api.fishing.updatePrices({
        regularPerRod: Number(prices.regularPerRod) || 0,
        touPerHour: Number(prices.touPerHour) || 0,
        defaultPegCount: Number(prices.defaultPegCount) || 0,
      });
      setToast({ message: '价格配置已保存', type: 'success' });
    } catch (e: any) {
      setToast({ message: e.message || '保存失败', type: 'error' });
    } finally {
      setPricesSaving(false);
    }
  };

  const handleAddSpecies = async () => {
    const name = newName.trim();
    const price = parseFloat(newPrice);

    if (!name) {
      setToast({ message: '请输入鱼种名称', type: 'error' });
      return;
    }
    if (isNaN(price) || price < 0) {
      setToast({ message: '请输入有效单价', type: 'error' });
      return;
    }

    setAddingSpecies(true);
    try {
      const updated = await api.catches.addSpecies({ name, rebatePrice: price });
      setSpecies(updated);
      setNewName('');
      setNewPrice('');
      setToast({ message: '鱼种已添加', type: 'success' });
    } catch (e: any) {
      setToast({ message: e.message || '添加失败', type: 'error' });
    } finally {
      setAddingSpecies(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="mb-6 fade-in-up">
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <Cog className="w-7 h-7 text-teal-700" />
          系统配置
        </h1>
        <p className="text-slate-500 text-sm mt-1">管理钓场价格参数与鱼种信息</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/70 shadow-sm overflow-hidden fade-in-up">
        <div className="flex border-b border-slate-100">
          <button
            onClick={() => setActiveTab('prices')}
            className={`flex-1 sm:flex-none px-6 py-4 text-sm font-semibold transition-all flex items-center justify-center gap-2 border-b-2 ${
              activeTab === 'prices'
                ? 'text-teal-700 border-teal-600 bg-teal-50/30'
                : 'text-slate-500 border-transparent hover:text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Settings className="w-4 h-4" />
            钓场价格配置
          </button>
          <button
            onClick={() => setActiveTab('species')}
            className={`flex-1 sm:flex-none px-6 py-4 text-sm font-semibold transition-all flex items-center justify-center gap-2 border-b-2 ${
              activeTab === 'species'
                ? 'text-teal-700 border-teal-600 bg-teal-50/30'
                : 'text-slate-500 border-transparent hover:text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Fish className="w-4 h-4" />
            鱼种管理
          </button>
        </div>

        {activeTab === 'prices' && (
          <div className="p-6 sm:p-8 fade-in-up">
            {pricesLoading ? (
              <div className="py-16 text-center text-slate-500">加载中...</div>
            ) : (
              <>
                <div className="max-w-xl space-y-6">
                  <div className="p-5 rounded-2xl bg-gradient-to-br from-teal-50 to-emerald-50 border border-teal-100">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-9 h-9 rounded-xl grad-teal flex items-center justify-center shadow-sm">
                        <Zap className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-800">正钓（按竿计费）</p>
                        <p className="text-xs text-slate-500">每位钓友入场的固定费用</p>
                      </div>
                    </div>
                    <div className="mt-4">
                      <label className="label">正钓按竿单价（¥/竿）</label>
                      <div className="relative">
                        <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={prices.regularPerRod}
                          onChange={(e) => setPrices({ ...prices, regularPerRod: Number(e.target.value) })}
                          className="input pl-10"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="p-5 rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-100">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-9 h-9 rounded-xl grad-amber flex items-center justify-center shadow-sm">
                        <Clock className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-800">偷驴（按小时计费）</p>
                        <p className="text-xs text-slate-500">每位钓友每竿每小时的费用</p>
                      </div>
                    </div>
                    <div className="mt-4">
                      <label className="label">偷驴按小时单价（¥/小时/竿）</label>
                      <div className="relative">
                        <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={prices.touPerHour}
                          onChange={(e) => setPrices({ ...prices, touPerHour: Number(e.target.value) })}
                          className="input pl-10"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="p-5 rounded-2xl bg-gradient-to-br from-blue-50 to-cyan-50 border border-blue-100">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-9 h-9 rounded-xl grad-blue flex items-center justify-center shadow-sm">
                        <Layers className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-800">钓位设置</p>
                        <p className="text-xs text-slate-500">钓场可供使用的钓位数量</p>
                      </div>
                    </div>
                    <div className="mt-4">
                      <label className="label">钓位数量</label>
                      <input
                        type="number"
                        step="1"
                        min="0"
                        value={prices.defaultPegCount}
                        onChange={(e) => setPrices({ ...prices, defaultPegCount: Number(e.target.value) })}
                        className="input"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-8 pt-6 border-t border-slate-100">
                  <button
                    onClick={handleSavePrices}
                    disabled={pricesSaving}
                    className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {pricesSaving ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    {pricesSaving ? '保存中...' : '保存配置'}
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'species' && (
          <div className="p-6 sm:p-8 fade-in-up">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5 mb-6">
              <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                <Plus className="w-4 h-4 text-teal-600" />
                新增鱼种
              </h3>
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1">
                  <label className="label text-xs">鱼种名称</label>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="如：鲤鱼、草鱼、鲫鱼"
                    className="input"
                  />
                </div>
                <div className="sm:w-48">
                  <label className="label text-xs">回鱼单价（¥/kg）</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    placeholder="0.00"
                    className="input"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    onClick={handleAddSpecies}
                    disabled={addingSpecies}
                    className="btn-primary w-full sm:w-auto disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {addingSpecies ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Plus className="w-4 h-4" />
                    )}
                    添加
                  </button>
                </div>
              </div>
            </div>

            {speciesLoading ? (
              <div className="py-16 text-center text-slate-500">加载中...</div>
            ) : species.length === 0 ? (
              <div className="text-center py-16">
                <Fish className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500 mb-2">还没有配置鱼种</p>
                <p className="text-xs text-slate-400">使用上方表单添加第一个鱼种</p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-200">
                <table className="tbl">
                  <thead>
                    <tr>
                      <th style={{ width: '80px' }}>ID</th>
                      <th>鱼种名称</th>
                      <th style={{ width: '200px' }}>回鱼单价</th>
                      <th style={{ width: '120px' }} className="text-right">操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {species.map((s, idx) => (
                      <tr key={s.id} className="fade-in-up" style={{ animationDelay: `${idx * 20}ms` }}>
                        <td>
                          <span className="text-slate-400 font-mono text-xs">#{s.id}</span>
                        </td>
                        <td>
                          <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-100 to-emerald-100 flex items-center justify-center text-lg shrink-0">
                              🐟
                            </div>
                            <div>
                              <p className="font-semibold text-slate-800">{s.name}</p>
                              <div className="flex items-center gap-1 text-[10px] text-emerald-600">
                                <BadgeCheck className="w-3 h-3" />
                                <span>已配置</span>
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-teal-50 text-teal-700 font-bold">
                            ¥{s.rebatePrice.toFixed(2)}
                            <span className="text-teal-500 text-xs font-normal">/kg</span>
                          </span>
                        </td>
                        <td className="text-right">
                          <button
                            className="btn-ghost text-slate-400 hover:text-red-600 hover:bg-red-50"
                            title="暂不支持删除"
                            onClick={() => {
                              setToast({ message: '鱼种删除功能暂未开放', type: 'info' });
                            }}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
