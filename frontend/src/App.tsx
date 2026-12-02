import { Navigate, Route, Routes } from 'react-router'
import { AppLayout } from './app/AppLayout'
import { RequireAuth } from './app/RequireAuth'
import { useAuth } from './hooks/useAuth'
import { AuthPage } from './pages/AuthPage'
import { AssignmentsPage } from './pages/AssignmentsPage'
import { AssignmentDetailsPage } from './pages/AssignmentDetailsPage'
import { NewAssignmentPage } from './pages/NewAssignmentPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { EditAssignmentPage } from './pages/EditAssignmentPage'
import './App.css'

// Корень приложения: проверка сессии и маршруты; списки и записи грузят сами страницы.
export default function App() {
  const auth = useAuth()
  const userId = auth.status === 'authenticated' ? auth.session.user.id : null

  return (
    <Routes>
      <Route element={<AppLayout auth={auth} />}>
        <Route index element={<Navigate to="/assignments" replace />} />

        <Route
          path="auth"
          element={
            auth.status === 'authenticated' ? (
              <Navigate to="/assignments" replace />
            ) : auth.status === 'checking' ? (
              <p role="status">Проверяем сессию…</p>
            ) : (
              <AuthPage />
            )
          }
        />

        <Route element={<RequireAuth auth={auth} />}>
          <Route
            path="assignments"
            element={
              <AssignmentsPage userId={userId} />
            }
          />

          <Route
            path="assignments/new"
            element={<NewAssignmentPage />}
          />

          <Route
            path="assignments/:id"
            element={
              <AssignmentDetailsPage userId={userId} />
            }
          />

          <Route
            path="assignments/:id/edit"
            element={
              <EditAssignmentPage userId={userId} />
            }
          />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
