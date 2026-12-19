import { DayEditor } from '../components/DayEditor';
import { todayKey } from '../lib/dates';

interface TodayViewProps {
  onOpenSettings?: () => void;
}

function greetingFor(hour: number): { icon: string; title: string; text: string } {
  if (hour >= 20 || hour < 6) {
    return {
      icon: '🌙',
      title: 'Buenas noches',
      text: 'El día llega a su fin. Este es tu momento para soltarlo con calma, sin prisa.',
    };
  }
  if (hour < 12) {
    return {
      icon: '🌅',
      title: 'Buenos días',
      text: 'Empieza con calma. Aquí puedes dejar lo que sientes o rescatar algo bueno de ayer.',
    };
  }
  return {
    icon: '🌤️',
    title: 'Buenas tardes',
    text: 'Tómate un respiro. Este es tu rincón para poner en palabras cómo va el día.',
  };
}

export function TodayView({ onOpenSettings }: TodayViewProps) {
  const today = todayKey();
  const greeting = greetingFor(new Date().getHours());

  return (
    <div className="view">
      <header className="today-hero">
        <span className="today-hero-icon" aria-hidden="true">
          {greeting.icon}
        </span>
        <div>
          <p className="eyebrow">Tu rincón de hoy</p>
          <h1>{greeting.title}</h1>
          <p className="today-hero-text">{greeting.text}</p>
        </div>
      </header>
      <DayEditor key={today} date={today} onOpenSettings={onOpenSettings} />
    </div>
  );
}
