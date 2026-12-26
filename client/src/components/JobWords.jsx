// What is known about the problem. A repair is often done by another mechanic than the diagnosis,
// so it also shows what was found.
export function JobWords({ job }) {
  return (
    <>
      {job.reportedProblem && <p className="mt-3">“{job.reportedProblem}”</p>}
      {job.type === 'REPAIR' && job.diagnosisNotes && (
        <div className="mt-3">
          <h3 className="text-muted">Found in the diagnosis</h3>
          <p className="whitespace-pre-line">{job.diagnosisNotes}</p>
        </div>
      )}
    </>
  );
}
