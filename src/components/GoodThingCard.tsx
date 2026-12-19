import { useState } from 'react';
import { Icon } from './Icons';

const GOOD_PROMPTS = [
  'Un pequeño momento que te haya hecho sonreír.',
  'Alguien o algo por lo que te sientas agradecido/a hoy.',
  'Algo que se te haya dado bien, aunque sea muy pequeño.',
  'Un detalle del día que quieras recordar mañana.',
  'Algo que te haya dado calma o tranquilidad.',
  'Algo que hayas aprendido o descubierto hoy.',
  'Un momento en el que te hayas sentido bien contigo.',
  'Algo bonito que hayas visto, escuchado o probado hoy.',
];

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
  const [offset, setOffset] = useState(0);
  const prompt = GOOD_PROMPTS[(seedFor(date) + offset) % GOOD_PROMPTS.length];

  return (
    <section className="card good-card" aria-label="Algo bueno del día">
      <div className="good-head">
        <span className="good-icon" aria-hidden="true">
          <Icon name="sparkles" size={18} />
        </span>
        <div className="good-titles">
          <h3>Algo bueno del día</h3>
          <p className="good-prompt">{prompt}</p>
        </div>
        <button
          type="button"
          className="link-btn good-shuffle"
          onClick={() => setOffset((o) => o + 1)}
          title="Ver otra pregunta"
        >
          <Icon name="refresh" size={13} />
          Otra idea
        </button>
      </div>
      <textarea
        className="textarea good-input"
        rows={2}
        maxLength={600}
        value={value}
        placeholder="Aunque el día haya sido difícil, ¿hay algo pequeño que merezca quedarse?"
        aria-label="Algo bueno del día"
        onChange={(e) => onChange(e.target.value)}
        onBlur={onFlush}
      />
      <p className="hint">No tiene que ser nada grande. Un café, una charla, un rayo de sol…</p>
    </section>
  );
}
