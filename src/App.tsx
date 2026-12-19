import { useEffect, useState } from 'react';
import { JournalProvider, useJournal } from './context/JournalContext';
import {
  applyTheme,
  getThemePreference,
  setThemePreference,
  type ThemePreference,
} from './lib/settings';
import { Icon, type IconName } from './components/Icons';
import { SettingsModal } from './components/SettingsModal';
import { UpdateBanner } from './components/UpdateBanner';
import { useUpdater } from './hooks/useUpdater';
import { TodayView } from './views/TodayView';
import { DiaryView } from './views/DiaryView';
import { CalendarView } from './views/CalendarView';
import { StatsView } from './views/StatsView';

type Route = 'hoy' | 'diario' | 'calendario' | 'estadisticas';

const ROUTES: Route[] = ['hoy', 'diario', 'calendario', 'estadisticas'];

const NAV: { route: Route; label: string; shortLabel: string; icon: IconName }[] = [
  { route: 'hoy', label: 'Hoy', shortLabel: 'Hoy', icon: 'sun' },
  { route: 'diario', label: 'Diario', shortLabel: 'Diario', icon: 'book' },
  { route: 'calendario', label: 'Calendario', shortLabel: 'Calendario', icon: 'calendar' },
  { route: 'estadisticas', label: 'Estadísticas', shortLabel: 'Stats', icon: 'chart' },
];

function readRoute(): Route {
  const hash = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  return (ROUTES as string[]).includes(hash) ? (hash as Route) : 'hoy';
}

function useHashRoute(): [Route, (route: Route) => void] {
  const [route, setRoute] = useState<Route>(readRoute);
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

function Shell() {
  const [route, navigate] = useHashRoute();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [themePref, setThemePref] = useState<ThemePreference>(() => getThemePreference());
  const { loading } = useJournal();
  const updater = useUpdater();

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
          <button type="button" className="brand" onClick={goToday} aria-label="Mi Bitácora, ir a hoy">
            <img src="/icon.svg" width={34} height={34} alt="" />
            <span className="brand-text">
              <span className="brand-name">Mi Bitácora</span>
              <span className="brand-tag">Tu día a día, con voz</span>
            </span>
          </button>

          <nav className="main-nav" aria-label="Secciones">
            {NAV.map((item) => (
              <button
                key={item.route}
                type="button"
                className={`nav-pill${route === item.route ? ' active' : ''}`}
                aria-current={route === item.route ? 'page' : undefined}
                onClick={() => navigate(item.route)}
              >
                <Icon name={item.icon} size={18} />
                {item.label}
              </button>
            ))}
          </nav>

          <div className="topbar-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={resolvedTheme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
              title={resolvedTheme === 'dark' ? 'Tema claro' : 'Tema oscuro'}
            >
              <Icon name={resolvedTheme === 'dark' ? 'sun' : 'moon'} size={19} />
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={openSettings}
              aria-label="Abrir ajustes"
              title="Ajustes"
            >
              <Icon name="settings" size={19} />
            </button>
          </div>
        </div>
      </header>

      <UpdateBanner updater={updater} />

      <main className="content">
        {loading ? (
          <div className="loading-state">
            <span className="spinner" aria-hidden="true" />
            <p>Cargando tu bitácora…</p>
          </div>
        ) : route === 'hoy' ? (
          <TodayView onOpenSettings={openSettings} />
        ) : route === 'diario' ? (
          <DiaryView onOpenSettings={openSettings} onGoToday={goToday} />
        ) : route === 'calendario' ? (
          <CalendarView onOpenSettings={openSettings} />
        ) : (
          <StatsView onGoToday={goToday} />
        )}
      </main>

      <nav className="bottom-nav" aria-label="Secciones">
        {NAV.map((item) => (
          <button
            key={item.route}
            type="button"
            className={`bottom-nav-btn${route === item.route ? ' active' : ''}`}
            aria-current={route === item.route ? 'page' : undefined}
            onClick={() => navigate(item.route)}
          >
            <Icon name={item.icon} size={21} />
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
        />
      )}
    </div>
  );
}

export function App() {
  return (
    <JournalProvider>
      <Shell />
    </JournalProvider>
  );
}
