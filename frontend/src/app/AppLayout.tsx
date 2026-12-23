import { useState } from 'react'
import { NavLink, Outlet } from 'react-router'
import type { AuthState } from '../hooks/useAuth'
import { supabase } from '../lib/supabase'

export function AppLayout({ auth }: { auth: AuthState }) {
  const [signOutPending, setSignOutPending] = useState(false)
  const [signOutError, setSignOutError] = useState('')

  async function handleSignOut() {
    const { error } = await supabase.auth.signOut({ scope: 'local' })
    if (error) throw error
  }

  async function onSignOutClick() {
    setSignOutPending(true)
    setSignOutError('')
    try {
      await handleSignOut()
    } catch (error: unknown) {
      setSignOutError(error instanceof Error ? error.message : 'Не удалось выйти.')
    } finally {
      setSignOutPending(false)
    }
  }

  return (
    <div className="app">
      <header>
        <p className="app-title">Учебный менеджер</p>
        <nav aria-label="Основная навигация">
          <NavLink to="/assignments" end>Задания</NavLink>
          <NavLink to="/assignments/new">Создать</NavLink>
          <NavLink to="/summary">Сводка</NavLink>
          {auth.status === 'guest' && <NavLink to="/auth">Вход</NavLink>}
        </nav>

        {auth.status === 'authenticated' && (
          <div className="user-bar">
            <span>{auth.session.user.email}</span>
            <button
              type="button"
              onClick={() => void onSignOutClick()}
              disabled={signOutPending}
            >
              Выйти
            </button>
          </div>
        )}
        {signOutError && <p role="alert" className="user-bar-error">{signOutError}</p>}
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  )
}
