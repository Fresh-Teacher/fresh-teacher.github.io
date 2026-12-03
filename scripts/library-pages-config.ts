import documents from '../src/data/seo/document-paths.json';
import { githubPagesPaths } from './github-pages-config';

export const MAX_RECOVERY_STATIC_PAGES = 15000;
export function libraryPagesPaths(documentPaths: string[] = documents): string[] {
  if (documentPaths.length > 12000 || documentPaths.some(path => !/^\/doc\/[a-f0-9]{16}-[a-z0-9-]+$/.test(path))) {
    throw new Error('Invalid recovery document paths or document page limit exceeded');
  }
  const paths = [...new Set([...githubPagesPaths(), ...documentPaths])];
  if (paths.length > MAX_RECOVERY_STATIC_PAGES) throw new Error('Recovery page limit exceeded');
  return paths;
}