export type Theme = 'light' | 'dark' | 'system'

export const THEME_KEY = 'theme'

// Runs in <head> before the first paint, so a dark page never flashes white
export const themeScript = `(function(){try{var t=localStorage.getItem('${THEME_KEY}');if(t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}})()`
