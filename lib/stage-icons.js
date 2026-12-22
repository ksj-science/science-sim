// A안 장면에서 함께 쓰는 도구 그림 — World.tool({ art: 이름 })
import { ART, svg } from './heat-world.js';
const sign = (d) => svg(60, 60, `<path d="${d}" fill="none" stroke="#20312A" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`);
Object.assign(ART, {
  up: sign('M30 48V12M15 27l15-15 15 15'), down: sign('M30 12v36M15 33l15 15 15-15'), eq: sign('M14 22h32M14 38h32'), right: sign('M12 30h36M33 15l15 15-15 15'), left: sign('M48 30H12M27 15L12 30l15 15'), lr: sign('M12 30h36M22 18L10 30l12 12M38 18l12 12-12 12'), ud: sign('M30 10v40M19 21l11-11 11 11M19 39l11 11 11-11'),
  pen: svg(60, 60, '<path d="M12 48l4-14L40 10l10 10-24 24z" fill="#1F6F5C" stroke="#20312A" stroke-width="3" stroke-linejoin="round"/><path d="M12 48l4-14 10 10z" fill="#F0C6A4" stroke="#20312A" stroke-width="3" stroke-linejoin="round"/>'),
  sheet: svg(60, 60, '<rect x="9" y="9" width="42" height="42" rx="6" fill="#fff" stroke="#20312A" stroke-width="4"/><path d="M17 40L43 22" stroke="#7A5AA8" stroke-width="5" stroke-linecap="round"/><path d="M17 29L43 14" stroke="#B07A12" stroke-width="5" stroke-linecap="round"/>'),
  glass: svg(60, 60, '<circle cx="25" cy="25" r="16" fill="#E4F1F5" stroke="#20312A" stroke-width="6"/><path d="M37 37l15 15" stroke="#20312A" stroke-width="8" stroke-linecap="round"/>'),
  weight: svg(60, 60, '<path d="M12 24h36l5 27H7z" fill="#54655D"/><path d="M22 24v-6q0-8 8-8t8 8v6" fill="none" stroke="#54655D" stroke-width="6"/><path d="M15 29h30" stroke="#8B9791" stroke-width="3"/>'),
  straw: svg(60, 60, '<g transform="rotate(35 30 30)"><rect x="24" y="4" width="12" height="52" rx="3" fill="#E4F1F5" stroke="#54655D" stroke-width="3"/><rect x="26" y="14" width="8" height="10" fill="#2F6FC2"/><rect x="22" y="50" width="16" height="7" rx="2" fill="#54655D"/></g>'),
  kettle: svg(60, 60, '<path d="M16 24h28l5 26H13z" fill="#C2412D"/><path d="M17 32L4 22l5-3 11 7z" fill="#C2412D"/><path d="M20 23q10-20 22 0" fill="none" stroke="#20312A" stroke-width="5"/><rect x="24" y="19" width="12" height="6" rx="3" fill="#20312A"/>'),
});
