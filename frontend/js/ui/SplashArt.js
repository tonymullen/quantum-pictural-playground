/**
 * SplashArt — the welcome card's picture and words (App.splash: core/js/ui/Splash.js), also shown in the login
 * dialog: a PQP diagram with a box, spiders, a Hadamard, an effect and a state.
 */
export const SPLASH_ART = `
<svg viewBox="0 0 220 150" width="220" height="150" aria-hidden="true">
  <g fill="none" stroke="#b0b0b0" stroke-width="2">
    <path d="M40 120 V24"/><path d="M110 120 V75"/>
    <path d="M40 120 C40 145 110 145 110 120"/>
    <path d="M160 128 V22"/><path d="M110 75 V44"/>
    <path d="M110 75 H160" stroke-width="1.6"/>
  </g>
  <!-- the app's shapes (DiagramNode): a PQP box, its left edge vertical and its right edge slanted (wider at the top) -->
  <polygon points="20,42 60,42 50,62 20,62" fill="#5b7eaa" stroke="#e0e0e0" stroke-width="1.5"/>
  <text x="38" y="57" fill="#fff" font-size="13" font-family="serif" font-style="italic" text-anchor="middle">f</text>
  <circle cx="110" cy="75" r="11" fill="#6a9955" stroke="#e0e0e0" stroke-width="1.5"/>
  <circle cx="160" cy="75" r="11" fill="#ce4a4a" stroke="#e0e0e0" stroke-width="1.5"/>
  <rect x="149" y="98" width="22" height="22" fill="#cca700" stroke="#e0e0e0" stroke-width="1.5"/>
  <text x="160" y="114" fill="#1e1e1e" font-size="12" font-weight="bold" font-family="sans-serif" text-anchor="middle">H</text>
  <!-- an effect at the top of its wire and a state at the bottom: PQP's triangles with one corner clipped -->
  <polygon points="100,44 120,44 110,24 100,37" fill="#c586c0" stroke="#e0e0e0" stroke-width="1.5"/>
  <polygon points="150,128 170,128 160,148 150,135" fill="#4fc1ff" stroke="#e0e0e0" stroke-width="1.5"/>
</svg>`;

export const SPLASH_TAGLINE = `Draw and analyze quantum processes as diagrams
        after Coecke &amp; Kissinger’s <i>Picturing Quantum Processes</i>
        and Kissinger &amp; van de Wetering’s <i>Picturing Quantum Software</i>.`;
