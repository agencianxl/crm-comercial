'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Users, MessageSquare, BarChart3, CheckSquare, LogOut } from 'lucide-react';
import { useAuth } from '@/lib/auth';

const links = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/leads', label: 'Leads', icon: Users },
  { href: '/conversas', label: 'Conversas', icon: MessageSquare },
  { href: '/tasks', label: 'Tasks', icon: CheckSquare },
  { href: '/metricas', label: 'Metricas', icon: BarChart3 },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  return (
    <aside className="w-64 bg-sidebar-bg text-sidebar-text flex flex-col min-h-screen">
      <div className="p-6 border-b border-white/10">
        <h1 className="text-xl font-bold">CRM Comercial</h1>
        <p className="text-sm opacity-60 mt-1">Powered by IA</p>
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {links.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== '/' && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                active ? 'bg-primary text-white' : 'hover:bg-white/10'
              }`}
            >
              <Icon size={18} />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10">
        {user && (
          <div className="flex items-center justify-between mb-3">
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">{user.name}</p>
              <p className="text-xs opacity-50 capitalize">{user.role}</p>
            </div>
            <button
              onClick={logout}
              className="p-1.5 hover:bg-white/10 rounded-lg opacity-60 hover:opacity-100"
              title="Sair"
            >
              <LogOut size={16} />
            </button>
          </div>
        )}
        <p className="text-xs opacity-40">CRM Comercial v1.0</p>
      </div>
    </aside>
  );
}
