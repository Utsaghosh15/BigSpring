export function companyInitialLetter(name: string): string {
  const t = name.trim()
  return t ? t[0]!.toUpperCase() : '?'
}

export function companyInitialClass(name: string): string {
  const n = name.toLowerCase()
  if (n.includes('veldra')) return 'bg-teal-500 text-white'
  if (n.includes('aetheris')) return 'bg-purple-500 text-white'
  if (n.includes('kyberon')) return 'bg-blue-500 text-white'
  if (n.includes('sentivue')) return 'bg-amber-500 text-white'
  if (n.includes('hexaloom')) return 'bg-slate-500 text-white'
  let h = 0
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h)
  const palette = [
    'bg-teal-500 text-white',
    'bg-indigo-500 text-white',
    'bg-rose-500 text-white',
    'bg-cyan-500 text-white'
  ]
  return palette[Math.abs(h) % palette.length]!
}
