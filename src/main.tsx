import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './app/App';
import './styles/globals.css';

// Only local packs with custom spelling variants need this font.
const fonts = import.meta.glob<string>('./styles/*.woff2', {
  eager: true, query: '?url', import: 'default',
});
const spelling = fonts['./styles/spelling.woff2'];
if (spelling) {
  document.fonts.add(new FontFace('JExame Spelling', `url("${spelling}")`, { display: 'block' }));
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
