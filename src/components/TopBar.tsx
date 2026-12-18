import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useGame, type Weather } from '../game/GameContext';
import { LogoMark } from './Logo';
import { Icon } from './Sprite';
import { SECTIONS } from './nav';

const NEXT: Record<Weather, Weather> = { rain: 'day', day: 'night', night: 'rain' };
const LABEL: Record<Weather, string> = { rain: 'Rain', day: 'Clear', night: 'Night' };

/** Small, quiet navigation that is always available. */
export function TopBar() {
  const { settings, set } = useGame();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);

  const controls = (
    <div className="controls" role="group" aria-label="Display settings">
      <button className="ctl" onClick={() => set('weather', NEXT[settings.weather])} aria-label={`Weather: ${LABEL[settings.weather]}. Change weather.`} title={`Weather: ${LABEL[settings.weather]}`}>
        <Icon name={settings.weather === 'day' ? 'sun' : settings.weather === 'night' ? 'moon' : 'rain'} scale={2} />
        <span className="ctl__text">{LABEL[settings.weather]}</span>
      </button>
      <button className="ctl" aria-pressed={settings.sound} onClick={() => set('sound', !settings.sound)} title={settings.sound ? 'Sound on' : 'Sound off'}>
        <Icon name={settings.sound ? 'soundOn' : 'soundOff'} scale={2} />
        <span className="ctl__text">{settings.sound ? 'Sound on' : 'Sound off'}</span>
      </button>
      <button className="ctl" aria-pressed={settings.reducedMotion} onClick={() => set('reducedMotion', !settings.reducedMotion)} title={settings.reducedMotion ? 'Motion reduced' : 'Reduce motion'}>
        <Icon name="snail" scale={2} />
        <span className="ctl__text">{settings.reducedMotion ? 'Still' : 'Motion'}</span>
      </button>
    </div>
  );

  return (
    <header className="topbar">
      <div className="topbar__inner">
        <Link to="/" className="brand" aria-label="Caspian Games, home map">
          <span className="brand__mark"><LogoMark size={36} /></span>
          <span className="brand__name">Caspian Games</span>
        </Link>
        <nav className="topnav" aria-label="Sections">
          <NavLink to="/" end className="topnav__map">Map</NavLink>
          {SECTIONS.map((s) => <NavLink key={s.id} to={s.path}>{s.name}</NavLink>)}
        </nav>
        <div className="topbar__controls">{controls}</div>
        <button className="menu-btn" aria-expanded={open} aria-controls="menu" onClick={() => setOpen((o) => !o)}>
          {open ? 'Close' : 'Menu'}
        </button>
      </div>
      <div id="menu" className="menu" hidden={!open}>
        <nav aria-label="Sections (menu)">
          <NavLink to="/" end>Map</NavLink>
          {SECTIONS.map((s) => <NavLink key={s.id} to={s.path}>{s.name}</NavLink>)}
        </nav>
        {controls}
      </div>
    </header>
  );
}
