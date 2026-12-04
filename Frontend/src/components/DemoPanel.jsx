import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';

export function DemoPanel({ hidden, onHide, onShow, onReset }) {
  const { t } = useLanguage();

  if (hidden) {
    return (
      <button type="button" className="demo-show" onClick={onShow}>
        {t('demo.show')}
      </button>
    );
  }

  return (
    <aside className="demo-panel" aria-labelledby="demo-title">
      <h2 id="demo-title">{t('demo.title')}</h2>
      <p>{t('demo.intro')}</p>
      <ol>
        <li>{t('demo.step1')}</li>
        <li>{t('demo.step2')}</li>
        <li>{t('demo.step3')}</li>
        <li>{t('demo.step4')}</li>
      </ol>
      <div className="demo-actions">
        <button type="button" onClick={onReset}>
          {t('demo.reset')}
        </button>
        <button type="button" onClick={onHide}>
          {t('demo.hide')}
        </button>
        <Link to="/staff/case">{t('demo.staffView')}</Link>
        <Link to="/staff/guidelines">{t('demo.staffGuidelines')}</Link>
      </div>
    </aside>
  );
}
