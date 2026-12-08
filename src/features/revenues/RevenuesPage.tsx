import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  TrendingUp,
  TrendingDown,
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
  AlertTriangle,
} from 'lucide-react';
import { api } from '../../lib/api';
import {
  RevenueRecord,
  RevenueCategory,
  LossRecord,
  LossCategory,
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

export const LOSS_CATEGORIES: Record<
  LossCategory,
  { label: string; badgeClass: string; defaultTitle: string }
> = {
  sale_loss: {
    label: 'خسارة في بيع سيارة',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
    defaultTitle: 'فارق خسارة بيع بأقل من التكلفة',
  },
  vehicle_damage: {
    label: 'ضرر / حادث بالسيارة',
    badgeClass: 'bg-red-50 text-red-800 border-red-200',
    defaultTitle: 'تكلفة ضرر أو عطب طارئ بالسيارة',
  },
  hidden_defect: {
    label: 'عيب خفي / تعويض للزبون',
    badgeClass: 'bg-orange-50 text-orange-800 border-orange-200',
    defaultTitle: 'تعويض زبون عن عيب أو إصلاح طارئ',
  },
  price_drop: {
    label: 'انخفاض سعر السوق',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    defaultTitle: 'خسارة نزول القيمة السوقية للسيارة',
  },
  penalty_fine: {
    label: 'غرامة / مخالفة إدارية',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
    defaultTitle: 'غرامة أو رسوم إضافية غير مستردة',
  },
  unrecoverable_debt: {
    label: 'دين معدوم / غير محصل',
    badgeClass: 'bg-slate-100 text-slate-800 border-slate-300',
    defaultTitle: 'دين متعذر التحصيل',
  },
  other_loss: {
    label: 'خسارة أخرى متنوعة',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
    defaultTitle: 'خسارة مالية عامة',
  },
};

export const RevenuesPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const prelinkedSaleId = searchParams.get('saleId') || '';
  const prelinkedLossSaleId = searchParams.get('lossSaleId') || '';
  const prelinkedLossVehicleId = searchParams.get('lossVehicleId') || '';

  const [revenues, setRevenues] = useState<RevenueRecord[]>([]);
  const [losses, setLosses] = useState<LossRecord[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [rentals, setRentals] = useState<RentalContract[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeSubTab, setActiveSubTab] = useState<
    'misc' | 'losses' | 'sales_linked' | 'unified'
  >('misc');
  const [categoryFilter, setCategoryFilter] = useState<'all' | RevenueCategory>('all');
  const [lossCategoryFilter, setLossCategoryFilter] = useState<'all' | LossCategory>('all');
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

  // نافذة إضافة / تعديل خسارة
  const [isLossModalOpen, setIsLossModalOpen] = useState(false);
  const [editingLoss, setEditingLoss] = useState<LossRecord | null>(null);
  const [lossCategory, setLossCategory] = useState<LossCategory>('sale_loss');
  const [lossTitle, setLossTitle] = useState(LOSS_CATEGORIES.sale_loss.defaultTitle);
  const [lossAmount, setLossAmount] = useState('');
  const [lossDate, setLossDate] = useState(new Date().toISOString().split('T')[0]);
  const [lossPaymentMethod, setLossPaymentMethod] = useState<PaymentMethod>('cash');
  const [lossSaleId, setLossSaleId] = useState('');
  const [lossVehicleId, setLossVehicleId] = useState('');
  const [lossNotes, setLossNotes] = useState('');
  const [lossFormError, setLossFormError] = useState<string | null>(null);

  // نافذة حذف إيراد أو خسارة
  const [itemToDelete, setItemToDelete] = useState<RevenueRecord | null>(null);
  const [lossToDelete, setLossToDelete] = useState<LossRecord | null>(null);

  useEffect(() => {
    loadAll();
  }, []);

  // التعامل مع روابط الإيراد أو الخسارة المباشرة من صفحات المبيعات والمخزون
  useEffect(() => {
    if (loading) return;

    if (prelinkedSaleId) {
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
      setSearchParams({});
    } else if (prelinkedLossSaleId) {
      const targetSale = sales.find((s) => s.id === prelinkedLossSaleId);
      openCreateLossModal(targetSale, undefined);
      setSearchParams({});
    } else if (prelinkedLossVehicleId) {
      const targetVehicle = vehicles.find((v) => v.id === prelinkedLossVehicleId);
      openCreateLossModal(undefined, targetVehicle);
      setSearchParams({});
    }
  }, [loading, prelinkedSaleId, prelinkedLossSaleId, prelinkedLossVehicleId]);

  const loadAll = async () => {
    try {
      setLoading(true);
      const [revData, lossData, salesData, vehiclesData, rentalsData] = await Promise.all([
        api.getRevenues(),
        api.getLosses(),
        api.getSales(),
        api.getVehicles(),
        api.getRentals(),
      ]);
      setRevenues(revData);
      setLosses(lossData);
      setSales(salesData);
      setVehicles(vehiclesData);
      setRentals(rentalsData);
    } catch (err) {
      console.error('Error loading revenues & losses:', err);
    } finally {
      setLoading(false);
    }
  };

  const filterByMonth = (dateStr?: string | null) => {
    if (!monthFilter) return true;
    return Boolean(dateStr && dateStr.startsWith(monthFilter));
  };

  const monthFilteredRevenues = revenues.filter((r) => filterByMonth(r.revenue_date));
  const monthFilteredLosses = losses.filter((l) => filterByMonth(l.loss_date));
  const monthFilteredSales = sales.filter((s) => filterByMonth(s.sale_date));
  const monthFilteredRentals = rentals.filter(
    (r) => r.status !== 'cancelled' && filterByMonth(r.start_date)
  );

  // إحصائيات الإيرادات والخسائر والمبيعات
  const totalMiscRevenues = monthFilteredRevenues.reduce((sum, r) => sum + r.amount, 0);
  const totalLossesAmount = monthFilteredLosses.reduce((sum, l) => sum + l.amount, 0);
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
  const grandTotalTurnover =
    totalMiscRevenues + totalSalesNetIncome + totalRentalsIncome - totalLossesAmount;

  // دوال فتح نافذة الإيراد
  const openCreateModal = (presetSale?: Sale) => {
    setEditingItem(null);
    if (presetSale) {
      setCategory('sale_extra');
      setTitle(
        `إيراد إضافي على بيع ${presetSale.vehicle?.brand || ''} ${presetSale.vehicle?.model || ''}`
      );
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

  // دوال فتح نافذة الخسارة (يدوياً أو مرتبطة بسيارة / عقد بيع)
  const openCreateLossModal = (presetSale?: Sale, presetVehicle?: Vehicle) => {
    setEditingLoss(null);
    if (presetSale) {
      setLossCategory('sale_loss');
      setLossTitle(
        `خسارة متعلقة ببيع ${presetSale.vehicle?.brand || ''} ${presetSale.vehicle?.model || ''}`
      );
      setLossSaleId(presetSale.id);
      setLossVehicleId(presetSale.vehicle_id);
    } else if (presetVehicle) {
      setLossCategory('vehicle_damage');
      setLossTitle(`خسارة على سيارة ${presetVehicle.brand} ${presetVehicle.model}`);
      setLossSaleId('');
      setLossVehicleId(presetVehicle.id);
    } else {
      setLossCategory('other_loss');
      setLossTitle(LOSS_CATEGORIES.other_loss.defaultTitle);
      setLossSaleId('');
      setLossVehicleId('');
    }
    setLossAmount('');
    setLossDate(new Date().toISOString().split('T')[0]);
    setLossPaymentMethod('cash');
    setLossNotes('');
    setLossFormError(null);
    setIsLossModalOpen(true);
  };

  const openEditLossModal = (item: LossRecord) => {
    setEditingLoss(item);
    setLossCategory(item.category);
    setLossTitle(item.title);
    setLossAmount(item.amount.toString());
    setLossDate(item.loss_date);
    setLossPaymentMethod(item.payment_method);
    setLossSaleId(item.sale_id || '');
    setLossVehicleId(item.vehicle_id || '');
    setLossNotes(item.notes || '');
    setLossFormError(null);
    setIsLossModalOpen(true);
  };

  const handleLossCategoryPick = (cat: LossCategory) => {
    setLossCategory(cat);
    if (!editingLoss) {
      setLossTitle(LOSS_CATEGORIES[cat].defaultTitle);
    }
  };

  const handleLossSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLossFormError(null);

    if (!lossTitle.trim()) {
      setLossFormError('يرجى كتابة بيان أو سبب الخسارة');
      return;
    }
    const amountNum = Number(lossAmount);
    if (!amountNum || amountNum <= 0) {
      setLossFormError('يرجى إدخال قيمة الخسارة بشكل صحيح');
      return;
    }

    try {
      setIsSubmitting(true);
      const payload = {
        category: lossCategory,
        title: lossTitle.trim(),
        amount: amountNum,
        loss_date: lossDate,
        payment_method: lossPaymentMethod,
        sale_id: lossSaleId || null,
        vehicle_id: lossVehicleId || null,
        notes: lossNotes.trim() || null,
      };

      if (editingLoss) {
        await api.updateLoss(editingLoss.id, payload);
      } else {
        await api.createLoss(payload);
      }

      setIsLossModalOpen(false);
      setActiveSubTab('losses');
      await loadAll();
    } catch (err: any) {
      setLossFormError(err.message || 'حدث خطأ أثناء حفظ الخسارة');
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

  const handleConfirmDeleteLoss = async () => {
    if (!lossToDelete) return;
    try {
      setIsSubmitting(true);
      await api.deleteLoss(lossToDelete.id);
      setLossToDelete(null);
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

  const filteredLosses = monthFilteredLosses.filter((l) => {
    if (lossCategoryFilter !== 'all' && l.category !== lossCategoryFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      return (
        l.title.toLowerCase().includes(q) ||
        l.reference_number.toLowerCase().includes(q) ||
        (l.notes && l.notes.toLowerCase().includes(q)) ||
        (l.sale?.reference_number && l.sale.reference_number.toLowerCase().includes(q)) ||
        (l.vehicle && `${l.vehicle.brand} ${l.vehicle.model}`.toLowerCase().includes(q))
      );
    }
    return true;
  });

  // السجل الزمني الموحد لكافة المداخيل والخسائر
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
      isLoss: false,
    })),
    ...monthFilteredLosses.map((l) => ({
      id: `loss-${l.id}`,
      date: l.loss_date,
      ref: l.reference_number,
      source: LOSS_CATEGORIES[l.category]?.label || 'خسارة',
      badge: 'bg-rose-50 text-rose-800 border-rose-200',
      description: l.vehicle ? `${l.title} (${l.vehicle.brand} ${l.vehicle.model})` : l.title,
      party: l.sale ? `عقد: ${l.sale.reference_number}` : 'خصم مباشر',
      amount: l.amount,
      isLoss: true,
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
      isLoss: false,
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
      isLoss: false,
    })),
  ].sort((a, b) => (a.date < b.date ? 1 : -1));

  const exportRevenuesCSV = () => {
    const headers = ['المرجع', 'التاريخ', 'المصدر / التصنيف', 'البيان', 'الطرف / المرجع', 'المبلغ (د.ج)'];
    const rows = unifiedStream.map((item) => [
      item.ref,
      item.date,
      item.source,
      `"${item.description.replace(/"/g, '""')}"`,
      `"${item.party.replace(/"/g, '""')}"`,
      item.isLoss ? -item.amount : item.amount,
    ]);
    const csv = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `showroom-revenues-losses-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* المؤشرات العليا المربوطة بالمبيعات والخسائر والتقارير */}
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

        <div className="bg-surface p-4 rounded-card border border-rose-200 bg-gradient-to-br from-rose-50/50 to-white shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-rose-900">
            <span>إجمالي الخسائر المسجلة</span>
            <TrendingDown className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-xl font-extrabold text-rose-700 font-latin mt-1.5">
            - {formatCurrency(totalLossesAmount)}
          </div>
          <div className="text-[11px] text-text-muted mt-1">
            خسائر البيع أو السيارات ({monthFilteredLosses.length} سجل)
          </div>
        </div>

        <div className="bg-surface p-4 rounded-card border border-blue-200 bg-gradient-to-br from-blue-50/40 to-white shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-blue-900">
            <span>مداخيل عقود المبيعات والكراء</span>
            <Receipt className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-xl font-extrabold text-blue-800 font-latin mt-1.5">
            {formatCurrency(totalSalesNetIncome + totalRentalsIncome)}
          </div>
          <div className="text-[11px] text-emerald-700 font-semibold mt-1">
            هامش المبيعات: <span className="font-latin">{formatCurrency(totalSalesMargins)}</span>
          </div>
        </div>

        <div className="bg-surface p-4 rounded-card border border-navy/20 bg-gradient-to-br from-slate-50 to-white shadow-2xs">
          <div className="flex items-center justify-between text-xs font-bold text-navy">
            <span>الصافي بعد خصم الخسائر</span>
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

      {/* التبويبات الداخلية وأدوات الفلترة والإجراءات */}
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
              الإيرادات المتنوعة ({monthFilteredRevenues.length})
            </button>
            <button
              onClick={() => setActiveSubTab('losses')}
              className={`px-4 py-2 rounded-full text-xs font-bold border transition-all ${
                activeSubTab === 'losses'
                  ? 'bg-rose-700 text-white border-rose-700 shadow-xs'
                  : 'bg-white text-rose-700 border-rose-200 hover:bg-rose-50'
              }`}
            >
              الخسائر المسجلة ({monthFilteredLosses.length})
            </button>
            <button
              onClick={() => setActiveSubTab('sales_linked')}
              className={`px-4 py-2 rounded-full text-xs font-bold border transition-all ${
                activeSubTab === 'sales_linked'
                  ? 'bg-navy text-white border-navy shadow-xs'
                  : 'bg-white text-text-secondary border-border hover:bg-page'
              }`}
            >
              ربط بالسيارات والمبيعات ({monthFilteredSales.length})
            </button>
            <button
              onClick={() => setActiveSubTab('unified')}
              className={`px-4 py-2 rounded-full text-xs font-bold border transition-all ${
                activeSubTab === 'unified'
                  ? 'bg-navy text-white border-navy shadow-xs'
                  : 'bg-white text-text-secondary border-border hover:bg-page'
              }`}
            >
              السجل الموحد ({unifiedStream.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link to="/reports">
              <Button variant="secondary" size="sm" icon={<BarChart3 className="w-4 h-4 text-primary" />}>
                التقارير المالية
              </Button>
            </Link>
            <Button variant="secondary" size="sm" icon={<Download className="w-4 h-4" />} onClick={exportRevenuesCSV}>
              تصدير CSV
            </Button>
            {/* زر إضافة الخسائر يدوياً وحده */}
            <Button
              variant="danger"
              icon={<TrendingDown className="w-4 h-4" />}
              onClick={() => openCreateLossModal()}
            >
              إضافة الخسائر
            </Button>
            <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={() => openCreateModal()}>
              تسجيل إيراد جديد
            </Button>
          </div>
        </div>

        {/* فلاتر التصنيف */}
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

        {activeSubTab === 'losses' && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setLossCategoryFilter('all')}
              className={`px-3 py-1 rounded-full text-[11px] font-bold border ${
                lossCategoryFilter === 'all'
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'bg-white text-text-secondary border-border hover:bg-page'
              }`}
            >
              كل الخسائر
            </button>
            {(Object.keys(LOSS_CATEGORIES) as LossCategory[]).map((cat) => (
              <button
                key={cat}
                onClick={() => setLossCategoryFilter(cat)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold border ${
                  lossCategoryFilter === cat
                    ? 'bg-rose-600 text-white border-rose-600'
                    : 'bg-white text-text-secondary border-border hover:bg-page'
                }`}
              >
                {LOSS_CATEGORIES[cat].label}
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

      {/* التبويب 1: الإيرادات المتنوعة */}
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

      {/* التبويب 2: سجل الخسائر المسجلة */}
      {activeSubTab === 'losses' && (
        <div className="bg-surface rounded-card border border-rose-200 overflow-hidden shadow-xs">
          {loading ? (
            <div className="p-8 text-center text-xs text-text-muted">جاري تحميل الخسائر...</div>
          ) : filteredLosses.length === 0 ? (
            <div className="p-12 text-center">
              <AlertTriangle className="w-12 h-12 text-rose-400 mx-auto mb-3 opacity-45" />
              <h4 className="text-sm font-bold text-text-primary">لا توجد خسائر مسجلة في هذه الفترة</h4>
              <p className="text-xs text-text-muted mt-1">
                يمكنك الضغط على زر «إضافة الخسائر» لتسجيل أي خسارة يدوياً أو ربطها بسيارة أو عملية بيع.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-rose-50/70 border-b border-rose-200 text-rose-950 font-semibold">
                  <tr>
                    <th className="px-4 py-3">المرجع والتاريخ</th>
                    <th className="px-4 py-3">تصنيف الخسارة</th>
                    <th className="px-4 py-3">البيان والسيارة / العقد المرتبط</th>
                    <th className="px-4 py-3">طريقة التسوية</th>
                    <th className="px-4 py-3">قيمة الخسارة (د.ج)</th>
                    <th className="px-4 py-3 text-center">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-divider">
                  {filteredLosses.map((item) => {
                    const cfg = LOSS_CATEGORIES[item.category] || LOSS_CATEGORIES.other_loss;
                    return (
                      <tr key={item.id} className="hover:bg-rose-50/30 transition-colors">
                        <td className="px-4 py-3">
                          <div className="font-mono font-bold text-rose-700 font-latin">
                            {item.reference_number}
                          </div>
                          <div className="text-[11px] text-text-muted font-latin">
                            {formatDate(item.loss_date)}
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
                        <td className="px-4 py-3 text-text-secondary">
                          {PAYMENT_METHOD_LABELS[item.payment_method] || 'نقداً'}
                        </td>
                        <td className="px-4 py-3 font-latin font-extrabold text-rose-700 text-[13px]">
                          - {formatCurrency(item.amount)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => openEditLossModal(item)}
                              className="p-1.5 rounded-[6px] border border-border text-text-secondary hover:text-amber-700 hover:border-amber-400 bg-white"
                              title="تعديل الخسارة"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setLossToDelete(item)}
                              className="p-1.5 rounded-[6px] border border-border text-text-muted hover:text-rose-600 hover:border-rose-300 bg-white"
                              title="حذف الخسارة"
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

      {/* التبويب 3: الربط بالسيارات والمبيعات (مع زر إضافة إيراد وزر إضافة خسارة بجانب كل سيارة) */}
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
                    <th className="px-4 py-3">إيرادات إضافية</th>
                    <th className="px-4 py-3">خسائر مسجلة</th>
                    <th className="px-4 py-3">الهامش الصافي للعقد</th>
                    <th className="px-4 py-3 text-center">إجراءات (إيراد / خسارة)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-divider">
                  {monthFilteredSales.map((s) => {
                    const netSale = s.sale_price - (s.discount || 0);
                    const linkedExtras = revenues
                      .filter((r) => r.sale_id === s.id || r.vehicle_id === s.vehicle_id)
                      .reduce((sum, r) => sum + r.amount, 0);
                    const linkedLosses = losses
                      .filter((l) => l.sale_id === s.id || l.vehicle_id === s.vehicle_id)
                      .reduce((sum, l) => sum + l.amount, 0);
                    const v = vehicles.find((item) => item.id === s.vehicle_id);
                    const totalCost = (v?.purchase_price || 0) + (v?.extra_costs || 0);
                    const combinedMargin = v?.purchase_price
                      ? netSale + linkedExtras - totalCost - linkedLosses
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
                        <td className="px-4 py-3 font-latin font-bold text-emerald-700">
                          {linkedExtras > 0 ? `+ ${formatCurrency(linkedExtras)}` : '—'}
                        </td>
                        <td className="px-4 py-3 font-latin font-bold text-rose-700">
                          {linkedLosses > 0 ? `- ${formatCurrency(linkedLosses)}` : '—'}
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
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-center gap-1.5 flex-wrap">
                            <button
                              onClick={() => openCreateModal(s)}
                              className="px-2.5 py-1.5 rounded-[6px] bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-[11px] transition-colors"
                            >
                              + إيراد
                            </button>
                            <button
                              onClick={() => openCreateLossModal(s)}
                              className="px-2.5 py-1.5 rounded-[6px] bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 font-bold text-[11px] transition-colors"
                            >
                              + إضافة خسارة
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

      {/* التبويب 4: السجل الموحد لكافة المداخيل والخسائر */}
      {activeSubTab === 'unified' && (
        <div className="bg-surface rounded-card border border-border overflow-hidden shadow-xs">
          {unifiedStream.length === 0 ? (
            <div className="p-12 text-center text-xs text-text-muted">
              لا توجد عمليات مسجلة.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-page border-b border-border text-text-secondary font-semibold">
                  <tr>
                    <th className="px-4 py-3">التاريخ</th>
                    <th className="px-4 py-3">المرجع</th>
                    <th className="px-4 py-3">المصدر / النوع</th>
                    <th className="px-4 py-3">التفاصيل</th>
                    <th className="px-4 py-3">الطرف / العقد</th>
                    <th className="px-4 py-3">القيمة (د.ج)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-divider">
                  {unifiedStream.map((row) => (
                    <tr
                      key={row.id}
                      className={`hover:bg-page/50 ${row.isLoss ? 'bg-rose-50/20' : ''}`}
                    >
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
                      <td
                        className={`px-4 py-3 font-latin font-extrabold ${
                          row.isLoss ? 'text-rose-700' : 'text-emerald-700'
                        }`}
                      >
                        {row.isLoss ? '-' : '+'} {formatCurrency(row.amount)}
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

          <div className="p-3 bg-page rounded-[8px] border border-border space-y-2.5">
            <div className="text-xs font-bold text-navy flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-primary" />
              <span>ربط بالمبيعات أو بمركبة (اختياري):</span>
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

      {/* نافذة تسجيل / تعديل خسارة */}
      <Modal
        isOpen={isLossModalOpen}
        onClose={() => setIsLossModalOpen(false)}
        title={editingLoss ? 'تعديل سجل الخسارة' : 'تسجيل خسارة جديدة (يدوياً أو مرتبطة بسيارة)'}
        maxWidth="lg"
      >
        <form onSubmit={handleLossSubmit} className="space-y-4">
          {lossFormError && (
            <div className="p-3 rounded-[8px] bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              {lossFormError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-2">
              سبب / تصنيف الخسارة <span className="text-rose-600">*</span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(LOSS_CATEGORIES) as LossCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleLossCategoryPick(cat)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                    lossCategory === cat
                      ? 'bg-rose-600 text-white border-rose-600 shadow-2xs'
                      : 'bg-page text-text-secondary border-border hover:bg-slate-100'
                  }`}
                >
                  {LOSS_CATEGORIES[cat].label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="بيان الخسارة / التفاصيل"
              isRequired
              placeholder="مثال: تعويض زبون، فارق بيع، عطب مفاجئ..."
              value={lossTitle}
              onChange={(e) => setLossTitle(e.target.value)}
            />
            <Input
              label="قيمة الخسارة (د.ج)"
              isRequired
              type="number"
              dir="ltr"
              suffixElement="د.ج"
              placeholder="مثال: 50000"
              value={lossAmount}
              onChange={(e) => setLossAmount(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="تاريخ تسجيل الخسارة"
              type="date"
              value={lossDate}
              onChange={(e) => setLossDate(e.target.value)}
            />
            <Select
              label="طريقة التسوية"
              value={lossPaymentMethod}
              onChange={(e) => setLossPaymentMethod(e.target.value as PaymentMethod)}
              options={[
                { value: 'cash', label: 'نقداً من الصندوق' },
                { value: 'bank_transfer', label: 'تحويل بنكي / CCP' },
                { value: 'cheque', label: 'شيك' },
                { value: 'other', label: 'خصم محاسبي / أخرى' },
              ]}
            />
          </div>

          <div className="p-3 bg-rose-50/40 rounded-[8px] border border-rose-200 space-y-2.5">
            <div className="text-xs font-bold text-rose-950 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-rose-600" />
              <span>ربط الخسارة بسيارة أو بعقد بيع (اختياري — اتركه فارغاً للخسائر العامة):</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                label="ربط بسيارة محددة"
                value={lossVehicleId}
                onChange={(e) => setLossVehicleId(e.target.value)}
                options={vehicles.map((v) => ({
                  value: v.id,
                  label: `${v.brand} ${v.model} (${v.manufacture_year || ''})`,
                }))}
                placeholder="— بدون ربط بسيارة (خسارة عامة) —"
              />
              <Select
                label="أو ربط بعقد بيع"
                value={lossSaleId}
                onChange={(e) => {
                  const sId = e.target.value;
                  setLossSaleId(sId);
                  const found = sales.find((s) => s.id === sId);
                  if (found) setLossVehicleId(found.vehicle_id);
                }}
                options={sales.map((s) => ({
                  value: s.id,
                  label: `${s.reference_number} — ${s.vehicle?.brand || ''} ${s.vehicle?.model || ''}`,
                }))}
                placeholder="— بدون ربط بعقد بيع —"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-1">
              ملاحظات إضافية (اختياري)
            </label>
            <textarea
              rows={2}
              value={lossNotes}
              onChange={(e) => setLossNotes(e.target.value)}
              placeholder="سجل سبب الخسارة أو تفاصيلها للرجوع إليها في التقارير..."
              className="w-full rounded-[8px] border border-border bg-white p-2.5 text-xs text-text-primary focus:border-rose-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-divider">
            <Button type="button" variant="secondary" onClick={() => setIsLossModalOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" variant="danger" isLoading={isSubmitting}>
              {editingLoss ? 'حفظ تعديل الخسارة' : 'تأكيد وتسجيل الخسارة'}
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

      {/* تأكيد حذف خسارة */}
      <Modal
        isOpen={Boolean(lossToDelete)}
        onClose={() => setLossToDelete(null)}
        title="تأكيد حذف الخسارة"
        maxWidth="sm"
      >
        <div className="space-y-4 text-xs">
          <p className="text-text-secondary">
            هل أنت متأكد من حذف سجل الخسارة{' '}
            <strong className="text-text-primary">{lossToDelete?.title}</strong>؟
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setLossToDelete(null)}>
              تراجع
            </Button>
            <Button variant="danger" onClick={handleConfirmDeleteLoss} isLoading={isSubmitting}>
              حذف نهائياً
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
