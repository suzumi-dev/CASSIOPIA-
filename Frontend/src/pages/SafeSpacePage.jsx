import { useLanguage } from '../context/LanguageContext.jsx';
import { useOnlineStatus } from '../hooks/useOnlineStatus.js';
import { Icon } from '../components/Icon.jsx';
import { OfflineBanner } from '../components/OfflineBanner.jsx';
import { Utilities } from '../components/Utilities.jsx';

export function SafeSpacePage({ go, onExit }) {
  const { t } = useLanguage();
  const online = useOnlineStatus();

  const cards = [
    { key: 'guide', icon: 'chat', title: t('safe.guide'), desc: t('safe.guideDesc') },
    { key: 'vault', icon: 'vault', title: t('safe.vault'), desc: t('safe.vaultDesc') },
    { key: 'case', icon: 'case', title: t('safe.case'), desc: t('safe.caseDesc') },
    { key: 'find', icon: 'pin', title: t('safe.find'), desc: t('safe.findDesc') },
    { key: 'timer', icon: 'clock', title: t('safe.timer'), desc: t('safe.timerDesc') },
    { key: 'contact', icon: 'chat', title: t('safe.contact'), desc: t('safe.contactDesc') },
  ];

  return (
    <section className="screen active safe" aria-label={t('safe.title')}>
      <header className="s-head">
        <div className="s-head-copy">
          <h1>{t('safe.title')}</h1>
          <p>{t('safe.subtitle')}</p>
        </div>
        <button type="button" className="exit" onClick={onExit}>
          <Icon name="x" size={18} />
          {t('safe.exit')}
        </button>
      </header>
      <div className="s-body">
        {!online ? <OfflineBanner /> : null}
        <div className="safe-toolbar">
          <Utilities compact />
          <span className="safe-demo-badge">{t('common.demo')}</span>
        </div>
        <div className="cards">
          {cards.map((card) => (
            <button
              key={card.key}
              type="button"
              className="card"
              onClick={() => go(card.key)}
              aria-label={`${card.title}. ${card.desc}`}
            >
              <Icon name={card.icon} size={28} />
              <b>{card.title}</b>
              <span>{card.desc}</span>
            </button>
          ))}
          <button
            type="button"
            className="card"
            onClick={() => go('access')}
            aria-label={`${t('safe.access')}. ${t('safe.accessDesc')}`}
          >
            <Icon name="phone" size={28} />
            <b>{t('safe.access')}</b>
            <span>{t('safe.accessDesc')}</span>
          </button>
          <button
            type="button"
            className="card wide"
            onClick={() => go('emergency')}
            aria-label={`${t('safe.emergency')}. ${t('safe.emergencyDesc')}`}
          >
            <Icon name="alert" size={28} />
            <div>
              <b>{t('safe.emergency')}</b>
              <span>{t('safe.emergencyDesc')}</span>
            </div>
          </button>
        </div>
        <p className="safe-demo-note">{t('safe.demoNote')}</p>
        <div className="s-foot">
          <span>{t('safe.esc')}</span>
          <div className="s-foot-links">
            <button type="button" className="linkbtn" onClick={() => go('settings')}>
              {t('safe.settings')}
            </button>
            <button type="button" className="linkbtn" onClick={() => go('access')}>
              {t('safe.access')}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
