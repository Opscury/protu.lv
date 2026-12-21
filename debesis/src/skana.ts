// A plucked string per star (Karplus-Strong). D minor without the notes that could clash, two octaves.
const SCALE = [146.83, 164.81, 174.61, 196, 220, 293.66, 329.63, 349.23, 392, 440]
let ctx: AudioContext | null = null
let out: GainNode | null = null
const strings = new Map<number, AudioBuffer>()
export const sound = { on: true }

/** Must first be called from a click, browsers keep sound off until then. */
export function wake() {
  if (!sound.on) return
  try {
    ctx ??= new AudioContext()
    if (!out) {
      out = ctx.createGain()
      out.gain.value = 0.22
      out.connect(ctx.destination)
    }
    void ctx.resume()
  } catch {
    sound.on = false
  }
}
function string(note: number): AudioBuffer {
  const had = strings.get(note)
  if (had) return had
  const rate = ctx!.sampleRate
  const period = Math.round(rate / SCALE[note])
  const b = ctx!.createBuffer(1, rate * 2.4, rate)
  const d = b.getChannelData(0)
  for (let i = 0; i < period; i++) d[i] = Math.random() * 2 - 1
  for (let i = period; i < d.length; i++) d[i] = 0.4985 * (d[i - period] + d[i - period + 1])
  for (let i = 0; i < rate * 0.3; i++) d[d.length - 1 - i] *= i / (rate * 0.3)
  strings.set(note, b)
  return b
}
/** height 0..1: south is low, north is high. */
export function pluck(height: number) {
  if (!sound.on || !ctx || !out || ctx.state !== 'running') return
  const s = ctx.createBufferSource()
  s.buffer = string(Math.max(0, Math.min(SCALE.length - 1, Math.round(height * (SCALE.length - 1)))))
  s.connect(out)
  s.start()
}
