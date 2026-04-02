import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import federation from '@originjs/vite-plugin-federation'
import { frontendEnvDir } from '../vite.mfe-urls'

export default defineConfig({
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
      name: 'resultsMfe',
      filename: 'remoteEntry.js',
      exposes: {
        './DynamicResultRenderer': './src/components/DynamicResultRenderer.tsx',
        './DataTableBlock': './src/components/DataTableBlock.tsx',
        './VideoClipBlock': './src/components/VideoClipBlock.tsx',
        './GuardrailBlock': './src/components/GuardrailBlock.tsx',
        './NoDataBlock': './src/components/NoDataBlock.tsx'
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
        }
      }
    })
  ],
  server: {
    port: 3003,
    strictPort: true,
    cors: true,
    allowedHosts: true,
    headers: {
      'Access-Control-Allow-Origin': '*'
    }
  },
  preview: {
    port: 3003,
    strictPort: true,
    cors: true,
    allowedHosts: true,
    headers: {
      'Access-Control-Allow-Origin': '*'
    }
  }
})
