import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  TrendingUp,
  Plus,
  Search,
  Trash2,
  Edit3,
  Receipt,
  BarChart3,
  Car,
  Download,
  DollarSign,
  Layers,
  KeyRound,
  ArrowUpRight,
} from 'lucide-react';
import { api } from '../../lib/api';
import {
  RevenueRecord,
  RevenueCategory,
  Sale,
  Vehicle,
  RentalContract,
  PaymentMethod,
} from '../../types';
import { formatCurrency, formatDate } from '../../lib/utils';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Modal } from '../../components/ui/Modal';
import { PAYMENT_METHOD_LABELS } from '../../lib/constants';

export const REVENUE_CATEGORIES: Record<
  RevenueCategory,
  { label: string; badgeClass: string; defaultTitle: string }
> = {
  random_misc: {
    label: 'إيراد عشوائي / متنوع',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    defaultTitle: 'مدخول متنوع للصندوق',
  },
  brokerage_commission: {
    label: 'عمولة وساطة / دلالة',
    badgeClass: 'bg-blue-50 text-blue-800 border-blue-200',
    defaultTitle: 'عمولة وساطة بيع سيارة',
  },
  sale_extra: {
    label: 'إيراد إضافي مرتبط بعملية بيع',
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    defaultTitle: 'عائد إضافي على عقد بيع',
  },
  documents_service: {
    label: 'أتعاب وثائق وبطاقة رمادية',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    defaultTitle: 'خدمة متابعة ملف إداري / بطاقة رمادية',
  },
  inspection_service: {
    label: 'فحص وتجهيز خارجي',
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-200',
    defaultTitle: 'عائد فحص وتلميع مركبة',
  },
  accessories_parts: {
    label: 'بيع قطع غيار ولواحق',
    badgeClass: 'bg-purple-50 text-purple-800 border-purple-200',
    defaultTitle: 'بيع لواحق وإكسسوارات سيارة',
  },
};

export const RevenuesPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const prelinkedSaleId = searchParams.get('saleId') || '';

  const [revenues, setRevenues] = useState<RevenueRecord[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [rentals, setRentals] = useState<RentalContract[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeSubTab, setActiveSubTab] = useState<'misc' | 'sales_linked' | 'unified'>('misc');
  const [categoryFilter, setCategoryFilter] = useState<'all' | RevenueCategory>('all');
  const [monthFilter, setMonthFilter] = useState('');
  const [search, setSearch] = useState('');

  // نافذة إضافة / تعديل إيراد
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<RevenueRecord | null>(null);
  const [category, setCategory] = useState<RevenueCategory>('random_misc');
  const [title, setTitle] = useState(REVENUE_CATEGORIES.random_misc.defaultTitle);
  const [amount, setAmount] = useState('');
  const [revenueDate, setRevenueDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [payerName, setPayerName] = useState('');
  const [saleId, setSaleId] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // نافذة حذف إيراد
  const [itemToDelete, setItemToDelete] = useState<RevenueRecord | null>(null);

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    if (prelinkedSaleId && sales.length > 0) {
      const targetSale = sales.find((s) => s.id === prelinkedSaleId);
      setEditingItem(null);
      setCategory('sale_extra');
      setSaleId(prelinkedSaleId);
      setVehicleId(targetSale?.vehicle_id || '');
      setPayerName(targetSale?.customer?.full_name || '');
      setTitle(
        targetSale
          ? `إيراد إضافي مرتبط بعقد البيع ${targetSale.reference_number}`
          : REVENUE_CATEGORIES.sale_extra.defaultTitle
      );
      setAmount('');
      setRevenueDate(new Date().toISOString().split('T')[0]);
      setPaymentMethod('cash');
      setNotes('');
      setFormError(null);
      setIsModalOpen(true);
      // إزالة المعامل من الرابط بعد فتح النافذة
      setSearchParams({});
    }
  }, [prelinkedSaleId, sales]);

  const loadAll = async () => {
    try {
      setLoading(true);
      const [revData, salesData, vehiclesData, rentalsData] = await Promise.all([
        api.getRevenues(),
        api.getSales(),
        api.getVehicles(),
        api.getRentals(),
      ]);
      setRevenues(revData);
      setSales(salesData);
      setVehicles(vehiclesData);
      setRentals(rentalsData);
    } catch (err) {
      console.error('Error loading revenues:', err);
    } finally {
      setLoading(false);
    }
  };

  // تصفية حسب الشهر إن تم اختياره
  const filterByMonth = (dateStr?: string | null) => {
    if (!monthFilter) return true;
    return Boolean(dateStr && dateStr.startsWith(monthFilter));
  };

  const monthFilteredRevenues = revenues.filter((r) => filterByMonth(r.revenue_date));
  const monthFilteredSales = sales.filter((s) => filterByMonth(s.sale_date));
  const monthFilteredRentals = rentals.filter(
    (r) => r.status !== 'cancelled' && filterByMonth(r.start_date)
  );

  // إحصائيات الإيرادات والمبيعات المرتبطة
  const totalMiscRevenues = monthFilteredRevenues.reduce((sum, r) => sum + r.amount, 0);
  const totalSalesNetIncome = monthFilteredSales.reduce(
    (sum, s) => sum + (s.sale_price - (s.discount || 0)),
    0
  );
  const totalSalesMargins = monthFilteredSales.reduce((sum, s) => {
    const v = vehicles.find((item) => item.id === s.vehicle_id);
    if (!v?.purchase_price) return sum;
    const net = s.sale_price - (s.discount || 0);
    const cost = (v.purchase_price || 0) + (v.extra_costs || 0);
    return sum + (net - cost);
  }, 0);
  const totalRentalsIncome = monthFilteredRentals.reduce((sum, r) => sum + r.total_amount, 0);
  const grandTotalTurnover = totalMiscRevenues + totalSalesNetIncome + totalRentalsIncome;

  const openCreateModal = (presetSale?: Sale) => {
    setEditingItem(null);
    if (presetSale) {
      setCategory('sale_extra');
      setTitle(`إيراد إضافي على بيع ${presetSale.vehicle?.brand || ''} ${presetSale.vehicle?.model || ''}`);
      setSaleId(presetSale.id);
      setVehicleId(presetSale.vehicle_id);
      setPayerName(presetSale.customer?.full_name || '');
    } else {
      setCategory('random_misc');
      setTitle(REVENUE_CATEGORIES.random_misc.defaultTitle);
      setSaleId('');
      setVehicleId('');
      setPayerName('');
    }
    setAmount('');
    setRevenueDate(new Date().toISOString().split('T')[0]);
    setPaymentMethod('cash');
    setNotes('');
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (item: RevenueRecord) => {
    setEditingItem(item);
    setCategory(item.category);
    setTitle(item.title);
    setAmount(item.amount.toString());
    setRevenueDate(item.revenue_date);
    setPaymentMethod(item.payment_method);
    setPayerName(item.payer_name || '');
    setSaleId(item.sale_id || '');
    setVehicleId(item.vehicle_id || '');
    setNotes(item.notes || '');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleCategoryPick = (cat: RevenueCategory) => {
    setCategory(cat);
    if (!editingItem) {
      setTitle(REVENUE_CATEGORIES[cat].defaultTitle);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!title.trim()) {
      setFormError('يرجى كتابة بيان أو وصف الإيراد');
      return;
    }
    const amountNum = Number(amount);
    if (!amountNum || amountNum <= 0) {
      setFormError('يرجى إدخال مبلغ الإيراد بشكل صحيح');
      return;
    }

    try {
      setIsSubmitting(true);
      const payload = {
        category,
        title: title.trim(),
        amount: amountNum,
        revenue_date: revenueDate,
        payment_method: paymentMethod,
        payer_name: payerName.trim() || null,
        sale_id: saleId || null,
        vehicle_id: vehicleId || null,
        notes: notes.trim() || null,
      };

      if (editingItem) {
        await api.updateRevenue(editingItem.id, payload);
      } else {
        await api.createRevenue(payload);
      }

      setIsModalOpen(false);
      await loadAll();
    } catch (err: any) {
      setFormError(err.message || 'حدث خطأ أثناء حفظ الإيراد');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!itemToDelete) return;
    try {
      setIsSubmitting(true);
      await api.deleteRevenue(itemToDelete.id);
      setItemToDelete(null);
      await loadAll();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredMiscRevenues = monthFilteredRevenues.filter((r) => {
    if (categoryFilter !== 'all' && r.category !== categoryFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      return (
        r.title.toLowerCase().includes(q) ||
        (r.payer_name && r.payer_name.toLowerCase().includes(q)) ||
        r.reference_number.toLowerCase().includes(q) ||
        (r.notes && r.notes.toLowerCase().includes(q)) ||
        (r.sale?.reference_number && r.sale.reference_number.toLowerCase().includes(q)) ||
        (r.vehicle && `${r.vehicle.brand} ${r.vehicle.model}`.toLowerCase().includes(q))
      );
    }
    return true;
  });

  // دمج كافة المداخيل في سجل زمني موحد للتبويب الثالث
  const unifiedStream = [
    ...monthFilteredRevenues.map((r) => ({
      id: `rev-${r.id}`,
      date: r.revenue_date,
      ref: r.reference_number,
      source: REVENUE_CATEGORIES[r.category]?.label || 'إيراد متنوع',
      badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      description: r.title,
      party: r.payer_name || '—',
      amount: r.amount,
    })),
    ...monthFilteredSales.map((s) => ({
      id: `sale-${s.id}`,
      date: s.sale_date,
      ref: s.reference_number,
      source: 'مبيعات السيارات',
      badge: 'bg-blue-50 text-blue-800 border-blue-200',
      description: s.vehicle ? `بيع سيارة ${s.vehicle.brand} ${s.vehicle.model}` : 'عملية بيع سيارة',
      party: s.customer?.full_name || '—',
      amount: s.sale_price - (s.discount || 0),
    })),
    ...monthFilteredRentals.map((rc) => ({
      id: `rent-${rc.id}`,
      date: rc.start_date,
      ref: rc.contract_number,
      source: 'كراء السيارات',
      badge: 'bg-purple-50 text-purple-800 border-purple-200',
      description: rc.vehicle ? `عقد كراء ${rc.vehicle.brand} ${rc.vehicle.model}` : 'عقد كراء مركبة',
      party: rc.customer?.full_name || '—',
      amount: rc.total_amount,
    })),
  ].sort((a, b) => (a.date < b.date ? 1 : -1));

  const exportRevenuesCSV = () => {
    const headers = ['المرجع', 'التاريخ', 'المصدر / التصنيف', 'البيان', 'الجهة الدافعة', 'المبلغ (د.ج)'];
    const rows = unifiedStream.map((item) => [
      item.ref,
      item.date,
      item.source,
      `"${item.description.replace(/"/g, '""')}"`,
      `"${item.party.replace(/"/g, '""')}"`,
      item.amount,
    ]);
    const csv = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `showroom-revenues-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* المؤشرات العليا المربوطة بالمبيعات والتقارير */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-surface p-4 rounded-card border border-emerald-200 bg-gradient-to-br from-emerald-50/50 to-white shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-900">
            <span>الإيرادات المتنوعة والعشوائية</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-extrabold text-emerald-700 font-latin mt-1.5">
            {formatCurrency(totalMiscRevenues)}
          </div>
          <div className="text-[11px] text-text-muted mt-1">
            عمولات، خدمات، وإيرادات حرة ({monthFilteredRevenues.length} عملية)
          </div>
        </div>

        <div className="bg-surface p-4 rounded-card border border-blue-200 bg-gradient-to-br from-blue-50/40 to-white shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-blue-900">
            <span>مداخيل عقود المبيعات</span>
            <Receipt className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-xl font-extrabold text-blue-800 font-latin mt-1.5">
            {formatCurrency(totalSalesNetIncome)}
          </div>
          <div className="text-[11px] text-emerald-700 font-semibold mt-1">
            هامش ربح المبيعات: <span className="font-latin">{formatCurrency(totalSalesMargins)}</span>
          </div>
        </div>

        <div className="bg-surface p-4 rounded-card border border-border shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-text-secondary">
            <span>عائدات كراء السيارات</span>
            <KeyRound className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-xl font-extrabold text-navy font-latin mt-1.5">
            {formatCurrency(totalRentalsIncome)}
          </div>
          <div className="text-[11px] text-text-muted mt-1">
            عقود التأجير المسجلة ({monthFilteredRentals.length})
          </div>
        </div>

        <div className="bg-surface p-4 rounded-card border border-navy/20 bg-gradient-to-br from-slate-50 to-white shadow-2xs">
          <div className="flex items-center justify-between text-xs font-bold text-navy">
            <span>إجمالي التدفقات الداخلة</span>
            <DollarSign className="w-4 h-4 text-primary" />
          </div>
          <div className="text-xl font-black text-navy font-latin mt-1.5">
            {formatCurrency(grandTotalTurnover)}
          </div>
          <div className="mt-1">
            <Link
              to="/reports"
              className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline"
            >
              <span>عرض التقرير المالي والصافي</span>
              <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>

      {/* التبويبات الداخلية وأدوات الفلترة */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setActiveSubTab('misc')}
              className={`px-4 py-2 rounded-full text-xs font-bold border transition-all ${
                activeSubTab === 'misc'
                  ? 'bg-navy text-white border-navy shadow-xs'
                  : 'bg-white text-text-secondary border-border hover:bg-page'
              }`}
            >
              الإيرادات العشوائية والمتنوعة ({monthFilteredRevenues.length})
            </button>
            <button
              onClick={() => setActiveSubTab('sales_linked')}
              className={`px-4 py-2 rounded-full text-xs font-bold border transition-all ${
                activeSubTab === 'sales_linked'
                  ? 'bg-navy text-white border-navy shadow-xs'
                  : 'bg-white text-text-secondary border-border hover:bg-page'
              }`}
            >
              إيرادات المبيعات المرتبطة ({monthFilteredSales.length})
            </button>
            <button
              onClick={() => setActiveSubTab('unified')}
              className={`px-4 py-2 rounded-full text-xs font-bold border transition-all ${
                activeSubTab === 'unified'
                  ? 'bg-navy text-white border-navy shadow-xs'
                  : 'bg-white text-text-secondary border-border hover:bg-page'
              }`}
            >
              السجل الموحد لكافة المداخيل ({unifiedStream.length})
            </button>
          </div>

          <div className="flex items-center gap-2">
            <Link to="/reports">
              <Button variant="secondary" size="sm" icon={<BarChart3 className="w-4 h-4 text-primary" />}>
                التقارير المالية
              </Button>
            </Link>
            <Button variant="secondary" size="sm" icon={<Download className="w-4 h-4" />} onClick={exportRevenuesCSV}>
              تصدير CSV
            </Button>
            <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={() => openCreateModal()}>
              تسجيل إيراد جديد
            </Button>
          </div>
        </div>

        {/* فلاتر التصنيف عند الوقوف على تبويب الإيرادات المتنوعة */}
        {activeSubTab === 'misc' && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setCategoryFilter('all')}
              className={`px-3 py-1 rounded-full text-[11px] font-bold border ${
                categoryFilter === 'all'
                  ? 'bg-primary text-white border-primary'
                  : 'bg-white text-text-secondary border-border hover:bg-page'
              }`}
            >
              الكل
            </button>
            {(Object.keys(REVENUE_CATEGORIES) as RevenueCategory[]).map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold border ${
                  categoryFilter === cat
                    ? 'bg-primary text-white border-primary'
                    : 'bg-white text-text-secondary border-border hover:bg-page'
                }`}
              >
                {REVENUE_CATEGORIES[cat].label}
              </button>
            ))}
          </div>
        )}

        {/* شريط البحث وتحديد الشهر */}
        <div className="bg-surface rounded-card border border-border p-4 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-text-muted absolute right-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث بالبيان، اسم الدافع، رقم عقد البيع، أو السيارة..."
              className="w-full rounded-[8px] border border-border bg-page pr-10 pl-3.5 py-2 text-xs text-text-primary focus:bg-white focus:border-primary focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-text-muted">تصفية بالشهر:</span>
            <input
              type="month"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              aria-label="تصفية بالشهر"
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
        </div>
      </div>

      {/* المحتوى حسب التبويب المختار */}
      {activeSubTab === 'misc' && (
        <div className="bg-surface rounded-card border border-border overflow-hidden shadow-xs">
          {loading ? (
            <div className="p-8 text-center text-xs text-text-muted">جاري تحميل الإيرادات...</div>
          ) : filteredMiscRevenues.length === 0 ? (
            <div className="p-12 text-center">
              <TrendingUp className="w-12 h-12 text-text-muted mx-auto mb-3 opacity-35" />
              <h4 className="text-sm font-bold text-text-primary">لا توجد إيرادات إضافية أو عشوائية مسجلة</h4>
              <p className="text-xs text-text-muted mt-1">
                اضغط على «تسجيل إيراد جديد» لإضافة أي مدخول عشوائي، عمولة وساطة، أو عائد مرتبط بعملية بيع.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-page border-b border-border text-text-secondary font-semibold">
                  <tr>
                    <th className="px-4 py-3">المرجع والتاريخ</th>
                    <th className="px-4 py-3">التصنيف</th>
                    <th className="px-4 py-3">البيان والارتباط بالمبيعات</th>
                    <th className="px-4 py-3">الجهة الدافعة</th>
                    <th className="px-4 py-3">طريقة القبض</th>
                    <th className="px-4 py-3">المبلغ (د.ج)</th>
                    <th className="px-4 py-3 text-center">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-divider">
                  {filteredMiscRevenues.map((item) => {
                    const cfg = REVENUE_CATEGORIES[item.category] || REVENUE_CATEGORIES.random_misc;
                    return (
                      <tr key={item.id} className="hover:bg-page/50 transition-colors">
                        <td className="px-4 py-3">
                          <div className="font-mono font-bold text-primary font-latin">
                            {item.reference_number}
                          </div>
                          <div className="text-[11px] text-text-muted font-latin">
                            {formatDate(item.revenue_date)}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold border ${cfg.badgeClass}`}
                          >
                            {cfg.label}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-bold text-text-primary">{item.title}</div>
                          <div className="flex flex-wrap items-center gap-2 mt-0.5">
                            {item.sale && (
                              <Link
                                to="/sales"
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 hover:underline"
                              >
                                <Receipt className="w-3 h-3" />
                                <span>عقد بيع: {item.sale.reference_number}</span>
                              </Link>
                            )}
                            {item.vehicle && (
                              <Link
                                to={`/vehicles/${item.vehicle.id}`}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
                              >
                                <Car className="w-3 h-3" />
                                <span>
                                  {item.vehicle.brand} {item.vehicle.model}
                                </span>
                              </Link>
                            )}
                          </div>
                          {item.notes && (
                            <div className="text-[11px] text-text-muted mt-0.5">{item.notes}</div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-text-secondary">{item.payer_name || '—'}</td>
                        <td className="px-4 py-3 text-text-secondary">
                          {PAYMENT_METHOD_LABELS[item.payment_method] || 'نقداً'}
                        </td>
                        <td className="px-4 py-3 font-latin font-extrabold text-emerald-700 text-[13px]">
                          + {formatCurrency(item.amount)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => openEditModal(item)}
                              className="p-1.5 rounded-[6px] border border-border text-text-secondary hover:text-amber-700 hover:border-amber-400 bg-white"
                              title="تعديل الإيراد"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setItemToDelete(item)}
                              className="p-1.5 rounded-[6px] border border-border text-text-muted hover:text-rose-600 hover:border-rose-300 bg-white"
                              title="حذف الإيراد"
                            >
                              <Trash2 className="w-4 h-4" />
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
      )}

      {/* التبويب الثاني: إيرادات المبيعات المرتبطة */}
      {activeSubTab === 'sales_linked' && (
        <div className="bg-surface rounded-card border border-border overflow-hidden shadow-xs">
          {monthFilteredSales.length === 0 ? (
            <div className="p-12 text-center text-xs text-text-muted">
              لا توجد مبيعات مسجلة في هذه الفترة.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-page border-b border-border text-text-secondary font-semibold">
                  <tr>
                    <th className="px-4 py-3">عقد البيع</th>
                    <th className="px-4 py-3">السيارة والمشتري</th>
                    <th className="px-4 py-3">صافي البيع</th>
                    <th className="px-4 py-3">إيرادات إضافية مربوطة</th>
                    <th className="px-4 py-3">هامش الربح الكلي للعقد</th>
                    <th className="px-4 py-3 text-center">إجراء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-divider">
                  {monthFilteredSales.map((s) => {
                    const netSale = s.sale_price - (s.discount || 0);
                    const linkedExtras = revenues
                      .filter((r) => r.sale_id === s.id)
                      .reduce((sum, r) => sum + r.amount, 0);
                    const v = vehicles.find((item) => item.id === s.vehicle_id);
                    const totalCost = (v?.purchase_price || 0) + (v?.extra_costs || 0);
                    const combinedMargin = v?.purchase_price
                      ? netSale + linkedExtras - totalCost
                      : null;

                    return (
                      <tr key={s.id} className="hover:bg-page/50">
                        <td className="px-4 py-3">
                          <div className="font-mono font-bold text-primary font-latin">
                            {s.reference_number}
                          </div>
                          <div className="text-[11px] text-text-muted font-latin">
                            {formatDate(s.sale_date)}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-bold text-text-primary">
                            {s.vehicle ? `${s.vehicle.brand} ${s.vehicle.model}` : '—'}
                          </div>
                          <div className="text-[11px] text-text-muted">
                            المشتري: {s.customer?.full_name || '—'}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-latin font-bold text-slate-900">
                          {formatCurrency(netSale)}
                        </td>
                        <td className="px-4 py-3 font-latin font-bold text-indigo-700">
                          {linkedExtras > 0 ? `+ ${formatCurrency(linkedExtras)}` : '—'}
                        </td>
                        <td className="px-4 py-3 font-latin font-extrabold">
                          {combinedMargin !== null ? (
                            <span
                              className={
                                combinedMargin >= 0 ? 'text-emerald-700' : 'text-rose-700'
                              }
                            >
                              {formatCurrency(combinedMargin)}
                            </span>
                          ) : (
                            <span className="text-text-muted text-[11px]">التكلفة غير محددة</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <button
                            onClick={() => openCreateModal(s)}
                            className="px-2.5 py-1.5 rounded-[6px] bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 font-bold text-[11px] transition-colors"
                          >
                            + إضافة إيراد لهذا البيع
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* التبويب الثالث: السجل الموحد لكافة المداخيل */}
      {activeSubTab === 'unified' && (
        <div className="bg-surface rounded-card border border-border overflow-hidden shadow-xs">
          {unifiedStream.length === 0 ? (
            <div className="p-12 text-center text-xs text-text-muted">
              لا توجد مداخيل مسجلة.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-page border-b border-border text-text-secondary font-semibold">
                  <tr>
                    <th className="px-4 py-3">التاريخ</th>
                    <th className="px-4 py-3">المرجع</th>
                    <th className="px-4 py-3">المصدر</th>
                    <th className="px-4 py-3">التفاصيل</th>
                    <th className="px-4 py-3">الطرف الدافع</th>
                    <th className="px-4 py-3">المبلغ الداخل (د.ج)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-divider">
                  {unifiedStream.map((row) => (
                    <tr key={row.id} className="hover:bg-page/50">
                      <td className="px-4 py-3 font-latin text-text-secondary">
                        {formatDate(row.date)}
                      </td>
                      <td className="px-4 py-3 font-mono font-latin font-bold text-primary">
                        {row.ref}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${row.badge}`}
                        >
                          {row.source}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold text-text-primary">{row.description}</td>
                      <td className="px-4 py-3 text-text-secondary">{row.party}</td>
                      <td className="px-4 py-3 font-latin font-extrabold text-emerald-700">
                        + {formatCurrency(row.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* نافذة تسجيل / تعديل إيراد */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingItem ? 'تعديل سجل الإيراد' : 'تسجيل إيراد جديد (عشوائي أو مرتبط بمبيعات)'}
        maxWidth="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-[8px] bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              {formError}
            </div>
          )}

          {/* تصنيف الإيراد */}
          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-2">
              نوع الإيراد <span className="text-rose-600">*</span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(REVENUE_CATEGORIES) as RevenueCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleCategoryPick(cat)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                    category === cat
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                      : 'bg-page text-text-secondary border-border hover:bg-slate-100'
                  }`}
                >
                  {REVENUE_CATEGORIES[cat].label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="بيان الإيراد / مصدر الدخل"
              isRequired
              placeholder="مثال: عمولة وساطة بيع سيارة، أتعاب ملف، إيراد حر..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <Input
              label="قيمة المبلغ المستلم (د.ج)"
              isRequired
              type="number"
              dir="ltr"
              suffixElement="د.ج"
              placeholder="مثال: 25000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="تاريخ الاستلام"
              type="date"
              value={revenueDate}
              onChange={(e) => setRevenueDate(e.target.value)}
            />
            <Select
              label="طريقة القبض"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              options={[
                { value: 'cash', label: 'نقداً إلى الصندوق' },
                { value: 'bank_transfer', label: 'تحويل بنكي / CCP' },
                { value: 'cheque', label: 'شيك' },
                { value: 'other', label: 'أخرى' },
              ]}
            />
            <Input
              label="الطرف الدافع / الزبون (اختياري)"
              placeholder="اسم الشخص أو الجهة..."
              value={payerName}
              onChange={(e) => setPayerName(e.target.value)}
            />
          </div>

          {/* ربط اختياري بالمبيعات أو بسيارة من المخزون */}
          <div className="p-3 bg-page rounded-[8px] border border-border space-y-2.5">
            <div className="text-xs font-bold text-navy flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-primary" />
              <span>ربط بالمبيعات أو بمركبة (اختياري — اتركه فارغاً إذا كان إيراداً عشوائياً عاماً):</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                label="ربط بعقد بيع معين"
                value={saleId}
                onChange={(e) => {
                  const sId = e.target.value;
                  setSaleId(sId);
                  const found = sales.find((s) => s.id === sId);
                  if (found) {
                    setVehicleId(found.vehicle_id);
                    if (!payerName) setPayerName(found.customer?.full_name || '');
                  }
                }}
                options={sales.map((s) => ({
                  value: s.id,
                  label: `${s.reference_number} — ${s.vehicle?.brand || ''} ${s.vehicle?.model || ''} (${s.customer?.full_name || ''})`,
                }))}
                placeholder="— بدون ربط بعقد بيع (إيراد مستقل) —"
              />
              <Select
                label="أو ربط بسيارة من المعرض"
                value={vehicleId}
                onChange={(e) => setVehicleId(e.target.value)}
                options={vehicles.map((v) => ({
                  value: v.id,
                  label: `${v.brand} ${v.model} (${v.manufacture_year || ''})`,
                }))}
                placeholder="— بدون ربط بسيارة —"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-1">
              ملاحظات إضافية (اختياري)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="أي تفاصيل حول هذا الإيراد..."
              className="w-full rounded-[8px] border border-border bg-white p-2.5 text-xs text-text-primary focus:border-primary focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-divider">
            <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting}>
              {editingItem ? 'حفظ التعديلات' : 'حفظ الإيراد'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* تأكيد حذف إيراد */}
      <Modal
        isOpen={Boolean(itemToDelete)}
        onClose={() => setItemToDelete(null)}
        title="تأكيد حذف الإيراد"
        maxWidth="sm"
      >
        <div className="space-y-4 text-xs">
          <p className="text-text-secondary">
            هل أنت متأكد من حذف الإيراد <strong className="text-text-primary">{itemToDelete?.title}</strong>؟
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setItemToDelete(null)}>
              تراجع
            </Button>
            <Button variant="danger" onClick={handleConfirmDelete} isLoading={isSubmitting}>
              حذف نهائياً
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

