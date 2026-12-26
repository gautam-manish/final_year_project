import { Link } from 'react-router';

// A job number that opens the job.
export function JobLink({ job }) {
  return (
    <Link
      to={`/jobs/${job._id}`}
      className="record-link font-condensed font-semibold whitespace-nowrap"
    >
      {job.jobNumber}
    </Link>
  );
}
