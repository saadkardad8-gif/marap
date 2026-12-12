import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { STATIC } from './config.js';
import Layout from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import { PageLoader } from './components/ui.jsx';
import { GuestOnly, RequireAuth } from './components/Guards.jsx';
import { AppUpdates } from './components/AppInstall.jsx';

const Games = lazy(() => import('./pages/Games.jsx'));
const Play = lazy(() => import('./pages/Play.jsx'));
const Artists = lazy(() => import('./pages/Artists.jsx'));
const ArtistDetail = lazy(() => import('./pages/ArtistDetail.jsx'));
const Leaderboard = lazy(() => import('./pages/Leaderboard.jsx'));
import { leaderboardEnabled } from './lib/leaderboard.js';
const Community = lazy(() => import('./pages/Community.jsx'));
const Profile = lazy(() => import('./pages/Profile.jsx'));
const Settings = lazy(() => import('./pages/Settings.jsx'));
const Auth = lazy(() => import('./pages/Auth.jsx'));
const GoogleLogin = lazy(() => import('./pages/GoogleLogin.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));
const Privacy = lazy(() => import('./pages/Legal.jsx').then((m) => ({ default: m.Privacy })));
const DataDeletion = lazy(() => import('./pages/Legal.jsx').then((m) => ({ default: m.DataDeletion })));
const Admin = lazy(() => import('./pages/admin/Admin.jsx'));
const SiteAdmin = lazy(() => import('./pages/admin/SiteAdmin.jsx'));
const Battle = lazy(() => import('./pages/games/Battle.jsx'));
const TierList = lazy(() => import('./pages/games/TierList.jsx'));
const Mystery = lazy(() => import('./pages/games/Mystery.jsx'));
const Arcade = lazy(() => import('./pages/games/Arcade.jsx'));
const MusicQuiz = lazy(() => import('./pages/games/MusicQuiz.jsx'));
const AlbumBattle = lazy(() => import('./pages/games/AlbumBattle.jsx'));
const Memory = lazy(() => import('./pages/games/Memory.jsx'));
const ImageReveal = lazy(() => import('./pages/games/ImageReveal.jsx'));

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <AppUpdates />
      <Routes>
        <Route path="/admin/*" element={STATIC ? <SiteAdmin /> : <RequireAuth admin><Admin /></RequireAuth>} />
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="games" element={<Games />} />
          <Route path="play/:slug" element={<Play mode="normal" />} />
          <Route path="daily" element={<Play mode="daily" />} />
          <Route path="challenge/:id" element={<Play mode="challenge" />} />
          <Route path="battle" element={<Battle />} />
          <Route path="tier-list" element={<TierList />} />
          <Route path="mystery" element={<Mystery />} />
          <Route path="arcade/:mode" element={<Arcade />} />
          <Route path="music/:mode" element={<MusicQuiz />} />
          <Route path="album-battle" element={<AlbumBattle />} />
          <Route path="ep-battle" element={<AlbumBattle key="ep" kind="ep" />} />
          <Route path="memory" element={<Memory />} />
          <Route path="image-reveal" element={<ImageReveal />} />
          <Route path="artists" element={<Artists />} />
          <Route path="artists/:slug" element={<ArtistDetail />} />
          <Route path="leaderboard" element={STATIC && !leaderboardEnabled ? <Navigate to="/" replace /> : <Leaderboard />} />
          <Route path="community" element={STATIC ? <Navigate to="/" replace /> : <Community />} />
          <Route path="u/:username" element={<Profile />} />
          <Route path="settings" element={<RequireAuth><Settings /></RequireAuth>} />
          <Route path="login" element={STATIC ? <GoogleLogin /> : <GuestOnly><Auth mode="login" /></GuestOnly>} />
          <Route path="register" element={STATIC ? <Navigate to="/" replace /> : <GuestOnly><Auth mode="register" /></GuestOnly>} />
          <Route path="privacy" element={<Privacy />} />
          <Route path="data-deletion" element={<DataDeletion />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
