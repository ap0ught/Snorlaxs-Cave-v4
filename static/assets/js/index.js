/**
 * @file index.js (client)
 * @description Proxy search form handler used on pages that embed a simple search form
 * (not the full dashboard). Listens for the form's submit event, normalises the URL
 * or search query entered by the user, stores it in localStorage, and redirects to the
 * proxy dashboard at `/dashboard`.
 */

/** @type {HTMLFormElement|null} The proxy search form element. */
const form = document.querySelector("form");

/** @type {HTMLInputElement|null} The URL/search text input inside the form. */
const input = document.querySelector("input");

if (form) {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    let url = input.value.trim();
    // If the value looks like a domain (contains a dot but no protocol), prepend http://
    if (!/^http(s?):\/\//.test(url) && (url.includes(".") && url.substr(0, 1) !== " ")) {
      url = "http://" + url;
    } else if (!url.includes(".")) {
      // Otherwise treat it as a search query
      url = "https://www.google.com/search?q=" + url;
    }
    localStorage.setItem("agUrl", url);
    location.href = "/dashboard";
  });
}
