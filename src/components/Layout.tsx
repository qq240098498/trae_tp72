import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Package, ShoppingCart, Users, Fish, Cog, FishSymbol, BookOpen
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';

const navItems = [
  { to: '/', label: '仪表板', icon: LayoutDashboard, end: true },
  { to: '/inventory', label: '库存管理', icon: Package },
  { to: '/sales', label: '销售出库', icon: ShoppingCart },
  { to: '/members', label: '会员储值', icon: Users },
  { to: '/fishing', label: '钓场管理', icon: Fish },
  { to: '/catches', label: '钓获登记', icon: FishSymbol },
  { to: '/recipes', label: '饵料配方', icon: BookOpen },
  { to: '/config', label: '系统配置', icon: Cog },
];

export default function Layout() {
  const navigate = useNavigate();
  const toast = useAppStore(s => s.toast);
  const setToast = useAppStore(s => s.setToast);

  return (
    <div className="flex h-screen overflow-hidden">
      <aside className="w-60 shrink-0 bg-white/80 backdrop-blur-md border-r border-slate-200/70 flex flex-col">
        <div className="h-16 flex items-center gap-3 px-5 border-b border-slate-200/70">
          <div className="w-10 h-10 rounded-xl grad-teal flex items-center justify-center shadow-md shadow-teal-700/30">
            <Fish className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-800 tracking-wide">渔人码头</h1>
            <p className="text-[10px] text-slate-500">渔具·钓场管理系统</p>
          </div>
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              onClick={() => navigate(item.to)}
            >
              <item.icon className="w-4 h-4" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="p-4 border-t border-slate-200/70">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-white text-sm font-bold">
              管
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-700 truncate">管理员</p>
              <p className="text-xs text-slate-500">超级管理员</p>
            </div>
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto water-bg">
          <Outlet />
        </div>
      </main>

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 fade-in-up">
          <div
            className={`px-4 py-3 rounded-xl shadow-lg text-sm font-medium flex items-center gap-2 ${
              toast.type === 'success' ? 'bg-teal-700 text-white' :
              toast.type === 'error' ? 'bg-red-600 text-white' :
              'bg-slate-800 text-white'
            }`}
          >
            {toast.message}
          </div>
        </div>
      )}
    </div>
  );
}
