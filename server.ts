import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import { 
  generateAstrologyChart, 
  getJulianDate,
  ZODIAC_SIGNS,
  getKPSubLord,
  calculateWesternAspects,
  detectVedicYogas,
  calculateVimshottariDashas
} from './src/lib/astrology';

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini SDK with telemetry header
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;

if (apiKey) {
  ai = new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Helper to check Gemini client status
function getAIClient() {
  if (!ai) {
    throw new Error('GEMINI_API_KEY environment variable is not configured. Please add it to your secrets.');
  }
  return ai;
}

// 1. Geocoding API using OpenStreetMap Nominatim
app.get('/api/astrology/geocode', async (req, res) => {
  const query = req.query.q;
  if (!query || typeof query !== 'string') {
    return res.status(400).json({ error: 'Query parameter q is required' });
  }

  try {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=5&addressdetails=1`;
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'AstroSphere Astrology Engine/1.0 (contact: support@astrosphere.pro)'
      }
    });

    if (!response.ok) {
      throw new Error(`Nominatim returned status ${response.status}`);
    }

    const data = await response.json();
    
    // Map data to friendly output format
    const results = data.map((item: any) => {
      // Estimate simple timezone based on longitude
      // Approx timezone offset = longitude / 15
      const lon = parseFloat(item.lon);
      let estimatedTimezone = Math.round(lon / 15);
      // Bound within standard offsets
      estimatedTimezone = Math.max(-12, Math.min(14, estimatedTimezone));

      return {
        display_name: item.display_name,
        latitude: parseFloat(item.lat),
        longitude: lon,
        timezone: estimatedTimezone,
        country: item.address?.country || '',
        state: item.address?.state || '',
        city: item.address?.city || item.address?.town || item.address?.suburb || ''
      };
    });

    res.json({ results });
  } catch (error: any) {
    console.error('Geocoding error:', error);
    res.status(500).json({ error: 'Failed to search location coordinates' });
  }
});

// Helper for angle normalization
const norm360 = (deg: number) => {
  let out = deg % 360;
  if (out < 0) out += 360;
  return out;
};

// Helper to call Jagannatha Hora API and map results to our schema
async function fetchAndMapHoroscope(body: any, system: 'Vedic' | 'KP' | 'Western'): Promise<any> {
  const response = await fetch('https://jagannatha-hora-359167915530.europe-west1.run.app/horoscope', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      date: body.date,
      time: body.time,
      place: body.place || 'Calculated Location',
      latitude: parseFloat(body.latitude),
      longitude: parseFloat(body.longitude),
      timezone: parseFloat(body.timezone)
    })
  });
  
  if (!response.ok) {
    throw new Error(`Jagannatha Hora API returned status ${response.status}`);
  }
  
  const apiData = await response.json();
  const horo = apiData.horoscope;
  const d1 = horo.divisional_charts['D-1_rasi'];
  
  if (!d1) {
    throw new Error('D-1_rasi divisional chart missing in API response');
  }
  
  // Find Ascendant
  const apiAsc = d1.Ascendant;
  if (!apiAsc) {
    throw new Error('Ascendant missing in D-1_rasi divisional chart');
  }
  const ascSignIdx = ZODIAC_SIGNS.findIndex(s => s.name === apiAsc.sign);
  const ascendantLong = norm360(ascSignIdx * 30 + apiAsc.longitude);
  
  // Construct planets list
  const finalPlanets: any[] = [];
  const planetNamesOrder = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Rahu', 'Ketu', 'Uranus', 'Neptune'];
  
  const retrogradeList = horo.planetary_states?.retrograde_planets || [];
  const bhavaChart = horo.bhava_chart || [];
  const nakshatraPadaMap = horo.nakshatra_pada || {};
  const ayanamsaValue = horo.ayanamsa_value || 0;
  
  planetNamesOrder.forEach(name => {
    const apiPlanet = d1[name];
    if (apiPlanet) {
      const signIdx = ZODIAC_SIGNS.findIndex(s => s.name === apiPlanet.sign);
      const absLong = norm360(signIdx * 30 + apiPlanet.longitude);
      
      // Determine House from bhava_chart or whole sign fallback
      let house = (signIdx - ascSignIdx + 12) % 12 + 1;
      for (let h = 0; h < 12; h++) {
        const houseText = bhavaChart[h] || '';
        if (houseText.toLowerCase().includes(name.toLowerCase()) || 
            (name === 'Rahu' && houseText.toLowerCase().includes('raagu')) ||
            (name === 'Ketu' && houseText.toLowerCase().includes('kethu'))) {
          house = h + 1;
          break;
        }
      }
      
      const isRetrograde = retrogradeList.includes(name);
      
      // Nakshatra and KP details
      const apiNak = nakshatraPadaMap[name] || {};
      const kpMeta = getKPSubLord(absLong + (system === 'Vedic' ? ayanamsaValue : system === 'KP' ? ayanamsaValue - 0.101 : 0));
      
      finalPlanets.push({
        name,
        longitude: parseFloat(absLong.toFixed(4)),
        latitude: 0,
        distance: 1,
        isRetrograde,
        sign: apiPlanet.sign,
        signSymbol: ZODIAC_SIGNS[signIdx]?.symbol || '',
        signDegree: parseFloat(apiPlanet.longitude.toFixed(4)),
        house,
        nakshatra: apiNak.nakshatra || kpMeta.nakshatra,
        nakshatraLord: apiNak.nakshatra_lord || kpMeta.starLord,
        nakshatraPada: apiNak.pada || kpMeta.nakshatraPada,
        starLord: apiNak.nakshatra_lord || kpMeta.starLord,
        subLord: kpMeta.subLord
      });
    }
  });

  // Calculate houses
  const finalHouses: any[] = [];
  for (let i = 0; i < 12; i++) {
    let houseLong = norm360(ascendantLong + i * 30);
    const signIdx = Math.floor(houseLong / 30);
    const signData = ZODIAC_SIGNS[signIdx];
    finalHouses.push({
      houseNumber: i + 1,
      longitude: parseFloat(houseLong.toFixed(4)),
      sign: signData.name,
      signDegree: parseFloat((houseLong - signIdx * 30).toFixed(4))
    });
  }

  const aspects = calculateWesternAspects(finalPlanets);
  
  // Map high-precision API yogas
  const finalYogas: any[] = [];
  if (horo.yogas) {
    if (horo.yogas.yoga_list) {
      Object.entries(horo.yogas.yoga_list).forEach(([key, val]: [string, any]) => {
        finalYogas.push({
          name: val[1] || key,
          present: true,
          description: val[3] || '',
          rules: `${val[0] || 'D1'} | ${val[2] || ''}`
        });
      });
    }
    if (horo.yogas.raja_yoga_list) {
      Object.entries(horo.yogas.raja_yoga_list).forEach(([key, val]: [string, any]) => {
        finalYogas.push({
          name: `${val[1] || key} (Raja Yoga)`,
          present: true,
          description: val[3] || '',
          rules: `${val[0] || 'D1'} | ${val[2] || ''}`
        });
      });
    }
  }

  const yogas = finalYogas.length > 0 ? finalYogas : detectVedicYogas(finalPlanets, finalHouses);
  
  // Dashas based on Sidereal Moon
  const moonSidereal = finalPlanets.find(p => p.name === 'Moon')?.longitude || 0;
  const dashas = calculateVimshottariDashas(moonSidereal + ayanamsaValue, `${body.date}T${body.time}`);

  return {
    system,
    date: body.date,
    time: body.time,
    latitude: parseFloat(body.latitude),
    longitude: parseFloat(body.longitude),
    timezone: parseFloat(body.timezone),
    julianDate: parseFloat(horo.julian_day.toFixed(5)),
    ayanamsaName: system === 'Vedic' ? 'Lahiri' : system === 'KP' ? 'KP' : 'None (Tropical)',
    ayanamsaValue: parseFloat((system === 'Vedic' ? ayanamsaValue : system === 'KP' ? ayanamsaValue - 0.101 : 0).toFixed(4)),
    ascendant: parseFloat(ascendantLong.toFixed(4)),
    planets: finalPlanets,
    houses: finalHouses,
    aspects,
    yogas,
    dashas,
    doshas: horo.doshas || null,
    
    // Jagannatha Hora extended features
    charaKarakas: horo.chara_karakas || null,
    ashtakavarga: horo.ashtakavarga || null,
    arudhaPadas: horo.arudha_padhas || null,
    specialLagnas: horo.special_lagnas || null,
    divisionalCharts: horo.divisional_charts || null,
    grahaDashas: horo.graha_dashas || null,
    rasiDashas: horo.rasi_dashas || null,
    shadBala: horo.shad_bala || null,
    bhavaBala: horo.bhava_bala || null,
    calendarInfo: horo.calendar_info || null
  };
}

// 2. Astrology Chart Calculation Endpoint
app.post('/api/astrology/calculate', async (req, res) => {
  const { date, time, latitude, longitude, timezone, system } = req.body;

  if (!date || !time || latitude === undefined || longitude === undefined || timezone === undefined || !system) {
    return res.status(400).json({ error: 'Missing required parameters for calculation' });
  }

  try {
    console.log(`[AstroSphere] Attempting high-precision calculation using Jagannatha Hora API...`);
    const chart = await fetchAndMapHoroscope(req.body, system);
    console.log(`[AstroSphere] Successfully retrieved high-precision chart from Jagannatha Hora API.`);
    res.json({ chart });
  } catch (apiError: any) {
    console.warn('[AstroSphere] Jagannatha Hora API calculation failed, falling back to local calculation engine:', apiError.message);
    try {
      const chart = generateAstrologyChart(
        date,
        time,
        parseFloat(latitude),
        parseFloat(longitude),
        parseFloat(timezone),
        system
      );
      res.json({ chart });
    } catch (fallbackError: any) {
      console.error('Local fallback calculation error:', fallbackError);
      res.status(500).json({ error: 'Error calculating astrological charts: ' + fallbackError.message });
    }
  }
});

// 3. Professional Astrology Interpretations
app.post('/api/astrology/interpret', async (req, res) => {
  const { chart } = req.body;

  if (!chart) {
    return res.status(400).json({ error: 'Chart data is required for interpretation' });
  }

  try {
    const client = getAIClient();

    // Construct detailed prompt depending on system used
    let prompt = '';
    const formattedPlanets = chart.planets.map((p: any) => 
      `${p.name}: ${p.signDegree.toFixed(1)}° in ${p.sign}, House ${p.house}${p.nakshatra ? `, Nakshatra: ${p.nakshatra} (Pada ${p.nakshatraPada})` : ''}${p.starLord ? `, Star Lord: ${p.starLord}, Sub Lord: ${p.subLord}` : ''}`
    ).join('\n');

    const formattedHouses = chart.houses.map((h: any) => 
      `House ${h.houseNumber}: ${h.signDegree.toFixed(1)}° in ${h.sign}`
    ).join('\n');

    if (chart.system === 'Vedic') {
      const yogas = chart.yogas.filter((y: any) => y.present).map((y: any) => `- ${y.name}: ${y.description}`).join('\n');
      const activeDasha = chart.dashas[0]?.planet || 'Unknown';
      
      prompt = `Perform a professional Vedic (Jyotish) Astrology birth chart interpretation using the Lahiri Sidereal coordinate details below. 
Include traditional terms but explain them in highly accessible, practical, and constructive terms for the user.

Birth Data: Date ${chart.date}, Time ${chart.time}, Latitude ${chart.latitude}, Longitude ${chart.longitude}
Ayanamsa Name: ${chart.ayanamsaName} (${chart.ayanamsaValue}°)
Ascendant/Lagna: ${chart.ascendant.toFixed(2)}°

PLANET PLACEMENTS:
${formattedPlanets}

HOUSE CUSPS:
${formattedHouses}

ACTIVE VEDIC YOGAS DETECTED:
${yogas || 'None detected'}

CURRENT MAHADASHA (Vimshottari): ${activeDasha}

Write a comprehensive report divided into exactly 4 distinct sections in markdown format:
1. ## Personality & Life Path (Analyze Ascendant, Moon, Sun, Nakshatras and active Vedic Yogas)
2. ## Career & Abundance (Analyze the 10th house, 2nd house, and career significators)
3. ## Love, Soulmate & Relationships (Analyze the 7th house and Venus/Mars placements)
4. ## Spiritual Journey & Guidance (Offer karmic insights based on Rahu/Ketu nodes and provide 3 practical Vedic remedies or tips for balance)`;
    } else if (chart.system === 'KP') {
      prompt = `Perform a professional KP (Krishnamurti Paddhati) Astrology chart analysis. 
KP is famous for its precision, sub-lord theory, and stellar-level analysis. Be very scientific and specific.

Birth Data: Date ${chart.date}, Time ${chart.time}, Latitude ${chart.latitude}, Longitude ${chart.longitude}
KP Ayanamsa: ${chart.ayanamsaValue}°
Ascendant: ${chart.ascendant.toFixed(2)}°

PLANETS & CUSPS (with KP Star Lords and Sub Lords):
${formattedPlanets}

HOUSE CUSPS:
${formattedHouses}

Write a structured KP Astrology report in markdown format:
1. ## Core Behavioral Signature (Analyze the Ascendant Star/Sub Lord, Moon Star/Sub Lord, and mental constitution)
2. ## Career & Professional Destiny (Analyse Cusps 2, 6, 10 and 11, focusing on planet/house sublords to predict favorable domains)
3. ## Relational Harmony & Partnership (Analyse Cusp 7, 5, and 11 sublords to predict partnership chemistry, timing, and characteristics)
4. ## Golden Guidance & Transit Adjustments (Identify key life challenges based on planetary sub-lords and offer scientific KP astrology remedies)`;
    } else {
      // Western Astrology
      const formattedAspects = chart.aspects.map((a: any) => 
        `- ${a.planet1} ${a.type} ${a.planet2} (Orb ${a.orb}°)`
      ).join('\n');

      prompt = `Perform a professional Western Tropical Astrology chart interpretation. Focus on psychological depth, potential challenges, and growth opportunities.

Birth Data: Date ${chart.date}, Time ${chart.time}, Latitude ${chart.latitude}, Longitude ${chart.longitude}
Ascendant (Rising Sign): ${chart.ascendant.toFixed(2)}°

PLANET PLACEMENTS:
${formattedPlanets}

HOUSE PLACEMENTS:
${formattedHouses}

MAJOR ASPECTS DETECTED:
${formattedAspects || 'No major aspects within orb limits.'}

Write a comprehensive psychological astrology report in markdown format:
1. ## Core Self, Ego & Emotions (Analyze the Rising Sign, Sun sign, Moon sign, and their interactions)
2. ## Profession, Calling & Midheaven (Analyze the 10th House, Midheaven sign, 2nd House of values/wealth, and Saturn)
3. ## Attraction, Bonding & Intimacy (Analyze the 7th House, 5th House, Venus, and Mars positions and relational aspects)
4. ## Growth Catalysts & Evolutionary Advice (Deconstruct major aspects, hard squares or oppositions, and give 3 empowering growth guidelines)`;
    }

    const response = await client.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        systemInstruction: 'You are a master astrologer with 20 years of experience, holding deep expertise in Vedic Jyotish, Krishnamurti Paddhati (KP), and Western Psychological Astrology. Write elegant, deeply accurate, constructive, and uplifting interpretations.',
      }
    });

    res.json({ interpretation: response.text });
  } catch (error: any) {
    console.error('Gemini interpretation error:', error);
    res.status(500).json({ error: error.message || 'Gemini API failed to generate interpretations.' });
  }
});

// 4. Personalized Daily Horoscope API
app.post('/api/astrology/daily-horoscope', async (req, res) => {
  const { chart, currentLocalTime } = req.body;

  if (!chart) {
    return res.status(400).json({ error: 'Birth chart details are required' });
  }

  try {
    const client = getAIClient();
    const system = chart.system;
    
    // Find Sun sign
    const sunPlanet = chart.planets.find((p: any) => p.name === 'Sun');
    const moonPlanet = chart.planets.find((p: any) => p.name === 'Moon');
    const sunSign = sunPlanet ? sunPlanet.sign : 'Aries';
    const moonSign = moonPlanet ? moonPlanet.sign : 'Aries';

    const prompt = `Generate a highly personalized, deep daily horoscope reading for an individual with the following birth chart features:
System: ${system}
Sun Sign: ${sunSign} (${sunPlanet ? sunPlanet.longitude : 0}° longitude)
Moon Sign: ${moonSign} (${moonPlanet ? moonPlanet.longitude : 0}° longitude)
Ascendant: ${chart.ascendant.toFixed(1)}° in ${chart.houses[0]?.sign || 'Aries'}
Calculated Chart: ${JSON.stringify(chart.planets.map((p: any) => ({ name: p.name, sign: p.sign, house: p.house })))}

Target Date for reading: ${currentLocalTime || 'Today'}

Provide a highly relevant, customized reading for:
1. **Cosmic Theme of the Day**: A single inspiring focus.
2. **Mind & Mood**: Emotional state based on their Moon and transit influences.
3. **Career & Energy**: Favorable activities and professional warnings.
4. **Love & Connections**: Romantic and relationship energy.
5. **Astro Rating**: Ratings out of 5 for Wealth, Love, and Energy.

Write in a warm, expert, and deeply personalized style. Do not use generic statements.`;

    const response = await client.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        systemInstruction: 'You are an elite daily astrologer who synthesizes natal planetary configurations with current cosmic transits.',
      }
    });

    res.json({ reading: response.text });
  } catch (error: any) {
    console.error('Horoscope error:', error);
    res.status(500).json({ error: error.message || 'Daily horoscope generation failed.' });
  }
});

// 5. Planetary Transit Alerts API
app.post('/api/astrology/transit-alerts', async (req, res) => {
  const { chart } = req.body;

  if (!chart) {
    return res.status(400).json({ error: 'Natal chart data is required' });
  }

  try {
    const client = getAIClient();

    // Today's general planetary transits (can generate rough positions for today using our engine)
    const todayJD = getJulianDate(new Date().toISOString().split('T')[0], '12:00:00', 0);
    const todayTransits = generateAstrologyChart(
      new Date().toISOString().split('T')[0],
      '12:00:00',
      0, 0, 0,
      chart.system
    );

    const prompt = `Analyze planetary transits against the user's natal chart and generate exactly 3 highly relevant and active Planetary Transit Alerts/Notifications.

NATAL CHART POSITIONS (Birth Chart):
${chart.planets.map((p: any) => `- Natal ${p.name} in ${p.sign} (House ${p.house})`).join('\n')}

CURRENT TRANSITING POSITIONS (Current Sky):
${todayTransits.planets.map((p: any) => `- Transiting ${p.name} in ${p.sign}`).join('\n')}

Identify major transit alignments (e.g., Saturn Transiting over Natal Saturn/Moon, Jupiter transiting their Ascendant or 10th house, Mercury Retrograde affecting their charts, or Sun/Mars conjunct active natal placements).

Return exactly 3 alert objects in a JSON list format:
[
  {
    "id": "1",
    "planet": "Planet Name",
    "title": "Short catchy alert title",
    "severity": "info" | "warning" | "success",
    "description": "Deep psychological or practical explanation of what this transit means for their daily activities and decisions."
  },
  ...
]`;

    const response = await client.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        systemInstruction: 'You are an astrological transit alert engine. Detect significant conjunctions, squares, or trines between current transiting planets and the user\'s natal positions and output precise JSON alerts.',
      }
    });

    const alerts = JSON.parse(response.text.trim());
    res.json({ alerts });
  } catch (error: any) {
    console.error('Transit alerts error:', error);
    // Return mock fallback alerts if Gemini is not set up or fails
    res.json({
      alerts: [
        {
          id: '1',
          planet: 'Saturn',
          title: 'Saturn Transit Reflection',
          severity: 'warning',
          description: 'Saturn is stabilizing your natal foundations. This is a powerful cycle to review long-term career goals and establish structural discipline in your finances.'
        },
        {
          id: '2',
          planet: 'Jupiter',
          title: 'Jupiter Expansion Phase',
          severity: 'success',
          description: 'Jupiter is forming a favorable aspect to your lunar alignment, boosting optimism, creative solutions, and bringing unexpected social support.'
        },
        {
          id: '3',
          planet: 'Mercury',
          title: 'Mercury Focus Check',
          severity: 'info',
          description: 'Mercury encourages you to reorganize contracts, schedules, and communication channels. Pay close attention to fine-print details in projects today.'
        }
      ]
    });
  }
});

// 6. Deep KP & Vedic Life Events Predictor with Internet Grounding
app.post('/api/astrology/event-analysis', async (req, res) => {
  const { chart, eventKey, eventName } = req.body;

  if (!chart || !eventKey) {
    return res.status(400).json({ error: 'Birth chart and event details are required' });
  }

  try {
    const client = getAIClient();

    // Prepare a detailed description of the chart for the model
    const formattedPlanets = chart.planets.map((p: any) => 
      `${p.name}: ${p.signDegree.toFixed(2)}° in ${p.sign}, House ${p.house}, Nakshatra: ${p.nakshatra} (Pada ${p.nakshatraPada}), Star Lord: ${p.starLord || 'Unknown'}, Sub Lord: ${p.subLord || 'Unknown'}`
    ).join('\n');

    const formattedHouses = chart.houses.map((h: any) => 
      `House ${h.houseNumber}: ${h.signDegree.toFixed(2)}° in ${h.sign}`
    ).join('\n');

    const currentDasha = chart.dashas ? chart.dashas.map((d: any) => `- Mahadasha: ${d.planet}, starts: ${d.start}`).slice(0, 4).join('\n') : 'Unknown';

    const prompt = `You are an elite astrologer specializing in Vedic (Jyotish) and Krishnamurti Paddhati (KP) systems. 
Perform a deep, scientific astrological event manifestation analysis for the event: "${eventName || eventKey}" using the natal chart details provided below.

First, search the internet to fetch the exact, authoritative KP (Krishnamurti Paddhati) house/cusp sub-lord combinations (e.g., 2nd, 7th, 11th houses for marriage; 2nd, 6th, 10th, 11th for career/job promotion; 3rd, 9th, 12th for foreign travel) and traditional Vedic astrology combinations (house lords, significators, yoga associations) for this specific event.

Then, apply those exact rules to the following birth chart to perform a highly personalized analysis and prediction:

Zodiac System Active: ${chart.system} (Sidereal Lahiri / KP Ayanamsa / Tropical Western)

BIRTH CHART PLANETARY CONFIGURATIONS:
${formattedPlanets}

BIRTH CHART HOUSE CUSPS:
${formattedHouses}

ACTIVE VIMSHOTTARI DASHAS:
${currentDasha}

Write a comprehensive report divided into exactly 5 distinct sections in markdown format:
1. ### Core Astrological Rulebook (List the exact KP house combinations, star/sub-lord requirements, and Vedic rules found in your search)
2. ### Natal Chart House & Planet Analysis (Check the relevant houses, house lords, and planetary significators in this specific chart)
3. ### KP Cusp & Sub-Lord Connection Check (Inspect the star lords and sub lords of the relevant houses in this chart. Do they signify the required combination houses?)
4. ### Dasha Timing & Activation Predictor (Estimate the probability and timeframe of manifestation based on the active Vimshottari Mahadasha/Antardasha)
5. ### Remedies & Empowerment Blueprint (Suggest highly effective Vedic and KP remedies, colors, or days to strengthen positive energies)

Keep the analysis highly technical, structured, and informative. Reference the star lords and sub-lords precisely.`;

    const response = await client.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        systemInstruction: 'You are an advanced astrological event analyzer who combines traditional Vedic Jyotish with high-precision KP (Krishnamurti Paddhati) Astrology. You search the internet for exact planetary and house rules and apply them rigorously to the natal chart.',
      }
    });

    // Extract search grounding chunks
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const citations = chunks.map((c: any) => ({
      title: c.web?.title || 'Astrological Reference',
      uri: c.web?.uri || '#'
    })).filter((c: any, index: number, self: any[]) => 
      c.uri !== '#' && self.findIndex(t => t.uri === c.uri) === index
    );

    res.json({ 
      analysis: response.text,
      citations 
    });
  } catch (error: any) {
    console.error('Event analysis error:', error);
    res.status(500).json({ error: error.message || 'Failed to generate event analysis.' });
  }
});


// Serve static assets in production, otherwise use Vite dev server
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[AstroSphere Server] Running on http://localhost:${PORT}`);
  });
}

startServer();
