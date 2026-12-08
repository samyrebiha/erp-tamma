import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Receipt,
  Plus,
  Search,
  FileText,
  Printer,
  Calendar,
  DollarSign,
  AlertCircle,
  CheckCircle2,
  Car,
  User,
  Trash2,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  BarChart3,
  Award,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  PeriodPreset,
  isDateInPeriod,
  getRecentMonthKeys,
  getArabicMonthLabel,
  getMonthKey,
  calcTrend,
  formatMillionsCompact,
} from '../../lib/analytics';
import { api } from '../../lib/api';
import { Sale, Vehicle, Customer, PaymentMethod, PaymentStatus, RevenueRecord, LossRecord } from '../../types';
import { formatCurrency, formatDate } from '../../lib/utils';
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_CONFIG,
} from '../../lib/constants';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Modal } from '../../components/ui/Modal';
import { PaymentStatusBadge } from '../../components/ui/Badge';

export const SalesPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const preselectedVehicleId = searchParams.get('vehicleId');

  const [sales, setSales] = useState<Sale[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [revenues, setRevenues] = useState<RevenueRecord[]>([]);
  const [losses, setLosses] = useState<LossRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // فلاتر الفترة الزمنية والبحث في المبيعات
  const [periodPreset, setPeriodPreset] = useState<PeriodPreset>('all');
  const [customMonth, setCustomMonth] = useState(getMonthKey());
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // نافذة البيع
  const [isModalOpen, setIsModalOpen] = useState(Boolean(preselectedVehicleId));
  const [isNewCustomerModalOpen, setIsNewCustomerModalOpen] = useState(false);

  // نموذج البيع
  const [selectedVehicleId, setSelectedVehicleId] = useState(preselectedVehicleId || '');
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [salePrice, setSalePrice] = useState('');
  const [discount, setDiscount] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bank_transfer');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('paid');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // نموذج عميل سريع
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');
  const [newCustomerAddress, setNewCustomerAddress] = useState('');
  const [newCustomerIdNumber, setNewCustomerIdNumber] = useState('');

  // نافذة تأكيد حذف / إلغاء عملية البيع
  const [saleToDelete, setSaleToDelete] = useState<Sale | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    if (preselectedVehicleId) {
      setSelectedVehicleId(preselectedVehicleId);
      setIsModalOpen(true);
    }
  }, [preselectedVehicleId]);

  const loadAll = async () => {
    try {
      setLoading(true);
      const [salesData, vehiclesData, customersData, revenuesData, lossesData] = await Promise.all([
        api.getSales(),
        api.getVehicles(),
        api.getCustomers(),
        api.getRevenues(),
        api.getLosses(),
      ]);
      setSales(salesData);
      setVehicles(vehiclesData);
      setCustomers(customersData);
      setRevenues(revenuesData);
      setLosses(lossesData);
    } catch (err) {
      console.error('Error fetching sales data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCustomerInline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustomerName.trim() || !newCustomerPhone.trim()) {
      alert('يرجى إدخال اسم العميل ورقم الهاتف');
      return;
    }
    try {
      const created = await api.createCustomer({
        full_name: newCustomerName.trim(),
        phone: newCustomerPhone.trim(),
        address: newCustomerAddress.trim() || null,
        identity_number: newCustomerIdNumber.trim() || null,
      });
      setCustomers([created, ...customers]);
      setSelectedCustomerId(created.id);
      setIsNewCustomerModalOpen(false);
      setNewCustomerName('');
      setNewCustomerPhone('');
      setNewCustomerAddress('');
      setNewCustomerIdNumber('');
    } catch (err) {
      console.error(err);
    }
  };

  const handleProcessSale = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!selectedVehicleId) {
      setErrorMsg('يرجى اختيار السيارة المراد بيعها وإخراجها');
      return;
    }
    if (!selectedCustomerId) {
      setErrorMsg('يرجى اختيار العميل المشتري');
      return;
    }
    const priceNum = Number(salePrice);
    if (!priceNum || priceNum <= 0) {
      setErrorMsg('يرجى إدخال سعر بيع صحيح بالدينار الجزائري (د.ج)');
      return;
    }

    try {
      setIsSubmitting(true);
      const newSale = await api.processSale({
        vehicleId: selectedVehicleId,
        customerId: selectedCustomerId,
        salePrice: priceNum,
        discount: Number(discount) || 0,
        paymentMethod,
        paymentStatus,
        notes: notes.trim() || undefined,
      });

      setIsModalOpen(false);
      // تنظيف النموذج
      setSelectedVehicleId('');
      setSelectedCustomerId('');
      setSalePrice('');
      setDiscount('0');
      setNotes('');
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err.message || 'حدث خطأ أثناء إتمام عملية البيع');
    } finally {
      setIsSubmitting(false);
    }
  };

  const availableVehicles = vehicles.filter(
    (v) => v.status === 'available' || v.status === 'reserved' || v.id === selectedVehicleId
  );

  const selectedVehicleObj = vehicles.find((v) => v.id === selectedVehicleId);

  const handleSelectVehicle = (vehicleId: string) => {
    setSelectedVehicleId(vehicleId);
    const target = vehicles.find((v) => v.id === vehicleId);
    if (target?.selling_price) {
      setSalePrice(target.selling_price.toString());
    }
    if (target?.reservation) {
      setSelectedCustomerId(target.reservation.customer_id);
      setDiscount(target.reservation.deposit_amount.toString());
      setNotes(
        `تم خصم مبلغ العربون المدفوع مسبقاً بقيمة ${target.reservation.deposit_amount} د.ج من إجمالي السعر المتفق عليه.`
      );
    }
  };

  const handleConfirmDeleteSale = async () => {
    if (!saleToDelete) return;
    try {
      setIsDeleting(true);
      setDeleteError(null);
      await api.deleteSale(saleToDelete.id);
      setIsDeleteModalOpen(false);
      setSaleToDelete(null);
      await loadAll();
    } catch (err: any) {
      setDeleteError(err.message || 'تعذر حذف أو إلغاء عملية البيع');
    } finally {
      setIsDeleting(false);
    }
  };

  // تصفية المبيعات حسب الفترة المختارة والبحث
  const periodOpts = { preset: periodPreset, customMonth, dateFrom, dateTo };
  const periodSales = sales.filter((s) => isDateInPeriod(s.sale_date, periodOpts));
  const filteredSales = periodSales.filter((s) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return (
      s.reference_number.toLowerCase().includes(q) ||
      (s.customer?.full_name && s.customer.full_name.toLowerCase().includes(q)) ||
      (s.vehicle && `${s.vehicle.brand} ${s.vehicle.model}`.toLowerCase().includes(q))
    );
  });

  // مؤشرات المبيعات للفترة المختارة + أسهم المقارنة بالشهر الماضي
  const now = new Date();
  const thisMonthKey = getMonthKey(now);
  const lastMonthKey = getMonthKey(new Date(now.getFullYear(), now.getMonth() - 1, 1));

  const thisMonthRev = sales
    .filter((s) => (s.sale_date || '').startsWith(thisMonthKey))
    .reduce((sum, s) => sum + (s.sale_price - (s.discount || 0)), 0);
  const lastMonthRev = sales
    .filter((s) => (s.sale_date || '').startsWith(lastMonthKey))
    .reduce((sum, s) => sum + (s.sale_price - (s.discount || 0)), 0);
  const salesRevTrend = calcTrend(thisMonthRev, lastMonthRev);

  const thisMonthCount = sales.filter((s) => (s.sale_date || '').startsWith(thisMonthKey)).length;
  const lastMonthCount = sales.filter((s) => (s.sale_date || '').startsWith(lastMonthKey)).length;
  const salesCountTrend = calcTrend(thisMonthCount, lastMonthCount);

  const totalPeriodNet = periodSales.reduce(
    (sum, s) => sum + (s.sale_price - (s.discount || 0)),
    0
  );
  const avgSaleValue = periodSales.length > 0 ? totalPeriodNet / periodSales.length : 0;
  const paidSalesCount = periodSales.filter((s) => s.payment_status === 'paid').length;
  const paidRate = periodSales.length > 0 ? Math.round((paidSalesCount / periodSales.length) * 100) : 0;

  // بيانات المنحنى الشهري للمبيعات (آخر 6 أشهر أو الأشهر المتوفرة)
  const monthKeys = Array.from(
    new Set([
      ...getRecentMonthKeys(6),
      ...sales.map((s) => (s.sale_date || '').slice(0, 7)).filter(Boolean),
    ])
  )
    .sort()
    .slice(-8);

  const monthlySalesChartData = monthKeys.map((mk) => {
    const mSales = sales.filter((s) => (s.sale_date || '').startsWith(mk));
    const total = mSales.reduce((sum, s) => sum + (s.sale_price - (s.discount || 0)), 0);
    return {
      month: getArabicMonthLabel(mk),
      revenue: total,
      count: mSales.length,
    };
  });

  // أعمدة المبيعات حسب الماركة في الفترة المختارة
  const brandStatsMap = periodSales.reduce<Record<string, { brand: string; total: number; count: number }>>(
    (acc, s) => {
      const b = s.vehicle?.brand || 'أخرى';
      if (!acc[b]) acc[b] = { brand: b, total: 0, count: 0 };
      acc[b].total += s.sale_price - (s.discount || 0);
      acc[b].count += 1;
      return acc;
    },
    {}
  );
  const brandChartData = Object.values(brandStatsMap)
    .sort((a, b) => b.total - a.total)
    .slice(0, 6);

  return (
    <div className="space-y-6">
      {/* شريط الإجراءات والترويسة مع ربط مباشر بالإيرادات */}
      <div className="bg-surface rounded-card border border-border p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-text-primary">سجل عمليات البيع والتسليم</h3>
          <p className="text-xs text-text-muted mt-0.5">
            تحليل تفاعلي للمبيعات، الأسهم والمنحنيات الشهرية، وإصدار وثائق التسليم الرسمية A4
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to="/revenues">
            <Button
              variant="secondary"
              size="sm"
              icon={<TrendingUp className="w-4 h-4 text-emerald-600" />}
            >
              الإيرادات المتنوعة ({formatCurrency(revenues.reduce((s, r) => s + r.amount, 0))})
            </Button>
          </Link>

          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => {
              setErrorMsg(null);
              setIsModalOpen(true);
            }}
          >
            تسجيل عملية بيع / إخراج
          </Button>
        </div>
      </div>

      {/* بطاقات المؤشرات الاحترافية مع الأسهم التفاعلية ↑ ↓ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-surface p-4 rounded-card border border-border shadow-2xs">
          <div className="flex items-center justify-between text-xs text-text-muted font-semibold">
            <span>إجمالي المبيعات (للفترة)</span>
            <span
              className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-latin font-bold ${
                salesRevTrend.direction === 'up'
                  ? 'bg-emerald-50 text-emerald-700'
                  : salesRevTrend.direction === 'down'
                  ? 'bg-rose-50 text-rose-700'
                  : 'bg-slate-100 text-slate-600'
              }`}
              title="مقارنة هذا الشهر بالشهر الماضي"
            >
              {salesRevTrend.direction === 'up' && <ArrowUpRight className="w-3.5 h-3.5" />}
              {salesRevTrend.direction === 'down' && <ArrowDownRight className="w-3.5 h-3.5" />}
              {salesRevTrend.label}
            </span>
          </div>
          <div className="text-xl font-extrabold text-navy font-latin mt-1.5">
            {formatCurrency(totalPeriodNet)}
          </div>
          <div className="text-[11px] text-text-muted mt-1">
            مؤشر السهم: مقارنة الشهر الحالي بالماضي
          </div>
        </div>

        <div className="bg-surface p-4 rounded-card border border-border shadow-2xs">
          <div className="flex items-center justify-between text-xs text-text-muted font-semibold">
            <span>السيارات المباعة</span>
            <span
              className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-latin font-bold ${
                salesCountTrend.direction === 'up'
                  ? 'bg-emerald-50 text-emerald-700'
                  : salesCountTrend.direction === 'down'
                  ? 'bg-rose-50 text-rose-700'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {salesCountTrend.direction === 'up' && <ArrowUpRight className="w-3.5 h-3.5" />}
              {salesCountTrend.direction === 'down' && <ArrowDownRight className="w-3.5 h-3.5" />}
              {salesCountTrend.label}
            </span>
          </div>
          <div className="text-xl font-extrabold text-primary font-latin mt-1.5">
            {periodSales.length} <span className="text-xs font-sans font-bold">سيارة</span>
          </div>
          <div className="text-[11px] text-text-muted mt-1">
            هذا الشهر: <strong className="font-latin">{thisMonthCount}</strong> سيارة
          </div>
        </div>

        <div className="bg-surface p-4 rounded-card border border-border shadow-2xs">
          <div className="flex items-center justify-between text-xs text-text-muted font-semibold">
            <span>متوسط قيمة البيعة</span>
            <Award className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-xl font-extrabold text-text-primary font-latin mt-1.5">
            {formatCurrency(avgSaleValue)}
          </div>
          <div className="text-[11px] text-text-muted mt-1">معدل سعر السيارة المباعة</div>
        </div>

        <div className="bg-surface p-4 rounded-card border border-border shadow-2xs">
          <div className="flex items-center justify-between text-xs text-text-muted font-semibold">
            <span>نسبة العقود المدفوعة</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-extrabold text-emerald-700 font-latin mt-1.5">
            {paidRate}%
          </div>
          <div className="text-[11px] text-text-muted mt-1">
            {paidSalesCount} من {periodSales.length} عقد مسدد بالكامل
          </div>
        </div>
      </div>

      {/* الرسوم البيانية التفاعلية (منحنى المبيعات الشهرية + أعمدة الماركات) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* منحنى تطور المبيعات الشهرية */}
        <div className="lg:col-span-7 bg-surface rounded-card border border-border p-4 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h4 className="text-xs font-extrabold text-navy flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-primary" />
                <span>منحنى تطور المبيعات الشهرية (د.ج)</span>
              </h4>
              <p className="text-[11px] text-text-muted">تتبع نمو المبيعات عبر الأشهر</p>
            </div>
          </div>

          <div className="h-56 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlySalesChartData} margin={{ top: 10, right: 15, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="salesRevGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1D4ED8" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#1D4ED8" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#64748B' }} />
                <YAxis tickFormatter={formatMillionsCompact} tick={{ fontSize: 10, fill: '#64748B' }} width={58} />
                <Tooltip
                  formatter={(value: any) => [formatCurrency(Number(value)), 'صافي المبيعات']}
                  contentStyle={{ borderRadius: '10px', fontSize: '12px', direction: 'rtl' }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#1D4ED8"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#salesRevGrad)"
                  dot={{ r: 4, fill: '#1D4ED8', strokeWidth: 2, stroke: '#fff' }}
                  activeDot={{ r: 6 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* أعمدة المبيعات حسب الماركة */}
        <div className="lg:col-span-5 bg-surface rounded-card border border-border p-4 shadow-2xs">
          <div className="mb-3">
            <h4 className="text-xs font-extrabold text-navy flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4 text-emerald-600" />
              <span>أعمدة المبيعات حسب الماركة</span>
            </h4>
            <p className="text-[11px] text-text-muted">أكثر الماركات مبيعاً في الفترة المحددة</p>
          </div>

          {brandChartData.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-text-muted">
              لا توجد بيانات مبيعات لعرض الأعمدة
            </div>
          ) : (
            <div className="h-56 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={brandChartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="brand" tick={{ fontSize: 10, fill: '#64748B' }} />
                  <YAxis tickFormatter={formatMillionsCompact} tick={{ fontSize: 10, fill: '#64748B' }} width={55} />
                  <Tooltip
                    formatter={(value: any) => [formatCurrency(Number(value)), 'قيمة المبيعات']}
                    contentStyle={{ borderRadius: '10px', fontSize: '12px', direction: 'rtl' }}
                  />
                  <Bar dataKey="total" fill="#059669" radius={[6, 6, 0, 0]} maxBarSize={38} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* شريط اختيار الفترة الزمنية والبحث */}
      <div className="bg-surface rounded-card border border-border p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: 'كل الفترات' },
            { id: 'this_month', label: 'هذا الشهر' },
            { id: 'last_month', label: 'الشهر الماضي' },
            { id: 'last_3_months', label: 'آخر 3 أشهر' },
            { id: 'last_6_months', label: 'آخر 6 أشهر' },
            { id: 'this_year', label: 'هذه السنة' },
            { id: 'custom_month', label: 'تحديد شهر' },
            { id: 'custom_range', label: 'فترة مخصصة' },
          ].map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriodPreset(p.id as PeriodPreset)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                periodPreset === p.id
                  ? 'bg-navy text-white border-navy shadow-2xs'
                  : 'bg-page text-text-secondary border-border hover:bg-white'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-text-muted absolute right-3.5 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث برقم الوثيقة، اسم العميل، أو السيارة..."
              className="w-full rounded-[8px] border border-border bg-page pr-10 pl-3 py-2 text-xs focus:bg-white focus:border-primary focus:outline-none"
            />
          </div>

          {periodPreset === 'custom_month' && (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-text-muted">اختر الشهر:</span>
              <input
                type="month"
                value={customMonth}
                onChange={(e) => setCustomMonth(e.target.value)}
                className="rounded-[8px] border border-border bg-page px-3 py-1.5 text-xs font-latin"
              />
            </div>
          )}

          {periodPreset === 'custom_range' && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-text-muted">من:</span>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="rounded-[8px] border border-border bg-page px-2.5 py-1.5 text-xs font-latin"
              />
              <span className="text-text-muted">إلى:</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="rounded-[8px] border border-border bg-page px-2.5 py-1.5 text-xs font-latin"
              />
            </div>
          )}
        </div>
      </div>

      {/* جدول المبيعات */}
      <div className="bg-surface rounded-card border border-border overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-8 text-center text-xs text-text-muted">جاري تحميل سجل المبيعات...</div>
        ) : filteredSales.length === 0 ? (
          <div className="p-12 text-center">
            <Receipt className="w-12 h-12 text-text-muted mx-auto mb-3 opacity-40" />
            <h4 className="text-sm font-bold text-text-primary">لا توجد عمليات بيع مطابقة لهذه الفترة</h4>
            <p className="text-xs text-text-muted mt-1">
              جرب تغيير الفترة الزمنية أو قم بتسجيل عملية بيع جديدة.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-page border-b border-border text-text-secondary font-semibold">
                <tr>
                  <th className="px-4 py-3">رقم الوثيقة المرجعي</th>
                  <th className="px-4 py-3">السيارة المباعة</th>
                  <th className="px-4 py-3">العميل / المشتري</th>
                  <th className="px-4 py-3">تاريخ البيع</th>
                  <th className="px-4 py-3">سعر البيع الصافي (د.ج)</th>
                  <th className="px-4 py-3">طريقة وحالة الدفع</th>
                  <th className="px-4 py-3 text-center">وثيقة التسليم</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-divider">
                {filteredSales.map((sale) => {
                  const netPrice = sale.sale_price - (sale.discount || 0);
                  const linkedExtraRev = revenues
                    .filter((r) => r.sale_id === sale.id)
                    .reduce((sum, r) => sum + r.amount, 0);
                  const linkedLoss = losses
                    .filter((l) => l.sale_id === sale.id || l.vehicle_id === sale.vehicle_id)
                    .reduce((sum, l) => sum + l.amount, 0);
                  const vin = sale.vehicle?.identifiers?.find((i) => i.identifier_type === 'vin')?.identifier_value;

                  return (
                    <tr key={sale.id} className="hover:bg-page/50 transition-colors">
                      {/* رقم الوثيقة */}
                      <td className="px-4 py-3 font-latin font-bold text-primary text-xs">
                        {sale.reference_number}
                      </td>

                      {/* السيارة المباعة */}
                      <td className="px-4 py-3">
                        {sale.vehicle ? (
                          <div>
                            <div className="font-bold text-text-primary text-xs">
                              {sale.vehicle.brand} {sale.vehicle.model}
                            </div>
                            <div className="text-[11px] text-text-muted font-latin mt-0.5">
                              VIN: {vin || '—'}
                            </div>
                          </div>
                        ) : (
                          <span className="text-text-muted">—</span>
                        )}
                      </td>

                      {/* المشتري */}
                      <td className="px-4 py-3">
                        <div className="font-semibold text-text-primary">
                          {sale.customer ? sale.customer.full_name : 'عميل غير محدد'}
                        </div>
                        {sale.customer && (
                          <div className="text-[11px] text-text-muted font-latin mt-0.5">
                            {sale.customer.phone}
                          </div>
                        )}
                      </td>

                      {/* تاريخ البيع */}
                      <td className="px-4 py-3 text-text-secondary">
                        {formatDate(sale.sale_date)}
                      </td>

                      {/* السعر الصافي بالدينار الجزائري */}
                      <td className="px-4 py-3 font-latin font-bold text-text-primary">
                        {formatCurrency(netPrice)}
                        {sale.discount > 0 && (
                          <div className="text-[10px] text-text-muted">
                            (تخفيض: {formatCurrency(sale.discount)})
                          </div>
                        )}
                        {linkedExtraRev > 0 && (
                          <div className="text-[10px] text-emerald-700 font-bold mt-0.5">
                            + {formatCurrency(linkedExtraRev)} إيراد إضافي
                          </div>
                        )}
                        {linkedLoss > 0 && (
                          <div className="text-[10px] text-rose-700 font-bold mt-0.5">
                            - {formatCurrency(linkedLoss)} خسارة
                          </div>
                        )}
                      </td>

                      {/* الدفع */}
                      <td className="px-4 py-3">
                        <div className="space-y-1">
                          <PaymentStatusBadge status={sale.payment_status} />
                          {sale.payment_method && (
                            <div className="text-[10px] text-text-muted">
                              {PAYMENT_METHOD_LABELS[sale.payment_method]}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* الإجراءات: طباعة الوثيقة وحذف/إلغاء البيع */}
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-2">
                          <Link
                            to={`/revenues?saleId=${sale.id}`}
                            className="px-2 py-1 rounded-[6px] border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-[11px] transition-colors"
                            title="إضافة إيراد إضافي مرتبط بعملية البيع هذه"
                          >
                            + إيراد
                          </Link>

                          <Link
                            to={`/revenues?lossSaleId=${sale.id}`}
                            className="px-2 py-1 rounded-[6px] border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 font-bold text-[11px] transition-colors"
                            title="تسجيل خسارة مرتبطة بعملية البيع هذه"
                          >
                            + خسارة
                          </Link>

                          <Link to={`/sales/${sale.id}/delivery-document`}>
                            <Button
                              size="sm"
                              variant="secondary"
                              className="text-xs py-1 h-7"
                              icon={<Printer className="w-3.5 h-3.5" />}
                            >
                              وثيقة التسليم PDF
                            </Button>
                          </Link>

                          <button
                            onClick={() => {
                              setSaleToDelete(sale);
                              setDeleteError(null);
                              setIsDeleteModalOpen(true);
                            }}
                            className="p-1.5 rounded-[6px] border border-border text-text-secondary hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition-colors"
                            title="إلغاء وحذف عملية البيع (إعادة السيارة فوراً للمخزون)"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* نافذة تسجيل عملية بيع وإخراج سيارة */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="تسجيل عملية بيع وإخراج سيارة من المخزون"
        description="ربط السيارة المتاحة بالمشتري، وتوثيق السعر بالدينار الجزائري، وإصدار وثيقة التسليم الرسمية"
        maxWidth="2xl"
      >
        <form onSubmit={handleProcessSale} className="space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-[8px] bg-status-dangerBg border border-red-200 text-status-danger text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* اختيار السيارة */}
          <div>
            <Select
              label="السيارة المراد بيعها (من المخزون المتاح أو المحجوز)"
              isRequired
              value={selectedVehicleId}
              onChange={(e) => handleSelectVehicle(e.target.value)}
              options={availableVehicles.map((v) => {
                const vin = v.identifiers?.find((i) => i.identifier_type === 'vin')?.identifier_value;
                const reservedTag = v.status === 'reserved' ? ' [محجوزة بعربون]' : '';
                return {
                  value: v.id,
                  label: `${v.brand} ${v.model} (${v.manufacture_year || '—'}) - ${v.color || ''}${reservedTag} [VIN: ${vin || '—'}]`,
                };
              })}
              placeholder="— حدد السيارة من القائمة —"
            />

            {selectedVehicleObj?.status === 'reserved' && selectedVehicleObj.reservation && (
              <div className="mt-2 p-2.5 bg-amber-50 border border-amber-300 rounded text-xs text-amber-900 flex items-center justify-between">
                <span>
                  هذه السيارة محجوزة مسبقاً بعربون قدره:{' '}
                  <strong className="font-latin">
                    {formatCurrency(selectedVehicleObj.reservation.deposit_amount)}
                  </strong>
                </span>
                <span className="text-[11px] text-amber-700">تم احتساب العربون كخصم تلقائياً</span>
              </div>
            )}
          </div>

          {/* اختيار المشتري مع زر إضافة عميل جديد */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-text-secondary">
                العميل المشتري <span className="text-status-danger">*</span>
              </label>
              <button
                type="button"
                onClick={() => setIsNewCustomerModalOpen(true)}
                className="text-xs font-semibold text-primary hover:text-primary-hover flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                إضافة عميل جديد
              </button>
            </div>
            <select
              value={selectedCustomerId}
              onChange={(e) => setSelectedCustomerId(e.target.value)}
              aria-label="العميل المشتري"
              className="w-full rounded-[8px] border border-border bg-white px-3.5 py-2 text-xs text-text-primary focus:border-primary focus:outline-none"
            >
              <option value="">— اختر العميل المشتري —</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name} ({c.phone})
                </option>
              ))}
            </select>
          </div>

          {/* السعر والتخفيض بالدينار الجزائري */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="سعر البيع المتفق عليه"
              isRequired
              type="number"
              dir="ltr"
              placeholder="مثال: 6200000"
              suffixElement="د.ج"
              value={salePrice}
              onChange={(e) => setSalePrice(e.target.value)}
            />
            <Input
              label="قيمة التخفيض إن وجد"
              type="number"
              dir="ltr"
              placeholder="0"
              suffixElement="د.ج"
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
            />
          </div>

          {/* طريقة وحالة الدفع */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="طريقة الدفع"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as any)}
              options={[
                { value: 'cash', label: 'نقداً (Espèces)' },
                { value: 'bank_transfer', label: 'تحويل بنكي (Virement)' },
                { value: 'cheque', label: 'شيك بنكي (Chèque)' },
                { value: 'other', label: 'طريقة أخرى' },
              ]}
            />
            <Select
              label="حالة استلام المبلغ"
              value={paymentStatus}
              onChange={(e) => setPaymentStatus(e.target.value as any)}
              options={[
                { value: 'paid', label: 'مدفوع بالكامل' },
                { value: 'partial', label: 'مدفوع جزئياً' },
                { value: 'unpaid', label: 'غير مدفوع (مؤجل)' },
              ]}
            />
          </div>

          {/* ملاحظات التسليم */}
          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-1">
              شروط وملاحظات التسليم
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="ملاحظات حول وثائق السيارة، عدد المفاتيح المسلمة..."
              className="w-full rounded-[8px] border border-border bg-white p-2.5 text-xs text-text-primary focus:border-primary focus:outline-none"
            />
          </div>

          {/* تنبيه أمان المعاملة */}
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-[8px] text-[11px] text-blue-800">
            <strong>تنبيه:</strong> عند تأكيد عملية البيع، سيتم تلقائياً تحديث حالة السيارة في المخزون إلى
            <strong> «مباعة / مخرجة» </strong> لمنع بيعها مرة أخرى، وسيتم توليد رقم مرجعي فريد لوثيقة التسليم.
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-divider">
            <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting}>
              تأكيد البيع وتوليد وثيقة التسليم
            </Button>
          </div>
        </form>
      </Modal>

      {/* نافذة إنشاء عميل جديد من داخل نافذة البيع */}
      <Modal
        isOpen={isNewCustomerModalOpen}
        onClose={() => setIsNewCustomerModalOpen(false)}
        title="إضافة عميل جديد سريع"
        description="تسجيل بيانات المشتري الأساسية لإتمام عملية البيع"
        maxWidth="md"
      >
        <form onSubmit={handleCreateCustomerInline} className="space-y-3">
          <Input
            label="اسم العميل الكامل"
            isRequired
            placeholder="مثال: يونس بلقاسم"
            value={newCustomerName}
            onChange={(e) => setNewCustomerName(e.target.value)}
          />
          <Input
            label="رقم الهاتف الأساسي"
            isRequired
            dir="ltr"
            placeholder="مثال: 0550123456"
            value={newCustomerPhone}
            onChange={(e) => setNewCustomerPhone(e.target.value)}
          />
          <Input
            label="العنوان / البلدية / الولاية"
            placeholder="الجزائر العاصمة..."
            value={newCustomerAddress}
            onChange={(e) => setNewCustomerAddress(e.target.value)}
          />
          <Input
            label="رقم بطاقة التعريف الوطنية (اختياري)"
            dir="ltr"
            placeholder="رقم الهوية الوطنية..."
            value={newCustomerIdNumber}
            onChange={(e) => setNewCustomerIdNumber(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-3">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setIsNewCustomerModalOpen(false)}
            >
              إلغاء
            </Button>
            <Button type="submit" variant="primary" size="sm">
              إضافة العميل
            </Button>
          </div>
        </form>
      </Modal>

      {/* نافذة تأكيد إلغاء وحذف عملية البيع */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setSaleToDelete(null);
        }}
        title="تأكيد إلغاء وحذف عملية البيع"
        maxWidth="md"
      >
        <div className="space-y-4">
          {deleteError && (
            <div className="p-3 rounded-[8px] bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{deleteError}</span>
            </div>
          )}

          <p className="text-xs lg:text-sm text-text-secondary leading-relaxed">
            هل أنت متأكد من رغبتك في إلغاء وحذف عملية البيع رقم{' '}
            <strong className="text-primary font-latin font-bold">{saleToDelete?.reference_number}</strong>
            {saleToDelete?.vehicle && (
              <>
                {' '}الخاصة بالسيارة{' '}
                <strong className="text-text-primary">
                  {saleToDelete.vehicle.brand} {saleToDelete.vehicle.model}
                </strong>
              </>
            )}
            ؟
          </p>

          <div className="p-3 rounded-[8px] bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-800 leading-normal">
            ✓ تنبيه هام: عند تأكيد الإلغاء، سيتم <strong>إعادة السيارة تلقائياً إلى حالة [متاحة في المخزون]</strong> لتتمكن من إعادة بيعها أو تعديل بياناتها.
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-divider">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setIsDeleteModalOpen(false);
                setSaleToDelete(null);
              }}
            >
              تراجع
            </Button>
            <Button
              type="button"
              variant="danger"
              isLoading={isDeleting}
              onClick={handleConfirmDeleteSale}
            >
              تأكيد إلغاء البيع والحذف
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

