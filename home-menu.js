(() => {
  const menu = document.querySelector('.home-menu');
  if (!menu) return;
  const links = [...menu.querySelectorAll('a')];
  let reset;
  const select = link => {
    clearTimeout(reset);
    links.forEach(item => item.classList.toggle('is-selected', item === link));
  };
  menu.classList.add('is-ready');
  links[0].removeAttribute('aria-current');
  select(links[0]);
  menu.addEventListener('pointerover', event => {
    const link = event.target.closest('a');
    if (link && menu.contains(link)) select(link);
  });
  menu.addEventListener('pointerenter', () => clearTimeout(reset));
  menu.addEventListener('pointerleave', () => {
    reset = setTimeout(() => select(menu.contains(document.activeElement) ? document.activeElement : links[0]), 220);
  });
  menu.addEventListener('focusin', event => select(event.target));
  menu.addEventListener('focusout', () => {
    reset = setTimeout(() => { if (!menu.contains(document.activeElement) && !menu.matches(':hover')) select(links[0]); }, 220);
  });
})();
