import { t } from '../i18n.js';
import { setInline } from './inline.js';
import renderCodeBlock from './code-block.js';

/**
 * The "exercise" block — a hands-on lab (TP) with a hidden worked solution.
 *
 * The reader sees the brief, the tasks, the starter code and the expected
 * output. Hints and the solution sit behind native <details> toggles, so the
 * reader has to try before looking, and the page works without extra JS.
 *
 * Block shape:
 *   { type: 'exercise',
 *     title: 'TP 2 — The loan return date',     // required
 *     duration: '10 min',                        // optional
 *     goal: '<p>…</p>',                          // html, the brief
 *     tasks: ['Declare…', 'Print…'],             // optional, what to do
 *     starter: { lang: 'java', code: '…', filename? },  // optional
 *     expected: 'Output line 1\nOutput line 2',  // optional, plain text
 *     hints: ['Use…', '…'],                      // optional, one toggle each
 *     solution: { lang, code, filename? } | { tabs: [...] },  // required
 *     explanation: '<p>…</p>' | ['step 1', …] }  // optional, shown with the solution
 */
export default function renderExercise(block) {
  const wrap = document.createElement('section');
  wrap.className = 'exercise';
  wrap.setAttribute('aria-label', block.title || t('exercise'));

  const header = document.createElement('div');
  header.className = 'exercise-header';
  const label = document.createElement('span');
  label.className = 'exercise-label';
  label.textContent = `🛠 ${t('exercise')}`;
  header.appendChild(label);
  if (block.duration) {
    const dur = document.createElement('span');
    dur.className = 'exercise-duration';
    dur.textContent = `⏱ ${block.duration}`;
    header.appendChild(dur);
  }
  wrap.appendChild(header);

  const body = document.createElement('div');
  body.className = 'exercise-body';

  if (block.title) {
    const h = document.createElement('h3');
    h.className = 'exercise-title';
    setInline(h, block.title);
    body.appendChild(h);
  }

  if (block.goal) {
    const goal = document.createElement('div');
    goal.className = 'exercise-goal';
    if (block.goal.includes('<')) goal.innerHTML = block.goal;
    else {
      const p = document.createElement('p');
      p.textContent = block.goal;
      goal.appendChild(p);
    }
    body.appendChild(goal);
  }

  if (Array.isArray(block.tasks) && block.tasks.length) {
    body.appendChild(sectionLabel(t('exercise_tasks')));
    const ol = document.createElement('ol');
    ol.className = 'exercise-tasks';
    block.tasks.forEach((task) => {
      const li = document.createElement('li');
      setInline(li, task);
      ol.appendChild(li);
    });
    body.appendChild(ol);
  }

  if (block.starter) {
    body.appendChild(sectionLabel(t('exercise_starter')));
    body.appendChild(renderCodeBlock(block.starter));
  }

  if (block.expected) {
    body.appendChild(sectionLabel(t('exercise_expected')));
    const pre = document.createElement('pre');
    pre.className = 'exercise-expected';
    pre.tabIndex = 0;
    pre.textContent = block.expected;
    body.appendChild(pre);
  }

  (block.hints || []).forEach((hint, i) => {
    const d = document.createElement('details');
    d.className = 'exercise-hint';
    const s = document.createElement('summary');
    s.textContent = `💡 ${t('exercise_hint')} ${i + 1}`;
    d.appendChild(s);
    const p = document.createElement('div');
    p.className = 'exercise-hint-body';
    setInline(p, hint);
    d.appendChild(p);
    body.appendChild(d);
  });

  if (block.solution) {
    const d = document.createElement('details');
    d.className = 'exercise-solution';
    const s = document.createElement('summary');
    s.textContent = `✅ ${t('exercise_solution')}`;
    d.appendChild(s);
    const inner = document.createElement('div');
    inner.className = 'exercise-solution-body';
    inner.appendChild(renderCodeBlock(block.solution));

    if (block.explanation) {
      inner.appendChild(sectionLabel(t('exercise_explanation')));
      if (Array.isArray(block.explanation)) {
        const ol = document.createElement('ol');
        ol.className = 'exercise-explanation';
        block.explanation.forEach((line) => {
          const li = document.createElement('li');
          setInline(li, line);
          ol.appendChild(li);
        });
        inner.appendChild(ol);
      } else {
        const div = document.createElement('div');
        div.className = 'exercise-explanation';
        div.innerHTML = block.explanation;
        inner.appendChild(div);
      }
    }
    d.appendChild(inner);
    body.appendChild(d);
  }

  wrap.appendChild(body);
  return wrap;
}

function sectionLabel(text) {
  const el = document.createElement('div');
  el.className = 'exercise-section-label';
  el.textContent = text;
  return el;
}
