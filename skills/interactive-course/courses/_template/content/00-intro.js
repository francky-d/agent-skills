export default {
  id: 'intro',
  eyebrow: 'Welcome',
  title: 'How this course works',
  intro: 'This template demonstrates common blocks and an interactive simulation. Copy this folder, rename it, and replace the content — the shared layer handles the rest.',
  blocks: [
    {
      type: 'analogy',
      icon: '🧩',
      text: 'Think of this template like a furnished apartment. The walls, plumbing, and electricity are already in place — you just bring your furniture (the content) and arrange it.',
    },
    {
      type: 'explanation',
      html: `
        <p>Each chapter is a plain JavaScript object with an <code>id</code>, a <code>title</code>, and a list of <code>blocks</code>. A block is a typed piece of content (analogy, code, quiz, takeaways, …) that the renderer turns into accessible, themed HTML.</p>
        <p>To add a new block type, drop a file in <code>shared/js/renderers/</code> and register it in <code>renderers/index.js</code>. Every existing course gets the new block for free.</p>
      `,
    },
    {
      type: 'takeaways',
      items: [
        'Content is data — never raw HTML you have to maintain by hand.',
        'The shared layer fixes bugs and adds features for every course at once.',
        'A course folder is just <code>index.html</code> + <code>course.config.js</code> + chapter files.',
      ],
    },
    {
      type: 'resources',
      groups: [
        {
          title: '📖 Official documentation for this chapter',
          items: [
            { href: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules', label: 'MDN — JavaScript modules', note: 'Chapter files are ES modules with a default export, and the loader imports them dynamically. This is the mechanism behind that.' },
            { href: 'https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA', label: 'MDN — ARIA', note: 'The renderers add roles and labels for you; read this before hand-writing markup in an `html` field so you do not undo that work.' },
          ],
        },
        {
          title: '📝 Articles & references',
          items: [
            { href: 'https://www.w3.org/WAI/WCAG22/quickref/', label: 'WCAG 2.2 quick reference', note: 'The contrast and keyboard rules every diagram and colour choice in a course has to satisfy.' },
          ],
        },
      ],
    },
  ],
};
