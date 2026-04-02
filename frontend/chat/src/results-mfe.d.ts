declare module 'resultsMfe/DynamicResultRenderer' {
  import type { FC } from 'react'

  export interface DynamicResultRendererProps {
    blocks: {
      type: string
      data?: unknown
    }[]
    messageContent: string
    isStreaming: boolean
  }

  const DynamicResultRenderer: FC<DynamicResultRendererProps>
  export default DynamicResultRenderer
}
