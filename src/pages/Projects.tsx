import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { projects, statusLabels } from '../data/projects';
import type { Project, ProjectStatus } from '../data/types';
import { useGame } from '../game/GameContext';
import { PlaceHeader } from '../components/PlaceHeader';
import { ProjectDialog } from '../components/ProjectDialog';
import { Sprite } from '../components/Sprite';
import { Pending } from '../components/Pending';
import { cabinetScreen, fishingScreen } from '../pixel/scenes';
import { asset } from '../lib/dates';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

type Filter = 'all' | ProjectStatus;
const FILTERS: Filter[] = ['all', 'released', 'in-development', 'game-jam'];

export default function Projects() {
  useDocumentTitle('Projects');
  const { setFishing, sfx } = useGame();
  const loc = useLocation();
  const [filter, setFilter] = useState<Filter>('all');
  const [open, setOpen] = useState<Project | null>(null);
  const list = useMemo(() => (filter === 'all' ? projects : projects.filter((p) => p.status === filter)), [filter]);
  const award = projects.find((p) => p.award);

  useEffect(() => {
    const id = (loc.state as { open?: string } | null)?.open;
    if (id) setOpen(projects.find((p) => p.id === id) ?? null);
  }, [loc.state]);

  return (
    <div className="section-page">
      <PlaceHeader id="projects" title="Projects" intro="Completed games, works in progress and game jam entries." />

      {award?.award && (
        <button className="box award peek" onClick={() => setOpen(award)}>
          <span className="eyebrow">Recognition</span>
          <strong>{award.award.label} · {award.award.event}</strong>
          <span>Our Unity game jam entry placed in the top 8% of submissions.</span>
          {award.placeholder && <Pending>Jam name &amp; entry title needed</Pending>}
        </button>
      )}

      <div className="tabs" role="group" aria-label="Filter projects">
        {FILTERS.map((f) => (
          <button key={f} className="tab" aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {f === 'all' ? 'All' : statusLabels[f]} <span>{f === 'all' ? projects.length : projects.filter((p) => p.status === f).length}</span>
          </button>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">Showing {list.length} projects</p>

      <ul className="cards">
        {list.map((p) => (
          <li key={p.id} className="peek">
            <button className="card" onClick={() => setOpen(p)}>
              <span className="card__screen">
                {p.cover ? <img src={asset(p.cover)} alt="" /> : <Sprite src={cabinetScreen(p.id)} scale={3} />}
              </span>
              <span className="card__title">{p.title}</span>
              <span className="card__meta">{statusLabels[p.status]}{p.period ? ` · ${p.period}` : ''}</span>
              <span className="card__summary">{p.summary}</span>
              <span className="card__tools">{p.tools.join(' · ')}</span>
              {p.placeholder && <Pending>Placeholder</Pending>}
            </button>
          </li>
        ))}
      </ul>

      <section className="cabinet peek" aria-labelledby="cab">
        <div className="cabinet__marquee"><h2 id="cab">Caspian Catch</h2></div>
        <div className="cabinet__body">
          <button className="cabinet__screen" onClick={() => { setFishing(true); sfx('open'); }} aria-label="Play Caspian Catch, a small fishing game">
            <Sprite src={fishingScreen()} scale={4} />
            <span className="cabinet__press">Press start</span>
          </button>
          <div className="cabinet__text">
            <p>An arcade machine someone left at the end of the pier. Cast a line into the Caspian and see what bites.</p>
            <button className="pbtn pbtn--gold" onClick={() => { setFishing(true); sfx('open'); }}>Play</button>
          </div>
        </div>
      </section>

      <ProjectDialog project={open} onClose={() => setOpen(null)} />
    </div>
  );
}
