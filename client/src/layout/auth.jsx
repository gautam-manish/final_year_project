import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../api/client.js';

const AuthContext = createContext(null);

// Knows who is signed in. `user` is undefined until the server has answered once.
export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined);
  const [error, setError] = useState(null);

  async function findUser() {
    setError(null);
    try {
      setUser(await api.get('/auth/me'));
    } catch (problem) {
      if (problem.status === 401) setUser(null);
      else setError(problem);
    }
  }

  useEffect(() => {
    findUser();
    const forgetUser = () => setUser(null);
    window.addEventListener('signed-out', forgetUser);
    return () => window.removeEventListener('signed-out', forgetUser);
  }, []);

  async function signIn(details) {
    setUser(await api.post('/auth/login', details));
  }

  async function signOut() {
    await api.post('/auth/logout');
    setUser(null);
  }

  return (
    <AuthContext value={{ user, error, retry: findUser, signIn, signOut }}>{children}</AuthContext>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
