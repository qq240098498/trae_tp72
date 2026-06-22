import { useEffect, useState, Fragment } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShoppingCart, ChevronDown, ChevronRight, ArrowLeft, Home, Package } from 'lucide-react';
import { api } from '@/lib/api';
import { PAYMENT_METHOD_LABELS, type SaleOrder } from '@shared/types';

const fmtMoney = (n: number) => `¥${n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fmtTime = (s: string) => new Date(s).toLocaleString('zh-CN', { hour12: false });

export default function SalesList() {
  const nav = useNavigate();
  const [orders, setOrders] = useState<SaleOrder[]>([]);
  const [expanded, setExpanded] = useState<number | null>(null);

  useEffect(() => {
    api.sales.list().then(setOrders).catch(() => {});
  }, []);

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6 fade-in-up">
        <div className="flex items-center gap-2 text-xs text-slate-500 mb-3">
          <button onClick={() => nav('/')} className="flex items-center gap-1 hover:text-teal-700 transition-colors">
            <Home className="w-3.5 h-3.5" /> 仪表板
          </button>
          <span>/</span>
          <span className="text-slate-700 font-medium">销售记录</span>
        </div>
        <div className="flex items-center justify-between">
          <div>
            <button onClick={() => nav('/')} className="text-slate-400 hover:text-teal-700 mb-1 inline-flex items-center gap-1 text-sm transition-colors">
              <ArrowLeft className="w-4 h-4" /> 返回
            </button>
            <h1 className="text-2xl font-bold text-slate-800">销售记录</h1>
            <p className="text-slate-500 text-sm mt-1">查看所有商品销售出库单据</p>
          </div>
          <button onClick={() => nav('/sales/checkout')} className="btn-primary">
            <ShoppingCart className="w-4 h-4" /> 前往收银台
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/70 shadow-sm overflow-hidden fade-in-up">
        <div className="overflow-x-auto">
          <table className="tbl">
            <thead>
              <tr>
                <th className="w-10"></th>
                <th>单号</th>
                <th>会员</th>
                <th className="text-center">商品数</th>
                <th className="text-right">小计</th>
                <th className="text-right">折扣</th>
                <th className="text-right font-semibold">总额</th>
                <th>支付方式</th>
                <th>时间</th>
              </tr>
            </thead>
            <tbody>
              {orders.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-16 text-center text-slate-400">
                    <Package className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                    <p>暂无销售记录</p>
                  </td>
                </tr>
              )}
              {orders.map(order => (
                <Fragment key={order.id}>
                  <tr className="cursor-pointer" onClick={() => setExpanded(expanded === order.id ? null : order.id)}>
                    <td>
                      {expanded === order.id ? (
                        <ChevronDown className="w-4 h-4 text-teal-600" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-slate-400" />
                      )}
                    </td>
                    <td className="font-mono text-teal-700 font-medium">{order.orderNo}</td>
                    <td>{order.memberName || <span className="text-slate-400">散客</span>}</td>
                    <td className="text-center">
                      <span className="badge bg-slate-100 text-slate-700">
                        {order.items.reduce((s, i) => s + i.quantity, 0)} 件
                      </span>
                    </td>
                    <td className="text-right text-slate-500">{fmtMoney(order.subtotal)}</td>
                    <td className="text-right text-amber-600">-{fmtMoney(order.discount)}</td>
                    <td className="text-right font-bold text-slate-800">{fmtMoney(order.total)}</td>
                    <td>
                      <span className={`badge ${
                        order.paymentMethod === 'cash' ? 'bg-amber-50 text-amber-700' :
                        order.paymentMethod === 'balance' ? 'bg-teal-50 text-teal-700' :
                        'bg-blue-50 text-blue-700'
                      }`}>
                        {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                      </span>
                    </td>
                    <td className="text-slate-500 text-xs">{fmtTime(order.createdAt)}</td>
                  </tr>
                  {expanded === order.id && (
                    <tr className="bg-slate-50/50" onClick={e => e.stopPropagation()}>
                      <td colSpan={9} className="py-4 px-8">
                        <div className="bg-white rounded-xl border border-slate-200/60 p-4">
                          <p className="text-xs font-semibold text-slate-600 mb-3">商品明细</p>
                          <table className="tbl text-sm">
                            <thead>
                              <tr>
                                <th>商品名称</th>
                                <th className="text-right">单价</th>
                                <th className="text-center">数量</th>
                                <th className="text-right">小计</th>
                              </tr>
                            </thead>
                            <tbody>
                              {order.items.map(item => (
                                <tr key={item.id}>
                                  <td>{item.productName}</td>
                                  <td className="text-right text-slate-500">{fmtMoney(item.unitPrice)}</td>
                                  <td className="text-center">× {item.quantity}</td>
                                  <td className="text-right font-medium text-slate-700">{fmtMoney(item.amount)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
