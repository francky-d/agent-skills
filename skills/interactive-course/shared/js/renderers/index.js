import explanation from './explanation.js';
import analogy from './analogy.js';
import svg from './svg.js';
import codeBlock from './code-block.js';
import comparisonTable from './comparison-table.js';
import quiz from './quiz.js';
import takeaways from './takeaways.js';
import workedExample from './worked-example.js';
import sideBySide from './side-by-side.js';
import quote from './quote.js';
import resources from './resources.js';
import advancedTopics from './advanced-topics.js';
import nextProjects from './next-projects.js';
import prerequisites from './prerequisites.js';
import wall from './wall.js';
import projectStep from './project-step.js';
import exercise from './exercise.js';
import cloudHierarchy from './cloud-hierarchy.js';
import techSheet from './tech-sheet.js';
import costSheet from './cost-sheet.js';
import sim from './sim.js';
import { highlightEmbedded } from './embedded-code.js';

const registry = {
  explanation,
  analogy,
  svg,
  diagram: svg,
  code: codeBlock,
  'code-block': codeBlock,
  'comparison-table': comparisonTable,
  table: comparisonTable,
  quiz,
  takeaways,
  'worked-example': workedExample,
  example: workedExample,
  'side-by-side': sideBySide,
  quote,
  resources,
  'advanced-topics': advancedTopics,
  'next-projects': nextProjects,
  prerequisites,
  'pre-requis': prerequisites,
  wall,
  'project-step': projectStep,
  projectStep,
  exercise,
  'cloud-hierarchy': cloudHierarchy,
  'tech-sheet': techSheet,
  'cost-sheet': costSheet,
  sim,
};

export function renderBlock(block) {
  const renderer = registry[block.type];
  if (!renderer) {
    const err = document.createElement('div');
    err.style.color = 'red';
    err.textContent = `Unknown block type: ${block.type}`;
    return err;
  }
  const el = renderer(block);
  highlightEmbedded(el); // highlight any language-tagged <pre><code> embedded in trusted HTML
  return el;
}

export function registerRenderer(type, fn) {
  registry[type] = fn;
}
