// This module's location defines the deployment root, including a subdirectory.
export const basePath = new URL('../', import.meta.url).pathname;
export const siteURL = path => basePath + String(path || '').replace(/^\/+/, '');
export function routePath(value = location) {
 const url = new URL(value.href || value, location.href);
 if (url.origin !== location.origin || !url.pathname.startsWith(basePath)) return null;
 return url.pathname.slice(basePath.length);
}
// Display order of the case studies.
export const projectIds = Object.freeze(["coding-system", "goals", "onboarding", "dissertation", "disinhibition", "p-factor", "metallens", "macrotracker"]);
// Old ids that were renamed, so links already shared still open the right project.
const renamedProjectIds = { macrominimal: 'macrotracker' };
export const normalizeProjectId = id => typeof id !== 'string' ? null : projectIds.includes(id) ? id : renamedProjectIds[id] || null;
export const isProjectId = id => normalizeProjectId(id) !== null;
