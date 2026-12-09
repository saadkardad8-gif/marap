import { lazy, Suspense } from 'react';
import { Link, NavLink, Route, Routes } from 'react-router-dom';
import { LayoutDashboard, Users, Mic2, Gamepad2, HelpCircle, Zap, ShieldAlert, ArrowLeft } from 'lucide-react';
import { Logo } from '../../components/Brand.jsx';
import { PageLoader } from '../../components/ui.jsx';
import { useAuth } from '../../lib/auth.jsx';
import { useDocumentMeta } from '../../lib/hooks.js';

const Dashboard = lazy(() => import('./Dashboard.jsx'));
const UsersPage = lazy(() => import('./Users.jsx'));
const ArtistsPage = lazy(() => import('./Artists.jsx'));
const GamesPage = lazy(() => import('./Games.jsx'));
const QuestionsPage = lazy(() => import('./Questions.jsx'));
const ChallengesPage = lazy(() => import('./Challenges.jsx'));
const Moderation = lazy(() => import('./Moderation.jsx'));

const nav = [
  ['', 'Dashboard', LayoutDashboard], ['users', 'Users', Users], ['artists', 'Artists', Mic2], ['games', 'Games', Gamepad2],
  ['questions', 'Questions', HelpCircle], ['challenges', 'Challenges', Zap], ['moderation', 'Moderation', ShieldAlert],
];

export default function Admin() {
  const { user } = useAuth();
  useDocumentMeta('Admin');
  return (
    <div className="flex min-h-screen flex-col lg:flex-row" dir="ltr">
      <aside className="border-b border-white/5 bg-coal lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-e">
        <div className="flex items-center justify-between p-5 lg:block">
          <Link to="/" className="pt-2"><Logo /></Link>
          <p className="text-[10px] font-extrabold uppercase tracking-[.3em] text-gold lg:mt-2">Admin panel</p>
        </div>
        <nav className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:pb-0">
          {nav.map(([to, label, I]) => (
            <NavLink key={to} to={`/admin${to && `/${to}`}`} end={to === ''} className={({ isActive }) => `flex items-center gap-3 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-bold transition ${isActive ? 'bg-blood text-white' : 'text-mute hover:bg-white/5 hover:text-white'}`}>
              <I size={17} />{label}
            </NavLink>
          ))}
        </nav>
        <div className="hidden p-5 lg:absolute lg:bottom-0 lg:block lg:w-64">
          <p className="truncate text-xs text-mute">Signed in as <span className="font-bold text-white">{user?.username}</span></p>
          <Link to="/" className="mt-2 inline-flex items-center gap-1 text-sm font-bold text-gold hover:underline"><ArrowLeft size={14} />Back to site</Link>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-4 sm:p-8">
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route index element={<Dashboard />} />
            <Route path="users" element={<UsersPage />} />
            <Route path="artists" element={<ArtistsPage />} />
            <Route path="games" element={<GamesPage />} />
            <Route path="questions" element={<QuestionsPage />} />
            <Route path="challenges" element={<ChallengesPage />} />
            <Route path="moderation" element={<Moderation />} />
            <Route path="*" element={<p className="text-mute">Unknown admin page. <Link to="/admin" className="text-gold">Go to dashboard</Link></p>} />
          </Routes>
        </Suspense>
      </main>
    </div>
  );
}
