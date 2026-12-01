import ReactDOM from 'react-dom/client'
import { Theme } from '@astryxdesign/core/theme'
import { neutralTheme } from '@astryxdesign/theme-neutral/built'
import { AppI18nProvider } from './components/app-i18n-provider'
import { MarketingHome } from './routes/index'
import './styles.css'

ReactDOM.createRoot(document.getElementById('app')!).render(
  <AppI18nProvider>
    <Theme theme={neutralTheme} mode="light">
      <MarketingHome />
    </Theme>
  </AppI18nProvider>,
)
