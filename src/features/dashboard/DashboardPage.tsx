import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Car,
  Receipt,
  Users,
  DollarSign,
  Plus,
  Search,
  ShieldCheck,
  TrendingUp,
  TrendingDown,
  ChevronLeft,
  Calendar,
  Store,
  BookOpen,
  KeyRound,
  ArrowLeftRight,
} from 'lucide-react';
import { api } from '../../lib/api';
import { DashboardStats, Vehicle, ShowroomSettings } from '../../types';
import { formatCurrency, formatDate } from '../../lib/utils';
import { StatCard, Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { VehicleStatusBadge, PaymentStatusBadge } from '../../components/ui/Badge';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [settings, setSettings] = useState<ShowroomSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [quickSearch, setQuickSearch] = useState('');
  const [allVehicles, setAllVehicles] = useState<Vehicle[]>([]);

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    try {
      setLoading(true);
      const [statsData, settingsData, vehiclesData] = await Promise.all([
        api.getDashboardStats(),
        api.getSettings(),
        api.getVehicles(),
      ]);
      setStats(statsData);
      setSettings(settingsData);
      setAllVehicles(vehiclesData);
    } catch (err) {
      console.error('Error loading dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (quickSearch.trim()) {
      navigate(`/vehicles?search=${encodeURIComponent(quickSearch.trim())}`);
    }
  };

  if (loading || !stats) {
    return (
      <div className="flex items-center justify-center min-h-[420px]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-3 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-semibold text-text-muted">
            جاري تهيئة لوحة قيادة معرض حسونة للسيارات...
          </p>
        </div>
      </div>
    );
  }

  // نتائج البحث الفوري في المخزون
  const quickSearchResults = quickSearch.trim()
    ? allVehicles
        .filter((v) => {
          const q = quickSearch.toLowerCase();
          const vin = v.identifiers?.find((i) => i.identifier_type === 'vin')?.identifier_value.toLowerCase();
          const reg = v.identifiers?.find((i) => i.identifier_type === 'registration_number')?.identifier_value.toLowerCase();
          return (
            v.brand.toLowerCase().includes(q) ||
            v.model.toLowerCase().includes(q) ||
            (vin && vin.includes(q)) ||
            (reg && reg.includes(q))
          );
        })
        .slice(0, 5)
    : [];

  const totalCurrentMonthIncome =
    stats.currentMonthSalesRevenue +
    stats.currentMonthMiscRevenues +
    stats.currentMonthRentalsRevenue;

  return (
    <div className="space-y-6">
      {/* ====================================================================
          1. شريط القيادة والبحث السريع المنظم
          ==================================================================== */}
      <div className="rounded-2xl bg-gradient-to-l from-navy via-[#1e3a8a] to-[#172554] text-white p-5 sm:p-6 shadow-md border border-slate-700/40 relative">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-white p-1.5 shadow-sm shrink-0 flex items-center justify-center">
              <img src="/logo.svg" alt="شعار المعرض" className="w-full h-full object-contain" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-white">
                {settings?.name || 'معرض حسونة أوتو للسيارات'}
              </h1>
              <p className="text-xs text-slate-300 mt-0.5">
                {settings?.address || 'أميه ونسة – الوادي، طريق تقرت'} • هاتف:{' '}
                <span className="font-latin font-bold text-white">{settings?.phone || '0662309669'}</span>
              </p>
            </div>
          </div>

          {/* أزرار الوصول السريع */}
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/vehicles">
              <Button
                size="sm"
                className="bg-white text-navy hover:bg-slate-100 font-bold text-xs"
                icon={<Plus className="w-4 h-4 text-primary" />}
              >
                إضافة سيارة
              </Button>
            </Link>
            <Link to="/sales">
              <Button
                size="sm"
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs"
                icon={<Receipt className="w-4 h-4" />}
              >
                طلب بيع جديد
              </Button>
            </Link>
            <Link to="/debtors">
              <Button
                size="sm"
                className="bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-xs"
                icon={<BookOpen className="w-4 h-4 text-amber-300" />}
              >
                لكريدي
              </Button>
            </Link>
            <a
              href="/store"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-amber-500 hover:bg-amber-600 text-zinc-950 font-extrabold text-xs transition-colors"
            >
              <Store className="w-3.5 h-3.5" />
              <span>المتجر الإلكتروني</span>
            </a>
          </div>
        </div>

        {/* شريط البحث السريع */}
        <div className="mt-4 pt-4 border-t border-white/10 relative">
          <form onSubmit={handleQuickSearchSubmit} className="relative max-w-2xl">
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3 pointer-events-none" />
            <input
              type="text"
              value={quickSearch}
              onChange={(e) => setQuickSearch(e.target.value)}
              placeholder="بحث فوري عن سيارة برقم الهيكل (VIN)، اللوحة، الماركة أو الطراز..."
              className="w-full rounded-xl bg-white/10 border border-white/20 px-4 pr-10 py-2.5 text-xs text-white placeholder:text-slate-300 focus:bg-white focus:text-text-primary focus:outline-none transition-all"
            />
            {quickSearch && (
              <button
                type="button"
                onClick={() => setQuickSearch('')}
                className="absolute left-3 top-2.5 text-xs text-slate-300 hover:text-white"
              >
                مسح
              </button>
            )}
          </form>

          {quickSearchResults.length > 0 && (
            <div className="absolute z-30 max-w-2xl w-full mt-2 rounded-xl bg-white text-text-primary shadow-2xl border border-border divide-y divide-divider overflow-hidden">
              <div className="px-4 py-2 bg-slate-50 text-[11px] font-bold text-text-muted flex items-center justify-between">
                <span>نتائج البحث السريع في المخزون:</span>
                <Link
                  to={`/vehicles?search=${encodeURIComponent(quickSearch)}`}
                  className="text-primary hover:underline"
                >
                  عرض الكل
                </Link>
              </div>
              {quickSearchResults.map((v) => {
                const vin = v.identifiers?.find((i) => i.identifier_type === 'vin')?.identifier_value;
                return (
                  <Link
                    key={v.id}
                    to={`/vehicles/${v.id}`}
                    className="flex items-center justify-between p-3 hover:bg-page transition-colors"
                  >
                    <div>
                      <div className="text-xs font-bold text-text-primary">
                        {v.brand} {v.model} ({v.manufacture_year || '—'})
                      </div>
                      <div className="text-[11px] text-text-muted font-latin">VIN: {vin || '—'}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <VehicleStatusBadge status={v.status} />
                      <span className="text-xs font-bold text-navy font-latin">
                        {formatCurrency(v.selling_price || v.purchase_price)}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ====================================================================
          2. لوحة المؤشرات الأولى: بيانات الشهر الحالي فقط
          ==================================================================== */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-extrabold text-navy">
              مؤشرات الشهر الحالي ({stats.currentMonthLabel})
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-primary-soft text-primary border border-blue-200">
              بيانات هذا الشهر فقط
            </span>
          </div>

          <Link
            to="/reports"
            className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
          >
            <span>التقرير المالي التفصيلي</span>
            <ChevronLeft className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="مبيعات الشهر الحالي"
            value={`${stats.currentMonthSalesCount} سيارة`}
            subtitle={`بقيمة صافية: ${formatCurrency(stats.currentMonthSalesRevenue)}`}
            icon={<Receipt className="w-5 h-5 text-primary" />}
          />
          <StatCard
            title="إجمالي مداخيل الشهر الحالي"
            value={formatCurrency(totalCurrentMonthIncome)}
            subtitle={`مبيعات + إيرادات متنوعة (${formatCurrency(stats.currentMonthMiscRevenues)})`}
            icon={<TrendingUp className="w-5 h-5 text-status-available" />}
          />
          <StatCard
            title="مصاريف الشهر الحالي (المعرض والعمال)"
            value={formatCurrency(stats.currentMonthExpensesTotal)}
            subtitle="فواتير المعرض + سلاك وعمولات العمال"
            icon={<TrendingDown className="w-5 h-5 text-rose-600" />}
          />
          <StatCard
            title="حركة الأسطول هذا الشهر"
            value={`${stats.currentMonthVehiclesAddedCount} سيارة جديدة`}
            subtitle={`وعقود الكراء هذا الشهر: ${stats.currentMonthRentalsCount}`}
            icon={<Car className="w-5 h-5 text-amber-600" />}
          />
        </div>
      </section>

      {/* ====================================================================
          3. شريط الوضع العام للمخزون والعملاء (منظم ومختصر)
          ==================================================================== */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-surface p-3.5 rounded-card border border-border shadow-2xs text-xs">
        <Link to="/vehicles" className="p-2.5 rounded-[8px] hover:bg-page transition-colors">
          <span className="text-text-muted block text-[11px]">السيارات المتاحة الآن بالمخزون</span>
          <span className="font-extrabold text-base text-emerald-700 font-latin">
            {stats.availableVehiclesCount} سيارة
          </span>
        </Link>

        <Link to="/vehicles" className="p-2.5 rounded-[8px] hover:bg-page transition-colors border-r border-divider">
          <span className="text-text-muted block text-[11px]">المحجوزة بالعربون حالياً</span>
          <span className="font-extrabold text-base text-amber-700 font-latin">
            {stats.reservedVehiclesCount} سيارة
          </span>
        </Link>

        <Link to="/vehicles" className="p-2.5 rounded-[8px] hover:bg-page transition-colors border-r border-divider">
          <span className="text-text-muted block text-[11px]">قيمة المخزون المتاح (التكلفة)</span>
          <span className="font-extrabold text-base text-navy font-latin">
            {formatCurrency(stats.totalInventoryPurchaseValue)}
          </span>
        </Link>

        <Link to="/customers" className="p-2.5 rounded-[8px] hover:bg-page transition-colors border-r border-divider">
          <span className="text-text-muted block text-[11px]">العملاء والموردين المسجلين</span>
          <span className="font-extrabold text-base text-primary font-latin">
            {stats.customersCount} عميل / {stats.suppliersCount} مورد
          </span>
        </Link>
      </div>

      {/* ====================================================================
          4. اختصارات الوحدات التشغيلية المنظمة
          ==================================================================== */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
        {[
          { to: '/vehicles', label: 'المخزون', icon: Car, color: 'text-blue-600 bg-blue-50' },
          { to: '/sales', label: 'المبيعات', icon: Receipt, color: 'text-emerald-600 bg-emerald-50' },
          { to: '/revenues', label: 'الإيرادات', icon: TrendingUp, color: 'text-teal-600 bg-teal-50' },
          { to: '/debtors', label: 'لكريدي', icon: BookOpen, color: 'text-rose-600 bg-rose-50' },
          { to: '/rentals', label: 'الكراء', icon: KeyRound, color: 'text-purple-600 bg-purple-50' },
          { to: '/trade-ins', label: 'التبادل', icon: ArrowLeftRight, color: 'text-amber-600 bg-amber-50' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className="bg-surface hover:border-primary/50 border border-border rounded-card p-3 flex items-center gap-2.5 font-bold text-text-primary transition-all hover:-translate-y-0.5 shadow-2xs"
            >
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${item.color}`}>
                <Icon className="w-4 h-4" />
              </div>
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </div>

      {/* ====================================================================
          5. جداول النشاط الأخير (الشهر الحالي وآخر المخزون)
          ==================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* مبيعات الشهر الحالي */}
        <Card
          title={`مبيعات ${stats.currentMonthLabel}`}
          subtitle="طلبات البيع والتسليم المسجلة خلال الشهر الحالي"
          action={
            <Link
              to="/sales"
              className="text-xs font-bold text-primary hover:text-primary-hover flex items-center gap-1"
            >
              سجل المبيعات
              <ChevronLeft className="w-3.5 h-3.5" />
            </Link>
          }
        >
          {stats.currentMonthSales.length === 0 ? (
            <div className="text-center py-8 space-y-2">
              <p className="text-xs text-text-muted">لم تُسجل أي عملية بيع في هذا الشهر حتى الآن.</p>
              <Link to="/sales" className="inline-block text-xs font-bold text-primary hover:underline">
                + تسجيل طلب بيع جديد بتاريخ اليوم
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-divider -mx-5">
              {stats.currentMonthSales.map((sale) => (
                <div
                  key={sale.id}
                  className="flex items-center justify-between px-5 py-3.5 hover:bg-page/60 transition-colors"
                >
                  <div className="min-w-0 pr-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-primary font-latin">
                        {sale.reference_number}
                      </span>
                      <span className="text-xs text-text-muted">{formatDate(sale.sale_date)}</span>
                    </div>
                    <p className="text-xs font-bold text-text-primary mt-0.5 truncate">
                      {sale.vehicle ? `${sale.vehicle.brand} ${sale.vehicle.model}` : 'مركبة'} —{' '}
                      {sale.customer?.full_name || 'عميل مسجل'}
                    </p>
                  </div>
                  <div className="text-left shrink-0">
                    <div className="text-sm font-bold text-navy font-latin">
                      {formatCurrency(sale.sale_price - (sale.discount || 0))}
                    </div>
                    <div className="mt-0.5 flex justify-end">
                      <PaymentStatusBadge status={sale.payment_status} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* أحدث السيارات المضافة إلى المخزون */}
        <Card
          title="أحدث السيارات في المخزون"
          subtitle="آخر المركبات المسجلة والمتوفرة بالمعرض"
          action={
            <Link
              to="/vehicles"
              className="text-xs font-bold text-primary hover:text-primary-hover flex items-center gap-1"
            >
              عرض كل المخزون
              <ChevronLeft className="w-3.5 h-3.5" />
            </Link>
          }
        >
          {stats.recentVehicles.length === 0 ? (
            <p className="text-xs text-text-muted text-center py-8">لا توجد سيارات مسجلة حالياً</p>
          ) : (
            <div className="divide-y divide-divider -mx-5">
              {stats.recentVehicles.map((vehicle) => {
                const vin = vehicle.identifiers?.find((i) => i.identifier_type === 'vin')?.identifier_value;
                return (
                  <div
                    key={vehicle.id}
                    className="flex items-center justify-between px-5 py-3.5 hover:bg-page/60 transition-colors"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-text-primary">
                          {vehicle.brand} {vehicle.model}
                        </span>
                        <span className="text-xs text-text-muted">
                          ({vehicle.manufacture_year || '—'})
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-0.5 text-xs text-text-muted font-latin">
                        <span>VIN: {vin || 'غير محدد'}</span>
                        <span>•</span>
                        <span>{formatDate(vehicle.purchase_date)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <VehicleStatusBadge status={vehicle.status} />
                      <Link
                        to={`/vehicles/${vehicle.id}`}
                        className="text-xs font-bold text-primary hover:underline"
                      >
                        تفاصيل
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* شريط الحالة والتأمين السفلي */}
      <div className="rounded-card bg-surface border border-border p-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-text-secondary">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
          <span>
            <strong>معرض حسونة أوتو:</strong> كافة العمليات محمية من التكرار ومربوطة تلقائياً بالتقارير والمتجر الإلكتروني.
          </span>
        </div>
        <Link to="/reports" className="text-xs font-bold text-primary hover:underline shrink-0">
          الانتقال للتقارير المالية ←
        </Link>
      </div>
    </div>
  );
};
