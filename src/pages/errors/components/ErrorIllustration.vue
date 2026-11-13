<template>
  <svg
    class="error-illustration"
    viewBox="0 0 520 360"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    role="img"
    aria-label="Ilustracja pustego stanowiska operacyjnego"
  >
    <path
      d="M62 270C88 218 126 197 176 205C221 212 233 172 272 151C327 121 406 143 449 202C479 243 465 290 431 310H92C66 302 51 292 62 270Z"
      style="fill: var(--color-neutral-200)"
    />
    <path d="M126 113H394C406 113 416 123 416 135V259H104V135C104 123 114 113 126 113Z" style="fill: var(--color-primary-900)" />
    <path d="M121 131H399V246H121V131Z" style="fill: var(--color-neutral-100)" />
    <path d="M104 259H416L388 296H132L104 259Z" style="fill: var(--color-neutral-300)" />
    <path d="M157 276H364" style="stroke: var(--color-neutral-500)" stroke-width="6" stroke-linecap="round" />
    <rect x="145" y="153" width="76" height="56" rx="8" style="fill: var(--color-white)" />
    <rect x="236" y="153" width="138" height="16" rx="6" fill="#C9DAE1" />
    <rect x="236" y="181" width="104" height="12" rx="6" fill="#D7E5EA" />
    <rect x="236" y="204" width="126" height="12" rx="6" fill="#D7E5EA" />
    <path d="M163 183L178 198L204 169" style="stroke: var(--color-danger-500)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" />
    <rect x="82" y="293" width="356" height="12" rx="6" style="fill: var(--color-neutral-500)" />
    <path d="M89 293L117 229H158L138 293H89Z" style="fill: var(--color-primary-900)" />
    <path d="M362 293L384 229H425L411 293H362Z" style="fill: var(--color-danger-500)" />
    <rect x="385" y="207" width="44" height="22" rx="6" style="fill: var(--color-white)" />
    <path d="M394 218H420" style="stroke: var(--color-primary-900)" stroke-width="5" stroke-linecap="round" />
    <circle cx="104" cy="95" r="22" style="fill: var(--color-danger-500)" opacity="0.9" />
    <path d="M96 95H112M104 87V103" style="stroke: var(--color-white)" stroke-width="5" stroke-linecap="round" />
    <circle cx="431" cy="120" r="18" style="fill: var(--color-primary-900)" opacity="0.9" />
    <path d="M423 120H439" style="stroke: var(--color-white)" stroke-width="5" stroke-linecap="round" />
  </svg>
</template>

<style scoped>
.error-illustration {
  display: block;
  width: min(100%, 520px);
  height: auto;
  filter: drop-shadow(0 28px 44px rgba(23, 50, 77, 0.16));
}
</style>
