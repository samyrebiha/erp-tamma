import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Printer, ArrowRight } from 'lucide-react';
import { api } from '../../lib/api';
import { Worker, WorkerTransaction, ShowroomSettings } from '../../types';
import { formatCurrency, formatDate } from '../../lib/utils';
import { Button } from '../../components/ui/Button';
import { WORKER_TX_LABELS } from './WorkersPage';

export const WorkerStatementPrint: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [worker, setWorker] = useState<Worker | null>(null);
  const [transactions, setTransactions] = useState<WorkerTransaction[]>([]);
  const [settings, setSettings] = useState<ShowroomSettings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) loadData(id);
  }, [id]);

  const loadData = async (workerId: string) => {
    try {
      setLoading(true);
      const [wData, tData, sData] = await Promise.all([
        api.getWorkerById(workerId),
        api.getWorkerTransactions(workerId),
        api.getShowroomSettings(),
      ]);
      setWorker(wData);
      setTransactions(tData);
      setSettings(sData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen text-xs text-text-muted">
        جاري تجهيز كشف العامل...
      </div>
    );
  }

  if (!worker) {
    return (
      <div className="text-center py-12" dir="rtl">
        <h3 className="text-base font-bold text-text-primary">ملف العامل غير موجود</h3>
        <Link to="/workers" className="text-primary text-xs mt-2 inline-block">
          العودة إلى قسم العمال
        </Link>
      </div>
    );
  }

  const totalSalary = transactions
    .filter((t) => t.transaction_type === 'salary')
    .reduce((s, t) => s + t.amount, 0);
  const totalExpenses = transactions
    .filter((t) => t.transaction_type === 'expense')
    .reduce((s, t) => s + t.amount, 0);
  const totalCommissions = transactions
    .filter((t) => t.transaction_type === 'commission' || t.transaction_type === 'bonus')
    .reduce((s, t) => s + t.amount, 0);
  const grandTotal = totalSalary + totalExpenses + totalCommissions;

  return (
    <div className="min-h-screen bg-slate-100 py-6 px-4 print:p-0 print:bg-white text-right" dir="rtl">
      <div className="max-w-[190mm] mx-auto mb-4 flex items-center justify-between no-print">
        <Link
          to="/workers"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-secondary hover:text-text-primary bg-white px-3 py-2 rounded-card border border-border shadow-2xs"
        >
          <ArrowRight className="w-4 h-4" />
          العودة إلى إدارة العمال
        </Link>

        <Button
          variant="primary"
          size="sm"
          onClick={() => window.print()}
          icon={<Printer className="w-4 h-4" />}
        >
          طباعة الكشف / حفظ PDF
        </Button>
      </div>

      <div className="print-container max-w-[190mm] mx-auto bg-white p-8 rounded-card shadow-sm border border-border text-slate-900 text-xs leading-relaxed">
        {/* ترويسة المعرض */}
        <div className="border-b-2 border-slate-900 pb-4 mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded border border-slate-300 bg-white flex items-center justify-center p-1 shrink-0">
              <img
                src={settings?.logo_url || '/logo.svg'}
                alt={settings?.name}
                className="w-full h-full object-contain"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            </div>
            <div>
              <h1 className="text-base font-extrabold text-slate-900">
                {settings?.name || 'معرض حسونة أوتو'}
              </h1>
              <p className="text-[11px] text-slate-600 mt-0.5">
                {settings?.address || 'أميه ونسة – الوادي، طريق تقرت'} | هاتف:{' '}
                <span className="font-latin">{settings?.phone || '0662309669'}</span>
              </p>
            </div>
          </div>

          <div className="text-left font-latin text-[11px] text-slate-600">
            تاريخ الكشف: {formatDate(new Date().toISOString())}
          </div>
        </div>

        <div className="text-center mb-6 py-2.5 bg-slate-100 border border-slate-300 rounded">
          <h2 className="text-base font-extrabold text-slate-900">
            كشف حساب ومستحقات عامل (السلاك، المصاريف، وعمولات البيع)
          </h2>
        </div>

        {/* بيانات العامل */}
        <div className="grid grid-cols-2 gap-4 mb-6 p-3.5 border border-slate-300 rounded avoid-break">
          <div>
            <span className="text-slate-600">اسم العامل: </span>
            <strong className="text-sm text-slate-900">{worker.full_name}</strong>
          </div>
          <div>
            <span className="text-slate-600">الوظيفة: </span>
            <strong>{worker.role_title}</strong>
          </div>
          <div>
            <span className="text-slate-600">رقم الهاتف: </span>
            <strong className="font-latin">{worker.phone || '—'}</strong>
          </div>
          <div>
            <span className="text-slate-600">السلاك الشهري المتفق: </span>
            <strong className="font-latin">
              {worker.monthly_salary > 0 ? formatCurrency(worker.monthly_salary) : 'بالعمولة'}
            </strong>
          </div>
        </div>

        {/* الملخص المالي */}
        <div className="grid grid-cols-4 gap-3 mb-6 text-center avoid-break">
          <div className="p-2.5 border border-slate-300 rounded bg-slate-50">
            <span className="block text-[10px] text-slate-600">إجمالي السلاك</span>
            <span className="font-latin font-bold text-sm">{formatCurrency(totalSalary)}</span>
          </div>
          <div className="p-2.5 border border-slate-300 rounded bg-slate-50">
            <span className="block text-[10px] text-slate-600">مصاريف وتسبيقات</span>
            <span className="font-latin font-bold text-sm">{formatCurrency(totalExpenses)}</span>
          </div>
          <div className="p-2.5 border border-slate-300 rounded bg-slate-50">
            <span className="block text-[10px] text-slate-600">عمولات ومكافآت</span>
            <span className="font-latin font-bold text-sm">{formatCurrency(totalCommissions)}</span>
          </div>
          <div className="p-2.5 border-2 border-slate-900 rounded bg-slate-100">
            <span className="block text-[10px] font-bold text-slate-800">المجموع الكلي المستلم</span>
            <span className="font-latin font-black text-sm">{formatCurrency(grandTotal)}</span>
          </div>
        </div>

        {/* جدول الحركات */}
        <div className="mb-8 avoid-break">
          <h3 className="text-xs font-bold text-slate-800 mb-2">تفاصيل المبالغ والعمولات المستلمة:</h3>
          <table className="w-full text-right text-xs border border-slate-300">
            <thead className="bg-slate-100 text-slate-800">
              <tr>
                <th className="p-2 border-b border-slate-300">التاريخ</th>
                <th className="p-2 border-b border-slate-300">النوع</th>
                <th className="p-2 border-b border-slate-300">البيان / السيارة المباعة</th>
                <th className="p-2 border-b border-slate-300">المبلغ (د.ج)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {transactions.length > 0 ? (
                transactions.map((t) => (
                  <tr key={t.id}>
                    <td className="p-2 font-latin">{formatDate(t.transaction_date)}</td>
                    <td className="p-2">{WORKER_TX_LABELS[t.transaction_type]?.label}</td>
                    <td className="p-2">
                      {t.description}
                      {t.vehicle_title ? ` — [${t.vehicle_title}]` : ''}
                    </td>
                    <td className="p-2 font-latin font-bold">{formatCurrency(t.amount)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="p-4 text-center text-slate-500">
                    لا توجد حركات مالية مسجلة
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* التوقيعات */}
        <div className="grid grid-cols-2 gap-8 pt-6 mt-8 border-t border-slate-300 avoid-break text-center">
          <div>
            <p className="font-bold text-slate-800 mb-12">إمضاء العامل المستفيد</p>
            <div className="border-b border-dashed border-slate-400 w-48 mx-auto"></div>
          </div>
          <div>
            <p className="font-bold text-slate-800 mb-12">ختم وإمضاء إدارة المعرض</p>
            <div className="border-b border-dashed border-slate-400 w-48 mx-auto"></div>
          </div>
        </div>
      </div>
    </div>
  );
};

