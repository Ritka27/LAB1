import { Navigate, Route, Routes } from 'react-router'
import { AppLayout } from './app/AppLayout'
import { RequireAuth } from './app/RequireAuth'
import { useAuth } from './hooks/useAuth'
import { useTaskSummary } from './hooks/useTaskSummary'
import { AuthPage } from './pages/AuthPage'
import { AssignmentsPage } from './pages/AssignmentsPage'
import { AssignmentDetailsPage } from './pages/AssignmentDetailsPage'
import { NewAssignmentPage } from './pages/NewAssignmentPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { EditAssignmentPage } from './pages/EditAssignmentPage'
import { SummaryPage } from './pages/SummaryPage'
import './App.css'

export default function App() {
  const auth = useAuth()
  const userId = auth.status === 'authenticated' ? auth.session.user.id : null
  // токен берётся из актуальной Session, которую useAuth обновляет при refresh
  const accessToken = auth.status === 'authenticated' ? auth.session.access_token : ''
  const summary = useTaskSummary(userId)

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
            element={<NewAssignmentPage accessToken={accessToken} />}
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

          <Route
            path="summary"
            element={
              <SummaryPage
                accessToken={accessToken}
                summary={summary.state}
                onCalculate={(period, token) => void summary.calculate(period, token)}
              />
            }
          />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
