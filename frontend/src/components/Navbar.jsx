import { NavLink, useNavigate } from 'react-router-dom'
import { LogOut, Map, Bell } from 'lucide-react'
import { useAuthStore } from '../store/authSlice'
import { useT } from '../utils/i18n'
import LangSwitch from './LangSwitch'

export default function Navbar() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const { t, lang } = useT()
  const link = ({ isActive }) =>
    `flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition ${
      isActive ? 'bg-gold-400 text-nbe-900' : 'text-white/85 hover:bg-white/10'
    }`

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-l from-nbe-800 to-nbe-600 text-white rounded-2xl px-5 py-3 shadow-md mb-6 border-b-4 border-gold-400">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-white flex items-center justify-center shadow-inner">
          <img src="/nbe-mark.svg" alt="National Bank of Egypt" className="h-8 w-auto" />
        </div>
        <div className="leading-tight">
          <div className="font-bold tracking-wide">SARS</div>
          <div className="text-[11px] text-white/70">{lang === 'ar' ? 'نظام التوجيه الذكي للصرافات' : 'Smart ATM Routing'}</div>
        </div>
        <nav className="flex gap-2 ms-6">
          <NavLink to="/live" className={link}><Map size={16} />{t('liveMap')}</NavLink>
          <NavLink to="/notifications" className={link}><Bell size={16} />{t('notifications')}</NavLink>
        </nav>
      </div>
      <div className="flex items-center gap-4">
        <LangSwitch onDark />
        <span className="text-sm text-white/80">{user?.username} · {user?.role}</span>
        <button
          onClick={() => { logout(); navigate('/login') }}
          className="flex items-center gap-2 text-sm text-white/80 hover:text-gold-300"
        >
          <LogOut size={16} />{t('logout')}
        </button>
      </div>
    </header>
  )
}
