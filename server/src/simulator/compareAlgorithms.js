// The comparison: every algorithm gets the same jobs, for many seeds, and the results of all
// runs are averaged. One lucky or unlucky week should not decide which algorithm looks best.
import { algorithms } from './algorithms.js';
import { average, measure } from './measures.js';
import { simulate } from './simulate.js';
import { createWorkload } from './workload.js';

// Returns one line per algorithm: { algorithm, name, averageWait, ... } (see measures.js).
export function compareAlgorithms({ load, runs, settings }) {
  const workloads = Array.from({ length: runs }, (_, index) => createWorkload(index + 1, load));

  return algorithms.map((algorithm) => {
    const measured = workloads.map((jobs) => measure(simulate(jobs, algorithm, settings)));
    return { algorithm: algorithm.key, name: algorithm.name, ...averageOfRuns(measured) };
  });
}

function averageOfRuns(measured) {
  const names = Object.keys(measured[0]);
  return Object.fromEntries(
    names.map((name) => {
      const values = measured.map((run) => run[name]).filter((value) => value !== null);
      return [name, average(values)];
    }),
  );
}
