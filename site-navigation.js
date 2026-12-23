// Games: the laboratory is currently available in Italian.
document.querySelectorAll('.site-menu > ul').forEach(menu => {
  menu.style.columnGap = 'clamp(8px, 1.2vw, 18px)';
  if (menu.querySelector('a[href="/games.html"]')) return;
  const item = document.createElement('li');
  const link = document.createElement('a');
  link.href = '/games.html';
  link.textContent = 'Games';
  if (document.documentElement.lang === 'en') link.setAttribute('hreflang', 'it');
  if (location.pathname === '/games.html') link.setAttribute('aria-current', 'page');
  item.append(link);
  const contact = Array.from(menu.children).find(li => li.querySelector('a[href="/contatti.html"], a[href="/en/contact.html"]'));
  menu.insertBefore(item, contact || null);
});

document.querySelectorAll(".site-menu").forEach((menu) => {
  const header = menu.closest(".nav");
  const mobile = header.querySelector(".nav-toggle");
  const research = menu.querySelector(".research-toggle");
  const links = document.getElementById(research.getAttribute("aria-controls"));

  function showResearch(open) {
    research.setAttribute("aria-expanded", String(open));
    links.hidden = !open;
  }

  function showMobile(open) {
    header.classList.toggle("nav-open", open);
    mobile?.setAttribute("aria-expanded", String(open));
    if (!open) showResearch(false);
  }

  research.addEventListener("click", () => showResearch(links.hidden));
  mobile?.addEventListener("click", () => showMobile(!header.classList.contains("nav-open")));
  document.addEventListener("click", (event) => {
    if (!header.contains(event.target)) showMobile(false);
    else if (!research.parentElement.contains(event.target)) showResearch(false);
  });
  header.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (!links.hidden) {
      showResearch(false);
      research.focus();
    } else if (header.classList.contains("nav-open")) {
      showMobile(false);
      mobile?.focus();
    }
  });
});
