import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Printer, ArrowRight } from 'lucide-react';
import { api } from '../../lib/api';
import { DebtorRecord, ShowroomSettings } from '../../types';
import { formatCurrency, formatDate } from '../../lib/utils';
import { Button } from '../../components/ui/Button';
import { PAYMENT_METHOD_LABELS } from '../../lib/constants';

export const DebtorStatementPrint: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [debtor, setDebtor] = useState<DebtorRecord | null>(null);
  const [settings, setSettings] = useState<ShowroomSettings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) loadData(id);
  }, [id]);

  const loadData = async (debtorId: string) => {
    try {
      setLoading(true);
      const [dData, sData] = await Promise.all([
        api.getDebtorById(debtorId),
        api.getShowroomSettings(),
      ]);
      setDebtor(dData);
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
        جاري تجهيز كشف الحساب...
      </div>
    );
  }

  if (!debtor) {
    return (
      <div className="text-center py-12" dir="rtl">
        <h3 className="text-base font-bold text-text-primary">سجل المديون غير موجود</h3>
        <Link to="/debtors" className="text-primary text-xs mt-2 inline-block">
          العودة إلى دفتر المديونين (لكريدي)
        </Link>
      </div>
    );
  }

  const remaining = Math.max(0, debtor.total_amount - debtor.paid_amount);

  return (
    <div className="min-h-screen bg-slate-100 py-6 px-4 print:p-0 print:bg-white text-right" dir="rtl">
      {/* شريط التحكم العلوي (يختفي عند الطباعة) */}
      <div className="max-w-[190mm] mx-auto mb-4 flex items-center justify-between no-print">
        <Link
          to="/debtors"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-secondary hover:text-text-primary bg-white px-3 py-2 rounded-card border border-border shadow-2xs"
        >
          <ArrowRight className="w-4 h-4" />
          العودة إلى المديونين (لكريدي)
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

      {/* ورقة A4 الرسمية */}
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

          <div className="text-left font-latin">
            <div className="text-sm font-extrabold text-slate-900">{debtor.reference_number}</div>
            <div className="text-[10px] text-slate-500 mt-0.5">
              تاريخ الطباعة: {formatDate(new Date().toISOString())}
            </div>
          </div>
        </div>

        {/* عنوان الوثيقة */}
        <div className="text-center mb-6 py-2.5 bg-slate-100 border border-slate-300 rounded">
          <h2 className="text-base font-extrabold text-slate-900">
            وثيقة كشف حساب مديون / التزام مالي (لكريدي)
          </h2>
        </div>

        {/* بيانات المديون والمعاملة */}
        <div className="grid grid-cols-2 gap-4 mb-6 avoid-break">
          <div className="p-3.5 border border-slate-300 rounded space-y-1.5">
            <div className="text-[11px] font-bold text-slate-500 border-b border-slate-200 pb-1 mb-1">
              بيانات الطرف المديون
            </div>
            <div>
              <span className="text-slate-600">الاسم الكامل: </span>
              <strong className="text-slate-900 text-sm">{debtor.debtor_name}</strong>
            </div>
            <div>
              <span className="text-slate-600">رقم الهاتف: </span>
              <strong className="font-latin text-slate-900">{debtor.debtor_phone || '—'}</strong>
            </div>
          </div>

          <div className="p-3.5 border border-slate-300 rounded space-y-1.5">
            <div className="text-[11px] font-bold text-slate-500 border-b border-slate-200 pb-1 mb-1">
              تفاصيل الالتزام المالي
            </div>
            <div>
              <span className="text-slate-600">السبب / البيان: </span>
              <strong className="text-slate-900">{debtor.reason}</strong>
            </div>
            {debtor.vehicle_info && (
              <div>
                <span className="text-slate-600">المركبة المعنية: </span>
                <strong className="text-slate-900">{debtor.vehicle_info}</strong>
              </div>
            )}
            <div>
              <span className="text-slate-600">تاريخ التسجيل: </span>
              <strong className="font-latin">{formatDate(debtor.debt_date)}</strong>
              {debtor.due_date && (
                <>
                  {' '}• <span className="text-slate-600">أجل السداد: </span>
                  <strong className="font-latin">{formatDate(debtor.due_date)}</strong>
                </>
              )}
            </div>
          </div>
        </div>

        {/* الملخص المالي */}
        <div className="grid grid-cols-3 gap-3 mb-6 avoid-break text-center">
          <div className="p-3 border border-slate-300 rounded bg-slate-50">
            <span className="block text-[11px] text-slate-600">إجمالي مبلغ الدين</span>
            <span className="font-latin font-extrabold text-sm text-slate-900">
              {formatCurrency(debtor.total_amount)}
            </span>
          </div>
          <div className="p-3 border border-slate-300 rounded bg-slate-50">
            <span className="block text-[11px] text-slate-600">مجموع المسدد</span>
            <span className="font-latin font-extrabold text-sm text-emerald-800">
              {formatCurrency(debtor.paid_amount)}
            </span>
          </div>
          <div className="p-3 border-2 border-slate-900 rounded bg-slate-100">
            <span className="block text-[11px] font-bold text-slate-800">المبلغ المتبقي في الذمة</span>
            <span className="font-latin font-black text-base text-slate-900">
              {formatCurrency(remaining)}
            </span>
          </div>
        </div>

        {/* جدول سجل الدفعات */}
        <div className="mb-6 avoid-break">
          <h3 className="text-xs font-bold text-slate-800 mb-2">سجل الدفعات المستلمة:</h3>
          <table className="w-full text-right text-xs border border-slate-300">
            <thead className="bg-slate-100 text-slate-800">
              <tr>
                <th className="p-2 border-b border-slate-300">#</th>
                <th className="p-2 border-b border-slate-300">تاريخ الدفعة</th>
                <th className="p-2 border-b border-slate-300">المبلغ المدفوع</th>
                <th className="p-2 border-b border-slate-300">طريقة الدفع</th>
                <th className="p-2 border-b border-slate-300">ملاحظات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {debtor.payment_history && debtor.payment_history.length > 0 ? (
                debtor.payment_history.map((entry, idx) => (
                  <tr key={entry.id}>
                    <td className="p-2 font-latin">{idx + 1}</td>
                    <td className="p-2 font-latin">{formatDate(entry.payment_date)}</td>
                    <td className="p-2 font-latin font-bold">{formatCurrency(entry.amount)}</td>
                    <td className="p-2">{PAYMENT_METHOD_LABELS[entry.payment_method] || 'نقداً'}</td>
                    <td className="p-2 text-slate-600">{entry.notes || '—'}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-slate-500">
                    لا توجد دفعات مسجلة حتى تاريخ الطباعة
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {debtor.notes && (
          <div className="mb-8 p-3 border border-slate-300 rounded bg-slate-50 avoid-break">
            <span className="font-bold text-slate-800">ملاحظات / ضمانات مسجلة: </span>
            <span>{debtor.notes}</span>
          </div>
        )}

        {/* التوقيعات */}
        <div className="grid grid-cols-2 gap-8 pt-6 mt-8 border-t border-slate-300 avoid-break text-center">
          <div>
            <p className="font-bold text-slate-800 mb-12">إمضاء وبصمة المديون</p>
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

