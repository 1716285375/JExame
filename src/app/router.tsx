import { useSyncExternalStore } from 'react';

// A GitHub Pages project serves only its base URL. Keep deep links in the hash
// there, and preserve the existing /exam/... URLs at the local server root.
const base = import.meta.env.BASE_URL;
const useHash = base !== '/';

function hrefFor(to: string) {
  if (!useHash) return to;
  return to === '/' ? base : base + '#' + to;
}

function currentRoute() {
  const { pathname, search, hash } = window.location;
  if (useHash) return hash.startsWith('#/') ? hash.slice(1) : '/';
  return pathname + search;
}

const listeners = new Set<() => void>();

function subscribe(update: () => void) {
  listeners.add(update);
  window.addEventListener('popstate', update);
  window.addEventListener('hashchange', update);
  return () => {
    listeners.delete(update);
    window.removeEventListener('popstate', update);
    window.removeEventListener('hashchange', update);
  };
}

export function navigate(to: string, replace = false) {
  if (to === currentRoute()) return;
  if (replace) window.history.replaceState({}, '', hrefFor(to));
  else window.history.pushState({}, '', hrefFor(to));
  listeners.forEach((update) => update());
  window.scrollTo({ top: 0 });
}

export function useRoute() {
  return useSyncExternalStore(subscribe, currentRoute);
}

export function Link(props: React.AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }) {
  const { to, onClick, children, ...rest } = props;
  return (
    <a
      href={hrefFor(to)}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        navigate(to);
      }}
      {...rest}
    >
      {children}
    </a>
  );
}
