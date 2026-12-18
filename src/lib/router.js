export function createRouter(onRoute){
  function parse(){
    const hash = location.hash.replace(/^#/, '') || '/';
    const [pathPart, queryPart] = hash.split('?');
    const path = pathPart.startsWith('/') ? pathPart : '/' + pathPart;
    const params = new URLSearchParams(queryPart || '');
    return { path, params, raw: hash };
  }
  function go(path){ location.hash = path; }
  function onChange(){ onRoute(parse()); }
  window.addEventListener('hashchange', onChange);
  return { parse, go, start: () => onRoute(parse()) };
}
