(() => {
  const en = document.documentElement.lang === "en";
  const list = document.getElementById("mur-bandi-list");
  const type = document.getElementById("bandi-type");
  const sector = document.getElementById("bandi-sector");
  const reset = document.getElementById("bandi-reset");
  const count = document.getElementById("bandi-count");
  function filter() {
    const cards = list.querySelectorAll(".mur-bando");
    let found = 0;
    for (const card of cards) {
      const match = (selector, value) => !value ||
        Array.from(card.querySelectorAll(selector)).some(tag => tag.textContent.trim() === value);
      card.hidden = !match(".mur-bando-type", type.value) || !match(".mur-bando-gsps", sector.value);
      if (!card.hidden) found++;
    }
    reset.disabled = !type.value && !sector.value;
    count.textContent = found ? (en ? found + " of " : found + " su ") + cards.length :
      (en ? "No matching calls" : "Nessun bando corrispondente");
  }
  type.addEventListener("change", filter);
  sector.addEventListener("change", filter);
  list.addEventListener("bandi-updated", filter);
  reset.addEventListener("click", () => {
    type.value = sector.value = "";
    filter();
    type.focus();
  });
  filter();
})();
