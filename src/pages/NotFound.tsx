import { Link } from 'react-router-dom';
import { Sprite } from '../components/Sprite';
import { seal } from '../pixel/characters';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export default function NotFound() {
  useDocumentTitle('Page not found');
  return (
    <section className="box lost">
      <Sprite src={seal('blink')} scale={5} />
      <h1>This page isn't on the map</h1>
      <p>It may have moved, or never existed.</p>
      <Link to="/" className="pbtn pbtn--blue">Back to the map</Link>
    </section>
  );
}
