import { useId } from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useAccessibility } from '../context/AccessibilityContext.jsx';
import { Icon } from './Icon.jsx';

export function Utilities({ compact = false }) {
  const { language, setLanguage, languages, t } = useLanguage();
  const { largerText, toggleLargerText } = useAccessibility();
  const selectId = useId();

  return (
    <div className={'utilities' + (compact ? ' compact' : '')}>
      <label className="visually-hidden" htmlFor={selectId}>
        {t('a11y.language')}
      </label>
      <div className="lang-control">
        <Icon name="globe" size={16} />
        <select
          id={selectId}
          className="lang-select"
          value={language}
          onChange={(event) => setLanguage(event.target.value)}
          aria-label={t('a11y.language')}
        >
          {languages.map((item) => (
            <option key={item.code} value={item.code}>
              {item.native}
            </option>
          ))}
        </select>
      </div>
      <button
        type="button"
        className={'text-size-btn' + (largerText ? ' on' : '')}
        onClick={toggleLargerText}
        aria-pressed={largerText}
        aria-label={largerText ? t('a11y.textSizeOn') : t('a11y.textSizeOff')}
        title={t('a11y.largerText')}
      >
        <span aria-hidden="true">Aa</span>
      </button>
    </div>
  );
}
