/**
 * Resolve public asset URLs safely across both local dev ('/')
 * and GitHub Pages subpath ('/lele-math-web/').
 */
export function assetUrl(relPath: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const clean = relPath.replace(/^\/+/, '');
  return `${base}${clean}`;
}
