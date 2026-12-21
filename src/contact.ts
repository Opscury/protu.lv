const FORMSPREE_ENDPOINT = 'https://formspree.io/f/xgaeogwv'

/** Pašhostēts pasts (Stalwart uz netcup VPS, mail.protu.lv). */
export const CONTACT_EMAIL = 'valdis@protu.lv'

/** Nosūta formu uz Valda pastu; met kļūdu, ja neizdodas. */
export async function sendForm(data: FormData) {
  const response = await fetch(FORMSPREE_ENDPOINT, {
    method: 'POST',
    body: data,
    headers: { Accept: 'application/json' },
  })
  if (!response.ok) throw new Error('Form submission failed')
}
