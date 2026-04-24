import { BrowserRouter, NavLink, Navigate, Route, Routes } from 'react-router-dom';
import Capture from './routes/Capture';
import Detail from './routes/Detail';
import Gallery from './routes/Gallery';
import Settings from './routes/Settings';

export default function App() {
  return (
    <BrowserRouter>
      <div className="app-shell">
        <main className="app-main">
          <Routes>
            <Route path="/" element={<Capture />} />
            <Route path="/gallery" element={<Gallery />} />
            <Route path="/capture/:id" element={<Detail />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <nav className="tabbar" aria-label="Primary navigation">
          <NavLink to="/" end>Capture</NavLink>
          <NavLink to="/gallery">Gallery</NavLink>
          <NavLink to="/settings">Settings</NavLink>
        </nav>
      </div>
    </BrowserRouter>
  );
}
