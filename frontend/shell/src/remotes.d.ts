declare module 'authMfe/AuthWizard' {
  import type { FC } from 'react'
  const AuthWizard: FC
  export default AuthWizard
}

declare module 'historyMfe/CitationPanel' {
  import type { FC } from 'react'
  const CitationPanel: FC
  export default CitationPanel
}

declare module 'chatMfe/ChatArea' {
  import type { FC } from 'react'
  const ChatArea: FC
  export default ChatArea
}

declare module 'authMfe/PlayFilterList' {
  import type { FC } from 'react'
  export interface PlayFilterListProps {
    plays: { id: string; title: string }[]
    selectedPlayId: string | null
    onSelectPlay: (id: string | null) => void
  }
  const PlayFilterList: FC<PlayFilterListProps>
  export default PlayFilterList
}
