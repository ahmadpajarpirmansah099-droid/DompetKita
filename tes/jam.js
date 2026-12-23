// Disisipin server contoh paling atas di index.html. Cuma ngaruh di dalam iframe tes/alur.html:
// jamnya ikut jam tes, jam tunggunya bisa dipercepat, dan tiap galat JavaScript atau pelanggaran CSP dilaporin.
if (parent.jamTes) {
  const {jamTes, lapor} = parent, Asli = Date;
  window.Date = class extends Asli {
    constructor(...isi) { super(...(isi.length ? isi : [jamTes()])); }
    static now() { return jamTes(); }
  };
  if (parent.cepat) { const asli = setTimeout; window.setTimeout = (kerja, ms, ...isi) => asli(kerja, ms / 20, ...isi); }
  addEventListener('error', e => lapor(e.message ? `${e.message} (${e.filename}:${e.lineno})` : 'gagal muat ' + (e.target.src || e.target.href)), true);
  addEventListener('unhandledrejection', e => lapor(`janji gagal: ${e.reason?.stack || e.reason}`));
  addEventListener('securitypolicyviolation', e => lapor(`CSP ${e.violatedDirective}: ${e.blockedURI}`));
}
