import { useEffect, useRef } from 'react';
import type { Project } from '../data/types';
import { statusLabels } from '../data/projects';
import { cabinetScreen } from '../pixel/scenes';
import { asset } from '../lib/dates';
import { Sprite } from './Sprite';
import { Pending } from './Pending';

const LINKS = [['play', 'Play now'], ['trailer', 'Watch trailer'], ['itch', 'itch.io page'], ['github', 'Source code']] as const;

export function ProjectDialog({ project, onClose }: { project: Project | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (project && !d.open) d.showModal();
    if (!project && d.open) d.close();
  }, [project]);
  const links = project ? LINKS.filter(([k]) => project.links?.[k]) : [];
  return (
    <dialog ref={ref} className="crt" aria-labelledby="crt-title" onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      {project && (
        <div className="crt__body">
          <div className="crt__top">
            <span className="crt__status">{statusLabels[project.status]}{project.period ? ` · ${project.period}` : ''}</span>
            <button className="xbtn" onClick={onClose} aria-label="Close project">×</button>
          </div>
          <div className="crt__grid">
            <div className="crt__screen">
              {project.cover ? <img src={asset(project.cover)} alt={project.coverAlt ?? ''} /> : <Sprite src={cabinetScreen(project.id)} scale={5} />}
              <span className="crt__blink" aria-hidden="true">PRESS START</span>
            </div>
            <div className="crt__info">
              <h2 id="crt-title" className="title-l">{project.title}</h2>
              {project.award && <p className="crt__award">★ {project.award.label} · {project.award.event}</p>}
              <p>{project.description}</p>
              <dl className="crt__facts">
                <div><dt>Tools</dt><dd>{project.tools.join(', ')}</dd></div>
                <div><dt>Team</dt><dd>{project.team.length ? project.team.join(', ') : <Pending>Team names needed</Pending>}</dd></div>
              </dl>
              <div className="btn-row">
                {links.length ? links.map(([k, label]) => {
                  const href = project.links![k]!;
                  const ext = /^https?:/.test(href);
                  return <a key={k} className={`pbtn ${k === 'play' ? 'pbtn--green' : ''}`} href={ext ? href : asset(href)} {...(ext ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{label}</a>;
                }) : <p className="muted">Builds, trailers and source links appear here once added.</p>}
              </div>
              {project.placeholder && <Pending>Placeholder project. Edit src/data/projects.ts</Pending>}
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
