import React, { useEffect, useState } from 'react';
import {
  Zap,
  Plus,
  Search,
  Trash2,
  Edit3,
  Building2,
  Wifi,
  Coffee,
  Droplets,
  FileText,
  Megaphone,
  Sparkles,
  Calendar,
  Download,
  Wallet,
} from 'lucide-react';
import { api } from '../../lib/api';
import { ShowroomExpense, ShowroomExpenseCategory, PaymentMethod } from '../../types';
import { formatCurrency, formatDate } from '../../lib/utils';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Modal } from '../../components/ui/Modal';
import { PAYMENT_METHOD_LABELS } from '../../lib/constants';

export const SHOWROOM_EXPENSE_CATEGORIES: Record<
  ShowroomExpenseCategory,
  { label: string; badgeClass: string; defaultTitle: string }
> = {
  electricity_gas: {
    label: 'كهرباء وغاز (سونلغاز)',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    defaultTitle: 'فاتورة الكهرباء والغاز',
  },
  rent: {
    label: 'كراء المعرض / المقر',
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    defaultTitle: 'مستحقات كراء المقر',
  },
  internet_phone: {
    label: 'إنترنت وهاتف',
    badgeClass: 'bg-blue-50 text-blue-800 border-blue-200',
    defaultTitle: 'فاتورة الإنترنت والهاتف',
  },
  water: {
    label: 'ماء (الجزائرية للمياه)',
    badgeClass: 'bg-cyan-50 text-cyan-800 border-cyan-200',
    defaultTitle: 'فاتورة الماء',
  },
  hospitality: {
    label: 'ضيافة ومستلزمات يومية',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    defaultTitle: 'قهوة وضيافة الزبائن',
  },
  cleaning_office: {
    label: 'نظافة ومستلزمات مكتبية',
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-200',
    defaultTitle: 'أوراق، أحبار ومواد تنظيف المكتب',
  },
  taxes_fees: {
    label: 'ضرائب، رسوم ومحاسبة',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
    defaultTitle: 'رسوم إدارية / أتعاب المحاسب',
  },
  marketing: {
    label: 'إعلانات وتسويق',
    badgeClass: 'bg-purple-50 text-purple-800 border-purple-200',
    defaultTitle: 'إعلانات ممولة وتصوير السيارات',
  },
  other: {
    label: 'مصاريف أخرى متنوعة',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    defaultTitle: 'مصروف عام للمعرض',
  },
};

export const ShowroomExpensesPage: React.FC = () => {
  const [expenses, setExpenses] = useState<ShowroomExpense[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ShowroomExpenseCategory>('all');
  const [monthFilter, setMonthFilter] = useState<string>(''); // YYYY-MM أو فارغ للكل

  // نافذة الإضافة والتعديل
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ShowroomExpense | null>(null);
  const [category, setCategory] = useState<ShowroomExpenseCategory>('electricity_gas');
  const [title, setTitle] = useState('فاتورة الكهرباء والغاز');
  const [amount, setAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [beneficiary, setBeneficiary] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // نافذة تأكيد الحذف
  const [itemToDelete, setItemToDelete] = useState<ShowroomExpense | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  useEffect(() => {
    loadExpenses();
  }, []);

  const loadExpenses = async () => {
    try {
      setLoading(true);
      const data = await api.getShowroomExpenses();
      setExpenses(data);
    } catch (err) {
      console.error('Error loading showroom expenses:', err);
    } finally {
      setLoading(false);
    }
  };

  const currentYearMonth = new Date().toISOString().slice(0, 7);

  // حساب الإحصائيات
  const thisMonthExpenses = expenses.filter((e) => e.expense_date.startsWith(currentYearMonth));
  const totalThisMonth = thisMonthExpenses.reduce((sum, e) => sum + e.amount, 0);
  const totalAllTime = expenses.reduce((sum, e) => sum + e.amount, 0);

  // أعلى فئة صرف هذا الشهر
  const categoryTotalsThisMonth = thisMonthExpenses.reduce<Record<string, number>>((acc, e) => {
    acc[e.category] = (acc[e.category] || 0) + e.amount;
    return acc;
  }, {});
  const topCategoryKey = Object.entries(categoryTotalsThisMonth).sort((a, b) => b[1] - a[1])[0]?.[0] as
    | ShowroomExpenseCategory
    | undefined;

  const openCreateModal = () => {
    setEditingItem(null);
    setCategory('electricity_gas');
    setTitle(SHOWROOM_EXPENSE_CATEGORIES.electricity_gas.defaultTitle);
    setAmount('');
    setExpenseDate(new Date().toISOString().split('T')[0]);
    setPaymentMethod('cash');
    setBeneficiary('');
    setNotes('');
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (item: ShowroomExpense) => {
    setEditingItem(item);
    setCategory(item.category);
    setTitle(item.title);
    setAmount(item.amount.toString());
    setExpenseDate(item.expense_date);
    setPaymentMethod(item.payment_method);
    setBeneficiary(item.beneficiary || '');
    setNotes(item.notes || '');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleCategoryPick = (cat: ShowroomExpenseCategory) => {
    setCategory(cat);
    if (!editingItem) {
      setTitle(SHOWROOM_EXPENSE_CATEGORIES[cat].defaultTitle);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!title.trim()) {
      setFormError('يرجى كتابة بيان أو عنوان المصروف');
      return;
    }
    const amountNum = Number(amount);
    if (!amountNum || amountNum <= 0) {
      setFormError('يرجى إدخال مبلغ المصروف بشكل صحيح');
      return;
    }

    try {
      setIsSubmitting(true);
      if (editingItem) {
        await api.updateShowroomExpense(editingItem.id, {
          category,
          title: title.trim(),
          amount: amountNum,
          expense_date: expenseDate,
          payment_method: paymentMethod,
          beneficiary: beneficiary.trim() || null,
          notes: notes.trim() || null,
        });
      } else {
        await api.createShowroomExpense({
          category,
          title: title.trim(),
          amount: amountNum,
          expense_date: expenseDate,
          payment_method: paymentMethod,
          beneficiary: beneficiary.trim() || null,
          notes: notes.trim() || null,
        });
      }

      setIsModalOpen(false);
      await loadExpenses();
    } catch (err: any) {
      setFormError(err.message || 'تعذر حفظ المصروف');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!itemToDelete) return;
    try {
      setIsSubmitting(true);
      await api.deleteShowroomExpense(itemToDelete.id);
      setIsDeleteModalOpen(false);
      setItemToDelete(null);
      await loadExpenses();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredExpenses = expenses.filter((e) => {
    if (categoryFilter !== 'all' && e.category !== categoryFilter) return false;
    if (monthFilter && !e.expense_date.startsWith(monthFilter)) return false;
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      return (
        e.title.toLowerCase().includes(q) ||
        (e.beneficiary && e.beneficiary.toLowerCase().includes(q)) ||
        (e.notes && e.notes.toLowerCase().includes(q)) ||
        e.reference_number.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredTotal = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);

  const exportToCSV = () => {
    const headers = ['المرجع', 'التاريخ', 'التصنيف', 'البيان', 'الجهة المستفيدة', 'المبلغ (د.ج)', 'ملاحظات'];
    const rows = filteredExpenses.map((e) => [
      e.reference_number,
      e.expense_date,
      SHOWROOM_EXPENSE_CATEGORIES[e.category]?.label || e.category,
      `"${e.title.replace(/"/g, '""')}"`,
      `"${(e.beneficiary || '').replace(/"/g, '""')}"`,
      e.amount,
      `"${(e.notes || '').replace(/"/g, '""')}"`,
    ]);
    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `showroom-expenses-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* بطاقات ملخص مصاريف المعرض */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-surface p-4 rounded-card border border-amber-200 bg-gradient-to-br from-amber-50/50 to-white shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-amber-900">
            <span>مصاريف المعرض هذا الشهر</span>
            <Zap className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-xl font-extrabold text-amber-800 font-latin mt-1.5">
            {formatCurrency(totalThisMonth)}
          </div>
          <div className="text-[11px] text-text-muted mt-1">
            عدد الفواتير هذا الشهر: <strong className="font-latin">{thisMonthExpenses.length}</strong>
          </div>
        </div>

        <div className="bg-surface p-4 rounded-card border border-border shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-text-secondary">
            <span>إجمالي مصاريف المعرض الكلي</span>
            <Wallet className="w-4 h-4 text-primary" />
          </div>
          <div className="text-xl font-extrabold text-navy font-latin mt-1.5">
            {formatCurrency(totalAllTime)}
          </div>
          <div className="text-[11px] text-text-muted mt-1">
            مجموع كافة الفواتير المسجلة ({expenses.length})
          </div>
        </div>

        <div className="bg-surface p-4 rounded-card border border-border shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-text-secondary">
            <span>أعلى بند مصاريف (هذا الشهر)</span>
            <Building2 className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-sm font-extrabold text-text-primary mt-2">
            {topCategoryKey ? SHOWROOM_EXPENSE_CATEGORIES[topCategoryKey].label : 'لا توجد مصاريف هذا الشهر'}
          </div>
          {topCategoryKey && (
            <div className="text-xs font-latin font-bold text-indigo-700 mt-0.5">
              {formatCurrency(categoryTotalsThisMonth[topCategoryKey])}
            </div>
          )}
        </div>
      </div>

      {/* أزرار الفلترة حسب التصنيف */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setCategoryFilter('all')}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
              categoryFilter === 'all'
                ? 'bg-navy text-white border-navy'
                : 'bg-white text-text-secondary border-border hover:bg-page'
            }`}
          >
            كافة المصاريف
          </button>
          {(Object.keys(SHOWROOM_EXPENSE_CATEGORIES) as ShowroomExpenseCategory[]).map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                categoryFilter === cat
                  ? 'bg-navy text-white border-navy'
                  : 'bg-white text-text-secondary border-border hover:bg-page'
              }`}
            >
              {SHOWROOM_EXPENSE_CATEGORIES[cat].label}
            </button>
          ))}
        </div>

        {/* شريط البحث وتحديد الشهر والإضافة */}
        <div className="bg-surface rounded-card border border-border p-4 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="flex flex-1 flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-text-muted absolute right-3.5 top-3" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ابحث بالبيان، اسم الفاتورة، الجهة المستفيدة..."
                className="w-full rounded-[8px] border border-border bg-page pr-10 pl-3.5 py-2 text-xs text-text-primary focus:bg-white focus:border-primary focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="month"
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
                aria-label="تصفية حسب الشهر"
                className="rounded-[8px] border border-border bg-page px-3 py-2 text-xs font-latin text-text-primary focus:bg-white focus:border-primary focus:outline-none"
              />
              {monthFilter && (
                <button
                  onClick={() => setMonthFilter('')}
                  className="text-xs text-primary font-semibold hover:underline"
                >
                  كل الأشهر
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {filteredExpenses.length > 0 && (
              <Button
                variant="secondary"
                size="sm"
                icon={<Download className="w-4 h-4" />}
                onClick={exportToCSV}
              >
                تصدير CSV
              </Button>
            )}
            <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={openCreateModal}>
              تسجيل مصروف للمعرض
            </Button>
          </div>
        </div>
      </div>

      {/* جدول مصاريف المعرض */}
      <div className="bg-surface rounded-card border border-border overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-8 text-center text-xs text-text-muted">جاري تحميل مصاريف المعرض...</div>
        ) : filteredExpenses.length === 0 ? (
          <div className="p-12 text-center">
            <Zap className="w-12 h-12 text-text-muted mx-auto mb-3 opacity-35" />
            <h4 className="text-sm font-bold text-text-primary">لا توجد مصاريف مسجلة في هذا العرض</h4>
            <p className="text-xs text-text-muted mt-1">
              اضغط على «تسجيل مصروف للمعرض» لتدوين فواتير الكهرباء، الإنترنت، الكراء، أو المصاريف اليومية.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-page border-b border-border text-text-secondary font-semibold">
                  <tr>
                    <th className="px-4 py-3">التاريخ</th>
                    <th className="px-4 py-3">نوع المصروف</th>
                    <th className="px-4 py-3">البيان / التفاصيل</th>
                    <th className="px-4 py-3">الجهة المستفيدة</th>
                    <th className="px-4 py-3">طريقة الدفع</th>
                    <th className="px-4 py-3">المبلغ (د.ج)</th>
                    <th className="px-4 py-3 text-center">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-divider">
                  {filteredExpenses.map((item) => {
                    const catCfg =
                      SHOWROOM_EXPENSE_CATEGORIES[item.category] || SHOWROOM_EXPENSE_CATEGORIES.other;
                    return (
                      <tr key={item.id} className="hover:bg-page/50 transition-colors">
                        <td className="px-4 py-3 font-latin text-text-secondary">
                          {formatDate(item.expense_date)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold border ${catCfg.badgeClass}`}
                          >
                            {catCfg.label}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-bold text-text-primary">{item.title}</div>
                          {item.notes && (
                            <div className="text-[11px] text-text-muted mt-0.5">{item.notes}</div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-text-secondary">{item.beneficiary || '—'}</td>
                        <td className="px-4 py-3 text-text-secondary">
                          {PAYMENT_METHOD_LABELS[item.payment_method] || 'نقداً'}
                        </td>
                        <td className="px-4 py-3 font-latin font-extrabold text-rose-700 text-[13px]">
                          {formatCurrency(item.amount)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => openEditModal(item)}
                              className="p-1.5 rounded-[6px] border border-border text-text-secondary hover:text-amber-700 hover:border-amber-400 bg-white"
                              title="تعديل المصروف"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                setItemToDelete(item);
                                setIsDeleteModalOpen(true);
                              }}
                              className="p-1.5 rounded-[6px] border border-border text-text-muted hover:text-rose-600 hover:border-rose-300 bg-white"
                              title="حذف المصروف"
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

            <div className="p-3.5 bg-page border-t border-border flex items-center justify-between text-xs">
              <span className="font-bold text-text-secondary">
                مجموع المصاريف المعروضة ({filteredExpenses.length} فاتورة):
              </span>
              <span className="font-latin font-black text-sm text-rose-700">
                {formatCurrency(filteredTotal)}
              </span>
            </div>
          </>
        )}
      </div>

      {/* نافذة تسجيل / تعديل مصروف المعرض */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingItem ? 'تعديل مصروف المعرض' : 'تسجيل مصروف جديد للمعرض'}
        maxWidth="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-[8px] bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              {formError}
            </div>
          )}

          {/* اختيار سريع لنوع المصروف */}
          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-2">
              نوع المصروف <span className="text-rose-600">*</span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(SHOWROOM_EXPENSE_CATEGORIES) as ShowroomExpenseCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleCategoryPick(cat)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                    category === cat
                      ? 'bg-primary text-white border-primary shadow-2xs'
                      : 'bg-page text-text-secondary border-border hover:bg-slate-100'
                  }`}
                >
                  {SHOWROOM_EXPENSE_CATEGORIES[cat].label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="بيان المصروف / عنوان الفاتورة"
              isRequired
              placeholder="مثال: فاتورة الكهرباء لشهر نوفمبر"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <Input
              label="المبلغ المدفوع (د.ج)"
              isRequired
              type="number"
              dir="ltr"
              suffixElement="د.ج"
              placeholder="مثال: 12000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="تاريخ الصرف"
              type="date"
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
            />
            <Select
              label="طريقة الدفع"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              options={[
                { value: 'cash', label: 'نقداً من الصندوق' },
                { value: 'bank_transfer', label: 'تحويل بنكي / بريدي CCP' },
                { value: 'cheque', label: 'شيك' },
                { value: 'other', label: 'أخرى' },
              ]}
            />
            <Input
              label="الجهة المستفيدة (اختياري)"
              placeholder="مثال: سونلغاز، اتصالات الجزائر..."
              value={beneficiary}
              onChange={(e) => setBeneficiary(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-1">
              ملاحظات إضافية (اختياري)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="رقم الفاتورة أو أي تفاصيل إضافية..."
              className="w-full rounded-[8px] border border-border bg-white p-2.5 text-xs text-text-primary focus:border-primary focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-divider">
            <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting}>
              {editingItem ? 'حفظ التعديلات' : 'حفظ المصروف'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* نافذة تأكيد الحذف */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title="تأكيد حذف المصروف"
        maxWidth="sm"
      >
        <div className="space-y-4 text-xs">
          <p className="text-text-secondary">
            هل أنت متأكد من حذف مصروف <strong className="text-text-primary">{itemToDelete?.title}</strong>؟
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setIsDeleteModalOpen(false)}>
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

