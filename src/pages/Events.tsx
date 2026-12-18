import { events, eventKindLabels } from '../data/events';
import type { ClubEvent, EventKind } from '../data/types';
import { formatDateParts, formatLongDate, splitEvents, asset } from '../lib/dates';
import { site } from '../data/site';
import { PlaceHeader } from '../components/PlaceHeader';
import { Icon } from '../components/Sprite';
import { Pending } from '../components/Pending';
import { SmartLink } from '../components/SmartLink';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import type { IconName } from '../pixel/icons';

const KIND_ICON: Record<EventKind, IconName> = { meeting: 'meeting', workshop: 'workshop', 'game-jam': 'jam', 'dev-session': 'devsession', social: 'social', other: 'sparkle' };

function EventCard({ e, i }: { e: ClubEvent; i: number }) {
  const d = formatDateParts(e.date);
  return (
    <li className="event peek" style={{ '--tilt': `${[-1, 0.8, -0.6, 1.1][i % 4]}deg` } as React.CSSProperties}>
      <span className="event__pin" aria-hidden="true" />
      <div className="event__date" aria-hidden="true">
        <span>{e.date ? d.month : 'Date'}</span>
        <strong>{e.date ? d.day : 'TBA'}</strong>
      </div>
      <div className="event__body">
        <p className="event__kind"><Icon name={KIND_ICON[e.kind]} scale={2} /> {eventKindLabels[e.kind]}</p>
        <h3>{e.title}</h3>
        <p className="event__when">
          {e.date ? `${d.weekday}, ${d.month} ${d.day}` : 'Date to be announced'}
          {e.time ? ` · ${e.time}` : ''}
          {e.location ? ` · ${e.location}` : ''}
        </p>
        <p>{e.description}</p>
        {e.link && <a className="pbtn pbtn--small" href={e.link} target="_blank" rel="noopener noreferrer">Details</a>}
        {e.placeholder && <Pending>Placeholder. Date, time and room needed</Pending>}
      </div>
    </li>
  );
}

export default function Events() {
  useDocumentTitle('Events');
  const { upcoming, past } = splitEvents(events);
  const highlights = past.filter((e) => e.recap);
  return (
    <div className="section-page">
      <PlaceHeader id="events" title="Events" intro="Meetings, workshops, game jams and development sessions." />

      <section aria-labelledby="up" className="board">
        <h2 id="up" className="board__title">Upcoming</h2>
        {upcoming.length ? (
          <ul className="events">{upcoming.map((e, i) => <EventCard key={e.id} e={e} i={i} />)}</ul>
        ) : (
          <p className="board__empty">Nothing scheduled right now. Check back soon.</p>
        )}
      </section>

      <div className="box follow peek">
        <p>New events are announced first on our community channels.</p>
        <div className="btn-row">
          <SmartLink className="pbtn pbtn--small" href={site.links.discord}>Discord</SmartLink>
          <SmartLink className="pbtn pbtn--small" href={site.links.instagram}>Instagram</SmartLink>
        </div>
      </div>

      <section className="box peek" aria-labelledby="past">
        <h2 id="past">Past highlights</h2>
        {highlights.length ? (
          <ul className="highlights">
            {highlights.map((e) => (
              <li key={e.id}>
                {e.image && <img src={asset(e.image)} alt={e.imageAlt ?? ''} width={240} height={180} loading="lazy" />}
                <div>
                  <h3>{e.title}</h3>
                  <p className="muted">{formatLongDate(e.date!)}</p>
                  <p>{e.recap}</p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">Recaps of past jams, workshops and showcases will appear here. <Pending>Past highlights needed</Pending></p>
        )}
      </section>
    </div>
  );
}
