import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { lingui } from '@lingui/vite-plugin'
import tailwindcss from '@tailwindcss/vite'
export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [
    lingui(),
    tailwindcss(),
    react({ babel: { plugins: ['@lingui/babel-plugin-lingui-macro'] } }),
  ],
})
