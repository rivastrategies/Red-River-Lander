(function () {
    'use strict';

    var GA_ID = 'G-SX147Z4PL2';
    var CHOICE_KEY = 'rr_cookie_consent';
    var MAX_AGE_SECONDS = 180 * 24 * 60 * 60;
    var COOKIE_PREFIXES = ['_ga', '_gid', '_gat', '_gcl', '_gac'];
    var banner = null;
    var lastTrigger = null;
    var clearTimer = 0;

    function gpcOn() {
        return navigator.globalPrivacyControl === true;
    }

    function readCookie() {
        var parts = document.cookie ? document.cookie.split(';') : [];
        var prefix = CHOICE_KEY + '=';
        for (var i = 0; i < parts.length; i += 1) {
            var item = parts[i].trim();
            if (item.indexOf(prefix) === 0) {
                return decodeURIComponent(item.slice(prefix.length));
            }
        }
        return '';
    }

    function readStored() {
        try {
            return JSON.parse(window.localStorage.getItem(CHOICE_KEY) || 'null');
        } catch (error) {
            return null;
        }
    }

    function clearStoredChoice() {
        var secure = window.location.protocol === 'https:' ? '; Secure' : '';
        document.cookie = CHOICE_KEY + '=; Max-Age=0; Path=/; SameSite=Lax' + secure;
        try {
            window.localStorage.removeItem(CHOICE_KEY);
        } catch (error) {}
    }

    function readChoice() {
        var stored = readStored();
        if (stored && stored.expires && Date.now() > stored.expires) {
            clearStoredChoice();
            return '';
        }
        if (stored && (stored.choice === 'accept' || stored.choice === 'decline')) {
            return stored.choice;
        }
        var fromCookie = readCookie();
        if (fromCookie === 'accept' || fromCookie === 'decline') {
            return fromCookie;
        }
        return '';
    }

    function persist(choice) {
        var secure = window.location.protocol === 'https:' ? '; Secure' : '';
        document.cookie = CHOICE_KEY + '=' + encodeURIComponent(choice) + '; Max-Age=' + MAX_AGE_SECONDS + '; Path=/; SameSite=Lax' + secure;
        try {
            window.localStorage.setItem(CHOICE_KEY, JSON.stringify({
                choice: choice,
                expires: Date.now() + (MAX_AGE_SECONDS * 1000)
            }));
        } catch (error) {}
    }

    function cookieDomains() {
        var host = window.location.hostname;
        var domains = ['', host, '.' + host];
        var bits = host.split('.');
        if (bits.length >= 2) {
            var parent = bits.slice(-2).join('.');
            domains.push(parent, '.' + parent);
        }
        return domains;
    }

    function isNonEssentialCookie(name) {
        var lower = name.toLowerCase();
        if (!lower || lower === CHOICE_KEY) return false;
        if (lower.indexOf('metricool') !== -1) return true;
        for (var i = 0; i < COOKIE_PREFIXES.length; i += 1) {
            if (lower.indexOf(COOKIE_PREFIXES[i]) === 0) return true;
        }
        return false;
    }

    function clearNonEssentialCookies() {
        var names = [];
        (document.cookie ? document.cookie.split(';') : []).forEach(function (part) {
            var name = part.split('=')[0].trim();
            if (isNonEssentialCookie(name)) names.push(name);
        });
        names.forEach(function (name) {
            cookieDomains().forEach(function (domain) {
                var base = name + '=; Max-Age=0; Path=/; SameSite=Lax';
                document.cookie = domain ? base + '; Domain=' + domain : base;
            });
        });
        try {
            var keys = [];
            for (var i = 0; i < window.localStorage.length; i += 1) keys.push(window.localStorage.key(i));
            keys.forEach(function (key) {
                if (!key || key === CHOICE_KEY) return;
                var lower = key.toLowerCase();
                if (lower.indexOf('_ga') === 0 || lower.indexOf('metricool') !== -1 || lower.indexOf('betracker') !== -1) {
                    window.localStorage.removeItem(key);
                }
            });
        } catch (error) {}
    }

    function stopAnalytics() {
        window.__rrAnalyticsAllowed = false;
        window['ga-disable-' + GA_ID] = true;
        window.gtag = function () {};
        clearNonEssentialCookies();
        if (clearTimer) window.clearTimeout(clearTimer);
        clearTimer = window.setTimeout(clearNonEssentialCookies, 1000);
        document.querySelectorAll('script[data-rr-analytics="true"]').forEach(function (node) {
            node.remove();
        });
    }

    function loadAnalytics() {
        if (gpcOn() || readChoice() !== 'accept') return;
        window.__rrAnalyticsAllowed = true;
        window['ga-disable-' + GA_ID] = false;
        window.dataLayer = window.dataLayer || [];
        window.gtag = function () {
            window.dataLayer.push(arguments);
        };
        if (!document.querySelector('script[data-rr-analytics-library]')) {
            window.gtag('js', new Date());
            window.gtag('config', GA_ID);
            var library = document.createElement('script');
            library.async = true;
            library.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
            library.setAttribute('data-rr-analytics', 'true');
            library.setAttribute('data-rr-analytics-library', 'true');
            document.head.appendChild(library);
        }
        if (!document.querySelector('script[data-rr-analytics-events]')) {
            var events = document.createElement('script');
            events.src = '/analytics-events.js';
            events.defer = true;
            events.setAttribute('data-rr-analytics', 'true');
            events.setAttribute('data-rr-analytics-events', 'true');
            document.body.appendChild(events);
        }
    }

    function ensureBannerStyles() {
        if (document.getElementById('rr-consent-styles')) return;
        var style = document.createElement('style');
        style.id = 'rr-consent-styles';
        style.textContent = [
            '.rr-consent{position:fixed;left:1rem;right:1rem;bottom:1rem;z-index:100000;max-width:40rem;margin:0 auto;background:#ffffff;color:#1c1c1c;border:2px solid #c8151c;border-radius:12px;padding:1rem 1.1rem 1.1rem;box-shadow:0 12px 40px rgba(0,0,0,.22);font-family:Montserrat,"Segoe UI",sans-serif;line-height:1.5;box-sizing:border-box}',
            '.rr-consent h2{margin:0 0 .4rem;font-size:1.2rem;line-height:1.3;color:#c8151c;font-weight:800}',
            '.rr-consent p{margin:0 0 .75rem;font-size:1rem;color:#1c1c1c}',
            '.rr-consent a{color:#c8151c;font-weight:700;text-decoration:underline;text-underline-offset:3px}',
            '.rr-consent-actions{display:flex;gap:.75rem}',
            '.rr-consent-actions button{flex:1 1 0;min-height:44px;min-width:0;border-radius:8px;border:2px solid #c8151c;background:#c8151c;color:#ffffff;font:inherit;font-weight:800;font-size:1rem;cursor:pointer;text-transform:none}',
            '.rr-consent-actions button:hover{background:#a8121e;border-color:#a8121e}',
            '.rr-consent[hidden]{display:none}'
        ].join('');
        document.head.appendChild(style);
    }

    function bannerText() {
        if (gpcOn()) {
            return 'Your browser sent Global Privacy Control. We treat that signal as a decline, so analytics stays off on this site. Read how we use cookies in the Privacy Policy.';
        }
        return 'We use a non-essential analytics cookie only if you select Accept. Decline leaves analytics off, and you can still use the site. You can change this choice at any time.';
    }

    function setStatus(message) {
        var status = document.getElementById('rr-consent-status');
        if (status) status.textContent = message;
    }

    function showBanner() {
        ensureBannerStyles();
        if (!banner) {
            banner = document.createElement('div');
            banner.id = 'rr-consent';
            banner.className = 'rr-consent';
            banner.setAttribute('role', 'dialog');
            banner.setAttribute('aria-modal', 'false');
            banner.setAttribute('aria-labelledby', 'rr-consent-title');
            banner.setAttribute('aria-describedby', 'rr-consent-desc');
            banner.tabIndex = -1;
            banner.innerHTML = [
                '<h2 id="rr-consent-title">Cookie Choices</h2>',
                '<p id="rr-consent-desc"></p>',
                '<p><a href="/privacy-policy/">Privacy Policy</a></p>',
                '<p id="rr-consent-status" role="status"></p>',
                '<div class="rr-consent-actions">',
                '<button type="button" data-rr-choice="decline">Decline</button>',
                '<button type="button" data-rr-choice="accept">Accept</button>',
                '</div>'
            ].join('');
            document.body.appendChild(banner);
            banner.addEventListener('click', function (event) {
                var button = event.target.closest && event.target.closest('[data-rr-choice]');
                if (!button) return;
                choose(button.getAttribute('data-rr-choice'));
            });
        }
        document.getElementById('rr-consent-desc').textContent = bannerText();
        var current = readChoice();
        if (gpcOn()) {
            setStatus('Analytics stays off while Global Privacy Control is on.');
        } else if (current === 'accept' || current === 'decline') {
            setStatus(current === 'accept' ? 'Your current choice is Accept.' : 'Your current choice is Decline.');
        } else {
            setStatus('');
        }
        banner.hidden = false;
        banner.focus();
    }

    function closeBanner() {
        if (!banner) return;
        banner.hidden = true;
        var trigger = lastTrigger;
        lastTrigger = null;
        if (trigger && typeof trigger.focus === 'function') {
            trigger.focus();
        }
    }

    function choose(choice) {
        if (choice === 'accept' && !gpcOn()) {
            persist('accept');
            loadAnalytics();
            closeBanner();
            return;
        }
        var libraryPresent = !!document.querySelector('script[data-rr-analytics-library]');
        persist('decline');
        stopAnalytics();
        if (choice === 'accept' && gpcOn()) {
            setStatus('Global Privacy Control is on, so analytics stays off.');
            return;
        }
        closeBanner();
        if (libraryPresent) window.location.reload();
    }

    function onKeydown(event) {
        if (event.key !== 'Escape' || !banner || banner.hidden) return;
        if (readChoice()) {
            closeBanner();
            return;
        }
        var main = document.getElementById('main-content');
        if (main) main.focus();
    }

    function onClick(event) {
        var button = event.target.closest && event.target.closest('[data-cookie-settings]');
        if (!button) return;
        event.preventDefault();
        lastTrigger = button;
        showBanner();
    }

    function start() {
        document.addEventListener('click', onClick);
        document.addEventListener('keydown', onKeydown);
        var choice = readChoice();
        if (gpcOn()) {
            persist('decline');
            stopAnalytics();
            if (!choice) showBanner();
            return;
        }
        if (choice === 'accept') {
            loadAnalytics();
            return;
        }
        if (choice === 'decline') {
            stopAnalytics();
            return;
        }
        showBanner();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();
