export const drawing = `<svg class="film-sketch" viewBox="0 0 640 440" role="img" aria-labelledby="film-image-title">
  <title id="film-image-title">Два героя спорят о том, какая тележка разгоняется быстрее. Обе стартуют одновременно, правая везёт груз.</title>
  <defs>
    <pattern id="film-grain" width="11" height="11" patternUnits="userSpaceOnUse"><circle cx="2" cy="3" r=".65" fill="#12110f" opacity=".19"/><circle cx="8" cy="8" r=".35" fill="#12110f" opacity=".18"/></pattern>
    <pattern id="film-flag" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M0 0h7v7H0zm7 7h7v7H7z" fill="#151513"/></pattern>
    <marker id="film-point" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5 0 10z" fill="#161615"/></marker>
    <g id="film-wagon">
      <path d="M5-47h90L81-15H15z" fill="#f5f2e9" stroke="#181815" stroke-width="4" stroke-linejoin="round"/>
      <path d="M15-38h68M33-33h18" stroke="#181815" stroke-width="2.5" opacity=".53"/>
      <circle cx="24" cy="-8" r="8" fill="#181815"/><circle cx="75" cy="-8" r="8" fill="#181815"/>
      <path d="M20-8h8m43 0h8" stroke="#e7e2d2" stroke-width="1.5"/>
    </g>
    <g id="film-crate">
      <g fill="#f5f2e9" stroke="#181815" stroke-width="3" stroke-linejoin="round">
        <path d="M28-59v-21l5-6v-8h8v8l5 6v21zM50-59v-19l5-6v-8h8v8l5 6v19z"/>
        <path d="M23-70h51l-4 23H27z"/>
      </g>
      <path d="M31-94h12m10 2h12M32-62h32M34-55h28" stroke="#181815" stroke-width="2" opacity=".68"/>
    </g>
  </defs>
  <rect x="10" y="12" width="620" height="414" rx="18" fill="#f4f0e5" stroke="#23211e" stroke-width="2.5"/>
  <rect x="12" y="14" width="616" height="410" rx="17" fill="url(#film-grain)"/>
  <path d="M29 123h582M30 368h580" stroke="#24211d" stroke-width="1" opacity=".21"/>
  <g data-art="branch-prop" opacity="0" aria-hidden="true">
    <rect x="177" y="40" width="286" height="51" rx="8" fill="#22211b"/>
    <text data-art="prop-label" x="320" y="74" text-anchor="middle" fill="#fffdf3" font-family="system-ui,sans-serif" font-size="21" font-weight="850"></text>
  </g>
  <g data-art="track" opacity="0">
    <path d="M85 241h503M85 348h503" stroke="#171715" stroke-width="3"/>
    <path d="M166 168v207" stroke="#171715" stroke-width="2" stroke-dasharray="4 6" opacity=".56"/>
    <path d="M258 241v8m79-8v8m79-8v8m79-8v8M258 348v8m79-8v8m79-8v8m79-8v8" stroke="#171715" opacity=".41"/>
    <text class="film-svg-small" x="34" y="229">ЛЕВАЯ</text><text class="film-svg-small" x="31" y="335">ПРАВАЯ</text>
  </g>
  <g data-art="first"><use href="#film-wagon"/></g>
  <g data-art="second"><use href="#film-wagon"/><g data-art="cargo"><use href="#film-crate"/></g></g>
  <g data-art="first-person" class="film-person">
    <path data-art="leg-a"/><path data-art="leg-b"/><path d="M0-43Q-6-21 0-5"/><path data-art="arm-a"/><path d="M-1-40l-15 12 4 14"/>
    <g data-art="face-a"><circle cy="-61" r="16" fill="#f4f0e5"/><path d="M-15-69h29l8 3m-34-4q4-12 13-9 10 1 13 9" stroke-width="3"/><path data-art="eyes-a" d="M-6-62h1m11 0h1"/><ellipse data-art="mouth-a" cx="4" cy="-54" rx="3.3" ry="1.4" fill="#181815" stroke="none"/></g>
  </g>
  <g data-art="second-person" class="film-person">
    <path data-art="leg-c"/><path data-art="leg-d"/><path d="M0-43Q6-23 0-5"/><path data-art="arm-b"/><path d="M1-40l15 12-4 14"/>
    <g data-art="face-b"><circle cy="-61" r="16" fill="#f4f0e5"/><path d="M-14-68l7-12 5 5 9-7 8 12M-11-67l6 2m10-2 6-1" stroke-width="3"/><path data-art="eyes-b" d="M-7-62h1m11 0h1"/><ellipse data-art="mouth-b" cx="-2" cy="-54" rx="3.3" ry="1.4" fill="#181815" stroke="none"/></g>
  </g>
  <g data-art="forces" fill="none" stroke="#161615" stroke-width="3"><path data-art="arrow-one" marker-end="url(#film-point)"/><path data-art="arrow-two" marker-end="url(#film-point)"/></g>
  <g data-art="speed" stroke="#181815" stroke-width="3" stroke-linecap="round"><path data-art="dash-one"/><path data-art="dash-two"/></g>
  <g data-art="comparison" fill="none" stroke="#161615" stroke-width="4">
    <path data-art="line-one"/><path data-art="line-two"/>
    <path data-art="flag" fill="url(#film-flag)" stroke-width="2"/>
  </g>
  <text data-art="insight" class="film-svg-small" x="592" y="398" text-anchor="end"></text>
  <text data-art="count" class="film-svg-count" x="337" y="322" text-anchor="middle"></text>
</svg>`;
