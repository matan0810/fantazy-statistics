// Before the page is drawn: a visitor who chose the dark look or another colour never sees a flash
// of the first one. A file of its own, since the Content Security Policy allows no inline script.
// The choices themselves are made and saved in src/look/look.ts.
try {
  const { dataset } = document.documentElement;
  if (localStorage.getItem('fantazy-statistics:look') === '"dark"') dataset.look = 'dark';
  const colour = /^"(blue|green|wine)"$/.exec(
    localStorage.getItem('fantazy-statistics:colour') ?? '',
  );
  if (colour) dataset.colour = colour[1];
} catch {
  // no storage: the light look, in gold
}
