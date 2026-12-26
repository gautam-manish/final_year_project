// The error every page gets when a request fails. `message` is ready to show to the user,
// `fields` holds one message for each wrong form field.
export class ApiError extends Error {
  constructor(status, { code = 'UNKNOWN', message, fields = {} }) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

const NO_ANSWER = {
  code: 'NO_ANSWER',
  message: 'The server does not answer. Check that it is running, then try again.',
};

async function send(method, path, body) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, NO_ANSWER);
  }

  const answer = await response.json().catch(() => null);
  if (response.ok) return answer;

  // The login has run out: App listens for this and shows the sign-in page.
  if (response.status === 401) window.dispatchEvent(new Event('signed-out'));
  throw new ApiError(response.status, answer?.error ?? NO_ANSWER);
}

export const api = {
  get: (path) => send('GET', path),
  post: (path, body) => send('POST', path, body),
  put: (path, body) => send('PUT', path, body),
  delete: (path) => send('DELETE', path),
};
