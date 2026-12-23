import { useState } from 'react'
import { supabase } from '../lib/supabase'

// Сообщение об истёкшей сессии и кнопка повторного входа.
export function SessionExpired({ message }: { message: string }) {
  const [pending, setPending] = useState(false)

  // Завершает локальную сессию; RequireAuth откроет страницу входа.
  async function signInAgain() {
    setPending(true)
    await supabase.auth.signOut({ scope: 'local' })
  }

  return (
    <div role="alert" className="form-error">
      <p>{message}</p>
      <button type="button" onClick={() => void signInAgain()} disabled={pending}>
        Войти снова
      </button>
    </div>
  )
}
