import { Link } from 'react-router-dom';
import { TownMap } from '../components/TownMap';
import { SECTIONS } from '../components/nav';
import { LogoLockup } from '../components/Logo';
import { Pending } from '../components/Pending';
import { Sprite } from '../components/Sprite';
import { projects, statusLabels } from '../data/projects';
import { site } from '../data/site';
import { cabinetScreen } from '../pixel/scenes';
import { asset } from '../lib/dates';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export default function Home() {
  useDocumentTitle('');
  const featured = projects.filter((p) => p.featured).slice(0, 3);
  const award = projects.find((p) => p.award);

  return (
    <div className="home">
      <div className="home__head">
        <h1>Caspian Games</h1>
        <p className="home__tagline">{site.tagline}</p>
        <p className="home__hint">A rainy afternoon on campus. Pick a place to visit it.</p>
      </div>

      <TownMap />

      <section className="box welcome peek" aria-labelledby="welcome">
        <div className="welcome__logo"><LogoLockup width={220} /></div>
        <div>
          <h2 id="welcome">Welcome</h2>
          <p className="lede">
            Caspian Games is a student-led video game development club at {site.university}. We bring together people
            interested in game design, programming, digital art, music and storytelling to make games together, and
            anyone can join.
          </p>
          <div className="btn-row">
            <Link to="/projects" className="pbtn pbtn--blue">See our projects</Link>
            <Link to="/join" className="pbtn pbtn--green">Join the club</Link>
          </div>
        </div>
      </section>

      <nav className="box quicklinks peek" aria-labelledby="ql">
        <h2 id="ql">Everything on the map</h2>
        <ul>
          {SECTIONS.map((s) => (
            <li key={s.id}>
              <Link to={s.path} state={{ from: s.id }}>
                <strong>{s.name}</strong>
                <span>{s.blurb}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <section aria-labelledby="recent" className="recent">
        <h2 id="recent" className="section-title">Recent projects</h2>
        <ul className="cards">
          {featured.map((p) => (
            <li key={p.id} className="peek">
              <Link to="/projects" state={{ open: p.id }} className="card">
                <span className="card__screen">
                  {p.cover ? <img src={asset(p.cover)} alt="" /> : <Sprite src={cabinetScreen(p.id)} scale={3} />}
                </span>
                <span className="card__title">{p.title}</span>
                <span className="card__meta">{statusLabels[p.status]}</span>
                {p.placeholder && <Pending>Placeholder</Pending>}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {award?.award && (
        <section className="box note-callout peek" aria-labelledby="award">
          <p className="eyebrow">Recognition</p>
          <h2 id="award">{award.award.label} in a Unity game jam</h2>
          <p>Our Unity game jam entry placed in the top 8% of submissions. {award.placeholder && <Pending>Jam name &amp; entry title needed</Pending>}</p>
        </section>
      )}
    </div>
  );
}
