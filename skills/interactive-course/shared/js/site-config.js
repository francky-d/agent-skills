import SITE from '../../site/config.js';

// Resolve from the installation root, including deployments under /repo/.
export const SITE_ROOT = new URL('../../', import.meta.url);
export { SITE };

export function siteUrl(path) {
  return path ? new URL(path, SITE_ROOT).href : null;
}

export function courseProject(config) {
  const id = config.project?.id || config.runningProject;
  return id ? SITE.projects?.[id] : null;
}
