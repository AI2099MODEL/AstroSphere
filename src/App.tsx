import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Compass, 
  MapPin, 
  Clock, 
  Calendar, 
  Search, 
  Sparkles, 
  Grid, 
  AlertTriangle, 
  ArrowRight, 
  BookOpen, 
  TrendingUp, 
  User, 
  Info, 
  Download, 
  Upload, 
  Trash2, 
  FileText,
  Activity,
  Award,
  ChevronRight,
  RefreshCw,
  Zap,
  CheckCircle2,
  Lock,
  Globe
} from 'lucide-react';
import { ZODIAC_SIGNS, NAKSHATRAS, type AstrologyChartData, type PlanetPosition, type HouseCusp, type Aspect, type VedicYoga, type DashaPeriod } from './lib/astrology';
import { generateAstrologyPDF } from './lib/pdf';

const SIGN_TO_NUM: Record<string, number> = {
  'Aries': 1, 'Taurus': 2, 'Gemini': 3, 'Cancer': 4, 'Leo': 5, 'Virgo': 6,
  'Libra': 7, 'Scorpio': 8, 'Sagittarius': 9, 'Capricorn': 10, 'Aquarius': 11, 'Pisces': 12
};

const NUM_TO_SIGN = [
  'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
  'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'
];

const SIGN_LORDS: Record<string, string> = {
  'Aries': 'Mars', 'Taurus': 'Venus', 'Gemini': 'Mercury', 'Cancer': 'Moon', 'Leo': 'Sun', 'Virgo': 'Mercury',
  'Libra': 'Venus', 'Scorpio': 'Mars', 'Sagittarius': 'Jupiter', 'Capricorn': 'Saturn', 'Aquarius': 'Saturn', 'Pisces': 'Jupiter'
};

function calculateArudhaPadaFallback(houseNum: number, chartData: any): string {
  if (!chartData || !chartData.houses || !chartData.planets) {
    return NUM_TO_SIGN[houseNum - 1] || 'Aries';
  }
  const hCusp = chartData.houses[houseNum - 1];
  const houseSign = hCusp?.sign || NUM_TO_SIGN[houseNum - 1];
  const lordName = SIGN_LORDS[houseSign] || 'Mars';
  const lordPlanet = chartData.planets.find((p: any) => p.name === lordName);
  const lordSign = lordPlanet?.sign || houseSign;
  
  const hSignNum = SIGN_TO_NUM[houseSign] || houseNum;
  const lSignNum = SIGN_TO_NUM[lordSign] || hSignNum;
  
  const distance = (lSignNum - hSignNum + 12) % 12;
  let arudhaSignNum = (lSignNum + distance - 1) % 12 + 1;
  
  // Parasara Exceptions
  if (arudhaSignNum === hSignNum) {
    // Falls in the house itself -> Go 10 houses forward
    arudhaSignNum = (hSignNum + 10 - 1) % 12 + 1;
  } else if ((arudhaSignNum - hSignNum + 12) % 12 === 6) {
    // Falls in the 7th house -> Go 4 houses forward from start
    arudhaSignNum = (hSignNum + 4 - 1) % 12 + 1;
  }
  
  return NUM_TO_SIGN[arudhaSignNum - 1];
}

export default function App() {
  // Birth Profile Input State
  const [date, setDate] = useState('1995-10-15');
  const [time, setTime] = useState('08:30');
  const [cityName, setCityName] = useState('New York, USA');
  const [latitude, setLatitude] = useState(40.7128);
  const [longitude, setLongitude] = useState(-74.0060);
  const [timezone, setTimezone] = useState(-5);
  const [system, setSystem] = useState<'Vedic' | 'KP' | 'Western'>('Vedic');

  // Location Autocomplete State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Saved Profiles State
  const [savedProfiles, setSavedProfiles] = useState<any[]>([]);
  const [currentProfileName, setCurrentProfileName] = useState('Default Profile');

  // Calculated Results State
  const [chartData, setChartData] = useState<AstrologyChartData | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  
  // Interpretation & Gemini API State
  const [interpretation, setInterpretation] = useState('');
  const [isGeneratingInterpretation, setIsGeneratingInterpretation] = useState(false);
  const [activeReportTab, setActiveReportTab] = useState<string>('personality');
  
  // Daily Horoscope State
  const [dailyHoroscope, setDailyHoroscope] = useState('');
  const [isGeneratingHoroscope, setIsGeneratingHoroscope] = useState(false);
  
  // Transit Alerts State
  const [transitAlerts, setTransitAlerts] = useState<any[]>([]);
  const [isGeneratingAlerts, setIsGeneratingAlerts] = useState(false);

  // General App Tabs: "chart" | "interpretation" | "horoscope" | "dashas" | "yogas" | "events" | "jaimini" | "divisional" | "ashtakavarga" | "advancedDashas"
  const [activeSection, setActiveSection] = useState<
    'chart' | 'interpretation' | 'horoscope' | 'dashas' | 'yogas' | 'events' | 'jaimini' | 'divisional' | 'ashtakavarga' | 'advancedDashas'
  >('chart');

  // New Jagannatha Hora selections state
  const [selectedDivisionalChart, setSelectedDivisionalChart] = useState<string>('D-9_navamsa');
  const [selectedGrahaDasha, setSelectedGrahaDasha] = useState<string>('vimsottari');
  const [selectedRasiDasha, setSelectedRasiDasha] = useState<string>('narayana');

  // Event Predictor State
  const [selectedEventKey, setSelectedEventKey] = useState<string>('marriage');
  const [isAnalyzingEvent, setIsAnalyzingEvent] = useState(false);
  const [eventAnalysisResult, setEventAnalysisResult] = useState<string>('');
  const [eventCitations, setEventCitations] = useState<any[]>([]);

  // Load Saved Profiles & Default Calculations
  useEffect(() => {
    const saved = localStorage.getItem('astrosphere_profiles');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setSavedProfiles(parsed);
        if (parsed.length > 0) {
          loadProfile(parsed[0]);
        } else {
          triggerCalculation(date, time, latitude, longitude, timezone, system);
        }
      } catch (e) {
        triggerCalculation(date, time, latitude, longitude, timezone, system);
      }
    } else {
      // Default to New York Profile
      const defaultProf = {
        name: 'Alex Mercer (Birth)',
        date: '1995-10-15',
        time: '08:30',
        cityName: 'New York, USA',
        latitude: 40.7128,
        longitude: -74.0060,
        timezone: -5,
        system: 'Vedic'
      };
      setSavedProfiles([defaultProf]);
      localStorage.setItem('astrosphere_profiles', JSON.stringify([defaultProf]));
      loadProfile(defaultProf);
    }
  }, []);

  // Handle outside clicks for geocode dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Auto trigger calculations when system or coordinates change
  const triggerCalculation = async (
    targetDate: string,
    targetTime: string,
    lat: number,
    lng: number,
    tz: number,
    sys: 'Vedic' | 'KP' | 'Western'
  ) => {
    setIsCalculating(true);
    try {
      const response = await fetch('/api/astrology/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: targetDate,
          time: targetTime + ':00',
          latitude: lat,
          longitude: lng,
          timezone: tz,
          system: sys
        })
      });

      if (!response.ok) throw new Error('Astrology calculations failed');
      const data = await response.json();
      setChartData(data.chart);
      
      // Reset AI elements on change
      setInterpretation('');
      setDailyHoroscope('');
      setTransitAlerts([]);
    } catch (err) {
      console.error(err);
    } finally {
      setIsCalculating(false);
    }
  };

  // Profile management
  const loadProfile = (profile: any) => {
    setCurrentProfileName(profile.name);
    setDate(profile.date);
    setTime(profile.time);
    setCityName(profile.cityName);
    setLatitude(profile.latitude);
    setLongitude(profile.longitude);
    setTimezone(profile.timezone);
    setSystem(profile.system);
    triggerCalculation(profile.date, profile.time, profile.latitude, profile.longitude, profile.timezone, profile.system);
  };

  const handleCreateProfile = () => {
    const name = prompt('Enter a name for this astrological profile:', 'My Profile');
    if (!name) return;

    const newProfile = {
      name,
      date,
      time,
      cityName,
      latitude,
      longitude,
      timezone,
      system
    };

    const updated = [...savedProfiles.filter(p => p.name !== name), newProfile];
    setSavedProfiles(updated);
    setCurrentProfileName(name);
    localStorage.setItem('astrosphere_profiles', JSON.stringify(updated));
  };

  const handleDeleteProfile = (nameToDelete: string) => {
    const updated = savedProfiles.filter(p => p.name !== nameToDelete);
    setSavedProfiles(updated);
    localStorage.setItem('astrosphere_profiles', JSON.stringify(updated));
    if (updated.length > 0) {
      loadProfile(updated[0]);
    }
  };

  // Location search autocomplete
  const searchLocation = async (val: string) => {
    setSearchQuery(val);
    if (val.length < 3) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const response = await fetch(`/api/astrology/geocode?q=${encodeURIComponent(val)}`);
      if (response.ok) {
        const data = await response.json();
        setSearchResults(data.results);
        setShowDropdown(true);
      }
    } catch (error) {
      console.error('Location search failed:', error);
    } finally {
      setIsSearching(false);
    }
  };

  const selectLocation = (loc: any) => {
    setCityName(loc.display_name.split(',')[0] + ', ' + (loc.country || ''));
    setLatitude(loc.latitude);
    setLongitude(loc.longitude);
    setTimezone(loc.timezone);
    setShowDropdown(false);
    setSearchQuery('');
    triggerCalculation(date, time, loc.latitude, loc.longitude, loc.timezone, system);
  };

  // Trigger Gemini-powered interpretations
  const generateInterpretation = async () => {
    if (!chartData) return;
    setIsGeneratingInterpretation(true);
    setInterpretation('');
    try {
      const response = await fetch('/api/astrology/interpret', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chart: chartData })
      });
      const data = await response.json();
      if (data.error) throw new Error(data.error);
      setInterpretation(data.interpretation);
      setActiveSection('interpretation');
    } catch (error: any) {
      alert('Error: ' + error.message);
    } finally {
      setIsGeneratingInterpretation(false);
    }
  };

  // Trigger Personalized Daily Horoscope
  const generateDailyHoroscope = async () => {
    if (!chartData) return;
    setIsGeneratingHoroscope(true);
    setDailyHoroscope('');
    try {
      const response = await fetch('/api/astrology/daily-horoscope', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chart: chartData,
          currentLocalTime: new Date().toLocaleString()
        })
      });
      const data = await response.json();
      if (data.error) throw new Error(data.error);
      setDailyHoroscope(data.reading);
      setActiveSection('horoscope');
    } catch (error: any) {
      alert('Error generating horoscope: ' + error.message);
    } finally {
      setIsGeneratingHoroscope(false);
    }
  };

  // Astrological Events list mapping
  const ASTRO_EVENTS = [
    { key: 'marriage', name: 'Marriage, Love & Life Partnership' },
    { key: 'career', name: 'Job, Promotion, Career Success & Business' },
    { key: 'wealth', name: 'Wealth, Assets, Inheritance & Financial Windfalls' },
    { key: 'education', name: 'Academic Success, Competitive Exams & Higher Studies' },
    { key: 'foreign_travel', name: 'Foreign Travel, Visas, Migration & Settlement' },
    { key: 'childbirth', name: 'Childbirth, Progeny, Family Planning & Offspring' },
    { key: 'property', name: 'Property, Home Purchase & Vehicles' },
    { key: 'health', name: 'Health Wellness, Disease Diagnostics & Recovery Cycle' }
  ];

  // Trigger Gemini-powered Event Predictor with internet grounding
  const analyzeEvent = async (eventKey: string) => {
    if (!chartData) return;
    setIsAnalyzingEvent(true);
    setEventAnalysisResult('');
    setEventCitations([]);
    const matchedEvent = ASTRO_EVENTS.find(e => e.key === eventKey);
    const eventName = matchedEvent ? matchedEvent.name : eventKey;

    try {
      const response = await fetch('/api/astrology/event-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chart: chartData,
          eventKey,
          eventName
        })
      });
      const data = await response.json();
      if (data.error) throw new Error(data.error);
      setEventAnalysisResult(data.analysis);
      setEventCitations(data.citations || []);
      setActiveSection('events');
    } catch (error: any) {
      alert('Error analyzing event: ' + error.message);
    } finally {
      setIsAnalyzingEvent(false);
    }
  };

  // Trigger Transit alerts
  const generateTransitAlerts = async () => {
    if (!chartData) return;
    setIsGeneratingAlerts(true);
    try {
      const response = await fetch('/api/astrology/transit-alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chart: chartData })
      });
      const data = await response.json();
      setTransitAlerts(data.alerts || []);
    } catch (error) {
      console.error('Transit alerts failed:', error);
    } finally {
      setIsGeneratingAlerts(false);
    }
  };

  // Help Parse Markdown sections for Gemini output
  const parseMarkdownSection = (markdown: string, sectionTitle: string): string => {
    if (!markdown) return '';
    // Look for heading patterns like "## " or "**1. **" or "## Section Name"
    const regex = new RegExp(`##\\s*([^\\n]*${sectionTitle}[^\\n]*)\\n([\\s\\S]*?)(?=\\n##|$)`, 'i');
    const match = markdown.match(regex);
    if (match && match[2]) {
      return match[2].trim();
    }
    // Fallback: search with single # or strong block
    const fallbackRegex = new RegExp(`(?:#|\\*\\*)\\s*([^\\n]*${sectionTitle}[^\\n]*)\\n([\\s\\S]*?)(?=\\n(?:#|\\*\\*)|$)`, 'i');
    const fbMatch = markdown.match(fallbackRegex);
    if (fbMatch && fbMatch[2]) {
      return fbMatch[2].trim();
    }
    return markdown; // Return full if parsing fails
  };

  // Format Longitude to degrees, minutes, seconds representation
  const formatDMS = (decimalDegree: number): string => {
    const deg = Math.floor(decimalDegree);
    const minDecimal = (decimalDegree - deg) * 60;
    const min = Math.floor(minDecimal);
    const sec = Math.round((minDecimal - min) * 60);
    return `${deg}° ${min}' ${sec}"`;
  };

  // Dynamic Chart SVG renders
  const renderVedicChartSVG = () => {
    if (!chartData) return null;
    
    // Group planets by their Vedic house number (1-12)
    const planetsInHouses: Record<number, string[]> = {};
    chartData.planets.forEach(p => {
      const houseNum = p.house;
      if (!planetsInHouses[houseNum]) planetsInHouses[houseNum] = [];
      const isRetro = p.isRetrograde ? ' (R)' : '';
      planetsInHouses[houseNum].push(`${p.name.substring(0, 2)}${isRetro}`);
    });

    // We'll overlay Vedic Sign numbers in each house
    // In South Indian style, signs are fixed. In North Indian style, houses are fixed,
    // and we write the sign number in the house. House 1 Cusp Sign number (1=Aries, 2=Taurus...)
    // is placed in House 1, House 2 gets (H1_Sign + 1) % 12, etc.
    const ascSignIndex = ZODIAC_SIGNS.findIndex(s => s.name === chartData.planets.find(p => p.name === 'Sun')?.sign); // Simplified sign index
    // Find the actual sign of the Ascendant cusp
    const firstHouseSign = chartData.houses[0]?.sign || 'Aries';
    const firstHouseSignNum = ZODIAC_SIGNS.findIndex(s => s.name === firstHouseSign) + 1;

    const getSignNumForHouse = (houseNum: number): number => {
      const num = (firstHouseSignNum + houseNum - 1) % 12;
      return num === 0 ? 12 : num;
    };

    return (
      <svg viewBox="0 0 400 400" className="w-full max-w-[400px] aspect-square bg-[#0c101d] border border-slate-800 rounded-xl shadow-2xl">
        {/* Outer Border */}
        <rect x="10" y="10" width="380" height="380" fill="none" stroke="#e2b04c" strokeWidth="2" />

        {/* Diagonals */}
        <line x1="10" y1="10" x2="390" y2="390" stroke="#475569" strokeWidth="1" />
        <line x1="10" y1="390" x2="390" y2="10" stroke="#475569" strokeWidth="1" />

        {/* Diamond Inner Borders */}
        <line x1="200" y1="10" x2="10" y2="200" stroke="#475569" strokeWidth="1.5" />
        <line x1="10" y1="200" x2="200" y2="390" stroke="#475569" strokeWidth="1.5" />
        <line x1="200" y1="390" x2="390" y2="200" stroke="#475569" strokeWidth="1.5" />
        <line x1="390" y1="200" x2="200" y2="10" stroke="#475569" strokeWidth="1.5" />

        {/* Dynamic Placements of House numbers and Planets */}
        {[
          { house: 1, textX: 200, textY: 70, plX: 200, plY: 100, signX: 200, signY: 45 },
          { house: 2, textX: 130, textY: 40, plX: 100, plY: 65, signX: 155, signY: 30 },
          { house: 3, textX: 70, textY: 100, plX: 55, plY: 125, signX: 45, signY: 80 },
          { house: 4, textX: 100, textY: 190, plX: 100, plY: 215, signX: 70, signY: 200 },
          { house: 5, textX: 70, textY: 300, plX: 55, plY: 320, signX: 45, signY: 330 },
          { house: 6, textX: 130, textY: 365, plX: 100, plY: 345, signX: 155, signY: 375 },
          { house: 7, textX: 200, textY: 330, plX: 200, plY: 305, signX: 200, signY: 360 },
          { house: 8, textX: 270, textY: 365, plX: 300, plY: 345, signX: 245, signY: 375 },
          { house: 9, textX: 330, textY: 300, plX: 345, plY: 320, signX: 355, signY: 330 },
          { house: 10, textX: 300, textY: 190, plX: 300, plY: 215, signX: 330, signY: 200 },
          { house: 11, textX: 330, textY: 100, plX: 345, plY: 125, signX: 355, signY: 80 },
          { house: 12, textX: 270, textY: 40, plX: 300, plY: 65, signX: 245, signY: 30 },
        ].map(pos => {
          const signNum = getSignNumForHouse(pos.house);
          const signSymbol = ZODIAC_SIGNS[signNum - 1]?.symbol || '';
          const pList = planetsInHouses[pos.house] || [];

          return (
            <g key={pos.house} id={`vedic-house-${pos.house}`}>
              {/* House Index Marker */}
              <text x={pos.textX} y={pos.textY} fill="#64748b" fontSize="10" textAnchor="middle" fontWeight="bold">
                H{pos.house}
              </text>
              {/* Zodiac Sign Number for North Indian */}
              <text x={pos.signX} y={pos.signY} fill="#e2b04c" fontSize="12" textAnchor="middle" fontWeight="bold">
                {signNum} {signSymbol}
              </text>
              {/* Planets inside house */}
              {pList.map((pl, idx) => (
                <text
                  key={pl + idx}
                  x={pos.plX}
                  y={pos.plY + idx * 13 - (pList.length * 6)}
                  fill="#f8fafc"
                  fontSize="10"
                  textAnchor="middle"
                  fontWeight="600"
                >
                  {pl}
                </text>
              ))}
            </g>
          );
        })}
      </svg>
    );
  };

  const renderDivisionalChartSVG = (chartKey: string) => {
    if (!chartData || !chartData.divisionalCharts) return null;
    const dChart = chartData.divisionalCharts[chartKey];
    if (!dChart) return (
      <div className="p-12 text-center text-slate-500 text-xs">
        Divisional chart data not available for this calculation.
      </div>
    );

    const ascPlanet = dChart.Ascendant;
    if (!ascPlanet) return null;
    const ascSign = ascPlanet.sign;
    const ascSignIdx = ZODIAC_SIGNS.findIndex(s => s.name === ascSign);

    const planetsInHouses: Record<number, string[]> = {};
    const planetNames = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Rahu', 'Ketu', 'Uranus', 'Neptune'];

    planetNames.forEach(name => {
      const p = dChart[name];
      if (p) {
        const pSignIdx = ZODIAC_SIGNS.findIndex(s => s.name === p.sign);
        if (pSignIdx !== -1) {
          const houseNum = (pSignIdx - ascSignIdx + 12) % 12 + 1;
          if (!planetsInHouses[houseNum]) planetsInHouses[houseNum] = [];
          planetsInHouses[houseNum].push(name.substring(0, 2));
        }
      }
    });

    const getSignNumForHouse = (houseNum: number): number => {
      const num = (ascSignIdx + 1 + houseNum - 1) % 12;
      return num === 0 ? 12 : num;
    };

    return (
      <svg viewBox="0 0 400 400" className="w-full max-w-[400px] aspect-square bg-[#0c101d] border border-slate-800 rounded-xl shadow-2xl">
        <rect x="10" y="10" width="380" height="380" fill="none" stroke="#e2b04c" strokeWidth="2" />
        <line x1="10" y1="10" x2="390" y2="390" stroke="#475569" strokeWidth="1" />
        <line x1="10" y1="390" x2="390" y2="10" stroke="#475569" strokeWidth="1" />
        <line x1="200" y1="10" x2="10" y2="200" stroke="#475569" strokeWidth="1.5" />
        <line x1="10" y1="200" x2="200" y2="390" stroke="#475569" strokeWidth="1.5" />
        <line x1="200" y1="390" x2="390" y2="200" stroke="#475569" strokeWidth="1.5" />
        <line x1="390" y1="200" x2="200" y2="10" stroke="#475569" strokeWidth="1.5" />

        {[
          { house: 1, textX: 200, textY: 70, plX: 200, plY: 100, signX: 200, signY: 45 },
          { house: 2, textX: 130, textY: 40, plX: 100, plY: 65, signX: 155, signY: 30 },
          { house: 3, textX: 70, textY: 100, plX: 55, plY: 125, signX: 45, signY: 80 },
          { house: 4, textX: 100, textY: 190, plX: 100, plY: 215, signX: 70, signY: 200 },
          { house: 5, textX: 70, textY: 300, plX: 55, plY: 320, signX: 45, signY: 330 },
          { house: 6, textX: 130, textY: 365, plX: 100, plY: 345, signX: 155, signY: 375 },
          { house: 7, textX: 200, textY: 330, plX: 200, plY: 305, signX: 200, signY: 360 },
          { house: 8, textX: 270, textY: 365, plX: 300, plY: 345, signX: 245, signY: 375 },
          { house: 9, textX: 330, textY: 300, plX: 345, plY: 320, signX: 355, signY: 330 },
          { house: 10, textX: 300, textY: 190, plX: 300, plY: 215, signX: 330, signY: 200 },
          { house: 11, textX: 330, textY: 100, plX: 345, plY: 125, signX: 355, signY: 80 },
          { house: 12, textX: 270, textY: 40, plX: 300, plY: 65, signX: 245, signY: 30 },
        ].map(pos => {
          const signNum = getSignNumForHouse(pos.house);
          const signSymbol = ZODIAC_SIGNS[signNum - 1]?.symbol || '';
          const pList = planetsInHouses[pos.house] || [];

          return (
            <g key={pos.house} id={`divisional-house-${pos.house}`}>
              <text x={pos.textX} y={pos.textY} fill="#64748b" fontSize="10" textAnchor="middle" fontWeight="bold">
                H{pos.house}
              </text>
              <text x={pos.signX} y={pos.signY} fill="#e2b04c" fontSize="12" textAnchor="middle" fontWeight="bold">
                {signNum} {signSymbol}
              </text>
              {pList.map((pl, idx) => (
                <text
                  key={pl + idx}
                  x={pos.plX}
                  y={pos.plY + idx * 13 - (pList.length * 6)}
                  fill="#f8fafc"
                  fontSize="10"
                  textAnchor="middle"
                  fontWeight="600"
                >
                  {pl}
                </text>
              ))}
            </g>
          );
        })}
      </svg>
    );
  };

  const renderWesternChartWheelSVG = () => {
    if (!chartData) return null;

    const centerX = 200;
    const centerY = 200;
    const R1 = 180; // Outer circle (Signs boundary)
    const R2 = 150; // Middle circle (Planet boundary)
    const R3 = 110; // Inner circle (Aspect boundary)

    const ascendantLong = chartData.ascendant;

    // Convert decimal degree to radians oriented such that Ascendant sits at 180 deg (Left horizontal)
    const getCoordinates = (degree: number, R: number) => {
      // theta is angle counter-clockwise from Ascendant
      const theta = degree - ascendantLong;
      const angleRad = (Math.PI / 180) * (180 - theta);
      return {
        x: centerX + R * Math.cos(angleRad),
        y: centerY + R * Math.sin(angleRad)
      };
    };

    // Draw the 12 signs segments
    const signArcs: any[] = [];
    for (let i = 0; i < 12; i++) {
      const startDeg = i * 30;
      const endDeg = (i + 1) * 30;
      const pStart1 = getCoordinates(startDeg, R1);
      const pEnd1 = getCoordinates(endDeg, R1);
      const pStart2 = getCoordinates(startDeg, R2);
      const pEnd2 = getCoordinates(endDeg, R2);
      const pMid = getCoordinates(startDeg + 15, R1 - 15);

      const signMeta = ZODIAC_SIGNS[i];

      signArcs.push(
        <g key={i}>
          {/* Radial divisions for signs */}
          <line x1={pStart1.x} y1={pStart1.y} x2={pStart2.x} y2={pStart2.y} stroke="#334155" strokeWidth="1" />
          {/* Sign Symbols */}
          <text x={pMid.x} y={pMid.y + 4} fill="#e2b04c" fontSize="13" textAnchor="middle" fontWeight="bold">
            {signMeta.symbol}
          </text>
        </g>
      );
    }

    // Draw house cusps
    const houseLines = chartData.houses.map((h, i) => {
      const pStart = getCoordinates(h.longitude, R2);
      const pEnd = getCoordinates(h.longitude, R3);
      const pLabel = getCoordinates(h.longitude + 15, R3 - 12);
      
      const isAscOrMc = h.houseNumber === 1 || h.houseNumber === 10;

      return (
        <g key={h.houseNumber}>
          <line 
            x1={pStart.x} y1={pStart.y} 
            x2={pEnd.x} y2={pEnd.y} 
            stroke={isAscOrMc ? '#e2b04c' : '#475569'} 
            strokeWidth={isAscOrMc ? '2' : '1'} 
          />
          {/* House numbers labeled inside */}
          <text x={pLabel.x} y={pLabel.y + 4} fill="#64748b" fontSize="8" textAnchor="middle">
            {h.houseNumber}
          </text>
        </g>
      );
    });

    // Draw aspect lines inside the central circle (R3)
    const aspectLines = chartData.aspects.map((asp, idx) => {
      const p1 = chartData.planets.find(pl => pl.name === asp.planet1);
      const p2 = chartData.planets.find(pl => pl.name === asp.planet2);
      if (!p1 || !p2) return null;

      const c1 = getCoordinates(p1.longitude, R3);
      const c2 = getCoordinates(p2.longitude, R3);

      return (
        <line 
          key={idx} 
          x1={c1.x} y1={c1.y} 
          x2={c2.x} y2={c2.y} 
          stroke={asp.color} 
          strokeWidth="1" 
          strokeOpacity="0.4"
          strokeDasharray={asp.type === 'Square' || asp.type === 'Opposition' ? '2 2' : '0'}
        />
      );
    });

    // Plot planets as points and labels
    const planetLabels = chartData.planets.map((p, i) => {
      // Avoid overlapping text using concentric layers or offsets
      const layer = p.name === 'Sun' || p.name === 'Mercury' ? R2 - 20 : R2 - 35;
      const coords = getCoordinates(p.longitude, layer);
      const dotCoords = getCoordinates(p.longitude, R2);

      return (
        <g key={p.name} className="cursor-pointer">
          {/* Point on boundary */}
          <circle cx={dotCoords.x} cy={dotCoords.y} r="3" fill="#38bdf8" />
          <line x1={dotCoords.x} y1={dotCoords.y} x2={coords.x} y2={coords.y} stroke="#1e293b" strokeWidth="0.5" />
          {/* Planet abbreviation label */}
          <text x={coords.x} y={coords.y + 3} fill="#f8fafc" fontSize="9" textAnchor="middle" fontWeight="bold">
            {p.name.substring(0, 2)}{p.isRetrograde ? 'ᴿ' : ''}
          </text>
        </g>
      );
    });

    return (
      <svg viewBox="0 0 400 400" className="w-full max-w-[400px] aspect-square bg-[#0c101d] border border-slate-800 rounded-xl shadow-2xl">
        {/* Background stars mesh decorative */}
        <circle cx={centerX} cy={centerY} r={R1} fill="none" stroke="#334155" strokeWidth="1" />
        <circle cx={centerX} cy={centerY} r={R2} fill="none" stroke="#1e293b" strokeWidth="1" />
        <circle cx={centerX} cy={centerY} r={R3} fill="none" stroke="#e2b04c" strokeWidth="1" strokeDasharray="4 4" />

        {/* Aspects (Drawn behind planets) */}
        {aspectLines}

        {/* Signs Ring */}
        {signArcs}

        {/* Houses */}
        {houseLines}

        {/* Planet placements */}
        {planetLabels}

        {/* Center Pivot */}
        <circle cx={centerX} cy={centerY} r="5" fill="#e2b04c" />
      </svg>
    );
  };

  return (
    <div className="min-h-screen bg-[#070a13] text-slate-100 flex flex-col font-sans selection:bg-[#e2b04c]/30 selection:text-[#e2b04c]">
      
      {/* 🚀 Sleek Header */}
      <header className="sticky top-0 z-40 bg-[#070a13]/90 backdrop-blur-md border-b border-slate-800 py-3 px-4 md:px-8 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 bg-gradient-to-tr from-[#e2b04c] to-amber-500 rounded-xl flex items-center justify-center text-slate-950 font-bold shadow-lg shadow-amber-500/20">
            <Compass className="h-5 w-5 animate-spin-slow" />
          </div>
          <div>
            <h1 id="app-title" className="text-xl font-bold tracking-tight bg-gradient-to-r from-amber-400 via-amber-200 to-white bg-clip-text text-transparent">AstroSphere Pro</h1>
            <p className="text-xs text-slate-400 font-mono">Precision Astrological Systems Engine</p>
          </div>
        </div>

        {/* System Settings Toggler */}
        <div className="flex items-center gap-1 bg-[#0f1526] border border-slate-800 p-1 rounded-lg">
          {(['Vedic', 'KP', 'Western'] as const).map(sys => (
            <button
              key={sys}
              id={`system-toggle-${sys.toLowerCase()}`}
              onClick={() => {
                setSystem(sys);
                triggerCalculation(date, time, latitude, longitude, timezone, sys);
              }}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-all duration-300 ${
                system === sys 
                  ? 'bg-[#e2b04c] text-slate-950 shadow-md' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {sys}
            </button>
          ))}
        </div>
      </header>

      {/* 🔮 Dashboard Core */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* 🛠️ LEFT RAIL: Profile Setup & Controls (4 Cols) */}
        <section className="lg:col-span-4 flex flex-col gap-6" id="input-controls-section">
          
          {/* Birth Profile Customizer */}
          <div className="bg-[#0f1526]/80 border border-slate-800 rounded-2xl p-6 backdrop-blur-sm relative overflow-hidden shadow-xl">
            <div className="absolute -top-12 -right-12 h-24 w-24 bg-amber-500/10 blur-3xl rounded-full" />
            
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-sm font-mono text-[#e2b04c] tracking-widest uppercase flex items-center gap-2">
                <User className="h-4 w-4" /> Birth Profile
              </h2>
              <div className="flex items-center gap-2">
                <button 
                  onClick={handleCreateProfile}
                  className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-amber-400 transition"
                  title="Save Profile"
                >
                  <Download className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Saved Profile selector */}
            <div className="mb-4">
              <label className="text-xs text-slate-400 block mb-1">Active Profile</label>
              <div className="flex gap-2">
                <select
                  value={currentProfileName}
                  onChange={(e) => {
                    const prof = savedProfiles.find(p => p.name === e.target.value);
                    if (prof) loadProfile(prof);
                  }}
                  className="flex-1 bg-[#070a13] border border-slate-800 text-sm rounded-lg px-3 py-2 text-slate-200 outline-none focus:border-amber-400 transition"
                >
                  {savedProfiles.map(p => (
                    <option key={p.name} value={p.name}>{p.name}</option>
                  ))}
                </select>
                {savedProfiles.length > 1 && (
                  <button
                    onClick={() => handleDeleteProfile(currentProfileName)}
                    className="p-2 border border-red-500/20 bg-red-950/20 hover:bg-red-950/50 text-red-400 rounded-lg transition"
                    title="Delete Active Profile"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Manual Form Setup */}
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-400 block mb-1 flex items-center gap-1">
                    <Calendar className="h-3 w-3 text-amber-500" /> Birth Date
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => {
                      setDate(e.target.value);
                      triggerCalculation(e.target.value, time, latitude, longitude, timezone, system);
                    }}
                    className="w-full bg-[#070a13] border border-slate-800 text-sm rounded-lg px-3 py-2 text-slate-200 outline-none focus:border-amber-400 transition"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1 flex items-center gap-1">
                    <Clock className="h-3 w-3 text-amber-500" /> Time (Local)
                  </label>
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => {
                      setTime(e.target.value);
                      triggerCalculation(date, e.target.value, latitude, longitude, timezone, system);
                    }}
                    className="w-full bg-[#070a13] border border-slate-800 text-sm rounded-lg px-3 py-2 text-slate-200 outline-none focus:border-amber-400 transition"
                  />
                </div>
              </div>

              {/* Birth Place with Autocomplete */}
              <div className="relative" ref={dropdownRef}>
                <label className="text-xs text-slate-400 block mb-1 flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-amber-500" /> Birth City & Place
                </label>
                <div className="flex bg-[#070a13] border border-slate-800 rounded-lg overflow-hidden focus-within:border-amber-400 transition">
                  <span className="p-2.5 text-slate-500">
                    <Search className="h-4 w-4" />
                  </span>
                  <input
                    type="text"
                    placeholder="Search birth city..."
                    value={searchQuery || cityName}
                    onChange={(e) => searchLocation(e.target.value)}
                    onFocus={() => setShowDropdown(searchResults.length > 0)}
                    className="w-full bg-transparent text-sm py-2 px-1 outline-none text-slate-200 placeholder:text-slate-600"
                  />
                  {isSearching && (
                    <div className="p-2.5">
                      <RefreshCw className="h-4 w-4 animate-spin text-amber-400" />
                    </div>
                  )}
                </div>

                {showDropdown && searchResults.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-[#0f1526] border border-slate-800 rounded-xl shadow-2xl z-50 max-h-60 overflow-y-auto">
                    {searchResults.map((item, idx) => (
                      <button
                        key={idx}
                        onClick={() => selectLocation(item)}
                        className="w-full text-left px-4 py-2.5 hover:bg-slate-800/50 border-b border-slate-800 text-xs text-slate-300 flex items-center justify-between gap-2"
                      >
                        <span className="truncate">{item.display_name}</span>
                        <span className="text-[10px] font-mono text-amber-500 shrink-0">
                          TZ: UTC {item.timezone >= 0 ? `+${item.timezone}` : item.timezone}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Coordinates readouts */}
              <div className="grid grid-cols-3 gap-2 bg-[#070a13] p-3 rounded-xl border border-slate-900 font-mono text-[10px]">
                <div>
                  <span className="text-slate-500 block">Latitude</span>
                  <span className="text-slate-300">{latitude.toFixed(4)}°N</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Longitude</span>
                  <span className="text-slate-300">{longitude.toFixed(4)}°E</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Timezone</span>
                  <span className="text-slate-300">UTC {timezone >= 0 ? `+${timezone}` : timezone}</span>
                </div>
              </div>
            </div>
          </div>

          {/* 🌟 Quick AI Launcher */}
          <div className="bg-gradient-to-br from-amber-500/10 to-[#0f1526] border border-amber-500/20 rounded-2xl p-6 relative overflow-hidden shadow-lg">
            <div className="absolute top-0 right-0 p-3 text-amber-500/30">
              <Sparkles className="h-12 w-12 animate-pulse" />
            </div>
            
            <h3 className="text-lg font-bold text-amber-300 mb-2 flex items-center gap-2">
              <Sparkles className="h-5 w-5" /> Gemini Astro Insights
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed mb-4">
              Harness the Gemini model to synthesize your customized birth alignments into deep, comprehensive reports or download a daily planetary alerts digest.
            </p>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={generateInterpretation}
                disabled={isGeneratingInterpretation}
                className="bg-[#e2b04c] text-slate-950 hover:bg-amber-400 font-bold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 transition duration-300 disabled:opacity-50"
              >
                {isGeneratingInterpretation ? (
                  <>
                    <RefreshCw className="h-3 w-3 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <BookOpen className="h-3.5 w-3.5" />
                    Deep Reading
                  </>
                )}
              </button>

              <button
                onClick={generateDailyHoroscope}
                disabled={isGeneratingHoroscope}
                className="bg-slate-800 hover:bg-slate-700 font-bold py-2.5 px-3 rounded-xl text-xs text-white flex items-center justify-center gap-1.5 transition duration-300 disabled:opacity-50"
              >
                {isGeneratingHoroscope ? (
                  <>
                    <RefreshCw className="h-3 w-3 animate-spin" />
                    Predicting...
                  </>
                ) : (
                  <>
                    <TrendingUp className="h-3.5 w-3.5 text-amber-400" />
                    Horoscope
                  </>
                )}
              </button>
            </div>

            <button
              onClick={generateTransitAlerts}
              disabled={isGeneratingAlerts}
              className="mt-2 w-full py-2 bg-[#0c101d] border border-slate-800 hover:border-slate-700 rounded-xl text-xs text-slate-300 flex items-center justify-center gap-1.5 transition duration-300 disabled:opacity-50"
            >
              {isGeneratingAlerts ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin text-amber-400" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
              )}
              {isGeneratingAlerts ? 'Analyzing Current Sky...' : 'Check Real-time Transits & Alerts'}
            </button>
          </div>

          {/* 📡 ACTIVE ALERTS / NOTIFICATIONS */}
          {transitAlerts.length > 0 && (
            <div className="bg-[#0f1526]/60 border border-slate-800 rounded-2xl p-5 shadow-md">
              <h4 className="text-xs font-bold text-amber-400 tracking-wider font-mono uppercase mb-3 flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4 shrink-0" /> Transit Alerts Feed
              </h4>
              <div className="space-y-3">
                {transitAlerts.map(alert => (
                  <div key={alert.id} className="p-3 bg-[#070a13] border-l-2 border-amber-500 rounded-r-xl text-xs space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-slate-200">{alert.title}</span>
                      <span className="text-[10px] bg-amber-500/10 text-amber-400 px-1.5 py-0.5 rounded-full font-mono">{alert.planet}</span>
                    </div>
                    <p className="text-slate-400 leading-normal">{alert.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

        </section>

        {/* 🎨 RIGHT VIEWPORT: Tabs & Dynamic Charts & Dashas (8 Cols) */}
        <section className="lg:col-span-8 flex flex-col gap-6" id="astrology-output-tabs">
          
          {/* Subnavigation Bar */}
          <div className="flex border-b border-slate-800 gap-1 md:gap-4 overflow-x-auto pb-px shrink-0 scrollbar-hide">
            {[
              { id: 'chart', label: 'Dynamic Chart', icon: Compass },
              { id: 'interpretation', label: 'Professional Interpretation', icon: BookOpen },
              { id: 'horoscope', label: 'Personalized Horoscope', icon: TrendingUp },
              { id: 'events', label: 'Event Prediction', icon: Sparkles },
              ...(system !== 'Western' ? [
                { id: 'divisional', label: 'Divisional Charts', icon: Grid },
                { id: 'ashtakavarga', label: 'Ashtakavarga', icon: Activity },
                { id: 'jaimini', label: 'Jaimini & AL', icon: User },
                { id: 'dashas', label: 'Vimshottari Dashas', icon: Grid },
                { id: 'advancedDashas', label: 'JHora Dashas', icon: Clock },
                { id: 'yogas', label: 'Vedic Yogas', icon: Award }
              ] : [])
            ].map(tab => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  id={`tab-btn-${tab.id}`}
                  onClick={() => setActiveSection(tab.id as any)}
                  className={`px-4 py-2.5 text-sm font-semibold border-b-2 flex items-center gap-2 transition duration-300 shrink-0 ${
                    activeSection === tab.id
                      ? 'border-[#e2b04c] text-white bg-slate-800/20'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {activeSection === 'chart' && (
            <div className="space-y-6">
              
              {system === 'Western' ? (
                // 🌌 WESTERN LAYOUT (Single Chart Wheel + Meta)
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center bg-[#0f1526]/50 border border-slate-800/80 p-6 rounded-3xl">
                  {/* Chart Image Panel */}
                  <div className="flex flex-col items-center gap-4">
                    <div className="text-center">
                      <span className="text-xs font-mono text-amber-500 uppercase tracking-widest">Western Astrogram</span>
                      <h3 className="text-base font-bold text-slate-200">Tropical Chart Wheel</h3>
                    </div>
                    
                    {isCalculating ? (
                      <div className="w-full max-w-[400px] aspect-square bg-[#0c101d] border border-slate-800 rounded-xl flex flex-col items-center justify-center gap-3">
                        <RefreshCw className="h-10 w-10 animate-spin text-amber-500" />
                        <span className="text-xs text-slate-400 font-mono">Generating charts...</span>
                      </div>
                    ) : (
                      renderWesternChartWheelSVG()
                    )}

                    <div className="text-[11px] font-mono text-slate-500 flex items-center gap-4">
                      <span>Tropical LST: <span className="text-slate-300">{(chartData?.julianDate ? (chartData.julianDate * 360) % 360 : 0).toFixed(2)}°</span></span>
                    </div>
                  </div>

                  {/* Profile Quick Overview */}
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-lg font-bold text-slate-200 flex items-center gap-2">
                        {cityName} 
                      </h3>
                      <p className="text-xs text-slate-400 font-mono">
                        Birth Date: {date} at {time} | TZ: UTC {timezone}
                      </p>
                    </div>

                    <div className="space-y-3 bg-[#070a13] p-4 rounded-xl border border-slate-900">
                      <h4 className="text-xs font-mono text-amber-400 uppercase tracking-widest">Astronomical Details</h4>
                      
                      <div className="space-y-2 text-xs">
                        <div className="flex justify-between py-1 border-b border-slate-900/50">
                          <span className="text-slate-500">System Base</span>
                          <span className="font-semibold text-slate-300">Tropical (Western)</span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-slate-900/50">
                          <span className="text-slate-500">Julian Date</span>
                          <span className="font-mono text-slate-300">{chartData?.julianDate}</span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-slate-900/50">
                          <span className="text-slate-500">Ascendant</span>
                          <span className="font-mono text-[#e2b04c]">{chartData?.ascendant ? formatDMS(chartData.ascendant) : ''}</span>
                        </div>
                      </div>
                    </div>

                    {/* Gemini Quick trigger if not interpreted yet */}
                    {!interpretation && (
                      <div className="bg-gradient-to-r from-amber-500/10 to-[#101726]/10 p-4 rounded-xl border border-amber-500/10 flex items-center justify-between gap-4">
                        <p className="text-xs text-slate-300 leading-normal">
                          No active reading loaded yet. Generate deep professional planetary interpretation now.
                        </p>
                        <button
                          onClick={generateInterpretation}
                          className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 py-2 rounded-lg text-xs shrink-0 flex items-center gap-1 transition"
                        >
                          <Sparkles className="h-3 w-3" /> Read
                        </button>
                      </div>
                    )}

                    {/* Export PDF Button */}
                    {chartData && (
                      <button
                        onClick={() => generateAstrologyPDF(chartData, interpretation, dailyHoroscope, currentProfileName, cityName)}
                        className="w-full bg-gradient-to-r from-amber-500 to-[#e2b04c] hover:from-amber-600 hover:to-amber-500 text-slate-950 font-bold py-3 px-4 rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-500/10 hover:shadow-amber-500/20 transition duration-300 mt-4"
                      >
                        <FileText className="h-4 w-4 text-slate-950" /> Export Complete PDF Report
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                // 🕉️ VEDIC/KP SIDE-BY-SIDE JAGANNATHA HORA MONITOR
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  
                  {/* Left panel: Dual Charts monitor (8 of 12 columns) */}
                  <div className="lg:col-span-8 bg-[#0f1526]/50 border border-slate-800/80 p-5 rounded-3xl flex flex-col gap-4 justify-between">
                    <div className="flex justify-between items-center border-b border-slate-800/60 pb-3">
                      <div>
                        <span className="text-[10px] font-mono text-amber-500 uppercase tracking-widest">Jagannatha Hora Dashboard</span>
                        <h3 className="text-sm font-bold text-slate-200">Classic Dual Chart Alignment Workspace</h3>
                      </div>
                      <span className="text-[11px] font-mono bg-amber-500/10 text-amber-500 border border-amber-500/10 px-2 py-0.5 rounded">
                        Active Ayanamsa: {chartData?.ayanamsaName}
                      </span>
                    </div>

                    {isCalculating ? (
                      <div className="h-[300px] bg-[#0c101d] border border-slate-800 rounded-2xl flex flex-col items-center justify-center gap-3">
                        <RefreshCw className="h-10 w-10 animate-spin text-amber-500" />
                        <span className="text-xs text-slate-400 font-mono">Drawing celestial circles...</span>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                        
                        {/* 1. D-1 Rasi Birth Chart Panel */}
                        <div className="flex flex-col items-center p-3 bg-[#070a13]/60 border border-slate-900/80 rounded-2xl">
                          <span className="text-[10px] font-mono text-slate-500 uppercase mb-2">D-1 Rasi (Main Horoscope)</span>
                          {renderVedicChartSVG()}
                        </div>

                        {/* 2. D-9 Navamsha / Divisional Varga Chart Panel */}
                        <div className="flex flex-col items-center p-3 bg-[#070a13]/60 border border-slate-900/80 rounded-2xl">
                          <div className="flex justify-between items-center w-full mb-2 px-1">
                            <span className="text-[10px] font-mono text-slate-500 uppercase">Divisional Varga Monitor</span>
                            
                            <select
                              value={selectedDivisionalChart}
                              onChange={(e) => setSelectedDivisionalChart(e.target.value)}
                              className="bg-[#0c101d] border border-slate-800 text-amber-400 text-[10px] rounded px-1.5 py-0.5 focus:outline-none focus:border-amber-500 font-mono font-bold"
                            >
                              <option value="D-2_hora">D-2 Hora (Wealth)</option>
                              <option value="D-3_drekkana">D-3 Drekkana (Siblings)</option>
                              <option value="D-4_chaturthamsa">D-4 Chaturthamsa (Home)</option>
                              <option value="D-7_saptamsa">D-7 Saptamsa (Children)</option>
                              <option value="D-9_navamsa">D-9 Navamsha (Dharma/Spouse)</option>
                              <option value="D-10_dasamsa">D-10 Dasamsa (Career)</option>
                              <option value="D-12_dwadasamsa">D-12 Dwadasamsa (Parents)</option>
                              <option value="D-20_vimsamsa">D-20 Vimsamsa (Spirituality)</option>
                              <option value="D-24_chaturvimsamsa">D-24 Learning</option>
                              <option value="D-30_trimasamsa">D-30 Trimsamsa (Obstacles)</option>
                              <option value="D-60_shastiamsa">D-60 Shastiamsa (Past Life)</option>
                            </select>
                          </div>
                          {renderDivisionalChartSVG(selectedDivisionalChart)}
                        </div>

                      </div>
                    )}

                    <div className="flex justify-between text-[11px] font-mono text-slate-500 pt-2 border-t border-slate-800/40">
                      <span>Sidereal LST: <span className="text-slate-300">{(chartData?.julianDate ? (chartData.julianDate * 360) % 360 : 0).toFixed(2)}°</span></span>
                      <span>Correction Angle: <span className="text-[#e2b04c]">{chartData?.ayanamsaValue?.toFixed(4)}°</span></span>
                    </div>
                  </div>

                  {/* Right panel: Meta and Quick Actions (4 of 12 columns) */}
                  <div className="lg:col-span-4 space-y-4">
                    <div className="bg-[#0f1526]/50 border border-slate-800/80 p-5 rounded-3xl space-y-4">
                      <div>
                        <span className="text-[10px] font-mono text-amber-500 uppercase tracking-wider">Identified Profile</span>
                        <h3 className="text-lg font-bold text-slate-200">
                          {cityName}
                        </h3>
                        <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                          Born {date} at {time} | TZ: UTC {timezone}
                        </p>
                      </div>

                      <div className="space-y-3 bg-[#070a13] p-4 rounded-2xl border border-slate-900">
                        <h4 className="text-xs font-mono text-amber-400 uppercase tracking-widest">Astronomical Constants</h4>
                        
                        <div className="space-y-2 text-xs">
                          <div className="flex justify-between py-1 border-b border-slate-900/50">
                            <span className="text-slate-500">System Mode</span>
                            <span className="font-semibold text-slate-300">Sidereal {system}</span>
                          </div>
                          <div className="flex justify-between py-1 border-b border-slate-900/50">
                            <span className="text-slate-500">Julian Date</span>
                            <span className="font-mono text-slate-300">{chartData?.julianDate}</span>
                          </div>
                          <div className="flex justify-between py-1 border-b border-slate-900/50">
                            <span className="text-slate-500">Ascendant (Lagna)</span>
                            <span className="font-mono text-[#e2b04c] font-bold">{chartData?.ascendant ? formatDMS(chartData.ascendant) : ''}</span>
                          </div>
                        </div>
                      </div>

                      {/* Gemini Reading Trigger */}
                      {!interpretation && (
                        <div className="bg-gradient-to-r from-amber-500/10 to-[#101726]/10 p-4 rounded-xl border border-amber-500/10 flex items-center justify-between gap-4">
                          <p className="text-[11px] text-slate-300 leading-normal">
                            Generate professional Vedic interpretations for this planetary combination now.
                          </p>
                          <button
                            onClick={generateInterpretation}
                            className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 py-2 rounded-lg text-xs shrink-0 flex items-center gap-1 transition"
                          >
                            <Sparkles className="h-3 w-3" /> Read
                          </button>
                        </div>
                      )}

                      {/* Export PDF Button */}
                      {chartData && (
                        <button
                          onClick={() => generateAstrologyPDF(chartData, interpretation, dailyHoroscope, currentProfileName, cityName)}
                          className="w-full bg-gradient-to-r from-amber-500 to-[#e2b04c] hover:from-amber-600 hover:to-amber-500 text-slate-950 font-bold py-3.5 px-4 rounded-2xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-500/10 hover:shadow-amber-500/20 transition duration-300"
                        >
                          <FileText className="h-4 w-4 text-slate-950" /> Export All Data in One PDF
                        </button>
                      )}
                    </div>
                  </div>

                </div>
              )}

              {/* Planets Positions Grid */}
              <div className="bg-[#0f1526]/80 border border-slate-800 rounded-3xl p-6 shadow-md">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-sm font-mono text-amber-400 tracking-wider uppercase flex items-center gap-2">
                    <Grid className="h-4 w-4" /> Planetary Placements & Stellar Divisions
                  </h3>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400">
                        <th className="py-2.5 font-semibold">Planet</th>
                        <th className="py-2.5 font-semibold">Sign</th>
                        <th className="py-2.5 font-semibold">Degree</th>
                        <th className="py-2.5 font-semibold">House</th>
                        {system !== 'Western' ? (
                          <>
                            <th className="py-2.5 font-semibold">Nakshatra</th>
                            <th className="py-2.5 font-semibold">Star Lord</th>
                            <th className="py-2.5 font-semibold">Sub Lord (KP)</th>
                          </>
                        ) : (
                          <th className="py-2.5 font-semibold">Aspects Involved</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900/50 text-slate-200">
                      {chartData?.planets.map(planet => (
                        <tr key={planet.name} className="hover:bg-slate-800/20">
                          <td className="py-3 flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full bg-[#38bdf8]" />
                            <span className="font-bold">{planet.name}</span>
                            {planet.isRetrograde && (
                              <span className="text-[9px] bg-red-950/40 text-red-400 border border-red-950 px-1 py-0.2 rounded font-mono font-semibold">RET</span>
                            )}
                          </td>
                          <td className="py-3 font-medium">
                            <span className="text-amber-500 mr-1">{planet.signSymbol}</span> {planet.sign}
                          </td>
                          <td className="py-3 font-mono">{formatDMS(planet.signDegree)}</td>
                          <td className="py-3">
                            <span className="bg-[#070a13] text-[#38bdf8] font-bold font-mono px-2 py-0.5 rounded border border-slate-800">H{planet.house}</span>
                          </td>
                          {system !== 'Western' ? (
                            <>
                              <td className="py-3 text-[#38bdf8] font-medium">{planet.nakshatra} (Pada {planet.nakshatraPada})</td>
                              <td className="py-3 text-slate-400">{planet.starLord}</td>
                              <td className="py-3 text-amber-400 font-semibold">{planet.subLord}</td>
                            </>
                          ) : (
                            <td className="py-3 text-slate-400 text-[10px]">
                              {chartData.aspects
                                .filter(a => a.planet1 === planet.name || a.planet2 === planet.name)
                                .map(a => `${a.planet1 === planet.name ? a.planet2 : a.planet1} (${a.type.substring(0,4)})`)
                                .join(', ') || 'No major aspects'}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* 📈 TAB 2: INTERPRETATION (GEMINI AI REPORT) */}
          {activeSection === 'interpretation' && (
            <div className="space-y-6">
              
              <div className="bg-[#0f1526]/80 border border-slate-800 rounded-3xl p-6 relative">
                
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <h3 className="text-lg font-bold text-slate-200">Gemini Professional Report</h3>
                    <p className="text-xs text-slate-400">Synthesized using deep Gemini 3.5 model</p>
                  </div>
                  <button
                    onClick={generateInterpretation}
                    disabled={isGeneratingInterpretation}
                    className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl border border-slate-700 hover:text-white transition disabled:opacity-50 text-xs flex items-center gap-1.5"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${isGeneratingInterpretation ? 'animate-spin' : ''}`} />
                    Recalculate Reading
                  </button>
                </div>

                {isGeneratingInterpretation ? (
                  <div className="py-16 text-center space-y-4">
                    <RefreshCw className="h-10 w-10 animate-spin text-amber-500 mx-auto" />
                    <p className="text-sm text-slate-400 font-mono">Gemini is aligning orbital aspects and analyzing planetary angles...</p>
                  </div>
                ) : interpretation ? (
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                    {/* Report tabs vertical list */}
                    <div className="md:col-span-3 flex flex-col gap-1 bg-[#070a13] p-2 rounded-xl border border-slate-900 self-start">
                      {[
                        { id: 'personality', label: 'Self & Life Path', desc: 'Natal essence' },
                        { id: 'career', label: 'Career & Wealth', desc: '10th & 2nd house' },
                        { id: 'relationships', label: 'Love & Unions', desc: '7th house dynamics' },
                        { id: 'guidance', label: 'Remedies & Path', desc: 'Nodal destiny' },
                      ].map(subTab => (
                        <button
                          key={subTab.id}
                          onClick={() => setActiveReportTab(subTab.id)}
                          className={`w-full text-left p-3 rounded-lg transition duration-200 ${
                            activeReportTab === subTab.id
                              ? 'bg-amber-500 text-slate-950 font-bold'
                              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/30'
                          }`}
                        >
                          <div className="text-xs block">{subTab.label}</div>
                          <div className={`text-[9px] ${activeReportTab === subTab.id ? 'text-slate-900 font-medium' : 'text-slate-500'}`}>{subTab.desc}</div>
                        </button>
                      ))}
                    </div>

                    {/* Report display content */}
                    <div className="md:col-span-9 bg-[#070a13] p-6 rounded-2xl border border-slate-900/50 prose prose-invert text-xs leading-relaxed text-slate-300 max-h-[500px] overflow-y-auto">
                      {activeReportTab === 'personality' && (
                        <div>
                          <h4 className="text-sm font-bold text-amber-400 mb-3 flex items-center gap-1.5">
                            <Compass className="h-4 w-4" /> Ego, Emotions & Ascendant Path
                          </h4>
                          <div className="whitespace-pre-line leading-relaxed">
                            {parseMarkdownSection(interpretation, 'Personality') || parseMarkdownSection(interpretation, 'Core Self') || 'Section processing... Run report generation.'}
                          </div>
                        </div>
                      )}
                      
                      {activeReportTab === 'career' && (
                        <div>
                          <h4 className="text-sm font-bold text-amber-400 mb-3 flex items-center gap-1.5">
                            <TrendingUp className="h-4 w-4" /> Career Destiny & Wealth Flow
                          </h4>
                          <div className="whitespace-pre-line leading-relaxed">
                            {parseMarkdownSection(interpretation, 'Career') || parseMarkdownSection(interpretation, 'Profession') || 'Section processing... Run report generation.'}
                          </div>
                        </div>
                      )}

                      {activeReportTab === 'relationships' && (
                        <div>
                          <h4 className="text-sm font-bold text-amber-400 mb-3 flex items-center gap-1.5">
                            <User className="h-4 w-4" /> Relational Blueprint & Compatibility
                          </h4>
                          <div className="whitespace-pre-line leading-relaxed">
                            {parseMarkdownSection(interpretation, 'Love') || parseMarkdownSection(interpretation, 'Relationships') || parseMarkdownSection(interpretation, 'Attraction') || 'Section processing... Run report generation.'}
                          </div>
                        </div>
                      )}

                      {activeReportTab === 'guidance' && (
                        <div>
                          <h4 className="text-sm font-bold text-amber-400 mb-3 flex items-center gap-1.5">
                            <Sparkles className="h-4 w-4" /> Karmic Growth, Remedies & Adjustments
                          </h4>
                          <div className="whitespace-pre-line leading-relaxed">
                            {parseMarkdownSection(interpretation, 'Remedies') || parseMarkdownSection(interpretation, 'Spiritual') || parseMarkdownSection(interpretation, 'Growth') || 'Section processing... Run report generation.'}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="py-16 text-center space-y-4">
                    <Sparkles className="h-12 w-12 text-amber-500/50 mx-auto animate-pulse" />
                    <p className="text-sm text-slate-400">Generate your first premium Gemini deep-space reading by clicking below.</p>
                    <button
                      onClick={generateInterpretation}
                      className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-2.5 px-6 rounded-xl text-xs transition duration-300"
                    >
                      Process Astro Interpretation
                    </button>
                  </div>
                )}

              </div>

            </div>
          )}

          {/* 📈 TAB 3: PERSONALIZED DAILY HOROSCOPE */}
          {activeSection === 'horoscope' && (
            <div className="space-y-6">
              
              <div className="bg-[#0f1526]/80 border border-slate-800 rounded-3xl p-6">
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <h3 className="text-lg font-bold text-slate-200">Daily Cosmic Horoscope</h3>
                    <p className="text-xs text-slate-400">Personalized transit calculations adjusted for your natal placements</p>
                  </div>
                  <button
                    onClick={generateDailyHoroscope}
                    disabled={isGeneratingHoroscope}
                    className="p-2 bg-[#0c101d] border border-slate-800 hover:bg-slate-800 text-slate-300 rounded-xl text-xs flex items-center gap-1.5 transition"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${isGeneratingHoroscope ? 'animate-spin' : ''}`} />
                    Update Today's Reading
                  </button>
                </div>

                {isGeneratingHoroscope ? (
                  <div className="py-16 text-center space-y-4">
                    <RefreshCw className="h-10 w-10 animate-spin text-amber-500 mx-auto" />
                    <p className="text-sm text-slate-400 font-mono">Synthesizing current transits against your natal Sun, Moon and Ascendant...</p>
                  </div>
                ) : dailyHoroscope ? (
                  <div className="space-y-6">
                    {/* Visual Horoscope ratings */}
                    <div className="grid grid-cols-3 gap-4 bg-[#070a13] p-4 rounded-xl border border-slate-900">
                      <div className="space-y-1">
                        <span className="text-[10px] text-slate-500 block uppercase font-mono">Wealth & Luck</span>
                        <div className="flex gap-1 text-amber-400 text-xs">
                          {['★', '★', '★', '★', '☆'].map((s, i) => <span key={i}>{s}</span>)}
                        </div>
                      </div>
                      <div className="space-y-1">
                        <span className="text-[10px] text-slate-500 block uppercase font-mono">Romantic Union</span>
                        <div className="flex gap-1 text-amber-400 text-xs">
                          {['★', '★', '★', '★', '★'].map((s, i) => <span key={i}>{s}</span>)}
                        </div>
                      </div>
                      <div className="space-y-1">
                        <span className="text-[10px] text-slate-500 block uppercase font-mono">Vitality & Energy</span>
                        <div className="flex gap-1 text-amber-400 text-xs">
                          {['★', '★', '★', '☆', '☆'].map((s, i) => <span key={i}>{s}</span>)}
                        </div>
                      </div>
                    </div>

                    <div className="bg-[#070a13] p-6 rounded-2xl border border-slate-900/50 text-xs leading-relaxed text-slate-300 whitespace-pre-line max-h-96 overflow-y-auto">
                      {dailyHoroscope}
                    </div>
                  </div>
                ) : (
                  <div className="py-16 text-center space-y-4">
                    <TrendingUp className="h-12 w-12 text-amber-500/50 mx-auto animate-pulse" />
                    <p className="text-sm text-slate-400">Receive customized astrological daily advice aligning your birth placements with today's transit angles.</p>
                    <button
                      onClick={generateDailyHoroscope}
                      className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-2.5 px-6 rounded-xl text-xs transition duration-300"
                    >
                      Calculate Daily Horoscope
                    </button>
                  </div>
                )}

              </div>

            </div>
          )}

          {/* 📈 TAB 4: VIMSHOTTARI DASHAS (Vedic Only) */}
          {activeSection === 'dashas' && system !== 'Western' && (
            <div className="space-y-6">
              
              <div className="bg-[#0f1526]/80 border border-slate-800 rounded-3xl p-6">
                <div className="mb-4">
                  <h3 className="text-lg font-bold text-slate-200">Vimshottari Dasha Tree</h3>
                  <p className="text-xs text-slate-400">120-year planetary dasha cycles computed from natal Moon Nakshatra position</p>
                </div>

                <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2">
                  {chartData?.dashas.map((dasha, idx) => {
                    // Check if current date falls within this dasha range
                    const now = new Date();
                    const dStart = new Date(dasha.startDate);
                    const dEnd = new Date(dasha.endDate);
                    const isActive = now >= dStart && now <= dEnd;

                    return (
                      <div 
                        key={dasha.planet}
                        className={`p-4 rounded-2xl border transition duration-300 ${
                          isActive 
                            ? 'bg-amber-500/10 border-amber-500' 
                            : 'bg-[#070a13] border-slate-900 hover:border-slate-800'
                        }`}
                      >
                        <div className="flex justify-between items-center mb-2">
                          <div className="flex items-center gap-2">
                            <span className={`h-2.5 w-2.5 rounded-full ${isActive ? 'bg-amber-400 animate-pulse' : 'bg-slate-600'}`} />
                            <span className="font-bold text-sm text-slate-200">{dasha.planet} Mahadasha</span>
                            {isActive && (
                              <span className="text-[10px] bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded font-mono font-bold">ACTIVE NOW</span>
                            )}
                          </div>
                          <span className="text-xs font-mono text-slate-400">{dasha.startDate} to {dasha.endDate}</span>
                        </div>

                        {/* Collapsed bhuktis visualization */}
                        <div className="grid grid-cols-3 md:grid-cols-9 gap-1 text-[10px] font-mono mt-3">
                          {dasha.subPeriods.map(sp => {
                            const spStart = new Date(sp.startDate);
                            const spEnd = new Date(sp.endDate);
                            const isSpActive = now >= spStart && now <= spEnd;

                            return (
                              <div 
                                key={sp.planet} 
                                className={`p-1.5 rounded text-center border truncate ${
                                  isSpActive 
                                    ? 'bg-[#e2b04c] text-slate-950 font-bold border-amber-400' 
                                    : 'bg-[#0f1526]/50 text-slate-400 border-slate-900'
                                }`}
                                title={`${sp.planet} Sub-period: ${sp.startDate} to ${sp.endDate}`}
                              >
                                {sp.planet}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>
          )}

          {/* 📈 TAB 5: VEDIC YOGAS (Vedic Only) */}
          {activeSection === 'yogas' && system !== 'Western' && (
            <div className="space-y-6">
              
              <div className="bg-[#0f1526]/80 border border-slate-800 rounded-3xl p-6">
                <div className="mb-6">
                  <h3 className="text-lg font-bold text-slate-200">Astronomical Vedic Yogas</h3>
                  <p className="text-xs text-slate-400">Automated planetary alignment checks based on ancient text parameters</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {chartData?.yogas.map(yoga => (
                    <div 
                      key={yoga.name} 
                      className={`p-4 rounded-2xl border flex flex-col justify-between h-40 transition duration-300 ${
                        yoga.present 
                          ? 'bg-gradient-to-tr from-[#14231f] to-[#0f1526] border-emerald-500/30' 
                          : 'bg-[#070a13] border-slate-900 opacity-60'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex justify-between items-start">
                          <h4 className="font-bold text-sm text-slate-200">{yoga.name}</h4>
                          <span className={`text-[10px] px-2 py-0.5 rounded font-mono font-bold ${
                            yoga.present 
                              ? 'bg-emerald-500/10 text-emerald-400' 
                              : 'bg-slate-800 text-slate-500'
                          }`}>
                            {yoga.present ? 'ACTIVE' : 'NOT PRESENT'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 leading-normal line-clamp-3">{yoga.description}</p>
                      </div>

                      <div className="text-[10px] font-mono text-slate-500 mt-2 border-t border-slate-900 pt-2">
                        Rules: {yoga.rules}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {chartData?.doshas && (
                <div className="bg-[#0f1526]/80 border border-slate-800 rounded-3xl p-6 mt-6">
                  <div className="mb-6">
                    <h3 className="text-lg font-bold text-slate-200">Personalized Vedic Doshas & Afflictions</h3>
                    <p className="text-xs text-slate-400">Calculated astrological check-ups for planetary imbalances</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {Object.entries(chartData.doshas).map(([name, htmlText]) => {
                      const textStr = String(htmlText);
                      const cleanText = textStr.replace(/<[^>]*>/g, '').trim();
                      const isActive = !cleanText.toLowerCase().includes("there is no") && 
                                      !cleanText.toLowerCase().includes("is not present") && 
                                      !cleanText.toLowerCase().includes("not afflicted");

                      return (
                        <div 
                          key={name}
                          className={`p-4 rounded-2xl border flex flex-col justify-between transition duration-300 ${
                            isActive 
                              ? 'bg-gradient-to-tr from-[#2d1c1c] to-[#0f1526] border-red-500/30 shadow-lg shadow-red-950/10' 
                              : 'bg-gradient-to-tr from-[#14231f] to-[#0f1526] border-emerald-500/20'
                          }`}
                        >
                          <div>
                            <div className="flex justify-between items-start mb-2">
                              <h4 className="font-bold text-sm text-slate-200">{name}</h4>
                              <span className={`text-[10px] px-2 py-0.5 rounded font-mono font-bold ${
                                isActive 
                                  ? 'bg-red-500/10 text-red-400' 
                                  : 'bg-emerald-500/10 text-emerald-400'
                              }`}>
                                {isActive ? 'AFFECTED' : 'CLEAR / SHIELDED'}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 leading-relaxed">{cleanText}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

            </div>
          )}

          {/* 📊 TAB: DIVISIONAL CHARTS */}
          {activeSection === 'divisional' && (
            <div className="space-y-6">
              <div className="bg-[#0f1526]/80 border border-slate-800 rounded-3xl p-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                  <div>
                    <h3 className="text-lg font-bold text-slate-200 flex items-center gap-2">
                      <Grid className="h-5 w-5 text-amber-500" />
                      Varga Divisional Charts
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                      Explore detailed sub-divisional charts computed directly by Jagannatha Hora for life spheres.
                    </p>
                  </div>
                  
                  {/* Divisional Selector */}
                  <div className="flex items-center gap-2">
                    <label className="text-xs font-mono text-slate-400">Select Chart:</label>
                    <select
                      value={selectedDivisionalChart}
                      onChange={(e) => setSelectedDivisionalChart(e.target.value)}
                      className="bg-slate-900 border border-slate-800 text-slate-100 rounded-xl px-3 py-1.5 text-xs focus:ring-1 focus:ring-amber-500 outline-none"
                    >
                      {[
                        { key: 'D-1_rasi', label: 'D-1 Rasi (Main Birth)' },
                        { key: 'D-2_hora', label: 'D-2 Hora (Wealth/Assets)' },
                        { key: 'D-3_drekkana', label: 'D-3 Drekkana (Siblings)' },
                        { key: 'D-4_chaturthamsa', label: 'D-4 Chaturthamsa (Home/Fortunes)' },
                        { key: 'D-5_panchamsa', label: 'D-5 Panchamsa (Power/Fame)' },
                        { key: 'D-6_shashthamsa', label: 'D-6 Shashthamsa (Obstacles/Enemies)' },
                        { key: 'D-7_saptamsa', label: 'D-7 Saptamsha (Children)' },
                        { key: 'D-8_ashtamsa', label: 'D-8 Ashtamsha (Obstacles/Longevity)' },
                        { key: 'D-9_navamsa', label: 'D-9 Navamsha (Dharma, Marriage)' },
                        { key: 'D-10_dasamsa', label: 'D-10 Dasamsha (Profession, Career)' },
                        { key: 'D-11_rudramsa', label: 'D-11 Rudramsha (Sudden Gains)' },
                        { key: 'D-12_dwadasamsa', label: 'D-12 Dwadasamsha (Parents)' },
                        { key: 'D-16_shodasamsa', label: 'D-16 Shodasamsa (Vehicles/Comforts)' },
                        { key: 'D-20_vimsamsa', label: 'D-20 Vimsamsa (Spiritual Path)' },
                        { key: 'D-24_chaturvimsamsa', label: 'D-24 Chaturvimsamsa (Studies)' },
                        { key: 'D-27_nakshatramsa', label: 'D-27 Nakshatramsa (Strengths)' },
                        { key: 'D-30_trimsamsa', label: 'D-30 Trimsamsa (Character/Evils)' },
                        { key: 'D-40_khavedamsa', label: 'D-40 Khavedamsa (Auspiciousness)' },
                        { key: 'D-45_akshavedamsa', label: 'D-45 Akshavedamsa (All-round Well-being)' },
                        { key: 'D-60_shastiamsa', label: 'D-60 Shastiamsa (Past Life Karma)' }
                      ].map(dc => (
                        <option key={dc.key} value={dc.key}>{dc.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                  <div className="flex justify-center">
                    {renderDivisionalChartSVG(selectedDivisionalChart)}
                  </div>
                  
                  {/* Divisional planet positions list */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-bold font-mono text-amber-500 uppercase tracking-widest border-b border-slate-800 pb-2">
                      Planet Placements
                    </h4>
                    <div className="grid grid-cols-1 gap-2 max-h-[300px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-slate-800">
                      {chartData?.divisionalCharts?.[selectedDivisionalChart] ? (
                        Object.entries(chartData.divisionalCharts[selectedDivisionalChart]).map(([planetName, data]: [string, any]) => {
                          const signSymbol = ZODIAC_SIGNS.find(s => s.name === data.sign)?.symbol || '';
                          return (
                            <div key={planetName} className="flex justify-between items-center py-2 px-3 bg-[#070a13] border border-slate-900 rounded-xl text-xs">
                              <span className="font-bold text-slate-300">{planetName}</span>
                              <div className="flex items-center gap-2 font-mono">
                                <span className="text-amber-400">{signSymbol}</span>
                                <span className="text-slate-400">{data.sign}</span>
                                <span className="text-slate-500 text-[10px]">({data.longitude.toFixed(2)}°)</span>
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <p className="text-xs text-slate-500 py-4">No planet positions computed for this division.</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 📊 TAB: ASHTAKAVARGA */}
          {activeSection === 'ashtakavarga' && (
            <div className="space-y-6">
              <div className="bg-[#0f1526]/80 border border-slate-800 rounded-3xl p-6">
                <div className="mb-6">
                  <h3 className="text-lg font-bold text-slate-200 flex items-center gap-2">
                    <Activity className="h-5 w-5 text-amber-500" />
                    Ashtakavarga Points Matrix
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Point-based system measuring the precise planetary energy and house strength across the 12 zodiac signs.
                  </p>
                </div>

                {chartData?.ashtakavarga ? (
                  <div className="space-y-8">
                    {/* Samudhaya Ashtakavarga Grid (The main collective energy) */}
                    <div className="p-5 bg-[#070a13] border border-slate-900 rounded-2xl">
                      <h4 className="text-xs font-bold font-mono text-amber-500 uppercase tracking-widest mb-4 flex items-center gap-1.5">
                        <Sparkles className="h-4 w-4 text-amber-400 animate-pulse" />
                        Samudhaya Ashtakavarga (Collective Strength)
                      </h4>
                      <p className="text-[11px] text-slate-400 mb-4">
                        Scores above 28 denote positive manifestations, below 25 indicate a need for remedial attention.
                      </p>
                      
                      <div className="grid grid-cols-3 sm:grid-cols-6 md:grid-cols-12 gap-2 text-center">
                        {ZODIAC_SIGNS.map((sign, idx) => {
                          const pts = chartData.ashtakavarga.samudhaya_ashtaka_varga?.[idx] || 0;
                          let bgClass = 'bg-slate-900/60 border-slate-800 text-slate-300';
                          if (pts >= 30) bgClass = 'bg-emerald-950/40 border-emerald-500/30 text-emerald-300';
                          else if (pts < 25) bgClass = 'bg-red-950/40 border-red-500/30 text-red-300';
                          return (
                            <div key={sign.name} className={`p-3 border rounded-xl flex flex-col justify-between items-center ${bgClass}`}>
                              <span className="text-lg font-bold">{pts}</span>
                              <div className="mt-1 flex flex-col items-center">
                                <span className="text-[10px] font-bold font-mono">{sign.symbol}</span>
                                <span className="text-[9px] text-slate-500 font-medium truncate max-w-full">{sign.name.substring(0, 4)}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Binna Ashtakavarga Matrix Table */}
                    <div className="overflow-x-auto border border-slate-800 rounded-2xl bg-[#070a13]/50">
                      <table className="w-full text-xs text-left text-slate-300 min-w-[600px]">
                        <thead className="bg-[#070a13] border-b border-slate-800 text-slate-400 text-[10px] font-mono uppercase tracking-wider">
                          <tr>
                            <th className="p-4 font-bold text-slate-200">Planet / Lagna</th>
                            {ZODIAC_SIGNS.map(s => (
                              <th key={s.name} className="p-3 text-center">
                                <span className="block">{s.symbol}</span>
                                <span className="text-[8px] text-slate-500">{s.name.substring(0, 3)}</span>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/50">
                          {[
                            { name: 'Sun', idx: 0 },
                            { name: 'Moon', idx: 1 },
                            { name: 'Mars', idx: 2 },
                            { name: 'Mercury', idx: 3 },
                            { name: 'Jupiter', idx: 4 },
                            { name: 'Venus', idx: 5 },
                            { name: 'Saturn', idx: 6 },
                            { name: 'Lagna (Asc)', idx: 7 }
                          ].map(row => {
                            const rowPoints = chartData.ashtakavarga.binna_ashtaka_varga?.[row.idx] || [];
                            return (
                              <tr key={row.name} className="hover:bg-slate-800/10">
                                <td className="p-4 font-bold text-slate-200 bg-[#070a13]/30">{row.name}</td>
                                {ZODIAC_SIGNS.map((s, sIdx) => {
                                  const pts = rowPoints[sIdx] || 0;
                                  let textClass = 'text-slate-300';
                                  if (pts >= 6) textClass = 'text-emerald-400 font-extrabold';
                                  else if (pts <= 2) textClass = 'text-red-400';
                                  return (
                                    <td key={s.name} className={`p-3 text-center font-mono font-semibold ${textClass}`}>
                                      {pts}
                                    </td>
                                  );
                                })}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div className="p-12 text-center text-slate-500 text-xs">
                    Ashtakavarga matrix not available for this calculation.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 📊 TAB: JAIMINI SUTRAS */}
          {activeSection === 'jaimini' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Chara Karakas card */}
                <div className="bg-[#0f1526]/80 border border-slate-800 rounded-3xl p-6">
                  <h3 className="text-sm font-bold text-slate-200 border-b border-slate-800/60 pb-3 flex items-center gap-2 mb-4">
                    <User className="h-4.5 w-4.5 text-amber-500" />
                    Jaimini Chara Karakas
                  </h3>
                  <p className="text-[11px] text-slate-400 mb-4 leading-relaxed">
                    Soul significators describing your karmic roles. <strong>Atmakaraka (AK)</strong> represents the soul, and <strong>Darakaraka (DK)</strong> represents partnership.
                  </p>
                  
                  <div className="space-y-2">
                    {chartData?.charaKarakas ? (
                      Object.entries(chartData.charaKarakas).map(([karakaKey, value]: [string, any]) => {
                        const niceLabel = karakaKey.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
                        let abbreviation = '';
                        if (karakaKey === 'atma_karaka') abbreviation = 'AK (Soul)';
                        else if (karakaKey === 'amatya_karaka') abbreviation = 'AmK (Career/Mind)';
                        else if (karakaKey === 'bhratri_karaka') abbreviation = 'BK (Siblings/Guru)';
                        else if (karakaKey === 'maitri_karaka') abbreviation = 'MK (Mother/Peace)';
                        else if (karakaKey === 'pitri_karaka') abbreviation = 'PiK (Father/Ancestors)';
                        else if (karakaKey === 'putra_karaka') abbreviation = 'PK (Children/Intelligence)';
                        else if (karakaKey === 'jnaati_karaka') abbreviation = 'GK (Challenging Karma)';
                        else if (karakaKey === 'data_karaka') abbreviation = 'DK (Spouse/Partnership)';

                        return (
                          <div key={karakaKey} className="flex justify-between items-center p-3 bg-[#070a13] border border-slate-900 rounded-xl text-xs">
                            <span className="font-bold text-slate-300">{abbreviation || niceLabel}</span>
                            <div className="flex items-center gap-2 font-mono text-amber-400">
                              <span className="font-semibold">{value.planet}</span>
                              <span className="text-slate-500 text-[10px]">({value.sign} {value.longitude.toFixed(2)}°)</span>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <p className="text-xs text-slate-500 py-4">Chara Karakas not available.</p>
                    )}
                  </div>
                </div>

                {/* Special Lagnas card */}
                <div className="bg-[#0f1526]/80 border border-slate-800 rounded-3xl p-6">
                  <h3 className="text-sm font-bold text-slate-200 border-b border-slate-800/60 pb-3 flex items-center gap-2 mb-4">
                    <Compass className="h-4.5 w-4.5 text-amber-500" />
                    Special JHora Lagnas
                  </h3>
                  <p className="text-[11px] text-slate-400 mb-4 leading-relaxed">
                    Sree Lagna is key for prosperity, Indu Lagna determines wealth windfalls, and Bhrigu Bindu maps fate/events.
                  </p>
                  
                  <div className="space-y-2">
                    {chartData?.specialLagnas ? (
                      Object.entries(chartData.specialLagnas).map(([lagnaKey, value]: [string, any]) => {
                        const niceLabel = lagnaKey.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
                        return (
                          <div key={lagnaKey} className="flex justify-between items-center p-3 bg-[#070a13] border border-slate-900 rounded-xl text-xs">
                            <span className="font-bold text-slate-300">{niceLabel}</span>
                            <div className="flex items-center gap-2 font-mono text-amber-400">
                              <span className="font-semibold">{value.sign}</span>
                              <span className="text-slate-500 text-[10px]">({value.longitude.toFixed(2)}°)</span>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <p className="text-xs text-slate-500 py-4">Special Lagnas not available.</p>
                    )}
                  </div>
                </div>

              </div>

              {/* Jaimini-specific Arudha Padas for all 12 houses */}
              <div className="bg-[#0f1526]/80 border border-slate-800 rounded-3xl p-6 shadow-xl">
                <div className="mb-5 pb-3 border-b border-slate-800/60">
                  <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                    <Award className="h-5 w-5 text-amber-500" />
                    Jaimini Arudha Padas (The 12 House Manifestations)
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Arudha Padas represent how each of the 12 houses manifests in the physical, material, and social world. It dictates how the public perceives these aspects of your life.
                  </p>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-slate-800/80 bg-[#070a13]/40 scrollbar-thin">
                  <table className="w-full text-xs text-left text-slate-300 min-w-[750px]">
                    <thead className="bg-[#070a13] border-b border-slate-800 text-slate-400 text-[10px] font-mono uppercase tracking-wider">
                      <tr>
                        <th className="p-4 text-center w-16">House</th>
                        <th className="p-4">Arudha Pada Designation</th>
                        <th className="p-4">Bhava (Sanskrit)</th>
                        <th className="p-4">Manifested Sign</th>
                        <th className="p-4">House Lord</th>
                        <th className="p-4">Life Significance & Focus Area</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/40">
                      {[
                        { house: 1, name: 'Arudha Lagna (AL)', sanskrit: 'Tanu Bhava (A1)', key: 'AL', meaning: 'Public status, outer identity, reputation, projectable self and fame' },
                        { house: 2, name: 'Dhana Pada (A2)', sanskrit: 'Dhana Bhava (A2)', key: 'A2', meaning: 'Material wealth, family lineage assets, food, speech style' },
                        { house: 3, name: 'Bhratri Pada / Vikramapada (A3)', sanskrit: 'Sahaja Bhava (A3)', key: 'A3', meaning: 'Siblings, creative initiatives, courage, communication, talents' },
                        { house: 4, name: 'Matru Pada / Sukhapada (A4)', sanskrit: 'Sukhada Bhava (A4)', key: 'A4', meaning: 'Motherly influence, emotional security, landed properties, vehicles, home life' },
                        { house: 5, name: 'Putra Pada / Mantrapada (A5)', sanskrit: 'Putra Bhava (A5)', key: 'A5', meaning: 'Children, creative intelligence, speculative luck, memory, past merit' },
                        { house: 6, name: 'Shatru Pada / Rogapada (A6)', sanskrit: 'Ari Bhava (A6)', key: 'A6', meaning: 'Debts, physical wellness hurdles, daily services, litigation, competitive edges' },
                        { house: 7, name: 'Dara Pada (A7)', sanskrit: 'Yuvati Bhava (A7)', key: 'A7', meaning: 'Spouse, marriage union, business interactions, dynamic of all alliances' },
                        { house: 8, name: 'Mrityu Pada / Randhrapada (A8)', sanskrit: 'Randhra Bhava (A8)', key: 'A8', meaning: 'Transmutation, legacies, sudden shifts, deep secrets, longevity' },
                        { house: 9, name: 'Pitri Pada / Bhagyapada (A9)', sanskrit: 'Dharma Bhava (A9)', key: 'A9', meaning: 'Father, teachers, pilgrimage, fortune, deep cosmic alignment, dharma' },
                        { house: 10, name: 'Rajya Pada / Karmapada (A10)', sanskrit: 'Karma Bhava (A10)', key: 'A10', meaning: 'Professional authority, power status, social duties, career achievements' },
                        { house: 11, name: 'Labha Pada (A11)', sanskrit: 'Labha Bhava (A11)', key: 'A11', meaning: 'Gains, net-worth cash flow, friends network, elder siblings, wishes fulfilled' },
                        { house: 12, name: 'Upapada Lagna (UL)', sanskrit: 'Vyaya Bhava (A12)', key: 'UL', meaning: 'Spouse\'s family, marriage sustainability, expenditures, spiritual retreats' }
                      ].map((item) => {
                        // Find Arudha Sign
                        let arudhaSignName = 'Aries';
                        const jhoraKeys = [`D-1-${item.key}`, item.key, `D-1-A${item.house}`, `A${item.house}`];
                        let foundInAPI = false;
                        
                        if (chartData?.arudhaPadas) {
                          for (const key of jhoraKeys) {
                            if (chartData.arudhaPadas[key]) {
                              arudhaSignName = chartData.arudhaPadas[key];
                              foundInAPI = true;
                              break;
                            }
                            const matchedValue = Object.entries(chartData.arudhaPadas).find(([k]) => k.toUpperCase().endsWith(key.toUpperCase()))?.[1];
                            if (matchedValue) {
                              arudhaSignName = matchedValue as string;
                              foundInAPI = true;
                              break;
                            }
                          }
                        }
                        
                        if (!foundInAPI) {
                          arudhaSignName = calculateArudhaPadaFallback(item.house, chartData);
                        }
                        
                        const zodiacObj = ZODIAC_SIGNS.find(z => z.name.toLowerCase() === arudhaSignName.toLowerCase());
                        const signSymbol = zodiacObj?.symbol || '🌌';
                        
                        // House Lord Info
                        const houseSignName = chartData?.houses?.[item.house - 1]?.sign || NUM_TO_SIGN[item.house - 1] || 'Aries';
                        const houseLord = SIGN_LORDS[houseSignName] || 'Mars';
                        
                        return (
                          <tr key={item.house} className="hover:bg-slate-800/20 transition">
                            <td className="p-4 font-mono font-bold text-center text-slate-500 bg-[#070a13]/20">
                              H{item.house}
                            </td>
                            <td className="p-4 font-bold text-amber-400">
                              {item.name}
                            </td>
                            <td className="p-4 text-slate-400 font-medium italic">
                              {item.sanskrit}
                            </td>
                            <td className="p-4 font-mono text-slate-200">
                              <span className="inline-flex items-center gap-1.5 px-2 py-1 bg-amber-500/10 text-amber-500 border border-amber-500/10 rounded-lg text-xs">
                                <span>{signSymbol}</span>
                                <span className="font-semibold">{arudhaSignName}</span>
                              </span>
                            </td>
                            <td className="p-4 font-mono font-medium text-slate-300">
                              {houseLord}
                            </td>
                            <td className="p-4 text-slate-400 leading-normal text-[11px] max-w-sm">
                              {item.meaning}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 📊 TAB: JHORA ADVANCED DASHAS */}
          {activeSection === 'advancedDashas' && (
            <div className="space-y-6">
              <div className="bg-[#0f1526]/80 border border-slate-800 rounded-3xl p-6">
                
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-800/60">
                  <div>
                    <h3 className="text-lg font-bold text-slate-200 flex items-center gap-2">
                      <Clock className="h-5 w-5 text-amber-500" />
                      Jagannatha Hora Multi-System Dashas
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                      Compare planet-based Graha dashas with sign-based Jaimini Rasi dashas.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    {/* Graha Dasha Selector */}
                    <div className="flex items-center gap-2">
                      <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Graha:</label>
                      <select
                        value={selectedGrahaDasha}
                        onChange={(e) => setSelectedGrahaDasha(e.target.value)}
                        className="bg-slate-900 border border-slate-800 text-slate-100 rounded-xl px-2.5 py-1.5 text-xs outline-none"
                      >
                        <option value="vimsottari">Vimshottari (Nakshatra)</option>
                        <option value="ashtottari">Ashtottari (108 Yr)</option>
                        <option value="yogini">Yogini (36 Yr)</option>
                        <option value="shodasottari">Shodasottari (116 Yr)</option>
                        <option value="dwadasottari">Dwadasottari (112 Yr)</option>
                        <option value="panchottari">Panchottari (105 Yr)</option>
                      </select>
                    </div>

                    {/* Rasi Dasha Selector */}
                    <div className="flex items-center gap-2">
                      <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Rasi:</label>
                      <select
                        value={selectedRasiDasha}
                        onChange={(e) => setSelectedRasiDasha(e.target.value)}
                        className="bg-slate-900 border border-slate-800 text-slate-100 rounded-xl px-2.5 py-1.5 text-xs outline-none"
                      >
                        <option value="narayana">Narayana Dasha (Progression)</option>
                        <option value="chara">Chara Dasha (Jaimini)</option>
                        <option value="sudasa">Sudasa (Wealth / Shree Lagna)</option>
                        <option value="drig">Drig Dasha (Spiritual Aspects)</option>
                        <option value="shoola">Shoola Dasha (Ayu / Health)</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Graha Dashas Timeline */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-bold font-mono text-amber-500 uppercase tracking-widest border-b border-slate-800 pb-2">
                      Selected Planetary (Graha) Dasha Timeline
                    </h4>
                    <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-slate-800">
                      {chartData?.grahaDashas?.[selectedGrahaDasha] ? (
                        chartData.grahaDashas[selectedGrahaDasha].map(([dashaLabel, startStr]: [string, string], idx: number) => (
                          <div key={idx} className="flex justify-between items-center py-2.5 px-3 bg-[#070a13] border border-slate-900 rounded-xl text-xs hover:border-slate-800 transition">
                            <span className="font-semibold text-slate-300">{dashaLabel.replace(/-/g, ' → ')}</span>
                            <span className="font-mono text-slate-400 text-[10px]">{startStr}</span>
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-slate-500 py-4">Timeline not computed or available.</p>
                      )}
                    </div>
                  </div>

                  {/* Rasi Dashas Timeline */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-bold font-mono text-amber-500 uppercase tracking-widest border-b border-slate-800 pb-2">
                      Selected Sign-based (Rasi) Dasha Timeline
                    </h4>
                    <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-slate-800">
                      {chartData?.rasiDashas?.[selectedRasiDasha] ? (
                        chartData.rasiDashas[selectedRasiDasha].map(([dashaLabel, startStr]: [string, string], idx: number) => (
                          <div key={idx} className="flex justify-between items-center py-2.5 px-3 bg-[#070a13] border border-slate-900 rounded-xl text-xs hover:border-slate-800 transition">
                            <span className="font-semibold text-slate-300">{dashaLabel.replace(/-/g, ' → ')}</span>
                            <span className="font-mono text-slate-400 text-[10px]">{startStr}</span>
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-slate-500 py-4">Timeline not computed or available.</p>
                      )}
                    </div>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* 📈 TAB 6: EVENT PREDICTION & ANALYSIS */}
          {activeSection === 'events' && (
            <div className="space-y-6">
              
              <div className="bg-[#0f1526]/80 border border-slate-800 rounded-3xl p-6">
                <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-bold text-slate-200 flex items-center gap-2">
                      <Sparkles className="h-5 w-5 text-amber-500 animate-pulse" />
                      KP & Vedic Life Events Predictor
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                      Fetches authoritative combinations from the web and performs high-precision multi-system analysis on your birth chart
                    </p>
                  </div>
                  
                  <span className="text-[10px] bg-slate-800/80 border border-slate-700 text-amber-400 px-3 py-1 rounded-full font-mono font-semibold self-start md:self-auto shrink-0 flex items-center gap-1">
                    <Globe className="h-3 w-3 animate-spin text-amber-500" /> REAL-TIME INTERNET GROUNDING
                  </span>
                </div>

                {/* Event Selector Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                  {ASTRO_EVENTS.map(ev => {
                    const isSelected = selectedEventKey === ev.key;
                    // Icon assignment mapping
                    let Icon = Sparkles;
                    if (ev.key === 'marriage') Icon = User;
                    else if (ev.key === 'career') Icon = TrendingUp;
                    else if (ev.key === 'wealth') Icon = Zap;
                    else if (ev.key === 'education') Icon = BookOpen;
                    else if (ev.key === 'foreign_travel') Icon = Globe;
                    else if (ev.key === 'childbirth') Icon = Sparkles;
                    else if (ev.key === 'property') Icon = Compass;
                    else if (ev.key === 'health') Icon = Activity;

                    return (
                      <button
                        key={ev.key}
                        onClick={() => setSelectedEventKey(ev.key)}
                        className={`p-4 rounded-2xl border text-left transition duration-300 flex flex-col justify-between gap-3 ${
                          isSelected 
                            ? 'bg-[#1a1b35]/60 border-amber-500/50 shadow-lg shadow-amber-500/5' 
                            : 'bg-[#070a13] border-slate-900 hover:border-slate-800'
                        }`}
                      >
                        <div className={`p-2 rounded-xl w-fit ${
                          isSelected ? 'bg-amber-500/10 text-amber-400' : 'bg-slate-800/40 text-slate-400'
                        }`}>
                          <Icon className="h-4 w-4" />
                        </div>
                        <div>
                          <p className={`text-[10px] font-bold font-mono tracking-wide uppercase ${
                            isSelected ? 'text-amber-400' : 'text-slate-500'
                          }`}>
                            {ev.key.replace('_', ' ')}
                          </p>
                          <p className="text-[11px] text-slate-300 font-medium leading-tight mt-0.5 line-clamp-2">
                            {ev.name.split(',')[0]}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Execute Button */}
                <div className="flex flex-col items-center justify-center p-6 bg-[#070a13] border border-slate-900 rounded-2xl">
                  <p className="text-center text-xs text-slate-400 max-w-lg mb-4 leading-relaxed">
                    Ready to analyze <span className="text-amber-400 font-semibold">"{ASTRO_EVENTS.find(e => e.key === selectedEventKey)?.name}"</span>? 
                    Gemini will scan real-time web databases for the exact Vedic yogas, house lords, and KP sub-lord signatures, and map them to your active Vimshottari Dasha timeline.
                  </p>

                  <button
                    onClick={() => analyzeEvent(selectedEventKey)}
                    disabled={isAnalyzingEvent}
                    className="bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-slate-950 font-extrabold py-3 px-8 rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-950/20 hover:shadow-amber-500/10 transition duration-300 disabled:opacity-50"
                  >
                    {isAnalyzingEvent ? (
                      <>
                        <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                        Searching & Calculating Combinations...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        Run Deep Event Analysis
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Loader with changing stages */}
              {isAnalyzingEvent && (
                <div className="bg-[#0f1526]/40 border border-slate-800/80 rounded-3xl p-12 text-center flex flex-col items-center justify-center space-y-6">
                  <div className="relative h-16 w-16">
                    <div className="absolute inset-0 border-4 border-amber-500/20 rounded-full"></div>
                    <div className="absolute inset-0 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
                    <Sparkles className="absolute inset-0 m-auto h-6 w-6 text-amber-400 animate-pulse" />
                  </div>
                  
                  <div className="space-y-1.5 max-w-sm">
                    <h4 className="text-sm font-bold text-slate-200">Cosmic Engine Active</h4>
                    <p className="text-xs text-slate-400 leading-normal animate-pulse">
                      Consulting professional Vedic & KP databases for "{ASTRO_EVENTS.find(e => e.key === selectedEventKey)?.name}" combination signatures...
                    </p>
                  </div>
                </div>
              )}

              {/* Results display */}
              {!isAnalyzingEvent && eventAnalysisResult && (
                <div className="space-y-6 animate-fadeIn">
                  
                  {/* Custom Markdown Parser Render */}
                  {(() => {
                    const sections = eventAnalysisResult.split(/(?=### |## )/);
                    return (
                      <div className="space-y-6">
                        {sections.map((section, idx) => {
                          const lines = section.split('\n');
                          const headingLine = lines[0] || '';
                          const cleanHeading = headingLine.replace(/^(###|##|\d+\.|\s)*/g, '').trim();
                          const content = lines.slice(1).join('\n').trim();
                          
                          if (!cleanHeading && !content) return null;
                          
                          return (
                            <div key={idx} className="bg-[#0f1526]/80 border border-slate-800 rounded-3xl p-6 space-y-4">
                              {cleanHeading && (
                                <h4 className="text-sm font-bold text-amber-400 border-b border-slate-800/50 pb-2 flex items-center gap-2">
                                  <Sparkles className="h-4 w-4 text-amber-500" />
                                  {cleanHeading}
                                </h4>
                              )}
                              <div className="text-slate-300 text-xs leading-relaxed whitespace-pre-line font-medium">
                                {content}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}

                  {/* Grounded Citations (Sources found) */}
                  {eventCitations.length > 0 && (
                    <div className="bg-[#0f1526]/40 border border-slate-800 rounded-3xl p-6">
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest font-mono mb-4 flex items-center gap-1.5">
                        <Globe className="h-4 w-4 text-amber-500" /> Consulted Online Sources & Authorities
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {eventCitations.map((cit, idx) => (
                          <a
                            key={idx}
                            href={cit.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-3 bg-[#070a13] hover:bg-slate-800/30 border border-slate-900 rounded-xl flex items-center justify-between gap-3 transition"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-slate-200 truncate">{cit.title}</p>
                              <p className="text-[10px] text-slate-500 truncate mt-0.5">{cit.uri}</p>
                            </div>
                            <ChevronRight className="h-4 w-4 text-slate-500 shrink-0" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                </div>
              )}

            </div>
          )}

        </section>

      </main>

      {/* 🔮 Deep Space Footer */}
      <footer className="border-t border-slate-800/80 bg-[#070a13] py-6 text-center text-xs text-slate-500 font-mono">
        <p>© 2026 AstroSphere Pro Systems Inc. | Multi-System Astro Calculations engine</p>
      </footer>
    </div>
  );
}
