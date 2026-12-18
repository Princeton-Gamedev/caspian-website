import { Link } from 'react-router-dom';
import { PlaceHeader } from '../components/PlaceHeader';
import { Icon } from '../components/Sprite';
import { SmartLink } from '../components/SmartLink';
import { site } from '../data/site';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import type { IconName } from '../pixel/icons';

const ROLES: [IconName, string, string][] = [
  ['code', 'Programmers', 'Write gameplay, tools and systems, whatever language you know.'],
  ['design', 'Designers', 'Shape mechanics, levels and the way a game feels.'],
  ['art', 'Artists', 'Draw, model and texture the look of whole worlds.'],
  ['animation', 'Animators', 'Bring characters and effects to life.'],
  ['music', 'Musicians', 'Compose scores and craft sound effects.'],
  ['narrative', 'Writers', 'Build worlds, characters and stories.'],
];

export default function Join() {
  useDocumentTitle('Join Us');
  return (
    <div className="section-page">
      <PlaceHeader id="join" title="Join Us" intro="No experience required. Every Princeton student is welcome." />

      <section className="box peek" aria-labelledby="who">
        <h2 id="who">All experience levels, all disciplines</h2>
        <p className="lede">Whether you've shipped games before or have never opened an engine, there's a place for you on a project team. Many members do more than one thing.</p>
        <ul className="areas">
          {ROLES.map(([ic, name, text]) => (
            <li key={name}><Icon name={ic} scale={3} /><span><strong>{name}</strong>{text}</span></li>
          ))}
        </ul>
      </section>

      <section className="box peek" aria-labelledby="how">
        <h2 id="how">How to get involved</h2>
        <ol className="steps steps--wide">
          <li>
            <span className="steps__n" aria-hidden="true">1</span>
            <strong>Fill out the interest form</strong>
            <span>Tell us what you'd like to make and learn.</span>
            <SmartLink className="pbtn pbtn--small pbtn--green" href={site.links.interestForm} pendingLabel="Form link pending">Interest form</SmartLink>
          </li>
          <li>
            <span className="steps__n" aria-hidden="true">2</span>
            <strong>Join the community</strong>
            <span>Teams coordinate, share progress and announce events on Discord.</span>
            <SmartLink className="pbtn pbtn--small" href={site.links.discord} pendingLabel="Invite pending">Discord</SmartLink>
          </li>
          <li>
            <span className="steps__n" aria-hidden="true">3</span>
            <strong>Come to a meeting</strong>
            <span>Meet the teams, find a project, or pitch your own.</span>
            <Link className="pbtn pbtn--small" to="/events">See events</Link>
          </li>
        </ol>
      </section>

      <p className="box small-note peek">Questions first? <Link to="/contact">Get in touch</Link>.</p>
    </div>
  );
}
