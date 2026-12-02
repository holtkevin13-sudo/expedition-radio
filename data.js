
'use strict';

/* =========================================
   EXPEDITION RADIO
   V1.0 - ONLINE EDITION
   Frequency and Receiver Database
   ========================================= */

const BCF = 'https://status.broadcastify.com/listen/';
const SAR = BCF + 'feed/35392';

const RB = 'https://www.repeaterbook.com/repeaters/location_search.php?loc=Palm+Coast&state_id=12&type=city';

/* =========================================
   REMOTE SOFTWARE DEFINED RADIOS
   ========================================= */

const RX = [
    {
        id: 'fl-kiwi',
        name: 'RadioRescate · Florida',
        type: 'kiwi',
        url: 'https://kiwisdr.radiorescate.com/',
        range: [0.01, 30],
        desc: 'Miramar, FL · HF / AM / shortwave · public KiwiSDR'
    },
    {
        id: 'fi-owrx',
        name: 'OH6AH · Finland',
        type: 'openwebrx',
        url: 'https://rx.oh6ah.fi/',
        ranges: [
            [0.47, 29.7],
            [50, 54],
            [70, 71],
            [87.9, 108],
            [120, 125],
            [144, 146],
            [430, 440],
            [446, 446],
            [1090, 1090]
        ],
        manual: true,
        desc: 'European HF / FM / VHF / UHF / airband profiles. Not Florida RF. Choose explicitly; avoid changing shared profiles while others listen.'
    },
    {
        id: 'twente',
        name: 'University of Twente',
        type: 'websdr',
        url: 'http://websdr.ewi.utwente.nl:8901/',
        range: [0.01, 29.16],
        desc: 'Netherlands · wideband HF · HTTP opens externally'
    }
];

/* =========================================
   GLOBAL RADIO RESOURCE DIRECTORIES
   ========================================= */

const DIR = [
    [
        'ReceiverBook',
        'Find VHF/UHF, aviation, FM and wideband SDRs by location',
        'https://www.receiverbook.de/'
    ],
    [
        'WebSDR',
        'Worldwide shared tunable receivers',
        'https://www.websdr.org/'
    ],
    [
        'KiwiSDR map',
        'Worldwide HF receivers',
        'https://rx.linkfanel.net/'
    ],
    [
        'KFS WebSDR',
        'California HF receiver network',
        'https://www.kfsdr.org/'
    ],
    [
        'FM-DX network',
        'Remote FM broadcast tuners',
        'https://servers.fmdx.org/'
    ],
    [
        'RadioRescate',
        'Florida HF, digital activity and propagation tools',
        'https://www.radiorescate.com/portal'
    ],
    [
        'Web-888',
        'Wideband HF receiver directory',
        'https://www.rx-888.com/'
    ],
    [
        'RadioReference',
        'Frequency and trunked-system directory',
        'https://www.radioreference.com/'
    ],
    [
        'RepeaterBook',
        'Find local repeaters',
        RB
    ],
    [
        'LiveATC',
        'Airport audio directory',
        'https://www.liveatc.net/'
    ],
    [
        'WeatherRadio',
        'Community NOAA audio',
        'https://www.weatherradio.org/'
    ],
    [
        'WeatherUSA',
        'NOAA audio directory',
        'https://www.weatherusa.net/radio'
    ],
    [
        'Broadcastify',
        'Public scanner audio, rail, ham, marine',
        BCF + 'stid/12'
    ],
    [
        'SARnet',
        'Florida linked repeater network information',
        'https://flsar.net/'
    ]
].map((x, i) => ({
    id: 'dir' + i,
    name: x[0],
    desc: x[1],
    url: x[2],
    type: 'link',
    cat: 'Tools'
}));

/* =========================================
   CHANNEL OBJECT GENERATORS
   ========================================= */

const freq = (
    id,
    name,
    f,
    mode,
    cat,
    desc,
    url
) => ({
    id,
    name,
    f,
    mode,
    cat,
    desc,
    url,
    type: 'frequency'
});

const link = (
    id,
    name,
    cat,
    url,
    desc
) => ({
    id,
    name,
    cat,
    url,
    desc,
    type: 'link'
});

/* =========================================
   EXPEDITION MASTER CHANNEL DATABASE
   ========================================= */

const CHANNELS = [

    /* FLORIDA SARNET REPEATERS */

    freq(
        'sar-aug',
        'St. Augustine SARnet',
        442.8,
        'NFM',
        'Local ham',
        'Linked UHF repeater; the frequency you heard. Online feed may also carry NI4CE.',
        SAR
    ),

    freq(
        'sar-dab',
        'Daytona SARnet',
        444.85,
        'NFM',
        'Local ham',
        'Linked UHF repeater; same network audio when active.',
        SAR
    ),

    freq(
        'sar-jax',
        'Jacksonville SARnet',
        444.7,
        'NFM',
        'Local ham',
        'Linked UHF repeater; same network audio when active.',
        SAR
    ),

    freq(
        'sar-yulee',
        'Yulee SARnet',
        442.9,
        'NFM',
        'Local ham',
        'Linked UHF repeater.',
        SAR
    ),

    freq(
        'sar-ocala',
        'Ocala SARnet',
        444.025,
        'NFM',
        'Local ham',
        'Linked UHF repeater.',
        SAR
    ),

    /* PALM COAST AND REGIONAL REPEATERS */

    freq(
        'pc1',
        'Palm Coast KG4IDD',
        145.47,
        'NFM',
        'Local ham',
        'Analog repeater output; remote receiver coverage required.'
    ),

    freq(
        'pc2',
        'Palm Coast W4FPC',
        146.715,
        'NFM',
        'Local ham',
        'Analog repeater output; remote receiver coverage required.'
    ),

    freq(
        'pc3',
        'Palm Coast W4FPC',
        147.075,
        'NFM',
        'Local ham',
        'Analog repeater output; remote receiver coverage required.'
    ),

    freq(
        'pc4',
        'Palm Coast KF4I',
        443.3,
        'NFM',
        'Local ham',
        'FM / Fusion repeater; digital requires decoder.'
    ),

    freq(
        'pc5',
        'Palm Coast KG4IDD DMR',
        442.2,
        'DMR',
        'Local ham',
        'Digital repeater; compatible decoding required.'
    ),

    freq(
        'pal',
        'Palatka Amateur Radio Club',
        147.06,
        'NFM',
        'Local ham',
        'Repeater output; local reception required.'
    ),

    link(
        'sar-feed',
        'SARnet / NI4CE live feed',
        'Local ham',
        SAR,
        'Broadcastify provider player; combined feed, not a specific tower.'
    ),

    /* PUBLIC SAFETY AND EMERGENCY SERVICES */

    link(
        'flag',
        'Flagler County audio',
        'Public safety',
        BCF + 'ctid/333',
        'Fire/EMS or weather feeds when available.'
    ),

    link(
        'vol',
        'Volusia County audio',
        'Public safety',
        BCF + 'ctid/379',
        'Daytona / Ormond fire and EMS feed directory.'
    ),

    link(
        'duv',
        'Duval County audio',
        'Public safety',
        BCF + 'ctid/331',
        'Jacksonville fire rescue and rail listings.'
    ),

    link(
        'put',
        'Putnam County audio',
        'Public safety',
        BCF + 'ctid/369',
        'Palatka area feed directory.'
    ),

    link(
        'stj',
        'St. Johns County audio',
        'Public safety',
        BCF + 'ctid/370',
        'St. Augustine fire and rescue listings.'
    ),

    link(
        'fl',
        'All Florida scanner feeds',
        'Public safety',
        BCF + 'stid/12',
        'Browse public audio only.'
    ),

    /* AVIATION COMMUNICATIONS */

    ...[
        'KJAX',
        'KDAB',
        'KSGJ',
        'KOMN',
        'KMCO',
        'KATL',
        'KSAV'
    ].map((x, i) => link(
        'atc' + i,
        x + ' air traffic',
        'Aviation',
        'https://www.liveatc.net/search/?icao=' + x,
        'Airport search; availability varies.'
    )),

    freq(
        'airguard',
        'Civil aviation emergency',
        121.5,
        'AM',
        'Aviation',
        'Guard frequency; remote receiver coverage required.'
    ),

    freq(
        'airmil',
        'Military aviation guard',
        243,
        'AM',
        'Aviation',
        'Remote UHF airband receiver required.'
    ),

    /* NOAA WEATHER RADIO */

    ...[
        162.400,
        162.425,
        162.450,
        162.475,
        162.500,
        162.525,
        162.550
    ].map((f, i) => freq(
        'wx' + i,
        i === 0
            ? 'NOAA · Daytona'
            : i === 6
            ? 'NOAA · Jacksonville'
            : i === 3
            ? 'NOAA · Gainesville'
            : `NOAA weather ${f.toFixed(3)}`,
        f,
        'NFM',
        'Weather',
        'NOAA weather band; use directory for online streams.',
        'https://www.weatherusa.net/radio'
    )),

    link(
        'wxdir',
        'NOAA weather streams',
        'Weather',
        'https://www.weatherradio.org/',
        'Community online relay directory; not a substitute for warning receiver.'
    ),

    link(
        'wxinfo',
        'NWS Jacksonville transmitter list',
        'Weather',
        'https://www.weather.gov/jax/nwr_transmitters',
        'Official frequency reference.'
    ),

    /* AMATEUR RADIO SIMPLEX */

    freq(
        '2m',
        '2m simplex calling',
        146.52,
        'NFM',
        'Ham & GMRS',
        'US amateur calling frequency.'
    ),

    freq(
        '70cm',
        '70cm simplex calling',
        446,
        'NFM',
        'Ham & GMRS',
        'US amateur calling frequency.'
    ),

    /* ALL 22 FRS / GMRS CHANNELS */

    ...[
        462.5625,
        462.5875,
        462.6125,
        462.6375,
        462.6625,
        462.6875,
        462.7125,

        467.5625,
        467.5875,
        467.6125,
        467.6375,
        467.6625,
        467.6875,
        467.7125,

        462.5500,
        462.5750,
        462.6000,
        462.6250,
        462.6500,
        462.6750,
        462.7000,
        462.7250

    ].map((f, i) => freq(
        'gm' + i,
        `FRS/GMRS ${i + 1}`,
        f,
        'NFM',
        'Ham & GMRS',
        'Local RF only unless an appropriately located SDR covers it.'
    )),

    /* MARINE COMMUNICATIONS */

    freq(
        'mar16',
        'Marine channel 16',
        156.8,
        'NFM',
        'Marine & rail',
        'International distress, safety and calling.'
    ),

    freq(
        'mar13',
        'Marine channel 13',
        156.65,
        'NFM',
        'Marine & rail',
        'Bridge-to-bridge navigation.'
    ),

    freq(
        'mar22',
        'Marine channel 22A',
        157.1,
        'NFM',
        'Marine & rail',
        'US Coast Guard liaison.'
    ),

    freq(
        'ais1',
        'AIS 1',
        161.975,
        'NFM',
        'Marine & rail',
        'Digital ship position data; decoder required.'
    ),

    freq(
        'ais2',
        'AIS 2',
        162.025,
        'NFM',
        'Marine & rail',
        'Digital ship position data; decoder required.'
    ),

    /* RAILROAD COMMUNICATIONS */

    link(
        'rail',
        'Jacksonville rail feeds',
        'Marine & rail',
        BCF + 'ctid/331',
        'Browse available rail audio.'
    ),

    /* HF TIME SIGNALS */

    freq(
        'wwv5',
        'WWV time signal',
        5,
        'AM',
        'HF & shortwave',
        'NIST standard time and frequency signal.'
    ),

    freq(
        'wwv10',
        'WWV time signal',
        10,
        'AM',
        'HF & shortwave',
        'NIST standard time and frequency signal.'
    ),

    freq(
        'wwv15',
        'WWV time signal',
        15,
        'AM',
        'HF & shortwave',
        'NIST standard time and frequency signal.'
    ),

    freq(
        'wwv20',
        'WWV time signal',
        20,
        'AM',
        'HF & shortwave',
        'NIST standard time and frequency signal.'
    ),

    /* LONG DISTANCE AMATEUR RADIO */

    freq(
        '40m',
        '40m amateur voice',
        7.2,
        'LSB',
        'HF & shortwave',
        'Sample tuning point; activity varies.'
    ),

    freq(
        '20m',
        '20m amateur voice',
        14.285,
        'USB',
        'HF & shortwave',
        'Sample tuning point; activity varies.'
    ),

    freq(
        '80m',
        '80m amateur voice',
        3.9,
        'LSB',
        'HF & shortwave',
        'Sample tuning point; activity varies.'
    ),

    freq(
        '10m',
        '10m amateur voice',
        28.4,
        'USB',
        'HF & shortwave',
        'Sample tuning point; activity varies.'
    ),

    /* CITIZENS BAND RADIO */

    freq(
        'cb19',
        'CB channel 19',
        27.185,
        'AM',
        'HF & shortwave',
        'US highway calling; receiver location matters.'
    ),

    /* INTERNATIONAL SHORTWAVE */

    freq(
        'sw',
        '31m broadcast band',
        9.65,
        'AM',
        'HF & shortwave',
        'Sample tuning point; not a guaranteed station.'
    ),

    /* AM AND FM BROADCAST RADIO */

    freq(
        'am',
        'AM broadcast sample',
        1.04,
        'AM',
        'Broadcast',
        'Receiver location matters.'
    ),

    freq(
        'fm',
        'FM broadcast sample',
        99.9,
        'WFM',
        'Broadcast',
        'Choose nearby FM-capable SDR.'
    ),

    /* DIGITAL AND TRUNKED RADIO */

    freq(
        'p25',
        'Public safety 800 MHz sample',
        851,
        'P25',
        'Digital',
        'Example tuning point, not a verified local channel. Trunking needs a decoder.'
    ),

    freq(
        'adsb',
        'ADS-B aircraft data',
        1090,
        'AM',
        'Digital',
        'Data bursts, not voice. ADS-B decoder required.'
    ),

    link(
        'plane',
        'Aircraft position map',
        'Digital',
        'https://globe.adsbexchange.com/',
        'Online aircraft data, not audio.'
    )

];

/* =========================================
   END EXPEDITION RADIO DATABASE
   ========================================= */
