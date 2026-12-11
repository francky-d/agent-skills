/*
 * Example simulation for the `sim` block — copy this file to start a new one.
 *
 * A course keeps its simulations in courses/<slug>/sims/*.js, declares each one
 * with defineSim(name, mount) and drops it in a chapter:
 *   import { simQueue } from '../sims/queue.js';
 *   { type: 'sim', sim: simQueue, tag: 'Simplified model' }
 *
 * Contract and rules: .claude/skills/interactive-course/references/interactive-sims.md
 * Browser check:     node scripts/check-sims.mjs <slug>
 */
import * as SIM from '../../../shared/js/sims/core.js';

const JOBS = 12;

export const simQueue = SIM.defineSim('template-queue', (host) => {
  let workers = 2; // changed by the slider below; read by init()

  SIM.createSim(host, {
    name: 'template-queue',
    title: 'Workers draining a queue',
    desc: 'Twelve jobs wait in a queue on the left. On each step, every free worker takes the next job; each job takes two steps. A slider sets the number of workers.',
    w: 640, h: 200,
    baseMs: 700,
    init: () => ({ tick: 0, queue: JOBS, running: [], done: 0, workers }),
    step: (s) => {
      s.tick++;
      s.running = s.running.map((left) => left - 1).filter((left) => {
        if (left === 0) s.done++;
        return left > 0;
      });
      while (s.running.length < s.workers && s.queue > 0) {
        s.queue--;
        s.running.push(2);
      }
      return s.done < JOBS; // false = finished: the controls disable themselves
    },
    render: (svg, g, s) => {
      SIM.text(g, 20, 24, `Queue: ${s.queue}`, 's-title');
      for (let i = 0; i < s.queue; i++) SIM.box(g, 20 + (i % 6) * 34, 36 + Math.floor(i / 6) * 34, 28, 28, 's-warn');
      SIM.arrow(svg, g, 232, 70, 282, 70);
      SIM.text(g, 300, 24, `Workers: ${s.workers}`, 's-title');
      for (let w = 0; w < s.workers; w++) {
        const busy = w < s.running.length;
        SIM.box(g, 300 + w * 70, 36, 60, 60, busy ? 's-ok' : 's-idle', busy ? 'busy' : 'idle');
      }
      SIM.text(g, 20, 150, `Done: ${s.done} / ${JOBS}`, 's-text');
      SIM.text(g, 20, 172, `Step ${s.tick}`, 's-muted');
    },
    caption: (s) => (s.tick === 0
      ? 'Press <b>Step</b> or <b>Play</b>. Then change the number of workers and reset.'
      : `Step ${s.tick}: ${s.running.length} job(s) running, ${s.queue} waiting.`),
    metrics: (s) => `Steps so far: <b>${s.tick}</b>`,
    legend: '<span>dotted: waiting job</span><span>solid: busy worker</span><span>thin dashes: idle worker</span>',
    extra: (controls, api) => {
      SIM.slider(controls, 'Workers', 1, 4, 1, workers, (v) => v, (v) => {
        workers = v;
        api.reset();
      });
    },
  });
});
