import { useEffect, useState } from 'react';

// Tiny hash router: works on GitHub Pages without server config, and the phone's back button works.
function parse() {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const [path, qs] = raw.split('?');
  return { path, query: Object.fromEntries(new URLSearchParams(qs || '')) };
}
export function useRoute() {
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    const on = () => { setRoute(parse()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}
export const go = (to) => { window.location.hash = to; };
export const back = () => (window.history.length > 1 ? window.history.back() : go('/'));
