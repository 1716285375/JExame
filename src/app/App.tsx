import { BookOpenCheck, CircleHelp, NotebookPen } from 'lucide-react';
import { Link, useRoute } from './router';
import { LibraryPage } from '../pages/LibraryPage';
import { ExamPage } from '../pages/ExamPage';
import { ResultPage } from '../pages/ResultPage';
import { WrongPage } from '../pages/WrongPage';
import { AboutPage } from '../pages/AboutPage';

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg width="26" height="26" viewBox="0 0 32 32" fill="none">
        <path d="M7 10h18M7 16h18M7 22h10" stroke="#8F8DF7" strokeWidth="3" strokeLinecap="round" />
        <circle cx="24" cy="22" r="3" fill="#FF5FA8" />
      </svg>
    </span>
  );
}

export function App() {
  const [path, query] = useRoute().split('?');

  let page: React.ReactNode;
  if (path.startsWith('/exam/')) {
    const current = Number(new URLSearchParams(query).get('q')) || 1;
    page = <ExamPage key={path} paperId={path.slice(6)} current={current} />;
  } else if (path.startsWith('/result/')) page = <ResultPage key={path} paperId={path.slice(8)} />;
  else if (path.startsWith('/wrong')) page = <WrongPage />;
  else if (path.startsWith('/about')) page = <AboutPage />;
  else page = <LibraryPage />;

  return (
    <>
      <a className="skip-link" href="#main" onClick={(event) => {
        const main = document.getElementById('main');
        if (!main) return;
        event.preventDefault();
        main.tabIndex = -1;
        main.focus();
      }}>跳到主要内容</a>
      <header className="app-header">
        <Link to="/" className="brand">
          <BrandMark />
          <span>
            JExame
            <small>日语 · 真题笔试</small>
          </span>
        </Link>
        <nav>
          <Link to="/" className="header-link" aria-label="真题题库" aria-current={path === '/' ? 'page' : undefined}>
            <BookOpenCheck size={16} />
            <span>真题题库</span>
          </Link>
          <Link to="/wrong" className="header-link" aria-label="错题本" aria-current={path.startsWith('/wrong') ? 'page' : undefined}>
            <NotebookPen size={16} />
            <span>错题本</span>
          </Link>
          <Link to="/about" className="header-icon" aria-label="使用说明" aria-current={path.startsWith('/about') ? 'page' : undefined}>
            <CircleHelp size={18} />
          </Link>
        </nav>
      </header>
      {page}
    </>
  );
}
