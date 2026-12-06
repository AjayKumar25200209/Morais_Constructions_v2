import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext.jsx'
import { useAuth } from './context/auth-context.js'
import AdminLayout from './components/layout/AdminLayout.jsx'
import LoginPage from './pages/LoginPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import ProjectsPage from './pages/ProjectsPage.jsx'
import ProjectDetailPage from './pages/ProjectDetailPage.jsx'
import ProjectEditPage from './pages/ProjectEditPage.jsx'
import ProjectCreatePage from './pages/ProjectCreatePage.jsx'
import UsersPage from './pages/UsersPage.jsx'

function ProtectedRoute({ children }) {
  const { token, isReady } = useAuth()

  if (!isReady) {
    return <div className="grid min-h-screen place-items-center text-sm text-stone-500">Preparing your workspace…</div>
  }

  return token ? children : <Navigate to="/login" replace />
}

function AppRoutes() {
  const { token } = useAuth()

  return (
    <Routes>
      <Route path="/login" element={token ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="projects" element={<ProjectsPage />} />
        <Route path="projects/new" element={<ProjectCreatePage />} />
        <Route path="projects/:projectId/edit" element={<ProjectEditPage />} />
        <Route path="projects/:projectId" element={<ProjectDetailPage />} />
        <Route path="users" element={<UsersPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  )
}