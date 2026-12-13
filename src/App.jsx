import { useRoute, go } from './lib/router';
import Home from './screens/Home';
import Practise from './screens/Practise';
import Words from './screens/Words';
import AddWord from './screens/AddWord';
import Me from './screens/Me';
import Flashcards from './screens/Flashcards';
import Match from './screens/Match';
import GapFill from './screens/GapFill';
import ReadingList from './screens/ReadingList';
import Reading from './screens/Reading';
import ListeningHub from './screens/ListeningHub';
import Dictation from './screens/Dictation';
import Notes from './screens/Notes';
import Paraphrase from './screens/Paraphrase';
import ParaQuiz from './screens/ParaQuiz';
import ImportCSV from './screens/ImportCSV';
import Notebook from './screens/Notebook';
import Quiz from './screens/Quiz';
import Upgrade from './screens/Upgrade';
import WritingList from './screens/WritingList';
import Task1 from './screens/Task1';
import Task2 from './screens/Task2';
import SpeakingList from './screens/SpeakingList';
import Speaking from './screens/Speaking';
import Guide from './screens/Guide';
import Coach from './screens/Coach';
import Linking, { LinkingQuiz } from './screens/Linking';

const ic = (d) => <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{d}</svg>;
const TABS = [
  { path: '/', label: 'Today', icon: ic(<><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4" /></>) },
  { path: '/practise', label: 'Practise', icon: ic(<path d="M7 4l12 8-12 8z" />) },
  { path: '/words', label: 'Words', icon: ic(<><rect x="4" y="3" width="13" height="16" rx="2" /><path d="M8 21h11V7" /></>) },
  { path: '/me', label: 'Progress', icon: ic(<><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>) },
];

export default function App() {
  const { path, query } = useRoute();
  const inGame = path.startsWith('/play') || (path === '/coach' && !!query.u);

  let screen;
  switch (path) {
    case '/practise': screen = <Practise />; break;
    case '/words': screen = <Words />; break;
    case '/words/add': screen = <AddWord id={query.id} />; break;
    case '/words/import': screen = <ImportCSV />; break;
    case '/notebook': screen = <Notebook />; break;
    case '/writing1': screen = <WritingList key="1" task={1} />; break;
    case '/writing2': screen = <WritingList key="2" task={2} />; break;
    case '/speaking': screen = <SpeakingList />; break;
    case '/linking': screen = <Linking />; break;
    case '/coach': screen = <Coach key={`${query.u}-${query.r}`} unitId={query.u} />; break;
    case '/play/linking': screen = <LinkingQuiz key={JSON.stringify(query)} />; break;
    case '/guide': screen = <Guide key={`${query.t}-${query.l}`} task={query.t || '1'} lesson={query.l} />; break;
    case '/play/quiz': screen = <Quiz key={JSON.stringify(query)} type={query.type} />; break;
    case '/play/upgrade': screen = <Upgrade key={JSON.stringify(query)} />; break;
    case '/play/task1': screen = <Task1 key={query.id} id={query.id} />; break;
    case '/play/task2': screen = <Task2 key={query.id} id={query.id} />; break;
    case '/play/speaking': screen = <Speaking key={query.id} id={query.id} />; break;
    case '/reading': screen = <ReadingList />; break;
    case '/listening': screen = <ListeningHub />; break;
    case '/paraphrase': screen = <Paraphrase />; break;
    case '/play/reading': screen = <Reading key={query.id} id={query.id} />; break;
    case '/play/dictation': screen = <Dictation key={JSON.stringify(query)} mode={query.mode || 'word'} />; break;
    case '/play/notes': screen = <Notes key={query.id} id={query.id} />; break;
    case '/play/para': screen = <ParaQuiz key={JSON.stringify(query)} />; break;
    case '/me': screen = <Me />; break;
    case '/play/flash': screen = <Flashcards key={JSON.stringify(query)} mode={query.mode || 'quest'} set={query.set} />; break;
    case '/play/match': screen = <Match key={JSON.stringify(query)} mode={query.mode || 'syn'} />; break;
    case '/play/gap': screen = <GapFill key={JSON.stringify(query)} mode={query.mode} />; break;
    default: screen = <Home />;
  }

  return (
    <div className={`app ${inGame ? 'in-game' : ''}`}>
      <main className="main">{screen}</main>
      {!inGame && (
        <nav className="tabbar" aria-label="Main">
          {TABS.map((t) => {
            const active = t.path === '/' ? path === '/' : t.path === '/words' ? path.startsWith('/words') || path === '/notebook' : t.path === '/practise' ? ['/practise', '/reading', '/listening', '/paraphrase', '/writing1', '/writing2', '/speaking', '/guide', '/linking', '/coach'].includes(path) : path.startsWith(t.path);
            return (
              <button key={t.path} className={`tab ${active ? 'active' : ''}`} onClick={() => go(t.path)} aria-current={active ? 'page' : undefined}>
                <span className="tab-icon" aria-hidden>{t.icon}</span>
                <span>{t.label}</span>
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
}
