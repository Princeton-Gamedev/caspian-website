import { useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sky } from './Sky';
import { TopBar } from './TopBar';
import { Signpost } from './Signpost';
import { FishingGame } from './FishingGame';
import { Peeker } from './Peeker';

export function Layout() {
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const first = useRef(true);

  // On navigation: back to top, and move focus to the new page's heading.
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    const h1 = mainRef.current?.querySelector('h1');
    if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
  }, [pathname]);

  return (
    <>
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); mainRef.current?.focus(); }}>Skip to content</a>
      <Sky />
      <TopBar />
      <main id="main" ref={mainRef} tabIndex={-1} className="main">
        <div className="page" key={pathname}>
          <Outlet />
        </div>
      </main>
      <Signpost />
      <FishingGame />
      <Peeker />
    </>
  );
}
