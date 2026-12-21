type Umami = { track: (event: string, data?: Record<string, string>) => void }

/** Umami notikums; bez Umami (bloķēts, izstrādē) nedara neko. */
export function track(event: string, data?: Record<string, string>) {
  ;(window as Window & { umami?: Umami }).umami?.track(event, data)
}
