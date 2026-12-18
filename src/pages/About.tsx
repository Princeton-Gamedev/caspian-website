import { Link } from 'react-router-dom';
import { PlaceHeader } from '../components/PlaceHeader';
import { Pending } from '../components/Pending';
import { Icon } from '../components/Sprite';
import { site } from '../data/site';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import type { IconName } from '../pixel/icons';

const AREAS: [IconName, string, string][] = [
  ['code', 'Programming', 'Gameplay systems, tools, physics and AI.'],
  ['design', 'Game design', 'Mechanics, levels, balancing and game feel.'],
  ['art', 'Art', 'Illustration, 3D modelling, texturing and UI.'],
  ['animation', 'Animation', 'Characters and effects that bring a game to life.'],
  ['music', 'Music & sound', 'Scores, sound effects and adaptive audio.'],
  ['narrative', 'Narrative design', 'Worlds, characters, dialogue and story.'],
];
const STEPS = [
  ['Pitch', 'Anyone can pitch an idea: a hook, a mood, and what the game asks of the player.'],
  ['Form a team', 'Small teams form around the ideas people are most excited about, mixing skills.'],
  ['Prototype', 'Build the smallest playable version first, to find out quickly whether it is fun.'],
  ['Playtest', 'Other members play the build, and their feedback shapes the next version.'],
  ['Ship', 'Finished games get published and shown to the club and beyond.'],
];

export default function About() {
  useDocumentTitle('About Us');
  return (
    <div className="section-page">
      <PlaceHeader id="about" title="About Us" intro="A student-led game development club at Princeton University." />

      <section className="box mission peek" aria-labelledby="mission">
        <h2 id="mission">Our mission</h2>
        <p className="big-text">
          To give every Princeton student who is curious about games a place to make them, alongside people whose skills
          are different from their own.
        </p>
        <Pending>Draft copy. Review with officers</Pending>
      </section>

      <div className="two-col">
        <section className="box peek" aria-labelledby="history">
          <h2 id="history">History</h2>
          <dl className="facts">
            <div><dt>Founded</dt><dd>{site.founded ?? <Pending>Year needed</Pending>}</dd></div>
            <div><dt>Home</dt><dd>{site.university}</dd></div>
          </dl>
          <p>One of our teams placed in the top 8% of a Unity game jam.</p>
          <p className="muted"><Pending>Founding story needed</Pending> How the club started, who founded it, and milestones such as first releases, jams and showcases.</p>
        </section>
        <section className="box tint-sky peek" aria-labelledby="vision">
          <h2 id="vision">Vision</h2>
          <p className="big-text">A campus studio with the craft of an independent developer and the openness of a club, where first-time makers ship real games.</p>
          <Pending>Draft copy. Review with officers</Pending>
        </section>
      </div>

      <section className="box peek" aria-labelledby="approach">
        <h2 id="approach">An interdisciplinary club</h2>
        <p className="lede">A game is code, art, sound and story at once. Every project mixes disciplines, so members learn from each other and make decisions together.</p>
        <ul className="areas">
          {AREAS.map(([ic, name, text]) => (
            <li key={name}>
              <Icon name={ic} scale={3} />
              <span><strong>{name}</strong>{text}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="box peek" aria-labelledby="process">
        <div className="row-between">
          <h2 id="process">How a project comes together</h2>
          <Pending>Draft process. Adjust to how the club works</Pending>
        </div>
        <ol className="steps">
          {STEPS.map(([t, d], i) => (
            <li key={t}><span className="steps__n" aria-hidden="true">{i + 1}</span><strong>{t}</strong><span>{d}</span></li>
          ))}
        </ol>
        <div className="btn-row">
          <Link to="/join" className="pbtn pbtn--green">Join us</Link>
          <Link to="/officers" className="pbtn">Meet the officers</Link>
        </div>
      </section>
    </div>
  );
}
