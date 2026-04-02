export function WizardHeader() {
  return (
    <div className="relative overflow-hidden bg-gradient-to-br from-purple-600 via-purple-700 to-purple-900 px-6 pb-9 pt-10 text-center">
      <div
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 20%, white 0%, transparent 45%), radial-gradient(circle at 80% 0%, rgba(255,255,255,0.25) 0%, transparent 40%)'
        }}
      />
      <div className="relative">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-lg font-bold tracking-tight text-purple-600 shadow-lg shadow-purple-950/25 ring-1 ring-white/60">
          BS
        </div>
        <h1 className="mt-4 text-[1.35rem] font-semibold leading-tight tracking-tight text-white">
          Welcome to BigSpring
        </h1>
        <p className="mt-2 text-sm font-medium text-purple-100/95">
          Knowledge-to-Action Search
        </p>
      </div>
    </div>
  )
}
