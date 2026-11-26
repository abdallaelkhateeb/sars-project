import { useLangStore } from '../store/langSlice'

export default function LangSwitch({ onDark = false }) {
  const { lang, setLang } = useLangStore()
  return (
    <button
      onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
      className={`px-3 py-1.5 rounded-full text-xs font-medium border ${onDark ? 'bg-white/10 border-white/30 text-white hover:bg-white/20' : 'bg-white/80 border-nbe-200 text-nbe-800 hover:bg-white'}`}
    >
      {lang === 'ar' ? 'English' : 'عربي'}
    </button>
  )
}
