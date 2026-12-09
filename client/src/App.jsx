import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import { PageLoader } from './components/ui.jsx';
import { GuestOnly, RequireAuth } from './components/Guards.jsx';

const Games = lazy(() => import('./pages/Games.jsx'));
const Play = lazy(() => import('./pages/Play.jsx'));
const Artists = lazy(() => import('./pages/Artists.jsx'));
const ArtistDetail = lazy(() => import('./pages/ArtistDetail.jsx'));
const Leaderboard = lazy(() => import('./pages/Leaderboard.jsx'));
const Community = lazy(() => import('./pages/Community.jsx'));
const Profile = lazy(() => import('./pages/Profile.jsx'));
const Settings = lazy(() => import('./pages/Settings.jsx'));
const Auth = lazy(() => import('./pages/Auth.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));
const Admin = lazy(() => import('./pages/admin/Admin.jsx'));

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/admin/*" element={<RequireAuth admin><Admin /></RequireAuth>} />
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="games" element={<Games />} />
          <Route path="play/:slug" element={<Play mode="normal" />} />
          <Route path="daily" element={<Play mode="daily" />} />
          <Route path="challenge/:id" element={<Play mode="challenge" />} />
          <Route path="artists" element={<Artists />} />
          <Route path="artists/:slug" element={<ArtistDetail />} />
          <Route path="leaderboard" element={<Leaderboard />} />
          <Route path="community" element={<Community />} />
          <Route path="u/:username" element={<Profile />} />
          <Route path="settings" element={<RequireAuth><Settings /></RequireAuth>} />
          <Route path="login" element={<GuestOnly><Auth mode="login" /></GuestOnly>} />
          <Route path="register" element={<GuestOnly><Auth mode="register" /></GuestOnly>} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
