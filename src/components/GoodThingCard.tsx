import { useState } from 'react';
import { useI18n, type Language } from '../lib/i18n';
import { Icon } from './Icons';

const GOOD_PROMPTS: Record<Language, string[]> = {
  es: [
    'Un pequeño momento que te haya hecho sonreír.',
    'Alguien o algo por lo que te sientas agradecido/a hoy.',
    'Algo que se te haya dado bien, aunque sea muy pequeño.',
    'Un detalle del día que quieras recordar mañana.',
    'Algo que te haya dado calma o tranquilidad.',
    'Algo que hayas aprendido o descubierto hoy.',
    'Un momento en el que te hayas sentido bien contigo.',
    'Algo bonito que hayas visto, escuchado o probado hoy.',
  ],
  gl: [
    'Un pequeno momento que che fixese sorrir.',
    'Alguén ou algo polo que te sintas agradecido/a hoxe.',
    'Algo que che saíse ben, aínda que sexa moi pequeno.',
    'Un detalle do día que queiras recordar mañá.',
    'Algo que che dese calma ou tranquilidade.',
    'Algo que aprenderas ou descubriras hoxe.',
    'Un momento no que te sentises ben contigo.',
    'Algo bonito que viras, escoitaras ou probaras hoxe.',
  ],
};

function seedFor(date: string): number {
  let h = 0;
  for (let i = 0; i < date.length; i++) h = (h * 31 + date.charCodeAt(i)) >>> 0;
  return h;
}

interface GoodThingCardProps {
  date: string;
  value: string;
  onChange: (value: string) => void;
  onFlush: () => void;
}

export function GoodThingCard({ date, value, onChange, onFlush }: GoodThingCardProps) {
  const { t, lang } = useI18n();
  const [offset, setOffset] = useState(0);
  const prompts = GOOD_PROMPTS[lang] ?? GOOD_PROMPTS.es;
  const prompt = prompts[(seedFor(date) + offset) % prompts.length];

  return (
    <section className="card good-card" aria-label={t('good.aria')}>
      <div className="good-head">
        <span className="good-icon" aria-hidden="true">
          <Icon name="sparkles" size={18} />
        </span>
        <div className="good-titles">
          <h3>{t('good.title')}</h3>
          <p className="good-prompt">{prompt}</p>
        </div>
        <button
          type="button"
          className="link-btn good-shuffle"
          onClick={() => setOffset((o) => o + 1)}
          title={t('good.otherTitle')}
        >
          <Icon name="refresh" size={13} />
          {t('good.other')}
        </button>
      </div>
      <textarea
        className="textarea good-input"
        rows={2}
        maxLength={600}
        value={value}
        placeholder={t('good.placeholder')}
        aria-label={t('good.aria')}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onFlush}
      />
      <p className="hint">{t('good.hint')}</p>
    </section>
  );
}
