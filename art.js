/*
 * Case Drop - art.js
 * Inline SVG weapon silhouettes + procedural skin finishes, case emblems.
 * Builds a tiny node tree ([tag, attrs, children]) that can become real DOM
 * in the popup (toDOM) or a string in Node tests (toString). No external assets.
 */
(function (root) {
  'use strict';

  // ---------- silhouettes ----------
  // vb: [width, height]. p = painted parts (take the finish), a = accent parts
  // (finish, darkened: grips, stocks), m = bare metal parts, d = detail strokes.
  // Every part is its own closed path (evenodd, so inner rings become holes).
  const WEAPONS = {
    'AK-47': {
      vb: [240, 96],
      p: [
        'M62 33 Q66 29 80 28 L132 28 L135 31 L135 51 L62 51 Z',
        'M134 31 L174 31 Q177 34 174 38 L134 38 Z',
        'M106 51 L124 51 Q127 67 138 82 L121 89 Q110 73 106 51 Z'
      ],
      a: [
        'M64 34 L10 39 Q5 40 5 44 L5 59 Q5 63 9 63 L64 50 Z',
        'M76 51 L91 51 L87 60 L82 77 Q81 80 77 80 L70 79 Q67 78 68 74 Z',
        'M134 39 L177 39 L177 50 Q156 54 134 51 Z'
      ],
      m: [
        'M128 24 L139 24 L139 31 L128 31 Z',
        'M174 30 L185 30 L185 45 L174 45 Z',
        'M177 41 L222 41 L222 45 L177 45 Z',
        'M205 29 L209 29 L211 41 L203 41 Z',
        'M220 38 L235 38 L235 47 L220 47 Z',
        'M90 51 L106 51 L104 58 Q101 62 92 62 L89 62 Z M93 52 L101 52 L100 57 Q98 59 93 59 Z'
      ],
      d: ['M68 41 L128 41', 'M84 36 L120 34', 'M140 44 L172 44', 'M140 47 L172 47', 'M12 44 L58 39', 'M182 47 L218 47', 'M70 33 L76 33']
    },
    'M4A4': {
      vb: [240, 96],
      p: [
        'M62 30 L127 30 L127 43 L62 43 Z',
        'M64 40 L121 40 L121 52 L101 52 L97 56 L82 56 L78 52 L64 52 Z',
        'M100 52 L115 52 Q117 66 121 80 L107 83 Q103 67 100 52 Z',
        'M126 30 L180 30 L180 47 L126 47 Z'
      ],
      a: [
        'M8 34 L44 36 L44 56 L12 62 Q8 62 8 58 Z',
        'M72 52 L85 52 L81 74 Q79 78 75 77 L68 76 Q66 75 67 72 Z'
      ],
      m: [
        'M44 38 L66 38 L66 47 L44 47 Z',
        'M64 25 L127 25 L127 30 L64 30 Z',
        'M178 35 L222 35 L222 40 L178 40 Z',
        'M183 23 L188 23 L193 35 L178 35 Z',
        'M220 33 L235 33 L235 42 L220 42 Z',
        'M85 52 L101 52 L99 59 L87 59 Z M88 53 L97 53 L96 57 L89 57 Z'
      ],
      d: ['M95 33 L117 33 L117 38 L95 38 Z', 'M132 35 L176 35', 'M132 42 L176 42', 'M68 27.5 L125 27.5', 'M14 40 L40 41', 'M70 46 L96 46']
    },
    'M4A1-S': {
      vb: [244, 96],
      p: [
        'M62 30 L127 30 L127 43 L62 43 Z',
        'M64 40 L121 40 L121 52 L101 52 L97 56 L82 56 L78 52 L64 52 Z',
        'M100 52 L115 52 Q117 66 121 80 L107 83 Q103 67 100 52 Z',
        'M126 31 L168 31 L168 46 L126 46 Z',
        'M168 32 L234 32 Q240 38 234 44 L168 44 Z'
      ],
      a: [
        'M8 34 L44 36 L44 56 L12 62 Q8 62 8 58 Z',
        'M72 52 L85 52 L81 74 Q79 78 75 77 L68 76 Q66 75 67 72 Z'
      ],
      m: [
        'M44 38 L66 38 L66 47 L44 47 Z',
        'M64 25 L127 25 L127 30 L64 30 Z',
        'M85 52 L101 52 L99 59 L87 59 Z M88 53 L97 53 L96 57 L89 57 Z'
      ],
      d: ['M95 33 L117 33 L117 38 L95 38 Z', 'M131 38 L164 38', 'M176 34 L176 42', 'M224 34 L224 42', 'M68 27.5 L125 27.5', 'M14 40 L40 41']
    },
    'AWP': {
      vb: [280, 90],
      p: [
        'M100 40 L170 40 L170 57 L100 57 Z',
        'M104 22 L176 22 L176 30 L104 30 Z',
        'M90 18 L106 20 L106 32 L90 34 Z',
        'M174 20 L198 15 L198 37 L174 32 Z',
        'M170 42 L212 44 L212 54 L170 57 Z'
      ],
      a: [
        'M4 42 L60 42 L104 46 L106 60 L90 62 L80 77 L63 77 L60 66 L10 66 Q4 66 4 60 Z M40 50 L68 50 Q73 51 71 56 L67 60 L43 60 Z'
      ],
      m: [
        'M134 13 L146 13 L146 22 L134 22 Z',
        'M118 30 L125 30 L125 40 L118 40 Z',
        'M150 30 L157 30 L157 40 L150 40 Z',
        'M118 40 L123 31 L129 31 L125 40 Z',
        'M130 57 L148 57 L146 69 L132 69 Z',
        'M104 57 L124 57 L122 64 Q118 67 108 66 Z M108 58 L120 58 L119 62 L110 62 Z',
        'M212 45 L262 46 L262 52 L212 53 Z',
        'M260 43 L277 43 L277 55 L260 55 Z'
      ],
      d: ['M110 26 L170 26', 'M104 48 L166 48', 'M176 49 L208 49', 'M266 43 L266 55', 'M271 43 L271 55', 'M12 52 L36 52']
    },
    'SSG 08': {
      vb: [270, 90],
      p: [
        'M100 40 L160 40 L160 54 L100 54 Z',
        'M104 27 L174 27 L174 33 L104 33 Z',
        'M92 24 L106 25 L106 35 L92 36 Z',
        'M172 25 L190 22 L190 38 L172 35 Z',
        'M160 42 L202 44 L202 52 L160 54 Z'
      ],
      a: [
        'M4 44 L40 40 L102 42 L102 56 L86 58 L78 73 L64 73 L66 60 L40 58 L8 64 Q4 64 4 60 Z M20 47 L54 46 L54 52 L22 55 Z'
      ],
      m: [
        'M134 20 L144 20 L144 27 L134 27 Z',
        'M116 33 L122 33 L122 40 L116 40 Z',
        'M150 33 L156 33 L156 40 L150 40 Z',
        'M120 40 L126 33 L131 34 L126 41 Z',
        'M104 54 L122 54 L120 61 Q116 64 108 63 Z M108 55 L118 55 L117 59 L110 59 Z',
        'M202 45 L258 46 L258 50 L202 51 Z',
        'M256 43 L267 43 L267 53 L256 53 Z'
      ],
      d: ['M108 30 L170 30', 'M106 47 L156 47', 'M166 48 L198 48']
    },
    'Galil AR': {
      vb: [240, 96],
      p: [
        'M58 32 L133 32 L135 51 L58 51 Z',
        'M133 34 L181 34 L181 51 L133 51 Z',
        'M104 51 L122 51 Q124 63 131 77 L115 81 Q108 66 104 51 Z'
      ],
      a: [
        'M70 51 L85 51 L81 60 L77 76 Q76 79 72 79 L65 78 Q62 77 63 73 Z'
      ],
      m: [
        'M6 34 L60 36 L60 42 L16 44 L16 54 L60 47 L60 53 L10 63 Q6 63 6 59 Z',
        'M124 25 L134 25 L134 32 L124 32 Z',
        'M181 39 L222 39 L222 44 L181 44 Z',
        'M200 24 L205 24 L207 39 L198 39 Z',
        'M220 36 L234 36 L234 47 L220 47 Z',
        'M85 51 L104 51 L102 58 Q99 61 90 61 L86 61 Z M89 52 L100 52 L99 57 Q97 58 89 58 Z'
      ],
      d: ['M64 41 L126 41', 'M140 38 L176 38', 'M140 42 L176 42', 'M140 46 L176 46', 'M74 36 L110 36']
    },
    'FAMAS': {
      vb: [220, 100],
      p: [
        'M8 40 L36 38 L180 38 L185 42 L185 57 L150 59 L112 59 L104 67 L97 85 Q95 89 89 89 L82 89 L84 71 L72 61 L40 61 L10 63 Q6 61 6 57 Z',
        'M60 38 L64 24 Q66 19 74 19 L170 19 Q177 19 177 26 L177 38 L168 38 L168 28 L75 28 L70 38 Z'
      ],
      a: [
        'M42 61 L60 61 L62 82 L46 83 Z'
      ],
      m: [
        'M185 45 L207 45 L207 51 L185 51 Z',
        'M76 59 L104 59 L100 68 L80 68 Z M82 61 L98 61 L96 65 L83 65 Z',
        'M150 57 L196 66 L196 69 L150 61 Z'
      ],
      d: ['M14 50 L176 50', 'M120 44 L176 44', 'M78 24 L164 24', 'M30 44 L60 44']
    },
    'Nova': {
      vb: [240, 90],
      p: [
        'M64 32 L118 32 L120 51 L64 51 Z',
        'M140 37 L185 37 Q188 46 185 55 L140 55 Q137 46 140 37 Z'
      ],
      a: [
        'M6 40 L62 35 L66 35 L66 50 L14 61 Q6 63 6 56 Z',
        'M58 47 L76 47 L72 70 Q70 75 65 74 L56 72 Z'
      ],
      m: [
        'M118 42 L200 42 L200 51 L118 51 Z',
        'M118 34 L229 34 L229 41 L118 41 Z',
        'M76 51 L94 51 L92 58 Q89 61 80 61 L77 61 Z M80 52 L89 52 L88 57 Q86 58 80 58 Z',
        'M222 30 L226 30 L226 34 L222 34 Z'
      ],
      d: ['M146 40 L146 52', 'M152 40 L152 52', 'M158 40 L158 52', 'M164 40 L164 52', 'M170 40 L170 52', 'M176 40 L176 52', 'M70 41 L114 41', 'M12 45 L58 41']
    },
    'P90': {
      vb: [200, 100],
      p: [
        'M10 46 Q8 30 24 28 L40 28 L46 34 L160 34 L177 40 L177 58 L150 62 L139 82 Q135 88 127 88 L101 88 L95 72 L64 70 L56 80 Q50 86 42 84 L20 78 Q8 72 10 58 Z M106 50 L132 50 L128 73 L109 73 Z'
      ],
      a: [
        'M46 22 L168 22 L168 34 L46 34 Z'
      ],
      m: [
        'M108 11 L136 11 L141 22 L104 22 Z',
        'M177 44 L195 44 L195 51 L177 51 Z'
      ],
      d: ['M52 28 L162 28', 'M24 48 L96 48', 'M140 44 L172 44', 'M30 36 L44 36']
    },
    'UMP-45': {
      vb: [220, 96],
      p: [
        'M52 28 L168 28 L172 32 L172 51 L52 51 Z',
        'M100 51 L120 51 L123 87 L104 87 Z'
      ],
      a: [
        'M6 30 L54 34 L54 51 L14 58 Q6 58 6 52 Z M18 38 L44 39 L44 46 L20 50 Z',
        'M66 51 L82 51 L78 76 Q76 80 72 79 L64 78 Q61 77 62 74 Z'
      ],
      m: [
        'M60 23 L166 23 L166 28 L60 28 Z',
        'M172 36 L197 36 L197 43 L172 43 Z',
        'M82 51 L100 51 L98 58 Q95 61 86 61 L83 61 Z M86 52 L96 52 L95 57 Q93 58 86 58 Z'
      ],
      d: ['M58 40 L166 40', 'M128 33 L128 47', 'M134 33 L134 47', 'M140 33 L140 47', 'M146 33 L146 47', 'M104 60 L120 60', 'M104 70 L121 70']
    },
    'MP9': {
      vb: [200, 96],
      p: [
        'M46 30 L150 30 L155 34 L155 51 L46 51 Z',
        'M83 51 L103 51 L101 92 L83 92 Z'
      ],
      a: [
        'M6 34 L48 36 L48 42 L16 42 L14 61 L6 61 Z',
        'M102 51 L141 51 L141 57 L102 57 Z',
        'M126 57 L141 57 L139 79 L128 79 Z'
      ],
      m: [
        'M60 25 L148 25 L148 30 L60 30 Z',
        'M155 38 L178 38 L178 45 L155 45 Z'
      ],
      d: ['M52 41 L150 41', 'M86 62 L100 62', 'M86 74 L100 74', 'M108 54 L124 54']
    },
    'MAC-10': {
      vb: [150, 100],
      p: [
        'M30 32 Q30 28 36 28 L128 28 Q131 28 131 32 L131 51 L30 51 Z',
        'M58 51 L79 51 L77 95 L58 95 Z'
      ],
      a: [],
      m: [
        'M4 30 L32 30 L32 34 L10 34 L10 47 L32 47 L32 51 L4 51 Z',
        'M131 34 L147 34 L147 43 L131 43 Z',
        'M117 51 L126 51 L126 63 L117 63 Z',
        'M79 51 L100 51 L98 60 L82 60 Z M83 52 L96 52 L95 57 L84 57 Z'
      ],
      d: ['M36 40 L126 40', 'M60 62 L76 62', 'M60 76 L76 76', 'M134 34 L134 43', 'M138 34 L138 43', 'M142 34 L142 43']
    },
    'Desert Eagle': {
      vb: [150, 100],
      p: [
        'M14 22 L136 22 L141 27 L141 42 L14 42 Z',
        'M26 42 L121 42 L121 50 L60 50 Z'
      ],
      a: [
        'M18 42 L55 42 L51 52 L41 92 Q40 96 35 96 L12 96 Q7 96 8 91 Z'
      ],
      m: [
        'M55 46 L83 46 Q85 47 83 52 L77 62 Q75 65 70 65 L52 65 L54 56 Z M59 50 L77 50 L73 59 L57 59 Z',
        'M8 22 L16 22 L16 31 L5 29 Z',
        'M136 30 L143 30 L143 36 L136 36 Z'
      ],
      d: ['M70 31 L136 31', 'M20 26 L20 38', 'M24 26 L24 38', 'M28 26 L28 38', 'M32 26 L32 38', 'M44 26 L64 26 L64 31 L44 31 Z', 'M22 60 L44 60', 'M20 70 L42 70', 'M18 80 L40 80']
    },
    'USP-S': {
      vb: [200, 100],
      p: [
        'M14 28 L92 28 L95 31 L95 44 L14 44 Z',
        'M26 44 L92 44 L92 50 L56 50 Z',
        'M92 29 L188 29 Q194 36 188 43 L92 43 Z'
      ],
      a: [
        'M14 44 L47 44 L43 56 L37 90 Q36 93 32 93 L12 93 Q8 93 9 89 Z'
      ],
      m: [
        'M47 46 L71 46 Q71 52 65 58 L46 58 Z M51 49 L65 49 L61 55 L50 55 Z',
        'M8 28 L15 28 L15 35 L6 33 Z'
      ],
      d: ['M18 32 L18 41', 'M22 32 L22 41', 'M26 32 L26 41', 'M40 32 L58 32 L58 36 L40 36 Z', 'M106 31 L106 41', 'M178 31 L178 41', 'M20 64 L38 64', 'M18 76 L36 76']
    },
    'Glock-18': {
      vb: [130, 100],
      p: [
        'M10 26 L122 26 L124 29 L124 44 L10 44 Z',
        'M22 44 L120 44 L120 50 L56 50 Z'
      ],
      a: [
        'M12 44 L49 44 L45 56 L41 92 Q40 95 36 95 L14 95 Q10 95 10 91 Z'
      ],
      m: [
        'M49 46 L77 46 L75 61 L46 61 Z M53 49 L72 49 L71 58 L50 58 Z',
        'M122 33 L127 33 L127 38 L122 38 Z'
      ],
      d: ['M16 30 L16 40', 'M20 30 L20 40', 'M24 30 L24 40', 'M38 30 L60 30 L60 35 L38 35 Z', 'M60 40 L118 40', 'M18 62 L42 62', 'M16 74 L40 74', 'M15 86 L39 86']
    },
    'P250': {
      vb: [130, 100],
      p: [
        'M10 29 Q10 26 14 26 L117 26 Q122 27 122 32 L122 44 L10 44 Z',
        'M24 44 L118 44 L118 50 L58 50 Z'
      ],
      a: [
        'M13 44 L50 44 L46 55 L40 90 Q39 94 34 94 L14 94 Q9 94 10 89 Z'
      ],
      m: [
        'M50 46 Q66 46 74 48 Q76 56 66 61 L48 61 Z M54 49 L70 50 Q70 56 63 58 L52 58 Z',
        'M122 32 L126 32 L126 38 L122 38 Z',
        'M6 27 L12 27 L12 34 L4 32 Z'
      ],
      d: ['M16 30 L16 40', 'M20 30 L20 40', 'M24 30 L24 40', 'M40 30 L58 30 L58 35 L40 35 Z', 'M62 40 L118 40', 'M17 64 L41 64', 'M15 78 L38 78']
    },
    'Karambit': {
      vb: [220, 96],
      p: [
        'M98 37 Q150 25 186 40 Q207 51 211 74 Q197 56 171 53 Q141 51 102 55 Z'
      ],
      a: [
        'M26 41 L96 34 Q105 34 105 43 L103 53 Q101 59 93 59 L28 59 Z'
      ],
      m: [
        'M2 50 A15 15 0 1 0 32 50 A15 15 0 1 0 2 50 Z M9 50 A8 8 0 1 0 25 50 A8 8 0 1 0 9 50 Z',
        'M96 30 L104 30 L106 62 L98 62 Z'
      ],
      d: ['M110 45 Q150 38 188 48', 'M40 44 L40 56', 'M52 43 L52 57', 'M64 42 L64 57', 'M76 40 L76 57', 'M88 38 L88 57']
    },
    'Butterfly Knife': {
      vb: [220, 96],
      p: [
        'M100 38 L196 38 Q210 40 215 47 L200 52 Q160 57 100 55 Z'
      ],
      a: [
        'M8 38 L100 38 L101 46 L8 46 Q3 46 3 42 Q3 38 8 38 Z M16 40.5 L92 40.5 L92 43.5 L16 43.5 Z',
        'M8 47 L100 47 L101 55 L8 55 Q3 55 3 51 Q3 47 8 47 Z M16 49.5 L92 49.5 L92 52.5 L16 52.5 Z'
      ],
      m: [
        'M96 34 L104 34 L104 59 L96 59 Z',
        'M2 44 L8 44 L8 49 L2 49 Z'
      ],
      d: ['M110 43 L192 43', 'M150 38 Q175 42 214 47']
    },
    'Bayonet': {
      vb: [220, 96],
      p: [
        'M80 40 L190 40 L215 48 L190 55 L80 56 Z'
      ],
      a: [
        'M16 40 L72 40 L72 56 L16 56 Z'
      ],
      m: [
        'M4 39 L17 37 L17 59 L4 57 Z',
        'M72 31 L81 31 L81 65 L72 65 Z'
      ],
      d: ['M86 47 L186 47', 'M24 40 L24 56', 'M32 40 L32 56', 'M40 40 L40 56', 'M48 40 L48 56', 'M56 40 L56 56', 'M64 40 L64 56']
    },
    'M9 Bayonet': {
      vb: [220, 96],
      p: [
        'M80 38 L150 38 L156 34 L196 36 Q212 42 215 51 Q190 57 80 59 Z M88 44 L106 44 L106 51 L88 51 Z'
      ],
      a: [
        'M16 37 L72 39 L72 58 L16 60 Q10 59 10 54 L10 43 Q10 38 16 37 Z'
      ],
      m: [
        'M4 40 L12 38 L12 59 L4 57 Z',
        'M72 28 L81 28 L81 68 L72 68 Z',
        'M110 38 L113 35 L116 38 L119 35 L122 38 L125 35 L128 38 L131 35 L134 38 L137 35 L140 38 L143 35 L146 38 Z'
      ],
      d: ['M112 47 L196 45', 'M22 41 L22 56', 'M30 41 L30 57', 'M38 41 L38 57', 'M46 41 L46 57', 'M54 41 L54 57', 'M62 41 L62 57']
    },
    'Gloves': {
      vb: [140, 112],
      p: [
        'M40 56 L40 22 Q40 14 48 14 Q56 14 56 22 L56 56 Z',
        'M57 54 L57 15 Q57 7 65 7 Q73 7 73 15 L73 54 Z',
        'M74 55 L74 21 Q74 13 82 13 Q90 13 90 21 L90 56 Z',
        'M91 58 L91 32 Q91 25 98 25 Q105 25 105 32 L105 62 Z',
        'M50 70 L25 45 Q18 38 11 44 Q5 50 12 58 L38 86 L50 86 Z',
        'M38 50 L106 52 Q109 72 105 89 L42 89 Q35 74 38 50 Z'
      ],
      a: [
        'M41 87 L106 87 L109 107 L38 107 Z'
      ],
      m: [],
      d: ['M41 40 L55 40', 'M58 36 L72 36', 'M75 40 L89 40', 'M92 46 L104 46', 'M41 28 L55 28', 'M58 22 L72 22', 'M75 28 L89 28', 'M92 38 L104 38', 'M46 58 Q72 54 102 60', 'M50 66 Q60 74 70 66 Q80 74 90 66 Q96 72 102 66', 'M40 94 L107 94', 'M40 100 L108 100', 'M17 52 L24 46']
    }
  };

  // Map any weapon name (including ones used by v1.0 saves) to a silhouette.
  const ALIASES = {
    'SG 553': 'Galil AR', 'AUG': 'M4A4', 'M249': 'M4A4', 'Negev': 'M4A4',
    'Five-SeveN': 'P250', 'Dual Berettas': 'P250', 'CZ75-Auto': 'P250', 'P2000': 'P250', 'Tec-9': 'Glock-18',
    'XM1014': 'Nova', 'MAG-7': 'Nova', 'Sawed-Off': 'Nova',
    'MP7': 'MP9', 'MP5-SD': 'UMP-45', 'SCAR-20': 'SSG 08', 'R8 Revolver': 'Desert Eagle',
    'Flip Knife': 'Bayonet', 'Talon Knife': 'Karambit', 'Huntsman Knife': 'M9 Bayonet', 'Skeleton Knife': 'Butterfly Knife'
  };

  function weaponKey(weapon) {
    const w = String(weapon || '').replace(/^★\s*/, '');
    if (WEAPONS[w]) return w;
    if (/gloves|wraps/i.test(w)) return 'Gloves';
    if (ALIASES[w]) return ALIASES[w];
    if (/knife|bayonet|karambit|dagger/i.test(w)) return 'Bayonet';
    return 'AK-47';
  }

  // ---------- small helpers ----------
  function hash(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function rng(seed) { // mulberry32
    let a = (typeof seed === 'number' ? seed : hash(String(seed))) >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const r1 = (n) => Math.round(n * 10) / 10;
  const N = (tag, attrs, kids) => [tag, attrs || {}, kids || []];

  function shade(hex, amt) { // amt -1..1 (neg = darker)
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
    if (!m) return hex;
    const n = parseInt(m[1], 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    const t = amt < 0 ? 0 : 255, p = Math.abs(amt);
    r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b);
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }

  function gradient(id, angle, stops) {
    const a = ((angle || 0) * Math.PI) / 180;
    const x = Math.cos(a) / 2, y = Math.sin(a) / 2;
    return N('linearGradient', { id, x1: r1(0.5 - x), y1: r1(0.5 - y), x2: r1(0.5 + x), y2: r1(0.5 + y) },
      stops.map(([o, c, op]) => N('stop', { offset: o, 'stop-color': c, 'stop-opacity': op == null ? 1 : op })));
  }

  // smooth closed blob through points
  function blobPath(cx, cy, rad, rand, pts) {
    pts = pts || 7;
    const P = [];
    for (let i = 0; i < pts; i++) {
      const a = (i / pts) * Math.PI * 2;
      const rr = rad * (0.6 + rand() * 0.7);
      P.push([cx + Math.cos(a) * rr * 1.5, cy + Math.sin(a) * rr]);
    }
    let d = '';
    for (let i = 0; i < pts; i++) {
      const p = P[i], q = P[(i + 1) % pts];
      const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      d += (i === 0 ? 'M' + r1((P[pts - 1][0] + p[0]) / 2) + ' ' + r1((P[pts - 1][1] + p[1]) / 2) : '') + ' Q' + r1(p[0]) + ' ' + r1(p[1]) + ' ' + r1(mx) + ' ' + r1(my);
    }
    return d + ' Z';
  }

  // Red spider lily (higanbana): curled petals + long stamens.
  function lily(cx, cy, size, color, edge, tip, rand) {
    const kids = [];
    const rot = rand() * 360;
    for (let i = 0; i < 6; i++) {
      const a = rot + i * 60 + (rand() - 0.5) * 18;
      // stamen
      kids.push(N('path', {
        d: 'M0 0 Q' + r1(size * 0.6) + ' ' + r1(-size * 0.5) + ' ' + r1(size * 1.35) + ' ' + r1(-size * 0.25),
        transform: 'rotate(' + r1(a + 20) + ')', fill: 'none', stroke: color, 'stroke-width': r1(Math.max(0.5, size * 0.05)), 'stroke-linecap': 'round'
      }));
      kids.push(N('circle', { cx: r1(size * 1.35), cy: r1(-size * 0.25), r: r1(Math.max(0.6, size * 0.07)), fill: tip, transform: 'rotate(' + r1(a + 20) + ')' }));
      // recurved petal
      kids.push(N('path', {
        d: 'M0 0 Q' + r1(size * 0.45) + ' ' + r1(-size * 0.22) + ' ' + r1(size * 0.85) + ' ' + r1(-size * 0.05) +
          ' Q' + r1(size * 0.95) + ' ' + r1(size * 0.2) + ' ' + r1(size * 0.7) + ' ' + r1(size * 0.18) +
          ' Q' + r1(size * 0.4) + ' ' + r1(size * 0.14) + ' 0 0 Z',
        transform: 'rotate(' + r1(a) + ')', fill: color, stroke: edge, 'stroke-width': r1(Math.max(0.3, size * 0.03))
      }));
    }
    kids.push(N('circle', { cx: 0, cy: 0, r: r1(size * 0.14), fill: edge }));
    return N('g', { transform: 'translate(' + r1(cx) + ' ' + r1(cy) + ')' }, kids);
  }

  // ---------- finish pattern generators ----------
  // ctx: { w, h, rand, f (finish), id(prefix) } -> { defs: [], body: [] }
  const PATTERNS = {
    camo(c) {
      const [c1, c2, c3] = c.f.colors;
      const body = [N('rect', { x: 0, y: 0, width: c.w, height: c.h, fill: c1 })];
      const layers = [[c2, 18], [c3, 14], [c.f.accent || shade(c2, 0.25), 8]];
      if (c.f.pixel) {
        const s = 5 * (c.f.scale || 1);
        layers.forEach(([col, n]) => {
          let d = '';
          for (let i = 0; i < n * 2; i++) {
            const x0 = Math.floor((c.rand() * c.w) / s) * s, y0 = Math.floor((c.rand() * c.h) / s) * s;
            const bw = 1 + Math.floor(c.rand() * 4), bh = 1 + Math.floor(c.rand() * 3);
            d += 'M' + x0 + ' ' + y0 + 'h' + bw * s + 'v' + bh * s + 'h' + -bw * s + 'Z';
          }
          body.push(N('path', { d, fill: col }));
        });
      } else {
        layers.forEach(([col, n]) => {
          let d = '';
          for (let i = 0; i < n; i++) d += blobPath(c.rand() * c.w, c.rand() * c.h, (7 + c.rand() * 9) * (c.f.scale || 1), c.rand) + ' ';
          body.push(N('path', { d, fill: col }));
        });
      }
      return { defs: [], body };
    },

    hex(c) {
      const [c1, c2, c3] = c.f.colors;
      const g = c.id + 'hx';
      const s = 6.5 * (c.f.scale || 1);
      const hw = Math.sqrt(3) * s;
      let stroke = '', fill = '', glow = '';
      for (let row = -1, y = 0; y < c.h + s * 2; row++, y = row * s * 1.5) {
        for (let x = (row % 2 ? hw / 2 : 0) - hw; x < c.w + hw; x += hw) {
          let d = '';
          for (let k = 0; k < 6; k++) {
            const a = (Math.PI / 3) * k + Math.PI / 6;
            d += (k ? 'L' : 'M') + r1(x + Math.cos(a) * s * 0.92) + ' ' + r1(y + Math.sin(a) * s * 0.92);
          }
          d += 'Z';
          stroke += d;
          const rr = c.rand();
          if (rr < 0.16) fill += d; else if (rr < 0.22) glow += d;
        }
      }
      return {
        defs: [gradient(g, 25 + (c.f.angle || 0), [[0, c1], [1, shade(c1, 0.12)]])],
        body: [
          N('rect', { x: 0, y: 0, width: c.w, height: c.h, fill: 'url(#' + g + ')' }),
          N('path', { d: fill, fill: c2, opacity: 0.55 }),
          N('path', { d: glow, fill: c3, opacity: 0.75 }),
          N('path', { d: stroke, fill: 'none', stroke: c3, 'stroke-width': 0.8, opacity: 0.6 }),
          N('path', { d: stroke, fill: 'none', stroke: c2, 'stroke-width': 0.35, opacity: 0.9 })
        ]
      };
    },

    marble(c) {
      const [c1, c2, c3] = c.f.colors;
      const g = c.id + 'mb';
      const body = [N('rect', { x: 0, y: 0, width: c.w, height: c.h, fill: 'url(#' + g + ')' })];
      for (let i = 0; i < 9; i++) {
        let y = c.rand() * c.h;
        let d = 'M-10 ' + r1(y);
        for (let x = 0; x <= c.w + 30; x += 30) {
          y += (c.rand() - 0.5) * 30;
          d += ' Q' + r1(x - 15) + ' ' + r1(y + (c.rand() - 0.5) * 40) + ' ' + r1(x) + ' ' + r1(y);
        }
        body.push(N('path', { d, fill: 'none', stroke: i % 2 ? c3 : c1, 'stroke-width': r1(1 + c.rand() * 6), opacity: r1(0.12 + c.rand() * 0.25), 'stroke-linecap': 'round' }));
      }
      return {
        defs: [gradient(g, 20 + (c.f.angle || 0), [[0, c1], [0.45, c2], [0.75, c3], [1, shade(c3, -0.3)]])],
        body
      };
    },

    tiger(c) {
      const [c1, c2, c3] = c.f.colors;
      const body = [N('rect', { x: 0, y: 0, width: c.w, height: c.h, fill: c1 })];
      const n = Math.round(16 / (c.f.scale || 1));
      let d = '', e = '';
      for (let i = 0; i < n; i++) {
        const x = (i / n) * c.w + c.rand() * 8;
        const top = -5 + c.rand() * c.h * 0.4, bot = c.h * (0.55 + c.rand() * 0.5);
        const wv = 3 + c.rand() * 5, lean = (c.rand() - 0.5) * 18;
        const mid = (top + bot) / 2;
        const path = 'M' + r1(x) + ' ' + r1(top) +
          ' Q' + r1(x + wv * 2 + lean / 2) + ' ' + r1(mid) + ' ' + r1(x + lean) + ' ' + r1(bot) +
          ' Q' + r1(x - wv + lean / 2) + ' ' + r1(mid) + ' ' + r1(x) + ' ' + r1(top) + 'Z';
        if (i % 3 === 2) e += path; else d += path;
      }
      body.push(N('path', { d, fill: c2 }));
      body.push(N('path', { d: e, fill: c3 }));
      body.push(N('path', { d, fill: 'none', stroke: c3, 'stroke-width': 0.6, opacity: 0.6 }));
      return { defs: [], body };
    },

    damascus(c) {
      const [c1, c2, c3] = c.f.colors;
      const body = [N('rect', { x: 0, y: 0, width: c.w, height: c.h, fill: c1 })];
      const step = 2.6 * (c.f.scale || 1);
      let d2 = '', d3 = '';
      const ph = c.rand() * 6, amp = 4 + c.rand() * 4, fr = 0.03 + c.rand() * 0.03;
      for (let y0 = -10, i = 0; y0 < c.h + 10; y0 += step, i++) {
        let d = '';
        for (let x = -5; x <= c.w + 5; x += 6) {
          const y = y0 + Math.sin(x * fr + ph + y0 * 0.08) * amp + Math.sin(x * fr * 2.7 + y0 * 0.2) * amp * 0.45;
          d += (x === -5 ? 'M' : 'L') + r1(x) + ' ' + r1(y);
        }
        if (i % 2) d2 += d; else d3 += d;
      }
      body.push(N('path', { d: d2, fill: 'none', stroke: c2, 'stroke-width': r1(step * 0.55), opacity: 0.85 }));
      body.push(N('path', { d: d3, fill: 'none', stroke: c3, 'stroke-width': r1(step * 0.22), opacity: 0.55 }));
      if (c.f.accent) body.push(N('circle', { cx: r1(c.w * (0.3 + c.rand() * 0.4)), cy: r1(c.h / 2), r: r1(c.h * 0.18), fill: c.f.accent, opacity: 0.18 }));
      return { defs: [], body };
    },

    web(c) {
      const [c1, c2, c3] = c.f.colors;
      const g = c.id + 'wb';
      const body = [N('rect', { x: 0, y: 0, width: c.w, height: c.h, fill: 'url(#' + g + ')' })];
      const centers = [[c.w * (0.2 + c.rand() * 0.15), c.h * (0.35 + c.rand() * 0.3)], [c.w * (0.65 + c.rand() * 0.2), c.h * (0.3 + c.rand() * 0.4)]];
      let d = '';
      centers.forEach(([cx, cy]) => {
        const spokes = 11;
        const angs = [];
        for (let i = 0; i < spokes; i++) angs.push((i / spokes) * Math.PI * 2 + c.rand() * 0.25);
        angs.forEach((a) => { d += 'M' + r1(cx) + ' ' + r1(cy) + 'L' + r1(cx + Math.cos(a) * 200) + ' ' + r1(cy + Math.sin(a) * 200); });
        for (let rad = 6; rad < 130; rad += 7 + rad * 0.18) {
          for (let i = 0; i < spokes; i++) {
            const a = angs[i], b = angs[(i + 1) % spokes];
            const am = (a + b + (i === spokes - 1 ? Math.PI * 2 : 0)) / 2;
            const p1 = [cx + Math.cos(a) * rad, cy + Math.sin(a) * rad], p2 = [cx + Math.cos(b) * rad, cy + Math.sin(b) * rad];
            const sag = rad * 0.72;
            d += 'M' + r1(p1[0]) + ' ' + r1(p1[1]) + 'Q' + r1(cx + Math.cos(am) * sag) + ' ' + r1(cy + Math.sin(am) * sag) + ' ' + r1(p2[0]) + ' ' + r1(p2[1]);
          }
        }
      });
      body.push(N('path', { d, fill: 'none', stroke: shade(c1, -0.5), 'stroke-width': 0.9, opacity: 0.9 }));
      body.push(N('path', { d, fill: 'none', stroke: c3, 'stroke-width': 0.3, opacity: 0.35, transform: 'translate(0.5 0.5)' }));
      if (c.f.lilies) {
        const n = Math.max(3, Math.round(c.w / 48));
        for (let i = 0; i < n; i++) {
          const x = ((i + 0.5) / n) * c.w + (c.rand() - 0.5) * 14;
          body.push(lily(x, c.h * (0.3 + c.rand() * 0.35), 13 + c.rand() * 7, c3, shade(c1, -0.4), c.f.accent || '#ffd6dc', c.rand));
        }
      }
      return {
        defs: [N('radialGradient', { id: g, cx: 0.5, cy: 0.45, r: 0.75 }, [
          N('stop', { offset: 0, 'stop-color': shade(c2, 0.15) }), N('stop', { offset: 0.6, 'stop-color': c2 }), N('stop', { offset: 1, 'stop-color': c1 })])],
        body
      };
    },

    circuit(c) {
      const [c1, c2, c3] = c.f.colors;
      const g = c.id + 'ci';
      const body = [N('rect', { x: 0, y: 0, width: c.w, height: c.h, fill: 'url(#' + g + ')' })];
      const s = 6 * (c.f.scale || 1);
      let d = '', pads = '', d2 = '';
      const n = Math.round((c.w * c.h) / (s * s * 9));
      for (let i = 0; i < n; i++) {
        let x = Math.round((c.rand() * c.w) / s) * s, y = Math.round((c.rand() * c.h) / s) * s;
        let p = 'M' + x + ' ' + y;
        pads += 'M' + (x + 1.6) + ' ' + y + 'A1.6 1.6 0 1 0 ' + (x - 1.6) + ' ' + y + 'A1.6 1.6 0 1 0 ' + (x + 1.6) + ' ' + y + 'Z';
        const segs = 2 + Math.floor(c.rand() * 3);
        let dir = c.rand() < 0.5 ? 1 : -1;
        for (let k = 0; k < segs; k++) {
          const len = (1 + Math.floor(c.rand() * 4)) * s;
          if (k % 2 === 0) x += len * dir; else { const dy = (c.rand() < 0.5 ? -1 : 1) * len * 0.6; x += Math.abs(dy) * dir; y += dy; }
          p += 'L' + r1(x) + ' ' + r1(y);
        }
        pads += 'M' + (x + 1.3) + ' ' + y + 'A1.3 1.3 0 1 0 ' + (x - 1.3) + ' ' + y + 'A1.3 1.3 0 1 0 ' + (x + 1.3) + ' ' + y + 'Z';
        if (i % 4 === 3) d2 += p; else d += p;
      }
      body.push(N('path', { d, fill: 'none', stroke: c3, 'stroke-width': 3, opacity: 0.18, 'stroke-linejoin': 'round' }));
      body.push(N('path', { d, fill: 'none', stroke: c3, 'stroke-width': 0.9, 'stroke-linejoin': 'round' }));
      body.push(N('path', { d: d2, fill: 'none', stroke: c.f.accent || shade(c3, -0.35), 'stroke-width': 0.8, opacity: 0.9 }));
      body.push(N('path', { d: pads, fill: c3 }));
      for (let i = 0; i < 3; i++) {
        const x = c.rand() * c.w, y = c.rand() * c.h;
        body.push(N('rect', { x: r1(x), y: r1(y), width: r1(s * 2.5), height: r1(s * 1.6), rx: 1, fill: shade(c1, -0.3), stroke: c3, 'stroke-width': 0.6 }));
      }
      return { defs: [gradient(g, 90, [[0, c2], [1, c1]])], body };
    },

    carbon(c) {
      const [c1, c2, c3] = c.f.colors;
      const p = c.id + 'cb', g = c.id + 'cbg';
      const s = 3 * (c.f.scale || 1);
      return {
        defs: [
          gradient(g, 90, [[0, shade(c2, 0.18)], [1, shade(c2, -0.25)]]),
          N('pattern', { id: p, width: r1(s * 2), height: r1(s * 2), patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(' + (45 + (c.f.angle || 0)) + ')' }, [
            N('rect', { x: 0, y: 0, width: r1(s * 2), height: r1(s * 2), fill: c1 }),
            N('rect', { x: 0, y: 0, width: r1(s), height: r1(s), fill: 'url(#' + g + ')' }),
            N('rect', { x: r1(s), y: r1(s), width: r1(s), height: r1(s), fill: 'url(#' + g + ')' })
          ])
        ],
        body: [
          N('rect', { x: 0, y: 0, width: c.w, height: c.h, fill: 'url(#' + p + ')' }),
          N('path', { d: 'M0 ' + r1(c.h * 0.62) + ' L' + c.w + ' ' + r1(c.h * 0.48), stroke: c3, 'stroke-width': 1.6, opacity: 0.85 }),
          N('path', { d: 'M0 ' + r1(c.h * 0.67) + ' L' + c.w + ' ' + r1(c.h * 0.53), stroke: c3, 'stroke-width': 0.5, opacity: 0.6 })
        ]
      };
    },

    fade(c) {
      const [c1, c2, c3] = c.f.colors;
      const g = c.id + 'fd';
      return {
        defs: [gradient(g, c.f.angle || 0, [[0, c1], [0.5, c2], [1, c3]])],
        body: [
          N('rect', { x: 0, y: 0, width: c.w, height: c.h, fill: 'url(#' + g + ')' }),
          N('ellipse', { cx: r1(c.w * 0.35), cy: r1(c.h * 0.3), rx: r1(c.w * 0.4), ry: r1(c.h * 0.18), fill: '#fff', opacity: 0.08 })
        ]
      };
    },

    lily(c) {
      const [c1, c2, c3] = c.f.colors;
      const g = c.id + 'ly';
      const body = [N('rect', { x: 0, y: 0, width: c.w, height: c.h, fill: 'url(#' + g + ')' })];
      // stems
      let stems = '';
      const n = Math.max(5, Math.round(c.w / (26 * (c.f.scale || 1))));
      const heads = [];
      for (let i = 0; i < n; i++) {
        const x = ((i + 0.5) / n) * c.w + (c.rand() - 0.5) * 16, y = c.h * (0.28 + c.rand() * 0.4);
        stems += 'M' + r1(x) + ' ' + r1(y) + ' Q' + r1(x + (c.rand() - 0.5) * 20) + ' ' + r1(y + 30) + ' ' + r1(x + (c.rand() - 0.5) * 10) + ' ' + r1(c.h + 5);
        heads.push([x, y]);
      }
      body.push(N('path', { d: stems, fill: 'none', stroke: shade(c2, 0.15), 'stroke-width': 1.2, opacity: 0.8 }));
      heads.forEach(([x, y]) => body.push(lily(x, y, (8 + c.rand() * 6) * (c.f.scale || 1), c3, shade(c1, -0.3), c.f.accent || shade(c3, 0.5), c.rand)));
      // drifting petals
      let pd = '';
      for (let i = 0; i < 14; i++) {
        const x = c.rand() * c.w, y = c.rand() * c.h, a = c.rand() * 6;
        pd += 'M' + r1(x) + ' ' + r1(y) + 'q' + r1(Math.cos(a) * 4) + ' ' + r1(Math.sin(a) * 4 - 2) + ' ' + r1(Math.cos(a) * 7) + ' ' + r1(Math.sin(a) * 7) + 'q' + r1(-Math.cos(a) * 3) + ' ' + r1(-Math.sin(a) * 3 + 2) + ' ' + r1(-Math.cos(a) * 7) + ' ' + r1(-Math.sin(a) * 7) + 'Z';
      }
      body.push(N('path', { d: pd, fill: c3, opacity: 0.7 }));
      return { defs: [gradient(g, 90, [[0, c2], [1, c1]])], body };
    },

    grid(c) {
      const [c1, c2, c3] = c.f.colors;
      const g = c.id + 'gd', sg = c.id + 'gs';
      const hz = c.h * 0.42, vx = c.w * (0.4 + c.rand() * 0.2);
      const body = [N('rect', { x: 0, y: 0, width: c.w, height: c.h, fill: 'url(#' + g + ')' })];
      // sun
      const sr = c.h * 0.32;
      body.push(N('circle', { cx: r1(vx), cy: r1(hz), r: r1(sr), fill: 'url(#' + sg + ')' }));
      let bars = '';
      for (let k = 1; k < 5; k++) { const y = hz - sr * 0.12 * k * 1.6; bars += 'M' + r1(vx - sr) + ' ' + r1(y) + 'h' + r1(sr * 2) + 'v' + r1(0.6 + k * 0.5) + 'h' + r1(-sr * 2) + 'Z'; }
      body.push(N('path', { d: bars, fill: c1 }));
      body.push(N('rect', { x: 0, y: r1(hz), width: c.w, height: r1(c.h - hz), fill: c1 }));
      let d = '';
      for (let i = 0, y = hz; y < c.h + 5; i++, y = hz + Math.pow(i, 1.6) * 2.2 * (c.f.scale || 1)) d += 'M0 ' + r1(y) + 'L' + c.w + ' ' + r1(y);
      for (let x = -c.w; x <= c.w * 2; x += 14 * (c.f.scale || 1)) d += 'M' + r1(vx) + ' ' + r1(hz) + 'L' + r1(x) + ' ' + r1(c.h + 5);
      body.push(N('path', { d, fill: 'none', stroke: c2, 'stroke-width': 2.4, opacity: 0.25 }));
      body.push(N('path', { d, fill: 'none', stroke: c2, 'stroke-width': 0.7 }));
      body.push(N('path', { d: 'M0 ' + r1(hz) + 'L' + c.w + ' ' + r1(hz), stroke: c3, 'stroke-width': 1.2 }));
      return {
        defs: [
          gradient(g, 90, [[0, shade(c1, 0.12)], [0.42, shade(c2, -0.55)], [1, c1]]),
          gradient(sg, 90, [[0, c3], [1, c2]])
        ],
        body
      };
    },

    glitch(c) {
      const [c1, c2, c3] = c.f.colors;
      const body = [N('rect', { x: 0, y: 0, width: c.w, height: c.h, fill: c1 })];
      let a = '', b = '', w = '';
      const n = Math.round(46 / (c.f.scale || 1));
      for (let i = 0; i < n; i++) {
        const y = c.rand() * c.h, hgt = 0.8 + c.rand() * 4 * (c.f.scale || 1), x = c.rand() * c.w, len = 10 + c.rand() * 70;
        const p = 'M' + r1(x) + ' ' + r1(y) + 'h' + r1(len) + 'v' + r1(hgt) + 'h' + r1(-len) + 'Z';
        const pick = c.rand();
        if (pick < 0.45) a += p; else if (pick < 0.85) b += p; else w += p;
      }
      for (let i = 0; i < 26; i++) {
        const s = 2 + Math.floor(c.rand() * 3);
        const p = 'M' + r1(c.rand() * c.w) + ' ' + r1(c.rand() * c.h) + 'h' + s + 'v' + s + 'h' + -s + 'Z';
        if (i % 2) a += p; else b += p;
      }
      body.push(N('path', { d: a, fill: c2, opacity: 0.9 }));
      body.push(N('path', { d: b, fill: c3, opacity: 0.85 }));
      body.push(N('path', { d: a, fill: c3, opacity: 0.35, transform: 'translate(2 0.6)' }));
      body.push(N('path', { d: w, fill: '#ffffff', opacity: 0.6 }));
      let scan = '';
      for (let y = 0; y < c.h; y += 2) scan += 'M0 ' + y + 'h' + c.w;
      body.push(N('path', { d: scan, stroke: '#000', 'stroke-width': 0.5, opacity: 0.25 }));
      return { defs: [], body };
    },

    ink(c) {
      const [c1, c2, c3] = c.f.colors;
      const body = [N('rect', { x: 0, y: 0, width: c.w, height: c.h, fill: c1 })];
      const ang = ((c.f.angle || 0) * Math.PI) / 180;
      for (let i = 0; i < 9; i++) {
        const cx = c.rand() * c.w, cy = c.rand() * c.h;
        const len = 30 + c.rand() * 70, wid = 3 + c.rand() * 9;
        const a = ang + (c.rand() - 0.5) * 0.9;
        const dx = Math.cos(a) * len / 2, dy = Math.sin(a) * len / 2, nx = -Math.sin(a) * wid, ny = Math.cos(a) * wid;
        const d = 'M' + r1(cx - dx) + ' ' + r1(cy - dy) +
          ' Q' + r1(cx + nx) + ' ' + r1(cy + ny) + ' ' + r1(cx + dx) + ' ' + r1(cy + dy) +
          ' Q' + r1(cx - nx * 0.3) + ' ' + r1(cy - ny * 0.3) + ' ' + r1(cx - dx) + ' ' + r1(cy - dy) + 'Z';
        body.push(N('path', { d, fill: i % 3 === 2 ? c3 : c2, opacity: r1(0.35 + c.rand() * 0.55) }));
      }
      let sp = '';
      for (let i = 0; i < 30; i++) { const x = c.rand() * c.w, y = c.rand() * c.h, r = 0.4 + c.rand() * 1.6; sp += 'M' + r1(x + r) + ' ' + r1(y) + 'A' + r1(r) + ' ' + r1(r) + ' 0 1 0 ' + r1(x - r) + ' ' + r1(y) + 'A' + r1(r) + ' ' + r1(r) + ' 0 1 0 ' + r1(x + r) + ' ' + r1(y) + 'Z'; }
      body.push(N('path', { d: sp, fill: c2, opacity: 0.8 }));
      return { defs: [], body };
    },

    waves(c) {
      const [c1, c2, c3] = c.f.colors;
      const g = c.id + 'wv';
      const body = [N('rect', { x: 0, y: 0, width: c.w, height: c.h, fill: 'url(#' + g + ')' })];
      const s = 9 * (c.f.scale || 1);
      let d = '';
      for (let row = 0, y = -s; y < c.h + s * 2; row++, y += s * 0.55) {
        for (let x = (row % 2 ? s : 0) - s; x < c.w + s * 2; x += s * 2) {
          for (let k = 3; k >= 1; k--) {
            const rr = (s * k) / 3;
            d += 'M' + r1(x - rr) + ' ' + r1(y) + 'A' + r1(rr) + ' ' + r1(rr) + ' 0 0 1 ' + r1(x + rr) + ' ' + r1(y);
          }
        }
      }
      body.push(N('path', { d, fill: 'none', stroke: c3, 'stroke-width': 0.6, opacity: 0.55 }));
      if (c.f.accent) {
        for (let i = 0; i < 4; i++) {
          const x = c.rand() * c.w, y = c.rand() * c.h, a = c.rand() * 360;
          body.push(N('g', { transform: 'translate(' + r1(x) + ' ' + r1(y) + ') rotate(' + r1(a) + ')' }, [
            N('ellipse', { cx: 0, cy: 0, rx: 7, ry: 3, fill: c.f.accent }),
            N('path', { d: 'M-6 0 L-12 -3.5 L-11 0 L-12 3.5 Z', fill: c.f.accent }),
            N('circle', { cx: 1, cy: -1, r: 1.4, fill: '#fff', opacity: 0.85 })
          ]));
        }
      }
      return { defs: [gradient(g, 90, [[0, c2], [1, c1]])], body };
    },

    stripes(c) {
      const [c1, c2, c3] = c.f.colors;
      const body = [N('rect', { x: 0, y: 0, width: c.w, height: c.h, fill: c1 })];
      const kids = [];
      const s = 10 * (c.f.scale || 1);
      const span = Math.hypot(c.w, c.h);
      for (let x = -span, i = 0; x < span * 1.5; i++) {
        const bw = s * (0.4 + c.rand() * 1.2);
        const col = i % 3 === 0 ? c2 : i % 3 === 1 ? c1 : c3;
        if (col !== c1) kids.push(N('rect', { x: r1(x), y: r1(-span), width: r1(bw), height: r1(span * 3), fill: col, opacity: col === c3 ? 0.9 : 1 }));
        x += bw + s * 0.3;
      }
      body.push(N('g', { transform: 'rotate(' + (c.f.angle || 0) + ' ' + r1(c.w / 2) + ' ' + r1(c.h / 2) + ')' }, kids));
      return { defs: [], body };
    },

    vortex(c) {
      const [c1, c2, c3] = c.f.colors;
      const g = c.id + 'vx';
      const cx = c.w * (0.42 + c.rand() * 0.16), cy = c.h * 0.5;
      const body = [N('rect', { x: 0, y: 0, width: c.w, height: c.h, fill: 'url(#' + g + ')' })];
      for (let arm = 0; arm < 6; arm++) {
        let d = '';
        const off = (arm / 6) * Math.PI * 2;
        for (let t = 0; t < 7; t += 0.15) {
          const rr = 4 * Math.exp(t * 0.42);
          const x = cx + Math.cos(t + off) * rr * 1.5, y = cy + Math.sin(t + off) * rr * 0.75;
          d += (t === 0 ? 'M' : 'L') + r1(x) + ' ' + r1(y);
        }
        body.push(N('path', { d, fill: 'none', stroke: arm % 2 ? c3 : c2, 'stroke-width': arm % 2 ? 0.8 : 2.2, opacity: arm % 2 ? 0.7 : 0.85, 'stroke-linecap': 'round' }));
      }
      body.push(N('ellipse', { cx: r1(cx), cy: r1(cy), rx: r1(c.h * 0.38), ry: r1(c.h * 0.11), fill: 'none', stroke: c3, 'stroke-width': 1.4, opacity: 0.9 }));
      body.push(N('circle', { cx: r1(cx), cy: r1(cy), r: r1(c.h * 0.1), fill: '#000' }));
      return {
        defs: [N('radialGradient', { id: g, cx: r1(cx / c.w), cy: 0.5, r: 0.7 }, [
          N('stop', { offset: 0, 'stop-color': '#000' }), N('stop', { offset: 0.12, 'stop-color': shade(c2, -0.2) }),
          N('stop', { offset: 0.35, 'stop-color': c1 }), N('stop', { offset: 1, 'stop-color': shade(c3, -0.55) })])],
        body
      };
    }
  };

  // ---------- item renderer ----------
  let uidCounter = 0;

  // item: { weapon, name, caseId?, uid? }, opts: { finish, float (null = no wear), seed, simple }
  function render(item, opts) {
    opts = opts || {};
    const key = weaponKey(item.weapon);
    const W = WEAPONS[key];
    const [w, h] = W.vb;
    const id = 'cda' + (++uidCounter).toString(36) + '_';
    const finish = opts.finish || { pattern: 'fade', colors: ['#9aa0aa', '#555b66', '#22262c'] };
    const gen = PATTERNS[finish.pattern] || PATTERNS.fade;
    const seedBase = (item.weapon || '') + '|' + (item.name || '');
    const pat = gen({ w, h, rand: rng(opts.seed != null ? seedBase + '#' + opts.seed : seedBase), f: finish, id });

    const all = W.p.concat(W.a, W.m);
    const paint = W.p.concat(W.a);
    const pathAttrs = { 'fill-rule': 'evenodd', 'clip-rule': 'evenodd' };
    const pp = (d, extra) => N('path', Object.assign({ d }, pathAttrs, extra || {}));

    const defs = [];
    defs.push(N('clipPath', { id: id + 'cp' }, paint.map((d) => pp(d))));
    if (W.a.length) defs.push(N('clipPath', { id: id + 'ca' }, W.a.map((d) => pp(d))));
    defs.push(N('clipPath', { id: id + 'call' }, all.map((d) => pp(d))));
    defs.push(N('g', { id: id + 'fin' }, pat.body));
    defs.push(...pat.defs);
    defs.push(gradient(id + 'met', 90, [[0, '#6b717b'], [0.35, '#3a3e45'], [1, '#121417']]));
    defs.push(gradient(id + 'hl', 90, [[0, '#ffffff', 0.38], [0.3, '#ffffff', 0.06], [0.55, '#000000', 0], [1, '#000000', 0.45]]));

    const kids = [N('defs', {}, defs)];
    // faint outer rim so dark finishes still read against dark cards
    kids.push(N('g', { fill: 'none', stroke: '#ffffff', 'stroke-width': 1.8, opacity: 0.16 }, all.map((d) => pp(d))));
    // drop shadow
    kids.push(N('g', { transform: 'translate(1.6 2.6)', opacity: 0.55 }, all.map((d) => pp(d, { fill: '#000' }))));
    // metal
    kids.push(N('g', {}, W.m.map((d) => pp(d, { fill: 'url(#' + id + 'met)' }))));
    // finish
    kids.push(N('g', { 'clip-path': 'url(#' + id + 'cp)' }, [N('use', { href: '#' + id + 'fin' })]));
    if (W.a.length) kids.push(N('g', { 'clip-path': 'url(#' + id + 'ca)' }, [N('rect', { x: 0, y: 0, width: w, height: h, fill: '#000', opacity: 0.38 })]));

    // wear: paint chips revealing metal, grime, scratches. Grows with float.
    const fl = typeof opts.float === 'number' ? Math.max(0, Math.min(1, opts.float)) : null;
    let wearInfo = { chips: 0, scratches: 0 };
    if (fl != null && !opts.simple) {
      const wr = rng(seedBase + '|wear|' + (opts.seed != null ? opts.seed : ''));
      const sev = Math.pow(fl, 0.75); // 0..1
      const wearKids = [];
      if (fl > 0.03) {
        const fid = id + 'wf', gid = id + 'wg';
        // noise threshold: lower threshold = more coverage as float rises
        const tChip = 0.86 - 0.34 * sev, tGrime = 0.8 - 0.3 * sev;
        const icp = -14 * 1.2 * tChip, igr = -5 * tGrime;
        defs.push(N('filter', { id: fid, x: 0, y: 0, width: w, height: h, filterUnits: 'userSpaceOnUse' }, [
          N('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.09 0.14', numOctaves: 3, seed: Math.floor(wr() * 999), result: 'n' }),
          N('feColorMatrix', { in: 'n', type: 'matrix', values: '0 0 0 0 0.40  0 0 0 0 0.42  0 0 0 0 0.46  1.2 0 0 0 0', result: 'c' }),
          N('feComponentTransfer', { in: 'c' }, [N('feFuncA', { type: 'linear', slope: 14, intercept: r1(icp) })])
        ]));
        defs.push(N('filter', { id: gid, x: 0, y: 0, width: w, height: h, filterUnits: 'userSpaceOnUse' }, [
          N('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.035 0.05', numOctaves: 4, seed: Math.floor(wr() * 999), result: 'n' }),
          N('feColorMatrix', { in: 'n', type: 'matrix', values: '0 0 0 0 0.09  0 0 0 0 0.07  0 0 0 0 0.05  1 0 0 0 0', result: 'c' }),
          N('feComponentTransfer', { in: 'c' }, [N('feFuncA', { type: 'linear', slope: 5, intercept: r1(igr) })])
        ]));
        wearKids.push(N('rect', { x: 0, y: 0, width: w, height: h, filter: 'url(#' + gid + ')', opacity: r1(0.25 + 0.5 * sev) }));
        wearKids.push(N('rect', { x: 0, y: 0, width: w, height: h, filter: 'url(#' + fid + ')', opacity: 0.95 }));
        wearInfo.chips = 1;
      }
      const ns = Math.round(fl * 40);
      let sd = '';
      for (let i = 0; i < ns; i++) {
        const x = wr() * w, y = wr() * h, len = 3 + wr() * 14, a = (wr() - 0.5) * 1.2;
        sd += 'M' + r1(x) + ' ' + r1(y) + 'l' + r1(Math.cos(a) * len) + ' ' + r1(Math.sin(a) * len);
      }
      if (sd) wearKids.push(N('path', { d: sd, stroke: '#d9dde3', 'stroke-width': 0.45, opacity: r1(0.35 + 0.4 * sev), 'stroke-linecap': 'round' }));
      wearInfo.scratches = ns;
      if (wearKids.length) kids.push(N('g', { 'clip-path': 'url(#' + id + 'cp)' }, wearKids));
    }

    // shading + gloss over everything
    kids.push(N('g', { 'clip-path': 'url(#' + id + 'call)' }, [
      N('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#' + id + 'hl)' }),
      N('path', { d: 'M0 ' + r1(h * 0.36) + ' L' + w + ' ' + r1(h * 0.3), stroke: '#fff', 'stroke-width': 1.2, opacity: fl != null && fl < 0.07 ? 0.35 : 0.18 })
    ]));
    // panel details + outline
    kids.push(N('path', { d: W.d.join(' '), fill: 'none', stroke: '#fff', 'stroke-width': 0.5, opacity: 0.16, transform: 'translate(0.5 0.6)' }));
    kids.push(N('path', { d: W.d.join(' '), fill: 'none', stroke: '#000', 'stroke-width': 0.8, opacity: 0.55, 'stroke-linecap': 'round' }));
    kids.push(N('g', { fill: 'none', stroke: '#000', 'stroke-width': 0.9, opacity: 0.7 }, all.map((d) => pp(d))));

    const svg = N('svg', { xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 ' + w + ' ' + h, preserveAspectRatio: 'xMidYMid meet', class: 'art-svg', 'aria-hidden': 'true' }, kids);
    svg.meta = { key, pattern: finish.pattern, wear: wearInfo };
    return svg;
  }

  // ---------- case emblems ----------
  function emblem(kind, color, accent) {
    const kids = [];
    if (kind === 'lily') {
      kids.push(N('circle', { cx: 50, cy: 50, r: 44, fill: '#0b0204', stroke: color, 'stroke-width': 3 }));
      kids.push(N('circle', { cx: 50, cy: 50, r: 38, fill: 'none', stroke: accent, 'stroke-width': 0.8, opacity: 0.6 }));
      kids.push(lily(50, 52, 22, color, '#2a0006', '#ffd6dc', rng('emblem-lily')));
    } else if (kind === 'bolt') {
      kids.push(N('path', { d: 'M50 4 L94 50 L50 96 L6 50 Z', fill: '#04101a', stroke: color, 'stroke-width': 3 }));
      kids.push(N('path', { d: 'M56 16 L30 56 L48 56 L42 86 L72 42 L54 42 Z', fill: accent, transform: 'translate(-2.5 0)', opacity: 0.85 }));
      kids.push(N('path', { d: 'M56 16 L30 56 L48 56 L42 86 L72 42 L54 42 Z', fill: color, transform: 'translate(2 0)', opacity: 0.9 }));
      kids.push(N('path', { d: 'M56 16 L30 56 L48 56 L42 86 L72 42 L54 42 Z', fill: '#eaffff' }));
    } else {
      const pts = [];
      for (let k = 0; k < 6; k++) { const a = (Math.PI / 3) * k - Math.PI / 2; pts.push([50 + Math.cos(a) * 40, 50 + Math.sin(a) * 40]); }
      kids.push(N('path', { d: 'M' + pts.map((p) => r1(p[0]) + ' ' + r1(p[1])).join('L') + 'Z', fill: '#0d0f13', stroke: color, 'stroke-width': 3 }));
      let ln = '';
      pts.forEach((p, i) => { ln += 'M50 50L' + r1(p[0] * 0.7 + 15) + ' ' + r1(p[1] * 0.7 + 15); if (i % 2 === 0) ln += 'M' + r1(p[0] * 0.7 + 15) + ' ' + r1(p[1] * 0.7 + 15) + 'L' + r1(pts[(i + 2) % 6][0] * 0.7 + 15) + ' ' + r1(pts[(i + 2) % 6][1] * 0.7 + 15); });
      kids.push(N('path', { d: ln, stroke: color, 'stroke-width': 2.2 }));
      pts.forEach((p) => kids.push(N('circle', { cx: r1(p[0] * 0.7 + 15), cy: r1(p[1] * 0.7 + 15), r: 4.5, fill: '#d7dde6', stroke: '#0d0f13', 'stroke-width': 1.5 })));
      kids.push(N('circle', { cx: 50, cy: 50, r: 9, fill: accent }));
      kids.push(N('circle', { cx: 50, cy: 50, r: 15, fill: 'none', stroke: accent, 'stroke-width': 1.2, opacity: 0.6 }));
    }
    return N('svg', { xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 100 100', class: 'emblem-svg', 'aria-hidden': 'true' }, kids);
  }

  // ---------- output ----------
  const SVGNS = 'http://www.w3.org/2000/svg';
  function toDOM(node) {
    const [tag, attrs, kids] = node;
    const e = document.createElementNS(SVGNS, tag);
    for (const k in attrs) if (attrs[k] != null && k !== 'xmlns') e.setAttribute(k, String(attrs[k]));
    for (const c of kids) e.appendChild(toDOM(c));
    return e;
  }
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  function toString(node) {
    const [tag, attrs, kids] = node;
    let s = '<' + tag;
    for (const k in attrs) if (attrs[k] != null) s += ' ' + k + '="' + esc(attrs[k]) + '"';
    if (!kids.length) return s + '/>';
    return s + '>' + kids.map(toString).join('') + '</' + tag + '>';
  }

  const api = { WEAPONS, ALIASES, PATTERNS, weaponKey, render, emblem, toDOM, toString, rng, hash, shade };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.CaseDropArt = api;
})(typeof window !== 'undefined' ? window : globalThis);
