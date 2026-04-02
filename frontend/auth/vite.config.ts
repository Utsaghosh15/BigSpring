import path from 'node:path'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import federation from '@originjs/vite-plugin-federation'
import { frontendEnvDir, mfeRemote } from '../vite.mfe-urls'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, frontendEnvDir, '')
  return {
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
        name: 'authMfe',
        filename: 'remoteEntry.js',
        exposes: {
          './AuthWizard': './src/components/AuthWizard.tsx',
          './PlayFilterList': './src/components/PlayFilterList.tsx'
        },
        remotes: {
          shell: mfeRemote(env, 'VITE_SHELL_ORIGIN', 3000)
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
          }
        }
      })
    ],
    server: {
      port: 3001,
      strictPort: true,
      cors: true,
      allowedHosts: true,
      headers: {
        'Access-Control-Allow-Origin': '*'
      }
    },
    preview: {
      port: 3001,
      strictPort: true,
      cors: true,
      allowedHosts: true,
      headers: {
        'Access-Control-Allow-Origin': '*'
      }
    }
  }
})
