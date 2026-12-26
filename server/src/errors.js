// An error the user should see. The error middleware turns it into the one JSON format.
export class AppError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export function notFound(what) {
  return new AppError(404, 'NOT_FOUND', `${what} was not found.`);
}

export function conflict(code, message) {
  return new AppError(409, code, message);
}

// A problem with one field of a form, shown next to that field.
export function invalidField(field, message) {
  return new AppError(400, 'VALIDATION', message, { [field]: message });
}

// Pass the session when this is one step of a transaction.
export async function findOrFail(model, id, what, session) {
  const document = await model.findById(id).session(session);
  if (!document) throw notFound(what);
  return document;
}
