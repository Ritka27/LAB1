import { useState } from 'react'
import type { SyntheticEvent } from 'react'
import { useNavigate } from 'react-router'
import { supabase } from '../lib/supabase'

type AuthMode = 'signIn' | 'signUp'

const minPasswordLength = 8

export function AuthPage() {
  const navigate = useNavigate()
  const [mode, setMode] = useState<AuthMode>('signIn')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  function switchMode(next: AuthMode) {
    setMode(next)
    setError('')
    setMessage('')
  }

  // Если включено подтверждение email, после signUp сессии может не быть.
  async function signUp() {
    if (password.length < minPasswordLength) {
      throw new Error(`Пароль должен содержать не меньше ${minPasswordLength} символов.`)
    }
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { emailRedirectTo: window.location.origin },
    })
    if (error) throw error
    if (data.session) {
      navigate('/assignments', { replace: true })
    } else {
      setMessage('Проверьте почту и подтвердите регистрацию.')
    }
  }

  async function signIn() {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    if (error) throw error
    navigate('/assignments', { replace: true })
  }

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    setPending(true)
    setError('')
    setMessage('')
    try {
      if (mode === 'signIn') await signIn()
      else await signUp()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Не удалось выполнить запрос.')
    } finally {
      setPending(false)
    }
  }

  return (
    <section>
      <h1>{mode === 'signIn' ? 'Вход' : 'Регистрация'}</h1>

      <div className="auth-modes">
        <button
          type="button"
          onClick={() => switchMode('signIn')}
          disabled={pending || mode === 'signIn'}
        >
          Вход
        </button>
        <button
          type="button"
          onClick={() => switchMode('signUp')}
          disabled={pending || mode === 'signUp'}
        >
          Регистрация
        </button>
      </div>

      <form className="assignment-form" onSubmit={handleSubmit}>
        <label htmlFor="auth-email">Email</label>
        <input
          id="auth-email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <label htmlFor="auth-password">Пароль</label>
        <input
          id="auth-password"
          type="password"
          autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {error && <p role="alert" className="form-error">{error}</p>}
        {message && <p role="status" className="course-status">{message}</p>}

        <div className="form-actions">
          <button type="submit" disabled={pending}>
            {pending
              ? 'Подождите…'
              : mode === 'signIn' ? 'Войти' : 'Зарегистрироваться'}
          </button>
        </div>
      </form>
    </section>
  )
}
