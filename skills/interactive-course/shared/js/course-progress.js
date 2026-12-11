import { storage } from './storage.js';
/**
 * Reads course completion from the storage the course engine writes:
 * `course-finished-{slug}` holds a JSON array of finished chapter IDs
 * (see shared/js/progress.js). Everything here is read-only and never throws —
 * a blocked or corrupted localStorage simply reads as "not started".
 */

export function finishedCount(slug) {
  try {
    return new Set(JSON.parse(storage.getItem(`course-finished-${slug}`) || '[]')).size;
  } catch {
    return 0;
  }
}

/**
 * Integer completion percentage, clamped so the number never contradicts the
 * state next to it: a started course never reads 0 %, and an unfinished one
 * never reads 100 %.
 */
export function percent(done, total) {
  if (!total || done <= 0) return 0;
  if (done >= total) return 100;
  return Math.min(99, Math.max(1, Math.round((done / total) * 100)));
}

/** 'done' | 'in_progress' | 'not_started' */
export function courseStatus(slug, totalChapters) {
  const finished = finishedCount(slug);
  if (!finished) return 'not_started';
  if (totalChapters > 0 && finished >= totalChapters) return 'done';
  return 'in_progress';
}

/**
 * Courses the reader has started but not finished, closest to the finish line
 * first — ranked by percentage, not by raw chapters, so a short course nearly
 * done outranks a long one barely begun.
 */
export function inProgressCourses(courses) {
  return courses
    .map((course) => ({ course, done: finishedCount(course.slug) }))
    .filter(({ course, done }) => done > 0 && done < course.chapters)
    .sort((a, b) => percent(b.done, b.course.chapters) - percent(a.done, a.course.chapters));
}
