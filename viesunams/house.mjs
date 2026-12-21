// Viss, kas viesu namam ir savs: teksti, istabas, cenas, krāsas. Jaunam klientam maina tikai šo failu un photos/.
// Katrs teksts ir [latviski, angliski].

export const house = {
  // demo: true rāda parauga joslu, izdomātu aizņemtību un saimnieka skatu, un forma neko nesūta.
  demo: true,
  site: 'https://viesunams.protu.lv',
  name: 'Ceriņkrasti',
  timeZone: 'Europe/Riga',
  maxNights: 21,
  /** Kur forma sūta pieprasījumu (POST, JSON). Paraugā netiek lietots. */
  formEndpoint: '/api/pieprasijums',
  /** Failu raksta server/ical_sync.py. Paraugā netiek lietots. */
  availabilityUrl: '/brivs.json',
  email: 'rezervacijas@cerinkrasti.example',
  address: ['Zemgalē, upes krastā', 'By the river in Zemgale, Latvia'],

  theme: {
    paper: '#f5f4f8',
    card: '#ffffff',
    ink: '#2a2138',
    soft: '#645b73',
    line: '#dcd7e5',
    accent: '#6a4796',
    'accent-deep': '#4f3275',
    tint: '#e9e0f3',
    leaf: '#23443a',
    'leaf-ink': '#eef3ec',
  },

  title: ['Viesu nams “Ceriņkrasti” · istabas, pirts un brīvie datumi', 'Ceriņkrasti guest house · rooms, sauna and free dates'],
  description: [
    'Parauga vietne viesu namam: četras istabas, cenas, brīvo datumu kalendārs un rezervācijas pieprasījums tieši saimniekam.',
    'A sample guest house website: four rooms, prices, a calendar of free dates and a booking request straight to the owner.',
  ],

  headline: ['Viesu nams ceriņu dārzā pie upes', 'A guest house in a lilac garden by the river'],
  lead: [
    'Četras istabas, brokastis no pašu dārza un pirts ar malku. Rakstāt tieši saimniekiem, un atbildam tajā pašā dienā.',
    'Four rooms, breakfast from our own garden and a wood-fired sauna. You write straight to the owners, and we answer the same day.',
  ],

  season: { from: '06-01', to: '08-31', label: ['jūnijs–augusts', 'June–August'] },

  rooms: [
    {
      id: 'darza', photo: 'room-1', guests: 2,
      name: ['Dārza istaba', 'Garden room'],
      facts: ['Divguļamā gulta · sava vannasistaba · 1. stāvs', 'Double bed · own bathroom · ground floor'],
      text: ['Logs uz ceriņiem un sava ieeja no terases.', 'A window onto the lilacs and its own door from the terrace.'],
      price: { base: 52, weekend: 62, season: 68 },
    },
    {
      id: 'upes', photo: 'room-2', guests: 2,
      name: ['Upes istaba', 'River room'],
      facts: ['Divas gultas, ko var sabīdīt · sava vannasistaba', 'Two beds that push together · own bathroom'],
      text: ['No rīta te ir saule, un pa logu redz upi.', 'Morning sun, and the river from the window.'],
      price: { base: 55, weekend: 65, season: 72 },
    },
    {
      id: 'beninu', photo: 'room-3', guests: 3,
      name: ['Bēniņu istaba', 'Attic room'],
      facts: ['Divguļamā gulta un dīvāns · sava duša · 2. stāvs', 'Double bed and a sofa bed · own shower · upstairs'],
      text: ['Zem jumta sijām un ar kamīnu. Klusākā istaba mājā.', 'Under the roof beams, with a fireplace. The quietest room in the house.'],
      price: { base: 58, weekend: 70, season: 78 },
    },
    {
      id: 'klets', photo: 'room-4', guests: 5,
      name: ['Klētiņa', 'The granary'],
      facts: ['Atsevišķa mājiņa · 5 vietas · virtuve un krāsns', 'Separate cabin · sleeps 5 · kitchen and stove'],
      text: ['Ģimenei vai draugiem, 40 soļus no upes.', 'For a family or friends, 40 steps from the river.'],
      price: { base: 95, weekend: 120, season: 135 },
    },
  ],

  extras: [
    { id: 'brokastis', per: 'guest-night', price: 9, name: ['Brokastis', 'Breakfast'], unit: ['9 € par viesi dienā', '€9 per guest per day'] },
    { id: 'pirts', per: 'stay', price: 45, name: ['Pirts vakars', 'Sauna evening'], unit: ['45 € par vakaru, līdz 6 cilvēkiem', '€45 per evening, up to 6 people'] },
  ],

  place: [
    { photo: 'breakfast', title: ['Brokastis', 'Breakfast'], text: ['Maize, olas, biezpiens un ievārījums. Galds ir klāts no astoņiem, bet, ja izbraucat agrāk, sakiet, un ieliksim līdzi.', 'Bread, eggs, curd cheese and jam. The table is laid from eight. Leaving earlier? Tell us and we’ll pack it for you.'] },
    { photo: 'sauna', title: ['Pirts', 'Sauna'], text: ['Kurinām ar malku, tāpēc pasakiet trīs stundas iepriekš. Slotiņas un dvieļi ir uz vietas.', 'We heat it with wood, so give us three hours’ notice. Birch whisks and towels are there.'] },
    { photo: 'river', title: ['Upe', 'River'], text: ['Laipa ir dārza galā. Divi SUP dēļi un laiva viesiem ir bez maksas.', 'There’s a jetty at the end of the garden. Two paddleboards and a boat are free for guests.'] },
  ],

  facts: [
    { q: ['Ierašanās', 'Arrival'], a: ['no 15.00, vēlāk pēc vienošanās', 'from 15:00, later by arrangement'] },
    { q: ['Izbraukšana', 'Departure'], a: ['līdz 11.00', 'by 11:00'] },
    { q: ['Suņi', 'Dogs'], a: ['drīkst Dārza istabā un Klētiņā', 'welcome in the Garden room and the granary'] },
    { q: ['Atcelšana', 'Cancelling'], a: ['bez maksas līdz 7 dienām pirms ierašanās', 'free up to 7 days before arrival'] },
    { q: ['Samaksa', 'Payment'], a: ['uz vietas ar karti vai skaidrā naudā', 'on site, by card or cash'] },
  ],
}

/** Fotogrāfijas: fails, attēla apraksts, autors un avots (parādās lapas apakšā). */
export { photos } from './photos/photos.mjs'
