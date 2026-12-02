import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Printer, ArrowRight, FileText, Sparkles, Edit3 } from 'lucide-react';
import { api } from '../../lib/api';
import { Vehicle, ShowroomSettings } from '../../types';
import { formatDate, formatNumber } from '../../lib/utils';
import {
  FUEL_TYPE_LABELS,
  TRANSMISSION_LABELS,
  IDENTIFIER_TYPE_LABELS,
} from '../../lib/constants';
import { Button } from '../../components/ui/Button';

/**
 * تحويل السعر تلقائياً إلى صيغة الملايين الجزائرية المعتمدة في بطاقات عرض المعارض (مثال: 1150M)
 * 1 مليون سنتيم = 10,000 د.ج
 */
function formatAlgerianMillions(priceDzd?: number | null): string {
  if (!priceDzd || priceDzd <= 0) return '—';
  // إذا كان الرقم صغيراً (مثلاً أدخله المستخدم مباشرة بالملايين مثل 1150)
  if (priceDzd < 100000) {
    return `${priceDzd}M`;
  }
  const millions = priceDzd / 10000;
  const formatted = Number.isInteger(millions) ? millions.toString() : millions.toFixed(1);
  return `${formatted}M`;
}

export const VehiclePrintCard: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [settings, setSettings] = useState<ShowroomSettings | null>(null);
  const [loading, setLoading] = useState(true);

  // التبديل بين بطاقة العرض الرسمية للزجاج (تصميم حسونة أوطو بالصورة) والبطاقة التقنية المفصلة
  const [cardStyle, setCardStyle] = useState<'poster' | 'technical'>('poster');

  // حقول قابلة للتعديل الفوري قبل الطباعة لضبط النص تماماً كما يريده صاحب المعرض
  const [modeleText, setModeleText] = useState('');
  const [anneeText, setAnneeText] = useState('');
  const [kmText, setKmText] = useState('');
  const [prixText, setPrixText] = useState('');
  const [showCustomizeBar, setShowCustomizeBar] = useState(false);

  useEffect(() => {
    if (id) {
      Promise.all([api.getVehicleById(id), api.getSettings()]).then(([v, s]) => {
        setVehicle(v);
        setSettings(s);
        if (v) {
          const fullModel = [v.brand, v.model, v.trim].filter(Boolean).join(' ');
          setModeleText(`${v.brand} ${v.model}`);
          setAnneeText(v.manufacture_year ? String(v.manufacture_year) : '—');
          setKmText(
            v.mileage !== null && v.mileage !== undefined ? `${v.mileage}KM` : '0KM'
          );
          setPrixText(
            formatAlgerianMillions(v.selling_price || v.purchase_price || null)
          );
          // في حال رغبة المستخدم باستعمال الفئة أيضاً يمكنه تعديلها من شريط التخصيص
          void fullModel;
        }
        setLoading(false);
      });
    }
  }, [id]);

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-xs text-text-muted">
        جاري تجهيز بطاقة معلومات السيارة...
      </div>
    );
  }

  if (!vehicle) {
    return (
      <div className="p-8 text-center text-xs text-text-muted">
        لم يتم العثور على السيارة.
        <Link to="/vehicles" className="block text-primary mt-2">
          العودة للمخزون
        </Link>
      </div>
    );
  }

  const primaryPhoto =
    vehicle.images?.find((img) => img.is_primary)?.storage_path ||
    vehicle.images?.[0]?.storage_path ||
    null;

  return (
    <div className="min-h-screen bg-slate-200 py-6 px-4 print:p-0 print:bg-white">
      {/* شريط التحكم العلوي (يختفي تماماً عند الطباعة) */}
      <div className="max-w-[210mm] mx-auto mb-5 space-y-3 no-print" dir="rtl">
        <div className="bg-surface p-4 rounded-card border border-border shadow-xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to={`/vehicles/${vehicle.id}`}
              className="p-2 rounded-[8px] border border-border text-text-secondary hover:text-text-primary hover:bg-page transition-colors"
              title="العودة لتفاصيل السيارة"
            >
              <ArrowRight className="w-4 h-4" />
            </Link>
            <div>
              <h2 className="text-sm font-bold text-text-primary">
                طباعة بطاقة عرض السيارة — حسونة أوطو
              </h2>
              <p className="text-xs text-text-muted">
                مصممة بمقاس ورقة A4 عمودية جاهزة للوضع على واجهة الزجاج
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* التبديل بين تصميم البوستر الرسمي والورقة الإدارية */}
            <div className="inline-flex rounded-[8px] border border-border bg-page p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setCardStyle('poster')}
                className={`px-3 py-1.5 rounded-[6px] font-bold flex items-center gap-1.5 transition-all ${
                  cardStyle === 'poster'
                    ? 'bg-slate-900 text-white shadow-2xs'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>بطاقة الزجاج (حسونة أوطو)</span>
              </button>
              <button
                type="button"
                onClick={() => setCardStyle('technical')}
                className={`px-3 py-1.5 rounded-[6px] font-bold flex items-center gap-1.5 transition-all ${
                  cardStyle === 'technical'
                    ? 'bg-slate-900 text-white shadow-2xs'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>البطاقة التقنية (VIN)</span>
              </button>
            </div>

            {cardStyle === 'poster' && (
              <button
                type="button"
                onClick={() => setShowCustomizeBar(!showCustomizeBar)}
                className="px-3 py-2 rounded-[8px] border border-border bg-white hover:bg-page text-xs font-bold text-text-primary flex items-center gap-1.5"
              >
                <Edit3 className="w-3.5 h-3.5 text-primary" />
                <span>تعديل القيم قبل الطباعة</span>
              </button>
            )}

            <Button
              variant="primary"
              onClick={handlePrint}
              icon={<Printer className="w-4 h-4" />}
            >
              طباعة البطاقة A4 / PDF
            </Button>
          </div>
        </div>

        {/* شريط تعديل سريع للنصوص الأربعة (مثل كتابة 1150M أو تعديل الموديل بحرية قبل الطباعة) */}
        {cardStyle === 'poster' && showCustomizeBar && (
          <div className="bg-white p-4 rounded-card border border-blue-200 shadow-xs grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">MODÈLE (الموديل):</label>
              <input
                type="text"
                dir="ltr"
                value={modeleText}
                onChange={(e) => setModeleText(e.target.value)}
                className="w-full rounded border border-border px-2.5 py-1.5 font-latin font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">ANNÉE (السنة):</label>
              <input
                type="text"
                dir="ltr"
                value={anneeText}
                onChange={(e) => setAnneeText(e.target.value)}
                className="w-full rounded border border-border px-2.5 py-1.5 font-latin font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">KILOMÉTRAGE (العداد):</label>
              <input
                type="text"
                dir="ltr"
                value={kmText}
                onChange={(e) => setKmText(e.target.value)}
                className="w-full rounded border border-border px-2.5 py-1.5 font-latin font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">PRIX (السعر المعروض):</label>
              <input
                type="text"
                dir="ltr"
                placeholder="مثال: 1150M أو قابل للتفاوض"
                value={prixText}
                onChange={(e) => setPrixText(e.target.value)}
                className="w-full rounded border border-border px-2.5 py-1.5 font-latin font-bold"
              />
            </div>
          </div>
        )}
      </div>

      {/* =====================================================================
          التصميم 1: بطاقة حسونة أوطو الرسمية للعرض على زجاج السيارة (مطابقة للصورة)
         ===================================================================== */}
      {cardStyle === 'poster' ? (
        <div
          dir="ltr"
          style={{
            WebkitPrintColorAdjust: 'exact',
            printColorAdjust: 'exact',
          }}
          className="print-container mx-auto w-full max-w-[200mm] min-h-[276mm] bg-[#f4f4f5] border border-slate-400 shadow-xl print:shadow-none print:border-none flex flex-col justify-between overflow-hidden relative select-none"
        >
          {/* 1. الترويسة العلوية السوداء الفخمة (حسونة أوطو + صورة الواجهة/السيارة) */}
          <div className="relative h-[265px] w-full bg-[#18181b] overflow-hidden border-b-4 border-zinc-300 flex">
            {/* الخلفية اليمنى (صورة السيارة إن وجدت أو واجهة معرض حسونة أوطو) */}
            <div className="absolute inset-y-0 right-0 w-[52%] overflow-hidden bg-zinc-800">
              {primaryPhoto ? (
                <img
                  src={primaryPhoto}
                  alt={modeleText}
                  className="w-full h-full object-cover object-center grayscale-[15%] contrast-110"
                />
              ) : (
                /* تصميم جرافيكي يحاكي واجهة معرض حسونة أوطو مع السيارات المصطفة */
                <div className="w-full h-full bg-gradient-to-br from-zinc-800 via-zinc-900 to-black flex flex-col items-center justify-between p-5 relative">
                  {/* إضاءات سقف المعرض */}
                  <div className="w-full flex justify-around opacity-40">
                    <div className="w-16 h-1 bg-white rounded-full blur-[1px]" />
                    <div className="w-16 h-1 bg-white rounded-full blur-[1px]" />
                    <div className="w-16 h-1 bg-white rounded-full blur-[1px]" />
                  </div>

                  {/* لافتة المعرض الداخلية */}
                  <div className="bg-black/90 border border-white/25 rounded-lg px-6 py-3 text-center shadow-lg">
                    <svg viewBox="0 0 220 55" className="w-32 h-8 mx-auto text-white fill-current">
                      <path d="M18 42 C35 38, 52 20, 95 18 C135 16, 162 28, 198 35 C205 36, 208 40, 202 42 C175 36, 145 25, 98 25 C60 25, 40 39, 18 42 Z" />
                      <path d="M40 44 C55 34, 155 34, 185 43 C155 39, 65 39, 40 44 Z" opacity="0.7" />
                    </svg>
                    <div className="text-white font-extrabold text-lg tracking-wide leading-none mt-0.5" dir="rtl">
                      حسونة أوطو
                    </div>
                    <div className="text-zinc-300 font-latin font-bold text-[10px] tracking-[0.22em] mt-1">
                      HASSOUNA AUTO
                    </div>
                  </div>

                  {/* صف سيارات المعرض التوضيحي في الأسفل */}
                  <div className="w-full flex items-end justify-center gap-3 opacity-85 pb-1">
                    <svg viewBox="0 0 100 50" className="w-20 h-10 text-zinc-200 fill-current">
                      <path d="M12 35 L22 18 L78 18 L88 35 L92 42 L8 42 Z" />
                      <rect x="25" y="21" width="50" height="10" rx="2" fill="#18181b" />
                      <circle cx="22" cy="36" r="4" fill="#18181b" />
                      <circle cx="78" cy="36" r="4" fill="#18181b" />
                    </svg>
                    <svg viewBox="0 0 110 55" className="w-28 h-13 text-white fill-current drop-shadow">
                      <path d="M10 38 L22 16 L88 16 L100 38 L104 47 L6 47 Z" />
                      <rect x="25" y="20" width="60" height="12" rx="3" fill="#18181b" />
                      <ellipse cx="22" cy="38" rx="6" ry="3" fill="#18181b" />
                      <ellipse cx="88" cy="38" rx="6" ry="3" fill="#18181b" />
                      <rect x="38" y="40" width="34" height="4" rx="1" fill="#18181b" />
                    </svg>
                    <svg viewBox="0 0 100 50" className="w-20 h-10 text-zinc-200 fill-current">
                      <path d="M12 35 L22 18 L78 18 L88 35 L92 42 L8 42 Z" />
                      <rect x="25" y="21" width="50" height="10" rx="2" fill="#18181b" />
                      <circle cx="22" cy="36" r="4" fill="#18181b" />
                      <circle cx="78" cy="36" r="4" fill="#18181b" />
                    </svg>
                  </div>
                </div>
              )}
              {/* تدرج دمج جانبي مع القسم الأيسر الأسود */}
              <div className="absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#18181b] to-transparent" />
            </div>

            {/* القسم الأيسر الأسود الرئيسي الذي يحمل شعار واسم حسونة أوطو */}
            <div
              style={{
                clipPath: 'polygon(0 0, 100% 0, 88% 100%, 0 100%)',
              }}
              className="relative z-10 w-[58%] h-full bg-gradient-to-b from-[#141417] via-[#1c1c21] to-[#242429] px-7 py-5 flex flex-col items-center justify-center text-center shadow-2xl"
            >
              {/* رسمة خط السيارة الانسيابي الأبيض أعلى الاسم تماماً كما في البطاقة */}
              <svg
                viewBox="0 0 360 105"
                className="w-[88%] max-w-[270px] h-auto text-white fill-current mb-1 drop-shadow"
              >
                {/* خط السقف العلوي الانسيابي */}
                <path d="M22 68 C68 50, 112 16, 195 16 C258 16, 298 42, 342 54 C320 48, 272 26, 196 25 C122 24, 80 54, 22 68 Z" />
                {/* خط النوافذ والكتف الجانبي */}
                <path d="M52 66 C95 45, 145 32, 222 36 C265 38, 308 52, 345 64 C305 56, 258 45, 212 44 C148 42, 98 52, 52 66 Z" />
                {/* القوس الأمامي والخلفي للعجلات والخط السفلي */}
                <path d="M12 78 C32 62, 65 62, 82 78 L255 78 C272 60, 308 60, 328 78 L348 75 C352 80, 344 85, 326 85 C312 70, 282 70, 268 85 L72 85 C58 70, 30 70, 16 85 C6 85, 5 80, 12 78 Z" />
              </svg>

              {/* اسم المعرض بالعربية بخط عريض فخم */}
              <h1
                dir="rtl"
                className="text-[40px] leading-tight font-black text-white tracking-tight drop-shadow-sm"
              >
                حسونة أوطو
              </h1>

              {/* الاسم باللاتينية */}
              <div className="font-latin text-[20px] font-extrabold tracking-[0.14em] text-zinc-200 mt-0.5">
                HASSOUNA AUTO
              </div>

              {/* الشعار اللفظي بين خطين أبيضين */}
              <div className="w-full flex items-center justify-center gap-2.5 mt-3">
                <span className="h-[1.5px] flex-1 bg-zinc-300/80" />
                <span dir="rtl" className="text-[13px] font-bold text-zinc-100 whitespace-nowrap">
                  سيارتك القادمة تبدأ من هنا
                </span>
                <span className="h-[1.5px] flex-1 bg-zinc-300/80" />
              </div>
            </div>
          </div>

          {/* 2. جسم البطاقة: الخانات الأربع العريضة ذات السهم الجانبي الأسود والأيقونات البيضاء */}
          <div className="flex-1 px-7 py-8 flex flex-col justify-center gap-6 bg-[#f3f4f6]">
            {/* الصف الأول: MODÈLE */}
            <PosterSpecRow
              label="MODÈLE"
              value={modeleText}
              icon={
                /* أيقونة السيارة الأمامية البيضاء */
                <svg viewBox="0 0 64 52" className="w-14 h-12 text-white fill-current">
                  <path d="M14 8 C16 4, 20 3, 32 3 C44 3, 48 4, 50 8 L56 22 C60 24, 62 27, 62 32 L62 42 C62 44, 60 45, 58 45 L58 49 C58 50.5, 56.5 51.5, 54 51.5 L50 51.5 C48 51.5, 47 50.5, 47 49 L47 45 L17 45 L17 49 C17 50.5, 16 51.5, 14 51.5 L10 51.5 C7.5 51.5, 6 50.5, 6 49 L6 45 C4 45, 2 44, 2 42 L2 32 C2 27, 4 24, 8 22 Z M18 9 L13 21 L51 21 L46 9 Z M12 28 C9.5 28, 8 29.8, 8 32 C8 34.2, 9.5 36, 12 36 L19 36 C21 36, 22 34.5, 21 32.5 L19 29 C18 28.2, 16 28, 12 28 Z M52 28 C48 28, 46 28.2, 45 29 L43 32.5 C42 34.5, 43 36, 45 36 L52 36 C54.5 36, 56 34.2, 56 32 C56 29.8, 54.5 28, 52 28 Z M24 35 L40 35 L40 39 L24 39 Z" />
                </svg>
              }
            />

            {/* الصف الثاني: ANNÉE */}
            <PosterSpecRow
              label="ANNÉE"
              value={anneeText}
              icon={
                /* أيقونة الرزنامة / التقويم البيضاء */
                <svg viewBox="0 0 56 56" className="w-13 h-13 text-white fill-current">
                  <path d="M16 4 C18.2 4, 20 5.8, 20 8 L20 11 L36 11 L36 8 C36 5.8, 37.8 4, 40 4 C42.2 4, 44 5.8, 44 8 L44 11 L47 11 C50.3 11, 53 13.7, 53 17 L53 47 C53 50.3, 50.3 53, 47 53 L9 53 C5.7 53, 3 50.3, 3 47 L3 17 C3 13.7, 5.7 11, 9 11 L12 11 L12 8 C12 5.8, 13.8 4, 16 4 Z M9 22 L9 47 L47 47 L47 22 Z M14 27 L22 27 L22 34 L14 34 Z M24 27 L32 27 L32 34 L24 34 Z M34 27 L42 27 L42 34 L34 34 Z M14 37 L22 37 L22 44 L14 44 Z M24 37 L32 37 L32 44 L24 44 Z M34 37 L42 37 L42 44 L34 44 Z" />
                </svg>
              }
            />

            {/* الصف الثالث: KILOMÉTRAGE */}
            <PosterSpecRow
              label="KILOMÉTRAGE"
              smallLabel
              value={kmText}
              icon={
                /* أيقونة عداد السرعة Speedometer البيضاء */
                <svg viewBox="0 0 64 52" className="w-14 h-12 text-white fill-current">
                  <path d="M32 6 C48.6 6, 62 19.4, 62 36 C62 40.5, 61 44.8, 59.2 48.5 L53.5 45.5 C54.8 42.6, 55.5 39.4, 55.5 36 C55.5 23, 45 12.5, 32 12.5 C19 12.5, 8.5 23, 8.5 36 C8.5 39.4, 9.2 42.6, 10.5 45.5 L4.8 48.5 C3 44.8, 2 40.5, 2 36 C2 19.4, 15.4 6, 32 6 Z" />
                  <rect x="30" y="15" width="4" height="6" rx="1" />
                  <rect x="14" y="21" width="4" height="6" rx="1" transform="rotate(-45 16 24)" />
                  <rect x="46" y="21" width="4" height="6" rx="1" transform="rotate(45 48 24)" />
                  <rect x="10" y="34" width="6" height="4" rx="1" />
                  <rect x="48" y="34" width="6" height="4" rx="1" />
                  <path d="M44 21 L34.8 38.2 C35.5 39.8, 35 41.8, 33.5 42.8 C31.6 44, 29 43.5, 27.8 41.6 C26.6 39.7, 27.2 37.2, 29 36 L41.5 19.5 C42.6 18.8, 44.5 19.8, 44 21 Z" />
                </svg>
              }
            />

            {/* الصف الرابع: PRIX */}
            <PosterSpecRow
              label="PRIX"
              largeLabel
              value={prixText}
              icon={
                /* أيقونة كيس المال ($) البيضاء المطابقة للصورة */
                <svg viewBox="0 0 56 60" className="w-13 h-14 text-white fill-current">
                  <path d="M21 5 L35 5 L32 13 C33.5 14, 34 15.5, 33 17 L23 17 C22 15.5, 22.5 14, 24 13 Z" />
                  <path d="M21 19 L35 19 C44 24, 50 33, 50 43 C50 51.5, 43.5 56, 28 56 C12.5 56, 6 51.5, 6 43 C6 33, 12 24, 21 19 Z M29.5 27 L26.5 27 L26.5 29.5 C23.5 30, 21.5 32, 21.5 34.5 C21.5 37.5, 24 38.8, 27.5 39.6 C30.2 40.3, 31.2 41, 31.2 42.4 C31.2 43.8, 29.8 44.8, 27.5 44.8 C25.2 44.8, 23.6 43.8, 23 42.2 L20 43.2 C20.8 45.5, 23 47, 26.5 47.4 L26.5 50 L29.5 50 L29.5 47.4 C32.8 46.9, 34.8 44.9, 34.8 42.1 C34.8 39, 32.4 37.7, 28.6 36.8 C26 36.2, 25 35.5, 25 34.2 C25 33, 26.2 32.1, 28.2 32.1 C30.1 32.1, 31.4 32.9, 32 34.2 L34.8 33.1 C34 31, 32.2 29.8, 29.5 29.5 Z" />
                </svg>
              }
            />
          </div>

          {/* 3. الشريط السفلي المنحني الأسود: Bonne route avec nous + خط السيارة الانسيابي */}
          <div className="relative h-[108px] w-full overflow-hidden bg-[#f3f4f6]">
            {/* خلفية الموجة الرمادية التمهيدية */}
            <svg
              viewBox="0 0 800 120"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full"
            >
              <path
                d="M0 28 Q 220 65, 470 30 T 800 35 L 800 120 L 0 120 Z"
                fill="#9ca3af"
                opacity="0.45"
              />
              <path
                d="M0 52 Q 260 22, 540 20 Q 690 20, 800 42 L 800 120 L 0 120 Z"
                fill="#18181b"
              />
            </svg>

            <div className="relative z-10 h-full px-10 pt-7 flex items-center justify-between text-white">
              {/* عبارة التمني بطريق السلامة بالخط المائل الأنيق */}
              <div
                style={{ fontFamily: "'Georgia', 'Times New Roman', cursive, serif" }}
                className="italic font-bold text-[26px] tracking-wide text-zinc-100 drop-shadow"
              >
                Bonne route avec nous
              </div>

              {/* رسمة سقف السيارة الجانبي الأبيض في أقصى اليمين السفلي */}
              <svg
                viewBox="0 0 260 70"
                className="w-52 h-14 text-zinc-200 fill-current translate-y-1"
              >
                <path d="M12 56 C48 34, 96 14, 165 16 C208 17, 236 34, 254 48 C230 38, 198 25, 160 25 C102 25, 58 40, 12 56 Z" />
                <path d="M44 58 C88 42, 168 38, 242 54 C178 46, 98 48, 44 58 Z" opacity="0.8" />
              </svg>
            </div>
          </div>
        </div>
      ) : (
        /* =====================================================================
            التصميم 2: البطاقة التقنية المفصلة (تتضمن الأرقام التعريفية VIN والملف الإداري)
           ===================================================================== */
        <div
          dir="rtl"
          className="max-w-[200mm] mx-auto bg-white p-8 sm:p-10 border border-border shadow-sm print-container text-text-primary"
        >
          <div className="flex items-center justify-between pb-5 border-b-2 border-slate-900">
            <div className="flex items-center gap-4">
              <img src="/logo.svg" alt="شعار المعرض" className="w-14 h-14 object-contain shrink-0" />
              <div className="space-y-0.5">
                <h1 className="text-xl font-bold text-navy">
                  {settings?.name || 'معرض حسونة أوتو'}
                </h1>
                <p className="text-xs text-text-secondary">
                  {settings?.address || 'أميه ونسة – الوادي، طريق تقرت'} • هاتف:{' '}
                  <span className="font-latin">{settings?.phone || '0662309669'}</span>
                </p>
              </div>
            </div>
            <div className="px-3 py-1 bg-slate-900 text-white rounded text-xs font-bold">
              البطاقة التقنية والأرقام التعريفية
            </div>
          </div>

          <div className="my-5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded">
              <span className="text-text-muted block text-[11px]">السيارة:</span>
              <span className="font-bold text-slate-900 font-latin">
                {vehicle.brand} {vehicle.model}
              </span>
            </div>
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded">
              <span className="text-text-muted block text-[11px]">سنة الصنع:</span>
              <span className="font-bold text-slate-900 font-latin">
                {vehicle.manufacture_year || '—'}
              </span>
            </div>
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded">
              <span className="text-text-muted block text-[11px]">الوقود / الحركة:</span>
              <span className="font-bold text-slate-900">
                {vehicle.fuel_type ? FUEL_TYPE_LABELS[vehicle.fuel_type] : '—'} /{' '}
                {vehicle.transmission ? TRANSMISSION_LABELS[vehicle.transmission] : '—'}
              </span>
            </div>
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded">
              <span className="text-text-muted block text-[11px]">العداد:</span>
              <span className="font-bold text-slate-900 font-latin">
                {formatNumber(vehicle.mileage, 'كم')}
              </span>
            </div>
          </div>

          <div className="mb-6 avoid-break">
            <h3 className="text-xs font-bold text-slate-700 pb-2 mb-2 border-b border-slate-200">
              الأرقام التعريفية المسجلة للمركبة:
            </h3>
            <table className="w-full text-right text-xs border border-slate-300">
              <thead className="bg-slate-100 text-slate-800">
                <tr>
                  <th className="p-2.5 border-b border-slate-300 font-bold w-1/3">نوع الرقم</th>
                  <th className="p-2.5 border-b border-slate-300 font-bold">القيمة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {vehicle.identifiers && vehicle.identifiers.length > 0 ? (
                  vehicle.identifiers.map((ident) => (
                    <tr key={ident.id}>
                      <td className="p-2.5 font-semibold">
                        {ident.identifier_type === 'other'
                          ? ident.custom_type_name || 'رقم آخر'
                          : IDENTIFIER_TYPE_LABELS[ident.identifier_type]}
                      </td>
                      <td className="p-2.5 font-mono font-bold font-latin text-sm">
                        {ident.identifier_value}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={2} className="p-4 text-center text-text-muted">
                      لا توجد أرقام تعريفية مسجلة
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {vehicle.description && (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded text-xs">
              <strong className="block mb-1">ملاحظات الفحص:</strong>
              {vehicle.description}
            </div>
          )}

          <div className="mt-6 pt-3 border-t border-slate-200 text-[11px] text-text-muted flex justify-between">
            <span>تاريخ دخول المخزون: {formatDate(vehicle.purchase_date)}</span>
            <span>السعر المعروض: {prixText}</span>
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * مكون السطر الواحد في بطاقة عرض الزجاج (سهم أسود داكن على اليسار + إطار فضي فاتح للقيمة على اليمين)
 */
interface PosterSpecRowProps {
  label: string;
  value: string;
  icon: React.ReactNode;
  smallLabel?: boolean;
  largeLabel?: boolean;
}

const PosterSpecRow: React.FC<PosterSpecRowProps> = ({
  label,
  value,
  icon,
  smallLabel,
  largeLabel,
}) => {
  return (
    <div className="relative h-[102px] w-full rounded-[14px] border-2 border-zinc-400/80 bg-[#ededf0] shadow-xs flex items-stretch overflow-hidden">
      {/* كتلة السهم اليسرى السوداء مع خط التحديد الأبيض الداخلي */}
      <div
        style={{
          clipPath: 'polygon(0 0, 88% 0, 100% 50%, 88% 100%, 0 100%)',
        }}
        className="relative w-[44%] h-full bg-gradient-to-r from-[#1c1c20] to-[#2c2c32] pl-5 pr-8 flex items-center gap-3.5 shrink-0"
      >
        {/* إطار داخلي رفيع أبيض/فضي يحاكي التصميم الأصلي */}
        <div
          style={{
            clipPath: 'polygon(0 0, 88% 0, 98.5% 50%, 88% 100%, 0 100%)',
          }}
          className="pointer-events-none absolute inset-[5px] border border-white/35 rounded-l-[9px]"
        />

        <div className="relative z-10 shrink-0 flex items-center justify-center w-14">
          {icon}
        </div>

        <div
          className={`relative z-10 font-latin font-extrabold text-white tracking-wide uppercase leading-none ${
            largeLabel
              ? 'text-[34px] tracking-wider'
              : smallLabel
              ? 'text-[19px] tracking-normal'
              : 'text-[26px]'
          }`}
        >
          {label}
        </div>
      </div>

      {/* خانة القيمة اليمنى بخط واضح وعريض جداً للقراءة من خلف زجاج السيارة */}
      <div className="flex-1 flex items-center justify-center px-5 text-center">
        <span className="font-latin font-bold text-[#18181b] text-[33px] tracking-tight leading-tight truncate">
          {value}
        </span>
      </div>
    </div>
  );
};
