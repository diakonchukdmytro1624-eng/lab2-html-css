"use strict";

const THEME_KEY = "theme";

/* Опис схем JSON-джерел: які поля обов'язкові і як показати елемент списку */
const JSON_SCHEMAS = {
  "comments.json": { fields: ["name", "comment"], render: item => [item.name, item.comment] },
  "news.json": { fields: ["network", "headline"], render: item => [item.network, item.headline] },
  "schedule.json": { fields: ["slot", "title"], render: item => [item.slot, item.title] },
};

/* ---------- Тема оформлення ---------- */

function applyTheme(theme) {
  const dark = theme === "dark";
  document.body.classList.toggle("dark-theme", dark);
  document.body.classList.toggle("light-theme", !dark);
  document.querySelector("#theme-toggle").setAttribute("aria-pressed", String(dark));
}

function toggleTheme() {
  const dark = !document.body.classList.contains("dark-theme");
  applyTheme(dark ? "dark" : "light");
  try {
    localStorage.setItem(THEME_KEY, dark ? "dark" : "light");
  } catch (error) {
    console.warn("Не вдалося зберегти тему:", error);
  }
}

function restoreTheme() {
  let saved = null;
  try {
    saved = localStorage.getItem(THEME_KEY);
  } catch (error) {
    console.warn("localStorage недоступне:", error);
  }
  if (saved === "dark" || saved === "light") {
    applyTheme(saved);
  }
}

/* ---------- Привітання ---------- */

function updateGreeting(event) {
  const name = event.target.value.trim();
  document.querySelector("#greeting").textContent = name ? `Вітаємо, ${name}!` : "";
}

/* ---------- Коментарі ---------- */

function createListItem(title, text) {
  const item = document.createElement("li");
  const heading = document.createElement("strong");
  const paragraph = document.createElement("p");
  heading.textContent = title;
  paragraph.textContent = text;
  item.appendChild(heading);
  item.appendChild(paragraph);
  return item;
}

function addComment(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const authorField = form.elements.namedItem("author");
  const textField = form.elements.namedItem("comment");
  const author = authorField.value.trim();
  const text = textField.value.trim();
  if (!author || !text) return;

  document.querySelector("#comments").appendChild(createListItem(author, text));
  form.reset();
  authorField.focus();
}

/* ---------- Завантаження HTML-фрагмента ---------- */

function loadHtml(event) {
  const button = event.currentTarget;
  const status = document.querySelector("#html-status");
  const container = document.querySelector("#html-content");
  const url = document.querySelector("#html-source").value;

  button.disabled = true;
  status.className = "status status-loading";
  status.textContent = "Завантаження...";
  container.replaceChildren();

  fetch(url)
    .then(response => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.text();
    })
    .then(html => {
      // Допустимо лише для контрольованого навчального фрагмента.
      container.innerHTML = html;
      status.className = "status status-ok";
      status.textContent = "HTML завантажено.";
    })
    .catch(error => {
      status.className = "status status-error";
      status.textContent = `Не вдалося завантажити дані (${error.message}).`;
      console.error("Помилка завантаження HTML:", error);
    })
    .finally(() => {
      button.disabled = false;
    });
}

/* ---------- Завантаження JSON і побудова списку ---------- */

function schemaFor(url) {
  const file = url.split("/").pop();
  return JSON_SCHEMAS[file] || JSON_SCHEMAS["comments.json"];
}

function isValidData(data, schema) {
  return Array.isArray(data) && data.every(item =>
    item !== null && typeof item === "object" &&
    schema.fields.every(field => typeof item[field] === "string")
  );
}

async function loadJson(event) {
  const button = event.currentTarget;
  const status = document.querySelector("#json-status");
  const container = document.querySelector("#json-content");
  const url = document.querySelector("#json-source").value;
  const schema = schemaFor(url);

  button.disabled = true;
  status.className = "status status-loading";
  status.textContent = "Завантаження...";
  container.replaceChildren();

  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (!isValidData(data, schema)) {
      throw new Error("Невідповідна структура JSON");
    }

    const fragment = document.createDocumentFragment();
    for (const item of data) {
      const [title, text] = schema.render(item);
      fragment.appendChild(createListItem(title, text));
    }
    container.appendChild(fragment);
    status.className = "status status-ok";
    status.textContent = data.length ? `JSON завантажено: ${data.length} записів.` : "Даних немає.";
  } catch (error) {
    status.className = "status status-error";
    status.textContent = `Не вдалося завантажити дані (${error.message}).`;
    console.error("Помилка завантаження JSON:", error);
  } finally {
    button.disabled = false;
  }
}

/* ---------- Прив'язування обробників ---------- */

function bindHandlers() {
  document.querySelector("#theme-toggle").addEventListener("click", toggleTheme);
  document.querySelector("#visitor-name").addEventListener("input", updateGreeting);
  document.querySelector("#comment-form").addEventListener("submit", addComment);
  document.querySelector("#load-html").addEventListener("click", loadHtml);
  document.querySelector("#load-json").addEventListener("click", loadJson);
}

document.addEventListener("DOMContentLoaded", () => {
  restoreTheme();
  bindHandlers();
});
