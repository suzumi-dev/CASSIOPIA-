import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';
import { Icon } from './Icon.jsx';
import { Utilities } from './Utilities.jsx';
import { IconSprite } from './Icon.jsx';

export function StaffShell({ title, subtitle, children, current = 'guidelines' }) {
  const { t } = useLanguage();
  return (
    <div className="staff-page">
      <IconSprite />
      <div className="staff-topbar">
        <Link className="staff-brand" to="/">
          <span className="staff-flower" aria-hidden="true">
            <Icon name="flower" size={30} />
          </span>
          <span>
            <strong>Bloom</strong>
            <small>{t('app.tagline')}</small>
          </span>
        </Link>
        <Utilities compact />
      </div>
      <main className="staff-main" id="bloom-main">
        <header className="staff-hero">
          <p className="staff-eyebrow">{t('common.demo')}</p>
          <h1>{title}</h1>
          <p>{subtitle}</p>
          <nav className="staff-nav" aria-label="Staff pages">
            <Link className={current === 'guidelines' ? 'active' : ''} to="/staff/guidelines">
              {t('staff.linkGuidelines')}
            </Link>
            <Link className={current === 'case' ? 'active' : ''} to="/staff/case">
              {t('staff.linkCase')}
            </Link>
            <Link to="/">{t('staff.linkApp')}</Link>
          </nav>
        </header>
        {children}
      </main>
      <footer className="staff-footer">
        <p>{t('staff.disclaimer')}</p>
      </footer>
    </div>
  );
}
