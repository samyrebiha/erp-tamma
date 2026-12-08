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
} from 'lucide-react';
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
import { Card, StatCard } from '../../components/ui/Card';
import { REVENUE_CATEGORIES, LOSS_CATEGORIES } from '../revenues/RevenuesPage';

export const ReportsPage: React.FC = () => {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [revenues, setRevenues] = useState<RevenueRecord[]>([]);
  const [losses, setLosses] = useState<LossRecord[]>([]);
  const [showroomExpenses, setShowroomExpenses] = useState<ShowroomExpense[]>([]);
  const [workerTxs, setWorkerTxs] = useState<WorkerTransaction[]>([]);
  const [rentals, setRentals] = useState<RentalContract[]>([]);
  const [monthFilter, setMonthFilter] = useState<string>('');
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

  const matchMonth = (dateStr?: string | null) => {
    if (!monthFilter) return true;
    return Boolean(dateStr && dateStr.startsWith(monthFilter));
  };

  const filteredSales = sales.filter((s) => matchMonth(s.sale_date));
  const filteredRevenues = revenues.filter((r) => matchMonth(r.revenue_date));
  const filteredLosses = losses.filter((l) => matchMonth(l.loss_date));
  const filteredShowroomExp = showroomExpenses.filter((e) => matchMonth(e.expense_date));
  const filteredWorkerTxs = workerTxs.filter((t) => matchMonth(t.transaction_date));
  const filteredRentals = rentals.filter(
    (r) => r.status !== 'cancelled' && matchMonth(r.start_date)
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
    (l) => !(l.sale_id && soldIdsSet.has(l.sale_id)) && !(l.vehicle_id && soldVehicleIdsSet.has(l.vehicle_id))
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

  // تصدير شامل إلى CSV (المبيعات + الإيرادات + الخسائر)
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
    return <div className="p-8 text-center text-xs text-text-muted">جاري تحميل التقارير المالية...</div>;
  }

  return (
    <div className="space-y-6">
      {/* شريط الإجراءات وتصفية الشهر وتصدير CSV */}
      <div className="bg-surface rounded-card border border-border p-4 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-text-primary">
            التقارير المالية الشاملة (المبيعات، الإيرادات، الخسائر، والمصاريف)
          </h3>
          <p className="text-xs text-text-muted mt-0.5">
            مربوط تلقائياً بعقود المبيعات، الإيرادات المتنوعة، الخسائر، مصاريف المعرض، ومستحقات العمال
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <span className="text-xs text-text-muted">الفترة:</span>
            <input
              type="month"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              aria-label="اختيار الشهر"
              className="rounded-[8px] border border-border bg-page px-3 py-1.5 text-xs font-latin"
            />
            {monthFilter && (
              <button
                onClick={() => setMonthFilter('')}
                className="text-xs text-primary font-semibold hover:underline"
              >
                كل الفترات
              </button>
            )}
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
      </div>

      {/* المؤشرات المالية الرئيسية */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="إجمالي مداخيل المبيعات"
          value={formatCurrency(totalSalesRevenue)}
          subtitle={`${filteredSales.length} سيارة مباعة • هامشها: ${formatCurrency(totalSalesMargins)}`}
          icon={<DollarSign className="w-5 h-5 text-primary" />}
        />
        <StatCard
          title="الإيرادات المتنوعة والكراء"
          value={formatCurrency(totalAllMiscRevenues + totalRentalsRevenue)}
          subtitle={`عشوائية وعمولات: ${formatCurrency(totalAllMiscRevenues)}`}
          icon={<Sparkles className="w-5 h-5 text-emerald-600" />}
        />
        <StatCard
          title="المصاريف التشغيلية والخسائر"
          value={formatCurrency(totalOperatingOutflow + totalAllLosses)}
          subtitle={`مصاريف وعمال: ${formatCurrency(totalOperatingOutflow)} • خسائر: ${formatCurrency(totalAllLosses)}`}
          icon={<TrendingDown className="w-5 h-5 text-rose-600" />}
        />
        <StatCard
          title="الصافي التشغيلي التقديري"
          value={formatCurrency(estimatedNetProfit)}
          subtitle={`قيمة المخزون المتاح: ${formatCurrency(totalCurrentStockValue)}`}
          icon={<Wallet className="w-5 h-5 text-status-available" />}
        />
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
