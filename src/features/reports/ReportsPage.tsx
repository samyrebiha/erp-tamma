import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Download,
  DollarSign,
  TrendingUp,
  TrendingDown,
  AlertCircle,
  Sparkles,
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  BarChart3,
  PieChart as PieChartIcon,
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
} from 'recharts';
import { api } from '../../lib/api';
import {
  Vehicle,
  Sale,
  RevenueRecord,
  LossRecord,
  ShowroomExpense,
  WorkerTransaction,
  RentalContract,
} from '../../types';
import { formatCurrency, formatDate } from '../../lib/utils';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { REVENUE_CATEGORIES, LOSS_CATEGORIES } from '../revenues/RevenuesPage';
import {
  PeriodPreset,
  isDateInPeriod,
  getRecentMonthKeys,
  getArabicMonthLabel,
  getMonthKey,
  calcTrend,
  formatMillionsCompact,
} from '../../lib/analytics';

export const ReportsPage: React.FC = () => {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [revenues, setRevenues] = useState<RevenueRecord[]>([]);
  const [losses, setLosses] = useState<LossRecord[]>([]);
  const [showroomExpenses, setShowroomExpenses] = useState<ShowroomExpense[]>([]);
  const [workerTxs, setWorkerTxs] = useState<WorkerTransaction[]>([]);
  const [rentals, setRentals] = useState<RentalContract[]>([]);

  // فلاتر الفترة الزمنية المرنة
  const [periodPreset, setPeriodPreset] = useState<PeriodPreset>('all');
  const [customMonth, setCustomMonth] = useState<string>(getMonthKey());
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [v, s, rev, lossData, sExp, wTxs, rData] = await Promise.all([
        api.getVehicles(),
        api.getSales(),
        api.getRevenues(),
        api.getLosses(),
        api.getShowroomExpenses(),
        api.getWorkerTransactions(),
        api.getRentals(),
      ]);
      setVehicles(v);
      setSales(s);
      setRevenues(rev);
      setLosses(lossData);
      setShowroomExpenses(sExp);
      setWorkerTxs(wTxs);
      setRentals(rData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const periodOpts = { preset: periodPreset, customMonth, dateFrom, dateTo };

  const filteredSales = sales.filter((s) => isDateInPeriod(s.sale_date, periodOpts));
  const filteredRevenues = revenues.filter((r) => isDateInPeriod(r.revenue_date, periodOpts));
  const filteredLosses = losses.filter((l) => isDateInPeriod(l.loss_date, periodOpts));
  const filteredShowroomExp = showroomExpenses.filter((e) =>
    isDateInPeriod(e.expense_date, periodOpts)
  );
  const filteredWorkerTxs = workerTxs.filter((t) =>
    isDateInPeriod(t.transaction_date, periodOpts)
  );
  const filteredRentals = rentals.filter(
    (r) => r.status !== 'cancelled' && isDateInPeriod(r.start_date, periodOpts)
  );

  const availableVehicles = vehicles.filter((v) => v.status === 'available');

  // حساب الهامش الأولي للسيارات المباعة + الإيرادات الإضافية المربوطة - الخسائر المربوطة بكل بيع/سيارة
  const salesWithMargin = filteredSales.map((sale) => {
    const v = vehicles.find((item) => item.id === sale.vehicle_id);
    const netSale = sale.sale_price - (sale.discount || 0);
    const linkedExtraRev = revenues
      .filter((r) => r.sale_id === sale.id)
      .reduce((sum, r) => sum + r.amount, 0);
    const linkedLoss = losses
      .filter((l) => l.sale_id === sale.id || l.vehicle_id === sale.vehicle_id)
      .reduce((sum, l) => sum + l.amount, 0);
    const purchaseCost = (v?.purchase_price || 0) + (v?.extra_costs || 0);
    const initialMargin = v?.purchase_price
      ? netSale + linkedExtraRev - purchaseCost - linkedLoss
      : null;

    return {
      sale,
      vehicle: v,
      netSale,
      linkedExtraRev,
      linkedLoss,
      purchasePrice: v?.purchase_price || null,
      extraCosts: v?.extra_costs || 0,
      totalCost: purchaseCost,
      initialMargin,
    };
  });

  // الإيرادات والخسائر المستقلة غير المربوطة بعقد بيع (لتفادي الازدواجية في الصافي)
  const standaloneRevenues = filteredRevenues.filter((r) => !r.sale_id);
  const soldVehicleIdsSet = new Set(filteredSales.map((s) => s.vehicle_id));
  const soldIdsSet = new Set(filteredSales.map((s) => s.id));
  const standaloneLosses = filteredLosses.filter(
    (l) =>
      !(l.sale_id && soldIdsSet.has(l.sale_id)) &&
      !(l.vehicle_id && soldVehicleIdsSet.has(l.vehicle_id))
  );

  const totalAllMiscRevenues = filteredRevenues.reduce((sum, r) => sum + r.amount, 0);
  const totalAllLosses = filteredLosses.reduce((sum, l) => sum + l.amount, 0);
  const totalStandaloneRevenues = standaloneRevenues.reduce((sum, r) => sum + r.amount, 0);
  const totalStandaloneLosses = standaloneLosses.reduce((sum, l) => sum + l.amount, 0);
  const totalRentalsRevenue = filteredRentals.reduce((sum, r) => sum + r.total_amount, 0);

  const totalSalesRevenue = filteredSales.reduce(
    (sum, s) => sum + (s.sale_price - (s.discount || 0)),
    0
  );

  const totalSalesMargins = salesWithMargin.reduce(
    (sum, item) => sum + (item.initialMargin || 0),
    0
  );

  const totalGrossEarnings =
    totalSalesMargins + totalStandaloneRevenues + totalRentalsRevenue - totalStandaloneLosses;

  const totalShowroomExpAmount = filteredShowroomExp.reduce((sum, e) => sum + e.amount, 0);
  const totalWorkersPayoutAmount = filteredWorkerTxs.reduce((sum, t) => sum + t.amount, 0);
  const totalOperatingOutflow = totalShowroomExpAmount + totalWorkersPayoutAmount;

  const estimatedNetProfit = totalGrossEarnings - totalOperatingOutflow;

  const totalCurrentStockValue = availableVehicles.reduce(
    (sum, v) => sum + (v.purchase_price || 0) + (v.extra_costs || 0),
    0
  );

  // حساب بيانات المنحنيات والأعمدة الشهرية (آخر 6 أشهر + أي أشهر لها بيانات)
  const allMonthKeys = Array.from(
    new Set([
      ...getRecentMonthKeys(6),
      ...sales.map((s) => (s.sale_date || '').slice(0, 7)).filter(Boolean),
      ...revenues.map((r) => (r.revenue_date || '').slice(0, 7)).filter(Boolean),
      ...losses.map((l) => (l.loss_date || '').slice(0, 7)).filter(Boolean),
      ...showroomExpenses.map((e) => (e.expense_date || '').slice(0, 7)).filter(Boolean),
    ])
  )
    .sort()
    .slice(-9);

  const monthlyChartData = allMonthKeys.map((mk) => {
    const mSales = sales.filter((s) => (s.sale_date || '').startsWith(mk));
    const mSalesRev = mSales.reduce((sum, s) => sum + (s.sale_price - (s.discount || 0)), 0);
    const mSalesMargin = mSales.reduce((sum, s) => {
      const v = vehicles.find((item) => item.id === s.vehicle_id);
      if (!v?.purchase_price) return sum;
      return sum + (s.sale_price - (s.discount || 0)) - ((v.purchase_price || 0) + (v.extra_costs || 0));
    }, 0);
    const mMiscRev = revenues
      .filter((r) => (r.revenue_date || '').startsWith(mk))
      .reduce((sum, r) => sum + r.amount, 0);
    const mRentals = rentals
      .filter((r) => r.status !== 'cancelled' && (r.start_date || '').startsWith(mk))
      .reduce((sum, r) => sum + r.total_amount, 0);
    const mLosses = losses
      .filter((l) => (l.loss_date || '').startsWith(mk))
      .reduce((sum, l) => sum + l.amount, 0);
    const mExpenses =
      showroomExpenses
        .filter((e) => (e.expense_date || '').startsWith(mk))
        .reduce((sum, e) => sum + e.amount, 0) +
      workerTxs
        .filter((t) => (t.transaction_date || '').startsWith(mk))
        .reduce((sum, t) => sum + t.amount, 0);

    const mTotalOutflow = mExpenses + mLosses;
    const mNetProfit = mSalesMargin + mMiscRev + mRentals - mTotalOutflow;

    return {
      monthKey: mk,
      month: getArabicMonthLabel(mk),
      salesRevenue: mSalesRev,
      extraAndRentals: mMiscRev + mRentals,
      outflow: mTotalOutflow,
      netProfit: mNetProfit,
      salesCount: mSales.length,
    };
  });

  // أسهم المقارنة بين الشهر الحالي والشهر الماضي
  const curMonthStats = monthlyChartData[monthlyChartData.length - 1];
  const prevMonthStats = monthlyChartData[monthlyChartData.length - 2];
  const salesTrend = calcTrend(curMonthStats?.salesRevenue || 0, prevMonthStats?.salesRevenue || 0);
  const netTrend = calcTrend(curMonthStats?.netProfit || 0, prevMonthStats?.netProfit || 0);
  const outflowTrend = calcTrend(curMonthStats?.outflow || 0, prevMonthStats?.outflow || 0);

  // بيانات توزيع التدفقات للأعمدة المقارنة في الفترة المحددة
  const breakdownBarsData = [
    { name: 'هامش المبيعات', value: Math.max(0, totalSalesMargins), color: '#1D4ED8' },
    { name: 'إيرادات متنوعة', value: totalAllMiscRevenues, color: '#059669' },
    { name: 'عائدات الكراء', value: totalRentalsRevenue, color: '#7C3AED' },
    { name: 'مصاريف المعرض', value: totalShowroomExpAmount, color: '#D97706' },
    { name: 'العمال والسلاك', value: totalWorkersPayoutAmount, color: '#EA580C' },
    { name: 'الخسائر', value: totalAllLosses, color: '#DC2626' },
  ];

  // تصدير شامل إلى CSV
  const exportToCSV = () => {
    const headers = [
      'النوع',
      'رقم الوثيقة',
      'التاريخ',
      'البيان / السيارة',
      'الطرف / المشتري',
      'المبلغ الصافي (د.ج)',
      'التكلفة والخسائر (د.ج)',
      'الربح / العائد الصافي (د.ج)',
    ];

    const salesRows = salesWithMargin.map((item) => [
      'بيع سيارة',
      item.sale.reference_number,
      item.sale.sale_date,
      item.vehicle ? `${item.vehicle.brand} ${item.vehicle.model}` : '—',
      item.sale.customer ? item.sale.customer.full_name : '—',
      item.netSale + item.linkedExtraRev,
      item.totalCost + item.linkedLoss,
      item.initialMargin !== null ? item.initialMargin : 'غير مكتمل',
    ]);

    const revRows = standaloneRevenues.map((r) => [
      REVENUE_CATEGORIES[r.category]?.label || 'إيراد متنوع',
      r.reference_number,
      r.revenue_date,
      r.title,
      r.payer_name || '—',
      r.amount,
      0,
      r.amount,
    ]);

    const lossRows = standaloneLosses.map((l) => [
      LOSS_CATEGORIES[l.category]?.label || 'خسارة',
      l.reference_number,
      l.loss_date,
      l.title,
      l.vehicle ? `${l.vehicle.brand} ${l.vehicle.model}` : '—',
      0,
      l.amount,
      -l.amount,
    ]);

    const csvContent =
      '\uFEFF' +
      [
        headers.join(','),
        ...[...salesRows, ...revRows, ...lossRows].map((row) =>
          row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
        ),
      ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `hassouna_auto_financial_report_${new Date().toISOString().split('T')[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return <div className="p-8 text-center text-xs text-text-muted">جاري تحميل التقارير والرسوم البيانية...</div>;
  }

  return (
    <div className="space-y-6">
      {/* شريط العنوان والفلاتر الزمنية المرنة */}
      <div className="bg-surface rounded-card border border-border p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-text-primary">
              لوحة التقارير المالية والمنحنيات التحليلية
            </h3>
            <p className="text-xs text-text-muted mt-0.5">
              تحليل الأرباح، المبيعات، الإيرادات، الخسائر والمصاريف بالأسهم والمنحنيات والأعمدة الشهرية
            </p>
          </div>

          <Button
            variant="secondary"
            size="sm"
            icon={<Download className="w-4 h-4" />}
            onClick={exportToCSV}
          >
            تصدير التقرير الشامل CSV
          </Button>
        </div>

        {/* أزرار اختيار الفترة */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-divider">
          {[
            { id: 'all', label: 'كل الفترات' },
            { id: 'this_month', label: 'هذا الشهر' },
            { id: 'last_month', label: 'الشهر الماضي' },
            { id: 'last_3_months', label: 'آخر 3 أشهر' },
            { id: 'last_6_months', label: 'آخر 6 أشهر' },
            { id: 'this_year', label: 'هذه السنة' },
            { id: 'custom_month', label: 'تحديد شهر' },
            { id: 'custom_range', label: 'فترة من - إلى' },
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

          {periodPreset === 'custom_month' && (
            <input
              type="month"
              value={customMonth}
              onChange={(e) => setCustomMonth(e.target.value)}
              aria-label="تحديد شهر"
              className="rounded-[8px] border border-border bg-white px-3 py-1 text-xs font-latin mr-2"
            />
          )}

          {periodPreset === 'custom_range' && (
            <div className="flex items-center gap-2 text-xs mr-2">
              <span className="text-text-muted">من:</span>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="rounded-[8px] border border-border bg-white px-2.5 py-1 text-xs font-latin"
              />
              <span className="text-text-muted">إلى:</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="rounded-[8px] border border-border bg-white px-2.5 py-1 text-xs font-latin"
              />
            </div>
          )}
        </div>
      </div>

      {/* بطاقات المؤشرات الرئيسية مع الأسهم التفاعلية ↑ ↓ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface p-4 rounded-card border border-border shadow-2xs">
          <div className="flex items-center justify-between text-xs text-text-muted font-semibold">
            <span>إجمالي مداخيل المبيعات</span>
            <span
              className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-latin font-bold ${
                salesTrend.direction === 'up'
                  ? 'bg-emerald-50 text-emerald-700'
                  : salesTrend.direction === 'down'
                  ? 'bg-rose-50 text-rose-700'
                  : 'bg-slate-100 text-slate-600'
              }`}
              title="نمو الشهر الحالي مقارنة بالشهر الماضي"
            >
              {salesTrend.direction === 'up' && <ArrowUpRight className="w-3.5 h-3.5" />}
              {salesTrend.direction === 'down' && <ArrowDownRight className="w-3.5 h-3.5" />}
              {salesTrend.label}
            </span>
          </div>
          <div className="text-xl font-extrabold text-navy font-latin mt-1.5">
            {formatCurrency(totalSalesRevenue)}
          </div>
          <div className="text-[11px] text-text-muted mt-1">
            {filteredSales.length} سيارة مباعة • هامشها: <strong className="font-latin text-emerald-700">{formatCurrency(totalSalesMargins)}</strong>
          </div>
        </div>

        <div className="bg-surface p-4 rounded-card border border-border shadow-2xs">
          <div className="flex items-center justify-between text-xs text-text-muted font-semibold">
            <span>الإيرادات المتنوعة والكراء</span>
            <Sparkles className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-extrabold text-emerald-700 font-latin mt-1.5">
            {formatCurrency(totalAllMiscRevenues + totalRentalsRevenue)}
          </div>
          <div className="text-[11px] text-text-muted mt-1">
            عشوائية وعمولات: <strong className="font-latin">{formatCurrency(totalAllMiscRevenues)}</strong>
          </div>
        </div>

        <div className="bg-surface p-4 rounded-card border border-border shadow-2xs">
          <div className="flex items-center justify-between text-xs text-text-muted font-semibold">
            <span>المصاريف التشغيلية والخسائر</span>
            <span
              className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-latin font-bold ${
                outflowTrend.direction === 'down'
                  ? 'bg-emerald-50 text-emerald-700'
                  : outflowTrend.direction === 'up'
                  ? 'bg-rose-50 text-rose-700'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {outflowTrend.direction === 'up' && <ArrowUpRight className="w-3.5 h-3.5" />}
              {outflowTrend.direction === 'down' && <ArrowDownRight className="w-3.5 h-3.5" />}
              {outflowTrend.label}
            </span>
          </div>
          <div className="text-xl font-extrabold text-rose-700 font-latin mt-1.5">
            {formatCurrency(totalOperatingOutflow + totalAllLosses)}
          </div>
          <div className="text-[11px] text-text-muted mt-1">
            مصاريف وعمال: {formatCurrency(totalOperatingOutflow)} • خسائر: {formatCurrency(totalAllLosses)}
          </div>
        </div>

        <div className="bg-surface p-4 rounded-card border border-emerald-200 bg-gradient-to-br from-emerald-50/40 to-white shadow-2xs">
          <div className="flex items-center justify-between text-xs text-emerald-950 font-bold">
            <span>الصافي التشغيلي التقديري</span>
            <span
              className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-latin font-bold ${
                netTrend.direction === 'up'
                  ? 'bg-emerald-100 text-emerald-800'
                  : netTrend.direction === 'down'
                  ? 'bg-rose-100 text-rose-800'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              {netTrend.direction === 'up' && <ArrowUpRight className="w-3.5 h-3.5" />}
              {netTrend.direction === 'down' && <ArrowDownRight className="w-3.5 h-3.5" />}
              {netTrend.label}
            </span>
          </div>
          <div
            className={`text-xl font-black font-latin mt-1.5 ${
              estimatedNetProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
            }`}
          >
            {formatCurrency(estimatedNetProfit)}
          </div>
          <div className="text-[11px] text-text-muted mt-1">
            قيمة المخزون المتاح: <strong className="font-latin">{formatCurrency(totalCurrentStockValue)}</strong>
          </div>
        </div>
      </div>

      {/* ====================================================================
          الرسوم البيانية المتقدمة: المنحنيات والأعمدة لكل شهر
         ==================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 1. المنحنى المركب: المبيعات مقابل المصاريف والخسائر ومنحنى الصافي الشهري */}
        <div className="lg:col-span-7 bg-surface rounded-card border border-border p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h4 className="text-xs sm:text-sm font-extrabold text-navy flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-primary" />
                <span>منحنى الأداء المالي الشهري (المداخيل مقابل المصاريف والصافي)</span>
              </h4>
              <p className="text-[11px] text-text-muted">
                مقارنة حركة المعرض شهراً بشهر لمتابعة اتجاه النمو والربحية
              </p>
            </div>
          </div>

          <div className="h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={monthlyChartData} margin={{ top: 10, right: 15, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="repSalesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1D4ED8" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#1D4ED8" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#64748B' }} />
                <YAxis tickFormatter={formatMillionsCompact} tick={{ fontSize: 10, fill: '#64748B' }} width={60} />
                <Tooltip
                  formatter={(value: any, name: any) => [
                    formatCurrency(Number(value)),
                    name === 'salesRevenue'
                      ? 'مداخيل المبيعات'
                      : name === 'outflow'
                      ? 'المصاريف والخسائر'
                      : 'الصافي الشهري',
                  ]}
                  contentStyle={{ borderRadius: '10px', fontSize: '12px', direction: 'rtl' }}
                />
                <Legend
                  formatter={(val) =>
                    val === 'salesRevenue'
                      ? 'مداخيل المبيعات'
                      : val === 'outflow'
                      ? 'المصاريف والخسائر'
                      : 'الصافي الشهري'
                  }
                  wrapperStyle={{ fontSize: '11px' }}
                />
                <Area
                  type="monotone"
                  dataKey="salesRevenue"
                  stroke="#1D4ED8"
                  strokeWidth={2.5}
                  fill="url(#repSalesGrad)"
                />
                <Line
                  type="monotone"
                  dataKey="netProfit"
                  stroke="#059669"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#059669', stroke: '#fff', strokeWidth: 1.5 }}
                />
                <Line
                  type="monotone"
                  dataKey="outflow"
                  stroke="#DC2626"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={{ r: 3, fill: '#DC2626' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. أعمدة تفصيل التدفقات المالية للفترة المختارة */}
        <div className="lg:col-span-5 bg-surface rounded-card border border-border p-5 shadow-xs">
          <div className="mb-4">
            <h4 className="text-xs sm:text-sm font-extrabold text-navy flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4 text-emerald-600" />
              <span>أعمدة مقارنة الأرباح والتكاليف (للفترة المختارة)</span>
            </h4>
            <p className="text-[11px] text-text-muted">
              توزيع الهوامش، الإيرادات، الكراء، المصاريف، والخسائر
            </p>
          </div>

          <div className="h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={breakdownBarsData} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10, fill: '#475569' }}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                />
                <YAxis tickFormatter={formatMillionsCompact} tick={{ fontSize: 10, fill: '#64748B' }} width={58} />
                <Tooltip
                  formatter={(value: any) => [formatCurrency(Number(value)), 'القيمة']}
                  contentStyle={{ borderRadius: '10px', fontSize: '12px', direction: 'rtl' }}
                />
                <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={40}>
                  {breakdownBarsData.map((entry, idx) => (
                    <Cell key={`cell-${idx}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* شريط معادلة الربح التوضيحية */}
      <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-[8px] flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-950">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>
            <strong>ملخص الصافي:</strong> هامش المبيعات ({formatCurrency(totalSalesMargins)}) +
            الإيرادات المستقلة والكراء ({formatCurrency(totalStandaloneRevenues + totalRentalsRevenue)}) -
            مصاريف المعرض والعمال ({formatCurrency(totalOperatingOutflow)}) -
            الخسائر المستقلة ({formatCurrency(totalStandaloneLosses)}) ={' '}
            <strong className="font-latin text-sm">{formatCurrency(estimatedNetProfit)}</strong>
          </span>
        </div>
        <Link
          to="/revenues"
          className="inline-flex items-center gap-1 font-bold text-emerald-800 hover:underline"
        >
          <span>إدارة الإيرادات والخسائر</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* 1. جدول هوامش المبيعات والإيرادات والخسائر المربوطة بها */}
      <Card
        title="أولاً: سجل هوامش السيارات المباعة"
        subtitle="تفصيل كل عملية بيع، تكلفتها، وأي إيراد إضافي أو خسارة مربوطة بنفس العقد/السيارة"
      >
        {salesWithMargin.length === 0 ? (
          <p className="text-xs text-text-muted text-center py-6">
            لا توجد عمليات بيع مسجلة في هذه الفترة
          </p>
        ) : (
          <div className="overflow-x-auto -mx-5">
            <table className="w-full text-right text-xs">
              <thead className="bg-page border-b border-border text-text-secondary font-semibold">
                <tr>
                  <th className="px-4 py-3">رقم الوثيقة</th>
                  <th className="px-4 py-3">السيارة المباعة</th>
                  <th className="px-4 py-3">المشتري</th>
                  <th className="px-4 py-3">سعر البيع الصافي</th>
                  <th className="px-4 py-3">إيراد إضافي</th>
                  <th className="px-4 py-3">خسارة مربوطة</th>
                  <th className="px-4 py-3">التكلفة والمصاريف</th>
                  <th className="px-4 py-3">الهامش الكلي (د.ج)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-divider">
                {salesWithMargin.map((item) => (
                  <tr key={item.sale.id} className="hover:bg-page/50 transition-colors">
                    <td className="px-4 py-3 font-latin font-bold text-primary">
                      {item.sale.reference_number}
                    </td>
                    <td className="px-4 py-3 font-semibold text-text-primary">
                      {item.vehicle ? `${item.vehicle.brand} ${item.vehicle.model}` : '—'}
                    </td>
                    <td className="px-4 py-3 text-text-secondary">
                      {item.sale.customer ? item.sale.customer.full_name : '—'}
                    </td>
                    <td className="px-4 py-3 font-latin font-bold text-slate-900">
                      {formatCurrency(item.netSale)}
                    </td>
                    <td className="px-4 py-3 font-latin font-bold text-indigo-700">
                      {item.linkedExtraRev > 0 ? `+ ${formatCurrency(item.linkedExtraRev)}` : '—'}
                    </td>
                    <td className="px-4 py-3 font-latin font-bold text-rose-700">
                      {item.linkedLoss > 0 ? `- ${formatCurrency(item.linkedLoss)}` : '—'}
                    </td>
                    <td className="px-4 py-3 font-latin text-text-secondary">
                      {item.purchasePrice ? formatCurrency(item.totalCost) : '—'}
                    </td>
                    <td className="px-4 py-3 font-latin font-bold">
                      {item.initialMargin !== null ? (
                        <span
                          className={
                            item.initialMargin >= 0
                              ? 'text-status-available'
                              : 'text-status-danger'
                          }
                        >
                          {formatCurrency(item.initialMargin)}
                        </span>
                      ) : (
                        <span className="text-text-muted">بيانات شراء ناقصة</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* 2. جدول الإيرادات العشوائية والمتنوعة المسجلة */}
      <Card
        title="ثانياً: سجل الإيرادات المتنوعة والعشوائية"
        subtitle="المداخيل الحرة، عمولات الوساطة، وأتعاب الخدمات المسجلة في قسم الإيرادات"
      >
        {filteredRevenues.length === 0 ? (
          <div className="text-center py-6 space-y-2">
            <p className="text-xs text-text-muted">لا توجد إيرادات إضافية أو عشوائية مسجلة بعد.</p>
            <Link to="/revenues" className="inline-block text-xs font-bold text-primary hover:underline">
              + تسجيل إيراد جديد من قسم الإيرادات
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto -mx-5">
            <table className="w-full text-right text-xs">
              <thead className="bg-page border-b border-border text-text-secondary font-semibold">
                <tr>
                  <th className="px-4 py-3">المرجع</th>
                  <th className="px-4 py-3">التاريخ</th>
                  <th className="px-4 py-3">التصنيف</th>
                  <th className="px-4 py-3">البيان</th>
                  <th className="px-4 py-3">مرتبط بعقد بيع</th>
                  <th className="px-4 py-3">المبلغ (د.ج)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-divider">
                {filteredRevenues.map((r) => (
                  <tr key={r.id} className="hover:bg-page/50">
                    <td className="px-4 py-3 font-mono font-latin font-bold text-primary">
                      {r.reference_number}
                    </td>
                    <td className="px-4 py-3 font-latin text-text-secondary">
                      {formatDate(r.revenue_date)}
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      {REVENUE_CATEGORIES[r.category]?.label || 'إيراد متنوع'}
                    </td>
                    <td className="px-4 py-3 font-bold text-text-primary">{r.title}</td>
                    <td className="px-4 py-3 font-latin text-indigo-700 font-semibold">
                      {r.sale ? r.sale.reference_number : 'مستقل / عام'}
                    </td>
                    <td className="px-4 py-3 font-latin font-extrabold text-emerald-700">
                      + {formatCurrency(r.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* 3. جدول الخسائر المسجلة */}
      <Card
        title="ثالثاً: سجل الخسائر المسجلة"
        subtitle="الخسائر المرتبطة بالسيارات أو عقود البيع أو الخسائر اليدوية العامة"
      >
        {filteredLosses.length === 0 ? (
          <p className="text-xs text-text-muted text-center py-6">
            لا توجد خسائر مسجلة في هذه الفترة.
          </p>
        ) : (
          <div className="overflow-x-auto -mx-5">
            <table className="w-full text-right text-xs">
              <thead className="bg-rose-50/60 border-b border-rose-200 text-rose-950 font-semibold">
                <tr>
                  <th className="px-4 py-3">المرجع</th>
                  <th className="px-4 py-3">التاريخ</th>
                  <th className="px-4 py-3">التصنيف</th>
                  <th className="px-4 py-3">البيان</th>
                  <th className="px-4 py-3">السيارة / العقد</th>
                  <th className="px-4 py-3">القيمة (د.ج)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-divider">
                {filteredLosses.map((l) => (
                  <tr key={l.id} className="hover:bg-rose-50/30">
                    <td className="px-4 py-3 font-mono font-latin font-bold text-rose-700">
                      {l.reference_number}
                    </td>
                    <td className="px-4 py-3 font-latin text-text-secondary">
                      {formatDate(l.loss_date)}
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      {LOSS_CATEGORIES[l.category]?.label || 'خسارة'}
                    </td>
                    <td className="px-4 py-3 font-bold text-text-primary">{l.title}</td>
                    <td className="px-4 py-3 text-text-secondary">
                      {l.vehicle ? `${l.vehicle.brand} ${l.vehicle.model}` : l.sale ? l.sale.reference_number : 'خسارة عامة'}
                    </td>
                    <td className="px-4 py-3 font-latin font-extrabold text-rose-700">
                      - {formatCurrency(l.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* تنويه محاسبي */}
      <div className="p-3 bg-amber-50 border border-amber-200 rounded-[8px] flex items-start gap-2.5 text-xs text-amber-900">
        <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <p>
          <strong>ملاحظة:</strong> الإيرادات والخسائر المربوطة مباشرة بعقد بيع أو بسيارة مباعة تُحتسب
          تلقائياً ضمن هامش ذلك العقد في الجدول الأول دون تكرار خصمها أو إضافتها مرتين في الصافي العام.
        </p>
      </div>
    </div>
  );
};
