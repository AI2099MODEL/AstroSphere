import { jsPDF } from 'jspdf';
import { AstrologyChartData, ZODIAC_SIGNS } from './astrology';

// Helper to format degrees into Degrees, Minutes, Seconds (DMS)
function formatDMS(decimalDegree: number): string {
  if (decimalDegree === undefined || decimalDegree === null) return '0° 0\' 0"';
  const deg = Math.floor(decimalDegree);
  const minDecimal = (decimalDegree - deg) * 60;
  const min = Math.floor(minDecimal);
  const sec = Math.round((minDecimal - min) * 60);
  return `${deg}° ${min}' ${sec}"`;
}

// Map coordinates from 400x400 SVG box to standard PDF coordinates
function mapCoords(
  x: number,
  y: number,
  boxX: number,
  boxY: number,
  boxSize: number
) {
  return {
    x: boxX + (x / 400) * boxSize,
    y: boxY + (y / 400) * boxSize,
  };
}

// Draw a general Vedic Diamond (North Indian Style) Chart in PDF
function drawVedicDiamondChartInPDF(
  doc: jsPDF,
  title: string,
  boxX: number,
  boxY: number,
  boxSize: number,
  firstHouseSignNum: number,
  planetsInHouses: Record<number, string[]>
) {
  // Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 21, 38);
  doc.text(title, boxX + boxSize / 2, boxY - 3, { align: 'center' });

  // Outer Box
  doc.setDrawColor(217, 119, 6); // Gold/Amber
  doc.setLineWidth(0.4);
  doc.rect(boxX, boxY, boxSize, boxSize, 'S');

  // Diagonals
  doc.setDrawColor(100, 116, 139); // Slate Muted
  doc.setLineWidth(0.25);
  doc.line(boxX, boxY, boxX + boxSize, boxY + boxSize);
  doc.line(boxX, boxY + boxSize, boxX + boxSize, boxY);

  // Diamond
  doc.setLineWidth(0.35);
  doc.line(boxX + boxSize/2, boxY, boxX, boxY + boxSize/2);
  doc.line(boxX, boxY + boxSize/2, boxX + boxSize/2, boxY + boxSize);
  doc.line(boxX + boxSize/2, boxY + boxSize, boxX + boxSize, boxY + boxSize/2);
  doc.line(boxX + boxSize, boxY + boxSize/2, boxX + boxSize/2, boxY);

  const getSignNumForHouse = (houseNum: number): number => {
    const num = (firstHouseSignNum + houseNum - 1) % 12;
    return num === 0 ? 12 : num;
  };

  const svgPositions = [
    { house: 1, textX: 200, textY: 70, plX: 200, plY: 105, signX: 200, signY: 45 },
    { house: 2, textX: 130, textY: 45, plX: 100, plY: 70, signX: 155, signY: 30 },
    { house: 3, textX: 70, textY: 100, plX: 55, plY: 125, signX: 45, signY: 80 },
    { house: 4, textX: 100, textY: 190, plX: 100, plY: 215, signX: 70, signY: 200 },
    { house: 5, textX: 70, textY: 300, plX: 55, plY: 320, signX: 45, signY: 330 },
    { house: 6, textX: 130, textY: 360, plX: 100, plY: 340, signX: 155, signY: 370 },
    { house: 7, textX: 200, textY: 330, plX: 200, plY: 305, signX: 200, signY: 355 },
    { house: 8, textX: 270, textY: 360, plX: 300, plY: 340, signX: 245, signY: 370 },
    { house: 9, textX: 330, textY: 300, plX: 345, plY: 320, signX: 355, signY: 330 },
    { house: 10, textX: 300, textY: 190, plX: 300, plY: 215, signX: 330, signY: 200 },
    { house: 11, textX: 330, textY: 100, plX: 345, plY: 125, signX: 355, signY: 80 },
    { house: 12, textX: 270, textY: 45, plX: 300, plY: 70, signX: 245, signY: 30 },
  ];

  svgPositions.forEach(pos => {
    const mappedText = mapCoords(pos.textX, pos.textY, boxX, boxY, boxSize);
    const mappedSign = mapCoords(pos.signX, pos.signY, boxX, boxY, boxSize);
    const mappedPl = mapCoords(pos.plX, pos.plY, boxX, boxY, boxSize);

    const signNum = getSignNumForHouse(pos.house);
    const signSymbol = ZODIAC_SIGNS[signNum - 1]?.symbol || '';
    const pList = planetsInHouses[pos.house] || [];

    // Draw House Label
    doc.setTextColor(100, 116, 139);
    doc.setFontSize(5.5);
    doc.setFont('helvetica', 'bold');
    doc.text(`H${pos.house}`, mappedText.x, mappedText.y, { align: 'center' });

    // Draw Sign Index
    doc.setTextColor(217, 119, 6);
    doc.setFontSize(7);
    doc.setFont('helvetica', 'bold');
    doc.text(`${signNum} ${signSymbol}`, mappedSign.x, mappedSign.y, { align: 'center' });

    // Draw Planets inside House
    doc.setTextColor(15, 21, 38);
    doc.setFontSize(6.5);
    doc.setFont('helvetica', 'normal');
    pList.forEach((pl, idx) => {
      const yOffset = idx * 2.8 - (pList.length * 1.4);
      doc.text(pl, mappedPl.x, mappedPl.y + yOffset, { align: 'center' });
    });
  });
}

export function generateAstrologyPDF(
  chartData: AstrologyChartData,
  interpretation: string,
  dailyHoroscope: string,
  profileName: string,
  cityName: string
) {
  // Create PDF document (A4 page size: 210mm x 297mm)
  const doc = new jsPDF('p', 'mm', 'a4');
  
  const margin = 15;
  const pageWidth = 210;
  const pageHeight = 297;
  const printableWidth = pageWidth - 2 * margin;

  // Colors
  const cSlateDark = '#0f1526';
  const cSlateMuted = '#475569';
  const cGold = '#d97706';
  const cGoldLight = '#fef3c7';
  const cBorder = '#cbd5e1';
  const cRowAlt = '#f8fafc';

  // --- PAGE 1: COVER PAGE with Basic Birth Details & Side-by-Side D-1 & D-9 Charts ---
  
  // Title Header Block
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(24);
  doc.setTextColor(217, 119, 6); // Golden Amber
  doc.text('ASTROSPHERE PRO', pageWidth / 2, 23, { align: 'center' });

  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105); // Muted Slate
  doc.text('PRECISION JAGANNATHA HORA CELESTIAL ALIGNMENT REPORT', pageWidth / 2, 29, { align: 'center' });

  // Decorative divider
  doc.setDrawColor(217, 119, 6);
  doc.setLineWidth(0.5);
  doc.line(margin, 33, pageWidth - margin, 33);

  // Profile Information Card
  doc.setFillColor(248, 250, 252); // Very light slate
  doc.rect(margin, 37, printableWidth, 31, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.rect(margin, 37, printableWidth, 31, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 21, 38); // Dark Slate
  doc.text(`Identity Profile: ${profileName || 'Natal Alignment'}`, margin + 5, 43);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);

  const leftX = margin + 5;
  const colWidth = printableWidth / 2 - 5;
  const rightX = margin + colWidth + 5;

  // Left Column Birth info
  doc.text(`Birth Date: ${chartData.date}`, leftX, 49);
  doc.text(`Birth Time: ${chartData.time} (Local)`, leftX, 54);
  doc.text(`Location: ${cityName || 'Custom Coordinates'}`, leftX, 59);
  doc.text(`Astro System: ${chartData.system} Astrology`, leftX, 64);

  // Right Column Astro coordinates
  doc.text(`Latitude: ${chartData.latitude.toFixed(4)}°N`, rightX, 49);
  doc.text(`Longitude: ${chartData.longitude.toFixed(4)}°E`, rightX, 54);
  doc.text(`Timezone: UTC ${chartData.timezone >= 0 ? `+${chartData.timezone}` : chartData.timezone}`, rightX, 59);
  doc.text(`Julian Date: ${chartData.julianDate.toFixed(5)}`, rightX, 64);

  // Map Drawing Area
  if (chartData.system === 'Western') {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 21, 38);
    doc.text('WESTERN TROPICAL BIRTH WHEEL', pageWidth / 2, 82, { align: 'center' });

    const chartBoxSize = 100;
    const chartBoxX = (pageWidth - chartBoxSize) / 2;
    const chartBoxY = 88;

    // --- DRAW WESTERN CHART WHEEL ---
    const centerX = 200;
    const centerY = 200;
    const R1 = 180; // Outer circle
    const R2 = 150; // Middle circle
    const R3 = 110; // Inner circle
    const ascendantLong = chartData.ascendant;

    const getPDFCoords = (degree: number, R: number) => {
      const theta = degree - ascendantLong;
      const angleRad = (Math.PI / 180) * (180 - theta);
      const svgX = centerX + R * Math.cos(angleRad);
      const svgY = centerY + R * Math.sin(angleRad);
      return mapCoords(svgX, svgY, chartBoxX, chartBoxY, chartBoxSize);
    };

    doc.setDrawColor(71, 85, 105);
    doc.setLineWidth(0.3);
    const centerMapped = mapCoords(200, 200, chartBoxX, chartBoxY, chartBoxSize);
    const rad1 = (R1 / 400) * chartBoxSize;
    const rad2 = (R2 / 400) * chartBoxSize;
    const rad3 = (R3 / 400) * chartBoxSize;

    doc.circle(centerMapped.x, centerMapped.y, rad1, 'S');
    doc.circle(centerMapped.x, centerMapped.y, rad2, 'S');
    
    doc.setDrawColor(217, 119, 6);
    doc.circle(centerMapped.x, centerMapped.y, rad3, 'S');

    // Draw the 12 signs segments
    for (let i = 0; i < 12; i++) {
      const startDeg = i * 30;
      const pStart1 = getPDFCoords(startDeg, R1);
      const pStart2 = getPDFCoords(startDeg, R2);
      const pMid = getPDFCoords(startDeg + 15, R1 - 15);

      doc.setDrawColor(148, 163, 184);
      doc.line(pStart1.x, pStart1.y, pStart2.x, pStart2.y);

      const signCode = ZODIAC_SIGNS[i].name.substring(0, 3).toUpperCase();
      doc.setTextColor(217, 119, 6);
      doc.setFontSize(6.5);
      doc.text(signCode, pMid.x, pMid.y + 1, { align: 'center' });
    }

    // Aspects
    chartData.aspects.forEach(asp => {
      const p1 = chartData.planets.find(pl => pl.name === asp.planet1);
      const p2 = chartData.planets.find(pl => pl.name === asp.planet2);
      if (!p1 || !p2) return;

      const c1 = getPDFCoords(p1.longitude, R3);
      const c2 = getPDFCoords(p2.longitude, R3);

      if (asp.type === 'Square' || asp.type === 'Opposition') {
        doc.setDrawColor(239, 68, 68);
      } else {
        doc.setDrawColor(59, 130, 246);
      }
      doc.setLineWidth(0.15);
      doc.line(c1.x, c1.y, c2.x, c2.y);
    });

    // House cusps
    chartData.houses.forEach(h => {
      const pStart = getPDFCoords(h.longitude, R2);
      const pEnd = getPDFCoords(h.longitude, R3);
      const pLabel = getPDFCoords(h.longitude + 15, R3 - 12);

      const isAscOrMc = h.houseNumber === 1 || h.houseNumber === 10;
      if (isAscOrMc) {
        doc.setDrawColor(217, 119, 6);
        doc.setLineWidth(0.5);
      } else {
        doc.setDrawColor(148, 163, 184);
        doc.setLineWidth(0.2);
      }
      doc.line(pStart.x, pStart.y, pEnd.x, pEnd.y);

      doc.setTextColor(100, 116, 139);
      doc.setFontSize(5);
      doc.text(String(h.houseNumber), pLabel.x, pLabel.y + 1, { align: 'center' });
    });

    // Planets
    chartData.planets.forEach(p => {
      const layer = p.name === 'Sun' || p.name === 'Mercury' ? R2 - 20 : R2 - 32;
      const coords = getPDFCoords(p.longitude, layer);
      const dotCoords = getPDFCoords(p.longitude, R2);

      doc.setFillColor(56, 189, 248);
      doc.circle(dotCoords.x, dotCoords.y, 0.7, 'F');

      doc.setDrawColor(203, 213, 225);
      doc.line(dotCoords.x, dotCoords.y, coords.x, coords.y);

      doc.setTextColor(15, 21, 38);
      doc.setFontSize(6.5);
      doc.setFont('helvetica', 'bold');
      const labelText = p.name.substring(0, 2) + (p.isRetrograde ? 'R' : '');
      doc.text(labelText, coords.x, coords.y + 1, { align: 'center' });
    });

    doc.setFillColor(217, 119, 6);
    doc.circle(centerMapped.x, centerMapped.y, 1.5, 'F');
  } else {
    // --- VEDIC SIDE-BY-SIDE RASI (D-1) & NAVAMSA (D-9) CHARTS ---
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 21, 38);
    doc.text('CORE HOROSCOPE CHARTS (D-1 & D-9)', pageWidth / 2, 80, { align: 'center' });

    // D-1 Rasi Placements
    const planetsInHousesD1: Record<number, string[]> = {};
    chartData.planets.forEach(p => {
      const houseNum = p.house;
      if (!planetsInHousesD1[houseNum]) planetsInHousesD1[houseNum] = [];
      const isRetro = p.isRetrograde ? '*' : '';
      planetsInHousesD1[houseNum].push(`${p.name.substring(0, 2)}${isRetro}`);
    });

    const d1FirstHouseSign = chartData.houses[0]?.sign || 'Aries';
    const d1FirstHouseSignNum = ZODIAC_SIGNS.findIndex(s => s.name === d1FirstHouseSign) + 1;

    // Draw D-1 Rasi Chart on left side
    drawVedicDiamondChartInPDF(
      doc,
      'D-1 Rasi (Main Birth Chart)',
      margin, // Left X = 15
      88, // Y = 88
      80, // Size = 80mm
      d1FirstHouseSignNum,
      planetsInHousesD1
    );

    // Draw D-9 Navamsha Chart on right side (if available in calculation)
    const d9ChartData = chartData.divisionalCharts?.['D-9_navamsa'];
    if (d9ChartData) {
      const planetsInHousesD9: Record<number, string[]> = {};
      const ascSign = d9ChartData.Ascendant?.sign || 'Aries';
      const ascSignIdx = ZODIAC_SIGNS.findIndex(s => s.name === ascSign);

      const d9PlanetNames = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Rahu', 'Ketu', 'Uranus', 'Neptune'];
      d9PlanetNames.forEach(name => {
        const p = d9ChartData[name];
        if (p) {
          const pSignIdx = ZODIAC_SIGNS.findIndex(s => s.name === p.sign);
          if (pSignIdx !== -1) {
            const houseNum = (pSignIdx - ascSignIdx + 12) % 12 + 1;
            if (!planetsInHousesD9[houseNum]) planetsInHousesD9[houseNum] = [];
            planetsInHousesD9[houseNum].push(name.substring(0, 2));
          }
        }
      });

      const d9FirstHouseSignNum = ascSignIdx + 1;

      drawVedicDiamondChartInPDF(
        doc,
        'D-9 Navamsha (Marriage/Dharma)',
        pageWidth - margin - 80, // Right X = 210 - 15 - 80 = 115
        88,
        80,
        d9FirstHouseSignNum,
        planetsInHousesD9
      );
    } else {
      // Fallback if D-9 not generated
      doc.setDrawColor(226, 232, 240);
      doc.rect(pageWidth - margin - 80, 88, 80, 80, 'S');
      doc.setTextColor(148, 163, 184);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'italic');
      doc.text('D-9 Navamsa chart data not available', pageWidth - margin - 40, 128, { align: 'center' });
    }
  }

  // Cover Note / Ayanamsa information at the bottom of Page 1
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'italic');
  doc.setTextColor(100, 116, 139);
  doc.text(
    `This report details your precision sidereal measurements. Ayanamsa applied: ${chartData.ayanamsaName} (${chartData.ayanamsaValue.toFixed(4)}°). Astrological data is computed securely via server-side astronomical ephemeris models. (* denotes planet is Retrograde)`,
    pageWidth / 2,
    182,
    { align: 'center', maxWidth: printableWidth - 10 }
  );


  // --- PAGE 2: PLANETARY PLACEMENTS & DIVISIONAL TABLE ---
  doc.addPage();
  
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 21, 38);
  doc.text('PLANETARY PLACEMENTS & D-1 DIVISIONS', margin, 24);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Computed under the ${chartData.system} Astrology system framework.`, margin, 29);

  // Table Setup
  const tableYStart = 34;
  const rowHeight = 7.5;
  const colWidths = chartData.system !== 'Western' 
    ? [25, 25, 25, 15, 35, 30, 25] // Total: 180
    : [30, 35, 35, 20, 60];        // Total: 180

  const headers = chartData.system !== 'Western'
    ? ['Planet', 'Zodiac Sign', 'Longitude', 'House', 'Nakshatra (Pada)', 'Star Lord', 'Sub Lord']
    : ['Planet', 'Zodiac Sign', 'Longitude', 'House', 'Involved Aspects'];

  // Draw Table Headers
  doc.setFillColor(15, 21, 38);
  doc.rect(margin, tableYStart, printableWidth, rowHeight + 2, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);

  let curX = margin;
  headers.forEach((h, i) => {
    doc.text(h, curX + 3, tableYStart + 5.5);
    curX += colWidths[i];
  });

  // Draw Table Body Rows
  let curY = tableYStart + rowHeight + 2;
  
  chartData.planets.forEach((p, idx) => {
    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, curY, printableWidth, rowHeight, 'F');
    }
    
    doc.setDrawColor(241, 245, 249);
    doc.setLineWidth(0.15);
    doc.line(margin, curY + rowHeight, margin + printableWidth, curY + rowHeight);

    doc.setTextColor(15, 21, 38);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);

    let rowX = margin;

    // Col 1: Planet Name
    doc.setFont('helvetica', 'bold');
    doc.text(p.name + (p.isRetrograde ? ' (R)' : ''), rowX + 3, curY + 5);
    doc.setFont('helvetica', 'normal');
    rowX += colWidths[0];

    // Col 2: Zodiac Sign
    doc.text(`${p.signSymbol} ${p.sign}`, rowX + 3, curY + 5);
    rowX += colWidths[1];

    // Col 3: Degree DMS
    doc.text(formatDMS(p.signDegree), rowX + 3, curY + 5);
    rowX += colWidths[2];

    // Col 4: House
    doc.text(`H${p.house}`, rowX + 3, curY + 5);
    rowX += colWidths[3];

    if (chartData.system !== 'Western') {
      doc.text(`${p.nakshatra || ''} (${p.nakshatraPada || 1})`, rowX + 3, curY + 5);
      rowX += colWidths[4];

      doc.text(p.starLord || '', rowX + 3, curY + 5);
      rowX += colWidths[5];

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(217, 119, 6);
      doc.text(p.subLord || '', rowX + 3, curY + 5);
    } else {
      const aspectsText = chartData.aspects
        .filter(a => a.planet1 === p.name || a.planet2 === p.name)
        .map(a => `${a.planet1 === p.name ? a.planet2 : a.planet1} (${a.type.substring(0, 4)})`)
        .join(', ') || 'No aspects';
      doc.setFontSize(6.5);
      doc.text(aspectsText, rowX + 3, curY + 5, { maxWidth: colWidths[4] - 5 });
    }

    curY += rowHeight;
  });

  // House Cusps Grid
  curY += 7;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 21, 38);
  doc.text('HOUSE CUSPS & BOUNDARY ANGLES (BHAVA SPUTA)', margin, curY);

  curY += 4;
  const cuspColW = printableWidth / 4;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);

  chartData.houses.forEach((h, i) => {
    const colIdx = i % 4;
    const rowIdx = Math.floor(i / 4);
    const gridX = margin + colIdx * cuspColW;
    const gridY = curY + rowIdx * 9;

    doc.setFillColor(250, 250, 250);
    doc.rect(gridX + 1, gridY, cuspColW - 2, 7.5, 'F');
    doc.setDrawColor(241, 245, 249);
    doc.rect(gridX + 1, gridY, cuspColW - 2, 7.5, 'S');

    doc.setTextColor(71, 85, 105);
    doc.setFont('helvetica', 'bold');
    doc.text(`H${h.houseNumber}:`, gridX + 3, gridY + 5);

    doc.setTextColor(15, 21, 38);
    doc.setFont('helvetica', 'normal');
    doc.text(`${formatDMS(h.signDegree)} ${h.sign.substring(0, 3)}`, gridX + 10, gridY + 5);
  });


  // --- PAGE 3: DIVISIONAL CHARTS MATRIX (D-2, D-10, D-12) ---
  if (chartData.system !== 'Western' && chartData.divisionalCharts) {
    doc.addPage();
    
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(15, 21, 38);
    doc.text('VARGA DIVISIONS (SPECIALTY DIVISIONAL CHARTS)', margin, 24);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text('Detailed subdivisions computed according to classic Maharishi Parasara principles for life spheres.', margin, 29);

    const divsToDraw = [
      { key: 'D-2_hora', title: 'D-2 Hora (Wealth/Prosperity)' },
      { key: 'D-10_dasamsa', title: 'D-10 Dasamsa (Career/Profession)' },
      { key: 'D-12_dwadasamsa', title: 'D-12 Dwadasamsha (Parents/Lineage)' }
    ];

    let vY = 38;
    divsToDraw.forEach((varga, idx) => {
      const vData = chartData.divisionalCharts?.[varga.key];
      if (!vData) return;

      const planetsInHouses: Record<number, string[]> = {};
      const ascSign = vData.Ascendant?.sign || 'Aries';
      const ascSignIdx = ZODIAC_SIGNS.findIndex(s => s.name === ascSign);

      const vPlanetNames = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Rahu', 'Ketu'];
      vPlanetNames.forEach(name => {
        const p = vData[name];
        if (p) {
          const pSignIdx = ZODIAC_SIGNS.findIndex(s => s.name === p.sign);
          if (pSignIdx !== -1) {
            const houseNum = (pSignIdx - ascSignIdx + 12) % 12 + 1;
            if (!planetsInHouses[houseNum]) planetsInHouses[houseNum] = [];
            planetsInHouses[houseNum].push(name.substring(0, 2));
          }
        }
      });

      const firstHouseSignNum = ascSignIdx + 1;

      // Draw Chart Map on the Left
      drawVedicDiamondChartInPDF(
        doc,
        varga.title,
        margin,
        vY,
        48, // size
        firstHouseSignNum,
        planetsInHouses
      );

      // Draw Placements Table on the Right
      const tableX = margin + 58;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(217, 119, 6);
      doc.text('Varga Longitudes', tableX, vY - 2);

      // Simple placements list
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(15, 21, 38);

      let rowOffset = 0;
      Object.entries(vData).forEach(([pName, pVal]: [string, any]) => {
        if (pName === 'Ascendant' || !vPlanetNames.includes(pName)) return;
        const mappedY = vY + rowOffset * 4.5 + 4;
        
        doc.setFillColor(250, 250, 250);
        doc.rect(tableX, mappedY - 3, 110, 4, 'F');
        
        doc.setFont('helvetica', 'bold');
        doc.text(pName, tableX + 2, mappedY);
        doc.setFont('helvetica', 'normal');
        doc.text(`${pVal.sign} (${pVal.longitude.toFixed(2)}°)`, tableX + 35, mappedY);
        rowOffset++;
      });

      vY += 60; // Next row spacing
    });
  }


  // --- PAGE 4: ASHTAKAVARGA SCORECARD ---
  if (chartData.system !== 'Western' && chartData.ashtakavarga) {
    doc.addPage();

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(15, 21, 38);
    doc.text('ASHTAKAVARGA POINT MATRIX SYSTEM', margin, 24);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text('Numerical energetic strength scorecard representing house-by-house capabilities across signs.', margin, 29);

    // Samudhaya Ashtakavarga Grid
    doc.setFillColor(15, 21, 38);
    doc.rect(margin, 35, printableWidth, 7, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(255, 255, 255);
    doc.text('SAMUDHAYA ASHTAKAVARGA (COLLECTIVE HOUSE STRENGTHS)', margin + 3, 40);

    const samudhayaData = chartData.ashtakavarga.samudhaya_ashtaka_varga || [];
    const cellW = printableWidth / 12;
    const gridY = 44;

    doc.setFontSize(7);
    ZODIAC_SIGNS.forEach((sign, idx) => {
      const pts = samudhayaData[idx] || 0;
      const x = margin + idx * cellW;

      // Color backgrounds based on strength
      if (pts >= 30) doc.setFillColor(237, 247, 242); // green tint
      else if (pts < 25) doc.setFillColor(254, 242, 242); // red tint
      else doc.setFillColor(248, 250, 252); // slate tint

      doc.rect(x + 0.5, gridY, cellW - 1, 14, 'F');
      doc.setDrawColor(226, 232, 240);
      doc.rect(x + 0.5, gridY, cellW - 1, 14, 'S');

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 21, 38);
      doc.text(String(pts), x + cellW/2, gridY + 5, { align: 'center' });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(5.5);
      doc.setTextColor(100, 116, 139);
      doc.text(sign.name.substring(0, 3).toUpperCase(), x + cellW/2, gridY + 11, { align: 'center' });
      doc.setFontSize(7);
    });

    // Detailed Binna Ashtakavarga Table
    doc.setFillColor(15, 21, 38);
    doc.rect(margin, 66, printableWidth, 7, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(255, 255, 255);
    doc.text('BINNA ASHTAKAVARGA MATRIX (INDIVIDUAL PLANETARY SCORES)', margin + 3, 71);

    const bavTableY = 75;
    const bavRowH = 7.5;
    const bavColW = printableWidth / 13;

    // Header Row
    doc.setFillColor(241, 245, 249);
    doc.rect(margin, bavTableY, printableWidth, bavRowH, 'F');
    doc.setTextColor(15, 21, 38);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.text('Planet / Lag', margin + 2, bavTableY + 5);

    ZODIAC_SIGNS.forEach((s, idx) => {
      const colX = margin + bavColW + idx * bavColW;
      doc.text(s.symbol + ' ' + s.name.substring(0, 3), colX + bavColW/2, bavTableY + 5, { align: 'center' });
    });

    // Rows
    const bavRows = [
      { name: 'Sun', idx: 0 },
      { name: 'Moon', idx: 1 },
      { name: 'Mars', idx: 2 },
      { name: 'Mercury', idx: 3 },
      { name: 'Jupiter', idx: 4 },
      { name: 'Venus', idx: 5 },
      { name: 'Saturn', idx: 6 },
      { name: 'Lagna (Asc)', idx: 7 }
    ];

    bavRows.forEach((row, rIdx) => {
      const curRowY = bavTableY + bavRowH + rIdx * bavRowH;
      if (rIdx % 2 === 1) {
        doc.setFillColor(250, 250, 250);
        doc.rect(margin, curRowY, printableWidth, bavRowH, 'F');
      }

      doc.setDrawColor(241, 245, 249);
      doc.line(margin, curRowY + bavRowH, margin + printableWidth, curRowY + bavRowH);

      doc.setTextColor(15, 21, 38);
      doc.setFont('helvetica', 'bold');
      doc.text(row.name, margin + 2, curRowY + 5);
      doc.setFont('helvetica', 'normal');

      const ptsArray = chartData.ashtakavarga?.binna_ashtaka_varga?.[row.idx] || [];
      ZODIAC_SIGNS.forEach((s, sIdx) => {
        const colX = margin + bavColW + sIdx * bavColW;
        const pts = ptsArray[sIdx] || 0;
        
        let textStyle = 'normal';
        if (pts >= 6) {
          doc.setTextColor(16, 124, 65); // Green for rich score
          doc.setFont('helvetica', 'bold');
        } else if (pts <= 2) {
          doc.setTextColor(220, 38, 38); // Red for weak score
          doc.setFont('helvetica', 'bold');
        } else {
          doc.setTextColor(15, 21, 38);
          doc.setFont('helvetica', 'normal');
        }
        
        doc.text(String(pts), colX + bavColW/2, curRowY + 5, { align: 'center' });
      });
    });

    // Remedial / Ashtakavarga Rules Guide Box
    const boxY = bavTableY + bavRowH * 10;
    doc.setFillColor(248, 250, 252);
    doc.rect(margin, boxY, printableWidth, 22, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.rect(margin, boxY, printableWidth, 22, 'S');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(217, 119, 6);
    doc.text('ASHTAKAVARGA INTELLIGENCE MEMO:', margin + 4, boxY + 5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(71, 85, 105);
    doc.text('- Points equal to or greater than 5 in Binna Ashtakavarga denote extreme resilience & planetary support during transits.', margin + 4, boxY + 10);
    doc.text('- Points less than or equal to 3 represent challenging signs where transits feel heavy, suggesting conscious grounding actions.', margin + 4, boxY + 14);
    doc.text('- Samudhaya points (total strength) above 28 bring overall comfort, fortune and positive physical manifest in that house.', margin + 4, boxY + 18);
  }


  // --- PAGE 5: JAIMINI SUTRAS & SPECIAL LAGNAS ---
  if (chartData.system !== 'Western' && (chartData.charaKarakas || chartData.specialLagnas)) {
    doc.addPage();

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(15, 21, 38);
    doc.text('JAIMINI SUTRAS, CHARA KARAKAS & SPECIAL LAGNAS', margin, 24);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text('Sophisticated Jaimini Sutra indicators mapping karmic designations and manifested prosperity structures.', margin, 29);

    // Chara Karakas Column (Left Half)
    const karakaW = printableWidth / 2 - 4;
    const kX = margin;
    let kY = 36;

    doc.setFillColor(15, 21, 38);
    doc.rect(kX, kY, karakaW, 7, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(255, 255, 255);
    doc.text('JAIMINI CHARA KARAKAS', kX + 3, kY + 5);

    kY += 7.5;
    if (chartData.charaKarakas) {
      Object.entries(chartData.charaKarakas).forEach(([key, value]: [string, any], idx) => {
        if (idx % 2 === 1) {
          doc.setFillColor(248, 250, 252);
          doc.rect(kX, kY, karakaW, 7, 'F');
        }

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(15, 21, 38);

        let label = key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
        if (key === 'atma_karaka') label = 'AK (Atmakaraka - Soul)';
        else if (key === 'amatya_karaka') label = 'AmK (Amatya - Career)';
        else if (key === 'bhratri_karaka') label = 'BK (Bhratri - Guru)';
        else if (key === 'maitri_karaka') label = 'MK (Matri - Mother)';
        else if (key === 'pitri_karaka') label = 'PiK (Pitri - Father)';
        else if (key === 'putra_karaka') label = 'PK (Putra - Intelligence)';
        else if (key === 'jnaati_karaka') label = 'GK (Jnati - Hard Karma)';
        else if (key === 'data_karaka') label = 'DK (Darakaraka - Spouse)';

        doc.text(label, kX + 3, kY + 5);
        doc.setFont('helvetica', 'normal');
        doc.text(`${value.planet} (${value.sign} ${value.longitude.toFixed(2)}°)`, kX + 48, kY + 5);

        kY += 7.5;
      });
    } else {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text('Chara Karakas not computed.', kX + 5, kY + 5);
    }

    // Special JHora Lagnas Column (Right Half)
    const lX = margin + karakaW + 8;
    let lY = 36;

    doc.setFillColor(15, 21, 38);
    doc.rect(lX, lY, karakaW, 7, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(255, 255, 255);
    doc.text('SPECIAL JAGANNATHA HORA LAGNAS', lX + 3, lY + 5);

    lY += 7.5;
    if (chartData.specialLagnas) {
      Object.entries(chartData.specialLagnas).forEach(([key, value]: [string, any], idx) => {
        if (idx % 2 === 1) {
          doc.setFillColor(248, 250, 252);
          doc.rect(lX, lY, karakaW, 7, 'F');
        }

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(15, 21, 38);

        const label = key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
        doc.text(label, lX + 3, lY + 5);

        doc.setFont('helvetica', 'normal');
        doc.text(`${value.sign} (${value.longitude.toFixed(2)}°)`, lX + 45, lY + 5);

        lY += 7.5;
      });
    } else {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text('Special Lagnas not computed.', lX + 5, lY + 5);
    }

    // Arudha Padas list below
    let arY = 114;
    doc.setFillColor(15, 21, 38);
    doc.rect(margin, arY, printableWidth, 7, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(255, 255, 255);
    doc.text('ARUDHA PADAS (THE MANIFESTED MATERIAL REPRESENTATIONS OF HOUSES)', margin + 3, arY + 5);

    arY += 8.5;
    if (chartData.arudhaPadas) {
      const pads = Object.entries(chartData.arudhaPadas).filter(([k]) => k.startsWith('D-1-'));
      const colW = printableWidth / 4;

      pads.forEach(([key, signName]: [string, any], pIdx) => {
        const cIdx = pIdx % 4;
        const rIdx = Math.floor(pIdx / 4);
        const cellX = margin + cIdx * colW;
        const cellY = arY + rIdx * 8;

        doc.setFillColor(250, 250, 250);
        doc.rect(cellX + 1, cellY, colW - 2, 7, 'F');
        doc.setDrawColor(241, 245, 249);
        doc.rect(cellX + 1, cellY, colW - 2, 7, 'S');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7);
        doc.setTextColor(71, 85, 105);
        doc.text(key.replace('D-1-', ''), cellX + 3, cellY + 4.5);

        doc.setFont('helvetica', 'bold');
        doc.setTextColor(217, 119, 6);
        doc.text(String(signName), cellX + colW - 20, cellY + 4.5);
      });
    } else {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text('Arudha Padas not computed.', margin + 5, arY + 5);
    }
  }


  // --- PAGE 6: ADVANCED HOROSCOPE DASHAS COMPARISON ---
  if (chartData.system !== 'Western' && (chartData.grahaDashas || chartData.rasiDashas)) {
    doc.addPage();

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(15, 21, 38);
    doc.text('ADVANCED MULTI-SYSTEM CELESTIAL TIMELINES', margin, 24);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text('Comprehensive dual timeline matching planet-based Graha dasha with sign-based Narayana/Chara Jaimini dasha.', margin, 29);

    const dashaWidth = printableWidth / 2 - 4;

    // Vimshottari / Planetary Dashas
    const gX = margin;
    let gY = 36;

    doc.setFillColor(15, 21, 38);
    doc.rect(gX, gY, dashaWidth, 7, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(255, 255, 255);
    doc.text('GRAHA DASHA (VIMSHOTTARI / NAKSHATRA)', gX + 3, gY + 5);

    gY += 8.5;
    const vimsottari = chartData.grahaDashas?.vimsottari || [];
    if (vimsottari.length > 0) {
      vimsottari.slice(0, 15).forEach(([label, dateStr]: [string, string], idx) => {
        if (idx % 2 === 1) {
          doc.setFillColor(248, 250, 252);
          doc.rect(gX, gY, dashaWidth, 7, 'F');
        }
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(15, 21, 38);
        doc.text(label.replace(/-/g, ' > '), gX + 3, gY + 5);

        doc.setFont('helvetica', 'bold');
        doc.setTextColor(100, 116, 139);
        doc.text(dateStr, gX + dashaWidth - 25, gY + 5);

        gY += 7.5;
      });
    } else {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text('No planetary dasha computed.', gX + 5, gY + 5);
    }

    // Jaimini / Narayana Dashas
    const rX = margin + dashaWidth + 8;
    let rY = 36;

    doc.setFillColor(15, 21, 38);
    doc.rect(rX, rY, dashaWidth, 7, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(255, 255, 255);
    doc.text('RASI DASHA (NARAYANA PROGRESSION)', rX + 3, rY + 5);

    rY += 8.5;
    const narayana = chartData.rasiDashas?.narayana || [];
    if (narayana.length > 0) {
      narayana.slice(0, 15).forEach(([label, dateStr]: [string, string], idx) => {
        if (idx % 2 === 1) {
          doc.setFillColor(248, 250, 252);
          doc.rect(rX, rY, dashaWidth, 7, 'F');
        }
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(217, 119, 6);
        doc.text(label.replace(/-/g, ' > '), rX + 3, rY + 5);

        doc.setFont('helvetica', 'bold');
        doc.setTextColor(100, 116, 139);
        doc.text(dateStr, rX + dashaWidth - 25, rY + 5);

        rY += 7.5;
      });
    } else {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text('No rasi dasha computed.', rX + 5, rY + 5);
    }
  }


  // --- PAGES 7+: INTERPRETATION AND HOROSCOPE ---
  let writeY = 25;

  const checkPageOverflow = (neededHeight: number) => {
    if (writeY + neededHeight > 265) {
      doc.addPage();
      writeY = 25;
      return true;
    }
    return false;
  };

  const cleanAndWriteParagraph = (text: string, fontSize: number = 9.5, isBold: boolean = false, isTitle: boolean = false) => {
    const cleanText = text.replace(/\*\*/g, '').replace(/\*/g, '').replace(/###/g, '').replace(/##/g, '').trim();
    if (!cleanText) return;

    doc.setFont('helvetica', isTitle ? 'bold' : (isBold ? 'bold' : 'normal'));
    doc.setFontSize(fontSize);
    
    if (isTitle) {
      doc.setTextColor(217, 119, 6);
    } else if (isBold) {
      doc.setTextColor(15, 21, 38);
    } else {
      doc.setTextColor(71, 85, 105);
    }

    const lines = doc.splitTextToSize(cleanText, printableWidth);
    const spacing = fontSize * 0.5; // proportional line spacing in mm
    const blockHeight = lines.length * spacing;

    checkPageOverflow(blockHeight + 4);

    lines.forEach((line: string) => {
      doc.text(line, margin, writeY);
      writeY += spacing;
    });

    writeY += 3; // segment margin
  };

  // Add the professional Gemini report
  if (interpretation) {
    doc.addPage();
    writeY = 25;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(15, 21, 38);
    doc.text('CELESTIAL SYNTHESIS & INTERPRETATION', margin, writeY);
    writeY += 5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text('AI-Powered natal synthesis compiled by Google Gemini model intelligence.', margin, writeY);
    writeY += 10;

    const paragraphs = interpretation.split('\n\n');
    paragraphs.forEach(para => {
      if (!para.trim()) return;

      const isHeading = para.startsWith('##') || para.startsWith('###') || para.startsWith('**') && para.endsWith('**') && para.length < 80;
      if (isHeading) {
        writeY += 2;
        cleanAndWriteParagraph(para, 11, true, true);
      } else {
        cleanAndWriteParagraph(para, 9.5, false, false);
      }
    });
  }

  // Add customized daily advice if loaded
  if (dailyHoroscope) {
    checkPageOverflow(30);
    doc.addPage();
    writeY = 25;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(15, 21, 38);
    doc.text('PERSONALIZED TRANSIT DIARY & ADVICE', margin, writeY);
    writeY += 5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text('Synthesized transit predictions aligning natal alignments with today\'s galactic currents.', margin, writeY);
    writeY += 10;

    const horoParagraphs = dailyHoroscope.split('\n\n');
    horoParagraphs.forEach(para => {
      if (!para.trim()) return;

      const isHeading = para.startsWith('##') || para.startsWith('###') || para.startsWith('**') && para.endsWith('**') && para.length < 80;
      if (isHeading) {
        writeY += 2;
        cleanAndWriteParagraph(para, 11, true, true);
      } else {
        cleanAndWriteParagraph(para, 9.5, false, false);
      }
    });
  }


  // --- DECORATIVE FRAMES, HEADERS & FOOTERS PASS ---
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);

    // Page borders
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.rect(8, 8, pageWidth - 16, pageHeight - 16, 'S');

    doc.setDrawColor(254, 243, 199); // Gold inner frame
    doc.rect(9, 9, pageWidth - 18, pageHeight - 18, 'S');

    // Page Header
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text('ASTROSPHERE PRO SYSTEMS  |  JAGANNATHA HORA ANALYSIS REPORT', margin, 12);
    doc.text(chartData.system.toUpperCase() + ' SYSTEM', pageWidth - margin - 15, 12);

    // Page Footer
    doc.text(`Report Page ${i} of ${totalPages}`, margin, pageHeight - 12);
    doc.text('CONFIDENTIAL HOROSCOPE COMPILATION', pageWidth - margin - 45, pageHeight - 12);
  }

  // Save the PDF
  const filename = `${profileName.toLowerCase().replace(/[^a-z0-9]/g, '_')}_astrosphere_jhora_chart.pdf`;
  doc.save(filename);
}
