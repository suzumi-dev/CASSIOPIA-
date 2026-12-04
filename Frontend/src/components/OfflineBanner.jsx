import { useLanguage } from '../context/LanguageContext.jsx';
import { Icon } from './Icon.jsx';

export function OfflineBanner() {
  const { t } = useLanguage();
  return (
    <div className="offline-banner" role="status" aria-live="polite">
      <Icon name="wifi-off" size={16} />
      <span>{t('offline.banner')}</span>
    </div>
  );
}
