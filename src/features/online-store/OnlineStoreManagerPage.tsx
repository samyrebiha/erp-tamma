import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Store,
  ExternalLink,
  Copy,
  Check,
  Palette,
  Car,
  MessageSquare,
  Save,
  Eye,
  EyeOff,
  Star,
  Phone,
  MessageCircle,
  Trash2,
  CheckCircle2,
  Sparkles,
  RefreshCw,
  Sun,
  Moon,
  Globe,
  MapPin,
  Clock,
  Sliders,
  Megaphone,
  Upload,
} from 'lucide-react';
import { api } from '../../lib/api';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { PromoPopupModal } from './PromoPopupModal';
import {
  OnlineStoreConfig,
  StoreInquiry,
  StorePriceDisplayMode,
  StoreThemePreset,
  Vehicle,
} from '../../types';
import { formatDate } from '../../lib/utils';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { VehicleStatusBadge } from '../../components/ui/Badge';
import { STORE_THEMES, formatStorePrice, buildWhatsAppLink } from './storeTheme';

export const OnlineStoreManagerPage: React.FC = () => {
  const [config, setConfig] = useState<OnlineStoreConfig | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [inquiries, setInquiries] = useState<StoreInquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const [activeTab, setActiveTab] = useState<'customize' | 'catalog' | 'inquiries'>('customize');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [isPromoPreviewOpen, setIsPromoPreviewOpen] = useState(false);
  const [uploadingPromoImg, setUploadingPromoImg] = useState(false);

  const handleUploadPromoImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !config) return;
    try {
      setUploadingPromoImg(true);
      if (isSupabaseConfigured) {
        const ext = file.name.split('.').pop() || 'jpg';
        const path = `promo/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
        const { error } = await supabase.storage.from('car-images').upload(path, file);
        if (!error) {
          const { data } = supabase.storage.from('car-images').getPublicUrl(path);
          setConfig({ ...config, promo_popup_image_url: data.publicUrl });
          return;
        }
      }
      // بديل محلي فوري
      const reader = new FileReader();
      reader.onload = (ev) => {
        setConfig((prev) =>
          prev ? { ...prev, promo_popup_image_url: (ev.target?.result as string) || '' } : prev
        );
      };
      reader.readAsDataURL(file);
    } catch (err) {
      console.error('Promo image upload error:', err);
    } finally {
      setUploadingPromoImg(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    try {
      setLoading(true);
      const [cfg, vData, inqData] = await Promise.all([
        api.getStoreConfig(),
        api.getVehicles(),
        api.getStoreInquiries(),
      ]);
      setConfig(cfg);
      setVehicles(vData);
      setInquiries(inqData);
    } catch (err) {
      console.error('Error loading online store manager:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveConfig = async () => {
    if (!config) return;
    try {
      setSaving(true);
      const updated = await api.updateStoreConfig(config);
      setConfig(updated);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } catch (err) {
      console.error('Error saving store config:', err);
    } finally {
      setSaving(false);
    }
  };

  const toggleVehicleHidden = async (vehicleId: string) => {
    if (!config) return;
    const isHidden = config.hidden_vehicle_ids.includes(vehicleId);
    const nextHidden = isHidden
      ? config.hidden_vehicle_ids.filter((id) => id !== vehicleId)
      : [...config.hidden_vehicle_ids, vehicleId];

    const updated = await api.updateStoreConfig({ hidden_vehicle_ids: nextHidden });
    setConfig(updated);
  };

  const toggleVehicleFeatured = async (vehicleId: string) => {
    if (!config) return;
    const isFeatured = config.featured_vehicle_ids.includes(vehicleId);
    const nextFeatured = isFeatured
      ? config.featured_vehicle_ids.filter((id) => id !== vehicleId)
      : [...config.featured_vehicle_ids, vehicleId];

    const updated = await api.updateStoreConfig({ featured_vehicle_ids: nextFeatured });
    setConfig(updated);
  };

  const handleInquiryStatus = async (id: string, status: 'new' | 'contacted' | 'closed') => {
    await api.updateStoreInquiryStatus(id, status);
    setInquiries((prev) => prev.map((i) => (i.id === id ? { ...i, status } : i)));
  };

  const handleDeleteInquiry = async (id: string) => {
    await api.deleteStoreInquiry(id);
    setInquiries((prev) => prev.filter((i) => i.id !== id));
  };

  const publicStoreUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/store` : '/store';

  const copyStoreLink = () => {
    navigator.clipboard.writeText(publicStoreUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  if (loading || !config) {
    return (
      <div className="p-8 text-center text-xs text-text-muted">
        جاري تحميل استوديو المتجر الإلكتروني...
      </div>
    );
  }

  const theme = STORE_THEMES[config.theme_preset] || STORE_THEMES.luxury_gold;

  // السيارات الظاهرة تلقائياً في المتجر الآن
  const liveVisibleVehicles = vehicles.filter((v) => {
    if (config.hidden_vehicle_ids.includes(v.id)) return false;
    if (v.status === 'sold' && !config.show_sold_vehicles) return false;
    if (v.status === 'reserved' && !config.show_reserved_vehicles) return false;
    return true;
  });

  const newInquiriesCount = inquiries.filter((i) => i.status === 'new').length;

  const filteredCatalog = vehicles.filter((v) => {
    if (!catalogSearch.trim()) return true;
    const q = catalogSearch.toLowerCase();
    return (
      v.brand.toLowerCase().includes(q) ||
      v.model.toLowerCase().includes(q) ||
      String(v.manufacture_year || '').includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* الترويسة العليا للمتجر ورابط المعاينة والمشاركة */}
      <div className="bg-surface rounded-card border border-border p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-extrabold text-navy flex items-center gap-2">
              <Store className="w-5 h-5 text-primary" />
              <span>استوديو المتجر الإلكتروني — {config.store_name}</span>
            </h2>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                config.is_active
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  config.is_active ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                }`}
              />
              {config.is_active ? 'المتجر مفتوح ونشط' : 'وضع الصيانة (مغلق مؤقتاً)'}
            </span>
          </div>
          <p className="text-xs text-text-muted">
            مزامنة تلقائية فورية مع المخزون: لديك حالياً{' '}
            <strong className="text-text-primary font-latin">{liveVisibleVehicles.length}</strong> سيارة
            معروضة تلقائياً للزبائن في المتجر الإلكتروني.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={copyStoreLink}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] border border-border bg-page hover:bg-white text-xs font-bold text-text-secondary hover:text-primary transition-colors"
          >
            {copiedLink ? (
              <>
                <Check className="w-4 h-4 text-emerald-600" />
                <span className="text-emerald-700">تم نسخ الرابط!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>نسخ رابط المتجر</span>
              </>
            )}
          </button>

          <a
            href="/store"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] bg-navy hover:bg-slate-800 text-white text-xs font-bold shadow-xs transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
            <span>فتح المتجر الحي (معاينة الزبون)</span>
          </a>

          <Button
            variant="primary"
            onClick={handleSaveConfig}
            isLoading={saving}
            icon={<Save className="w-4 h-4" />}
          >
            حفظ تخصيص المتجر
          </Button>
        </div>
      </div>

      {savedNotice && (
        <div className="p-3 rounded-[8px] bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>تم حفظ وتطبيق كافة إعدادات وتخصيصات المتجر الإلكتروني بنجاح!</span>
        </div>
      )}

      {/* شريط التبويبات الداخلية */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setActiveTab('customize')}
          className={`px-4 py-2 rounded-full text-xs font-bold border transition-all flex items-center gap-1.5 ${
            activeTab === 'customize'
              ? 'bg-navy text-white border-navy shadow-xs'
              : 'bg-white text-text-secondary border-border hover:bg-page'
          }`}
        >
          <Palette className="w-3.5 h-3.5" />
          <span>تخصيص الهوية والتصميم</span>
        </button>

        <button
          onClick={() => setActiveTab('catalog')}
          className={`px-4 py-2 rounded-full text-xs font-bold border transition-all flex items-center gap-1.5 ${
            activeTab === 'catalog'
              ? 'bg-navy text-white border-navy shadow-xs'
              : 'bg-white text-text-secondary border-border hover:bg-page'
          }`}
        >
          <Car className="w-3.5 h-3.5" />
          <span>السيارات المزامنة تلقائياً ({liveVisibleVehicles.length}/{vehicles.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('inquiries')}
          className={`px-4 py-2 rounded-full text-xs font-bold border transition-all flex items-center gap-1.5 ${
            activeTab === 'inquiries'
              ? 'bg-navy text-white border-navy shadow-xs'
              : 'bg-white text-text-secondary border-border hover:bg-page'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>طلبات الزبائن من المتجر</span>
          {newInquiriesCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-latin">
              {newInquiriesCount}
            </span>
          )}
        </button>
      </div>

      {/* =====================================================================
          التبويب 1: استوديو التخصيص + المعاينة الحية المباشرة
         ===================================================================== */}
      {activeTab === 'customize' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* العمود الأيمن: أدوات التخصيص */}
          <div className="xl:col-span-7 space-y-5">
            {/* 1. المظهر والألوان */}
            <div className="bg-surface rounded-card border border-border p-5 space-y-4 shadow-2xs">
              <div className="flex items-center justify-between pb-2 border-b border-divider">
                <h3 className="text-xs font-extrabold text-navy flex items-center gap-2">
                  <Palette className="w-4 h-4 text-primary" />
                  <span>1. المظهر العام، الألوان، والوضع الليلي</span>
                </h3>
                <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.is_active}
                    onChange={(e) => setConfig({ ...config, is_active: e.target.checked })}
                    className="rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span className={config.is_active ? 'text-emerald-700' : 'text-amber-700'}>
                    تفعيل المتجر للزوار
                  </span>
                </label>
              </div>

              {/* اختيار الثيم */}
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-2">
                  لون الهوية البصرية للمتجر:
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(Object.keys(STORE_THEMES) as StoreThemePreset[]).map((key) => {
                    const t = STORE_THEMES[key];
                    const selected = config.theme_preset === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setConfig({ ...config, theme_preset: key })}
                        className={`flex items-center gap-2.5 p-2.5 rounded-[8px] border text-right text-xs font-bold transition-all ${
                          selected
                            ? 'border-navy bg-slate-50 ring-2 ring-navy/15'
                            : 'border-border bg-white hover:bg-page'
                        }`}
                      >
                        <span
                          className="w-5 h-5 rounded-full shrink-0 border border-black/15 shadow-xs"
                          style={{ backgroundColor: t.swatch }}
                        />
                        <span className="truncate">{t.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* الوضع الفاتح / الداكن */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setConfig({ ...config, dark_mode: false })}
                  className={`p-3 rounded-[8px] border flex items-center justify-center gap-2 text-xs font-bold transition-all ${
                    !config.dark_mode
                      ? 'bg-primary-soft border-primary text-primary'
                      : 'bg-white border-border text-text-secondary hover:bg-page'
                  }`}
                >
                  <Sun className="w-4 h-4" />
                  <span>تصميم فاتح عصري (Light)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfig({ ...config, dark_mode: true })}
                  className={`p-3 rounded-[8px] border flex items-center justify-center gap-2 text-xs font-bold transition-all ${
                    config.dark_mode
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-border text-text-secondary hover:bg-page'
                  }`}
                >
                  <Moon className="w-4 h-4" />
                  <span>تصميم داكن فاخر (Dark Luxury)</span>
                </button>
              </div>
            </div>

            {/* 2. النصوص والهوية التسويقية */}
            <div className="bg-surface rounded-card border border-border p-5 space-y-3.5 shadow-2xs">
              <h3 className="text-xs font-extrabold text-navy pb-2 border-b border-divider flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>2. اسم المتجر، العنوان الترحيبي، وشريط الإعلانات</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="اسم المتجر الإلكتروني"
                  value={config.store_name}
                  onChange={(e) => setConfig({ ...config, store_name: e.target.value })}
                />
                <Input
                  label="الشعار اللفظي (Tagline)"
                  value={config.tagline}
                  onChange={(e) => setConfig({ ...config, tagline: e.target.value })}
                />
              </div>

              <Input
                label="شريط الإعلان العلوي (اتركه فارغاً لإخفائه)"
                placeholder="مثال: 🔥 وصول سيارات جديدة — إمكانية التبادل متاحة!"
                value={config.announcement_banner}
                onChange={(e) => setConfig({ ...config, announcement_banner: e.target.value })}
              />

              <Input
                label="العنوان الرئيسي في واجهة المتجر (Hero Headline)"
                value={config.hero_title}
                onChange={(e) => setConfig({ ...config, hero_title: e.target.value })}
              />

              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1">
                  الوصف الترحيبي أسفل العنوان
                </label>
                <textarea
                  rows={2}
                  value={config.hero_subtitle}
                  onChange={(e) => setConfig({ ...config, hero_subtitle: e.target.value })}
                  className="w-full rounded-[8px] border border-border bg-white p-2.5 text-xs text-text-primary focus:border-primary focus:outline-none"
                />
              </div>
            </div>

            {/* 3. خيارات عرض الأسعار والسيارات والأقسام */}
            <div className="bg-surface rounded-card border border-border p-5 space-y-4 shadow-2xs">
              <h3 className="text-xs font-extrabold text-navy pb-2 border-b border-divider flex items-center gap-2">
                <Sliders className="w-4 h-4 text-primary" />
                <span>3. سياسة عرض الأسعار والسيارات والأقسام التفاعلية</span>
              </h3>

              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-2">
                  كيف تظهر أسعار السيارات للزبائن؟
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'both', label: 'بالمليون + د.ج' },
                    { id: 'millions', label: 'بالمليون فقط (مثال: 840 مليون)' },
                    { id: 'dzd', label: 'بالدينار الجزائري (د.ج)' },
                    { id: 'hidden', label: 'إخفاء السعر (اتصل للسعر)' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setConfig({ ...config, price_display: opt.id as StorePriceDisplayMode })
                      }
                      className={`p-2 rounded-[8px] border text-[11px] font-bold transition-all ${
                        config.price_display === opt.id
                          ? 'bg-primary text-white border-primary'
                          : 'bg-page text-text-secondary border-border hover:bg-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="flex items-center gap-2.5 p-3 rounded-[8px] bg-page border border-border cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.show_sold_vehicles}
                    onChange={(e) => setConfig({ ...config, show_sold_vehicles: e.target.checked })}
                    className="rounded text-primary"
                  />
                  <div>
                    <span className="font-bold text-text-primary block">إظهار السيارات المباعة</span>
                    <span className="text-[10px] text-text-muted">تظهر بشارة «تم البيع» لزيادة ثقة الزبون</span>
                  </div>
                </label>

                <label className="flex items-center gap-2.5 p-3 rounded-[8px] bg-page border border-border cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.show_reserved_vehicles}
                    onChange={(e) =>
                      setConfig({ ...config, show_reserved_vehicles: e.target.checked })
                    }
                    className="rounded text-primary"
                  />
                  <div>
                    <span className="font-bold text-text-primary block">إظهار السيارات المحجوزة</span>
                    <span className="text-[10px] text-text-muted">تظهر بشارة «محجوزة بالعربون»</span>
                  </div>
                </label>

                <label className="flex items-center gap-2.5 p-3 rounded-[8px] bg-page border border-border cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.show_trade_in_form}
                    onChange={(e) => setConfig({ ...config, show_trade_in_form: e.target.checked })}
                    className="rounded text-primary"
                  />
                  <div>
                    <span className="font-bold text-text-primary block">تفعيل قسم «طلب تبادل Échange»</span>
                    <span className="text-[10px] text-text-muted">يسمح للزبون بإرسال عرض استبدال سيارته</span>
                  </div>
                </label>

                <label className="flex items-center gap-2.5 p-3 rounded-[8px] bg-page border border-border cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.show_services_section}
                    onChange={(e) =>
                      setConfig({ ...config, show_services_section: e.target.checked })
                    }
                    className="rounded text-primary"
                  />
                  <div>
                    <span className="font-bold text-text-primary block">إظهار قسم خدمات المعرض</span>
                    <span className="text-[10px] text-text-muted">بيع • شراء • كراء • تبادل السيارات</span>
                  </div>
                </label>
              </div>
            </div>

            {/* 4. بيانات التواصل والروابط الاجتماعية */}
            <div className="bg-surface rounded-card border border-border p-5 space-y-3.5 shadow-2xs">
              <h3 className="text-xs font-extrabold text-navy pb-2 border-b border-divider flex items-center gap-2">
                <Globe className="w-4 h-4 text-emerald-600" />
                <span>4. أرقام التواصل، واتساب، وروابط السوشيال ميديا</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="رقم الهاتف للاتصال"
                  dir="ltr"
                  value={config.phone}
                  onChange={(e) => setConfig({ ...config, phone: e.target.value })}
                />
                <Input
                  label="رقم واتساب (لطلبات الزبائن المباشرة)"
                  dir="ltr"
                  value={config.whatsapp_number}
                  onChange={(e) => setConfig({ ...config, whatsapp_number: e.target.value })}
                />
                <Input
                  label="العنوان الظاهر في المتجر"
                  value={config.address}
                  onChange={(e) => setConfig({ ...config, address: e.target.value })}
                />
                <Input
                  label="أوقات العمل"
                  value={config.working_hours}
                  onChange={(e) => setConfig({ ...config, working_hours: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="رابط صفحة فيسبوك (اختياري)"
                  dir="ltr"
                  placeholder="https://facebook.com/..."
                  value={config.facebook_url}
                  onChange={(e) => setConfig({ ...config, facebook_url: e.target.value })}
                />
                <Input
                  label="رابط حساب إنستغرام (اختياري)"
                  dir="ltr"
                  placeholder="https://instagram.com/..."
                  value={config.instagram_url}
                  onChange={(e) => setConfig({ ...config, instagram_url: e.target.value })}
                />
                <Input
                  label="رابط تيك توك (اختياري)"
                  dir="ltr"
                  placeholder="https://tiktok.com/@..."
                  value={config.tiktok_url}
                  onChange={(e) => setConfig({ ...config, tiktok_url: e.target.value })}
                />
                <Input
                  label="رابط الموقع على خرائط قوقل (Google Maps)"
                  dir="ltr"
                  placeholder="https://maps.google.com/..."
                  value={config.maps_url}
                  onChange={(e) => setConfig({ ...config, maps_url: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1">
                  نبذة «عن المعرض» في أسفل المتجر
                </label>
                <textarea
                  rows={2}
                  value={config.about_text}
                  onChange={(e) => setConfig({ ...config, about_text: e.target.value })}
                  className="w-full rounded-[8px] border border-border bg-white p-2.5 text-xs text-text-primary focus:border-primary focus:outline-none"
                />
              </div>
            </div>

            {/* 5. البطاقة الإعلانية المنبثقة للعروض (اختيارية) */}
            <div className="bg-surface rounded-card border border-border p-5 space-y-4 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-divider">
                <h3 className="text-xs font-extrabold text-navy flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-rose-600" />
                  <span>5. البطاقة الإعلانية المنبثقة للعروض (اختيارية)</span>
                </h3>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsPromoPreviewOpen(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] bg-primary-soft text-primary text-[11px] font-bold hover:bg-blue-100 transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>معاينة البطاقة الآن</span>
                  </button>

                  <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(config.promo_popup_enabled)}
                      onChange={(e) =>
                        setConfig({ ...config, promo_popup_enabled: e.target.checked })
                      }
                      className="rounded text-rose-600 focus:ring-rose-500"
                    />
                    <span
                      className={
                        config.promo_popup_enabled ? 'text-emerald-700' : 'text-text-muted'
                      }
                    >
                      {config.promo_popup_enabled ? 'مفعّلة للزوار' : 'متوقفة (اختياري)'}
                    </span>
                  </label>
                </div>
              </div>

              <p className="text-[11px] text-text-muted leading-relaxed">
                يمكنك تفعيل بطاقة منبثقة أنيقة تظهر للزائر فور دخوله المتجر للإعلان عن تخفيض، وصول
                سيارات جديدة، أو خدمة خاصة — وإطفاؤها متى شئت.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="الشارة العلوية (Badge)"
                  placeholder="مثال: 🔥 عرض خاص ومحدود"
                  value={config.promo_popup_badge || ''}
                  onChange={(e) => setConfig({ ...config, promo_popup_badge: e.target.value })}
                />
                <Input
                  label="العنوان الرئيسي للإعلان"
                  placeholder="مثال: تخفيضات نهاية الأسبوع!"
                  value={config.promo_popup_title || ''}
                  onChange={(e) => setConfig({ ...config, promo_popup_title: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1">
                  نص وتفاصيل العرض الإعلاني
                </label>
                <textarea
                  rows={2}
                  value={config.promo_popup_description || ''}
                  onChange={(e) =>
                    setConfig({ ...config, promo_popup_description: e.target.value })
                  }
                  placeholder="اكتب تفاصيل العرض أو الإعلان الذي تود إيصاله للزبون..."
                  className="w-full rounded-[8px] border border-border bg-white p-2.5 text-xs text-text-primary focus:border-primary focus:outline-none"
                />
              </div>

              {/* صورة إعلانية اختيارية */}
              <div className="p-3 rounded-[8px] bg-page border border-border space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold text-text-secondary">
                    صورة العرض الإعلاني (اختيارية — إن تُركت فارغة يظهر شعار المعرض)
                  </label>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] bg-white border border-border hover:border-primary text-xs font-bold text-primary cursor-pointer transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingPromoImg ? 'جاري الرفع...' : 'رفع صورة من جهازك'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUploadPromoImage}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    dir="ltr"
                    placeholder="أو الصق رابط الصورة المباشر هنا..."
                    value={config.promo_popup_image_url || ''}
                    onChange={(e) =>
                      setConfig({ ...config, promo_popup_image_url: e.target.value })
                    }
                    className="flex-1 rounded-[6px] border border-border bg-white px-3 py-1.5 text-xs font-latin focus:border-primary focus:outline-none"
                  />
                  {config.promo_popup_image_url && (
                    <button
                      type="button"
                      onClick={() => setConfig({ ...config, promo_popup_image_url: '' })}
                      className="px-2.5 py-1.5 rounded-[6px] bg-rose-50 text-rose-600 text-xs font-bold border border-rose-200"
                    >
                      حذف الصورة
                    </button>
                  )}
                </div>
              </div>

              {/* زر الإجراء والتأخير */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Input
                  label="نص زر البطاقة"
                  placeholder="مثال: استفسر عبر واتساب"
                  value={config.promo_popup_button_text || ''}
                  onChange={(e) =>
                    setConfig({ ...config, promo_popup_button_text: e.target.value })
                  }
                />
                <div>
                  <label className="block text-xs font-semibold text-text-secondary mb-1">
                    عند الضغط على الزر:
                  </label>
                  <select
                    value={config.promo_popup_button_action || 'whatsapp'}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        promo_popup_button_action: e.target.value as any,
                      })
                    }
                    className="w-full rounded-[8px] border border-border bg-white px-3 py-2 text-xs text-text-primary focus:border-primary focus:outline-none"
                  >
                    <option value="whatsapp">فتح واتساب مباشرة</option>
                    <option value="catalog">النزول لقائمة السيارات</option>
                    <option value="trade_in">النزول لنموذج التبادل (Échange)</option>
                    <option value="custom_link">فتح رابط مخصص</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-secondary mb-1">
                    توقيت الظهور (ثانية)
                  </label>
                  <select
                    value={config.promo_popup_delay_seconds ?? 1}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        promo_popup_delay_seconds: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-[8px] border border-border bg-white px-3 py-2 text-xs font-latin text-text-primary focus:border-primary focus:outline-none"
                  >
                    <option value={0}>فوراً (0 ثانية)</option>
                    <option value={1}>بعد ثانية واحدة (1s)</option>
                    <option value={2}>بعد ثانيتين (2s)</option>
                    <option value={4}>بعد 4 ثوانٍ (4s)</option>
                  </select>
                </div>
              </div>

              {config.promo_popup_button_action === 'custom_link' && (
                <Input
                  label="الرابط المخصص للزر"
                  dir="ltr"
                  placeholder="https://..."
                  value={config.promo_popup_custom_url || ''}
                  onChange={(e) =>
                    setConfig({ ...config, promo_popup_custom_url: e.target.value })
                  }
                />
              )}
            </div>
          </div>

          {/* العمود الأيسر: معاينة حية فورية لشكل المتجر */}
          <div className="xl:col-span-5 xl:sticky xl:top-20 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-navy flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-primary" />
                <span>معاينة حية فورية لمتجرك الإلكتروني:</span>
              </span>
              <a
                href="/store"
                target="_blank"
                rel="noreferrer"
                className="text-primary font-bold hover:underline flex items-center gap-1"
              >
                <span>عرض بملء الشاشة</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            {/* إطار المتصفح المصغر */}
            <div
              className={`rounded-2xl border-2 border-slate-300 overflow-hidden shadow-lg transition-colors ${
                config.dark_mode ? 'bg-zinc-950 text-white' : 'bg-slate-50 text-slate-900'
              }`}
            >
              {/* شريط المتصفح الوهمي */}
              <div className="bg-slate-900 text-slate-300 px-3 py-2 flex items-center justify-between text-[10px] font-latin">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                </div>
                <span className="bg-slate-800 px-3 py-0.5 rounded-full truncate max-w-[200px]">
                  {publicStoreUrl}
                </span>
                <span className="text-emerald-400 font-bold">LIVE</span>
              </div>

              {/* شريط الإعلان */}
              {config.announcement_banner && (
                <div className={`px-3 py-1.5 text-center text-[10px] font-bold ${theme.badgeBg}`}>
                  {config.announcement_banner}
                </div>
              )}

              {/* الهيدر المصغر */}
              <div
                className={`px-4 py-2.5 border-b flex items-center justify-between ${
                  config.dark_mode
                    ? 'bg-zinc-900/90 border-zinc-800'
                    : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  <img src="/logo.svg" alt="" className="w-7 h-7 object-contain bg-white rounded p-0.5" />
                  <div>
                    <div className="text-xs font-extrabold leading-tight">{config.store_name}</div>
                    <div className="text-[9px] opacity-60">{config.tagline}</div>
                  </div>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${theme.primaryBtn}`}>
                  واتساب
                </span>
              </div>

              {/* البانر الرئيسي Hero */}
              <div className={`p-5 bg-gradient-to-br ${theme.heroBg} text-white text-center space-y-2`}>
                <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/15 border border-white/20">
                  {liveVisibleVehicles.length} سيارة متوفرة الآن تلقائياً
                </span>
                <h4 className="text-sm font-black leading-snug">{config.hero_title}</h4>
                <p className="text-[10px] text-white/75 line-clamp-2">{config.hero_subtitle}</p>
              </div>

              {/* معاينة أول سيارتين من المخزون الفعلي تلقائياً */}
              <div className="p-4 space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span>أحدث السيارات (مضافة تلقائياً من مخزونك)</span>
                  <span className={theme.accentText}>عرض الكل</span>
                </div>

                {liveVisibleVehicles.length === 0 ? (
                  <div className="p-6 text-center text-[11px] opacity-60 border border-dashed rounded-xl">
                    أضف أي سيارة في قسم «المخزون والسيارات» لتظهر هنا تلقائياً!
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    {liveVisibleVehicles.slice(0, 2).map((v) => {
                      const img =
                        v.images?.find((i) => i.is_primary)?.storage_path ||
                        v.images?.[0]?.storage_path;
                      const priceObj = formatStorePrice(
                        v.selling_price || v.purchase_price,
                        config.price_display
                      );
                      return (
                        <div
                          key={v.id}
                          className={`rounded-xl border overflow-hidden ${
                            config.dark_mode
                              ? 'bg-zinc-900 border-zinc-800'
                              : 'bg-white border-slate-200'
                          }`}
                        >
                          <div className="h-20 bg-slate-800 relative flex items-center justify-center overflow-hidden">
                            {img ? (
                              <img
                                src={img}
                                alt={v.model}
                                className={`w-full h-full object-cover ${
                                  v.status === 'sold' ? 'grayscale brightness-75' : ''
                                }`}
                              />
                            ) : (
                              <Car className="w-8 h-8 text-slate-500 opacity-50" />
                            )}
                            {v.status === 'sold' && (
                              <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                                <span className="w-[125%] py-0.5 -rotate-12 bg-rose-600 border-y border-white/80 text-white text-[9px] font-black text-center shadow">
                                  تم البيع • VENDU
                                </span>
                              </div>
                            )}
                            {config.featured_vehicle_ids.includes(v.id) && v.status !== 'sold' && (
                              <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-amber-400 text-zinc-950 text-[9px] font-black">
                                ⭐ مميزة
                              </span>
                            )}
                          </div>
                          <div className="p-2 space-y-1">
                            <div className="text-[11px] font-extrabold truncate">
                              {v.brand} {v.model}
                            </div>
                            <div className="text-[9px] opacity-60 font-latin">
                              {v.manufacture_year || '—'} • {v.mileage ? `${v.mileage} KM` : 'جديدة'}
                            </div>
                            <div className={`text-[11px] font-black ${theme.accentText}`}>
                              {priceObj.main}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* تذييل مصغر */}
                <div
                  className={`pt-2.5 mt-2 border-t text-[10px] flex items-center justify-between opacity-70 ${
                    config.dark_mode ? 'border-zinc-800' : 'border-slate-200'
                  }`}
                >
                  <span className="flex items-center gap-1 truncate">
                    <MapPin className="w-3 h-3 shrink-0" />
                    {config.address}
                  </span>
                  <span className="font-latin font-bold">{config.phone}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          التبويب 2: التحكم في السيارات المزامنة تلقائياً من المخزون
         ===================================================================== */}
      {activeTab === 'catalog' && (
        <div className="space-y-4">
          <div className="p-3.5 rounded-card bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                <strong>المزامنة التلقائية مفعّلة:</strong> أي سيارة تُضاف في «المخزون والسيارات» تُنشر
                تلقائياً في المتجر الإلكتروني. يمكنك هنا فقط اختيار <strong>السيارات المميزة ⭐</strong> أو{' '}
                <strong>إخفاء</strong> سيارة مؤقتاً عن الزوار.
              </span>
            </div>
            <Link to="/vehicles" className="font-bold text-emerald-800 underline">
              + إضافة سيارة جديدة في المخزون
            </Link>
          </div>

          <div className="bg-surface rounded-card border border-border p-4 shadow-xs">
            <input
              type="text"
              value={catalogSearch}
              onChange={(e) => setCatalogSearch(e.target.value)}
              placeholder="ابحث بالماركة أو الطراز أو السنة..."
              className="w-full max-w-md rounded-[8px] border border-border bg-page px-3.5 py-2 text-xs focus:bg-white focus:border-primary focus:outline-none"
            />
          </div>

          <div className="bg-surface rounded-card border border-border overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-page border-b border-border text-text-secondary font-semibold">
                  <tr>
                    <th className="px-4 py-3">السيارة</th>
                    <th className="px-4 py-3">حالة المخزون</th>
                    <th className="px-4 py-3">السعر المعروض للزبون</th>
                    <th className="px-4 py-3 text-center">ظهور في المتجر</th>
                    <th className="px-4 py-3 text-center">تمييز بالصدارة ⭐</th>
                    <th className="px-4 py-3 text-center">إدارة السيارة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-divider">
                  {filteredCatalog.map((v) => {
                    const isHidden = config.hidden_vehicle_ids.includes(v.id);
                    const isFeatured = config.featured_vehicle_ids.includes(v.id);
                    const hiddenByStatus =
                      (v.status === 'sold' && !config.show_sold_vehicles) ||
                      (v.status === 'reserved' && !config.show_reserved_vehicles);
                    const primaryImg =
                      v.images?.find((i) => i.is_primary)?.storage_path ||
                      v.images?.[0]?.storage_path;
                    const priceObj = formatStorePrice(
                      v.selling_price || v.purchase_price,
                      config.price_display
                    );

                    return (
                      <tr key={v.id} className="hover:bg-page/50">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            {primaryImg ? (
                              <img
                                src={primaryImg}
                                alt={v.model}
                                className="w-12 h-9 rounded object-cover border border-border"
                              />
                            ) : (
                              <div className="w-12 h-9 rounded bg-slate-100 border border-border flex items-center justify-center">
                                <Car className="w-4 h-4 text-slate-400" />
                              </div>
                            )}
                            <div>
                              <div className="font-bold text-text-primary">
                                {v.brand} {v.model}
                              </div>
                              <div className="text-[11px] text-text-muted">
                                {v.manufacture_year || '—'} • {v.color || '—'}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <VehicleStatusBadge status={v.status} />
                        </td>

                        <td className="px-4 py-3">
                          <div className="font-bold text-emerald-700">{priceObj.main}</div>
                          {priceObj.secondary && (
                            <div className="text-[10px] text-text-muted font-latin">
                              {priceObj.secondary}
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => toggleVehicleHidden(v.id)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                              isHidden || hiddenByStatus
                                ? 'bg-slate-100 text-slate-600 border-slate-300'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                            }`}
                          >
                            {isHidden || hiddenByStatus ? (
                              <>
                                <EyeOff className="w-3.5 h-3.5" />
                                <span>{isHidden ? 'مخفية يدوياً' : 'مخفية حسب الحالة'}</span>
                              </>
                            ) : (
                              <>
                                <Eye className="w-3.5 h-3.5" />
                                <span>ظاهرة تلقائياً</span>
                              </>
                            )}
                          </button>
                        </td>

                        <td className="px-4 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => toggleVehicleFeatured(v.id)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                              isFeatured
                                ? 'bg-amber-100 text-amber-900 border-amber-300'
                                : 'bg-white text-text-muted border-border hover:text-amber-700'
                            }`}
                          >
                            <Star
                              className={`w-3.5 h-3.5 ${
                                isFeatured ? 'fill-amber-500 text-amber-500' : ''
                              }`}
                            />
                            <span>{isFeatured ? 'سيارة مميزة' : 'تمييز'}</span>
                          </button>
                        </td>

                        <td className="px-4 py-3 text-center">
                          <Link
                            to={`/vehicles/${v.id}`}
                            className="text-xs font-bold text-primary hover:underline"
                          >
                            تعديل الصور والسعر
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          التبويب 3: طلبات واستفسارات الزبائن الواردة من المتجر الإلكتروني
         ===================================================================== */}
      {activeTab === 'inquiries' && (
        <div className="bg-surface rounded-card border border-border overflow-hidden shadow-xs">
          {inquiries.length === 0 ? (
            <div className="p-12 text-center">
              <MessageSquare className="w-12 h-12 text-text-muted mx-auto mb-3 opacity-35" />
              <h4 className="text-sm font-bold text-text-primary">
                لا توجد طلبات واردة من المتجر الإلكتروني بعد
              </h4>
              <p className="text-xs text-text-muted mt-1">
                عندما يرسل أي زبون استفساراً أو طلب معاينة أو طلب تبادل (Échange) من رابط المتجر{' '}
                <code className="font-latin text-primary">/store</code> سيظهر هنا فوراً!
              </p>
            </div>
          ) : (
            <div className="divide-y divide-divider">
              {inquiries.map((inq) => (
                <div
                  key={inq.id}
                  className={`p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                    inq.status === 'new' ? 'bg-blue-50/30' : 'bg-white'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-text-primary">{inq.customer_name}</span>
                      <a
                        href={`tel:${inq.customer_phone}`}
                        dir="ltr"
                        className="inline-flex items-center gap-1 text-xs font-latin font-bold text-primary hover:underline"
                      >
                        <Phone className="w-3 h-3" />
                        {inq.customer_phone}
                      </a>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                        {inq.inquiry_type === 'trade_in'
                          ? 'طلب تبادل (Échange)'
                          : inq.inquiry_type === 'booking'
                          ? 'حجز موعد معاينة'
                          : 'استفسار عن سيارة'}
                      </span>
                      <span className="text-[11px] text-text-muted font-latin">
                        {formatDate(inq.created_at)}
                      </span>
                    </div>

                    {inq.vehicle_title && (
                      <div className="text-xs font-bold text-navy">
                        السيارة المطلوبة: {inq.vehicle_title}
                      </div>
                    )}
                    {inq.trade_in_car_info && (
                      <div className="text-xs font-semibold text-amber-800">
                        سيارة الزبون للتبادل: {inq.trade_in_car_info}
                      </div>
                    )}
                    <p className="text-xs text-text-secondary">{inq.message}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <a
                      href={buildWhatsAppLink(
                        inq.customer_phone,
                        `السلام عليكم السيد ${inq.customer_name}، نرد عليك من ${config.store_name} بخصوص طلبك في متجرنا الإلكتروني.`
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[6px] bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>رد واتساب</span>
                    </a>

                    <select
                      value={inq.status}
                      onChange={(e) => handleInquiryStatus(inq.id, e.target.value as any)}
                      aria-label="حالة الطلب"
                      className="rounded-[6px] border border-border bg-page px-2.5 py-1.5 text-xs font-bold"
                    >
                      <option value="new">جديد</option>
                      <option value="contacted">تم التواصل</option>
                      <option value="closed">مغلق / منتهي</option>
                    </select>

                    <button
                      onClick={() => handleDeleteInquiry(inq.id)}
                      className="p-1.5 rounded-[6px] border border-border text-text-muted hover:text-rose-600 hover:border-rose-300"
                      title="حذف الطلب"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {/* نافذة معاينة البطاقة الإعلانية المنبثقة */}
      <PromoPopupModal
        isOpen={isPromoPreviewOpen}
        onClose={() => setIsPromoPreviewOpen(false)}
        config={config}
        isPreview
      />
    </div>
  );
};

