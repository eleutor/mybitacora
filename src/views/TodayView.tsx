import { DayEditor } from '../components/DayEditor';
import { ThoughtCapture } from '../components/ThoughtCapture';
import { todayKey } from '../lib/dates';
import { useI18n } from '../lib/i18n';

interface TodayViewProps {
  onOpenSettings?: () => void;
}

export function TodayView({ onOpenSettings }: TodayViewProps) {
  const { t } = useI18n();
  const today = todayKey();
  const hour = new Date().getHours();
  const greeting =
    hour >= 20 || hour < 6
      ? { icon: '🌙', title: t('today.night.title'), text: t('today.night.text') }
      : hour < 12
        ? { icon: '🌅', title: t('today.morning.title'), text: t('today.morning.text') }
        : { icon: '🌤️', title: t('today.afternoon.title'), text: t('today.afternoon.text') };

  return (
    <div className="view">
      <header className="today-hero">
        <span className="today-hero-icon" aria-hidden="true">
          {greeting.icon}
        </span>
        <div>
          <p className="eyebrow">{t('today.eyebrow')}</p>
          <h1>{greeting.title}</h1>
          <p className="today-hero-text">{greeting.text}</p>
        </div>
      </header>
      <ThoughtCapture onOpenSettings={onOpenSettings} />
      <DayEditor key={today} date={today} onOpenSettings={onOpenSettings} hideComposer />
    </div>
  );
}
