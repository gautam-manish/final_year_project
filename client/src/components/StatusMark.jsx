// Each status has a word, a shape and a colour, so nobody has to tell colours apart.
// The shapes are drawn in a 12 by 12 box.
const STATUSES = {
  READY: {
    word: 'Ready to start',
    color: 'text-ink',
    shape: <circle cx="6" cy="6" r="4.25" className="fill-none stroke-current" />,
  },
  ASSIGNED: {
    word: 'Given to mechanic',
    color: 'text-brand',
    shape: (
      <>
        <circle cx="6" cy="6" r="4.25" className="fill-none stroke-current" />
        <path d="M6 1.75a4.25 4.25 0 0 1 0 8.5z" />
      </>
    ),
  },
  IN_PROGRESS: { word: 'In progress', color: 'text-brand', shape: <path d="M2.5 1.5v9L11 6z" /> },
  PAUSED: { word: 'Paused', color: 'text-amber', shape: <path d="M2 1.5h3v9H2zM7 1.5h3v9H7z" /> },
  WAITING_PARTS: {
    word: 'Waiting for parts',
    color: 'text-amber',
    shape: <rect x="2" y="2" width="8" height="8" className="fill-none stroke-current" />,
  },
  WAITING_APPROVAL: {
    word: 'Waiting for approval',
    color: 'text-amber',
    shape: <path d="M6 1l5 5-5 5-5-5z" className="fill-none stroke-current" />,
  },
  DONE: {
    word: 'Done',
    color: 'text-muted',
    shape: <path d="M1.5 6.5l3 3 6-7" className="fill-none stroke-current" />,
  },
  CANCELLED: {
    word: 'Cancelled',
    color: 'text-muted',
    shape: <path d="M2 2l8 8M10 2l-8 8" className="fill-none stroke-current" />,
  },
};

export const STATUS_NAMES = Object.keys(STATUSES);

export function statusWord(status) {
  return STATUSES[status].word;
}

export function StatusMark({ status }) {
  const { word, color, shape } = STATUSES[status];
  return (
    <span className={`inline-flex items-baseline gap-1.5 ${color}`}>
      <svg
        viewBox="0 0 12 12"
        className="size-3 shrink-0 translate-y-px fill-current"
        strokeWidth="1.75"
        aria-hidden="true"
      >
        {shape}
      </svg>
      {word}
    </span>
  );
}
