interface UserMessageProps {
  content: string
}

export function UserMessage({ content }: UserMessageProps) {
  return (
    <div className="flex justify-end">
      <div
        className="max-w-[75%] rounded-2xl rounded-br-[4px] bg-purple-600 px-[14px] py-2.5 text-[13px] leading-normal text-white"
        style={{ lineHeight: 1.5 }}
      >
        {content}
      </div>
    </div>
  )
}
