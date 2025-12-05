import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import './Navbar.css'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <nav className="app-nav">
      <button className="nav-brand" onClick={() => navigate('/dashboard')}>
        Task<span>Flow</span>
      </button>
      <div className="nav-right">
        <span className="nav-user">{user?.name}</span>
        <button className="btn-logout" onClick={handleLogout}>Sign out</button>
      </div>
    </nav>
  )
}
