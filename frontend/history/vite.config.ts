import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import federation from '@originjs/vite-plugin-federation'
import { frontendEnvDir, mfeRemote } from '../vite.mfe-urls'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, frontendEnvDir, '')
  return {
    envDir: frontendEnvDir,
    resolve: {
      dedupe: ['react', 'react-dom']
    },
    esbuild: {
      target: 'esnext'
    },
    build: {
      target: 'esnext'
    },
    plugins: [
      react(),
      federation({
        name: 'historyMfe',
        filename: 'remoteEntry.js',
        exposes: {
          './CitationPanel': './src/components/CitationPanel.tsx'
        },
        remotes: {
          chatMfe: mfeRemote(env, 'VITE_CHAT_MFE_ORIGIN', 3002)
        },
        shared: {
          react: {
            singleton: true,
            requiredVersion: '^18.0.0',
            version: '18.3.1'
          },
          'react-dom': {
            singleton: true,
            requiredVersion: '^18.0.0',
            version: '18.3.1'
          },
          zustand: {
            singleton: true,
            requiredVersion: '^4.4.0',
            version: '4.5.7'
          }
        }
      })
    ],
    server: {
      port: 3004,
      strictPort: true,
      cors: true,
      allowedHosts: true,
      headers: {
        'Access-Control-Allow-Origin': '*'
      }
    },
    preview: {
      port: 3004,
      strictPort: true,
      cors: true,
      allowedHosts: true,
      headers: {
        'Access-Control-Allow-Origin': '*'
      }
    }
  }
})
