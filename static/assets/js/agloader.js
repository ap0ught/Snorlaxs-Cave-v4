/**
 * @file agloader.js
 * @description URL-bar controller for the Scramjet proxy dashboard (`agloader.html`).
 *
 * Manages the navigation toolbar displayed at the top of the proxy viewport, providing
 * browser-like controls (back, forward, reload, fullscreen, DevTools) as well as
 * helpers for opening the proxied page in an about:blank tab and returning home.
 *
 * This script works alongside the inline Scramjet initialisation in `agloader.html`
 * which exposes `window.currentFrame` (the active ScramjetFrame instance).
 */

/** @type {HTMLElement|null} The top navigation/URL bar element. */
const urlBar = document.querySelector("#urlBar")

/** @type {HTMLIFrameElement|null} The iframe inside the proxy container (used in some views). */
const siteUrl = document.querySelector("#proxy-container iframe");

/** @type {HTMLInputElement|null} The URL search/address input in the URL bar. */
const searchInput = document.querySelector("#search");

/**
 * Checks whether a given string is a valid URL (has a protocol or contains a dot).
 *
 * @param {string} [val=""] - The string to test.
 * @returns {boolean} `true` if the value looks like a URL.
 */
function isUrl(val = "") {
    if (/^http(s?):\/\//.test(val) || (val.includes(".") && val.substr(0, 1) !== " ")) {
        return true;
    }
    return false;
}

/**
 * Opens the currently displayed proxied page in a new about:blank tab wrapped in an iframe.
 * After opening, the current tab navigates to Google to complete the cloaking effect.
 */
function openWindow() {
    if (window.currentFrame && window.currentFrame.frame) {
        const currentSrc = window.currentFrame.frame.contentWindow.location.href;
        window.open(currentSrc, '_blank');
    }
}

/**
 * Toggles fullscreen mode for the proxy container element.
 * Requests fullscreen if not already in fullscreen; exits fullscreen otherwise.
 */
function toggleFs() {
    const container = document.getElementById('proxy-container');
    if (container) {
        if (!document.fullscreenElement) {
            container.requestFullscreen();
        } else {
            document.exitFullscreen();
        }
    }
}

/**
 * Hides the URL bar and expands the proxy container to fill the full viewport height.
 */
function hideBar() {
    if (urlBar) urlBar.style.display = 'none';
    const container = document.getElementById('proxy-container');
    if (container) {
        container.style.top = '0';
        container.style.height = '100vh';
    }
}

/**
 * Reloads the page currently loaded inside the Scramjet proxy frame.
 */
function reload() {
    if (window.currentFrame && window.currentFrame.frame) {
        window.currentFrame.frame.contentWindow.location.reload();
    }
}

/**
 * Navigates the proxy frame one step forward in its browsing history.
 */
function forward() {
    if (window.currentFrame && window.currentFrame.frame) {
        window.currentFrame.frame.contentWindow.history.go(1);
    }
}

/**
 * Navigates the proxy frame one step back in its browsing history.
 */
function back() {
    if (window.currentFrame && window.currentFrame.frame) {
        window.currentFrame.frame.contentWindow.history.go(-1);
    }
}

/**
 * Clears the stored proxy URL from localStorage and redirects the user to the home page.
 */
function exit() {
    localStorage.removeItem('agUrl');
    location.href = '/';
}

/**
 * Injects the [Eruda](https://github.com/liriliri/eruda) mobile DevTools console into the
 * proxied page's document. If Eruda is already loaded it is destroyed (toggled off).
 */
function devTools() {
    if (window.currentFrame && window.currentFrame.frame) {
        const innerDoc = window.currentFrame.frame.contentDocument || window.currentFrame.frame.contentWindow.document;
        if (!window.eruda) {
            const script = document.createElement('script');
            script.src = "//cdn.jsdelivr.net/npm/eruda";
            script.onload = () => eruda.init();
            innerDoc.head.appendChild(script);
        } else {
            eruda.destroy();
        }
    }
}
