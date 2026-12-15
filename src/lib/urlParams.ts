/** Rota parametrelerinden (string | string[]) yalnızca düz metin olanları alır; yinelenenlerde ilk değer geçerlidir. */
export function stringParams(params: Record<string, string | string[] | undefined>): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(params)) {
    const value = Array.isArray(v) ? v[0] : v
    if (typeof value === 'string') out[k] = value
  }
  return out
}
