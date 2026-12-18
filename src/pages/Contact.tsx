import { useState, type FormEvent } from 'react';
import { PlaceHeader } from '../components/PlaceHeader';
import { SmartLink } from '../components/SmartLink';
import { Pending } from '../components/Pending';
import { site, linkLabels, type SiteLinkKey } from '../data/site';
import { useGame } from '../game/GameContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const LINKS: { key: SiteLinkKey; note: string }[] = [
  { key: 'discord', note: 'Day-to-day chat and announcements' },
  { key: 'instagram', note: 'Screenshots and event photos' },
  { key: 'github', note: 'Source code for our projects' },
  { key: 'itch', note: 'Play our released games' },
  { key: 'linkedin', note: 'Updates for partners and alumni' },
];
const TOPICS = ['General question', 'Joining the club', 'Collaboration or sponsorship', 'Press or showcase', 'Something else'];
type Status = { kind: 'idle' | 'sending' | 'sent' | 'error' | 'info'; msg?: string };

export default function Contact() {
  useDocumentTitle('Contact');
  const { sfx } = useGame();
  const [status, setStatus] = useState<Status>({ kind: 'idle' });

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.checkValidity()) { form.reportValidity(); return; }
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
    if (site.contactFormEndpoint) {
      setStatus({ kind: 'sending', msg: 'Sending…' });
      try {
        const res = await fetch(site.contactFormEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) });
        if (!res.ok) throw new Error(String(res.status));
        form.reset();
        sfx('coin');
        setStatus({ kind: 'sent', msg: 'Thanks! Your message is on its way.' });
      } catch {
        setStatus({ kind: 'error', msg: 'Something went wrong. Please try again, or email us directly.' });
      }
      return;
    }
    if (site.email) {
      const subject = `[${data.topic}] Message from ${data.name}`;
      const body = `${data.message}\n\n— ${data.name}\n${data.email}`;
      window.location.href = `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      setStatus({ kind: 'info', msg: 'Your email app should open with the message ready to send.' });
      return;
    }
    setStatus({ kind: 'error', msg: 'The club email hasn’t been added to the site yet (src/data/site.ts), so this form can’t send messages.' });
  }

  return (
    <div className="section-page">
      <PlaceHeader id="contact" title="Contact" intro="Questions, collaborations, or just want to say hello?" />
      <div className="contact">
        <form className="box letter peek" onSubmit={onSubmit} noValidate aria-labelledby="form-title">
          <h2 id="form-title">Send a message</h2>
          <div className="field"><label htmlFor="c-name">Name</label><input id="c-name" name="name" autoComplete="name" required /></div>
          <div className="field"><label htmlFor="c-email">Email</label><input id="c-email" name="email" type="email" autoComplete="email" required /></div>
          <div className="field"><label htmlFor="c-topic">Topic</label><select id="c-topic" name="topic" defaultValue={TOPICS[0]}>{TOPICS.map((t) => <option key={t}>{t}</option>)}</select></div>
          <div className="field"><label htmlFor="c-msg">Message</label><textarea id="c-msg" name="message" rows={6} required minLength={10} /></div>
          <button className="pbtn pbtn--blue" type="submit" disabled={status.kind === 'sending'}>Send</button>
          <p className={`form-status form-status--${status.kind}`} role="status">{status.msg}</p>
          {!site.email && !site.contactFormEndpoint && <Pending>Set email or form endpoint in site.ts</Pending>}
        </form>
        <aside className="box peek" aria-labelledby="elsewhere">
          <h2 id="elsewhere">Elsewhere</h2>
          <div className="email-line">
            <span className="eyebrow">Email</span>
            {site.email ? <a href={`mailto:${site.email}`}>{site.email}</a> : <span>Coming soon <Pending>Club email needed</Pending></span>}
          </div>
          <ul className="linklist">
            {LINKS.map((l) => (
              <li key={l.key}>
                <SmartLink href={site.links[l.key]}><strong>{linkLabels[l.key]}</strong></SmartLink>
                <span>{l.note}</span>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}
