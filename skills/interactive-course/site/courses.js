// Demonstration metadata only. Replace it with your own courses.
export const COURSES = [{
  slug: 'example-course', added: '2026-07-04',
  subject: 'dev', topic: 'fundamentals', level: 'beginner',
  hours: 0.75, chapters: 5, from: '#f97316', to: '#22d3ee',
  title: { en: 'Git Basics', fr: 'Les bases de Git (en anglais)' },
  desc: {
    en: 'A replaceable demo: understand snapshots, branches and collaboration.',
    fr: 'Une démo remplaçable : comprendre les instantanés, les branches et la collaboration.',
  },
  tags: ['Git', 'Demo'], keywords: 'git demo basics snapshots branches collaboration',
  icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 3v12a6 6 0 0 0 12 0V9"/><circle cx="6" cy="3" r="2"/><circle cx="18" cy="7" r="2"/></svg>',
}];

export function newestSlugs(n = 4) {
  return COURSES.slice().sort((a, b) => b.added.localeCompare(a.added)).slice(0, n).map((c) => c.slug);
}
