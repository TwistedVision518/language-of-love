// Integrated Spotify embed player for "By Your Side".
// Loaded lazily on first click and kept mounted when collapsed so playback
// continues seamlessly while exploring the bouquet and languages.
const EMBED_URL =
  'https://open.spotify.com/embed/track/7H3ojI1BsVy0dEJENqMt1k?utm_source=generator&theme=0'

export function enableMusic() {
  const button = document.querySelector<HTMLButtonElement>('#music')!
  const player = document.querySelector<HTMLElement>('#player')!
  const mount = document.querySelector<HTMLElement>('#player-frame')!
  const close = document.querySelector<HTMLButtonElement>('#player-close')!

  let mounted = false

  function ensureEmbed() {
    if (mounted) return
    mounted = true
    const iframe = document.createElement('iframe')
    iframe.src = EMBED_URL
    iframe.title = 'Spotify player: By Your Side'
    iframe.width = '100%'
    iframe.height = '152'
    iframe.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture'
    iframe.loading = 'eager'
    mount.append(iframe)
  }

  function setOpen(open: boolean) {
    if (open) {
      ensureEmbed()
      document.body.dataset.music = 'active'
    }
    player.dataset.open = open ? 'true' : 'false'
    player.inert = !open
    button.ariaPressed = String(open)
    button.title = button.ariaLabel = open ? 'Hide music player' : 'Play music'
  }

  player.inert = true

  button.onclick = () => {
    setOpen(player.dataset.open !== 'true')
  }
  close.onclick = () => setOpen(false)
}
