import { Link } from 'react-router-dom';
import { site, linkLabels, type SiteLinkKey } from '../data/site';
import { SmartLink } from './SmartLink';
import { SECTIONS } from './nav';
import { Pending } from './Pending';

const community: SiteLinkKey[] = ['discord', 'instagram', 'github', 'itch', 'linkedin', 'youtube'];

export function Signpost() {
  return (
    <footer className="footer">
      <div className="footer__board">
        <div>
          <p className="footer__title">Caspian Games</p>
          <p className="footer__tag">{site.tagline} A student game development club at {site.university}.</p>
        </div>
        <nav aria-label="Footer">
          <h2>Sections</h2>
          <ul>
            <li><Link to="/">Map</Link></li>
            {SECTIONS.map((p) => <li key={p.id}><Link to={p.path}>{p.name}</Link></li>)}
          </ul>
        </nav>
        <div>
          <h2>Community</h2>
          <ul>{community.map((k) => <li key={k}><SmartLink href={site.links[k]}>{linkLabels[k]}</SmartLink></li>)}</ul>
        </div>
        <div>
          <h2>Email</h2>
          {site.email ? <a href={`mailto:${site.email}`}>{site.email}</a> : <p>Club email <Pending>Needs real info</Pending></p>}
          <p className="footer__fine">© {new Date().getFullYear()} {site.name}</p>
        </div>
      </div>
    </footer>
  );
}
