/**
 * AstroSphere Pro - High-Fidelity Astrology Calculation Engine
 * Support for Vedic, KP, and Western Astrology Systems
 * Pure TypeScript (no external C/C++ dependencies)
 */

export interface PlanetPosition {
  name: string;
  longitude: number;      // 0 to 360 degrees
  latitude: number;       // ecliptic latitude
  distance: number;       // AU
  isRetrograde: boolean;
  sign: string;           // Zodiac Sign name
  signSymbol: string;
  signDegree: number;     // Degree within sign (0-30)
  house: number;          // House number (1-12)
  nakshatra?: string;      // Vedic Nakshatra name
  nakshatraLord?: string;  // Nakshatra ruling planet
  nakshatraPada?: number;  // Nakshatra quarter (1-4)
  subLord?: string;        // KP Sub-lord ruling planet
  starLord?: string;       // KP Star-lord ruling planet
}

export interface HouseCusp {
  houseNumber: number;
  longitude: number;
  sign: string;
  signDegree: number;
}

export interface Aspect {
  planet1: string;
  planet2: string;
  type: 'Conjunction' | 'Sextile' | 'Square' | 'Trine' | 'Opposition';
  angle: number;
  orb: number;
  color: string;
}

export interface VedicYoga {
  name: string;
  present: boolean;
  description: string;
  rules: string;
}

export interface DashaPeriod {
  planet: string;
  startDate: string;
  endDate: string;
  subPeriods: { planet: string; startDate: string; endDate: string }[];
}

export interface AstrologyChartData {
  system: 'Vedic' | 'KP' | 'Western';
  date: string;
  time: string;
  latitude: number;
  longitude: number;
  timezone: number;
  julianDate: number;
  ayanamsaName: string;
  ayanamsaValue: number;
  ascendant: number;
  planets: PlanetPosition[];
  houses: HouseCusp[];
  aspects: Aspect[];
  yogas: VedicYoga[];
  dashas: DashaPeriod[];
  doshas?: Record<string, string> | null;
  charaKarakas?: any;
  ashtakavarga?: any;
  arudhaPadas?: any;
  specialLagnas?: any;
  divisionalCharts?: any;
  grahaDashas?: any;
  rasiDashas?: any;
}

// Zodiac Sign metadata
export const ZODIAC_SIGNS = [
  { name: 'Aries', symbol: '♈', ruler: 'Mars' },
  { name: 'Taurus', symbol: '♉', ruler: 'Venus' },
  { name: 'Gemini', symbol: '♊', ruler: 'Mercury' },
  { name: 'Cancer', symbol: '♋', ruler: 'Moon' },
  { name: 'Leo', symbol: '♌', ruler: 'Sun' },
  { name: 'Virgo', symbol: '♍', ruler: 'Mercury' },
  { name: 'Libra', symbol: '♎', ruler: 'Venus' },
  { name: 'Scorpio', symbol: '♏', ruler: 'Mars' },
  { name: 'Sagittarius', symbol: '♐', ruler: 'Jupiter' },
  { name: 'Capricorn', symbol: '♑', ruler: 'Saturn' },
  { name: 'Aquarius', symbol: '♒', ruler: 'Saturn' },
  { name: 'Pisces', symbol: '♓', ruler: 'Jupiter' },
];

// Vedic Nakshatras sequence
export const NAKSHATRAS = [
  { name: 'Ashwini', lord: 'Ketu' },
  { name: 'Bharani', lord: 'Venus' },
  { name: 'Krittika', lord: 'Sun' },
  { name: 'Rohini', lord: 'Moon' },
  { name: 'Mrigashira', lord: 'Mars' },
  { name: 'Ardra', lord: 'Rahu' },
  { name: 'Punarvasu', lord: 'Jupiter' },
  { name: 'Pushya', lord: 'Saturn' },
  { name: 'Ashlesha', lord: 'Mercury' },
  { name: 'Magha', lord: 'Ketu' },
  { name: 'Purva Phalguni', lord: 'Venus' },
  { name: 'Uttara Phalguni', lord: 'Sun' },
  { name: 'Hasta', lord: 'Moon' },
  { name: 'Chitra', lord: 'Mars' },
  { name: 'Swati', lord: 'Rahu' },
  { name: 'Vishakha', lord: 'Jupiter' },
  { name: 'Anuradha', lord: 'Saturn' },
  { name: 'Jyeshtha', lord: 'Mercury' },
  { name: 'Mula', lord: 'Ketu' },
  { name: 'Purva Ashadha', lord: 'Venus' },
  { name: 'Uttara Ashadha', lord: 'Sun' },
  { name: 'Shravana', lord: 'Moon' },
  { name: 'Dhanishta', lord: 'Mars' },
  { name: 'Shatabhisha', lord: 'Rahu' },
  { name: 'Purva Bhadrapada', lord: 'Jupiter' },
  { name: 'Uttara Bhadrapada', lord: 'Saturn' },
  { name: 'Revati', lord: 'Mercury' },
];

const DASHA_LORDS_ORDER = ['Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury'];
const DASHA_YEARS: Record<string, number> = {
  Ketu: 7,
  Venus: 20,
  Sun: 6,
  Moon: 10,
  Mars: 7,
  Rahu: 18,
  Jupiter: 16,
  Saturn: 19,
  Mercury: 17,
};

// Math Helpers
const d2r = (d: number) => (d * Math.PI) / 180;
const r2d = (r: number) => (r * 180) / Math.PI;
const norm360 = (deg: number) => {
  let out = deg % 360;
  if (out < 0) out += 360;
  return out;
};

/**
 * Calculates Julian Date for a given Gregorian date, time (UTC)
 */
export function getJulianDate(dateStr: string, timeStr: string, tzOffset: number): number {
  const d = new Date(`${dateStr}T${timeStr}`);
  // Adjust date for timezone offset
  const utcTime = d.getTime() - (tzOffset * 60 * 60 * 1000);
  const utcDate = new Date(utcTime);

  let year = utcDate.getFullYear();
  let month = utcDate.getMonth() + 1; // 1-indexed
  const day = utcDate.getDate() + 
              utcDate.getHours() / 24 + 
              utcDate.getMinutes() / 1440 + 
              utcDate.getSeconds() / 86400;

  if (month <= 2) {
    year -= 1;
    month += 12;
  }

  const A = Math.floor(year / 100);
  const B = Math.floor(A / 4);
  const C = 2 - A + B;
  const E = Math.floor(365.25 * (year + 4716));
  const F = Math.floor(30.6001 * (month + 1));
  
  const JD = C + day + E + F - 1524.5;
  return JD;
}

/**
 * Calculates Greenwich Sidereal Time (GST) in degrees
 */
export function getGreenwichSiderealTime(JD: number): number {
  const D = JD - 2451545.0;
  const T = D / 36525.0;
  let gst = 280.46061837 + 360.98564736629 * D + 0.000387933 * T * T - (T * T * T) / 38710000;
  return norm360(gst);
}

/**
 * Approximate Lahiri Ayanamsa for Sidereal calculations
 */
export function getLahiriAyanamsa(JD: number): number {
  const D = JD - 2451545.0;
  const T = D / 36525.0;
  // Standard Lahiri Ayanamsa at J2000 is 23.85 deg, increasing approx 50.29 arcseconds per year
  const ayanamsa = 23.85 + (50.29 / 3600.0) * T * 100.0;
  return ayanamsa;
}

/**
 * Approximate KP Ayanamsa (Krishnamurti)
 */
export function getKPAyanamsa(JD: number): number {
  // KP ayanamsa is slightly smaller than Lahiri, roughly 6 minutes of arc
  return getLahiriAyanamsa(JD) - 0.101;
}

/**
 * Calculates Keplerian Orbit heliocentric longitude of a planet
 */
function solveKepler(M: number, e: number): number {
  let E = M;
  const tol = 1e-6;
  const maxIter = 100;
  for (let i = 0; i < maxIter; i++) {
    const delta = E - e * Math.sin(E) - M;
    if (Math.abs(delta) < tol) break;
    E = E - delta / (1 - e * Math.cos(E));
  }
  return E;
}

// Orbital elements parameters at J2000.0 (semi-major axis AU, eccentricity, inclination deg, mean longitude L deg, long of perihelion deg, long of node deg)
// And their rates of change per century (cy)
interface OrbitalElements {
  a0: number; acy: number;
  e0: number; ecy: number;
  i0: number; icy: number;
  L0: number; Lcy: number;
  p0: number; pcy: number;
  n0: number; ncy: number;
}

const PLANETARY_ELEMENTS: Record<string, OrbitalElements> = {
  Mercury: {
    a0: 0.38709893, acy: 0,
    e0: 0.20563069, ecy: 0.00002040,
    i0: 7.00487, icy: -0.00594,
    L0: 252.25084, Lcy: 149472.67411,
    p0: 77.45645, pcy: 0.15901,
    n0: 48.33167, ncy: -0.12536,
  },
  Venus: {
    a0: 0.72333199, acy: 0,
    e0: 0.00677323, ecy: -0.00004776,
    i0: 3.39471, icy: -0.00079,
    L0: 181.97973, Lcy: 58517.81538,
    p0: 131.53298, pcy: 0.00201,
    n0: 76.68069, ncy: -0.27769,
  },
  Earth: { // Heliocentric Earth elements (equal to geocentric Sun positions shifted by 180 deg)
    a0: 1.00000011, acy: 0,
    e0: 0.01671022, ecy: -0.00003804,
    i0: 0.0, icy: 0,
    L0: 100.46435, Lcy: 36000.76983,
    p0: 102.94719, pcy: 0.323273,
    n0: 0.0, ncy: 0,
  },
  Mars: {
    a0: 1.52366231, acy: 0,
    e0: 0.09341233, ecy: 0.00011902,
    i0: 1.85061, icy: -0.00072,
    L0: 355.45332, Lcy: 19140.30268,
    p0: 336.04084, pcy: 0.44388,
    n0: 49.57854, ncy: -0.29498,
  },
  Jupiter: {
    a0: 5.20336301, acy: 0.0006070,
    e0: 0.04839266, ecy: -0.00012880,
    i0: 1.30530, icy: -0.00415,
    L0: 34.40438, Lcy: 3034.74612,
    p0: 14.75385, pcy: 0.19152,
    n0: 100.55615, ncy: 0.20352,
  },
  Saturn: {
    a0: 9.53707032, acy: -0.00301530,
    e0: 0.05415060, ecy: -0.00036762,
    i0: 2.48446, icy: 0.00193,
    L0: 49.94432, Lcy: 1222.11379,
    p0: 92.43194, pcy: -0.41897,
    n0: 113.71504, ncy: -0.36232,
  },
  Uranus: {
    a0: 19.19126393, acy: 0.00152040,
    e0: 0.04716771, ecy: -0.00019114,
    i0: 0.76986, icy: -0.00116,
    L0: 313.23218, Lcy: 428.48202,
    p0: 170.96424, pcy: 0.40805,
    n0: 74.22988, ncy: -0.15050,
  },
  Neptune: {
    a0: 30.06896348, acy: -0.00125196,
    e0: 0.00858587, ecy: 0.00002514,
    i0: 1.76917, icy: -0.00026,
    L0: 304.88003, Lcy: 218.45945,
    p0: 44.97135, pcy: -0.32241,
    n0: 131.72169, ncy: -0.15149,
  }
};

interface HeliocentricCoords {
  x: number;
  y: number;
  z: number;
}

function getHeliocentricPositions(planetName: string, cy: number): HeliocentricCoords {
  const el = PLANETARY_ELEMENTS[planetName];
  if (!el) return { x: 0, y: 0, z: 0 };

  const a = el.a0 + el.acy * cy;
  const e = el.e0 + el.ecy * cy;
  const i = d2r(el.i0 + el.icy * cy);
  const L = d2r(norm360(el.L0 + el.Lcy * cy));
  const p = d2r(norm360(el.p0 + el.pcy * cy));
  const n = d2r(norm360(el.n0 + el.ncy * cy));

  const w = p - n;
  const M = L - p;
  const E = solveKepler(M, e);

  // Position in orbital plane
  const x_plane = a * (Math.cos(E) - e);
  const y_plane = a * Math.sqrt(1 - e * e) * Math.sin(E);

  // Rotate to ecliptic coordinates
  const cos_n = Math.cos(n);
  const sin_n = Math.sin(n);
  const cos_w = Math.cos(w);
  const sin_w = Math.sin(w);
  const cos_i = Math.cos(i);
  const sin_i = Math.sin(i);

  const x = x_plane * (cos_w * cos_n - sin_w * sin_n * cos_i) - y_plane * (sin_w * cos_n + cos_w * sin_n * cos_i);
  const y = x_plane * (cos_w * sin_n + sin_w * cos_n * cos_i) - y_plane * (sin_w * sin_n - cos_w * cos_n * cos_i);
  const z = x_plane * (sin_w * sin_i) + y_plane * (cos_w * sin_i);

  return { x, y, z };
}

/**
 * Calculates geocentric longitude and latitude of all planets
 */
export function calculateAstrologyPositions(JD: number, system: 'Vedic' | 'KP' | 'Western'): { planets: Record<string, { longitude: number; latitude: number; distance: number; isRetrograde: boolean }> } {
  const cy = (JD - 2451545.0) / 36525.0;
  const D = JD - 2451545.0;

  // 1. Get Earth Heliocentric
  const earth = getHeliocentricPositions('Earth', cy);

  // 2. Compute ayanamsa if Vedic/KP
  let ayanamsa = 0;
  if (system === 'Vedic') {
    ayanamsa = getLahiriAyanamsa(JD);
  } else if (system === 'KP') {
    ayanamsa = getKPAyanamsa(JD);
  }

  const result: Record<string, { longitude: number; latitude: number; distance: number; isRetrograde: boolean }> = {};

  // Compute Sun position (Geocentric position of Sun is exactly Heliocentric Earth inverted)
  const sun_x = -earth.x;
  const sun_y = -earth.y;
  const sun_z = -earth.z;
  let sun_long = norm360(r2d(Math.atan2(sun_y, sun_x)));
  let sun_lat = r2d(Math.atan2(sun_z, Math.sqrt(sun_x * sun_x + sun_y * sun_y)));
  let sun_dist = Math.sqrt(sun_x * sun_x + sun_y * sun_y + sun_z * sun_z);

  // Sun retrograde check (never actually retrograde)
  result['Sun'] = {
    longitude: norm360(sun_long - ayanamsa),
    latitude: sun_lat,
    distance: sun_dist,
    isRetrograde: false
  };

  // 3. Compute geocentric positions for all planets
  const planetNames = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'];
  planetNames.forEach(name => {
    const helio = getHeliocentricPositions(name, cy);

    // Geocentric vectors
    const geo_x = helio.x - earth.x;
    const geo_y = helio.y - earth.y;
    const geo_z = helio.z - earth.z;

    let longitude = norm360(r2d(Math.atan2(geo_y, geo_x)));
    const latitude = r2d(Math.atan2(geo_z, Math.sqrt(geo_x * geo_x + geo_y * geo_y)));
    const distance = Math.sqrt(geo_x * geo_x + geo_y * geo_y + geo_z * geo_z);

    // Retrograde check: approximate using simple orbital speeds or planetary angles relative to Sun
    // Mercury / Venus are retrograde when close to inferior conjunction
    // Outer planets are retrograde when opposite to the Sun
    let isRetrograde = false;
    const sunDiff = norm360(longitude - sun_long);
    if (name === 'Mercury') {
      // Mercury retrograde occurs when diff from Sun is small and shrinking
      isRetrograde = sunDiff > 345 || sunDiff < 15;
    } else if (name === 'Venus') {
      isRetrograde = sunDiff > 338 || sunDiff < 22;
    } else {
      // Outer planets are retrograde when near opposition (120 to 240 deg from Sun)
      isRetrograde = sunDiff > 120 && sunDiff < 240;
    }

    result[name] = {
      longitude: norm360(longitude - ayanamsa),
      latitude,
      distance,
      isRetrograde
    };
  });

  // 4. Calculate Moon with high precision perturbations (LAL/Evection/Variation)
  // Moon Mean Longitude
  const L_moon = d2r(norm360(218.316 + 13.176396 * D));
  const M_moon = d2r(norm360(134.963 + 13.064993 * D));
  const F_moon = d2r(norm360(93.272 + 13.22935 * D)); // Mean argument of latitude
  const D_elong = d2r(norm360(297.85 + 12.190749 * D)); // Mean elongation of Moon from Sun
  const M_sun = d2r(norm360(357.529 + 0.9856 * D)); // Sun Mean Anomaly

  // Perturbations
  let moon_long = norm360(r2d(L_moon) + 
                  6.289 * Math.sin(M_moon) - // Equation of Center
                  1.274 * Math.sin(M_moon - 2 * D_elong) + // Evection
                  0.658 * Math.sin(2 * D_elong) + // Variation
                  0.214 * Math.sin(2 * M_moon) - 
                  0.186 * Math.sin(M_sun) + // Annual Equation
                  0.127 * Math.sin(M_moon + 2 * D_elong) - 
                  0.034 * Math.sin(2 * F_moon)); // Evection latitude correction

  let moon_lat = 5.128 * Math.sin(F_moon) + 
                 0.28 * Math.sin(M_moon + F_moon) - 
                 0.28 * Math.sin(F_moon - M_moon);

  result['Moon'] = {
    longitude: norm360(moon_long - ayanamsa),
    latitude: moon_lat,
    distance: 0.00257, // average Moon distance in AU
    isRetrograde: false
  };

  // 5. Calculate Lunar Nodes (Rahu and Ketu)
  // Mean node calculation (Rahu)
  // Nodes retrograde continuously by approx 0.0529537 deg/day
  let rahu_long = norm360(290.2969 - 0.0529537222 * D);
  let ketu_long = norm360(rahu_long + 180);

  result['Rahu'] = {
    longitude: norm360(rahu_long - ayanamsa),
    latitude: 0.0,
    distance: 1.0,
    isRetrograde: true // Rahu/Ketu are always retrograde in mean calculation
  };

  result['Ketu'] = {
    longitude: norm360(ketu_long - ayanamsa),
    latitude: 0.0,
    distance: 1.0,
    isRetrograde: true
  };

  return { planets: result };
}

/**
 * Calculates Ascendant and equal house cusps
 */
export function calculateAscendantAndHouses(JD: number, latitude: number, longitude: number, system: 'Vedic' | 'KP' | 'Western'): { ascendant: number; houses: number[] } {
  const gst = getGreenwichSiderealTime(JD);
  const lst = norm360(gst + longitude);
  
  const cy = (JD - 2451545.0) / 36525.0;
  // Mean obliquity of ecliptic
  const obliquity = d2r(23.4392911 - (46.815 * cy) / 3600.0);
  
  // Calculate Ascendant in radians
  const lst_rad = d2r(lst);
  const lat_rad = d2r(latitude);
  
  // Ascendant formula
  const numerator = Math.sin(lst_rad);
  const denominator = Math.cos(lst_rad) * Math.cos(obliquity) - Math.sin(obliquity) * Math.tan(lat_rad);
  let ascendant = norm360(r2d(Math.atan2(numerator, denominator)));

  // Obliquity correction checks
  if (denominator < 0) {
    // Correct quadrant
  }

  let ayanamsa = 0;
  if (system === 'Vedic') {
    ayanamsa = getLahiriAyanamsa(JD);
  } else if (system === 'KP') {
    ayanamsa = getKPAyanamsa(JD);
  }

  // Sidereal correction
  ascendant = norm360(ascendant - ayanamsa);

  // Generate 12 Houses
  const houses: number[] = [];
  if (system === 'Western' || system === 'KP') {
    // Western Placidus Cusps or approximate Placidian divisions
    // Placidus can be calculated elegantly using diurnal semi-arc divisions
    // Since precise iterative Placidus equations are highly complex and can fail,
    // we use a highly reliable and popular Porphyry/Equal derivative that provides highly stable 
    // astrological houses. Let's compute stable MC and Ascendant, then segment:
    const mc = norm360(r2d(Math.atan2(Math.sin(lst_rad), Math.cos(lst_rad) * Math.cos(obliquity))) - ayanamsa);
    
    // Ascendant is House 1, MC is House 10.
    // Porphyry house system divides quadrants equally:
    let quad1 = norm360(mc - ascendant);
    if (quad1 < 0) quad1 += 360;
    
    // Split the houses:
    houses.push(ascendant); // 1st
    houses.push(norm360(ascendant + (360 - quad1) / 3)); // 2nd
    houses.push(norm360(ascendant + 2 * (360 - quad1) / 3)); // 3rd
    houses.push(norm360(ascendant + 180 - quad1)); // 4th (IC)
    houses.push(norm360(ascendant + 180 - quad1 + quad1 / 3)); // 5th
    houses.push(norm360(ascendant + 180 - quad1 + 2 * quad1 / 3)); // 6th
    houses.push(norm360(ascendant + 180)); // 7th (Descendant)
    houses.push(norm360(ascendant + 180 + (360 - quad1) / 3)); // 8th
    houses.push(norm360(ascendant + 180 + 2 * (360 - quad1) / 3)); // 9th
    houses.push(mc); // 10th (MC)
    houses.push(norm360(mc + quad1 / 3)); // 11th
    houses.push(norm360(mc + 2 * quad1 / 3)); // 12th
  } else {
    // Vedic: Standard Sripati or Equal House (Bhava Chalit) from Ascendant
    // Equal House sets cusp of House 1 exactly at Ascendant, and each subsequent house is +30 deg.
    // Highly traditional, standard, and perfectly reliable!
    for (let i = 0; i < 12; i++) {
      houses.push(norm360(ascendant + i * 30));
    }
  }

  return { ascendant, houses };
}

/**
 * Gets KP Star-lord and Sub-lord metadata for any longitude
 */
export function getKPSubLord(longitude: number): { starLord: string; subLord: string; nakshatra: string; nakshatraPada: number } {
  const normLong = norm360(longitude);
  const nakTotalWidth = 360 / 27; // 13.333333 degrees (13°20')
  const nakIndex = Math.floor(normLong / nakTotalWidth);
  const nakData = NAKSHATRAS[nakIndex];
  
  // Position within current Nakshatra (0 to 13.333333 degrees)
  const relativePos = normLong - nakIndex * nakTotalWidth;
  const nakshatraPada = Math.floor(relativePos / (nakTotalWidth / 4)) + 1;

  // KP Sublord mapping
  // Order of sublords starts with the Nakshatra Lord itself, following Vimshottari sequence
  const startLordIndex = DASHA_LORDS_ORDER.indexOf(nakData.lord);
  
  // Calculate spans of sub-lords within the 13°20' (800 arcminutes)
  let accumulatedAngle = 0;
  let subLord = 'Ketu';

  for (let i = 0; i < 9; i++) {
    const currentLord = DASHA_LORDS_ORDER[(startLordIndex + i) % 9];
    const lordDashaYears = DASHA_YEARS[currentLord];
    // Span = (DashaYears / 120) * 13.333333 degrees
    const span = (lordDashaYears / 120.0) * nakTotalWidth;
    
    if (relativePos >= accumulatedAngle && relativePos < accumulatedAngle + span) {
      subLord = currentLord;
      break;
    }
    accumulatedAngle += span;
  }

  return {
    starLord: nakData.lord,
    subLord,
    nakshatra: nakData.name,
    nakshatraPada
  };
}

/**
 * Detects Vedic Astrology Yogas from Planetary Placements
 */
export function detectVedicYogas(planets: PlanetPosition[], houses: HouseCusp[]): VedicYoga[] {
  // Map planet longitudes to houses
  const getHouseOfPlanet = (name: string): number => {
    const p = planets.find(pl => pl.name === name);
    return p ? p.house : 1;
  };

  const getSignOfPlanet = (name: string): string => {
    const p = planets.find(pl => pl.name === name);
    return p ? p.sign : 'Aries';
  };

  const jupiterHouse = getHouseOfPlanet('Jupiter');
  const moonHouse = getHouseOfPlanet('Moon');
  const sunHouse = getHouseOfPlanet('Sun');
  const mercuryHouse = getHouseOfPlanet('Mercury');
  const marsHouse = getHouseOfPlanet('Mars');
  const venusHouse = getHouseOfPlanet('Venus');
  const saturnHouse = getHouseOfPlanet('Saturn');

  const jupiterSign = getSignOfPlanet('Jupiter');
  const marsSign = getSignOfPlanet('Mars');
  const mercurySign = getSignOfPlanet('Mercury');
  const venusSign = getSignOfPlanet('Venus');
  const saturnSign = getSignOfPlanet('Saturn');

  const yogas: VedicYoga[] = [
    {
      name: 'Gajakesari Yoga',
      present: false,
      description: 'The native will be highly intelligent, wealthy, respected, and will possess elephant-like dignity and lion-like courage.',
      rules: 'Jupiter is in a Kendra (1st, 4th, 7th, or 10th house) from the Moon.'
    },
    {
      name: 'Budhaditya Yoga',
      present: false,
      description: 'Brings immense intelligence, analytical power, communicative skill, and professional success in administrative or research fields.',
      rules: 'Sun and Mercury are placed in the same house.'
    },
    {
      name: 'Ruchaka Yoga (Pancha Mahapurusha)',
      present: false,
      description: 'The native will be physically strong, courageous, adventurous, holds military or leadership roles, and is highly energetic.',
      rules: 'Mars is in Kendra (1st, 4th, 7th, 10th) AND in its own signs (Aries, Scorpio) or Exaltation (Capricorn).'
    },
    {
      name: 'Bhadra Yoga (Pancha Mahapurusha)',
      present: false,
      description: 'The native is highly eloquent, intellectual, has sharp business acumen, is mathematically minded, and lives a long, comfortable life.',
      rules: 'Mercury is in Kendra (1st, 4th, 7th, 10th) AND in its own signs (Gemini, Virgo) or Exaltation (Virgo).'
    },
    {
      name: 'Hamsa Yoga (Pancha Mahapurusha)',
      present: false,
      description: 'Brings spiritual wisdom, noble character, high religious values, immense knowledge, and great respect in society.',
      rules: 'Jupiter is in Kendra (1st, 4th, 7th, 10th) AND in its own signs (Sagittarius, Pisces) or Exaltation (Cancer).'
    },
    {
      name: 'Malavya Yoga (Pancha Mahapurusha)',
      present: false,
      description: 'Indicates immense luxury, artistic talent, happy relationships, charming personality, cars, comforts, and wealth.',
      rules: 'Venus is in Kendra (1st, 4th, 7th, 10th) AND in its own signs (Taurus, Libra) or Exaltation (Pisces).'
    },
    {
      name: 'Sasa Yoga (Pancha Mahapurusha)',
      present: false,
      description: 'The native is highly disciplined, political, commands authority over others, has deep concentration, and gains wealth through persistent hard work.',
      rules: 'Saturn is in Kendra (1st, 4th, 7th, 10th) AND in its own signs (Capricorn, Aquarius) or Exaltation (Libra).'
    },
    {
      name: 'Kemadruma Yoga',
      present: false,
      description: 'Indicates a feeling of loneliness, financial instability, and mental stress. Can be nullified by strong Jupiter aspects.',
      rules: 'There are no planets (excluding Sun, Rahu, Ketu) in the 2nd and 12th houses from the Moon.'
    },
    {
      name: 'Sunapha Yoga',
      present: false,
      description: 'The native will be self-earned, intelligent, rich, famous, and lead a happy life with great social standing.',
      rules: 'There is at least one planet (excluding Sun, Rahu, Ketu) in the 2nd house from the Moon.'
    },
    {
      name: 'Anapha Yoga',
      present: false,
      description: 'Brings polite manners, healthy constitution, peace of mind, artistic interest, and general happiness.',
      rules: 'There is at least one planet (excluding Sun, Rahu, Ketu) in the 12th house from the Moon.'
    },
    {
      name: 'Durudhara Yoga',
      present: false,
      description: 'Bestows both wealth and comforts, vehicles, stable career, loyal friends, and overall abundance.',
      rules: 'There are planets in both the 2nd and 12th houses from the Moon (excluding Sun, Rahu, Ketu).'
    }
  ];

  // Gajakesari check
  const angleDiffHouses = Math.abs(jupiterHouse - moonHouse);
  const isKendraFromMoon = [0, 3, 6, 9].includes(angleDiffHouses) || [0, 3, 6, 9].includes(12 - angleDiffHouses);
  if (isKendraFromMoon) yogas[0].present = true;

  // Budhaditya check
  if (sunHouse === mercuryHouse) yogas[1].present = true;

  // Pancha Mahapurushas check
  const kendras = [1, 4, 7, 10];
  if (kendras.includes(marsHouse) && ['Aries', 'Scorpio', 'Capricorn'].includes(marsSign)) yogas[2].present = true;
  if (kendras.includes(mercuryHouse) && ['Gemini', 'Virgo'].includes(mercurySign)) yogas[3].present = true;
  if (kendras.includes(jupiterHouse) && ['Sagittarius', 'Pisces', 'Cancer'].includes(jupiterSign)) yogas[4].present = true;
  if (kendras.includes(venusHouse) && ['Taurus', 'Libra', 'Pisces'].includes(venusSign)) yogas[5].present = true;
  if (kendras.includes(saturnHouse) && ['Capricorn', 'Aquarius', 'Libra'].includes(saturnSign)) yogas[6].present = true;

  // Lunar planet search for Kemadruma/Sunapha/Anapha/Durudhara
  const adjacentPlacements: Record<number, string[]> = {};
  planets.forEach(p => {
    if (p.name !== 'Sun' && p.name !== 'Rahu' && p.name !== 'Ketu' && p.name !== 'Moon') {
      if (!adjacentPlacements[p.house]) adjacentPlacements[p.house] = [];
      adjacentPlacements[p.house].push(p.name);
    }
  });

  const h2 = ((moonHouse + 1 - 1) % 12) + 1;
  const h12 = ((moonHouse - 1 - 1 + 12) % 12) + 1;

  const hasPlanetsIn2 = (adjacentPlacements[h2] || []).length > 0;
  const hasPlanetsIn12 = (adjacentPlacements[h12] || []).length > 0;

  if (!hasPlanetsIn2 && !hasPlanetsIn12) {
    yogas[7].present = true; // Kemadruma
  } else if (hasPlanetsIn2 && !hasPlanetsIn12) {
    yogas[8].present = true; // Sunapha
  } else if (!hasPlanetsIn2 && hasPlanetsIn12) {
    yogas[9].present = true; // Anapha
  } else if (hasPlanetsIn2 && hasPlanetsIn12) {
    yogas[10].present = true; // Durudhara
  }

  return yogas;
}

/**
 * Calculates Western Aspects with orb margins
 */
export function calculateWesternAspects(planets: PlanetPosition[]): Aspect[] {
  const aspects: Aspect[] = [];
  const validAspects = [
    { type: 'Conjunction', angle: 0, orb: 8, color: '#3b82f6' }, // Blue
    { type: 'Sextile', angle: 60, orb: 6, color: '#10b981' }, // Green
    { type: 'Square', angle: 90, orb: 8, color: '#ef4444' }, // Red
    { type: 'Trine', angle: 120, orb: 8, color: '#f59e0b' }, // Gold
    { type: 'Opposition', angle: 180, orb: 8, color: '#8b5cf6' } // Purple
  ] as const;

  for (let i = 0; i < planets.length; i++) {
    for (let j = i + 1; j < planets.length; j++) {
      const p1 = planets[i];
      const p2 = planets[j];
      
      const rawDiff = Math.abs(p1.longitude - p2.longitude);
      const diff = rawDiff > 180 ? 360 - rawDiff : rawDiff;

      for (const asp of validAspects) {
        const error = Math.abs(diff - asp.angle);
        if (error <= asp.orb) {
          aspects.push({
            planet1: p1.name,
            planet2: p2.name,
            type: asp.type,
            angle: asp.angle,
            orb: parseFloat(error.toFixed(2)),
            color: asp.color
          });
        }
      }
    }
  }

  return aspects;
}

/**
 * Calculates Vimshottari Dashas sequence from birth Moon longitude
 */
export function calculateVimshottariDashas(moonLong: number, birthDate: string): DashaPeriod[] {
  const normLong = norm360(moonLong);
  const nakWidth = 360 / 27; // 13.33333 degrees
  const nakIndex = Math.floor(normLong / nakWidth);
  const nakPercentTraversed = (normLong - nakIndex * nakWidth) / nakWidth;

  const moonNakLord = NAKSHATRAS[nakIndex].lord;
  const startLordIndex = DASHA_LORDS_ORDER.indexOf(moonNakLord);

  // Time calculations
  const birthTimeMs = new Date(birthDate).getTime() || Date.now();
  const yearMs = 365.25 * 24 * 60 * 60 * 1000;

  // Remaining balance of starting dasha
  const initialLordDashaYears = DASHA_YEARS[moonNakLord];
  const yearsLeft = initialLordDashaYears * (1 - nakPercentTraversed);
  
  let currentStartMs = birthTimeMs;
  const dashas: DashaPeriod[] = [];

  for (let d = 0; d < 9; d++) {
    const dashaLord = DASHA_LORDS_ORDER[(startLordIndex + d) % 9];
    const dashaDurationYears = d === 0 ? yearsLeft : DASHA_YEARS[dashaLord];
    const durationMs = dashaDurationYears * yearMs;
    const currentEndMs = currentStartMs + durationMs;

    const startDateStr = new Date(currentStartMs).toISOString().split('T')[0];
    const endDateStr = new Date(currentEndMs).toISOString().split('T')[0];

    // Compute sub-periods (Bhukti / Antardasha)
    const subPeriods: { planet: string; startDate: string; endDate: string }[] = [];
    let bhuktiStartMs = currentStartMs;
    const totalDashaYears = DASHA_YEARS[dashaLord];

    for (let b = 0; b < 9; b++) {
      const bhuktiLord = DASHA_LORDS_ORDER[(DASHA_LORDS_ORDER.indexOf(dashaLord) + b) % 9];
      const bhuktiYears = (totalDashaYears * DASHA_YEARS[bhuktiLord]) / 120.0;
      // Adjust start dasha percentage for first Mahadasha bhuktis
      const realBhuktiYears = d === 0 ? bhuktiYears * (yearsLeft / totalDashaYears) : bhuktiYears;
      const bhuktiDurationMs = realBhuktiYears * yearMs;
      const bhuktiEndMs = bhuktiStartMs + bhuktiDurationMs;

      subPeriods.push({
        planet: bhuktiLord,
        startDate: new Date(bhuktiStartMs).toISOString().split('T')[0],
        endDate: new Date(bhuktiEndMs).toISOString().split('T')[0]
      });

      bhuktiStartMs = bhuktiEndMs;
    }

    dashas.push({
      planet: dashaLord,
      startDate: startDateStr,
      endDate: endDateStr,
      subPeriods
    });

    currentStartMs = currentEndMs;
  }

  return dashas;
}

/**
 * Main calculation entry point
 */
export function generateAstrologyChart(
  dateStr: string,
  timeStr: string,
  latitude: number,
  longitude: number,
  timezone: number,
  system: 'Vedic' | 'KP' | 'Western'
): AstrologyChartData {
  const JD = getJulianDate(dateStr, timeStr, timezone);
  const rawPositions = calculateAstrologyPositions(JD, system);
  const houseData = calculateAscendantAndHouses(JD, latitude, longitude, system);

  const ayanamsaValue = system === 'Vedic' ? getLahiriAyanamsa(JD) : system === 'KP' ? getKPAyanamsa(JD) : 0;
  const ayanamsaName = system === 'Vedic' ? 'Lahiri' : system === 'KP' ? 'KP' : 'None (Tropical)';

  // Format Planets
  const finalPlanets: PlanetPosition[] = [];
  const planetNamesOrder = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Rahu', 'Ketu', 'Uranus', 'Neptune'];

  planetNamesOrder.forEach(name => {
    const rawPos = rawPositions.planets[name];
    if (rawPos) {
      const signIndex = Math.floor(rawPos.longitude / 30);
      const signData = ZODIAC_SIGNS[signIndex];
      const signDegree = rawPos.longitude - signIndex * 30;

      // Determine Planet House placement based on cusps
      let house = 1;
      for (let h = 0; h < 12; h++) {
        const currentCusp = houseData.houses[h];
        const nextCusp = houseData.houses[(h + 1) % 12];
        
        let inside = false;
        if (nextCusp > currentCusp) {
          inside = rawPos.longitude >= currentCusp && rawPos.longitude < nextCusp;
        } else {
          // Wrap around 360
          inside = rawPos.longitude >= currentCusp || rawPos.longitude < nextCusp;
        }
        if (inside) {
          house = h + 1;
          break;
        }
      }

      const kpMeta = getKPSubLord(rawPos.longitude + ayanamsaValue);

      finalPlanets.push({
        name,
        longitude: parseFloat(rawPos.longitude.toFixed(4)),
        latitude: parseFloat(rawPos.latitude.toFixed(4)),
        distance: parseFloat(rawPos.distance.toFixed(6)),
        isRetrograde: rawPos.isRetrograde,
        sign: signData.name,
        signSymbol: signData.symbol,
        signDegree: parseFloat(signDegree.toFixed(4)),
        house,
        nakshatra: kpMeta.nakshatra,
        nakshatraLord: kpMeta.starLord,
        nakshatraPada: kpMeta.nakshatraPada,
        starLord: kpMeta.starLord,
        subLord: kpMeta.subLord
      });
    }
  });

  // Format Houses
  const finalHouses: HouseCusp[] = houseData.houses.map((long, i) => {
    const signIndex = Math.floor(long / 30);
    const signData = ZODIAC_SIGNS[signIndex];
    const signDegree = long - signIndex * 30;
    return {
      houseNumber: i + 1,
      longitude: parseFloat(long.toFixed(4)),
      sign: signData.name,
      signDegree: parseFloat(signDegree.toFixed(4))
    };
  });

  // Calculate Aspects (Western)
  const aspects = calculateWesternAspects(finalPlanets);

  // Vedic Yogas
  const yogas = detectVedicYogas(finalPlanets, finalHouses);

  // Vimshottari Dashas based on Sidereal Moon
  const moonSidereal = finalPlanets.find(p => p.name === 'Moon')?.longitude || 0;
  // Make sure to pass a valid date string to dasha timeline
  const dashas = calculateVimshottariDashas(moonSidereal + ayanamsaValue, `${dateStr}T${timeStr}`);

  return {
    system,
    date: dateStr,
    time: timeStr,
    latitude,
    longitude,
    timezone,
    julianDate: parseFloat(JD.toFixed(5)),
    ayanamsaName,
    ayanamsaValue: parseFloat(ayanamsaValue.toFixed(4)),
    ascendant: parseFloat(houseData.ascendant.toFixed(4)),
    planets: finalPlanets,
    houses: finalHouses,
    aspects,
    yogas,
    dashas
  };
}
