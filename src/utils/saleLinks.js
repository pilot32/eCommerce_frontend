export function isSaleLink(destination) {
  if (!destination?.startsWith('/') || destination.startsWith('//')) return false;
  const [pathname, query] = destination.split('#', 1)[0].split('?', 2);
  const path = pathname.replace(/\/+$/, '');
  return path === '/sale' || (path === '/shop' && new URLSearchParams(query).get('filter') === 'sale');
}
