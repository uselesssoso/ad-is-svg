# FX credits

No third-party code is copied into `fx.js` or the FX CSS. Everything was written from scratch
after reading how these techniques work. Sources studied (ideas / physics only):

- Damped spring: standard physics, closed form of x'' + 2ζω x' + ω² x = ω². Concept from Motion (MIT) https://motion.dev/docs/spring and react-spring.
- FLIP animation (First, Last, Invert, Play): Paul Lewis https://aerotwist.com/blog/flip-your-animations/
- View Transitions API (studied, not used: shape-level control + file:// support needed): https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API
- Rotating conic-gradient border + @property angle (Gemini-style glow): https://duskmoon-dev.github.io/duskmoonui/docs/en/css-art/gemini-input/ and https://codepen.io/chrisquim/pen/vEyvrdW
- Mask-composite ring (border beam, as in Magic UI, MIT): https://magicui.design/docs/components/border-beam
- Text shimmer via moving gradient: https://purecss.com/text-shimmer/
- Feathered streaming edge: https://www.aicssanimations.com/directory/AI-Animations
- SVG glitch (feTurbulence + feDisplacementMap + channel offsets): MDN https://developer.mozilla.org/en-US/docs/Web/SVG/Element/feDisplacementMap
