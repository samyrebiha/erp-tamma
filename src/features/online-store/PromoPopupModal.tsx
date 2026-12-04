import React, { useEffect } from 'react';
import { X, MessageCircle, Sparkles, ArrowLeft, ExternalLink } from 'lucide-react';
import { OnlineStoreConfig } from '../../types';
import { STORE_THEMES, buildWhatsAppLink } from './storeTheme';

interface PromoPopupModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: OnlineStoreConfig;
  isPreview?: boolean;
}

export const PromoPopupModal: React.FC<PromoPopupModalProps> = ({
  isOpen,
  onClose,
  config,
  isPreview = false,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const theme = STORE_THEMES[config.theme_preset] || STORE_THEMES.luxury_gold;
  const dark = config.dark_mode;

  const handleActionClick = () => {
    if (isPreview) {
      onClose();
      return;
    }

    if (config.promo_popup_button_action === 'whatsapp') {
      const url = buildWhatsAppLink(
        config.whatsapp_number,
        `السلام عليكم ${config.store_name}، شاهدت العرض الإعلاني (${config.promo_popup_title}) وأرغب في الاستفسار عنه.`
      );
      window.open(url, '_blank', 'noopener,noreferrer');
      onClose();
    } else if (config.promo_popup_button_action === 'catalog') {
      onClose();
      document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
    } else if (config.promo_popup_button_action === 'trade_in') {
      onClose();
      document.getElementById('trade-in')?.scrollIntoView({ behavior: 'smooth' });
    } else if (config.promo_popup_button_action === 'custom_link' && config.promo_popup_custom_url) {
      window.open(config.promo_popup_custom_url, '_blank', 'noopener,noreferrer');
      onClose();
    } else {
      onClose();
    }
  };

  return (
    <div
      dir="rtl"
      onClick={onClose}
      className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`animate-modal-pop relative w-full max-w-md rounded-3xl overflow-hidden border shadow-[0_25px_70px_rgba(0,0,0,0.65)] ${
          dark
            ? 'bg-zinc-900 border-zinc-700/80 text-white'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* زر الإغلاق العائم */}
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق الإعلان"
          className="absolute top-3 left-3 z-20 w-8 h-8 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center backdrop-blur-md transition-transform hover:scale-110"
        >
          <X className="w-4 h-4" />
        </button>

        {/* الجزء العلوي: إما صورة الإعلان المرفوعة أو بانر جرافيكي فخم بشعار المعرض */}
        {config.promo_popup_image_url ? (
          <div className="relative h-52 w-full bg-slate-950 overflow-hidden">
            <img
              src={config.promo_popup_image_url}
              alt={config.promo_popup_title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 to-transparent" />
            {config.promo_popup_badge && (
              <span
                className={`absolute bottom-3 right-4 relative overflow-hidden store-shimmer inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black shadow-lg ${theme.badgeBg}`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{config.promo_popup_badge}</span>
              </span>
            )}
          </div>
        ) : (
          <div
            className={`relative px-6 pt-8 pb-6 bg-gradient-to-br ${theme.heroBg} text-white text-center overflow-hidden`}
          >
            <div
              className="absolute -top-12 -right-12 w-44 h-44 rounded-full blur-[60px] opacity-40 pointer-events-none"
              style={{ backgroundColor: theme.swatch }}
            />
            <div className="relative z-10 flex flex-col items-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-white p-1.5 shadow-xl border border-white/20">
                <img
                  src="/logo.svg"
                  alt={config.store_name}
                  className="w-full h-full object-contain"
                />
              </div>
              {config.promo_popup_badge && (
                <span
                  className={`relative overflow-hidden store-shimmer inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-black shadow-md ${theme.badgeBg}`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{config.promo_popup_badge}</span>
                </span>
              )}
            </div>
          </div>
        )}

        {/* محتوى العرض الإعلاني */}
        <div className="p-6 text-center space-y-3.5">
          {isPreview && (
            <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800">
              وضع المعاينة الحية
            </span>
          )}

          <h3 className="text-lg sm:text-xl font-black leading-snug">
            {config.promo_popup_title || 'عرض خاص من المعرض'}
          </h3>

          {config.promo_popup_description && (
            <p className="text-xs sm:text-[13px] opacity-75 leading-relaxed whitespace-pre-line">
              {config.promo_popup_description}
            </p>
          )}

          <div className="pt-2 space-y-2">
            <button
              type="button"
              onClick={handleActionClick}
              className={`relative overflow-hidden store-shimmer w-full py-3 px-4 rounded-xl font-extrabold text-xs sm:text-sm shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2 ${theme.primaryBtn}`}
            >
              {config.promo_popup_button_action === 'whatsapp' && (
                <MessageCircle className="w-4 h-4" />
              )}
              {config.promo_popup_button_action === 'custom_link' && (
                <ExternalLink className="w-4 h-4" />
              )}
              <span>{config.promo_popup_button_text || 'اكتشف العرض الآن'}</span>
              {config.promo_popup_button_action !== 'whatsapp' &&
                config.promo_popup_button_action !== 'custom_link' && (
                  <ArrowLeft className="w-4 h-4" />
                )}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-full py-2 text-[11px] font-semibold opacity-60 hover:opacity-100 transition-opacity"
            >
              تخطي والانتقال إلى المتجر
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

