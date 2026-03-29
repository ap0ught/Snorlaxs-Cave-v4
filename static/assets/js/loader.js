/**
 * @file loader.js
 * @description Legacy proxy URL-bar controller used by the older `loader.html` interface.
 *
 * Handles URL bar input, URL encoding/decoding via the Ultraviolet XOR codec,
 * iframe navigation (back, forward, reload, fullscreen), opening pages in about:blank,
 * and injecting Eruda DevTools into the proxied iframe.
 *
 * @deprecated This file targets the Ultraviolet proxy API (`Ultraviolet.codec.xor`).
 * It is retained for compatibility with the legacy `/portal` route. New code should
 * use the Scramjet-based `agloader.js` instead.
 */

/** @type {HTMLElement|null} The top URL navigation bar element. */
const urlBar = document.querySelector("#urlBar")

/** @type {HTMLIFrameElement|null} The proxy iframe element. */
const siteUrl = document.querySelector("#siteurl");

/** @type {HTMLInputElement|null} The URL input field in the navigation bar. */
const urlInput = document.querySelector("#urlInput");

/** @type {string|null} The XOR-encoded URL retrieved from localStorage on load. */
let encodedUrl = localStorage.getItem("encodedUrl");

var selectedTheme = localStorage.getItem('selectedOption');
var bgUrl = localStorage.getItem('bgUrl');
siteUrl.addEventListener("load", handleLoadEvent);
siteUrl.addEventListener("srcchange", handleSrcChangeEvent);
document.querySelector("#urlInput").addEventListener("keypress", handleEnterKeyPress);

/**
 * Intercepts assignments to `iframe.src` so that a custom `srcchange` event is dispatched
 * whenever the iframe's source URL changes programmatically.
 */
Object.defineProperty(siteUrl, 'src', {
    set: function(value) {
        this.setAttribute('src', value);
        this.dispatchEvent(new Event('srcchange'));
    }
});

urlInput.value = Ultraviolet.codec.xor.decode(encodedUrl);

/**
 * Handles the iframe `load` event. Decodes the current iframe URL and updates
 * the URL bar input to show the human-readable address.
 *
 * @this {HTMLIFrameElement}
 */
function handleLoadEvent() {
    const decodedPart = getUrlDecodedPart(this.contentWindow.location.href);
    urlInput.value = decodedPart || '';
}

/**
 * Handles the custom `srcchange` event fired when `siteUrl.src` is set programmatically.
 * Decodes the new URL and updates the URL bar input.
 *
 * @this {HTMLIFrameElement}
 */
function handleSrcChangeEvent() {
    urlInput.value = getUrlDecodedPart(this.contentWindow.location.href) || '';
}

/**
 * Reads the URL from the address input, normalises it (adds protocol or wraps in a
 * Google search if needed), encodes it with the Ultraviolet XOR codec, and sets it
 * as the iframe's src so Ultraviolet can proxy it.
 */
function updateIframeUrl() {
    var inputUrl = document.querySelector("#urlInput").value.trim();
    var iframe = document.querySelector("#siteurl");
    if (/^(https?|ftp):\/\/[^\s/$.?#].[^\s]*$/.test(inputUrl)) {
        iframe.src = '/service/' + Ultraviolet.codec.xor.encode(inputUrl);
    } else {
        iframe.src = '/service/' + Ultraviolet.codec.xor.encode(inputUrl.includes('.') ? 'https://' + inputUrl : 'https://www.google.com/search?q=' + encodeURIComponent(inputUrl));
    }
}

/**
 * Handles `keypress` events on the URL input. Calls {@link updateIframeUrl} when
 * the Enter key is pressed.
 *
 * @param {KeyboardEvent} event - The keyboard event fired by the input field.
 */
function handleEnterKeyPress(event) {
    if (event.key === "Enter") {
        updateIframeUrl();
    }
}

/**
 * Extracts and XOR-decodes the proxied URL from an Ultraviolet service URL.
 * Ultraviolet service URLs follow the format `/service/<encoded-url>`.
 *
 * @param {string} url - The full href of the iframe's content window.
 * @returns {string|null} The decoded original URL, or `null` if not a service URL.
 */
function getUrlDecodedPart(url) {
    const decodedPart = url.split("/service/")[1];
    return decodedPart ? Ultraviolet.codec.xor.decode(decodedPart.replace(/\?/g, '=')) : null;
}

/**
 * Checks whether a string should be treated as a search query rather than a URL.
 *
 * @param {string} [val=""] - The user-entered string to test.
 * @returns {boolean} `true` if the value should be sent to a search engine.
 */
function isSearchQuery(val = "") {
    return (!/\./.test(val) && !val.startsWith("http://") && !val.startsWith("https://")) ||
        /^\S+$/.test(val);
}

/** @type {boolean} Tracks whether the Eruda DevTools panel is currently loaded. */
var devToolsLoaded = false;

/**
 * Toggles the [Eruda](https://github.com/liriliri/eruda) mobile DevTools console
 * inside the proxied iframe. Loads and initialises Eruda on first call; removes it on
 * the second call (toggle behaviour).
 */
function devTools() {
  var siteIframe = document.getElementById('siteurl');
  if (siteIframe) {
    var innerDoc = siteIframe.contentDocument || siteIframe.contentWindow.document;
    var eruda = innerDoc.getElementById('eruda');

    if (!devToolsLoaded) {
      if (!eruda) {
        var erudaScript = document.createElement('script');
        erudaScript.src = "//cdn.jsdelivr.net/npm/eruda";
        erudaScript.onload = function() {
          var initScript = document.createElement('script');
          initScript.innerHTML = "eruda.init();eruda.show();";
          innerDoc.head.appendChild(initScript);
        };

        innerDoc.head.appendChild(erudaScript);
      }
    } else {
      if (eruda) {
        eruda.remove();
      }
    }
    devToolsLoaded = !devToolsLoaded;
  } else {
    console.error('Failed to load DevTools!');
  }
}

/* url bar functions */

/**
 * Opens the currently proxied page in a new about:blank tab wrapped in a full-screen iframe,
 * then redirects the current tab to Google to complete the cloaking.
 */
function openWindow() {
    function openTabWithIframe(url) {
        const newTab = window.open('about:blank', '_blank');
        if (newTab) {
            const iframe = document.createElement('iframe');
            iframe.id = 'siteurl';
            iframe.src = url;
            iframe.style.position = 'fixed';
            iframe.style.inset = '0px';
            iframe.style.outline = 'none';
            iframe.style.border = 'none';
            iframe.style.height = '100%';
            iframe.style.width = '100%';
            iframe.style.overflow = 'hidden';
            newTab.document.body.appendChild(iframe);
        } else {
            console.error('Failed to open a new tab.');
        }
    }
    const abFrame = document.getElementById('siteurl');
    const currentSrc = abFrame.contentWindow.location.href;
    const targetUrl = currentSrc;
    openTabWithIframe(targetUrl);
    location.href = 'https://google.com';
}

var iframe = siteUrl;

/**
 * Toggles fullscreen mode on the proxy iframe element.
 */
function toggleFs() {
    if (!document.fullscreenElement) {
        iframe.requestFullscreen().catch(err => {
            console.error(`Error attempting to enable full-screen mode: ${err.message}`);
        });
    } else {
        document.exitFullscreen();
    }
}

/**
 * Hides the URL bar and expands the iframe to fill the full viewport height.
 */
function hideBar() {
    urlBar.style.display = 'none';
    siteUrl.style.height = '100vh';
}

/**
 * Reloads the page currently displayed inside the proxy iframe.
 */
function reload() {
    iframe.contentWindow.location.reload();
}

/**
 * Navigates the proxy iframe one step forward in its browsing history.
 */
function forward() {
    iframe.contentWindow.history.go(1);
}

/**
 * Navigates the proxy iframe one step back in its browsing history.
 */
function back() {
    iframe.contentWindow.history.go(-1);
}

/**
 * Redirects the main window back to the home page (`/`).
 */
function exit() {
    location.href = '/';
}
