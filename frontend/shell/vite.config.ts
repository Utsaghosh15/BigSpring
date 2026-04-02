import path from 'node:path'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import federation from '@originjs/vite-plugin-federation'
import { frontendEnvDir, mfeRemote } from '../vite.mfe-urls'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, frontendEnvDir, '')
  return {
    /** Single `frontend/.env` for all `VITE_*` (gateway URLs + MFE origins). */
    envDir: frontendEnvDir,
    resolve: {
      dedupe: ['react', 'react-dom', 'react-router-dom'],
      alias: {
        '@bigspring/shared': path.resolve(__dirname, '../shared')
      }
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
        name: 'shell',
        filename: 'remoteEntry.js',
        exposes: {
          './tenant': './src/tenant-context.tsx'
        },
        remotes: {
          authMfe: mfeRemote(env, 'VITE_AUTH_MFE_ORIGIN', 3001),
          chatMfe: mfeRemote(env, 'VITE_CHAT_MFE_ORIGIN', 3002),
          resultsMfe: mfeRemote(env, 'VITE_RESULTS_MFE_ORIGIN', 3003),
          historyMfe: mfeRemote(env, 'VITE_HISTORY_MFE_ORIGIN', 3004)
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
          'react-router-dom': {
            singleton: true,
            requiredVersion: '^6.0.0',
            version: '6.30.3'
          },
          '@apollo/client': {
            singleton: true,
            requiredVersion: '^3.8.0',
            version: '3.14.1'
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
      port: 3000,
      strictPort: true,
      cors: true,
      allowedHosts: true,
      headers: {
        'Access-Control-Allow-Origin': '*'
      }
    },
    preview: {
      port: 3000,
      strictPort: true,
      cors: true,
      allowedHosts: true,
      headers: {
        'Access-Control-Allow-Origin': '*'
      }
    }
  }
})
