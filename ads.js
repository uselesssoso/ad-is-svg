/* Ad-creative starters. Plain SVG: change the words, the colours, the numbers.
   Fonts: Anton (headlines) and Courier Prime (small print), both self-hosted. */
(function (global) {
  var A = 'font-family="Anton, Impact, sans-serif"';
  var C = 'font-family="Courier Prime, Courier New, monospace"';
  function j(a) { return a.join("\n") + "\n"; }

  var ads = [
    {
      id: "x-post", label: "X post", group: "ads", file: "x-post-1600x900.svg",
      svg: j([
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900">',
        '  <title>X post, 1600x900</title>',
        '  <rect width="1600" height="900" fill="#1a140f"/>',
        '',
        '  <!-- headline: change the words, keep the quotes -->',
        '  <g ' + A + ' font-size="245">',
        '    <text x="90" y="340" fill="#f1e4cc">WE SHIPPED</text>',
        '    <text x="90" y="590" fill="#c43c2a">NOTHING.</text>',
        '  </g>',
        '',
        '  <line x1="90" y1="690" x2="1510" y2="690" stroke="#f1e4cc" stroke-opacity="0.35" stroke-width="2"/>',
        '  <g ' + C + ' fill="#f1e4cc">',
        '    <text x="90" y="770" font-size="42">Again. Right on schedule.</text>',
        '    <text x="90" y="835" font-size="28" fill-opacity="0.55">github.com/uselesssoso</text>',
        '  </g>',
        '',
        '  <!-- stamp -->',
        '  <g transform="rotate(-12 1430 200)" fill="none" stroke="#c43c2a" stroke-width="8">',
        '    <circle cx="1430" cy="200" r="122"/>',
        '    <circle cx="1430" cy="200" r="104" stroke-width="3"/>',
        '    <text x="1430" y="221" ' + A + ' font-size="50" text-anchor="middle" fill="#c43c2a" stroke="none">ON TIME*</text>',
        '  </g>',
        '  <text x="1510" y="835" ' + C + ' font-size="24" fill="#f1e4cc" fill-opacity="0.55" text-anchor="end">*time not specified</text>',
        '</svg>'
      ])
    },
    {
      id: "square", label: "Square", group: "ads", file: "square-1080.svg",
      svg: j([
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1080" width="1080" height="1080">',
        '  <title>Square poster, 1080x1080</title>',
        '  <defs>',
        '    <pattern id="hatch" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">',
        '      <rect width="6" height="16" fill="#1a140f"/>',
        '    </pattern>',
        '  </defs>',
        '  <rect width="1080" height="1080" fill="#f1e4cc"/>',
        '',
        '  <circle cx="770" cy="330" r="270" fill="#c43c2a"/>',
        '  <rect x="70" y="130" width="300" height="300" fill="url(#hatch)"/>',
        '',
        '  <text x="70" y="86" ' + C + ' font-size="30" font-weight="700" fill="#1a140f">MEMO No. 4,071</text>',
        '',
        '  <g ' + A + ' font-size="190" fill="#1a140f">',
        '    <text x="64" y="640">THIS COULD</text>',
        '    <text x="64" y="810">HAVE BEEN</text>',
        '    <text x="64" y="980" fill="#c43c2a">AN EMAIL.</text>',
        '  </g>',
        '  <text x="1010" y="1036" ' + C + ' font-size="24" text-anchor="end" fill="#1a140f">Meeting 2:00-3:00 PM. Attendance mandatory.</text>',
        '</svg>'
      ])
    },
    {
      id: "banner", label: "Banner", group: "ads", file: "banner-1500x500.svg",
      svg: j([
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1500 500" width="1500" height="500">',
        '  <title>Web banner, 1500x500</title>',
        '  <rect width="1500" height="500" fill="#b4472a"/>',
        '  <rect x="0" y="470" width="1500" height="30" fill="#1a140f"/>',
        '',
        '  <g ' + A + ' fill="#f1e4cc">',
        '    <text x="70" y="200" font-size="160">FREE SHIPPING</text>',
        '    <text x="74" y="320" font-size="84" fill="#1a140f">ON THINGS YOU DIDN\u2019T ORDER.</text>',
        '  </g>',
        '  <text x="74" y="396" ' + C + ' font-size="30" fill="#f1e4cc">Terms: we choose the things.</text>',
        '',
        '  <!-- button: x / y move it, width / height size it -->',
        '  <rect x="1130" y="190" width="300" height="120" fill="#f1e4cc"/>',
        '  <rect x="1116" y="176" width="300" height="120" fill="#1a140f"/>',
        '  <text x="1266" y="258" ' + A + ' font-size="64" text-anchor="middle" fill="#f1e4cc">NOPE \u2192</text>',
        '</svg>'
      ])
    },
    {
      id: "quote", label: "Quote", group: "ads", file: "quote-1080x1350.svg",
      svg: j([
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1350" width="1080" height="1350">',
        '  <title>Quote poster, 1080x1350</title>',
        '  <rect width="1080" height="1350" fill="#c43c2a"/>',
        '  <rect x="50" y="50" width="980" height="1250" fill="none" stroke="#1a140f" stroke-width="6"/>',
        '',
        '  <text x="86" y="520" ' + A + ' font-size="560" fill="#1a140f">\u201C</text>',
        '',
        '  <g ' + A + ' font-size="150" fill="#f1e4cc">',
        '    <text x="96" y="720">THE BEST CHART</text>',
        '    <text x="96" y="870">IS THE ONE</text>',
        '    <text x="96" y="1020">NOBODY ASKED</text>',
        '    <text x="96" y="1170">FOR.</text>',
        '  </g>',
        '  <text x="984" y="1250" ' + C + ' font-size="32" font-weight="700" text-anchor="end" fill="#1a140f">\u2014 a spreadsheet, 2026</text>',
        '</svg>'
      ])
    },
    {
      id: "feature", label: "Feature", group: "ads", file: "feature-1200x630.svg",
      svg: j([
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">',
        '  <title>Product feature card, 1200x630</title>',
        '  <rect width="1200" height="630" fill="#241e1a"/>',
        '  <rect x="0" y="0" width="520" height="630" fill="#f1e4cc"/>',
        '',
        '  <!-- the product, drawn in code: a sundial -->',
        '  <circle cx="260" cy="315" r="200" fill="#e3d2b0" stroke="#1a140f" stroke-width="6"/>',
        '  <circle cx="260" cy="315" r="164" fill="none" stroke="#1a140f" stroke-width="2"/>',
        '  <line x1="260" y1="135" x2="260" y2="175" stroke="#1a140f" stroke-width="6"/>',
        '  <line x1="260" y1="455" x2="260" y2="495" stroke="#1a140f" stroke-width="6"/>',
        '  <line x1="80" y1="315" x2="120" y2="315" stroke="#1a140f" stroke-width="6"/>',
        '  <line x1="400" y1="315" x2="440" y2="315" stroke="#1a140f" stroke-width="6"/>',
        '  <polygon points="260,315 392,420 372,440" fill="#1a140f" fill-opacity="0.35"/>',
        '  <polygon points="260,315 236,215 284,215" fill="#c43c2a"/>',
        '',
        '  <g ' + A + ' fill="#f1e4cc">',
        '    <text x="580" y="130" font-size="90">POCKET SUNDIAL</text>',
        '  </g>',
        '  <text x="582" y="180" ' + C + ' font-size="30" fill="#c9a86c">Tells the time. Daylight only.</text>',
        '',
        '  <g ' + C + ' font-size="30" fill="#f1e4cc">',
        '    <text x="582" y="290" ' + A + ' font-size="56" fill="#c43c2a">01</text>',
        '    <text x="672" y="290">Zero batteries.</text>',
        '    <text x="582" y="375" ' + A + ' font-size="56" fill="#c43c2a">02</text>',
        '    <text x="672" y="375">Accurate outdoors, at noon.</text>',
        '    <text x="582" y="460" ' + A + ' font-size="56" fill="#c43c2a">03</text>',
        '    <text x="672" y="460">Pairs with nothing.</text>',
        '  </g>',
        '',
        '  <rect x="582" y="520" width="190" height="64" fill="#c43c2a"/>',
        '  <text x="677" y="568" ' + A + ' font-size="48" text-anchor="middle" fill="#f1e4cc">$0.00</text>',
        '  <text x="796" y="560" ' + C + ' font-size="24" fill="#f1e4cc" fill-opacity="0.6">*plus tax</text>',
        '</svg>'
      ])
    },
    {
      id: "animated", label: "Animated", group: "ads", file: "animated-1200x675.svg", animated: true,
      svg: j([
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 675" width="1200" height="675">',
        '  <title>Animated ad, 1200x675, loops every 4s</title>',
        '  <rect width="1200" height="675" fill="#1a140f"/>',
        '',
        '  <!-- the counter: three numbers, one at a time (every animation here lasts 4s) -->',
        '  <g ' + A + ' font-size="300" fill="#f1e4cc">',
        '    <text x="90" y="400" opacity="1">12%',
        '      <animate attributeName="opacity" calcMode="discrete" values="1;0;0" keyTimes="0;0.3;1" dur="4s" repeatCount="indefinite"/></text>',
        '    <text x="90" y="400" opacity="0">57%',
        '      <animate attributeName="opacity" calcMode="discrete" values="0;1;0;0" keyTimes="0;0.3;0.6;1" dur="4s" repeatCount="indefinite"/></text>',
        '    <text x="90" y="400" opacity="0" fill="#c43c2a">99%',
        '      <animate attributeName="opacity" calcMode="discrete" values="0;1" keyTimes="0;0.6" dur="4s" repeatCount="indefinite"/></text>',
        '  </g>',
        '',
        '  <!-- progress bar -->',
        '  <rect x="90" y="470" width="1020" height="56" fill="none" stroke="#f1e4cc" stroke-width="4"/>',
        '  <rect x="98" y="478" width="0" height="40" fill="#c43c2a">',
        '    <animate attributeName="width" values="0;1008;1008" keyTimes="0;0.75;1" calcMode="spline" keySplines="0.4 0 0.2 1;0 0 1 1" dur="4s" repeatCount="indefinite"/>',
        '  </rect>',
        '',
        '  <text x="90" y="606" ' + C + ' font-size="34" fill="#f1e4cc">Estimated time remaining: yes.</text>',
        '',
        '  <!-- spinner -->',
        '  <g transform="translate(1040 250)">',
        '    <circle r="56" fill="none" stroke="#f1e4cc" stroke-opacity="0.25" stroke-width="10"/>',
        '    <path d="M0 -56 A56 56 0 0 1 56 0" fill="none" stroke="#c43c2a" stroke-width="10">',
        '      <animateTransform attributeName="transform" type="rotate" from="0" to="1440" dur="4s" repeatCount="indefinite"/>',
        '    </path>',
        '  </g>',
        '',
        '  <!-- stamp: appears at 60% of the loop -->',
        '  <g opacity="0" transform="rotate(-8 940 604)">',
        '    <animate attributeName="opacity" calcMode="discrete" values="0;1" keyTimes="0;0.6" dur="4s" repeatCount="indefinite"/>',
        '    <rect x="770" y="562" width="340" height="84" fill="none" stroke="#c43c2a" stroke-width="6"/>',
        '    <text x="940" y="626" ' + A + ' font-size="54" text-anchor="middle" fill="#c43c2a">STILL LOADING</text>',
        '  </g>',
        '</svg>'
      ])
    }
  ];

  global.USELESS_ADS = ads;
})(this);
