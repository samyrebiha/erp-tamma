import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Plus,
  Search,
  Phone,
  MessageCircle,
  Copy,
  Check,
  Printer,
  Trash2,
  Edit3,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Wallet,
  History,
  User,
  Car,
  AlertCircle,
  ArrowUpRight,
} from 'lucide-react';
import { api } from '../../lib/api';
import { DebtorRecord, Customer, Vehicle, Sale, PaymentRecord, PaymentMethod } from '../../types';
import { formatCurrency, formatDate } from '../../lib/utils';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Modal } from '../../components/ui/Modal';
import { PAYMENT_METHOD_LABELS } from '../../lib/constants';

const QUICK_REASONS = [
  'باقي ثمن سيارة',
  'فرق تبادل (Soulte)',
  'مصاريف بطاقة رمادية / وثائق',
  'مستحقات كراء سيارة',
  'دين / كريدي حر',
];

export const DebtorsPage: React.FC = () => {
  const [debtors, setDebtors] = useState<DebtorRecord[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [salePayments, setSalePayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [filterTab, setFilterTab] = useState<'active' | 'all' | 'overdue' | 'paid' | 'sales'>('active');
  const [copiedPhoneId, setCopiedPhoneId] = useState<string | null>(null);

  // نافذة إضافة / تعديل مديون (كريدي)
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingDebtor, setEditingDebtor] = useState<DebtorRecord | null>(null);
  const [personMode, setPersonMode] = useState<'custom' | 'customer'>('custom');
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [debtorName, setDebtorName] = useState('');
  const [debtorPhone, setDebtorPhone] = useState('');
  const [reason, setReason] = useState('باقي ثمن سيارة');
  const [vehicleInfo, setVehicleInfo] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [paidAmount, setPaidAmount] = useState('0');
  const [debtDate, setDebtDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // نافذة تسديد دفعة (تنقيص من لكريدي)
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [payingDebtor, setPayingDebtor] = useState<DebtorRecord | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payDate, setPayDate] = useState(new Date().toISOString().split('T')[0]);
  const [payMethod, setPayMethod] = useState<PaymentMethod>('cash');
  const [payNotes, setPayNotes] = useState('');
  const [payError, setPayError] = useState<string | null>(null);

  // نافذة سجل دفعات المديون
  const [historyDebtor, setHistoryDebtor] = useState<DebtorRecord | null>(null);

  // نافذة تأكيد الحذف
  const [debtorToDelete, setDebtorToDelete] = useState<DebtorRecord | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    try {
      setLoading(true);
      const [dData, cData, vData, sData, pData] = await Promise.all([
        api.getDebtors(),
        api.getCustomers(),
        api.getVehicles(),
        api.getSales(),
        api.getPayments(),
      ]);
      setDebtors(dData);
      setCustomers(cData);
      setVehicles(vData);
      setSales(sData);
      setSalePayments(pData);
    } catch (err) {
      console.error('Error loading debtors:', err);
    } finally {
      setLoading(false);
    }
  };

  const todayStr = new Date().toISOString().split('T')[0];

  const isOverdue = (d: DebtorRecord) => {
    const remaining = Math.max(0, d.total_amount - d.paid_amount);
    return remaining > 0 && Boolean(d.due_date && d.due_date < todayStr);
  };

  // حساب ديون المبيعات غير المسددة (لعرضها في تبويب ديون المبيعات وفي الإحصائيات الشاملة)
  const unpaidSalesList = sales
    .map((sale) => {
      const sp = salePayments.filter((p) => p.sale_id === sale.id);
      const addPaid = sp.reduce((s, p) => s + p.amount, 0);
      const net = sale.sale_price - (sale.discount || 0);
      const totalPaid = sale.payment_status === 'paid' && addPaid === 0 ? net : addPaid;
      const remaining = Math.max(0, net - totalPaid);
      return { sale, net, totalPaid, remaining };
    })
    .filter((item) => item.remaining > 0);

  // إحصائيات دفتر لكريدي
  const totalLedgerRemaining = debtors.reduce(
    (sum, d) => sum + Math.max(0, d.total_amount - d.paid_amount),
    0
  );
  const totalSalesRemaining = unpaidSalesList.reduce((sum, s) => sum + s.remaining, 0);
  const activeDebtorsCount = debtors.filter((d) => d.total_amount - d.paid_amount > 0).length;
  const overdueDebtorsCount = debtors.filter((d) => isOverdue(d)).length;
  const totalCollectedLedger = debtors.reduce((sum, d) => sum + (d.paid_amount || 0), 0);

  const copyPhone = (phone: string, id: string) => {
    navigator.clipboard.writeText(phone);
    setCopiedPhoneId(id);
    setTimeout(() => setCopiedPhoneId(null), 2000);
  };

  const getWhatsAppReminderUrl = (d: DebtorRecord) => {
    const remaining = Math.max(0, d.total_amount - d.paid_amount);
    const cleanDigits = d.debtor_phone.replace(/\D/g, '');
    const intlPhone = cleanDigits.startsWith('0')
      ? `213${cleanDigits.slice(1)}`
      : cleanDigits;
    const msg = `السلام عليكم السيد ${d.debtor_name}، تحية طيبة من معرض حسونة أوتو (الوادي). نود تذكيركم بالمبلغ المتبقي في ذمتكم وقدره ${formatCurrency(remaining)} بخصوص (${d.reason}${d.vehicle_info ? ` - ${d.vehicle_info}` : ''}). بارك الله فيكم.`;
    return `https://wa.me/${intlPhone}?text=${encodeURIComponent(msg)}`;
  };

  const openCreateModal = () => {
    setEditingDebtor(null);
    setPersonMode('custom');
    setSelectedCustomerId('');
    setDebtorName('');
    setDebtorPhone('');
    setReason('باقي ثمن سيارة');
    setVehicleInfo('');
    setTotalAmount('');
    setPaidAmount('0');
    setDebtDate(new Date().toISOString().split('T')[0]);
    setDueDate('');
    setNotes('');
    setFormError(null);
    setIsFormModalOpen(true);
  };

  const openEditModal = (d: DebtorRecord) => {
    setEditingDebtor(d);
    setPersonMode('custom');
    setDebtorName(d.debtor_name);
    setDebtorPhone(d.debtor_phone);
    setReason(d.reason);
    setVehicleInfo(d.vehicle_info || '');
    setTotalAmount(d.total_amount.toString());
    setPaidAmount(d.paid_amount.toString());
    setDebtDate(d.debt_date);
    setDueDate(d.due_date || '');
    setNotes(d.notes || '');
    setFormError(null);
    setIsFormModalOpen(true);
  };

  const handleSelectCustomer = (custId: string) => {
    setSelectedCustomerId(custId);
    const found = customers.find((c) => c.id === custId);
    if (found) {
      setDebtorName(found.full_name);
      setDebtorPhone(found.phone);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!debtorName.trim()) {
      setFormError('يرجى كتابة اسم المديون');
      return;
    }
    const totalNum = Number(totalAmount);
    if (!totalNum || totalNum <= 0) {
      setFormError('يرجى إدخال إجمالي مبلغ الكريدي بشكل صحيح');
      return;
    }

    try {
      setIsSubmitting(true);
      if (editingDebtor) {
        await api.updateDebtor(editingDebtor.id, {
          debtor_name: debtorName.trim(),
          debtor_phone: debtorPhone.trim() || '—',
          reason: reason.trim() || 'كريدي',
          vehicle_info: vehicleInfo.trim() || null,
          total_amount: totalNum,
          debt_date: debtDate,
          due_date: dueDate || null,
          notes: notes.trim() || null,
        });
      } else {
        await api.createDebtor({
          debtor_name: debtorName.trim(),
          debtor_phone: debtorPhone.trim() || '—',
          customer_id: personMode === 'customer' && selectedCustomerId ? selectedCustomerId : null,
          reason: reason.trim() || 'كريدي',
          vehicle_info: vehicleInfo.trim() || null,
          total_amount: totalNum,
          paid_amount: Number(paidAmount) || 0,
          debt_date: debtDate,
          due_date: dueDate || null,
          notes: notes.trim() || null,
        });
      }

      setIsFormModalOpen(false);
      await loadAll();
    } catch (err: any) {
      setFormError(err.message || 'حدث خطأ أثناء حفظ سجل الكريدي');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openPayModal = (d: DebtorRecord) => {
    const remaining = Math.max(0, d.total_amount - d.paid_amount);
    setPayingDebtor(d);
    setPayAmount(remaining > 0 ? remaining.toString() : '');
    setPayDate(new Date().toISOString().split('T')[0]);
    setPayMethod('cash');
    setPayNotes('');
    setPayError(null);
    setIsPayModalOpen(true);
  };

  const handlePaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingDebtor) return;
    setPayError(null);

    const amountNum = Number(payAmount);
    const remaining = Math.max(0, payingDebtor.total_amount - payingDebtor.paid_amount);
    if (!amountNum || amountNum <= 0) {
      setPayError('يرجى إدخال مبلغ الدفعة بالدينار الجزائري');
      return;
    }
    if (amountNum > remaining) {
      setPayError(`المبلغ المدخل أكبر من الباقي في ذمة المديون (${formatCurrency(remaining)})`);
      return;
    }

    try {
      setIsSubmitting(true);
      await api.addDebtorPayment(payingDebtor.id, {
        amount: amountNum,
        payment_date: payDate,
        payment_method: payMethod,
        notes: payNotes.trim() || null,
      });
      setIsPayModalOpen(false);
      setPayingDebtor(null);
      await loadAll();
    } catch (err: any) {
      setPayError(err.message || 'تعذر تسجيل الدفعة');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!debtorToDelete) return;
    try {
      setIsSubmitting(true);
      await api.deleteDebtor(debtorToDelete.id);
      setIsDeleteModalOpen(false);
      setDebtorToDelete(null);
      await loadAll();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // تصفية السجلات بحسب التبويب والبحث
  const filteredDebtors = debtors.filter((d) => {
    const remaining = Math.max(0, d.total_amount - d.paid_amount);
    if (filterTab === 'active' && remaining <= 0) return false;
    if (filterTab === 'overdue' && !isOverdue(d)) return false;
    if (filterTab === 'paid' && remaining > 0) return false;

    if (search.trim()) {
      const q = search.toLowerCase().trim();
      return (
        d.debtor_name.toLowerCase().includes(q) ||
        d.debtor_phone.includes(q) ||
        d.reason.toLowerCase().includes(q) ||
        (d.vehicle_info && d.vehicle_info.toLowerCase().includes(q)) ||
        d.reference_number.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const previewRemaining = Math.max(
    0,
    (Number(totalAmount) || 0) - (editingDebtor ? editingDebtor.paid_amount : Number(paidAmount) || 0)
  );

  return (
    <div className="space-y-6">
      {/* بطاقات ملخص لكريدي والديون */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-surface p-4 rounded-card border border-rose-200 bg-gradient-to-br from-rose-50/50 to-white shadow-2xs">
          <div className="flex items-center justify-between text-xs text-rose-800 font-semibold">
            <span>إجمالي لكريدي المتبقي (الدفتر)</span>
            <BookOpen className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-xl font-extrabold text-rose-700 font-latin mt-1.5">
            {formatCurrency(totalLedgerRemaining)}
          </div>
          <div className="text-[11px] text-text-muted mt-1">
            في ذمة <strong className="font-latin text-text-primary">{activeDebtorsCount}</strong> مديون نشط
          </div>
        </div>

        <div className="bg-surface p-4 rounded-card border border-amber-200 bg-gradient-to-br from-amber-50/40 to-white shadow-2xs">
          <div className="flex items-center justify-between text-xs text-amber-900 font-semibold">
            <span>متأخرون عن موعد السداد</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-xl font-extrabold text-amber-700 font-latin mt-1.5">
            {overdueDebtorsCount} <span className="text-xs font-sans font-semibold">مديون</span>
          </div>
          <div className="text-[11px] text-text-muted mt-1">تجاوزوا تاريخ الوعد بالدفع</div>
        </div>

        <div className="bg-surface p-4 rounded-card border border-emerald-200 bg-gradient-to-br from-emerald-50/40 to-white shadow-2xs">
          <div className="flex items-center justify-between text-xs text-emerald-900 font-semibold">
            <span>المبالغ المحصلة من لكريدي</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-extrabold text-emerald-700 font-latin mt-1.5">
            {formatCurrency(totalCollectedLedger)}
          </div>
          <div className="text-[11px] text-text-muted mt-1">مجموع الدفعات المستلمة بالدفتر</div>
        </div>

        <div className="bg-surface p-4 rounded-card border border-border shadow-2xs">
          <div className="flex items-center justify-between text-xs text-text-secondary font-semibold">
            <span>ديون عقود المبيعات (التقسيط)</span>
            <Wallet className="w-4 h-4 text-primary" />
          </div>
          <div className="text-xl font-extrabold text-navy font-latin mt-1.5">
            {formatCurrency(totalSalesRemaining)}
          </div>
          <div className="text-[11px] text-text-muted mt-1">
            باقي مبيعات السيارات ({unpaidSalesList.length} عقد)
          </div>
        </div>
      </div>

      {/* شريط الفلاتر والبحث وزر إضافة مديون جديد */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'active', label: `المديونون النشطون (${activeDebtorsCount})` },
            { id: 'overdue', label: `متأخرون عن الموعد (${overdueDebtorsCount})` },
            { id: 'paid', label: 'مسدد / خالص' },
            { id: 'all', label: 'كافة سجلات الدفتر' },
            { id: 'sales', label: `ديون عقود البيع (${unpaidSalesList.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterTab(tab.id as any)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all border ${
                filterTab === tab.id
                  ? 'bg-navy text-white border-navy shadow-xs'
                  : 'bg-white text-text-secondary border-border hover:bg-page hover:text-text-primary'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="bg-surface rounded-card border border-border p-4 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-text-muted absolute right-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث باسم المديون، رقم الهاتف، السيارة، أو سبب الكريدي..."
              className="w-full rounded-[8px] border border-border bg-page pr-10 pl-3.5 py-2 text-xs text-text-primary placeholder:text-text-muted focus:bg-white focus:border-primary focus:outline-none"
            />
          </div>

          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={openCreateModal}
          >
            إضافة مديون جديد (تسجيل كريدي)
          </Button>
        </div>
      </div>

      {/* عرض جدول ديون عقود المبيعات إذا اختار تبويب sales */}
      {filterTab === 'sales' ? (
        <div className="bg-surface rounded-card border border-border overflow-hidden shadow-xs">
          {unpaidSalesList.length === 0 ? (
            <div className="p-12 text-center">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2 opacity-70" />
              <h4 className="text-sm font-bold text-text-primary">لا توجد ديون متبقية في عقود البيع</h4>
              <p className="text-xs text-text-muted mt-1">كافة مبيعات السيارات مسددة بالكامل.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-page border-b border-border text-text-secondary font-semibold">
                  <tr>
                    <th className="px-4 py-3">رقم العقد</th>
                    <th className="px-4 py-3">الزبون المديون</th>
                    <th className="px-4 py-3">السيارة المباعة</th>
                    <th className="px-4 py-3">الصافي المتفق عليه</th>
                    <th className="px-4 py-3">المدفوع</th>
                    <th className="px-4 py-3">الباقي (لكريدي)</th>
                    <th className="px-4 py-3 text-center">إدارة الدفعات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-divider">
                  {unpaidSalesList.map(({ sale, net, totalPaid, remaining }) => (
                    <tr key={sale.id} className="hover:bg-page/50">
                      <td className="px-4 py-3 font-mono font-bold text-primary font-latin">
                        {sale.reference_number}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-text-primary">{sale.customer?.full_name || '—'}</div>
                        <div className="text-[11px] text-text-muted font-latin">{sale.customer?.phone || ''}</div>
                      </td>
                      <td className="px-4 py-3 font-semibold">
                        {sale.vehicle ? `${sale.vehicle.brand} ${sale.vehicle.model}` : '—'}
                      </td>
                      <td className="px-4 py-3 font-latin font-semibold">{formatCurrency(net)}</td>
                      <td className="px-4 py-3 font-latin text-emerald-700 font-semibold">
                        {formatCurrency(totalPaid)}
                      </td>
                      <td className="px-4 py-3 font-latin font-extrabold text-rose-700">
                        {formatCurrency(remaining)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Link
                          to="/installments"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[6px] bg-primary-soft text-primary font-bold hover:bg-blue-100 transition-colors"
                        >
                          <span>تسديد قسط</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        /* جدول دفتر المديونين الرئيسي (لكريدي) */
        <div className="bg-surface rounded-card border border-border overflow-hidden shadow-xs">
          {loading ? (
            <div className="p-8 text-center text-xs text-text-muted">جاري تحميل دفتر المديونين...</div>
          ) : filteredDebtors.length === 0 ? (
            <div className="p-12 text-center">
              <BookOpen className="w-12 h-12 text-text-muted mx-auto mb-3 opacity-35" />
              <h4 className="text-sm font-bold text-text-primary">لا يوجد مديونون في هذه القائمة</h4>
              <p className="text-xs text-text-muted mt-1">
                اضغط على زر «إضافة مديون جديد (تسجيل كريدي)» لتدوين أي دين أو باقي مبلغ على زبون.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-page border-b border-border text-text-secondary font-semibold">
                  <tr>
                    <th className="px-4 py-3">المديون والتواصل</th>
                    <th className="px-4 py-3">سبب الكريدي / السيارة</th>
                    <th className="px-4 py-3">إجمالي الدين</th>
                    <th className="px-4 py-3">المدفوع</th>
                    <th className="px-4 py-3">الباقي (لكريدي)</th>
                    <th className="px-4 py-3">التاريخ والاستحقاق</th>
                    <th className="px-4 py-3">الحالة</th>
                    <th className="px-4 py-3 text-center">الإجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-divider">
                  {filteredDebtors.map((d) => {
                    const remaining = Math.max(0, d.total_amount - d.paid_amount);
                    const overdue = isOverdue(d);

                    return (
                      <tr
                        key={d.id}
                        className={`hover:bg-page/50 transition-colors ${
                          overdue ? 'bg-rose-50/30' : ''
                        }`}
                      >
                        {/* المديون ورقم هاتفه وأزرار الاتصال السريع */}
                        <td className="px-4 py-3">
                          <div className="font-bold text-text-primary text-sm flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5 text-primary shrink-0" />
                            <span>{d.debtor_name}</span>
                          </div>
                          {d.debtor_phone && d.debtor_phone !== '—' && (
                            <div className="flex items-center gap-2 mt-1">
                              <a
                                href={`tel:${d.debtor_phone}`}
                                dir="ltr"
                                className="font-latin text-[11px] font-semibold text-text-secondary hover:text-primary flex items-center gap-1"
                                title="اتصال هاتفي"
                              >
                                <Phone className="w-3 h-3 text-emerald-600" />
                                {d.debtor_phone}
                              </a>
                              <button
                                onClick={() => copyPhone(d.debtor_phone, d.id)}
                                className="text-text-muted hover:text-primary"
                                title="نسخ الرقم"
                              >
                                {copiedPhoneId === d.id ? (
                                  <Check className="w-3 h-3 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                              </button>
                              {remaining > 0 && (
                                <a
                                  href={getWhatsAppReminderUrl(d)}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-emerald-600 hover:text-emerald-700"
                                  title="إرسال تذكير عبر واتساب"
                                >
                                  <MessageCircle className="w-3.5 h-3.5" />
                                </a>
                              )}
                            </div>
                          )}
                        </td>

                        {/* السبب والسيارة */}
                        <td className="px-4 py-3">
                          <div className="font-bold text-text-primary">{d.reason}</div>
                          {d.vehicle_info && (
                            <div className="text-[11px] text-primary font-semibold flex items-center gap-1 mt-0.5">
                              <Car className="w-3 h-3" />
                              <span>{d.vehicle_info}</span>
                            </div>
                          )}
                          {d.notes && (
                            <div className="text-[10px] text-text-muted mt-0.5 max-w-[200px] truncate" title={d.notes}>
                              ملاحظة: {d.notes}
                            </div>
                          )}
                        </td>

                        {/* إجمالي الدين */}
                        <td className="px-4 py-3 font-latin font-bold text-text-primary">
                          {formatCurrency(d.total_amount)}
                        </td>

                        {/* المدفوع */}
                        <td className="px-4 py-3 font-latin font-semibold text-emerald-700">
                          {formatCurrency(d.paid_amount)}
                        </td>

                        {/* الباقي (لكريدي) */}
                        <td className="px-4 py-3">
                          <span
                            className={`font-latin font-extrabold text-[13px] ${
                              remaining > 0 ? 'text-rose-700' : 'text-emerald-700'
                            }`}
                          >
                            {formatCurrency(remaining)}
                          </span>
                        </td>

                        {/* التواريخ */}
                        <td className="px-4 py-3">
                          <div className="text-text-secondary">سُجّل: {formatDate(d.debt_date)}</div>
                          {d.due_date && (
                            <div
                              className={`text-[11px] font-semibold mt-0.5 ${
                                overdue ? 'text-rose-600 font-bold' : 'text-amber-700'
                              }`}
                            >
                              الأجل: {formatDate(d.due_date)} {overdue && '⚠️ متأخر'}
                            </div>
                          )}
                        </td>

                        {/* الحالة */}
                        <td className="px-4 py-3">
                          {remaining === 0 ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3" />
                              خالص
                            </span>
                          ) : d.paid_amount > 0 ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                              <Clock className="w-3 h-3" />
                              مسدد جزئياً
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                              <AlertCircle className="w-3 h-3" />
                              كريدي غير مسدد
                            </span>
                          )}
                        </td>

                        {/* الإجراءات */}
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-center gap-1.5">
                            {remaining > 0 && (
                              <button
                                onClick={() => openPayModal(d)}
                                className="px-2.5 py-1.5 rounded-[6px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] transition-colors shadow-2xs"
                                title="تسديد دفعة أو تصفية الكريدي"
                              >
                                تسديد دفعة
                              </button>
                            )}

                            <button
                              onClick={() => setHistoryDebtor(d)}
                              className="p-1.5 rounded-[6px] border border-border text-text-secondary hover:text-primary hover:border-primary bg-white transition-colors"
                              title="سجل الدفعات والتفاصيل"
                            >
                              <History className="w-4 h-4" />
                            </button>

                            <Link to={`/debtors/${d.id}/print`}>
                              <button
                                className="p-1.5 rounded-[6px] border border-border text-text-secondary hover:text-navy hover:border-navy bg-white transition-colors"
                                title="طباعة كشف حساب / وصل لكريدي A4"
                              >
                                <Printer className="w-4 h-4" />
                              </button>
                            </Link>

                            <button
                              onClick={() => openEditModal(d)}
                              className="p-1.5 rounded-[6px] border border-border text-text-secondary hover:text-amber-700 hover:border-amber-400 bg-white transition-colors"
                              title="تعديل البيانات"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>

                            <button
                              onClick={() => {
                                setDebtorToDelete(d);
                                setIsDeleteModalOpen(true);
                              }}
                              className="p-1.5 rounded-[6px] border border-border text-text-muted hover:text-rose-600 hover:border-rose-300 bg-white transition-colors"
                              title="حذف السجل"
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

      {/* نافذة تسجيل كريدي جديد أو تعديل مديون */}
      <Modal
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        title={editingDebtor ? 'تعديل بيانات المديون (لكريدي)' : 'إضافة مديون جديد إلى دفتر لكريدي'}
        maxWidth="lg"
      >
        <form onSubmit={handleFormSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-[8px] bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              {formError}
            </div>
          )}

          {!editingDebtor && (
            <div className="p-3 bg-page rounded-[8px] border border-border space-y-2.5">
              <div className="flex items-center gap-4 text-xs font-semibold">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    checked={personMode === 'custom'}
                    onChange={() => setPersonMode('custom')}
                    className="text-primary"
                  />
                  <span>كتابة اسم المديون مباشرة</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-primary">
                  <input
                    type="radio"
                    checked={personMode === 'customer'}
                    onChange={() => setPersonMode('customer')}
                    className="text-primary"
                  />
                  <span>اختيار من الزبائن المسجلين</span>
                </label>
              </div>

              {personMode === 'customer' && (
                <Select
                  label="اختر الزبون لملء بياناته تلقائياً"
                  value={selectedCustomerId}
                  onChange={(e) => handleSelectCustomer(e.target.value)}
                  options={customers.map((c) => ({
                    value: c.id,
                    label: `${c.full_name} (${c.phone})`,
                  }))}
                  placeholder="— حدد الزبون من القائمة —"
                />
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="اسم المديون الكامل"
              isRequired
              placeholder="مثال: محمد بن عمر"
              value={debtorName}
              onChange={(e) => setDebtorName(e.target.value)}
            />
            <Input
              label="رقم هاتف المديون"
              type="tel"
              dir="ltr"
              placeholder="مثال: 0661234567"
              value={debtorPhone}
              onChange={(e) => setDebtorPhone(e.target.value)}
            />
          </div>

          {/* سبب الكريدي مع اقتراحات سريعة */}
          <div>
            <Input
              label="سبب الكريدي / البيان"
              isRequired
              placeholder="مثال: باقي ثمن سيارة، فرق تبادل، مصاريف وثائق..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {QUICK_REASONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setReason(r)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                    reason === r
                      ? 'bg-primary text-white border-primary'
                      : 'bg-page text-text-secondary border-border hover:bg-slate-100'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {/* ربط اختياري بسيارة أو وصف المركبة */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="السيارة المعنية (اختياري)"
              placeholder="مثال: Golf 8 2022 أو رقم اللوحة..."
              value={vehicleInfo}
              onChange={(e) => setVehicleInfo(e.target.value)}
            />
            <Select
              label="أو اختر سيارة من سجل المعرض"
              value=""
              onChange={(e) => {
                const v = vehicles.find((item) => item.id === e.target.value);
                if (v) {
                  setVehicleInfo(`${v.brand} ${v.model} (${v.manufacture_year || ''})`);
                }
              }}
              options={vehicles.map((v) => ({
                value: v.id,
                label: `${v.brand} ${v.model} ${v.manufacture_year || ''} (${v.color || ''})`,
              }))}
              placeholder="— اختيار سريع لسيارة —"
            />
          </div>

          {/* المبالغ المالية */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="إجمالي مبلغ الكريدي / الدين (د.ج)"
              isRequired
              type="number"
              dir="ltr"
              suffixElement="د.ج"
              placeholder="مثال: 350000"
              value={totalAmount}
              onChange={(e) => setTotalAmount(e.target.value)}
            />

            {!editingDebtor && (
              <Input
                label="مبلغ مدفوع مسبقاً / تسبيق (إن وجد)"
                type="number"
                dir="ltr"
                suffixElement="د.ج"
                placeholder="0"
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
              />
            )}
          </div>

          {/* معاينة الصافي المتبقي في الذمة */}
          {Number(totalAmount) > 0 && (
            <div className="p-3 rounded-[8px] bg-rose-50/70 border border-rose-200 flex items-center justify-between text-xs">
              <span className="font-bold text-rose-950">المبلغ الصافي المتبقي في ذمة المديون (لكريدي):</span>
              <span className="font-latin font-black text-base text-rose-700">
                {formatCurrency(previewRemaining)}
              </span>
            </div>
          )}

          {/* التواريخ */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="تاريخ تسجيل الكريدي"
              type="date"
              value={debtDate}
              onChange={(e) => setDebtDate(e.target.value)}
            />
            <Input
              label="تاريخ الوعد بالسداد / الأجل (اختياري)"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>

          {/* ملاحظات وضمانات */}
          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-1">
              ملاحظات أو ضمانات مستلمة (شيك ضمان، وثيقة، شاهد...)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="اكتب أي تفاصيل إضافية حول الاتفاق أو الضمان..."
              className="w-full rounded-[8px] border border-border bg-white p-2.5 text-xs text-text-primary focus:border-primary focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-divider">
            <Button type="button" variant="secondary" onClick={() => setIsFormModalOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting}>
              {editingDebtor ? 'حفظ التعديلات' : 'حفظ في دفتر لكريدي'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* نافذة تسديد دفعة / تنقيص من لكريدي */}
      <Modal
        isOpen={isPayModalOpen}
        onClose={() => setIsPayModalOpen(false)}
        title="تسديد دفعة وتنقيص من لكريدي"
        maxWidth="md"
      >
        {payingDebtor && (
          <form onSubmit={handlePaySubmit} className="space-y-4">
            <div className="p-3 bg-page rounded-[8px] border border-border space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-text-muted">المديون:</span>
                <span className="font-bold text-text-primary">{payingDebtor.debtor_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">السبب:</span>
                <span className="font-semibold">{payingDebtor.reason}</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-divider">
                <span className="font-bold text-rose-800">الباقي الحالي في الذمة:</span>
                <span className="font-latin font-extrabold text-rose-700 text-sm">
                  {formatCurrency(Math.max(0, payingDebtor.total_amount - payingDebtor.paid_amount))}
                </span>
              </div>
            </div>

            {payError && (
              <div className="p-2.5 rounded bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                {payError}
              </div>
            )}

            <div>
              <Input
                label="مبلغ الدفعة المستلمة الآن (د.ج)"
                isRequired
                type="number"
                dir="ltr"
                suffixElement="د.ج"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
              />
              <button
                type="button"
                onClick={() =>
                  setPayAmount(
                    Math.max(0, payingDebtor.total_amount - payingDebtor.paid_amount).toString()
                  )
                }
                className="mt-1.5 text-[11px] font-bold text-emerald-700 hover:underline"
              >
                ✓ تعبئة كامل المبلغ المتبقي (تصفية الدين بالكامل)
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="تاريخ الدفع"
                type="date"
                value={payDate}
                onChange={(e) => setPayDate(e.target.value)}
              />
              <Select
                label="طريقة الدفع"
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                options={[
                  { value: 'cash', label: 'نقداً (Cash)' },
                  { value: 'bank_transfer', label: 'تحويل بنكي / بريدي CCP' },
                  { value: 'cheque', label: 'شيك' },
                  { value: 'other', label: 'أخرى' },
                ]}
              />
            </div>

            <Input
              label="ملاحظة الدفعة (اختياري)"
              placeholder="مثال: استلمها حسونة نقداً في المكتب..."
              value={payNotes}
              onChange={(e) => setPayNotes(e.target.value)}
            />

            <div className="flex justify-end gap-2 pt-3 border-t border-divider">
              <Button type="button" variant="secondary" onClick={() => setIsPayModalOpen(false)}>
                إلغاء
              </Button>
              <Button type="submit" variant="primary" isLoading={isSubmitting}>
                تأكيد استلام الدفعة
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* نافذة سجل الدفعات وكشف الحساب */}
      <Modal
        isOpen={Boolean(historyDebtor)}
        onClose={() => setHistoryDebtor(null)}
        title={`سجل دفعات المديون: ${historyDebtor?.debtor_name || ''}`}
        maxWidth="md"
      >
        {historyDebtor && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-3 gap-2 p-3 bg-page rounded-[8px] border border-border text-center">
              <div>
                <span className="text-text-muted block text-[11px]">إجمالي الدين</span>
                <span className="font-latin font-bold text-text-primary text-sm">
                  {formatCurrency(historyDebtor.total_amount)}
                </span>
              </div>
              <div>
                <span className="text-text-muted block text-[11px]">المدفوع</span>
                <span className="font-latin font-bold text-emerald-700 text-sm">
                  {formatCurrency(historyDebtor.paid_amount)}
                </span>
              </div>
              <div>
                <span className="text-text-muted block text-[11px]">الباقي</span>
                <span className="font-latin font-extrabold text-rose-700 text-sm">
                  {formatCurrency(Math.max(0, historyDebtor.total_amount - historyDebtor.paid_amount))}
                </span>
              </div>
            </div>

            <div>
              <h4 className="font-bold text-text-primary mb-2">الدفعات المسجلة:</h4>
              {!historyDebtor.payment_history || historyDebtor.payment_history.length === 0 ? (
                <div className="p-6 text-center text-text-muted bg-page rounded border border-border">
                  لم يتم تسجيل أي دفعة حتى الآن.
                </div>
              ) : (
                <div className="divide-y divide-divider border border-border rounded-[8px] overflow-hidden">
                  {historyDebtor.payment_history.map((entry) => (
                    <div key={entry.id} className="p-3 bg-white flex items-center justify-between">
                      <div>
                        <div className="font-latin font-bold text-emerald-700 text-sm">
                          + {formatCurrency(entry.amount)}
                        </div>
                        <div className="text-[11px] text-text-muted mt-0.5">
                          {PAYMENT_METHOD_LABELS[entry.payment_method] || 'نقداً'}
                          {entry.notes ? ` • ${entry.notes}` : ''}
                        </div>
                      </div>
                      <div className="text-text-secondary font-latin text-[11px]">
                        {formatDate(entry.payment_date)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-divider">
              <Link to={`/debtors/${historyDebtor.id}/print`}>
                <Button variant="secondary" size="sm" icon={<Printer className="w-4 h-4" />}>
                  طباعة كشف الحساب A4
                </Button>
              </Link>
              <Button variant="primary" size="sm" onClick={() => setHistoryDebtor(null)}>
                إغلاق
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* نافذة تأكيد الحذف */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title="تأكيد حذف سجل الكريدي"
        maxWidth="sm"
      >
        <div className="space-y-4 text-xs">
          <p className="text-text-secondary leading-relaxed">
            هل أنت متأكد من حذف سجل المديون{' '}
            <strong className="text-text-primary">{debtorToDelete?.debtor_name}</strong> نهائياً من دفتر
            لكريدي؟
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setIsDeleteModalOpen(false)}>
              تراجع
            </Button>
            <Button variant="danger" onClick={handleConfirmDelete} isLoading={isSubmitting}>
              نعم، احذف السجل
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
