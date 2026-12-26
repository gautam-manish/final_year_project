import { AppError } from '../errors.js';

// Checks the request body against a Zod schema and replaces it with the cleaned values.
export function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      const fields = {};
      for (const issue of result.error.issues) {
        fields[issue.path.join('.')] ??= issue.message;
      }
      throw new AppError(400, 'VALIDATION', 'Please check the highlighted fields.', fields);
    }
    req.body = result.data;
    next();
  };
}
