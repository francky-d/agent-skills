// Customize this directory; engine updates replace shared/, never site/.
export default {
  id: 'my-learning-site',
  storageNamespace: 'my-learning-site', // choose a unique, stable value
  migrateLegacyStorage: false,
  catalogue: 'courses.html', // null for a standalone course
  lists: true, // false for a standalone course
  publicUrl: '', // deployment URL, including /repo/ when relevant
  openGraph: false,
  fontStylesheet: null, // optional external stylesheet, system fonts by default
  featuredProject: null,
  projects: {}, // choose a project, ask the agent to propose one, or leave empty
  strings: {
    en: { cat_logo: '◆ My Learning Site' },
    fr: { cat_logo: '◆ Ma plateforme de cours' },
  },
};
