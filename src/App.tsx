import { HashRouter, Route, Routes } from 'react-router-dom';
import { GameProvider } from './game/GameContext';
import { Layout } from './components/Layout';
import Home from './pages/Home';
import About from './pages/About';
import Officers from './pages/Officers';
import Projects from './pages/Projects';
import Events from './pages/Events';
import Join from './pages/Join';
import Contact from './pages/Contact';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <GameProvider>
      <HashRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="about" element={<About />} />
            <Route path="officers" element={<Officers />} />
            <Route path="projects" element={<Projects />} />
            <Route path="events" element={<Events />} />
            <Route path="join" element={<Join />} />
            <Route path="contact" element={<Contact />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </HashRouter>
    </GameProvider>
  );
}
