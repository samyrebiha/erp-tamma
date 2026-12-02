import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  UserCheck,
  Plus,
  Search,
  Phone,
  Printer,
  Trash2,
  Edit3,
  Wallet,
  Car,
  Award,
  HandCoins,
  History,
  User,
} from 'lucide-react';
import { api } from '../../lib/api';
import {
  Worker,
  WorkerTransaction,
  WorkerTransactionType,
  Vehicle,
  PaymentMethod,
} from '../../types';
import { formatCurrency, formatDate } from '../../lib/utils';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Modal } from '../../components/ui/Modal';
import { PAYMENT_METHOD_LABELS } from '../../lib/constants';

export const WORKER_TX_LABELS: Record<
  WorkerTransactionType,
  { label: string; badgeClass: string; defaultDesc: string }
> = {
  salary: {
    label: 'سلاك العامل (راتب / أجرة)',
    badgeClass: 'bg-blue-50 text-blue-800 border-blue-200',
    defaultDesc: 'سلاك الشهر / الأجرة المتفق عليها',
  },
  expense: {
    label: 'مصاريف العامل / تسبيق',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    defaultDesc: 'مصاريف شخصية / تسبيق من السلاك',
  },
  commission: {
    label: 'عمولة بيع سيارة',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    defaultDesc: 'عمولة بيع سيارة بالمعرض',
  },
  bonus: {
    label: 'مكافأة / علاوة',
    badgeClass: 'bg-purple-50 text-purple-800 border-purple-200',
    defaultDesc: 'مكافأة تشجيعية إضافية',
  },
};

const QUICK_ROLES = [
  'بائع ومسير بالمعرض',
  'مجهز ومنظف سيارات',
  'وسيط مبيعات (سمسار)',
  'سائق ونقل مركبات',
  'حارس المعرض',
  'إداري ومحاسب',
];

export const WorkersPage: React.FC = () => {
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [transactions, setTransactions] = useState<WorkerTransaction[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeSubTab, setActiveSubTab] = useState<'workers' | 'transactions'>('workers');
  const [txTypeFilter, setTxTypeFilter] = useState<'all' | WorkerTransactionType>('all');
  const [monthFilter, setMonthFilter] = useState<string>('');
  const [search, setSearch] = useState('');

  // نافذة إضافة / تعديل عامل
  const [isWorkerModalOpen, setIsWorkerModalOpen] = useState(false);
  const [editingWorker, setEditingWorker] = useState<Worker | null>(null);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [roleTitle, setRoleTitle] = useState('بائع ومسير بالمعرض');
  const [monthlySalary, setMonthlySalary] = useState('');
  const [hireDate, setHireDate] = useState(new Date().toISOString().split('T')[0]);
  const [workerStatus, setWorkerStatus] = useState<'active' | 'inactive'>('active');
  const [workerNotes, setWorkerNotes] = useState('');
  const [workerError, setWorkerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // نافذة تسجيل حركة مالية للعامل (سلاك / مصروف / عمولة بيع سيارة)
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [txWorkerId, setTxWorkerId] = useState('');
  const [txType, setTxType] = useState<WorkerTransactionType>('salary');
  const [txAmount, setTxAmount] = useState('');
  const [txDate, setTxDate] = useState(new Date().toISOString().split('T')[0]);
  const [txMethod, setTxMethod] = useState<PaymentMethod>('cash');
  const [txVehicleId, setTxVehicleId] = useState('');
  const [txVehicleTitle, setTxVehicleTitle] = useState('');
  const [txDescription, setTxDescription] = useState('');
  const [txNotes, setTxNotes] = useState('');
  const [txError, setTxError] = useState<string | null>(null);

  // نافذة سجل حركات عامل محدد
  const [selectedHistoryWorker, setSelectedHistoryWorker] = useState<Worker | null>(null);

  // نافذة تأكيد الحذف (عامل أو حركة)
  const [workerToDelete, setWorkerToDelete] = useState<Worker | null>(null);
  const [txToDelete, setTxToDelete] = useState<WorkerTransaction | null>(null);

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    try {
      setLoading(true);
      const [wData, tData, vData] = await Promise.all([
        api.getWorkers(),
        api.getWorkerTransactions(),
        api.getVehicles(),
      ]);
      setWorkers(wData);
      setTransactions(tData);
      setVehicles(vData);
    } catch (err) {
      console.error('Error loading workers:', err);
    } finally {
      setLoading(false);
    }
  };

  const currentYearMonth = new Date().toISOString().slice(0, 7);
  const targetMonth = monthFilter || currentYearMonth;

  // إحصائيات الشهر المحدد (أو الشهر الحالي افتراضياً)
  const monthTxs = transactions.filter((t) => t.transaction_date.startsWith(targetMonth));
  const totalSalariesMonth = monthTxs
    .filter((t) => t.transaction_type === 'salary')
    .reduce((s, t) => s + t.amount, 0);
  const totalExpensesMonth = monthTxs
    .filter((t) => t.transaction_type === 'expense')
    .reduce((s, t) => s + t.amount, 0);
  const totalCommissionsMonth = monthTxs
    .filter((t) => t.transaction_type === 'commission' || t.transaction_type === 'bonus')
    .reduce((s, t) => s + t.amount, 0);
  const activeWorkersCount = workers.filter((w) => w.status === 'active').length;

  const openCreateWorker = () => {
    setEditingWorker(null);
    setFullName('');
    setPhone('');
    setRoleTitle('بائع ومسير بالمعرض');
    setMonthlySalary('');
    setHireDate(new Date().toISOString().split('T')[0]);
    setWorkerStatus('active');
    setWorkerNotes('');
    setWorkerError(null);
    setIsWorkerModalOpen(true);
  };

  const openEditWorker = (w: Worker) => {
    setEditingWorker(w);
    setFullName(w.full_name);
    setPhone(w.phone);
    setRoleTitle(w.role_title);
    setMonthlySalary(w.monthly_salary ? w.monthly_salary.toString() : '');
    setHireDate(w.hire_date);
    setWorkerStatus(w.status);
    setWorkerNotes(w.notes || '');
    setWorkerError(null);
    setIsWorkerModalOpen(true);
  };

  const handleWorkerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setWorkerError(null);

    if (!fullName.trim()) {
      setWorkerError('يرجى كتابة اسم العامل الكامل');
      return;
    }

    try {
      setIsSubmitting(true);
      if (editingWorker) {
        await api.updateWorker(editingWorker.id, {
          full_name: fullName.trim(),
          phone: phone.trim() || '—',
          role_title: roleTitle.trim() || 'عامل بالمعرض',
          monthly_salary: Number(monthlySalary) || 0,
          hire_date: hireDate,
          status: workerStatus,
          notes: workerNotes.trim() || null,
        });
      } else {
        await api.createWorker({
          full_name: fullName.trim(),
          phone: phone.trim() || '—',
          role_title: roleTitle.trim() || 'عامل بالمعرض',
          monthly_salary: Number(monthlySalary) || 0,
          hire_date: hireDate,
          status: workerStatus,
          notes: workerNotes.trim() || null,
        });
      }

      setIsWorkerModalOpen(false);
      await loadAll();
    } catch (err: any) {
      setWorkerError(err.message || 'تعذر حفظ بيانات العامل');
    } finally {
      setIsSubmitting(false);
    }
  };

  // فتح نافذة إضافة سلاك / مصروف / عمولة لعامل معين مباشرة
  const openTxModal = (worker: Worker | null, presetType: WorkerTransactionType) => {
    const wId = worker ? worker.id : workers[0]?.id || '';
    setTxWorkerId(wId);
    setTxType(presetType);
    setTxAmount(
      presetType === 'salary' && worker && worker.monthly_salary > 0
        ? worker.monthly_salary.toString()
        : ''
    );
    setTxDate(new Date().toISOString().split('T')[0]);
    setTxMethod('cash');
    setTxVehicleId('');
    setTxVehicleTitle('');
    setTxDescription(WORKER_TX_LABELS[presetType].defaultDesc);
    setTxNotes('');
    setTxError(null);
    setIsTxModalOpen(true);
  };

  const handleTxTypeChange = (type: WorkerTransactionType) => {
    setTxType(type);
    setTxDescription(WORKER_TX_LABELS[type].defaultDesc);
    if (type === 'salary') {
      const w = workers.find((item) => item.id === txWorkerId);
      if (w && w.monthly_salary > 0) setTxAmount(w.monthly_salary.toString());
    }
  };

  const handleTxSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTxError(null);

    if (!txWorkerId) {
      setTxError('يرجى اختيار العامل أولاً');
      return;
    }
    const amountNum = Number(txAmount);
    if (!amountNum || amountNum <= 0) {
      setTxError('يرجى إدخال المبلغ بالدينار الجزائري');
      return;
    }

    try {
      setIsSubmitting(true);
      await api.createWorkerTransaction({
        worker_id: txWorkerId,
        transaction_type: txType,
        amount: amountNum,
        transaction_date: txDate,
        payment_method: txMethod,
        vehicle_id: txVehicleId || null,
        vehicle_title: txVehicleTitle.trim() || null,
        description: txDescription.trim() || WORKER_TX_LABELS[txType].label,
        notes: txNotes.trim() || null,
      });

      setIsTxModalOpen(false);
      await loadAll();
    } catch (err: any) {
      setTxError(err.message || 'تعذر تسجيل العملية المالية للعامل');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDeleteWorker = async () => {
    if (!workerToDelete) return;
    try {
      setIsSubmitting(true);
      await api.deleteWorker(workerToDelete.id);
      setWorkerToDelete(null);
      await loadAll();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDeleteTx = async () => {
    if (!txToDelete) return;
    try {
      setIsSubmitting(true);
      await api.deleteWorkerTransaction(txToDelete.id);
      setTxToDelete(null);
      await loadAll();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredWorkers = workers.filter((w) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase().trim();
    return (
      w.full_name.toLowerCase().includes(q) ||
      w.phone.includes(q) ||
      w.role_title.toLowerCase().includes(q)
    );
  });

  const filteredTransactions = transactions.filter((t) => {
    if (txTypeFilter !== 'all' && t.transaction_type !== txTypeFilter) return false;
    if (monthFilter && !t.transaction_date.startsWith(monthFilter)) return false;
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      return (
        (t.worker?.full_name && t.worker.full_name.toLowerCase().includes(q)) ||
        t.description.toLowerCase().includes(q) ||
        (t.vehicle_title && t.vehicle_title.toLowerCase().includes(q)) ||
        t.reference_number.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* بطاقات ملخص العمال والسلاك والعمولات */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-surface p-4 rounded-card border border-border shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-text-secondary">
            <span>العمال النشطون بالمعرض</span>
            <UserCheck className="w-4 h-4 text-primary" />
          </div>
          <div className="text-xl font-extrabold text-navy font-latin mt-1.5">
            {activeWorkersCount} <span className="text-xs font-sans font-semibold">عامل</span>
          </div>
          <div className="text-[11px] text-text-muted mt-1">إجمالي المسجلين: {workers.length}</div>
        </div>

        <div className="bg-surface p-4 rounded-card border border-blue-200 bg-gradient-to-br from-blue-50/40 to-white shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-blue-900">
            <span>سلاك العمال ({targetMonth})</span>
            <Wallet className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-xl font-extrabold text-blue-800 font-latin mt-1.5">
            {formatCurrency(totalSalariesMonth)}
          </div>
          <div className="text-[11px] text-text-muted mt-1">مجموع الرواتب والأجور المصروفة</div>
        </div>

        <div className="bg-surface p-4 rounded-card border border-amber-200 bg-gradient-to-br from-amber-50/40 to-white shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-amber-900">
            <span>مصاريف وتسبيقات العمال</span>
            <HandCoins className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-xl font-extrabold text-amber-800 font-latin mt-1.5">
            {formatCurrency(totalExpensesMonth)}
          </div>
          <div className="text-[11px] text-text-muted mt-1">أفانس ومصاريف يومية ({targetMonth})</div>
        </div>

        <div className="bg-surface p-4 rounded-card border border-emerald-200 bg-gradient-to-br from-emerald-50/40 to-white shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-900">
            <span>عمولات بيع السيارات</span>
            <Award className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-extrabold text-emerald-700 font-latin mt-1.5">
            {formatCurrency(totalCommissionsMonth)}
          </div>
          <div className="text-[11px] text-text-muted mt-1">عمولات ومكافآت البيع ({targetMonth})</div>
        </div>
      </div>

      {/* التبويبات الداخلية وأدوات البحث والإضافة */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveSubTab('workers')}
              className={`px-4 py-2 rounded-full text-xs font-bold border transition-all ${
                activeSubTab === 'workers'
                  ? 'bg-navy text-white border-navy shadow-xs'
                  : 'bg-white text-text-secondary border-border hover:bg-page'
              }`}
            >
              قائمة العمال وكشف السلاك ({workers.length})
            </button>
            <button
              onClick={() => setActiveSubTab('transactions')}
              className={`px-4 py-2 rounded-full text-xs font-bold border transition-all ${
                activeSubTab === 'transactions'
                  ? 'bg-navy text-white border-navy shadow-xs'
                  : 'bg-white text-text-secondary border-border hover:bg-page'
              }`}
            >
              سجل السلاك، المصاريف والعمولات ({transactions.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {workers.length > 0 && (
              <Button
                variant="secondary"
                size="sm"
                icon={<Award className="w-4 h-4 text-emerald-600" />}
                onClick={() => openTxModal(null, 'commission')}
              >
                تسجيل عمولة بيع سيارة
              </Button>
            )}
            <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={openCreateWorker}>
              إضافة عامل جديد
            </Button>
          </div>
        </div>

        <div className="bg-surface rounded-card border border-border p-4 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-text-muted absolute right-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث باسم العامل، رقم الهاتف، السيارة المباعة، أو البيان..."
              className="w-full rounded-[8px] border border-border bg-page pr-10 pl-3.5 py-2 text-xs text-text-primary focus:bg-white focus:border-primary focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-text-muted">الشهر:</span>
            <input
              type="month"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              aria-label="الشهر"
              className="rounded-[8px] border border-border bg-page px-3 py-1.5 text-xs font-latin"
            />
            {monthFilter && (
              <button
                onClick={() => setMonthFilter('')}
                className="text-xs text-primary font-semibold hover:underline"
              >
                الشهر الحالي
              </button>
            )}
          </div>
        </div>
      </div>

      {/* التبويب الأول: قائمة العمال */}
      {activeSubTab === 'workers' ? (
        <div className="bg-surface rounded-card border border-border overflow-hidden shadow-xs">
          {loading ? (
            <div className="p-8 text-center text-xs text-text-muted">جاري تحميل قائمة العمال...</div>
          ) : filteredWorkers.length === 0 ? (
            <div className="p-12 text-center">
              <UserCheck className="w-12 h-12 text-text-muted mx-auto mb-3 opacity-35" />
              <h4 className="text-sm font-bold text-text-primary">لم تتم إضافة أي عامل بعد</h4>
              <p className="text-xs text-text-muted mt-1">
                اضغط على «إضافة عامل جديد» لتسجيل عمال المعرض ومتابعة سلاكهم ومصاريفهم وعمولات البيع.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-page border-b border-border text-text-secondary font-semibold">
                  <tr>
                    <th className="px-4 py-3">العامل والوظيفة</th>
                    <th className="px-4 py-3">السلاك الشهري المتفق</th>
                    <th className="px-4 py-3">سلاك مستلم ({targetMonth})</th>
                    <th className="px-4 py-3">مصاريف وتسبيق ({targetMonth})</th>
                    <th className="px-4 py-3">عمولات البيع ({targetMonth})</th>
                    <th className="px-4 py-3 text-center">عمليات سريعة</th>
                    <th className="px-4 py-3 text-center">إدارة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-divider">
                  {filteredWorkers.map((w) => {
                    const wMonthTxs = monthTxs.filter((t) => t.worker_id === w.id);
                    const wSalaryPaid = wMonthTxs
                      .filter((t) => t.transaction_type === 'salary')
                      .reduce((s, t) => s + t.amount, 0);
                    const wExpenses = wMonthTxs
                      .filter((t) => t.transaction_type === 'expense')
                      .reduce((s, t) => s + t.amount, 0);
                    const wCommissions = wMonthTxs
                      .filter(
                        (t) => t.transaction_type === 'commission' || t.transaction_type === 'bonus'
                      )
                      .reduce((s, t) => s + t.amount, 0);

                    return (
                      <tr key={w.id} className="hover:bg-page/50 transition-colors">
                        <td className="px-4 py-3">
                          <div className="font-bold text-text-primary text-sm flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5 text-primary" />
                            <span>{w.full_name}</span>
                            {w.status === 'inactive' && (
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 text-[10px]">
                                متوقف
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-text-secondary mt-0.5">{w.role_title}</div>
                          {w.phone && w.phone !== '—' && (
                            <a
                              href={`tel:${w.phone}`}
                              dir="ltr"
                              className="inline-flex items-center gap-1 text-[11px] font-latin text-text-muted hover:text-primary mt-0.5"
                            >
                              <Phone className="w-3 h-3 text-emerald-600" />
                              {w.phone}
                            </a>
                          )}
                        </td>

                        <td className="px-4 py-3 font-latin font-bold text-text-primary">
                          {w.monthly_salary > 0 ? formatCurrency(w.monthly_salary) : 'بالعمولة'}
                        </td>

                        <td className="px-4 py-3 font-latin font-bold text-blue-700">
                          {formatCurrency(wSalaryPaid)}
                        </td>

                        <td className="px-4 py-3 font-latin font-bold text-amber-700">
                          {formatCurrency(wExpenses)}
                        </td>

                        <td className="px-4 py-3 font-latin font-extrabold text-emerald-700">
                          {formatCurrency(wCommissions)}
                        </td>

                        {/* أزرار سريعة لصرف سلاك / مصروف / عمولة سيارة */}
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-center gap-1.5 flex-wrap">
                            <button
                              onClick={() => openTxModal(w, 'salary')}
                              className="px-2 py-1 rounded bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] transition-colors"
                              title="صرف سلاك / راتب للعامل"
                            >
                              + سلاك
                            </button>
                            <button
                              onClick={() => openTxModal(w, 'expense')}
                              className="px-2 py-1 rounded bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] transition-colors"
                              title="تسجيل مصروف أو تسبيق للعامل"
                            >
                              + مصروف
                            </button>
                            <button
                              onClick={() => openTxModal(w, 'commission')}
                              className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] transition-colors"
                              title="تسجيل عمولة بيع سيارة للعامل"
                            >
                              + عمولة سيارة
                            </button>
                          </div>
                        </td>

                        {/* سجل وطباعة وتعديل وحذف */}
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => setSelectedHistoryWorker(w)}
                              className="p-1.5 rounded-[6px] border border-border text-text-secondary hover:text-primary hover:border-primary bg-white"
                              title="عرض سجل العامل"
                            >
                              <History className="w-4 h-4" />
                            </button>
                            <Link to={`/workers/${w.id}/print`}>
                              <button
                                className="p-1.5 rounded-[6px] border border-border text-text-secondary hover:text-navy hover:border-navy bg-white"
                                title="طباعة كشف مستحقات العامل A4"
                              >
                                <Printer className="w-4 h-4" />
                              </button>
                            </Link>
                            <button
                              onClick={() => openEditWorker(w)}
                              className="p-1.5 rounded-[6px] border border-border text-text-secondary hover:text-amber-700 hover:border-amber-400 bg-white"
                              title="تعديل بيانات العامل"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setWorkerToDelete(w)}
                              className="p-1.5 rounded-[6px] border border-border text-text-muted hover:text-rose-600 hover:border-rose-300 bg-white"
                              title="حذف العامل"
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
      ) : (
        /* التبويب الثاني: سجل كافة الحركات المالية للعمال */
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all', label: 'كل الحركات' },
              { id: 'salary', label: 'سلاك العمال' },
              { id: 'expense', label: 'مصاريف وتسبيقات' },
              { id: 'commission', label: 'عمولات بيع السيارات' },
              { id: 'bonus', label: 'مكافآت' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setTxTypeFilter(f.id as any)}
                className={`px-3 py-1 rounded-full text-xs font-bold border transition-all ${
                  txTypeFilter === f.id
                    ? 'bg-primary text-white border-primary'
                    : 'bg-white text-text-secondary border-border hover:bg-page'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="bg-surface rounded-card border border-border overflow-hidden shadow-xs">
            {filteredTransactions.length === 0 ? (
              <div className="p-12 text-center text-xs text-text-muted">
                لا توجد حركات مسجلة للعمال في هذا الفلتر.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="bg-page border-b border-border text-text-secondary font-semibold">
                    <tr>
                      <th className="px-4 py-3">التاريخ</th>
                      <th className="px-4 py-3">العامل</th>
                      <th className="px-4 py-3">النوع</th>
                      <th className="px-4 py-3">البيان / السيارة المباعة</th>
                      <th className="px-4 py-3">طريقة الدفع</th>
                      <th className="px-4 py-3">المبلغ (د.ج)</th>
                      <th className="px-4 py-3 text-center">إجراء</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-divider">
                    {filteredTransactions.map((t) => {
                      const cfg = WORKER_TX_LABELS[t.transaction_type];
                      return (
                        <tr key={t.id} className="hover:bg-page/50">
                          <td className="px-4 py-3 font-latin text-text-secondary">
                            {formatDate(t.transaction_date)}
                          </td>
                          <td className="px-4 py-3 font-bold text-text-primary">
                            {t.worker?.full_name || '—'}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold border ${cfg.badgeClass}`}
                            >
                              {cfg.label}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-text-primary">{t.description}</div>
                            {t.vehicle_title && (
                              <div className="text-[11px] text-emerald-700 font-bold flex items-center gap-1 mt-0.5">
                                <Car className="w-3 h-3" />
                                <span>السيارة: {t.vehicle_title}</span>
                              </div>
                            )}
                            {t.notes && (
                              <div className="text-[10px] text-text-muted mt-0.5">{t.notes}</div>
                            )}
                          </td>
                          <td className="px-4 py-3 text-text-secondary">
                            {PAYMENT_METHOD_LABELS[t.payment_method] || 'نقداً'}
                          </td>
                          <td className="px-4 py-3 font-latin font-extrabold text-text-primary text-[13px]">
                            {formatCurrency(t.amount)}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <button
                              onClick={() => setTxToDelete(t)}
                              className="p-1.5 rounded-[6px] border border-border text-text-muted hover:text-rose-600 hover:border-rose-300 bg-white"
                              title="حذف العملية"
                            >
                              <Trash2 className="w-4 h-4" />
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
        </div>
      )}

      {/* نافذة إضافة / تعديل عامل */}
      <Modal
        isOpen={isWorkerModalOpen}
        onClose={() => setIsWorkerModalOpen(false)}
        title={editingWorker ? 'تعديل بيانات العامل' : 'إضافة عامل جديد إلى المعرض'}
        maxWidth="lg"
      >
        <form onSubmit={handleWorkerSubmit} className="space-y-4">
          {workerError && (
            <div className="p-3 rounded-[8px] bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              {workerError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="اسم العامل الكامل"
              isRequired
              placeholder="مثال: أمين بن صالح"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
            <Input
              label="رقم الهاتف"
              type="tel"
              dir="ltr"
              placeholder="مثال: 0661234567"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>

          <div>
            <Input
              label="الوظيفة / المهمة بالمعرض"
              placeholder="مثال: بائع، منظف سيارات، وسيط..."
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {QUICK_ROLES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRoleTitle(r)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                    roleTitle === r
                      ? 'bg-primary text-white border-primary'
                      : 'bg-page text-text-secondary border-border hover:bg-slate-100'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="السلاك الشهري الثابت (اختياري)"
              type="number"
              dir="ltr"
              suffixElement="د.ج"
              placeholder="0 إذا كان يعمل بالعمولة"
              value={monthlySalary}
              onChange={(e) => setMonthlySalary(e.target.value)}
            />
            <Input
              label="تاريخ بداية العمل"
              type="date"
              value={hireDate}
              onChange={(e) => setHireDate(e.target.value)}
            />
            <Select
              label="حالة العامل"
              value={workerStatus}
              onChange={(e) => setWorkerStatus(e.target.value as 'active' | 'inactive')}
              options={[
                { value: 'active', label: 'نشط حالياً' },
                { value: 'inactive', label: 'متوقف' },
              ]}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-1">
              ملاحظات إضافية (اختياري)
            </label>
            <textarea
              rows={2}
              value={workerNotes}
              onChange={(e) => setWorkerNotes(e.target.value)}
              placeholder="اتفاق العمولة أو أي ملاحظات خاصة بالعامل..."
              className="w-full rounded-[8px] border border-border bg-white p-2.5 text-xs text-text-primary focus:border-primary focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-divider">
            <Button type="button" variant="secondary" onClick={() => setIsWorkerModalOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting}>
              {editingWorker ? 'حفظ التعديلات' : 'إضافة العامل'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* نافذة تسجيل سلاك / مصروف / عمولة بيع سيارة */}
      <Modal
        isOpen={isTxModalOpen}
        onClose={() => setIsTxModalOpen(false)}
        title="تسجيل عملية مالية للعامل (سلاك / مصروف / عمولة سيارة)"
        maxWidth="lg"
      >
        <form onSubmit={handleTxSubmit} className="space-y-4">
          {txError && (
            <div className="p-3 rounded-[8px] bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              {txError}
            </div>
          )}

          {/* اختيار نوع العملية */}
          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-2">
              نوع العملية <span className="text-rose-600">*</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(Object.keys(WORKER_TX_LABELS) as WorkerTransactionType[]).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => handleTxTypeChange(type)}
                  className={`p-2.5 rounded-[8px] text-xs font-bold border text-center transition-all ${
                    txType === type
                      ? 'bg-navy text-white border-navy shadow-xs'
                      : 'bg-page text-text-secondary border-border hover:bg-slate-100'
                  }`}
                >
                  {WORKER_TX_LABELS[type].label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="العامل المستفيد"
              isRequired
              value={txWorkerId}
              onChange={(e) => setTxWorkerId(e.target.value)}
              options={workers.map((w) => ({
                value: w.id,
                label: `${w.full_name} (${w.role_title})`,
              }))}
              placeholder="— اختر العامل —"
            />
            <Input
              label="المبلغ المصروف (د.ج)"
              isRequired
              type="number"
              dir="ltr"
              suffixElement="د.ج"
              placeholder="مثال: 20000"
              value={txAmount}
              onChange={(e) => setTxAmount(e.target.value)}
            />
          </div>

          {/* إذا كانت عمولة بيع سيارة، نظهر اختيار السيارة بوضوح */}
          {txType === 'commission' && (
            <div className="p-3 bg-emerald-50/60 border border-emerald-200 rounded-[8px] space-y-3">
              <div className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                <Car className="w-4 h-4 text-emerald-600" />
                <span>تحديد السيارة التي باعها العامل واستحق عليها العمولة:</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Select
                  label="اختيار من سيارات المعرض"
                  value={txVehicleId}
                  onChange={(e) => {
                    const vId = e.target.value;
                    setTxVehicleId(vId);
                    const found = vehicles.find((v) => v.id === vId);
                    if (found) {
                      const label = `${found.brand} ${found.model} (${found.manufacture_year || ''})`;
                      setTxVehicleTitle(label);
                      setTxDescription(`عمولة بيع سيارة ${label}`);
                    }
                  }}
                  options={vehicles.map((v) => ({
                    value: v.id,
                    label: `${v.brand} ${v.model} ${v.manufacture_year || ''} [${v.status === 'sold' ? 'مباعة' : 'بالمخزون'}]`,
                  }))}
                  placeholder="— اختر السيارة —"
                />
                <Input
                  label="أو اكتب اسم السيارة يدوياً"
                  placeholder="مثال: Toyota Hilux 2023"
                  value={txVehicleTitle}
                  onChange={(e) => setTxVehicleTitle(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="البيان / الوصف"
              isRequired
              value={txDescription}
              onChange={(e) => setTxDescription(e.target.value)}
            />
            <Input
              label="تاريخ الصرف"
              type="date"
              value={txDate}
              onChange={(e) => setTxDate(e.target.value)}
            />
            <Select
              label="طريقة الدفع"
              value={txMethod}
              onChange={(e) => setTxMethod(e.target.value as PaymentMethod)}
              options={[
                { value: 'cash', label: 'نقداً (Cash)' },
                { value: 'bank_transfer', label: 'تحويل بنكي / CCP' },
                { value: 'cheque', label: 'شيك' },
                { value: 'other', label: 'أخرى' },
              ]}
            />
          </div>

          <Input
            label="ملاحظات إضافية (اختياري)"
            placeholder="أي ملاحظات حول الدفعة أو العمولة..."
            value={txNotes}
            onChange={(e) => setTxNotes(e.target.value)}
          />

          <div className="flex justify-end gap-2 pt-3 border-t border-divider">
            <Button type="button" variant="secondary" onClick={() => setIsTxModalOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting}>
              تأكيد وحفظ العملية
            </Button>
          </div>
        </form>
      </Modal>

      {/* نافذة سجل حركات عامل محدد */}
      <Modal
        isOpen={Boolean(selectedHistoryWorker)}
        onClose={() => setSelectedHistoryWorker(null)}
        title={`سجل مستحقات العامل: ${selectedHistoryWorker?.full_name || ''}`}
        maxWidth="lg"
      >
        {selectedHistoryWorker && (
          <div className="space-y-4 text-xs">
            {(() => {
              const list = transactions.filter((t) => t.worker_id === selectedHistoryWorker.id);
              const sumSal = list
                .filter((t) => t.transaction_type === 'salary')
                .reduce((s, t) => s + t.amount, 0);
              const sumExp = list
                .filter((t) => t.transaction_type === 'expense')
                .reduce((s, t) => s + t.amount, 0);
              const sumCom = list
                .filter((t) => t.transaction_type === 'commission' || t.transaction_type === 'bonus')
                .reduce((s, t) => s + t.amount, 0);

              return (
                <>
                  <div className="grid grid-cols-3 gap-2 p-3 bg-page rounded-[8px] border border-border text-center">
                    <div>
                      <span className="text-text-muted block text-[11px]">مجموع السلاك</span>
                      <span className="font-latin font-bold text-blue-700 text-sm">
                        {formatCurrency(sumSal)}
                      </span>
                    </div>
                    <div>
                      <span className="text-text-muted block text-[11px]">مجموع المصاريف والتسبيق</span>
                      <span className="font-latin font-bold text-amber-700 text-sm">
                        {formatCurrency(sumExp)}
                      </span>
                    </div>
                    <div>
                      <span className="text-text-muted block text-[11px]">مجموع العمولات</span>
                      <span className="font-latin font-bold text-emerald-700 text-sm">
                        {formatCurrency(sumCom)}
                      </span>
                    </div>
                  </div>

                  {list.length === 0 ? (
                    <div className="p-6 text-center text-text-muted bg-page rounded border border-border">
                      لا توجد عمليات مالية مسجلة لهذا العامل حتى الآن.
                    </div>
                  ) : (
                    <div className="max-h-72 overflow-y-auto divide-y divide-divider border border-border rounded-[8px]">
                      {list.map((t) => (
                        <div key={t.id} className="p-3 bg-white flex items-center justify-between">
                          <div>
                            <div className="font-bold text-text-primary">
                              {t.description}
                              {t.vehicle_title ? ` (${t.vehicle_title})` : ''}
                            </div>
                            <div className="text-[11px] text-text-muted mt-0.5">
                              {WORKER_TX_LABELS[t.transaction_type].label} •{' '}
                              {formatDate(t.transaction_date)}
                            </div>
                          </div>
                          <div className="font-latin font-extrabold text-sm text-navy">
                            {formatCurrency(t.amount)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              );
            })()}

            <div className="flex items-center justify-between pt-3 border-t border-divider">
              <Link to={`/workers/${selectedHistoryWorker.id}/print`}>
                <Button variant="secondary" size="sm" icon={<Printer className="w-4 h-4" />}>
                  طباعة كشف العامل A4
                </Button>
              </Link>
              <Button variant="primary" size="sm" onClick={() => setSelectedHistoryWorker(null)}>
                إغلاق
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* تأكيد حذف عامل */}
      <Modal
        isOpen={Boolean(workerToDelete)}
        onClose={() => setWorkerToDelete(null)}
        title="تأكيد حذف العامل"
        maxWidth="sm"
      >
        <div className="space-y-4 text-xs">
          <p className="text-text-secondary">
            هل أنت متأكد من حذف ملف العامل{' '}
            <strong className="text-text-primary">{workerToDelete?.full_name}</strong> وكافة حركاته؟
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setWorkerToDelete(null)}>
              تراجع
            </Button>
            <Button variant="danger" onClick={handleConfirmDeleteWorker} isLoading={isSubmitting}>
              نعم، حذف العامل
            </Button>
          </div>
        </div>
      </Modal>

      {/* تأكيد حذف حركة مالية للعامل */}
      <Modal
        isOpen={Boolean(txToDelete)}
        onClose={() => setTxToDelete(null)}
        title="تأكيد حذف العملية"
        maxWidth="sm"
      >
        <div className="space-y-4 text-xs">
          <p className="text-text-secondary">
            هل أنت متأكد من حذف عملية{' '}
            <strong className="text-text-primary">{txToDelete?.description}</strong>؟
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setTxToDelete(null)}>
              تراجع
            </Button>
            <Button variant="danger" onClick={handleConfirmDeleteTx} isLoading={isSubmitting}>
              حذف العملية
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

