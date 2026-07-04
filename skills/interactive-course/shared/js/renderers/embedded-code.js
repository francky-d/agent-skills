import { highlight } from '../highlight.js';

/**
 * Syntax-highlight `<pre><code class="language-XXX">…</code></pre>` snippets that
 * authors embed inside trusted HTML (e.g. an `explanation` block's prose, or a
 * `side-by-side` html lead). This is the bridge for inline code that doesn't
 * warrant a full `code` block but should still read as code, not flat text.
 *
 * Opt-in and idempotent:
 *   - Only `<code>` elements that declare a `language-*` class are touched, so
 *     prose with plain inline snippets stays exactly as authored.
 *   - Code already rendered by the `code` / `side-by-side` renderers (wrapped in
 *     `.code-block`, or already containing token <span>s) is skipped, so calling
 *     this on every block is safe and never double-highlights.
 *
 * Highlighted snippets get an `.embedded-code` class on their <pre> so the
 * stylesheet can give them the same card treatment as a real code block.
 */
export function highlightEmbedded(root) {
  if (!root || typeof root.querySelectorAll !== 'function') return;
  root.querySelectorAll('pre > code[class*="language-"]').forEach((codeEl) => {
    if (codeEl.closest('.code-block')) return;     // already a rendered code block
    if (codeEl.querySelector('span')) return;      // already highlighted
    const cls = [...codeEl.classList].find((c) => c.startsWith('language-'));
    const lang = cls ? cls.slice('language-'.length) : '';
    if (!lang || lang === 'text') return;
    codeEl.innerHTML = highlight(codeEl.textContent, lang);
    codeEl.parentElement.classList.add('embedded-code');
  });
}
