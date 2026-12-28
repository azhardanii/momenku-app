/* Drawn for this app: every step icon shows the card, photo, or wall it changes. */
const P = {
  template: '<rect x="4" y="3.5" width="11" height="13.5" rx="1.5" transform="rotate(-9 9 10)"/><path class="f" d="M9.5 7h9.6c.8 0 1.4.6 1.4 1.4v11.2c0 .8-.6 1.4-1.4 1.4H9.5c-.8 0-1.4-.6-1.4-1.4V8.400c0-.8.6-1.400 1.400-1.400z"/><path d="M10.700 9.700h7.200v6.300h-7.200z"/>',
  foto: '<rect class="f" x="4" y="3" width="16" height="18" rx="1.600"/><path d="M7 6h10v9H7zM7 13l3-3.200 2.400 2.500 1.600-1.500 3 3"/>',
  latar: '<path class="f" d="M3.500 3.500h17v17h-17z"/><path d="M7.700 3.500v17M12 3.500v5M16.300 3.500v5M20.500 8.500v12"/><rect class="f" x="11" y="9" width="9" height="11.500" rx="1.200"/><path d="M13 11h5v5h-5z"/>',
  gaya: '<path class="f" d="M3 5.500h18v13H3z"/><path d="M8 5.500v13M16 5.500v13M3 9.800h5M3 14.200h5M16 9.800h5M16 14.200h5"/>',
  teks: '<path d="M3.500 17.500c4-1 6.500-6.500 7-13 1 5 1.500 9 2.500 13M5.500 13h6M15 17.500c.3-3.500 5-5 5-1.700M20 13.500c-.3 2 0 3.500 1 4M20 15.700c-1 2.300-4.500 2.800-5 1.300"/>',
  gerak: '<rect class="f" x="9.500" y="4" width="10" height="13" rx="1.400" transform="rotate(12 14 10)"/><path d="M6.500 6.500C4.500 9 4 12 5 15M3.500 4.500C1.500 9 1.500 13 3 17.500M8 20.500c2 .8 4.500.8 7 0"/>',
  play: '<path class="s" d="M8 5.200v13.600L19 12z"/>',
  pause: '<path class="s" d="M7 5h3.600v14H7zM13.400 5H17v14h-3.600z"/>',
  prev: '<path d="M14.500 5.500 8 12l6.500 6.500"/>',
  forward: '<path d="M9.500 5.500 16 12l-6.500 6.500"/>',
  undo: '<path d="M8.500 5 4 9.500 8.500 14M4.500 9.500H14a5.500 5.500 0 0 1 0 11h-3"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  dice: '<rect class="f" x="4" y="4" width="16" height="16" rx="3.500"/><path class="s" d="M8.500 7.300a1.200 1.200 0 1 0 0 2.400 1.200 1.200 0 0 0 0-2.400zM15.500 14.300a1.200 1.200 0 1 0 0 2.400 1.200 1.200 0 0 0 0-2.400zM12 10.800a1.200 1.200 0 1 0 0 2.400 1.200 1.200 0 0 0 0-2.400z"/>',
  save: '<path d="M12 4v11M7.500 11 12 15.500 16.500 11M5 20h14"/>',
}

export function icon(name) {
  const s = document.createElement('span')
  s.className = 'icon'
  s.setAttribute('aria-hidden', 'true')
  s.innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24">${P[name]}</svg>`
  return s
}
