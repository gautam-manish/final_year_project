import { DUPLICATE_KEY } from '../db.js';
import { AppError, notFound } from '../errors.js';

// Turns any error into { error: { code, message, fields } } with a fitting HTTP status.
export function errorHandler(error, req, res, next) {
  const known = toAppError(error);
  if (known.status === 500) console.error(error);
  const { code, message, fields } = known;
  res.status(known.status).json({ error: { code, message, fields } });
}

function toAppError(error) {
  if (error instanceof AppError) return error;
  // A malformed id in the address, such as /api/customers/abc.
  if (error.name === 'CastError') return notFound('This record');
  // Express marks its own complaints about a request (unreadable, too large) with 4xx.
  if (error.status >= 400 && error.status < 500) {
    const message = 'The server could not read this. Reload the page and try again.';
    return new AppError(error.status, 'BAD_REQUEST', message);
  }
  // MongoDB refused a second record with the same unique value.
  if (error.code === DUPLICATE_KEY) {
    const field = Object.keys(error.keyValue ?? {})[0];
    const message = 'This is already used by another record.';
    return new AppError(409, 'DUPLICATE', message, { [field]: message });
  }
  return new AppError(500, 'SERVER_ERROR', 'Something went wrong. Please try again.');
}
