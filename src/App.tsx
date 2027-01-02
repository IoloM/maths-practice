import { useRoute, href } from './router';
import { Home } from './pages/Home';
import { Topics } from './pages/Topics';
import { ChapterPage } from './pages/Chapter';
import { lazy, Suspense, useEffect } from 'react';
import { Loading } from './components/bits';

// heavier pages (marking engine, maths input, charts) load on demand; the service worker precaches them all
import { MovedBanner } from './components/MovedBanner';
import { onOldSite } from './lib/move';
const Practice = lazy(() => import('./pages/Practice').then((m) => ({ default: m.Practice })));
const QuestionPage = lazy(() => import('./pages/QuestionPage').then((m) => ({ default: m.QuestionPage })));
const Progress = lazy(() => import('./pages/Progress').then((m) => ({ default: m.Progress })));
const Settings = lazy(() => import('./pages/Settings').then((m) => ({ default: m.Settings })));
const Exams = lazy(() => import('./pages/Exams').then((m) => ({ default: m.Exams })));
const SetRunner = lazy(() => import('./pages/SetRunner').then((m) => ({ default: m.SetRunner })));
const ImportSet = lazy(() => import('./pages/SetRunner').then((m) => ({ default: m.ImportSet })));
const Review = lazy(() => import('./pages/Review').then((m) => ({ default: m.Review })));
const Mistakes = lazy(() => import('./pages/Mistakes').then((m) => ({ default: m.Mistakes })));
const SitPaper = lazy(() => import('./pages/SitPaper').then((m) => ({ default: m.SitPaper })));
const DataSet = lazy(() => import('./pages/DataSet').then((m) => ({ default: m.DataSet })));
const Booklet = lazy(() => import('./pages/Booklet').then((m) => ({ default: m.Booklet })));
const Graphs = lazy(() => import('./pages/Graphs').then((m) => ({ default: m.Graphs })));
const Learn = lazy(() => import('./pages/Learn').then((m) => ({ default: m.Learn })));
const LearnTopic = lazy(() => import('./pages/Learn').then((m) => ({ default: m.LearnTopic })));
const Checkin = lazy(() => import('./pages/Checkin').then((m) => ({ default: m.Checkin })));
const Summary = lazy(() => import('./pages/Summary').then((m) => ({ default: m.Summary })));
const Confidence = lazy(() => import('./pages/Confidence').then((m) => ({ default: m.Confidence })));
const Report = lazy(() => import('./pages/Report').then((m) => ({ default: m.Report })));
const Saved = lazy(() => import('./pages/Saved').then((m) => ({ default: m.Saved })));
const Speed = lazy(() => import('./pages/Speed').then((m) => ({ default: m.Speed })));
const WorkThrough = lazy(() => import('./pages/WorkThrough').then((m) => ({ default: m.WorkThrough })));
const Stretch = lazy(() => import('./pages/Stretch').then((m) => ({ default: m.Stretch })));
const Move = lazy(() => import('./pages/Move').then((m) => ({ default: m.Move })));
const Reference = lazy(() => import('./pages/Reference').then((m) => ({ default: m.Reference })));
const Flashcards = lazy(() => import('./pages/Flashcards').then((m) => ({ default: m.Flashcards })));
const Account = lazy(() => import('./pages/Logins').then((m) => ({ default: m.Account })));
const ManageLogins = lazy(() => import('./pages/Logins').then((m) => ({ default: m.ManageLogins })));
const Join = lazy(() => import('./pages/Logins').then((m) => ({ default: m.Join })));
const SignInScreen = lazy(() => import('./pages/Logins').then((m) => ({ default: m.SignInScreen })));
const CloudAccount = lazy(() => import('./pages/CloudLogins').then((m) => ({ default: m.CloudAccount })));
const CloudManage = lazy(() => import('./pages/CloudLogins').then((m) => ({ default: m.CloudManage })));
const CloudSignIn = lazy(() => import('./pages/CloudLogins').then((m) => ({ default: m.CloudSignIn })));
const ChoosePasswordScreen = lazy(() => import('./pages/CloudLogins').then((m) => ({ default: m.ChoosePasswordScreen })));
const InviteJoin = lazy(() => import('./pages/CloudLogins').then((m) => ({ default: m.InviteJoin })));
const Welcome = lazy(() => import('./pages/CloudLogins').then((m) => ({ default: m.Welcome })));
const Group = lazy(() => import('./pages/Group').then((m) => ({ default: m.Group })));
const PrintSet = lazy(() => import('./pages/PrintSet').then((m) => ({ default: m.PrintSet })));
const PastPapers = lazy(() => import('./pages/PastPapers').then((m) => ({ default: m.PastPapers })));
const Problems = lazy(() => import('./pages/Problems').then((m) => ({ default: m.Problems })));
import { InstallBanner } from './components/Install';
import { UpdateBanner } from './components/UpdateBanner';
import { Icon } from './components/Icon';
import { ErrorBox } from './components/bits';
import { NAV } from './nav';
import { SearchButton } from './components/SearchButton';
import { BadgeToast } from './components/BadgeToast';
import { DueSoon } from './components/DueSoon';
import { ReplyNote } from './components/ReplyNote';
import { refreshReplies, sendWaiting } from './lib/problems';
import { ErrorBoundary } from './components/ErrorBoundary';
import { cloudMode, currentLogin, isGuest, needsSignIn } from './lib/logins';

function Page({ path, parts, query }: ReturnType<typeof useRoute>) {
  switch (parts[0]) {
    case undefined:
      return <Home />;
    case 'topics':
      return <Topics key={query.get('view') ?? ''} initial={query.get('view')} />;
    case 'chapter':
      return <ChapterPage key={parts[1]} chapter={parts[1]} />;
    case 'practice':
      return <Practice key={query.toString()} query={query} />;
    case 'q':
      return <QuestionPage id={parts[1]} seed={Number(parts[2])} />;
    case 'progress':
      return <Progress />;
    case 'exams':
      return <Exams />;
    case 'set':
      return parts[1] === 'import' ? <ImportSet code={query.get('c') ?? ''} beat={query.get('beat') ?? undefined} by={query.get('by') ?? undefined} /> : <SetRunner key={parts[1]} id={parts[1]} />;
    case 'review':
      return <Review />;
    case 'mistakes':
      return <Mistakes />;
    case 'reference':
      return <Reference key={query.get('tab') ?? ''} tab={query.get('tab') ?? undefined} />;
    case 'flashcards':
      return <Flashcards />;
    case 'past-papers':
      return <PastPapers key={query.toString()} open={query.get('p') ?? undefined} mark={query.get('mark') === '1'} />;
    case 'data':
      return <DataSet />;
    case 'booklet':
      return <Booklet parts={parts.slice(1)} query={query} />;
    case 'graphs':
      return <Graphs />;
    case 'saved':
      return <Saved />;
    case 'stretch':
      return <Stretch />;
    case 'move':
      return <Move />;
    case 'all':
      return <WorkThrough query={query} />;
    case 'speed':
      return <Speed key={query.toString()} query={query} />;
    case 'report':
      return <Report key={parts[1]} who={parts[1] ?? 'all'} />;
    case 'confidence':
      return <Confidence />;
    case 'summary':
      return <Summary />;
    case 'checkin':
      return <Checkin key={parts[1]} chapter={parts[1]} />;
    case 'learn':
      return parts[1] ? <LearnTopic key={parts[1]} chapter={parts[1]} /> : <Learn />;
    case 'sit':
      return <SitPaper key={parts[1]} paperId={parts[1]} />;
    case 'settings':
      return <Settings query={query} />;
    case 'print':
      return <PrintSet key={parts[1]} id={parts[1]} />;
    case 'account':
      return cloudMode ? <CloudAccount /> : <Account />;
    case 'logins':
      return cloudMode ? <CloudManage /> : <ManageLogins />;
    case 'group':
      return <Group />;
    case 'welcome':
      return <Welcome />;
    case 'invite':
      return cloudMode ? <InviteJoin code={parts[1] ?? ''} /> : <ErrorBox>Invite links work once online logins are set up.</ErrorBox>;
    case 'join':
      return <Join code={query.get('c') ?? ''} />;
    case 'problems':
      return <Problems query={query} />;
    default:
      return (
        <ErrorBox>
          Page not found: {path}. <a href="#/">Go home</a>
        </ErrorBox>
      );
  }
}

export default function App() {
  const route = useRoute();
  // problem reports: send any made offline, and fetch the answers (at most hourly)
  useEffect(() => {
    const go = () => void sendWaiting().then(() => refreshReplies());
    go();
    window.addEventListener('online', go);
    return () => window.removeEventListener('online', go);
  }, []);
  // logins are set up on this device but nobody is signed in: only the sign-in screen (or a setup link);
  // signed in when an admin reset the password: choose a new one first
  const me = currentLogin();
  const mustChoose = cloudMode && !!me?.mustChange;
  const locked = (needsSignIn() && !['join', 'invite', 'move'].includes(route.parts[0])) || mustChoose;
  const lockScreen = mustChoose ? <ChoosePasswordScreen /> : cloudMode ? <CloudSignIn screen /> : <SignInScreen />;
  const active = (p: string) => (p === '/' ? route.path === '/' || route.parts[0] === 'practice' || route.parts[0] === 'all' || route.parts[0] === 'q' : route.path.startsWith(p) || (p === '/topics' && (route.parts[0] === 'chapter' || route.parts[0] === 'booklet')) || (p === '/exams' && (route.parts[0] === 'set' || route.parts[0] === 'print')) || (p === '/settings' && ['account', 'logins', 'join', 'group', 'report', 'problems'].includes(route.parts[0])) || (p === '/reference' && (route.parts[0] === 'flashcards' || route.parts[0] === 'data' || route.parts[0] === 'graphs')) || (p === '/review' && (route.parts[0] === 'mistakes' || route.parts[0] === 'saved')) || (p === '/progress' && (route.parts[0] === 'confidence' || route.parts[0] === 'summary')) || (p === '/learn' && route.parts[0] === 'checkin') || (p === '/exams' && (route.parts[0] === 'past-papers' || route.parts[0] === 'sit' || route.parts[0] === 'speed' || route.parts[0] === 'stretch')));
  return (
    <>
      <a className="skip-link" href="#main" onClick={(e) => (e.preventDefault(), document.getElementById('main')?.focus())}>
        Skip to content
      </a>
      <header className="app-header">
        <div className="app-header-inner">
          <a className="brand" href={href('/')}>
            <span className="brand-mark" aria-hidden="true">
              ∫
            </span>
            <span>Maths Practice</span>
          </a>
          {!locked && (
          <nav className="nav nav-desktop" aria-label="Main">
            {NAV.map((n) => (
              <a key={n.path} href={href(n.path)} aria-current={active(n.path) ? 'page' : undefined}>
                {n.label}
              </a>
            ))}
          </nav>
          )}
          {!locked && <SearchButton />}
          {me && (
            <a className="who-chip" href={href('/account')} aria-label={`Signed in as ${me.name}`} title="Your login">
              <span className="who-initial" aria-hidden="true">
                {me.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="who-name">{me.name}</span>
            </a>
          )}
          {!me && cloudMode && !locked && (
            <a className="who-chip" href={href('/account')}>
              Sign in
            </a>
          )}
        </div>
      </header>
      {cloudMode && !locked && <DueSoon />}
      {!locked && route.path === '/' && <ReplyNote />}
      {isGuest() && !locked && (
        <aside aria-label="Not signed in">
          <p className="guest-note" role="note">
            You’re not signed in, so nothing you do is saved. <a href={href('/account')}>Sign in</a> to keep your progress — what you do before signing in comes with you.
          </p>
        </aside>
      )}
      <UpdateBanner />
      {!locked && <BadgeToast />}
      <InstallBanner />
      <main className="app-main" id="main" tabIndex={-1}>
        {onOldSite() && <MovedBanner />}
        <ErrorBoundary key={route.path}>
          <Suspense fallback={<Loading />}>{locked ? lockScreen : <Page {...route} />}</Suspense>
        </ErrorBoundary>
      </main>
      {!locked && (
      <nav className="tabbar" aria-label="Main">
        {NAV.filter((n) => n.mobile).map((n) => (
          <a key={n.path} href={href(n.path)} aria-current={active(n.path) ? 'page' : undefined}>
            <Icon name={n.icon} />
            {n.label}
          </a>
        ))}
      </nav>
      )}
    </>
  );
}
