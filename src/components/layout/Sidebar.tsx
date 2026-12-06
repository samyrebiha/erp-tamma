import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Car,
  Receipt,
  Users,
  Truck,
  BarChart3,
  Settings,
  X,
  ShieldCheck,
  ChevronLeft,
  KeyRound,
  ArrowLeftRight,
  CreditCard,
  Wrench,
  BookOpen,
  Zap,
  UserCheck,
  TrendingUp,
  Store,
  ExternalLink,
} from 'lucide-react';
import { cn } from '../../lib/utils';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  showroomName?: string;
}

interface NavGroup {
  title: string;
  items: { to: string; label: string; icon: React.ComponentType<{ className?: string }> }[];
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onClose,
  showroomName = 'معرض حسونة أوتو',
}) => {
  const navGroups: NavGroup[] = [
    {
      title: 'الرئيسية والمخزون',
      items: [
        { to: '/', label: 'لوحة التحكم الرئيسية', icon: LayoutDashboard },
        { to: '/vehicles', label: 'المخزون والسيارات', icon: Car },
      ],
    },
    {
      title: 'العمليات والعقود',
      items: [
        { to: '/sales', label: 'المبيعات والتسليم', icon: Receipt },
        { to: '/rentals', label: 'كراء وتأجير السيارات', icon: KeyRound },
        { to: '/trade-ins', label: 'تبادل السيارات (Échange)', icon: ArrowLeftRight },
      ],
    },
    {
      title: 'المالية والديون والعمال',
      items: [
        { to: '/revenues', label: 'الإيرادات والمداخيل', icon: TrendingUp },
        { to: '/debtors', label: 'المديونون (لكريدي)', icon: BookOpen },
        { to: '/installments', label: 'الأقساط وسندات القبض', icon: CreditCard },
        { to: '/expenses', label: 'مصاريف تجهيز السيارات', icon: Wrench },
        { to: '/showroom-expenses', label: 'مصاريف المعرض التشغيلية', icon: Zap },
        { to: '/workers', label: 'العمال (السلاك والعمولات)', icon: UserCheck },
      ],
    },
    {
      title: 'العملاء، المتجر، والتقارير',
      items: [
        { to: '/online-store', label: 'إدارة المتجر الإلكتروني', icon: Store },
        { to: '/customers', label: 'العملاء والمشترين', icon: Users },
        { to: '/suppliers', label: 'الموردين', icon: Truck },
        { to: '/reports', label: 'التقارير المالية', icon: BarChart3 },
        { to: '/settings', label: 'إعدادات المعرض', icon: Settings },
      ],
    },
  ];

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-xs lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 right-0 z-50 w-72 bg-surface border-l border-border flex flex-col transition-transform duration-300 ease-in-out lg:static lg:translate-x-0 no-print shadow-sm',
          isOpen ? 'translate-x-0' : 'translate-x-full'
        )}
      >
        {/* ترويسة المعرض */}
        <div className="p-4 border-b border-divider bg-gradient-to-b from-slate-50 to-white">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center p-1 shadow-xs border border-border shrink-0 overflow-hidden">
                <img
                  src="/logo.svg"
                  alt="شعار معرض حسونة"
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h1 className="text-sm font-extrabold text-navy tracking-tight truncate">
                    {showroomName}
                  </h1>
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-primary-soft text-primary shrink-0">
                    ERP
                  </span>
                </div>
                <p className="text-[10px] font-medium text-text-muted truncate mt-0.5">
                  أميه ونسة – الوادي، طريق تقرت
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-[6px] text-text-muted hover:text-text-primary hover:bg-page lg:hidden"
              aria-label="إغلاق القائمة"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* مجموعات التنقل المنظمة */}
        <nav className="flex-1 px-3 py-3 space-y-4 overflow-y-auto">
          {navGroups.map((group) => (
            <div key={group.title} className="space-y-1">
              <div className="px-3 pb-1 text-[10px] font-extrabold text-text-muted/90 tracking-wide flex items-center gap-2">
                <span>{group.title}</span>
                <span className="h-px flex-1 bg-divider" />
              </div>

              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => {
                      if (window.innerWidth < 1024) onClose();
                    }}
                    className={({ isActive }) =>
                      cn(
                        'group flex items-center justify-between px-3 py-2 rounded-[8px] text-xs font-semibold transition-all select-none border',
                        isActive
                          ? 'bg-primary-soft text-primary font-bold border-blue-200 shadow-2xs'
                          : 'text-text-secondary hover:bg-page hover:text-text-primary border-transparent'
                      )
                    }
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 shrink-0 transition-transform group-hover:scale-110" />
                      <span className="truncate">{item.label}</span>
                    </div>
                    <ChevronLeft className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        {/* تذييل الشريط الجانبي مع زر فتح المتجر الحي */}
        <div className="p-3 border-t border-divider bg-page/60 space-y-2">
          <a
            href="/store"
            target="_blank"
            rel="noreferrer"
            className="w-full flex items-center justify-between px-3 py-2 rounded-[8px] bg-navy hover:bg-slate-800 text-white text-[11px] font-bold transition-colors shadow-2xs"
          >
            <span className="flex items-center gap-2">
              <Store className="w-3.5 h-3.5 text-amber-400" />
              <span>معاينة المتجر الإلكتروني الحي</span>
            </span>
            <ExternalLink className="w-3.5 h-3.5 opacity-80" />
          </a>

          <div className="px-2.5 py-1.5 rounded-[8px] bg-white border border-border flex items-center justify-between text-[10px] text-text-muted">
            <span className="font-bold text-text-primary flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-status-available" />
              نظام حسونة أوتو
            </span>
            <span className="font-latin font-semibold">DZD • د.ج</span>
          </div>
        </div>
      </aside>
    </>
  );
};
