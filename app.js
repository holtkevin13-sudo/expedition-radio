
'use strict';

/* =========================================
   EXPEDITION RADIO
   V1.0 - ONLINE EDITION
   Main Application Engine
   ========================================= */

const $ = id => document.getElementById(id);
const key = 'expedition.radio.v1';

const defaults = {
    favorites: [],
    recents: [],
    logs: [],
    custom: [],
    receiver: 'auto',
    last: null
};

function load() {
    try {
        return {
            ...defaults,
            ...JSON.parse(
                localStorage.getItem(key) || '{}'
            )
        };
    } catch {
        return { ...defaults };
    }
}

let state = load();
let category = 'All';
let current = CHANNELS[0];
let now = null;
let queue = [];
let queueIndex = -1;
let searchToken = 0;
let installPrompt;
let toastTimer;

const audio = $('audio');

/* =========================================
   STORAGE AND SYSTEM UTILITIES
   ========================================= */

function persist() {
    try {
        localStorage.setItem(
            key,
            JSON.stringify(state)
        );
    } catch {
        toast(
            'Storage unavailable or full. Export your backup.'
        );
    }
}

function toast(s) {
    $('toast').textContent = s;
    $('toast').style.display = 'block';

    clearTimeout(toastTimer);

    toastTimer = setTimeout(
        () => $('toast').style.display = 'none',
        3500
    );
}

function safeUrl(v) {
    try {
        const u = new URL(v);

        return ['https:', 'http:'].includes(u.protocol)
            && !u.username
            && !u.password
            ? u
            : null;

    } catch {
        return null;
    }
}

function openLink(v) {
    const u = safeUrl(v);

    if (!u) {
        toast('Invalid HTTP/HTTPS URL');
        return;
    }

    window.open(
        u.href,
        '_blank',
        'noopener,noreferrer'
    );
}

function el(tag, txt, cls) {
    const x = document.createElement(tag);

    if (txt !== undefined) {
        x.textContent = txt;
    }

    if (cls) {
        x.className = cls;
    }

    return x;
}

function button(txt, fn, cls) {
    const b = el('button', txt, cls);

    b.type = 'button';
    b.addEventListener('click', fn);

    return b;
}

/* =========================================
   APPLICATION NAVIGATION
   ========================================= */

function tab(id) {

    document.querySelectorAll('.panel')
        .forEach(x => {
            x.hidden = x.id !== id;
        });

    document.querySelectorAll('#nav button')
        .forEach(b => {

            b.classList.toggle(
                'active',
                b.dataset.tab === id
            );

            b.setAttribute(
                'aria-current',
                b.dataset.tab === id
                    ? 'page'
                    : 'false'
            );
        });

    if (id === 'memory') renderMemory();
    if (id === 'receivers') renderReceivers();
    if (id === 'settings') renderCustom();
}

$('nav').addEventListener('click', e => {

    if (e.target.dataset.tab) {
        tab(e.target.dataset.tab);
    }

});

/* =========================================
   FREQUENCY TUNING ENGINE
   ========================================= */

function format(f) {
    return Number(f)
        .toFixed(5)
        .replace(/0{1,2}$/, '');
}

function band(f) {

    if (f < 0.3) return 'LF';
    if (f < 3) return 'MF';
    if (f < 30) return 'HF';
    if (f < 300) return 'VHF';
    if (f < 3000) return 'UHF';

    return 'SHF';
}

function readFreq() {

    const f = Number($('freq').value);

    return Number.isFinite(f)
        && f >= 0.01
        && f <= 2000
        ? f
        : null;
}

function updateDial() {

    const f = readFreq();

    $('band').textContent =
        f === null ? '—' : band(f);

    $('modeLabel').textContent =
        $('mode').value;

    $('freqName').textContent =
        current
        && current.f === f
        && current.mode === $('mode').value
            ? current.name
            : 'Manual tuning';

    $('tuneHint').textContent =
        f === null
            ? 'Enter a frequency from 0.01 to 2000 MHz.'
            : `${compatible(f).length} configured receiver(s) with declared coverage. Location and active profile matter.`;
}

function dial(f, m, c) {

    $('freq').value = format(f);
    $('mode').value = m;

    current = c || null;

    updateDial();
}

$('freq').addEventListener('input', () => {

    current = null;
    updateDial();

});

$('mode').addEventListener('change', () => {

    current = null;
    updateDial();

});

for (const [id, d] of [
    ['up', 1],
    ['down', -1]
]) {

    $(id).onclick = () => {

        dial(
            Math.min(
                2000,
                Math.max(
                    0.01,
                    (readFreq() || 1)
                    + d * Number($('step').value)
                )
            ),
            $('mode').value
        );

    };
}

/* =========================================
   CHANNEL MEMORY AND FAVORITES
   ========================================= */

function remember(c) {

    state.recents = [
        c,
        ...state.recents.filter(
            x => x.id !== c.id
        )
    ].slice(0, 40);

    state.last = c;

    persist();
}

function isFav(c) {

    return state.favorites.some(
        x => x.id === c.id
    );

}

function favorite(c) {

    if (!c) {
        return toast('Select a source first.');
    }

    if (isFav(c)) {

        state.favorites =
            state.favorites.filter(
                x => x.id !== c.id
            );

        toast('Removed from favorites');

    } else {

        state.favorites.unshift(c);
        toast('Saved to favorites');

    }

    persist();

    renderChannels();
    renderMemory();
    renderResults();
    renderReceivers();
    renderCustom();
    updateNow();
}

function dialItem() {

    const f = readFreq();

    if (f === null) {
        return null;
    }

    return current && current.f === f
        ? current
        : {
            id: 'manual:' + f + ':' + $('mode').value,
            name: 'Custom frequency',
            type: 'frequency',
            cat: 'Custom',
            f,
            mode: $('mode').value,
            desc: 'Saved manual tuning point'
        };
}

$('saveFreq').onclick = () => {
    favorite(dialItem());
};

/* =========================================
   CHANNEL DISPLAY COMPONENTS
   ========================================= */

function item(c, action, actionLabel, remove) {

    const r = el('div', undefined, 'item');
    const d = el('div', undefined, 'details');

    d.append(

        el(
            'span',
            c.f !== undefined
                ? `${format(c.f)} MHz · ${c.mode}`
                : c.type === 'stream'
                    ? 'DIRECT AUDIO'
                    : c.type === 'link'
                        ? 'PROVIDER PLAYER'
                        : c.type.toUpperCase(),
            'meta'
        ),

        el('strong', c.name),

        el(
            'small',
            c.desc || c.cat || ''
        )

    );

    r.append(
        d,
        button(actionLabel || 'OPEN', action)
    );

    if (c.type === 'frequency' && c.url) {

        r.append(
            button('FEED ↗', () => {

                remember(c);
                stop();
                openLink(c.url);

            })
        );
    }

    const star = button(
        isFav(c) ? '★' : '☆',
        () => favorite(c),
        'star'
    );

    star.setAttribute(
        'aria-label',
        isFav(c)
            ? 'Remove favorite'
            : 'Save favorite'
    );

    r.append(star);

    if (remove) {
        r.append(button('×', remove));
    }

    return r;
}

function empty(container, text) {

    container.replaceChildren(
        el('p', text, 'hint')
    );

}

function select(c) {

    remember(c);

    if (c.type === 'frequency') {

        dial(c.f, c.mode, c);

        toast(
            'Frequency set. Open receiver or linked feed.'
        );

    } else if (c.type === 'stream') {

        play(c);

    } else if (
        ['kiwi', 'openwebrx', 'websdr']
            .includes(c.type)
    ) {

        state.receiver = c.id;

        persist();
        renderReceivers();
        tune(c);

    } else {

        stop();
        openLink(c.url);

    }
}

/* =========================================
   FIELD CHANNEL DATABASE AND FILTERS
   ========================================= */

function renderChannels() {

    const q = $('filter').value
        .trim()
        .toLowerCase();

    const list = [

        ...CHANNELS,

        ...state.custom.filter(
            c => ['link', 'stream']
                .includes(c.type)
        )

    ].filter(c =>

        (
            category === 'All'
            || c.cat === category
        )

        &&

        `${c.name} ${c.f ?? ''} ${c.desc} ${c.cat}`
            .toLowerCase()
            .includes(q)

    );

    $('channels').replaceChildren(

        ...list.map(c =>

            item(
                c,
                () => select(c),

                c.type === 'frequency'
                    ? 'SET'
                    : c.type === 'stream'
                        ? 'PLAY'
                        : 'OPEN ↗'
            )

        )

    );

    if (!list.length) {

        empty(
            $('channels'),
            'No matching channels.'
        );

    }
}

const cats = [
    'All',
    ...new Set(CHANNELS.map(c => c.cat)),
    'Custom'
];

$('filters').replaceChildren(

    ...cats.map(c => {

        const b = button(c, () => {

            category = c;

            [...$('filters').children]
                .forEach(x => {

                    x.classList.toggle(
                        'active',
                        x.textContent === c
                    );

                });

            renderChannels();

        });

        b.classList.toggle(
            'active',
            c === 'All'
        );

        return b;

    })

);

$('filter').oninput = renderChannels;

/* =========================================
   REMOTE SDR CONNECTION ENGINE
   ========================================= */

function receivers() {

    return [

        ...RX,

        ...state.custom.filter(
            c => [
                'kiwi',
                'websdr',
                'openwebrx'
            ].includes(c.type)
        )

    ];
}

function inRange(r, f) {

    return r.ranges

        ? r.ranges.some(
            a => f >= a[0] && f <= a[1]
        )

        : r.range

            ? f >= r.range[0]
                && f <= r.range[1]

            : null;
}

function compatible(f) {

    return receivers().filter(
        r => inRange(r, f) === true
    );

}

function renderReceivers() {

    const list = receivers();

    $('receiverSelect').replaceChildren(

        new Option(
            'Auto · match declared frequency range',
            'auto'
        ),

        ...list.map(
            r => new Option(r.name, r.id)
        )

    );

    $('receiverSelect').value =
        list.some(x => x.id === state.receiver)
            ? state.receiver
            : 'auto';

    $('receiverList').replaceChildren(

        ...list.map(r =>

            item(
                r,

                () => {

                    state.receiver = r.id;

                    persist();
                    renderReceivers();
                    tune(r);

                },

                'TUNE ↗'
            )

        )

    );

    $('directories').replaceChildren(

        ...DIR.map(c =>

            item(
                c,
                () => select(c),
                'OPEN ↗'
            )

        )

    );
}

$('receiverSelect').onchange = e => {

    state.receiver = e.target.value;

    persist();
    updateDial();

};

/* =========================================
   REMOTE FREQUENCY TUNING
   ========================================= */

function tune(r) {

    const f = readFreq();

    const mode = $('mode').value
        .toLowerCase();

    if (f === null) {
        return toast('Enter a valid frequency.');
    }

    if (!r) {

        r = state.receiver === 'auto'

            ? compatible(f).find(
                x => !x.manual
            )

            : receivers().find(
                x => x.id === state.receiver
            );
    }

    if (!r) {

        const c = dialItem();

        if (c?.url) {

            remember(c);
            stop();
            openLink(c.url);

            return;
        }

        tab('receivers');

        toast(
            'No configured receiver covers this band. Find a nearby SDR in the directory.'
        );

        return;
    }

    if (inRange(r, f) === false) {

        toast(
            'Frequency outside this receiver’s declared coverage.'
        );

        tab('receivers');

        return;
    }

    const u = safeUrl(r.url);

    if (!u) {
        return toast('Invalid receiver URL.');
    }

    const analog = [
        'nfm',
        'am',
        'wfm',
        'usb',
        'lsb',
        'cw'
    ];

    if (
        !analog.includes(mode)
        && r.type !== 'openwebrx'
    ) {

        toast(
            'This receiver does not support the selected digital mode.'
        );

        return;
    }

    /* KiwiSDR */

    if (r.type === 'kiwi') {

        if (
            !['am', 'usb', 'lsb', 'cw', 'nfm']
                .includes(mode)
        ) {

            return toast(
                'KiwiSDR does not support this mode.'
            );

        }

        u.searchParams.set(
            'f',
            `${(f * 1000).toFixed(2)}${mode === 'nfm' ? 'nbfm' : mode}z7`
        );

    /* WebSDR */

    } else if (r.type === 'websdr') {

        if (
            !['am', 'usb', 'lsb', 'cw', 'nfm']
                .includes(mode)
        ) {

            return toast(
                'WebSDR mode not supported.'
            );

        }

        u.searchParams.set(
            'tune',
            `${(f * 1000).toFixed(2)}${mode === 'nfm' ? 'fm' : mode}`
        );

    /* OpenWebRX */

    } else {

        u.hash =
            `freq=${Math.round(f * 1e6)},mod=${mode}`;

    }

    remember(dialItem());
    stop();
    openLink(u.href);
}

$('tune').onclick = () => tune();

/* =========================================
   LIVE AUDIO DECK
   ========================================= */

function updateNow() {

    $('now').textContent =
        now?.name || 'No stream selected';

    $('playInfo').textContent =
        now?.desc
        || 'Search internet radio or add an authorized direct audio URL.';

    $('favNow').textContent =
        now && isFav(now)
            ? '★ SAVED'
            : '☆ SAVE';

    $('favNow').disabled = !now;

    $('back').disabled =
        queueIndex <= 0;

    $('next').disabled =
        queueIndex < 0
        || queueIndex >= queue.length - 1;
}

function stop() {

    audio.pause();
    audio.removeAttribute('src');
    audio.load();

    $('playState').textContent = 'IDLE';

    now = null;

    updateNow();
}

$('stop').onclick = stop;

$('favNow').onclick = () => favorite(now);

for (const [id, delta] of [

    ['back', -1],
    ['next', 1]

]) {

    $(id).onclick = () => {

        const i = queueIndex + delta;

        if (queue[i]) {
            play(queue[i]);
        }

    };
}

/* =========================================
   AUDIO STREAM CONNECTION
   ========================================= */

async function play(c) {

    const u = safeUrl(c.url);

    if (!u || u.protocol !== 'https:') {

        toast(
            'HTTPS audio required in the PWA. Opening provider instead.'
        );

        if (c.homepage) {
            openLink(c.homepage);
        } else if (u) {
            openLink(u.href);
        }

        return;
    }

    if (now?.id !== c.id) {

        audio.pause();
        audio.src = u.href;

    }

    now = c;

    queueIndex = queue.findIndex(
        x => x.id === c.id
    );

    if (queueIndex < 0) {

        queue = [c];
        queueIndex = 0;

    }

    remember(c);
    updateNow();

    $('playState').textContent =
        'CONNECTING';

    try {

        await audio.play();

        if (
            c.uuid
            && mirrors.includes(c.api)
        ) {

            fetch(
                c.api
                + '/json/url/'
                + encodeURIComponent(c.uuid),

                { cache: 'no-store' }

            ).catch(() => {});

        }

        /* iPhone lock-screen audio controls */

        if ('mediaSession' in navigator) {

            try {

                navigator.mediaSession.metadata =
                    new MediaMetadata({

                        title: c.name,
                        artist: 'Expedition Radio'

                    });

                navigator.mediaSession
                    .setActionHandler(

                        'play',

                        () => audio.play()
                            .catch(() => {})

                    );

                navigator.mediaSession
                    .setActionHandler(

                        'pause',

                        () => audio.pause()

                    );

            } catch {}

        }

    } catch {

        if (now?.id === c.id) {

            $('playState').textContent =
                'PLAY FAILED';

            toast(
                'Stream unavailable or unsupported. Try the station website or another stream.'
            );

        }

    }
}

/* Actual audio connection states */

for (const [event, status] of [

    ['playing', 'PLAYING'],
    ['waiting', 'BUFFERING'],
    ['pause', 'PAUSED'],
    ['ended', 'ENDED'],
    ['error', 'STREAM ERROR']

]) {

    audio.addEventListener(event, () => {

        if (now) {

            $('playState').textContent =
                status;

        }

    });

}

/* =========================================
   WORLDWIDE INTERNET RADIO SEARCH
   ========================================= */

let results = [];

function renderResults() {

    $('results').replaceChildren(

        ...results.map(c => {

            const r = item(
                c,
                () => play(c),
                'PLAY'
            );

            if (
                c.homepage
                && safeUrl(c.homepage)
            ) {

                r.append(

                    button(
                        'SITE ↗',
                        () => openLink(c.homepage)
                    )

                );

            }

            return r;

        })

    );
}

/* Redundant API servers */

const mirrors = [

    'https://de1.api.radio-browser.info',
    'https://nl1.api.radio-browser.info',
    'https://at1.api.radio-browser.info'

];

async function searchRadio() {

    const token = ++searchToken;

    $('radioStatus').textContent =
        'Searching station directory…';

    results = [];

    renderResults();

    const p = new URLSearchParams({

        hidebroken: 'true',
        order: 'clickcount',
        reverse: 'true',
        limit: '80'

    });

    const name = $('query').value.trim();

    if (name) {
        p.set('name', name);
    }

    if ($('country').value) {

        p.set(
            'countrycode',
            $('country').value
        );

    }

    if ($('tag').value) {

        p.set(
            'tag',
            $('tag').value
        );

    }

    let failure;

    for (const api of mirrors) {

        try {

            const res = await fetch(

                api + '/json/stations/search?' + p,

                {
                    cache: 'no-store',

                    signal: AbortSignal.timeout

                        ? AbortSignal.timeout(9000)

                        : undefined
                }

            );

            if (!res.ok) {

                throw Error(
                    'HTTP ' + res.status
                );

            }

            const data = await res.json();

            if (token !== searchToken) {
                return;
            }

            results = data

                .filter(x =>

                    safeUrl(
                        x.url_resolved || x.url
                    )?.protocol === 'https:'

                )

                .map(x => ({

                    id: 'rb:' + x.stationuuid,
                    uuid: x.stationuuid,
                    api,

                    name:
                        x.name.trim()
                        || 'Unnamed station',

                    url:
                        x.url_resolved
                        || x.url,

                    homepage: x.homepage,
                    type: 'stream',
                    cat: 'Broadcast',

                    desc: [

                        x.country,
                        x.state,
                        x.codec,

                        x.bitrate
                            ? x.bitrate + ' kbps'
                            : ''

                    ].filter(Boolean).join(' · ')

                }));

            queue = results;

            queueIndex = queue.findIndex(
                x => x.id === now?.id
            );

            updateNow();
            renderResults();

            $('radioStatus').textContent =
                `${results.length} HTTPS candidates · provider compatibility may vary.`;

            return;

        } catch (e) {

            failure = e;

            if (token !== searchToken) {
                return;
            }

        }

    }

    $('radioStatus').textContent =

        'Station directory unavailable. Check internet or try again. '

        +

        (
            failure?.name === 'TimeoutError'
                ? 'Request timed out.'
                : ''
        );
}

$('radioSearch').onsubmit = e => {

    e.preventDefault();

    searchRadio();

};

$('quickRadio').onclick = e => {

    if (e.target.dataset.q) {

        $('query').value =
            e.target.dataset.q;

        if (e.target.dataset.q === 'BBC') {

            $('country').value = '';

        }

        searchRadio();

    }

};

/* =========================================
   MEMORY BANK INTERFACE
   ========================================= */

function renderMemory() {

    for (const [id, arr] of [

        ['favorites', state.favorites],
        ['recents', state.recents]

    ]) {

        const v = $(id);

        v.replaceChildren(

            ...arr.map(c =>

                item(
                    c,
                    () => select(c),

                    c.type === 'frequency'

                        ? 'SET'

                        : c.type === 'stream'

                            ? 'PLAY'

                            : 'OPEN ↗'
                )

            )

        );

        if (!arr.length) {

            empty(v, 'Nothing saved yet.');

        }

    }

    const l = $('logs');

    l.replaceChildren(

        ...state.logs.map(x => {

            const r = el(
                'div',
                undefined,
                'item'
            );

            const d = el(
                'div',
                undefined,
                'details'
            );

            d.append(

                el(
                    'span',

                    new Date(x.time)
                        .toISOString()
                        .replace('T', ' ')
                        .slice(0, 16)
                        + ' UTC',

                    'meta'
                ),

                el(
                    'strong',
                    `${format(x.f)} MHz · ${x.mode}`
                ),

                el(
                    'small',
                    x.note || 'No observation'
                )

            );

            r.append(

                d,

                button(
                    'SET',
                    () => dial(x.f, x.mode)
                )

            );

            return r;

        })

    );

    if (!state.logs.length) {

        empty(
            l,
            'No reception observations yet.'
        );

    }
}

/* =========================================
   RECEPTION LOGGING
   ========================================= */

$('logFreq').onclick = () => {

    tab('memory');
    $('note').focus();

};

$('logForm').onsubmit = e => {

    e.preventDefault();

    const f = readFreq();

    if (f === null) {
        return toast('Enter a valid frequency.');
    }

    state.logs.unshift({

        time: Date.now(),
        f,
        mode: $('mode').value,
        note: $('note').value.slice(0, 1000)

    });

    state.logs = state.logs.slice(0, 500);

    $('note').value = '';

    persist();
    renderMemory();

    toast('Observation logged');

};

$('clearLog').onclick = () => {

    if (
        confirm(
            'Clear reception log and recent selections? Favorites will remain.'
        )
    ) {

        state.logs = [];
        state.recents = [];

        persist();
        renderMemory();

    }

};

/* =========================================
   CUSTOM RADIO SOURCES
   ========================================= */

function renderCustom() {

    $('customList').replaceChildren(

        ...state.custom.map(c =>

            item(

                c,

                () => select(c),

                'OPEN',

                () => {

                    if (
                        confirm(
                            'Remove this custom source?'
                        )
                    ) {

                        state.custom =
                            state.custom.filter(
                                x => x.id !== c.id
                            );

                        if (
                            state.receiver === c.id
                        ) {

                            state.receiver = 'auto';

                        }

                        persist();
                        renderCustom();
                        renderReceivers();
                        renderChannels();
                        updateDial();

                    }

                }

            )

        )

    );
}

$('addSource').onsubmit = e => {

    e.preventDefault();

    const name = $('sourceName').value.trim();

    const u = safeUrl(
        $('sourceUrl').value
    );

    const type = $('sourceType').value;

    if (!name || !u) {

        return toast(
            'Enter a name and valid HTTP/HTTPS URL.'
        );

    }

    if (
        type === 'stream'
        && u.protocol !== 'https:'
    ) {

        return toast(
            'Direct audio requires HTTPS. Use a provider link for HTTP.'
        );

    }

    let range;

    const str = $('sourceRange').value.trim();

    if (str) {

        const m = str.match(
            /^([\d.]+)\s*-\s*([\d.]+)$/
        );

        if (

            !m

            || !Number.isFinite(+m[1])

            || !Number.isFinite(+m[2])

            || +m[1] < 0

            || +m[1] >= +m[2]

            || +m[2] > 2000

        ) {

            return toast(
                'Enter a valid range, e.g. 24-1700'
            );

        }

        range = [
            +m[1],
            +m[2]
        ];

    }

    state.custom.unshift({

        id: 'custom:' + Date.now(),
        name,
        url: u.href,
        type,
        range,
        desc: 'User-added source',
        cat: 'Custom'

    });

    persist();

    e.target.reset();

    renderCustom();
    renderReceivers();
    renderChannels();
    updateDial();

    toast('Source added');

};

/* =========================================
   BACKUP EXPORT
   ========================================= */

$('export').onclick = () => {

    const b = new Blob(

        [

            JSON.stringify(
                { version: 1, ...state },
                null,
                2
            )

        ],

        {
            type: 'application/json'
        }

    );

    const u = URL.createObjectURL(b);
    const a = el('a');

    a.href = u;

    a.download =
        'expedition-radio-backup.json';

    a.click();

    setTimeout(
        () => URL.revokeObjectURL(u),
        1000
    );

};

$('import').onclick = () => {

    $('importFile').click();

};

/* =========================================
   BACKUP VALIDATION
   ========================================= */

function validItem(c) {

    return c

        && typeof c.id === 'string'

        && typeof c.name === 'string'

        && [

            'frequency',
            'link',
            'stream',
            'kiwi',
            'websdr',
            'openwebrx'

        ].includes(c.type)

        && (

            c.type === 'frequency'

                ? Number.isFinite(c.f)

                    && c.f >= 0.01

                    && c.f <= 2000

                    && [...$('mode').options]
                        .some(
                            o => o.value === c.mode
                        )

                : !!safeUrl(c.url)

        )

        && (
            !c.url
            || !!safeUrl(c.url)
        )

        && (

            !c.ranges

            || (

                Array.isArray(c.ranges)

                && c.ranges.every(a =>

                    Array.isArray(a)

                    && a.length === 2

                    && a.every(Number.isFinite)

                    && a[0] <= a[1]

                )

            )

        )

        && (

            !c.range

            || (

                Array.isArray(c.range)

                && c.range.length === 2

                && c.range.every(Number.isFinite)

                && c.range[0] < c.range[1]

            )

        );
}

/* =========================================
   BACKUP IMPORT
   ========================================= */

$('importFile').onchange = async e => {

    const file = e.target.files[0];

    if (!file) {
        return;
    }

    try {

        if (file.size > 2e6) {
            throw Error();
        }

        const s = JSON.parse(
            await file.text()
        );

        if (

            s.version !== 1

            || ![

                'favorites',
                'recents',
                'logs',
                'custom'

            ].every(
                k => Array.isArray(s[k])
            )

        ) {

            throw Error();

        }

        if (

            !confirm(
                'Replace your saved banks with this backup?'
            )

        ) {

            return;

        }

        state = {

            ...defaults,

            favorites: s.favorites
                .filter(validItem)
                .slice(0, 500),

            recents: s.recents
                .filter(validItem)
                .slice(0, 40),

            custom: s.custom
                .filter(validItem)
                .filter(
                    c => c.type !== 'frequency'
                )
                .slice(0, 500),

            logs: s.logs.filter(x =>

                x

                && Number.isFinite(x.f)

                && x.f >= 0.01

                && x.f <= 2000

                && Number.isFinite(x.time)

                && Math.abs(x.time) < 8.64e15

                && typeof x.mode === 'string'

                && typeof x.note === 'string'

            ).slice(0, 500),

            receiver:

                typeof s.receiver === 'string'

                    ? s.receiver

                    : 'auto',

            last:

                validItem(s.last)

                    ? s.last

                    : null

        };

        persist();

        renderMemory();
        renderCustom();
        renderReceivers();
        renderChannels();
        updateDial();

        toast('Backup imported');

    } catch {

        toast(
            'Invalid Expedition backup file'
        );

    } finally {

        e.target.value = '';

    }

};

/* =========================================
   NETWORK STATUS MONITOR
   ========================================= */

function connectivity() {

    $('net').textContent =

        navigator.onLine

            ? '● NETWORK'

            : '○ OFFLINE';
}

window.addEventListener(
    'online',
    connectivity
);

window.addEventListener(
    'offline',
    connectivity
);

connectivity();

/* =========================================
   UTC SYSTEM CLOCK
   ========================================= */

function clock() {

    $('clock').textContent =

        new Date()
            .toISOString()
            .slice(11, 19)

        + ' UTC';
}

clock();

setInterval(clock, 1000);

/* =========================================
   PWA INSTALLATION SUPPORT
   ========================================= */

window.addEventListener(

    'beforeinstallprompt',

    e => {

        e.preventDefault();

        installPrompt = e;

        $('install').hidden = false;

    }

);

$('install').onclick = async () => {

    if (installPrompt) {

        await installPrompt.prompt();

        installPrompt = null;

        $('install').hidden = true;

    }

};

/* =========================================
   SERVICE WORKER REGISTRATION
   ========================================= */

if ('serviceWorker' in navigator) {

    navigator.serviceWorker

        .register('./sw.js')

        .then(() => {

            $('swStatus').textContent =
                'Offline shell registered.';

        })

        .catch(() => {

            $('swStatus').textContent =
                'Offline setup failed; use HTTPS or localhost.';

        });

} else {

    $('swStatus').textContent =
        'Offline installation not supported by this browser.';

}

/* =========================================
   EXPEDITION STARTUP SEQUENCE
   ========================================= */

if (

    state.last?.type === 'frequency'

    && validItem(state.last)

) {

    dial(
        state.last.f,
        state.last.mode,
        state.last
    );

} else {

    dial(
        current.f,
        current.mode,
        current
    );

}

renderChannels();
renderReceivers();
renderMemory();
renderCustom();
updateNow();

/* =========================================
   END EXPEDITION APPLICATION ENGINE
   ========================================= */
