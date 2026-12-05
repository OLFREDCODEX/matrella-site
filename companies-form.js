const mount = document.querySelector("#companies-frame");
const loadButton = document.querySelector("#companies-load");
const externalLink = document.querySelector("#companies-external");

function showForm(focus = false) {
  if (mount.firstElementChild) return;

  const url = new URL(externalLink.href);
  url.searchParams.set("embedded", "true");
  const frame = document.createElement("iframe");
  frame.title = mount.dataset.title;
  frame.loading = "lazy";
  frame.src = url.href;
  mount.append(frame);
  loadButton.hidden = true;
  if (focus) frame.focus();
}

loadButton.hidden = false;
loadButton.addEventListener("click", () => showForm(true));

document.addEventListener("matrella:forms-consent", (event) => {
  if (event.detail === true) {
    showForm();
  } else {
    mount.replaceChildren();
    loadButton.hidden = false;
  }
});
