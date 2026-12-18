import { useState } from 'react';
import { Link } from 'react-router-dom';
import { currentTeam, pastTeams } from '../data/officers';
import type { Officer } from '../data/types';
import { portrait } from '../pixel/characters';
import { hashString } from '../lib/random';
import { asset } from '../lib/dates';
import { useGame } from '../game/GameContext';
import { PlaceHeader } from '../components/PlaceHeader';
import { Sprite } from '../components/Sprite';
import { Pending } from '../components/Pending';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

function OfficerCard({ o }: { o: Officer }) {
  const { sfx } = useGame();
  const [wave, setWave] = useState(false);
  const seed = hashString(o.avatarSeed ?? o.id) % 10000;
  const links = ([['GitHub', o.links?.github], ['LinkedIn', o.links?.linkedin], ['Portfolio', o.links?.portfolio]] as const).filter(([, h]) => h);
  const hello = () => { setWave(true); sfx('boop'); setTimeout(() => setWave(false), 700); };
  return (
    <article className="officer box peek">
      <button className={`officer__portrait ${wave ? 'is-waving' : ''}`} onClick={hello} aria-label={`Say hello to ${o.name}`}>
        {o.headshot
          ? <img src={asset(o.headshot)} alt="" width={168} height={180} loading="lazy" />
          : <Sprite src={portrait(seed, { blink: wave, happy: wave })} scale={6} />}
      </button>
      <div className="officer__text">
        <p className="officer__role">{o.role}</p>
        <h2>{o.name}</h2>
        {(o.classYear || o.pronouns) && <p className="muted">{[o.classYear, o.pronouns].filter(Boolean).join(' · ')}</p>}
        <p>{o.bio}</p>
        {o.funFact && <p className="officer__fact"><strong>Fun fact:</strong> {o.funFact}</p>}
        {links.length > 0 && (
          <p className="officer__links">
            {links.map(([label, href]) => <a key={label} href={href!} target="_blank" rel="noopener noreferrer">{label}</a>)}
          </p>
        )}
        {o.placeholder && <Pending>Placeholder profile</Pending>}
      </div>
    </article>
  );
}

export default function Officers() {
  useDocumentTitle('Officers');
  return (
    <div className="section-page">
      <PlaceHeader id="officers" title="Officers" intro={`The students who run Caspian Games · ${currentTeam.term}`} />
      <div className="officers">
        {currentTeam.officers.map((o) => <OfficerCard key={o.id} o={o} />)}
      </div>
      {pastTeams.length > 0 && (
        <section className="box peek" aria-labelledby="past">
          <h2 id="past">Past officers</h2>
          {pastTeams.map((t) => (
            <div key={t.term} className="past">
              <h3>{t.term}</h3>
              <ul>{t.officers.map((m) => <li key={m.id}><strong>{m.name}</strong> · {m.role}</li>)}</ul>
            </div>
          ))}
        </section>
      )}
      <p className="box small-note peek">Interested in helping lead the club? <Link to="/contact">Get in touch</Link>.</p>
    </div>
  );
}
