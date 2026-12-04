import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AOS from 'aos';
import 'aos/dist/aos.css';
import {
  Car,
  Search,
  Phone,
  MessageCircle,
  MapPin,
  Clock,
  Star,
  Fuel,
  Gauge,
  Calendar,
  Settings2,
  ShieldCheck,
  ArrowLeftRight,
  KeyRound,
  ShoppingBag,
  CheckCircle2,
  X,
  ChevronRight,
  ChevronLeft,
  SlidersHorizontal,
  Sparkles,
  ExternalLink,
  Wrench,
  BadgeCheck,
  ArrowUp,
  Gift,
} from 'lucide-react';
import { api } from '../../lib/api';
import { PromoPopupModal } from './PromoPopupModal';
import { OnlineStoreConfig, Vehicle } from '../../types';
import { FUEL_TYPE_LABELS, TRANSMISSION_LABELS } from '../../lib/constants';
import { formatNumber } from '../../lib/utils';
import { STORE_THEMES, formatStorePrice, buildWhatsAppLink } from './storeTheme';

export const PublicStorefrontPage: React.FC = () => {
  const [config, setConfig] = useState<OnlineStoreConfig | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);

  // شريط التقدم العلوي وزر العودة للأعلى والبطاقة الإعلانية المنبثقة
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [showPromoPopup, setShowPromoPopup] = useState(false);

  // البحث والفلاتر الحية للزبائن
  const [search, setSearch] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('all');
  const [fuelFilter, setFuelFilter] = useState('all');
  const [transmissionFilter, setTransmissionFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'newest' | 'price_asc' | 'price_desc' | 'mileage_asc'>('newest');

  // نافذة تفاصيل السيارة المختارة
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  // نموذج استفسار / حجز موعد معاينة لسيارة
  const [bookingName, setBookingName] = useState('');
  const [bookingPhone, setBookingPhone] = useState('');
  const [bookingMsg, setBookingMsg] = useState('');
  const [bookingSent, setBookingSent] = useState(false);
  const [submittingBooking, setSubmittingBooking] = useState(false);

  // نموذج طلب تبادل سيارة (Échange Online)
  const [tradeName, setTradeName] = useState('');
  const [tradePhone, setTradePhone] = useState('');
  const [tradeMyCar, setTradeMyCar] = useState('');
  const [tradeWantedCar, setTradeWantedCar] = useState('');
  const [tradeNotes, setTradeNotes] = useState('');
  const [tradeSent, setTradeSent] = useState(false);
  const [submittingTrade, setSubmittingTrade] = useState(false);

  useEffect(() => {
    AOS.init({
      duration: 750,
      easing: 'ease-out-cubic',
      once: true,
      offset: 35,
    });
    loadStore();
  }, []);

  // متابعة شريط التمرير السلس أعلى الصفحة
  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;
      setScrollProgress(pct);
      setShowScrollTop(scrollTop > 420);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // تحديث AOS عند تغير البيانات أو الفلاتر لضمان ظهور جميع العناصر بسلاسة
  useEffect(() => {
    if (!loading) {
      const timer = setTimeout(() => {
        AOS.refreshHard();
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [loading, selectedBrand, fuelFilter, transmissionFilter, sortBy, search, vehicles.length]);

  // إظهار البطاقة الإعلانية المنبثقة تلقائياً للزائر في حال كانت مفعّلة
  useEffect(() => {
    if (!loading && config?.is_active && config?.promo_popup_enabled) {
      const seenKey = `promo_seen_${config.updated_at || 'v1'}`;
      if (!sessionStorage.getItem(seenKey)) {
        const delayMs = Math.max(0, Number(config.promo_popup_delay_seconds ?? 1)) * 1000;
        const timer = setTimeout(() => {
          setShowPromoPopup(true);
          sessionStorage.setItem(seenKey, '1');
        }, delayMs);
        return () => clearTimeout(timer);
      }
    }
  }, [loading, config]);

  const loadStore = async () => {
    try {
      setLoading(true);
      const [cfg, vData] = await Promise.all([api.getStoreConfig(), api.getVehicles()]);
      setConfig(cfg);
      setVehicles(vData);
    } catch (err) {
      console.error('Error loading public storefront:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !config) {
    return (
      <div
        className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center gap-4"
        dir="rtl"
      >
        <div className="relative">
          <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center animate-pulse">
            <Car className="w-7 h-7 text-amber-400" />
          </div>
          <div className="absolute -inset-2 border-2 border-amber-400/50 border-t-transparent rounded-3xl animate-spin" />
        </div>
        <p className="text-xs text-slate-300 font-bold tracking-wide">
          جاري تجهيز واجهة المتجر الإلكتروني...
        </p>
      </div>
    );
  }

  const theme = STORE_THEMES[config.theme_preset] || STORE_THEMES.luxury_gold;
  const dark = config.dark_mode;

  // وضع الصيانة
  if (!config.is_active) {
    return (
      <div
        className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 text-center space-y-4"
        dir="rtl"
      >
        <div className="w-20 h-20 rounded-2xl bg-white p-2.5 shadow-xl" data-aos="zoom-in">
          <img src="/logo.svg" alt={config.store_name} className="w-full h-full object-contain" />
        </div>
        <h1 className="text-2xl font-black" data-aos="fade-up">
          {config.store_name}
        </h1>
        <p className="text-sm text-slate-300 max-w-md" data-aos="fade-up" data-aos-delay="100">
          المتجر الإلكتروني حالياً قيد التحديث وتجهيز أحدث السيارات. يمكنكم التواصل معنا مباشرة عبر الهاتف أو
          واتساب!
        </p>
        <div className="flex items-center gap-3 pt-2" data-aos="fade-up" data-aos-delay="200">
          <a
            href={`tel:${config.phone}`}
            className="px-5 py-2.5 rounded-xl bg-white text-slate-950 font-bold text-xs flex items-center gap-2 hover:scale-105 transition-transform"
          >
            <Phone className="w-4 h-4" />
            <span className="font-latin">{config.phone}</span>
          </a>
          <a
            href={buildWhatsAppLink(config.whatsapp_number, `السلام عليكم ${config.store_name}`)}
            target="_blank"
            rel="noreferrer"
            className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-xs flex items-center gap-2 hover:scale-105 transition-transform"
          >
            <MessageCircle className="w-4 h-4" />
            <span>واتساب مباشر</span>
          </a>
        </div>
      </div>
    );
  }

  // السيارات الظاهرة تلقائياً في المتجر حسب إعدادات التخصيص
  const visibleVehicles = vehicles.filter((v) => {
    if (config.hidden_vehicle_ids.includes(v.id)) return false;
    if (v.status === 'sold' && !config.show_sold_vehicles) return false;
    if (v.status === 'reserved' && !config.show_reserved_vehicles) return false;
    return true;
  });

  const availableCount = visibleVehicles.filter((v) => v.status === 'available').length;
  const soldCount = visibleVehicles.filter((v) => v.status === 'sold').length;
  const uniqueBrands = Array.from(new Set(visibleVehicles.map((v) => v.brand))).sort();

  const filteredVehicles = visibleVehicles
    .filter((v) => {
      if (selectedBrand !== 'all' && v.brand !== selectedBrand) return false;
      if (fuelFilter !== 'all' && v.fuel_type !== fuelFilter) return false;
      if (transmissionFilter !== 'all' && v.transmission !== transmissionFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase().trim();
        return (
          v.brand.toLowerCase().includes(q) ||
          v.model.toLowerCase().includes(q) ||
          (v.trim && v.trim.toLowerCase().includes(q)) ||
          (v.color && v.color.toLowerCase().includes(q)) ||
          String(v.manufacture_year || '').includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => {
      // السيارات المتاحة أولاً ثم المحجوزة ثم المباعة
      const rank = (status: string) =>
        status === 'available' ? 0 : status === 'reserved' ? 1 : status === 'under_process' ? 2 : 3;
      const rDiff = rank(a.status) - rank(b.status);
      if (rDiff !== 0) return rDiff;

      // السيارات المميزة تتصدر فئتها
      const aFeat = config.featured_vehicle_ids.includes(a.id) ? 1 : 0;
      const bFeat = config.featured_vehicle_ids.includes(b.id) ? 1 : 0;
      if (aFeat !== bFeat) return bFeat - aFeat;

      const priceA = a.selling_price || a.purchase_price || 0;
      const priceB = b.selling_price || b.purchase_price || 0;
      if (sortBy === 'price_asc') return priceA - priceB;
      if (sortBy === 'price_desc') return priceB - priceA;
      if (sortBy === 'mileage_asc') return (a.mileage || 9999999) - (b.mileage || 9999999);
      return (b.created_at || '').localeCompare(a.created_at || '');
    });

  const openVehicleShowcase = (v: Vehicle) => {
    setSelectedVehicle(v);
    setActivePhotoIdx(0);
    setBookingSent(false);
    setBookingName('');
    setBookingPhone('');
    setBookingMsg('');
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVehicle || !bookingName.trim() || !bookingPhone.trim()) return;
    try {
      setSubmittingBooking(true);
      await api.createStoreInquiry({
        inquiry_type: 'booking',
        customer_name: bookingName.trim(),
        customer_phone: bookingPhone.trim(),
        vehicle_id: selectedVehicle.id,
        vehicle_title: `${selectedVehicle.brand} ${selectedVehicle.model} (${selectedVehicle.manufacture_year || ''})`,
        message:
          bookingMsg.trim() ||
          (selectedVehicle.status === 'sold'
            ? 'أبحث عن سيارة مشابهة لهذه السيارة التي تم بيعها.'
            : 'أرغب في الاستفسار وحجز موعد لمعاينة هذه السيارة في المعرض.'),
      });
      setBookingSent(true);
    } catch (err) {
      console.error(err);
    } finally {
      setSubmittingBooking(false);
    }
  };

  const handleTradeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tradeName.trim() || !tradePhone.trim() || !tradeMyCar.trim()) return;
    try {
      setSubmittingTrade(true);
      await api.createStoreInquiry({
        inquiry_type: 'trade_in',
        customer_name: tradeName.trim(),
        customer_phone: tradePhone.trim(),
        vehicle_title: tradeWantedCar.trim() || 'تحديد لاحقاً بالمعرض',
        trade_in_car_info: tradeMyCar.trim(),
        message: tradeNotes.trim() || 'طلب تقييم وتبادل سيارة عبر المتجر الإلكتروني',
      });
      setTradeSent(true);
      setTradeName('');
      setTradePhone('');
      setTradeMyCar('');
      setTradeWantedCar('');
      setTradeNotes('');
    } catch (err) {
      console.error(err);
    } finally {
      setSubmittingTrade(false);
    }
  };

  return (
    <div
      dir="rtl"
      className={`min-h-screen font-sans transition-colors overflow-x-hidden ${
        dark ? 'bg-zinc-950 text-zinc-100' : 'bg-slate-50 text-slate-900'
      }`}
    >
      {/* شريط الإعلان العلوي مع لمعة ناعمة */}
      {config.announcement_banner && (
        <div
          className={`relative overflow-hidden store-shimmer px-4 py-2 text-center text-xs font-extrabold ${theme.badgeBg}`}
        >
          {config.announcement_banner}
        </div>
      )}

      {/* الهيدر الزجاجي الثابت + شريط التمرير التفاعلي */}
      <header
        className={`sticky top-0 z-40 backdrop-blur-xl border-b transition-all ${
          dark
            ? 'bg-zinc-950/85 border-zinc-800'
            : 'bg-white/90 border-slate-200/90 shadow-2xs'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white p-1 border border-slate-200 shadow-xs shrink-0 flex items-center justify-center transition-transform hover:scale-105">
              <img
                src="/logo.svg"
                alt={config.store_name}
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-black tracking-tight leading-tight">
                {config.store_name}
              </h1>
              <p className="text-[11px] opacity-65 hidden sm:block">{config.tagline}</p>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs font-bold">
            <a href="#catalog" className="hover:opacity-75 transition-opacity">
              السيارات المتوفرة
            </a>
            {config.show_services_section && (
              <a href="#services" className="hover:opacity-75 transition-opacity">
                خدماتنا
              </a>
            )}
            {config.show_trade_in_form && (
              <a href="#trade-in" className="hover:opacity-75 transition-opacity">
                تبادل سيارتك (Échange)
              </a>
            )}
            <a href="#contact" className="hover:opacity-75 transition-opacity">
              العنوان والتواصل
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <a
              href={`tel:${config.phone}`}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold font-latin transition-all hover:scale-105 ${
                dark
                  ? 'border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-white'
                  : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-900'
              }`}
            >
              <Phone className="w-3.5 h-3.5 text-emerald-500" />
              <span>{config.phone}</span>
            </a>

            <a
              href={buildWhatsAppLink(
                config.whatsapp_number,
                `السلام عليكم ${config.store_name}، أتصفح متجركم الإلكتروني وأرغب في الاستفسار.`
              )}
              target="_blank"
              rel="noreferrer"
              className={`relative overflow-hidden store-shimmer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold shadow-sm transition-all hover:scale-105 active:scale-95 ${theme.primaryBtn}`}
            >
              <MessageCircle className="w-4 h-4" />
              <span>تواصل واتساب</span>
            </a>
          </div>
        </div>

        {/* مؤشر التمرير التفاعلي أعلى الشاشة */}
        <div className="h-[2.5px] w-full bg-transparent overflow-hidden">
          <div
            className="h-full transition-all duration-150"
            style={{
              width: `${scrollProgress}%`,
              backgroundColor: theme.swatch,
            }}
          />
        </div>
      </header>

      {/* البانر الرئيسي Hero مع إضاءات متحركة وتأثيرات AOS */}
      <section className={`relative overflow-hidden bg-gradient-to-br ${theme.heroBg} text-white`}>
        {/* دوائر إضاءة متوهجة عائمة في الخلفية */}
        <div
          className="absolute -top-24 -right-24 w-80 h-80 rounded-full blur-[110px] opacity-30 animate-float-slow pointer-events-none"
          style={{ backgroundColor: theme.swatch }}
        />
        <div
          className="absolute -bottom-28 -left-24 w-96 h-96 rounded-full blur-[130px] opacity-25 animate-float-slow pointer-events-none"
          style={{ backgroundColor: theme.swatch, animationDelay: '3s' }}
        />
        <div className="absolute inset-0 pointer-events-none opacity-25 bg-[radial-gradient(#ffffff25_1px,transparent_1px)] [background-size:22px_22px]" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20 relative z-10 text-center space-y-5">
          <div
            data-aos="fade-down"
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-white/20 text-xs font-bold backdrop-blur-md shadow-lg"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
            <span>
              تحديث تلقائي ومباشر من المعرض •{' '}
              <strong className="font-latin text-amber-300">{availableCount}</strong> سيارة جاهزة
              للتسليم
              {soldCount > 0 && (
                <>
                  {' '}
                  • <strong className="font-latin text-emerald-300">{soldCount}</strong> تم بيعها
                  بنجاح
                </>
              )}
            </span>
          </div>

          <h2
            data-aos="fade-up"
            data-aos-delay="100"
            className="text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight max-w-4xl mx-auto leading-tight drop-shadow"
          >
            {config.hero_title}
          </h2>

          <p
            data-aos="fade-up"
            data-aos-delay="180"
            className="text-xs sm:text-sm text-white/80 max-w-2xl mx-auto leading-relaxed"
          >
            {config.hero_subtitle}
          </p>

          {/* شريط البحث السريع داخل الهيرو */}
          <div className="max-w-2xl mx-auto pt-3" data-aos="zoom-in" data-aos-delay="260">
            <div className="relative group">
              <Search className="w-5 h-5 text-slate-400 group-focus-within:text-slate-800 transition-colors absolute right-4 top-3.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ابحث عن سيارتك القادمة... (مثال: Toyota، Golf، Tucson، 2023...)"
                className="w-full h-12 rounded-2xl bg-white text-slate-900 pr-12 pl-4 text-xs sm:text-sm font-semibold shadow-2xl placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-white/25 transition-all"
              />
            </div>
          </div>

          {/* شارات الثقة السريعة */}
          <div
            data-aos="fade-up"
            data-aos-delay="340"
            className="flex flex-wrap items-center justify-center gap-3 sm:gap-6 pt-3 text-[11px] font-bold text-white/80"
          >
            <span className="inline-flex items-center gap-1.5">
              <BadgeCheck className="w-4 h-4 text-emerald-400" />
              <span>فحص تقني مضمون 100%</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ArrowLeftRight className="w-4 h-4 text-amber-400" />
              <span>إمكانية التبادل (Échange)</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-sky-400" />
              <span>{config.address}</span>
            </span>
          </div>
        </div>
      </section>

      {/* قسم معرض السيارات المزامنة تلقائياً */}
      <section id="catalog" className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        {/* أزرار الماركات الديناميكية + الفلاتر */}
        <div
          data-aos="fade-up"
          className="flex flex-col lg:flex-row lg:items-center justify-between gap-4"
        >
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setSelectedBrand('all')}
              className={`px-4 py-2 rounded-full text-xs font-extrabold border transition-all hover:scale-105 active:scale-95 ${
                selectedBrand === 'all'
                  ? `${theme.primaryBtn} border-transparent shadow-sm`
                  : dark
                  ? 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              جميع الماركات ({visibleVehicles.length})
            </button>
            {uniqueBrands.map((brand) => (
              <button
                key={brand}
                onClick={() => setSelectedBrand(brand)}
                className={`px-3.5 py-2 rounded-full text-xs font-bold border font-latin transition-all hover:scale-105 active:scale-95 ${
                  selectedBrand === brand
                    ? `${theme.primaryBtn} border-transparent shadow-sm`
                    : dark
                    ? 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {brand}
              </button>
            ))}
          </div>

          {/* فلاتر الوقود، ناقل الحركة، والترتيب */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <SlidersHorizontal className="w-4 h-4 opacity-50 hidden sm:block" />
            <select
              value={fuelFilter}
              onChange={(e) => setFuelFilter(e.target.value)}
              aria-label="الوقود"
              className={`rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                dark ? 'bg-zinc-900 border-zinc-800 text-white' : 'bg-white border-slate-200'
              }`}
            >
              <option value="all">كل أنواع الوقود</option>
              <option value="petrol">بنزين</option>
              <option value="diesel">ديزل</option>
              <option value="hybrid">هجين</option>
              <option value="electric">كهربائي</option>
              <option value="lpg">غاز LPG</option>
            </select>

            <select
              value={transmissionFilter}
              onChange={(e) => setTransmissionFilter(e.target.value)}
              aria-label="ناقل الحركة"
              className={`rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                dark ? 'bg-zinc-900 border-zinc-800 text-white' : 'bg-white border-slate-200'
              }`}
            >
              <option value="all">كل نواقل الحركة</option>
              <option value="automatic">أوتوماتيك</option>
              <option value="manual">يدوي</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              aria-label="الترتيب"
              className={`rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                dark ? 'bg-zinc-900 border-zinc-800 text-white' : 'bg-white border-slate-200'
              }`}
            >
              <option value="newest">الأحدث إضافة</option>
              <option value="price_asc">السعر: من الأقل للأعلى</option>
              <option value="price_desc">السعر: من الأعلى للأقل</option>
              <option value="mileage_asc">الأقل مسافة مقطوعة</option>
            </select>
          </div>
        </div>

        {/* شبكة بطاقات السيارات مع تأثير الدخول المتتالي AOS وتأثير «تم البيع» السينمائي */}
        {filteredVehicles.length === 0 ? (
          <div
            data-aos="fade-up"
            className={`p-14 text-center rounded-2xl border ${
              dark ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-slate-200'
            }`}
          >
            <Car className="w-12 h-12 mx-auto opacity-30 mb-3" />
            <h3 className="text-base font-bold">لا توجد سيارات مطابقة لبحثك حالياً</h3>
            <p className="text-xs opacity-65 mt-1">
              جرّب تغيير الفلاتر أو تواصل معنا لطلب سيارة معينة.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredVehicles.map((v, idx) => {
              const primaryImg =
                v.images?.find((i) => i.is_primary)?.storage_path || v.images?.[0]?.storage_path;
              const isFeatured = config.featured_vehicle_ids.includes(v.id);
              const isSold = v.status === 'sold';
              const isReserved = v.status === 'reserved';
              const priceObj = formatStorePrice(
                v.selling_price || v.purchase_price,
                config.price_display
              );

              return (
                <div
                  key={v.id}
                  data-aos="fade-up"
                  data-aos-delay={(idx % 3) * 90}
                  onClick={() => openVehicleShowcase(v)}
                  className={`group relative rounded-2xl border overflow-hidden cursor-pointer transition-all duration-300 flex flex-col ${
                    isSold
                      ? dark
                        ? 'bg-zinc-900/75 border-zinc-800 opacity-90 hover:opacity-100'
                        : 'bg-white/90 border-slate-200/90 opacity-95 hover:opacity-100 hover:shadow-lg'
                      : isFeatured
                      ? dark
                        ? 'bg-zinc-900 border-amber-500/50 hover:-translate-y-2 hover:shadow-[0_18px_40px_rgba(245,158,11,0.16)]'
                        : 'bg-white border-amber-300 shadow-sm hover:-translate-y-2 hover:shadow-2xl'
                      : dark
                      ? 'bg-zinc-900 border-zinc-800 hover:border-zinc-600 hover:-translate-y-2 hover:shadow-2xl'
                      : 'bg-white border-slate-200 hover:border-slate-300 shadow-xs hover:-translate-y-2 hover:shadow-2xl'
                  }`}
                >
                  {/* صورة السيارة + تأثيرات الحالة (مباعة / محجوزة / مميزة) */}
                  <div className="relative h-56 bg-slate-900 overflow-hidden">
                    {primaryImg ? (
                      <img
                        src={primaryImg}
                        alt={`${v.brand} ${v.model}`}
                        className={`w-full h-full object-cover transition-all duration-700 ${
                          isSold
                            ? 'grayscale-[78%] brightness-[0.65] group-hover:grayscale-[35%] group-hover:brightness-[0.82] group-hover:scale-105'
                            : 'group-hover:scale-110'
                        }`}
                      />
                    ) : (
                      <div
                        className={`w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-800 to-slate-950 text-slate-400 ${
                          isSold ? 'opacity-65' : ''
                        }`}
                      >
                        <Car className="w-14 h-14 opacity-35 mb-1 transition-transform duration-500 group-hover:scale-110" />
                        <span className="text-[11px] font-bold opacity-60">{config.store_name}</span>
                      </div>
                    )}

                    {/* تدرج سفلي سينمائي لوضوح الصورة */}
                    <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/65 to-transparent pointer-events-none" />

                    {/* ============================================================
                        تأثير السيارة المباعة (إذا تباعت): ختم مائل احترافي + لمعان
                       ============================================================ */}
                    {isSold && (
                      <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/25 backdrop-blur-[1px] pointer-events-none">
                        <div className="animate-sold-stamp relative overflow-hidden store-shimmer w-[130%] py-2.5 bg-gradient-to-r from-rose-700 via-red-600 to-rose-700 border-y-2 border-white/80 shadow-[0_10px_30px_rgba(0,0,0,0.6)] flex items-center justify-center gap-3 text-white">
                          <CheckCircle2 className="w-5 h-5 text-white shrink-0 drop-shadow" />
                          <span className="text-base sm:text-lg font-black tracking-wide drop-shadow">
                            تم البيع
                          </span>
                          <span className="w-1.5 h-1.5 rounded-full bg-white/80" />
                          <span className="font-latin text-sm sm:text-base font-black tracking-[0.2em] uppercase drop-shadow">
                            VENDU
                          </span>
                        </div>
                      </div>
                    )}

                    {/* تأثير السيارة المحجوزة بالعربون */}
                    {isReserved && (
                      <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 z-20 flex items-center justify-center pointer-events-none">
                        <div className="relative overflow-hidden store-shimmer px-6 py-1.5 -rotate-6 rounded-lg bg-amber-500/95 border-2 border-white/80 shadow-xl text-zinc-950 flex items-center gap-2 font-black text-xs">
                          <span>محجوزة بالعربون</span>
                          <span className="font-latin tracking-widest uppercase">• RÉSERVÉE</span>
                        </div>
                      </div>
                    )}

                    {/* الشارات العلوية */}
                    <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5">
                      {v.status === 'available' && (
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-emerald-500 text-white shadow-md flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                          <span>متاحة الآن</span>
                        </span>
                      )}
                      {isFeatured && !isSold && (
                        <span className="relative overflow-hidden store-shimmer px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-amber-400 text-zinc-950 shadow-md flex items-center gap-1">
                          <Star className="w-3 h-3 fill-zinc-950" />
                          <span>مميزة</span>
                        </span>
                      )}
                    </div>

                    {v.images && v.images.length > 1 && (
                      <span className="absolute bottom-2.5 left-2.5 z-10 px-2.5 py-0.5 rounded-full bg-black/70 backdrop-blur-sm text-white text-[10px] font-latin font-bold">
                        {v.images.length} صور
                      </span>
                    )}
                  </div>

                  {/* تفاصيل البطاقة */}
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-base font-black tracking-tight group-hover:text-primary transition-colors">
                            {v.brand} {v.model}
                          </h3>
                          <p className="text-xs opacity-65 mt-0.5">
                            {v.trim || 'فئة قياسية'} {v.color ? `• ${v.color}` : ''}
                          </p>
                        </div>
                        {v.manufacture_year && (
                          <span
                            className={`px-2.5 py-1 rounded-lg text-xs font-latin font-extrabold border ${
                              dark
                                ? 'bg-zinc-800 border-zinc-700 text-zinc-200'
                                : 'bg-slate-100 border-slate-200 text-slate-800'
                            }`}
                          >
                            {v.manufacture_year}
                          </span>
                        )}
                      </div>

                      {/* مواصفات سريعة */}
                      <div
                        className={`grid grid-cols-3 gap-2 mt-3.5 pt-3 border-t text-[11px] ${
                          dark ? 'border-zinc-800 text-zinc-300' : 'border-slate-100 text-slate-600'
                        }`}
                      >
                        <div className="flex items-center gap-1">
                          <Gauge className="w-3.5 h-3.5 opacity-60 shrink-0" />
                          <span className="font-latin truncate">
                            {v.mileage !== null && v.mileage !== undefined
                              ? `${formatNumber(v.mileage)} كم`
                              : '0 كم'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Fuel className="w-3.5 h-3.5 opacity-60 shrink-0" />
                          <span className="truncate">
                            {v.fuel_type ? FUEL_TYPE_LABELS[v.fuel_type] : '—'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Settings2 className="w-3.5 h-3.5 opacity-60 shrink-0" />
                          <span className="truncate">
                            {v.transmission ? TRANSMISSION_LABELS[v.transmission] : '—'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* السعر وزر التفاصيل (يتغير تلقائياً إذا كانت السيارة مباعة) */}
                    <div
                      className={`pt-3 border-t flex items-center justify-between gap-2 ${
                        dark ? 'border-zinc-800' : 'border-slate-100'
                      }`}
                    >
                      {isSold ? (
                        <div>
                          <div className="text-xs font-extrabold text-rose-600 flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>تم بيعها بحمد الله</span>
                          </div>
                          {config.price_display !== 'hidden' && (
                            <div className="text-[11px] opacity-50 line-through font-latin">
                              {priceObj.main}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div>
                          <div className={`text-base font-black ${theme.accentText}`}>
                            {priceObj.main}
                          </div>
                          {priceObj.secondary && (
                            <div className="text-[10px] opacity-60 font-latin">
                              {priceObj.secondary}
                            </div>
                          )}
                        </div>
                      )}

                      <span
                        className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all group-hover:scale-105 ${
                          isSold
                            ? dark
                              ? 'bg-zinc-800 text-zinc-300'
                              : 'bg-slate-200 text-slate-700'
                            : theme.primaryBtn
                        }`}
                      >
                        {isSold ? 'طلب سيارة مشابهة' : 'التفاصيل والطلب'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* قسم خدمات المعرض مع تأثيرات AOS المتتالية */}
      {config.show_services_section && (
        <section
          id="services"
          className={`py-14 border-y ${
            dark ? 'bg-zinc-900/50 border-zinc-800' : 'bg-white border-slate-200'
          }`}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="text-center space-y-1.5" data-aos="fade-up">
              <h3 className="text-2xl font-black">خدمات {config.store_name}</h3>
              <p className="text-xs opacity-65">نرافقك في كل خطوة لاقتناء أو بيع سيارتك بكل ثقة</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  icon: ShoppingBag,
                  title: 'بيع وشراء السيارات',
                  desc: 'تشكيلة مختارة من السيارات الجديدة والمستعملة المفحوصة بدقة.',
                },
                {
                  icon: ArrowLeftRight,
                  title: 'تبادل السيارات (Échange)',
                  desc: 'استبدل سيارتك الحالية بسيارة من معرضنا مع تقييم عادل وفوري.',
                },
                {
                  icon: KeyRound,
                  title: 'كراء وتأجير السيارات',
                  desc: 'عقود كراء قانونية وسيارات مجهزة لرحلاتكم ومشاويركم.',
                },
                {
                  icon: ShieldCheck,
                  title: 'فحص وموثوقية كاملة',
                  desc: 'شفافية تامة في الوثائق، الكيلومتراج، وحالة المحرك والهيكل.',
                },
              ].map((s, i) => {
                const Icon = s.icon;
                return (
                  <div
                    key={i}
                    data-aos="fade-up"
                    data-aos-delay={i * 100}
                    className={`group p-5 rounded-2xl border space-y-3 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-lg ${
                      dark ? 'bg-zinc-900 border-zinc-800' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center border transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3 ${theme.softBg}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <h4 className="text-sm font-extrabold">{s.title}</h4>
                    <p className="text-xs opacity-70 leading-relaxed">{s.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* نموذج طلب تبادل سيارة (Échange Online) */}
      {config.show_trade_in_form && (
        <section id="trade-in" className="max-w-4xl mx-auto px-4 sm:px-6 py-14">
          <div
            data-aos="zoom-in-up"
            className={`rounded-3xl border p-6 sm:p-8 shadow-md ${
              dark ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-slate-200'
            }`}
          >
            <div className="text-center mb-6 space-y-1.5">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${theme.softBg}`}
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>خدمة التبادل المباشر (Échange)</span>
              </span>
              <h3 className="text-xl font-black pt-1">
                هل ترغب في استبدال سيارتك بسيارة من المعرض؟
              </h3>
              <p className="text-xs opacity-65">
                أرسل لنا معلومات سيارتك وسنتصل بك لتقييمها وإتمام التبادل بأفضل الشروط
              </p>
            </div>

            {tradeSent ? (
              <div className="p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-2 animate-modal-pop">
                <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
                <h4 className="font-extrabold text-sm">تم استلام طلب التبادل بنجاح!</h4>
                <p className="text-xs opacity-75">
                  سيتواصل معك فريق {config.store_name} في أقرب وقت ممكن.
                </p>
              </div>
            ) : (
              <form onSubmit={handleTradeSubmit} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    required
                    type="text"
                    placeholder="الاسم الكامل *"
                    value={tradeName}
                    onChange={(e) => setTradeName(e.target.value)}
                    className={`w-full rounded-xl border px-3.5 py-2.5 font-semibold focus:outline-none ${
                      dark
                        ? 'bg-zinc-950 border-zinc-700 text-white'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  />
                  <input
                    required
                    type="tel"
                    dir="ltr"
                    placeholder="رقم الهاتف (مثال: 0661234567) *"
                    value={tradePhone}
                    onChange={(e) => setTradePhone(e.target.value)}
                    className={`w-full rounded-xl border px-3.5 py-2.5 font-latin font-semibold focus:outline-none ${
                      dark
                        ? 'bg-zinc-950 border-zinc-700 text-white'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    required
                    type="text"
                    placeholder="سيارتك الحالية (الماركة، الموديل، السنة، الكيلومتراج) *"
                    value={tradeMyCar}
                    onChange={(e) => setTradeMyCar(e.target.value)}
                    className={`w-full rounded-xl border px-3.5 py-2.5 font-semibold focus:outline-none ${
                      dark
                        ? 'bg-zinc-950 border-zinc-700 text-white'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  />
                  <input
                    type="text"
                    placeholder="السيارة التي تبحث عنها في معرضنا (اختياري)"
                    value={tradeWantedCar}
                    onChange={(e) => setTradeWantedCar(e.target.value)}
                    className={`w-full rounded-xl border px-3.5 py-2.5 font-semibold focus:outline-none ${
                      dark
                        ? 'bg-zinc-950 border-zinc-700 text-white'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  />
                </div>

                <textarea
                  rows={2}
                  placeholder="ملاحظات عن حالة السيارة (الطلاء، المحرك، السعر التقريبي...)"
                  value={tradeNotes}
                  onChange={(e) => setTradeNotes(e.target.value)}
                  className={`w-full rounded-xl border p-3 font-semibold focus:outline-none ${
                    dark
                      ? 'bg-zinc-950 border-zinc-700 text-white'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                />

                <button
                  type="submit"
                  disabled={submittingTrade}
                  className={`relative overflow-hidden store-shimmer w-full py-3 rounded-xl font-extrabold text-xs shadow-md transition-all hover:scale-[1.01] active:scale-[0.99] ${theme.primaryBtn}`}
                >
                  {submittingTrade ? 'جاري إرسال الطلب...' : 'إرسال طلب التبادل للمعرض'}
                </button>
              </form>
            )}
          </div>
        </section>
      )}

      {/* الفوتر والعنوان وبيانات الاتصال */}
      <footer
        id="contact"
        className={`border-t py-10 ${
          dark
            ? 'bg-zinc-950 border-zinc-800'
            : 'bg-slate-900 text-slate-200 border-slate-800'
        }`}
      >
        <div
          data-aos="fade-up"
          className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-8 text-xs"
        >
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-white p-1 shrink-0">
                <img
                  src="/logo.svg"
                  alt={config.store_name}
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <h4 className="text-base font-black text-white">{config.store_name}</h4>
                <p className="text-[11px] text-slate-400">{config.tagline}</p>
              </div>
            </div>
            <p className="text-slate-400 leading-relaxed">{config.about_text}</p>
          </div>

          <div className="space-y-2.5">
            <h5 className="font-extrabold text-white text-sm">معلومات التواصل والزيارة</h5>
            <div className="flex items-center gap-2 text-slate-300">
              <MapPin className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{config.address}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-300">
              <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
              <a
                href={`tel:${config.phone}`}
                dir="ltr"
                className="font-latin font-bold hover:text-white"
              >
                {config.phone}
              </a>
            </div>
            <div className="flex items-center gap-2 text-slate-300">
              <Clock className="w-4 h-4 text-blue-400 shrink-0" />
              <span>{config.working_hours}</span>
            </div>
          </div>

          <div className="space-y-3">
            <h5 className="font-extrabold text-white text-sm">روابط سريعة</h5>
            <div className="flex flex-wrap gap-2">
              {config.facebook_url && (
                <a
                  href={config.facebook_url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold transition-colors"
                >
                  فيسبوك
                </a>
              )}
              {config.instagram_url && (
                <a
                  href={config.instagram_url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold transition-colors"
                >
                  إنستغرام
                </a>
              )}
              {config.tiktok_url && (
                <a
                  href={config.tiktok_url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold transition-colors"
                >
                  تيك توك
                </a>
              )}
              {config.maps_url && (
                <a
                  href={config.maps_url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold inline-flex items-center gap-1 transition-colors"
                >
                  <span>موقعنا على الخريطة</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-500">
              <span>
                © {new Date().getFullYear()} {config.store_name}
              </span>
              <Link to="/" className="hover:text-slate-300 flex items-center gap-1">
                <Wrench className="w-3 h-3" />
                <span>لوحة الإدارة</span>
              </Link>
            </div>
          </div>
        </div>
      </footer>

      {/* أزرار عائمة للتواصل السريع بواتساب وإعادة فتح العرض والعودة للأعلى */}
      <div className="fixed left-4 bottom-4 z-40 flex flex-col items-center gap-2.5">
        {config.promo_popup_enabled && !showPromoPopup && (
          <button
            type="button"
            onClick={() => setShowPromoPopup(true)}
            className={`relative overflow-hidden store-shimmer w-11 h-11 rounded-full shadow-lg flex items-center justify-center transition-transform hover:scale-110 ${theme.primaryBtn}`}
            title="عرض البطاقة الإعلانية الحالية"
          >
            <Gift className="w-5 h-5" />
          </button>
        )}

        {showScrollTop && (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="w-10 h-10 rounded-full bg-slate-900/90 hover:bg-slate-800 text-white border border-white/20 shadow-lg flex items-center justify-center transition-all hover:scale-110"
            title="العودة للأعلى"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        )}

        <a
          href={buildWhatsAppLink(
            config.whatsapp_number,
            `السلام عليكم ${config.store_name}، أرغب في الاستفسار عن السيارات المتوفرة.`
          )}
          target="_blank"
          rel="noreferrer"
          className="relative group flex items-center justify-center w-13 h-13 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white shadow-[0_8px_25px_rgba(16,185,129,0.45)] transition-transform hover:scale-110"
          title="تواصل مباشر عبر واتساب"
        >
          <span className="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-30 pointer-events-none" />
          <MessageCircle className="w-6 h-6 relative z-10" />
        </a>
      </div>

      {/* نافذة تفاصيل السيارة ومعرض الصور وحجز الموعد */}
      {selectedVehicle && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          onClick={() => setSelectedVehicle(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`animate-modal-pop w-full max-w-4xl rounded-3xl overflow-hidden shadow-2xl border max-h-[92vh] overflow-y-auto ${
              dark
                ? 'bg-zinc-900 border-zinc-800 text-white'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            {/* ترويسة النافذة */}
            <div
              className={`px-5 py-4 border-b flex items-center justify-between sticky top-0 z-20 ${
                dark ? 'bg-zinc-900/95 border-zinc-800' : 'bg-white/95 border-slate-200'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div>
                  <h3 className="text-base sm:text-lg font-black">
                    {selectedVehicle.brand} {selectedVehicle.model}{' '}
                    {selectedVehicle.manufacture_year || ''}
                  </h3>
                  <p className="text-xs opacity-65">{selectedVehicle.trim || 'فئة قياسية'}</p>
                </div>
                {selectedVehicle.status === 'sold' && (
                  <span className="px-2.5 py-1 rounded-full bg-rose-600 text-white text-[11px] font-extrabold">
                    تم البيع • VENDU
                  </span>
                )}
              </div>
              <button
                onClick={() => setSelectedVehicle(null)}
                className="p-2 rounded-xl hover:bg-black/10 transition-colors"
                aria-label="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* شريط إشعار خاص إذا كانت السيارة مباعة */}
            {selectedVehicle.status === 'sold' && (
              <div className="px-5 py-3 bg-rose-600/15 border-b border-rose-500/30 text-xs font-bold text-rose-600 dark:text-rose-300 flex items-center justify-center gap-2 text-center">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  تم بيع هذه السيارة بحمد الله! يمكنك مراسلتنا لتوفير نفس الموديل أو سيارة مشابهة لك
                  في أقرب وقت.
                </span>
              </div>
            )}

            <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* معرض الصور والمواصفات */}
              <div className="lg:col-span-7 space-y-4">
                <div className="relative h-64 sm:h-80 rounded-2xl overflow-hidden bg-slate-950 flex items-center justify-center">
                  {selectedVehicle.images && selectedVehicle.images.length > 0 ? (
                    <>
                      <img
                        src={selectedVehicle.images[activePhotoIdx]?.storage_path}
                        alt={selectedVehicle.model}
                        className={`w-full h-full object-cover transition-all ${
                          selectedVehicle.status === 'sold' ? 'grayscale-[55%] brightness-90' : ''
                        }`}
                      />
                      {selectedVehicle.images.length > 1 && (
                        <>
                          <button
                            onClick={() =>
                              setActivePhotoIdx((prev) =>
                                prev === 0 ? selectedVehicle.images!.length - 1 : prev - 1
                              )
                            }
                            className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 transition-colors"
                          >
                            <ChevronRight className="w-5 h-5" />
                          </button>
                          <button
                            onClick={() =>
                              setActivePhotoIdx((prev) =>
                                prev === selectedVehicle.images!.length - 1 ? 0 : prev + 1
                              )
                            }
                            className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 transition-colors"
                          >
                            <ChevronLeft className="w-5 h-5" />
                          </button>
                        </>
                      )}
                    </>
                  ) : (
                    <div className="text-slate-500 text-center">
                      <Car className="w-16 h-16 mx-auto opacity-35 mb-2" />
                      <span className="text-xs">صور السيارة متوفرة عند الطلب</span>
                    </div>
                  )}

                  {selectedVehicle.status === 'sold' && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="animate-sold-stamp store-shimmer relative overflow-hidden px-8 py-2 bg-rose-600/95 border-2 border-white text-white font-black text-base shadow-2xl">
                        تم البيع • VENDU
                      </div>
                    </div>
                  )}
                </div>

                {/* مصغرات الصور */}
                {selectedVehicle.images && selectedVehicle.images.length > 1 && (
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {selectedVehicle.images.map((img, i) => (
                      <button
                        key={img.id}
                        onClick={() => setActivePhotoIdx(i)}
                        className={`w-16 h-12 rounded-lg overflow-hidden border-2 shrink-0 transition-all ${
                          i === activePhotoIdx
                            ? `${theme.borderAccent} scale-105`
                            : 'border-transparent opacity-60 hover:opacity-100'
                        }`}
                      >
                        <img src={img.storage_path} alt="" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}

                {/* شبكة المواصفات العامة */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                  {[
                    { icon: Calendar, label: 'السنة', val: selectedVehicle.manufacture_year || '—' },
                    {
                      icon: Gauge,
                      label: 'العداد',
                      val:
                        selectedVehicle.mileage !== null && selectedVehicle.mileage !== undefined
                          ? `${formatNumber(selectedVehicle.mileage)} كم`
                          : '0 كم',
                    },
                    {
                      icon: Fuel,
                      label: 'الوقود',
                      val: selectedVehicle.fuel_type
                        ? FUEL_TYPE_LABELS[selectedVehicle.fuel_type]
                        : '—',
                    },
                    {
                      icon: Settings2,
                      label: 'ناقل الحركة',
                      val: selectedVehicle.transmission
                        ? TRANSMISSION_LABELS[selectedVehicle.transmission]
                        : '—',
                    },
                    { icon: Car, label: 'اللون', val: selectedVehicle.color || '—' },
                    {
                      icon: ShieldCheck,
                      label: 'الحالة',
                      val:
                        selectedVehicle.status === 'available'
                          ? 'متاحة الآن'
                          : selectedVehicle.status === 'reserved'
                          ? 'محجوزة'
                          : 'تم البيع',
                    },
                  ].map((spec, idx) => {
                    const Icon = spec.icon;
                    return (
                      <div
                        key={idx}
                        className={`p-3 rounded-xl border ${
                          dark ? 'bg-zinc-950 border-zinc-800' : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-1 text-[10px] opacity-60">
                          <Icon className="w-3 h-3" />
                          <span>{spec.label}</span>
                        </div>
                        <div className="font-extrabold mt-0.5">{spec.val}</div>
                      </div>
                    );
                  })}
                </div>

                {selectedVehicle.description && (
                  <div
                    className={`p-3.5 rounded-xl border text-xs leading-relaxed ${
                      dark ? 'bg-zinc-950 border-zinc-800' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <strong className="block mb-1">وصف وملاحظات السيارة:</strong>
                    <span className="opacity-80">{selectedVehicle.description}</span>
                  </div>
                )}
              </div>

              {/* السعر وأزرار التواصل المباشر + نموذج حجز المعاينة */}
              <div className="lg:col-span-5 space-y-4">
                {(() => {
                  const p = formatStorePrice(
                    selectedVehicle.selling_price || selectedVehicle.purchase_price,
                    config.price_display
                  );
                  const isSoldCar = selectedVehicle.status === 'sold';
                  return (
                    <div
                      className={`p-4 rounded-2xl border text-center space-y-1 ${
                        isSoldCar
                          ? 'bg-rose-500/10 border-rose-500/30'
                          : dark
                          ? 'bg-zinc-950 border-zinc-800'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <span className="text-[11px] opacity-70 block">
                        {isSoldCar ? 'حالة السيارة' : 'السعر المعروض في المعرض'}
                      </span>
                      {isSoldCar ? (
                        <div className="text-xl font-black text-rose-600">تم البيع — VENDU</div>
                      ) : (
                        <>
                          <div className={`text-2xl font-black ${theme.accentText}`}>{p.main}</div>
                          {p.secondary && (
                            <div className="text-xs opacity-60 font-latin">{p.secondary}</div>
                          )}
                        </>
                      )}
                    </div>
                  );
                })()}

                <div className="grid grid-cols-2 gap-2.5">
                  <a
                    href={buildWhatsAppLink(
                      config.whatsapp_number,
                      selectedVehicle.status === 'sold'
                        ? `السلام عليكم ${config.store_name}، رأيت سيارة ${selectedVehicle.brand} ${selectedVehicle.model} (${selectedVehicle.manufacture_year || ''}) المباعة في متجركم، هل يمكن توفير واحدة مشابهة؟`
                        : `السلام عليكم ${config.store_name}، أنا مهتم بسيارة ${selectedVehicle.brand} ${selectedVehicle.model} (${selectedVehicle.manufacture_year || ''}) المعروضة في متجركم الإلكتروني.`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="py-3 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-transform hover:scale-[1.02]"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>
                      {selectedVehicle.status === 'sold' ? 'اطلب مشابهة واتساب' : 'اطلبها عبر واتساب'}
                    </span>
                  </a>
                  <a
                    href={`tel:${config.phone}`}
                    className={`py-3 px-3 rounded-xl border font-extrabold text-xs flex items-center justify-center gap-1.5 transition-transform hover:scale-[1.02] ${
                      dark
                        ? 'bg-zinc-800 border-zinc-700 text-white'
                        : 'bg-slate-900 border-slate-900 text-white'
                    }`}
                  >
                    <Phone className="w-4 h-4" />
                    <span>اتصال مباشر</span>
                  </a>
                </div>

                {/* نموذج حجز موعد معاينة أو طلب مشابهة */}
                <div
                  className={`p-4 rounded-2xl border space-y-3 ${
                    dark ? 'bg-zinc-950 border-zinc-800' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <h4 className="text-xs font-extrabold">
                    {selectedVehicle.status === 'sold'
                      ? 'اترك رقمك لنتصل بك عند توفر سيارة مشابهة:'
                      : 'أو اترك رقمك لنتصل بك / حجز موعد معاينة:'}
                  </h4>

                  {bookingSent ? (
                    <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-1 animate-modal-pop">
                      <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto" />
                      <div className="text-xs font-extrabold">تم إرسال طلبك للمعرض بنجاح!</div>
                      <p className="text-[11px] opacity-70">سنتواصل معك قريباً جداً.</p>
                    </div>
                  ) : (
                    <form onSubmit={handleBookingSubmit} className="space-y-2.5 text-xs">
                      <input
                        required
                        type="text"
                        placeholder="الاسم الكامل *"
                        value={bookingName}
                        onChange={(e) => setBookingName(e.target.value)}
                        className={`w-full rounded-xl border px-3 py-2 font-semibold ${
                          dark ? 'bg-zinc-900 border-zinc-700' : 'bg-white border-slate-200'
                        }`}
                      />
                      <input
                        required
                        type="tel"
                        dir="ltr"
                        placeholder="رقم هاتفك *"
                        value={bookingPhone}
                        onChange={(e) => setBookingPhone(e.target.value)}
                        className={`w-full rounded-xl border px-3 py-2 font-latin font-semibold ${
                          dark ? 'bg-zinc-900 border-zinc-700' : 'bg-white border-slate-200'
                        }`}
                      />
                      <textarea
                        rows={2}
                        placeholder="سؤالك أو الموعد المناسب لك..."
                        value={bookingMsg}
                        onChange={(e) => setBookingMsg(e.target.value)}
                        className={`w-full rounded-xl border p-2.5 font-semibold ${
                          dark ? 'bg-zinc-900 border-zinc-700' : 'bg-white border-slate-200'
                        }`}
                      />
                      <button
                        type="submit"
                        disabled={submittingBooking}
                        className={`w-full py-2.5 rounded-xl font-extrabold text-xs transition-all ${theme.primaryBtn}`}
                      >
                        {submittingBooking
                          ? 'جاري الإرسال...'
                          : selectedVehicle.status === 'sold'
                          ? 'إرسال طلب سيارة مشابهة'
                          : 'إرسال طلب المعاينة'}
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* البطاقة الإعلانية المنبثقة الاختيارية للعروض */}
      <PromoPopupModal
        isOpen={showPromoPopup}
        onClose={() => setShowPromoPopup(false)}
        config={config}
      />
    </div>
  );
};
