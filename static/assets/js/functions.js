/**
 * @file functions.js
 * @description Shared utility functions used across all pages of Snorlax's Cave.
 * Provides helpers for navigating to proxied content, customising the tab appearance,
 * about:blank cloaking, background management, and social/community links.
 */

/**
 * Opens a game or app in the proxy dashboard.
 * Stores the app identifier and target URL in localStorage before redirecting.
 *
 * @param {string} url - The bare hostname/path of the target (without protocol).
 * @param {string} ag  - An identifier for the current app/game used for state tracking.
 */
function apps(url, ag) {
    localStorage.setItem('currentAg', ag);
    localStorage.setItem('agUrl', 'https://' + url);
    location.href = '/dashboard';
}

/**
 * Opens any URL in the proxy dashboard.
 * Stores the target URL in localStorage and redirects to /dashboard.
 *
 * @param {string} url - The bare hostname/path of the target (without protocol).
 */
function openLink(url) {
    localStorage.setItem('agUrl', 'https://' + url);
    location.href = '/dashboard';
}

/**
 * Navigates to a relative path on the same origin.
 *
 * @param {string} url - A relative URL path (e.g. '/math').
 */
function send(url) {
    location.href = window.location.origin + url;
}

/**
 * Redirects the user to the Snorlax's Cave Discord server.
 */
function ourDiscord() {
    window.location.href = 'https://discord.gg/zNMw3vKbFE';
}

/**
 * Redirects the user to the Snorlax's Cave Patreon page.
 */
function patreon() {
    window.location.href = 'https://patreon.com/SnorlaxCave';
}

/**
 * Redirects the user to the Snorlax's Cave contact email.
 */
function email() {
    window.location.href = 'birdy@snorlaxscave.site';
}

/**
 * Redirects the user to the Snorlax's Cave GitHub organisation.
 */
function ourgithub() {
    window.location.href = 'https://github.com/Snorlaxs-Cave/Snorlaxs-Cave-v2';
}

/**
 * Changes the page background to a solid colour by storing the value in localStorage
 * and reloading the page so the background check scripts pick it up.
 *
 * @param {string} color - A CSS colour value (e.g. '#ff0000' or 'red').
 */
function bgChange(color) {
    localStorage.setItem("color", color)
    window.location = window.location
}

/**
 * Applies a URL-based background image entered by the user.
 * Reads the value of the element with id="imageUrl", persists it in localStorage,
 * then reloads the page so the background check scripts apply it.
 */
function setImageBackground() {
    var url = document.getElementById('imageUrl').value;
    localStorage.setItem("backgroundImage", url);
    window.location.reload();
}

/**
 * Updates the browser tab title to the value entered in the element with id="name".
 * The new name is persisted in localStorage so it survives page reloads.
 */
function setName() {
    const input = document.getElementById('name');
    const newTabName = input.value;

    document.title = newTabName;
    localStorage.setItem('tabName', newTabName);
}

/**
 * Cloaks the current page inside an about:blank tab using a full-screen iframe.
 * Opens a new about:blank window, writes an iframe pointing to the current URL,
 * then closes the original window so only the blank-looking tab remains visible.
 */
function cloak() {
    let url = window.location.href;
    var w = window.open("about:blank", "_blank");
    w.document.write('<iframe style="position: absolute;top: 0px;bottom: 0px;right: 0px;width: 100%;border: none;margin: 0;padding: 0;overflow: hidden;z-index: 99999;height: 100%;" src="' + url + '"></iframe>');
    window.close('', '_parent', '');
}
