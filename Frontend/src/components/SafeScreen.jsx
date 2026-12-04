import { useLanguage } from '../context/LanguageContext.jsx';
import { Icon } from './Icon.jsx';
import { Utilities } from './Utilities.jsx';

export function SafeScreen({ title, subtitle, onBack, onExit, children, className = '', exitLabel }) {
  const { t } = useLanguage();
  return (
    <section className={'screen active safe ' + className} aria-label={title}>
      <header className="s-head">
        <div className="s-head-copy">
          {onBack ? (
            <button type="button" className="back" onClick={onBack}>
              <Icon name="left" size={18} />
              {t('common.back')}
            </button>
          ) : null}
          <h1>{title}</h1>
          {subtitle ? <p>{subtitle}</p> : null}
          <div className="s-tools">
            <Utilities compact />
          </div>
        </div>
        {onExit ? (
          <button type="button" className="exit" onClick={onExit}>
            <Icon name="x" size={18} />
            {exitLabel || t('safe.exit')}
          </button>
        ) : null}
      </header>
      <div className="s-body">{children}</div>
    </section>
  );
}
