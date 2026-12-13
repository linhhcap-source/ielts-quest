import course from '../data/course-writing.json';
import charts from '../data/writing1.json';

export const UNITS = course.units;
export const chartById = (id) => course.charts[id] || charts.find((c) => c.id === id);
/** The next lesson to do: the first unfinished one, Task 1 first. */
export const nextUnit = (s) => UNITS.find((u) => !s.course?.[u.id]?.done) || null;
export const unitsDone = (s) => UNITS.filter((u) => s.course?.[u.id]?.done).length;
