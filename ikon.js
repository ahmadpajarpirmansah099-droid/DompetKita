// Ikon, gambar kategori, pola kartu, dan logo. Semuanya digambar sendiri. GAMBAR ditaruh sekali di #gambar, sisanya nunjuk ke sana.

// ---------- ikon garis ----------
const IKON = {
  beranda:'M4 11.300L12 4.200l8 7.100V19a1.500 1.500 0 0 1-1.500 1.500h-4V15.500a2.500 2.500 0 0 0-5 0v5h-4A1.500 1.500 0 0 1 4 19z',
  trading:'M7 3.500v3M7 15v5.500M5 6.500h4V15H5zM17 3.500V9M17 17.500v3M15 9h4v8.500h-4z',
  riwayat:'M5.500 5A1.500 1.500 0 0 1 7 3.500h10A1.500 1.500 0 0 1 18.500 5v15.500L15.200 18.300 12 20.500l-3.200-2.200-3.300 2.200zM9.300 8.500h5.400M9.300 12.500h5.400',
  tambah:'M12 5v14M5 12h14', plus:'M12 3.500a8.500 8.500 0 1 0 .01 0zM12 8v8M8 12h8', kurang:'M12 3.500a8.500 8.500 0 1 0 .01 0zM8 12h8',
  tutup:'M5.500 5.500l13 13M18.500 5.500l-13 13', kanan:'M9 5l7 7-7 7', kiri:'M15 5l-7 7 7 7', bawah:'M6 9.500l6 6 6-6', panah:'M4.500 12h15M13.500 6l6 6-6 6',
  pindah:'M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4',
  grafik:'M5 14v5M12 5v14M19 10v9', titik3:'M12 5.500h.01M12 12h.01M12 18.500h.01', centang:'M5 12.500l4.500 4.500L19 7.500',
  merem:'M3 10c2 3.500 5.200 5.500 9 5.500s7-2 9-5.500M6.500 14.200l-1.700 2.600M12 15.500v3.200M17.500 14.200l1.700 2.600',
  kalender:'M6 5.500h12A1.500 1.500 0 0 1 19.500 7v11.500A1.500 1.500 0 0 1 18 20H6a1.500 1.500 0 0 1-1.500-1.500V7A1.500 1.500 0 0 1 6 5.500zM4.500 10.500h15M8.500 3.500v4M15.500 3.500v4',
  unduh:'M12 4v11.500M7 10.500l5 5 5-5M5 20h14', akhiri:'M14 4.500H6v15h8M10 12h10M16.500 8.500L20 12l-3.500 3.500',
  hp:'M8.500 2.800h7A1.500 1.500 0 0 1 17 4.300v15.400a1.500 1.500 0 0 1-1.500 1.500h-7A1.500 1.500 0 0 1 7 19.700V4.300A1.500 1.500 0 0 1 8.500 2.800zM12 7v6.500M9.700 11.200l2.300 2.300 2.300-2.300M11 17.700h2',
  bagikan:'M12 14.500V3.500M8.500 6.800L12 3.500l3.500 3.300M8.500 10H7A1.500 1.500 0 0 0 5.500 11.500V19A1.500 1.500 0 0 0 7 20.500h10a1.500 1.500 0 0 0 1.500-1.500v-7.500A1.500 1.500 0 0 0 17 10h-1.500',
  awas:'M12 4L2.800 19.500h18.400zM12 10v4.500M12 17h.01', ulang:'M5 5v5h5M5.600 10a7.500 7.500 0 1 1-1 4',
};
// ikon padat, digambar pakai isi bukan garis
const PADAT = {
  mata:'M12 5c5.300 0 8.900 4 10.200 6.400a1.200 1.200 0 0 1 0 1.200C20.900 15 17.300 19 12 19S3.100 15 1.800 12.600a1.200 1.200 0 0 1 0-1.200C3.100 9 6.700 5 12 5zm0 2.800a4.200 4.200 0 1 0 0 8.400 4.200 4.200 0 0 0 0-8.400zm0 2.300a1.900 1.900 0 1 1 0 3.800 1.900 1.900 0 0 1 0-3.800z',
  pensil:'M3.500 20.500l1.200-5.200 8-8 4 4-8 8zM14 6l1.800-1.800a2 2 0 0 1 2.800 0l1.200 1.200a2 2 0 0 1 0 2.800L18 10z',
  pesan:'M5.500 3.500h13A2.500 2.500 0 0 1 21 6v8.500a2.500 2.500 0 0 1-2.500 2.500h-4L12 20.500 9.500 17h-4A2.500 2.500 0 0 1 3 14.500V6a2.500 2.500 0 0 1 2.500-2.500zM7.500 7v1.800h9V7zm0 4.200V13h6v-1.800z',
  potong:'M11 4v9h9a8.500 8.500 0 1 1-9-9zM13.500 3a7.500 7.500 0 0 1 7.500 7.500h-7.500z',
};
// ---------- gambar kecil berwarna, digambar sendiri ----------
const SENI = {
  makan:'<path d="M20.500 3.500L17 13M25.500 5l-5 8" stroke="#A8652B" stroke-width="1.900" stroke-linecap="round"/><path d="M6.500 14.500c0-3 1.900-5 4.300-5 1.900 0 2.500 1.200 4.200 1.200s2.700-1 4.500-1c2.300 0 4 1.900 4 4.800z" fill="#FFD166"/><path d="M3.700 14h24.600c.7 0 1.200.6 1.200 1.200-.2 4.600-3 8.300-6.800 10v1.600c0 .7-.5 1.200-1.200 1.200h-11c-.7 0-1.200-.5-1.200-1.200v-1.600c-3.800-1.700-6.600-5.400-6.800-10 0-.6.5-1.200 1.200-1.200z" fill="#E92221"/><path d="M7 18.200c.7 1.900 1.900 3.300 3.500 4.200" stroke="#fff" stroke-width="1.700" stroke-linecap="round" opacity=".75"/>',
  belanja:'<path d="M11 12.500V9a5 5 0 0 1 10 0v3.500" stroke="#2A5BD7" stroke-width="2.200" stroke-linecap="round"/><path d="M6.800 10.500h18.400c.8 0 1.400.6 1.500 1.300l1.300 13.500a2.500 2.500 0 0 1-2.500 2.700h-19A2.500 2.500 0 0 1 4 25.300l1.300-13.500c.1-.7.7-1.300 1.500-1.300z" fill="#03B3F0"/><path d="M11.500 16.500a4.500 4.500 0 0 0 9 0" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/>',
  tagihan:'<path d="M7 5a1.500 1.500 0 0 1 1.500-1.500h15A1.500 1.500 0 0 1 25 5v23.500l-3-2.300-3 2.300-3-2.300-3 2.300-3-2.300-3 2.300z" fill="#F0C22B"/><path d="M11.500 9.500h9M11.500 14h9M11.500 18.500h5" stroke="#8A5B00" stroke-width="2.200" stroke-linecap="round"/>',
  transport:'<path d="M8 8.300A3.200 3.200 0 0 1 11 6h10a3.200 3.200 0 0 1 3 2.300l2 6.200H6z" fill="#A9E3CB"/><path d="M6.500 13.500h19a3 3 0 0 1 3 3V23a1.500 1.500 0 0 1-1.500 1.500H5A1.500 1.500 0 0 1 3.500 23v-6.500a3 3 0 0 1 3-3z" fill="#078557"/><path d="M6 24.500h5v2a1.500 1.500 0 0 1-1.500 1.500h-2A1.500 1.500 0 0 1 6 26.500zM21 24.500h5v2a1.500 1.500 0 0 1-1.500 1.500h-2a1.500 1.500 0 0 1-1.500-1.500z" fill="#26343B"/><circle cx="8.700" cy="18.800" r="1.900" fill="#FFE27A"/><circle cx="23.300" cy="18.800" r="1.900" fill="#FFE27A"/>',
  rumah:'<path d="M6.500 13h19v13.500a1.500 1.500 0 0 1-1.500 1.500H8a1.500 1.500 0 0 1-1.500-1.500z" fill="#FFE1B8"/><path d="M15 3.900a1.500 1.500 0 0 1 2 0l11.800 10.300c.8.700.3 2-.8 2H4c-1.100 0-1.600-1.300-.8-2z" fill="#A23C08"/><path d="M13 21a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v7h-6z" fill="#D5702A"/>',
  kesehatan:'<path d="M16 28.300c-.4 0-.7-.1-1-.3C9.600 24.100 3.500 18.900 3.500 12.300c0-4 3-7 6.700-7 2.300 0 4.400 1.200 5.800 3.100 1.400-1.900 3.500-3.100 5.800-3.100 3.700 0 6.700 3 6.700 7 0 6.600-6.100 11.800-11.500 15.700-.3.200-.6.300-1 .3z" fill="#F672BC"/><path d="M16 11.500v9M11.500 16h9" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
  hiburan:'<path d="M3.500 13h25v12a2.500 2.500 0 0 1-2.500 2.500H6A2.500 2.500 0 0 1 3.500 25z" fill="#4A2CD4"/><path d="M3.100 9.900L25.600 4a1 1 0 0 1 1.200.7l.8 2.900L4.500 13.700H3.500z" fill="#2B2560"/><path d="M8.500 8.500l2.600 3.400M15 6.800l2.600 3.400M21.500 5.100l2.600 3.400" stroke="#fff" stroke-width="2"/><path d="M13.500 17.300v6l5.300-3z" fill="#fff" stroke="#fff" stroke-width="1.500" stroke-linejoin="round"/>',
  lainnya:'<g fill="#3D454D"><circle cx="10.500" cy="10.500" r="3"/><circle cx="21.500" cy="10.500" r="3"/><circle cx="10.500" cy="21.500" r="3"/><circle cx="21.500" cy="21.500" r="3"/></g>',
  masuk:'<circle cx="16" cy="16" r="12.500" fill="#12A150"/><path d="M20.500 11.500l-8.500 8.500M12 13.500V20h6.500" stroke="#fff" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>',
  keluar:'<circle cx="16" cy="16" r="12.500" fill="#E5384B"/><path d="M11.500 20.500l8.500-8.500M20 18.500V12h-6.500" stroke="#fff" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>',
  lot:'<rect x="6" y="3.500" width="20" height="25" rx="4" fill="#0A6CB8"/><rect x="9.500" y="7.500" width="13" height="6" rx="1.500" fill="#BFE6FF"/><path d="M11.500 18h.01M16 18h.01M20.500 18h.01M11.500 23.500h.01M16 23.500h.01M20.500 23.500h.01" stroke="#fff" stroke-width="2.800" stroke-linecap="round"/>',
  pindah:'<circle cx="16" cy="16" r="12.500" fill="#00A5CC"/><path d="M9.500 13h12M18.500 9.800l3.200 3.200-3.200 3.200M22.500 19h-12M13.500 15.800L10.300 19l3.200 3.200" stroke="#fff" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>',
  koreksi:'<circle cx="16" cy="16" r="12.500" fill="#7F8894"/><path d="M10 22l.9-3.700 7.700-7.700a1.900 1.900 0 0 1 2.700 2.700l-7.700 7.700z" fill="#fff"/>',
  trading:'<path d="M9 4v24M23 4v24" stroke="#7C93A8" stroke-width="2" stroke-linecap="round"/><rect x="5" y="11" width="8" height="12" rx="2" fill="#E5384B"/><rect x="19" y="7.500" width="8" height="14" rx="2" fill="#12A150"/>',
};
export const ikon = (n, kelas = '') => `<svg class="ikon ${kelas}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
export const seni = n => `<svg class="seni" aria-hidden="true"><use href="#s-${n}"/></svg>`;

// ---------- pola garis ----------
const lingkaran = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`;
const deret = (n, f) => Array.from({length:n}, (_, i) => f(i)).join('');
const POLA = {
  // miring dari tepi, terus turun lurus di tengah
  panel: `<path d="${deret(30, i => { const k = i - 11, g = Math.max(0, k - 3) * 9 - (k > 3 ? 4 : 0), y = k * 25; return [-1, 1].map(s => `M${200 + s * 280} ${y - 280 * 1.15}L${200 + s * g} ${y - g * 1.15}${g ? 'V400' : ''}`).join(''); })}"/>`,
  // kotak-kotak samar
  biru: `<g fill="#fff">${[[150,0,5],[194,0,8],[282,0,6],[326,44,7],[238,44,9],[194,88,5],[282,88,7],[326,0,4],[150,44,4],[238,0,3]].map(([x, y, o]) => `<rect x="${x}" y="${y}" width="44" height="44" opacity="${o / 100}"/>`).join('')}<path d="M120 0h110L90 140H-20z" opacity=".07"/></g>`,
  // sisik bertumpuk
  emas: `<linearGradient id="pudar"><stop offset=".45" stop-color="#000"/><stop offset=".88" stop-color="#fff"/></linearGradient><mask id="tutup-kiri" maskUnits="userSpaceOnUse" x="0" y="0" width="368" height="130"><rect width="368" height="130" fill="url(#pudar)"/></mask>
    <g mask="url(#tutup-kiri)" stroke="#FFE9AE" stroke-opacity=".26" fill="#936911">${[[150,-6],[262,-6],[374,-6],[206,66],[318,66],[430,66],[150,138],[262,138],[374,138]].map(([x, y]) => `<path fill-opacity=".9" d="${lingkaran(x, y, 62)}"/><path fill="none" d="${deret(13, i => lingkaran(x, y, 8 + i * 4.500))}"/>`).join('')}</g>`,
  // busur putus-putus
  trading: `<g mask="url(#tutup-kiri)" opacity=".85" stroke="#22C6F0" stroke-width="1.700" stroke-linecap="round">${deret(13, i => `<path d="${lingkaran(330, -6, 34 + i * 9)}" stroke-dasharray="${[60, 14, 150, 26][i % 4]} ${[9, 22, 12, 8][i % 4]}" opacity="${[.75, .35, .55, .25][i % 4]}"/>`)}${deret(8, i => `<path d="${lingkaran(20, 168, 44 + i * 9)}" stroke-dasharray="${[90, 20, 44][i % 3]} ${[10, 16, 9][i % 3]}" opacity="${[.5, .25, .35][i % 3]}"/>`)}</g>`,
};
export const GAMBAR = Object.entries(IKON).map(([k, d]) => `<symbol id="i-${k}" viewBox="0 0 24 24"><path d="${d}"/></symbol>`).join('')
  + Object.entries(PADAT).map(([k, d]) => `<symbol id="i-${k}" viewBox="0 0 24 24"><path d="${d}" fill="currentColor" stroke="none" fill-rule="evenodd"/></symbol>`).join('')
  + `<symbol id="i-riwayat-aktif" viewBox="0 0 24 24"><path d="${IKON.riwayat.split('zM')[0]}z"/><path d="M9.300 8.500h5.400M9.300 12.500h5.400" stroke="#DDF4FA"/></symbol>`
  + Object.entries(SENI).map(([k, d]) => `<symbol id="s-${k}" viewBox="0 0 32 32" fill="none">${d}</symbol>`).join('')
  + Object.entries(POLA).map(([k, d]) => `<g id="p-${k}">${d}</g>`).join('');
export const hias = k => `<svg class="hias" viewBox="0 0 368 130" preserveAspectRatio="xMaxYMin slice" aria-hidden="true"><use href="#p-${k}"/></svg>`;
export const SAKU = `<svg class="saku" viewBox="0 0 393 52" preserveAspectRatio="none" aria-hidden="true"><path class="kain" d="M-6 5H78C126 5 144 22 196.500 22S267 5 315 5H399V60H-6Z"/><path class="jahit" d="M-6 13H78C126 13 144 30 196.500 30S267 13 315 13H399"/></svg>`;
export const LOGO = `<svg viewBox="0 0 24 20" aria-hidden="true"><rect x="7" y="1" width="16" height="12" rx="4" fill="#fff" opacity=".6"/><rect x="1" y="6" width="17" height="13" rx="4.500" fill="#4CCCFD"/><circle cx="13.500" cy="12.500" r="1.900" fill="#0B5987"/></svg>`;
