// Before the page is drawn: a visitor who chose the dark look never sees a flash of the light
// one. A file of its own, since the Content Security Policy allows no inline script. The choice
// itself is made and saved in src/look/look.ts.
try {
  if (localStorage.getItem('hall-of-fame:look') === '"dark"')
    document.documentElement.dataset.look = 'dark';
} catch {
  // no storage: the light look
}
