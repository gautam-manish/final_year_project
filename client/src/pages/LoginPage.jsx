import { z } from 'zod';
import { Button } from '../components/Button.jsx';
import { Field } from '../components/Field.jsx';
import { requiredText } from '../forms/fields.js';
import { useForm } from '../hooks/useForm.js';
import { useAuth } from '../layout/auth.jsx';

const loginSchema = z.object({
  email: z.email('Write your email address'),
  password: requiredText('Write your password', 200),
});

export function LoginPage() {
  const { signIn } = useAuth();
  const form = useForm(loginSchema, { email: '', password: '' }, signIn);

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4 py-10">
      <p className="mb-6 font-condensed text-3xl font-semibold text-brand">GarageFlow</p>
      <form onSubmit={form.submit} noValidate className="border-y border-line bg-paper px-6 py-7">
        <h1 className="mb-5 text-xl font-semibold">Sign in</h1>
        <div className="space-y-4">
          <Field
            label="Email"
            type="email"
            autoComplete="username"
            autoFocus
            {...form.bind('email')}
          />
          <Field
            label="Password"
            type="password"
            autoComplete="current-password"
            {...form.bind('password')}
          />
        </div>
        {form.message && (
          <p role="alert" className="mt-4 text-danger">
            {form.message}
          </p>
        )}
        <div className="mt-6 grid">
          <Button type="submit" look="main" busy={form.saving}>
            Sign in
          </Button>
        </div>
      </form>
      <p className="mt-4 text-sm text-muted">
        Forgot your password? The manager can set a new one.
      </p>
    </main>
  );
}
