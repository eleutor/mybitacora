import { useCallback, useEffect, useState } from 'react';
import { JournalProvider, useJournal } from './context/JournalContext';
import { useI18n } from './lib/i18n';
import {
  applyTheme,
  getThemePreference,
  setThemePreference,
  type ThemePreference,
} from './lib/settings';
import { isLockEnabled } from './lib/lock';
import { Icon, type IconName } from './components/Icons';
import { LockScreen } from './components/LockScreen';
import { SettingsModal } from './components/SettingsModal';
import { UpdateBanner } from './components/UpdateBanner';
import { useUpdater } from './hooks/useUpdater';
import { TodayView } from './views/TodayView';
import { ThoughtsView } from './views/ThoughtsView';
import { DiaryView } from './views/DiaryView';
import { CalendarView } from './views/CalendarView';
import { StatsView } from './views/StatsView';

type Route = 'hoy' | 'pensamientos' | 'diario' | 'calendario' | 'estadisticas';

const ROUTES: Route[] = ['hoy', 'pensamientos', 'diario', 'calendario', 'estadisticas'];

function readRoute(): Route {
  const hash = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  return (ROUTES as string[]).includes(hash) ? (hash as Route) : 'hoy';
}

function useHashRoute(): [Route, (route: Route) => void] {
  const [route, setRoute] = useState(readRoute);
  useEffect(() => {
    const onChange = () => setRoute(readRoute());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [route]);
  const navigate = (next: Route) => {
    if (readRoute() === next) {
      setRoute(next);
    } else {
      window.location.hash = `#/${next}`;
    }
  };
  return [route, navigate];
}

interface ShellProps {
  onLockNow?: () => void;
  onLockStateChange: (enabled: boolean) => void;
}

function Shell({ onLockNow, onLockStateChange }: ShellProps) {
  const { t } = useI18n();
  const [route, navigate] = useHashRoute();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [themePref, setThemePref] = useState<ThemePreference>(() => getThemePreference());
  const { loading } = useJournal();
  const updater = useUpdater();

  const nav: { route: Route; label: string; shortLabel: string; icon: IconName }[] = [
    { route: 'hoy', label: t('nav.today'), shortLabel: t('nav.today'), icon: 'sun' },
    {
      route: 'pensamientos',
      label: t('nav.thoughts'),
      shortLabel: t('nav.thoughtsShort'),
      icon: 'feather',
    },
    { route: 'diario', label: t('nav.diary'), shortLabel: t('nav.diary'), icon: 'book' },
    {
      route: 'calendario',
      label: t('nav.calendar'),
      shortLabel: t('nav.calendar'),
      icon: 'calendar',
    },
    {
      route: 'estadisticas',
      label: t('nav.stats'),
      shortLabel: t('nav.statsShort'),
      icon: 'chart',
    },
  ];

  useEffect(() => {
    applyTheme(themePref);
    if (themePref !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyTheme('system');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [themePref]);

  const changeTheme = (pref: ThemePreference) => {
    setThemePreference(pref);
    setThemePref(pref);
  };

  const resolvedTheme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  const toggleTheme = () => changeTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  const openSettings = () => setSettingsOpen(true);
  const goToday = () => navigate('hoy');

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-inner">
          <button type="button" className="brand" onClick={goToday} aria-label={t('app.brandAria')}>
            <img src={`${import.meta.env.BASE_URL}icon.svg`} width={32} height={32} alt="" />
            <span className="brand-text">
              <span className="brand-name">Mi Bitácora</span>
              <span className="brand-tag">{t('app.tagline')}</span>
            </span>
          </button>

          <nav className="main-nav" aria-label={t('nav.aria')}>
            {nav.map((item) => (
              <button
                key={item.route}
                type="button"
                className={`nav-pill${route === item.route ? ' active' : ''}`}
                aria-current={route === item.route ? 'page' : undefined}
                onClick={() => navigate(item.route)}
              >
                <Icon name={item.icon} size={17} />
                {item.label}
              </button>
            ))}
          </nav>

          <div className="topbar-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={
                resolvedTheme === 'dark' ? t('topbar.themeToLight') : t('topbar.themeToDark')
              }
              title={resolvedTheme === 'dark' ? t('topbar.themeLight') : t('topbar.themeDark')}
            >
              <Icon name={resolvedTheme === 'dark' ? 'sun' : 'moon'} size={18} />
            </button>
            {onLockNow && (
              <button
                type="button"
                className="icon-btn"
                onClick={onLockNow}
                aria-label={t('topbar.lockNow')}
                title={t('topbar.lockNow')}
              >
                <Icon name="lock" size={18} />
              </button>
            )}
            <button
              type="button"
              className="icon-btn"
              onClick={openSettings}
              aria-label={t('topbar.settingsAria')}
              title={t('topbar.settings')}
            >
              <Icon name="settings" size={18} />
            </button>
          </div>
        </div>
      </header>

      <UpdateBanner updater={updater} />

      <main className="content">
        {loading ? (
          <div className="loading-state">
            <span className="spinner" aria-hidden="true" />
            <p>{t('loading')}</p>
          </div>
        ) : route === 'hoy' ? (
          <TodayView onOpenSettings={openSettings} />
        ) : route === 'pensamientos' ? (
          <ThoughtsView onOpenSettings={openSettings} />
        ) : route === 'diario' ? (
          <DiaryView onOpenSettings={openSettings} onGoToday={goToday} />
        ) : route === 'calendario' ? (
          <CalendarView onOpenSettings={openSettings} />
        ) : (
          <StatsView onGoToday={goToday} />
        )}
      </main>

      <nav className="bottom-nav" aria-label={t('nav.aria')}>
        {nav.map((item) => (
          <button
            key={item.route}
            type="button"
            className={`bottom-nav-btn${route === item.route ? ' active' : ''}`}
            aria-current={route === item.route ? 'page' : undefined}
            onClick={() => navigate(item.route)}
          >
            <Icon name={item.icon} size={20} />
            <span>{item.shortLabel}</span>
          </button>
        ))}
      </nav>

      {settingsOpen && (
        <SettingsModal
          onClose={() => setSettingsOpen(false)}
          themePref={themePref}
          onThemeChange={changeTheme}
          updater={updater}
          onLockNow={onLockNow}
          onLockStateChange={onLockStateChange}
        />
      )}
    </div>
  );
}

function AppGate() {
  const [lockEnabled, setLockEnabled] = useState(() => isLockEnabled());
  const [unlocked, setUnlocked] = useState(() => !isLockEnabled());
  const unlock = useCallback(() => setUnlocked(true), []);

  const handleLockStateChange = (enabled: boolean) => {
    setLockEnabled(enabled);
    if (!enabled) setUnlocked(true);
  };

  if (lockEnabled && !unlocked) {
    return <LockScreen onUnlocked={unlock} />;
  }

  return (
    <JournalProvider>
      <Shell
        onLockNow={lockEnabled ? () => setUnlocked(false) : undefined}
        onLockStateChange={handleLockStateChange}
      />
    </JournalProvider>
  );
}

export function App() {
  return <AppGate />;
}
