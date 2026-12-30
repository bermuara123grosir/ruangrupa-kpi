/* Dasbor KPI Ruang Rupa — v7 (100% dinamis dari data.json) */
(function () {
  'use strict';

  var ORDER = ['Hakim', 'Edu', 'Novri', 'Yudhis', 'Ega'];
  var COLORS = {
    Edu: '#2563EB',
    Novri: '#7C3AED',
    Ega: '#DB2777',
    Hakim: '#D97706',
    Yudhis: '#64748B'
  };
  var AVATAR_OK = { Hakim: 1, Edu: 1, Novri: 1, Yudhis: 1, Ega: 1 };
  var AVATAR_VER = '13';
  var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var BLN_FULL = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

  var D = null;
  var PANEL = null; // panel kotak ringkasan yang sedang terbuka: 'progres' | 'peringatan'
  var S = {
    mode: 'bulan',
    wk: 4,
    member: 'Hakim',
    sub: 'absensi',
    q: '',
    cekSt: 'semua',
    showAll: false
  };

  /* ---------- utilitas ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function num(v) {
    if (v == null) return null;
    v = String(v).trim();
    if (v === '' || v === '-') return null;
    var n = Number(v.replace(',', '.'));
    return isFinite(n) ? n : null;
  }
  function f1(n) { return n == null || !isFinite(n) ? '—' : n.toFixed(1).replace('.', ','); }
  function f2(n) { return n == null || !isFinite(n) ? '—' : n.toFixed(2).replace('.', ',').replace(/,00$/, ''); }
  function pct(n) { return n == null || !isFinite(n) ? '—' : (n * 100).toFixed(1).replace('.', ',') + '%'; }
  function rp(n) {
    if (n == null || !isFinite(n)) return '—';
    var s = Math.round(Math.abs(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (n < 0 ? '−' : '') + 'Rp' + s;
  }
  function ddmm(iso) {
    if (!iso) return '—';
    var p = String(iso).split('-');
    return p.length === 3 ? p[2] + '/' + p[1] : iso;
  }
  function tglPanjang(iso) {
    if (!iso) return '—';
    var p = String(iso).split('-');
    if (p.length !== 3) return iso;
    var m = parseInt(p[1], 10) - 1;
    return parseInt(p[2], 10) + ' ' + (BLN_FULL[m] || p[1]);
  }
  function formatUpdated(raw) {
    if (!raw) return 'Belum diperbarui';
    var m = /^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2})/.exec(String(raw).trim());
    if (!m) return 'Diperbarui ' + raw + ' WIB';
    var bln = BLN[parseInt(m[2], 10) - 1] || m[2];
    return 'Diperbarui ' + parseInt(m[3], 10) + ' ' + bln + ', ' + m[4] + '.' + m[5] + ' WIB';
  }
  function grade(s) {
    if (s == null) return { t: 'Belum ada data', c: 'b-neu' };
    if (s >= 90) return { t: 'Sangat baik', c: 'b-ok' };
    if (s >= 75) return { t: 'Baik', c: 'b-ok' };
    if (s >= 60) return { t: 'Perlu perbaikan', c: 'b-warn' };
    return { t: 'Evaluasi', c: 'b-bad' };
  }
  function barColor(s) {
    if (s == null) return '#CBD5E1';
    if (s >= 90) return '#059669';
    if (s >= 75) return '#0F766E';
    if (s >= 60) return '#D97706';
    return '#E11D48';
  }
  function statusKpi(c, tp) {
    if (c == null) return { t: 'Belum ada data', c: 'b-neu' };
    var t = tp == null ? 1 : tp;
    if (c >= t - 1e-9) return { t: 'Tercapai', c: 'b-ok' };
    if (c >= 0.6) return { t: 'Cukup', c: 'b-warn' };
    return { t: 'Kurang', c: 'b-bad' };
  }
  function initials(n) { return String(n || '').slice(0, 2).toUpperCase(); }
  function avatar(nama, cls) {
    var col = COLORS[nama] || '#0F766E';
    var img = '';
    var open = '';
    if (AVATAR_OK[nama]) {
      var slug = String(nama).toLowerCase();
      var u = 'assets/avatars/' + slug + '.webp?v=' + AVATAR_VER;
      var u2 = 'assets/avatars/' + slug + '@2x.webp?v=' + AVATAR_VER;
      var full = 'assets/avatars/' + slug + '_full.webp?v=' + AVATAR_VER;
      img = '<img src="' + u + '" srcset="' + u + ' 1x, ' + u2 + ' 2x" alt="' + esc(nama) + '" width="64" height="64" onerror="this.remove();var p=this.parentNode;p.classList.remove(\'has-photo\',\'ava-open\');p.removeAttribute(\'data-full\');p.removeAttribute(\'data-name\');p.removeAttribute(\'role\');p.removeAttribute(\'tabindex\');p.removeAttribute(\'aria-label\')">';
      open = ' data-full="' + full + '" data-name="' + esc(nama) + '" role="button" tabindex="0" aria-label="Lihat foto ' + esc(nama) + '"';
    }
    return '<span class="ava ' + (cls || '') + (img ? ' has-photo ava-open' : '') + '" style="--c:' + col + '"' + open + '>' + img + '<span class="av-ini">' + initials(nama) + '</span></span>';
  }
  function weeks(arr, from) {
    var o = [];
    for (var i = 0; i < 6; i++) o.push(num(arr[from + i]));
    return o;
  }

  /* ---------- model data ---------- */
  function build(rows) {
    var m = { meta: null, orang: {}, kpi: [], uang: [], ads: [], cek: [], item: [], todo: {}, todoMeta: null, todoItems: [], abs: null };
    var A = function () { return m.abs || (m.abs = { meta: {}, rows: [], rekap: [], jam: {} }); };
    rows.forEach(function (r) {
      var t = r[0];
      if (t === 'meta') {
        m.meta = {
          bulan: r[1], bulanIso: r[2], mg: num(r[3]) || 1, nw: num(r[4]) || 5,
          updated: r[5], mulai: r[6], w1: r[7], today: r[8],
          labels: r.slice(9, 15), curWeek: num(r[15]) || num(r[3]) || 1, akhir: r[16], roas: r[17] || ''
        };
      } else if (t === 'orang') {
        m.orang[r[1]] = { nama: r[1], peran: r[2], warna: r[3], w: weeks(r, 4), month: num(r[10]), cov: weeks(r, 11), covMonth: num(r[17]) };
      } else if (t === 'kpi' && r[1]) {
        m.kpi.push({ nama: r[1], kpi: r[2], bobot: num(r[3]) || 0, target: r[4], tpct: num(r[5]), w: weeks(r, 6), month: num(r[12]), capText: r[13] || '', status: r[14] || '', sumber: r[15] || '' });
      } else if (t === 'uang' && r[1]) {
        m.uang.push({ toko: r[1], jenis: r[2], w: weeks(r, 3), month: num(r[9]) });
      } else if (t === 'ads' && r[1]) {
        m.ads.push({ akun: r[1], w: r.slice(2, 8), month: r[8] || '', biaya: weeks(r, 9), biayaMonth: num(r[15]) });
      } else if (t === 'cek' && r[1]) {
        m.cek.push({ date: r[1], hari: r[2], wk: num(r[3]), akun: r[4], jenis: r[5], stKal: r[6], exe: r[7], jam: r[8], hasil: r[9], minus: r[10] || '', tglSetor: r[11] || '', statusH1: r[12] || '' });
      } else if (t === 'todo' && r[1]) {
        m.todo[r[1]] = { done: num(r[2]) || 0, qty: num(r[3]) || 0 };
      } else if (t === 'todo_item' && r[1]) {
        m.todoItems.push({ nama: r[1], no: r[2] || '', jenis: r[3] || '', akun: r[4] || '', target: num(r[5]), selesai: num(r[6]), done: String(r[7] || '').toUpperCase() === 'TRUE', status: r[8] || '', due: r[9] || '', bagian: r[10] || '' });
      } else if (t === 'todo_meta') {
        m.todoMeta = r[1] || '';
      } else if (t === 'abs_meta') {
        A().meta = { suf: r[1], bulan: r[2], w1: r[3], nw: num(r[4]) || 5, cutoff: r[5], efektif: num(r[6]) || 8, tol: num(r[7]) == null ? 10 : num(r[7]) };
      } else if (t === 'jamresmi' && r[1]) {
        A().jam[r[1]] = { masuk: r[2], pulang: r[3], cat: r[4] || '' };
      } else if (t === 'abs' && r[1] && r[2]) {
        A().rows.push({ date: r[1], nama: r[2], masuk: r[3] || '', pulang: r[4] || '', ket: r[5] || '', status: r[6] || '', wajib: r[7] || '', jam: r[8] || '', cukup: r[9] || '' });
      } else if (t === 'rekap' && r[1]) {
        A().rekap.push({ nama: r[1], per: r[2], mulai: r[3], selesai: r[4], hari: num(r[5]), jw: num(r[6]), ja: num(r[7]), sel: num(r[8]), pct: num(r[9]), telat: num(r[10]), kurang: num(r[11]) });
      } else if (t === 'item' && r[1]) {
        m.item.push({ nama: r[1], kpi: r[2], date: r[3], wk: num(r[4]), nilai: num(r[5]), pembagi: num(r[6]), ket: r[7] || '', sumber: r[8] || '' });
      }
    });
    if (!m.meta) throw new Error('Baris meta tidak ditemukan di data.json.');
    return m;
  }

  /* ---------- pembantu periode & absensi ---------- */
  function weekCount() {
    var cw = Math.max(D.meta.curWeek || 4, D.meta.mg || 4, 1);
    return Math.min(D.meta.nw || 5, cw);
  }
  function score(p) { return !p ? null : (S.mode === 'bulan' ? p.month : p.w[S.wk - 1]); }
  function capOf(k) { return S.mode === 'bulan' ? k.month : k.w[S.wk - 1]; }
  function valUang(u) { return S.mode === 'bulan' ? u.month : u.w[S.wk - 1]; }
  function inPeriod(it) { return S.mode === 'bulan' ? true : it.wk === S.wk; }
  function people() { return ORDER.filter(function (n) { return D.orang[n]; }).map(function (n) { return D.orang[n]; }); }
  function absPer() { return S.mode === 'bulan' ? 'Bulan' : 'Minggu ' + S.wk; }
  function absStat(nama) {
    if (!D.abs) return null;
    var A = D.abs;
    var rk = A.rekap.filter(function (r) { return r.nama === nama && r.per === absPer(); })[0];
    var from = rk ? rk.mulai : '', to = rk ? rk.selesai : '', cut = A.meta.cutoff || '9999';
    var o = { tepat: 0, telat: 0, telatMnt: 0, izin: 0, sakit: 0, cuti: 0, alpa: 0, kosong: 0, hari: 0, jw: rk ? rk.jw : null, ja: rk ? rk.ja : null, pct: rk ? rk.pct : null, kurang: rk ? rk.kurang : 0, rows: [] };
    A.rows.forEach(function (r) {
      if (r.nama !== nama || r.date < from || r.date > to || r.date > cut) return;
      o.rows.push(r);
      var k = r.ket.toLowerCase();
      if (k === 'izin' || k === 'sakit' || k === 'cuti') { o[k]++; return; }
      o.hari++;
      if (k === 'alpa') { o.alpa++; return; }
      if (/^tepat/i.test(r.status)) o.tepat++;
      else if (/^terlambat/i.test(r.status)) {
        o.telat++;
        o.telatMnt += +((/(\d+)\s*m/.exec(r.status) || [])[1] || 0);
      } else o.kosong++;
    });
    if (rk && rk.hari != null) o.hari = rk.hari;
    return o;
  }
  function absTeam() {
    if (!D.abs) return null;
    var t = { tepat: 0, hari: 0, telat: 0, telatMnt: 0, ja: 0, jw: 0, kurang: 0 };
    people().forEach(function (p) {
      var s = absStat(p.nama);
      if (!s) return;
      t.tepat += s.tepat; t.hari += s.hari; t.telat += s.telat; t.telatMnt += s.telatMnt;
      t.ja += s.ja || 0; t.jw += s.jw || 0; t.kurang += s.kurang || 0;
    });
    t.rate = t.hari ? t.tepat / t.hari : null;
    t.jamPct = t.jw ? Math.min(1, t.ja / t.jw) : null;
    return t;
  }
  function todoTeam() {
    var done = 0, qty = 0;
    ORDER.forEach(function (n) {
      var t = D.todo[n];
      if (t) { done += t.done; qty += t.qty; }
    });
    return { done: done, qty: qty, pct: qty ? done / qty : null };
  }
  function aggItem(nama, kpi) {
    var n = 0, d = 0, c = 0;
    D.item.forEach(function (it) {
      if (it.nama === nama && it.kpi === kpi && inPeriod(it) && it.pembagi != null) {
        n += it.nilai || 0; d += it.pembagi; c++;
      }
    });
    return c ? { n: n, d: d } : null;
  }

  /* Keterangan capaian dihitung dari item pada periode yang dipilih (sama seperti dasbor versi lama).
     Kolom keterangan/status di data.json mengikuti minggu berjalan di Score Sheet, jadi tidak dipakai untuk rekap bulan. */
  var EGA_SUB = { Disiplin: ['Konten AI Kesatrian', 'Rekap realtime', 'Laporan tepat Senin', 'Absensi tepat waktu', 'Jam kerja terpenuhi'], Hasil: ['Optimasi & omset', 'Kesehatan toko', 'Iklan Shopee'] };
  var ABS_K = ['Absensi tepat waktu', 'Jam kerja terpenuhi'];
  function nfmtK(x) { return (Math.round(x * 10) / 10).toString().replace('.', ','); }
  function unitK(k) {
    if (k === 'Live Shopee (tim)') return ' jam';
    if (k === 'Meta Ads') return ' akun-minggu ada iklan';
    if (k === 'Upload tepat jadwal') return ' post tepat waktu';
    if (k === 'Rekap realtime') return ' hari ada catatan';
    if (k === 'Laporan tepat Senin') return ' laporan selesai tepat closing Senin';
    if (k === 'Optimasi & omset' || k === 'Kesehatan toko' || k === 'Iklan Shopee') return ' laporan (rata-rata capaian)';
    if (k === 'Visual marketplace') return ' aset tepat waktu';
    if (k.indexOf('Kualitas') === 0) return ' lolos maksimal 1 kali revisi';
    if (k === 'Konten AI Kesatrian') return ' konten tepat waktu';
    return ' tepat waktu';
  }
  function capTextKpi(k) {
    if (k.nama === 'Ega' && EGA_SUB[k.kpi]) {
      var parts = EGA_SUB[k.kpi].map(function (sub) {
        var kk = D.kpi.filter(function (x) { return x.nama === 'Ega' && x.kpi === sub; })[0];
        var c = kk ? capOf(kk) : null;
        return c == null ? null : sub + ' ' + pct(c);
      }).filter(Boolean);
      return parts.length ? parts.join(' · ') : 'Belum ada data';
    }
    if (ABS_K.indexOf(k.kpi) >= 0 && D.abs) {
      var st = absStat(k.nama);
      if (!st || !st.hari) return 'Belum ada data';
      return k.kpi === ABS_K[0] ? st.tepat + ' / ' + st.hari + ' hari tepat waktu' : f2(st.ja) + ' / ' + f2(st.jw) + ' jam';
    }
    var a = aggItem(k.nama, k.kpi);
    if (!a) {
      var c2 = capOf(k);
      if (c2 != null && k.capText && k.capText !== 'Belum ada data') return k.capText;
      return 'Belum ada data';
    }
    return nfmtK(a.n) + ' / ' + nfmtK(a.d) + unitK(k.kpi);
  }

  function periodSubtitle() {
    var absCut = D.abs && D.abs.meta && D.abs.meta.cutoff ? ' · data absensi sampai ' + tglPanjang(D.abs.meta.cutoff) : '';
    if (S.mode === 'bulan') return 'Skor gabungan tim dan anggota' + absCut;
    var lb = D.meta.labels[S.wk - 1] || '';
    return 'Rekap Minggu ' + S.wk + (lb ? ' (' + lb + ')' : '') + absCut;
  }
  function periodPicker() {
    var n = weekCount();
    var btns = '<button type="button" data-per="bulan" class="' + (S.mode === 'bulan' ? 'on' : '') + '">' + esc(D.meta.bulan.split(' ')[0] || 'Bulan ini') + '</button>';
    for (var i = 1; i <= n; i++) {
      btns += '<button type="button" data-per="m' + i + '" class="' + (S.mode === 'minggu' && S.wk === i ? 'on' : '') + '">M' + i + '</button>';
    }
    return '<div class="seg" role="group" aria-label="Pilih periode">' + btns + '</div>';
  }

  /* ---------- tindakan segera & peringatan dinamis ---------- */
  function collectAlerts() {
    var ps = people();
    var actions = [];
    var lowScore = 0, lowAbs = 0, otherWarn = 0;

    // 1. Absensi rendah
    var worstAbs = null;
    ps.forEach(function (p) {
      var st = absStat(p.nama);
      if (st && st.hari > 0) {
        var r = st.tepat / st.hari;
        if (r < 0.75) lowAbs++;
        if (!worstAbs || r < worstAbs.r) worstAbs = { nama: p.nama, r: r, st: st };
      }
    });
    if (worstAbs && worstAbs.r < 0.75) {
      actions.push({
        sev: worstAbs.r < 0.5 ? 'r' : 'y',
        title: 'Absensi ' + worstAbs.nama + ' paling rendah',
        desc: 'Hanya ' + worstAbs.st.tepat + ' dari ' + worstAbs.st.hari + ' hari tepat waktu (' + pct(worstAbs.r) + '); ' + worstAbs.st.telat + ' kali terlambat.',
        href: '#/anggota/' + worstAbs.nama.toLowerCase()
      });
    }

    // 2. Unggahan terlewat
    var missByExe = {}, missAcc = {};
    D.cek.forEach(function (c) {
      if (!inPeriod(c) || c.hasil !== 'Terlewat') return;
      // Atribusi mengikuti kolom "Minus untuk" (yang benar-benar kena poin), bukan eksekutor konten.
      minusNames(c).forEach(function (k) {
        missByExe[k] = (missByExe[k] || 0) + 1;
        missAcc[k] = missAcc[k] || {};
        missAcc[k][c.akun] = (missAcc[k][c.akun] || 0) + 1;
      });
    });
    var topMiss = null;
    Object.keys(missByExe).forEach(function (k) {
      if (!topMiss || missByExe[k] > topMiss.cnt) topMiss = { nama: k, cnt: missByExe[k] };
    });
    if (topMiss && topMiss.cnt > 0) {
      otherWarn++;
      var accs = missAcc[topMiss.nama] || {};
      var topAcc = Object.keys(accs).sort(function (a, b) { return accs[b] - accs[a]; })[0];
      actions.push({
        sev: topMiss.cnt >= 5 ? 'r' : 'y',
        title: 'Unggahan terlewat ' + topMiss.nama,
        desc: topMiss.cnt + ' unggahan terlewat' + (topAcc ? '; ' + accs[topAcc] + ' di antaranya akun ' + topAcc + '.' : '.'),
        href: '#/anggota/' + topMiss.nama.toLowerCase()
      });
    }

    // 3. Toko merugi
    var negStore = null;
    D.uang.forEach(function (u) {
      if (u.toko === 'Total 3 toko' || !/^selisih/i.test(u.jenis)) return;
      var v = valUang(u);
      if (v != null && v < 0 && (!negStore || v < negStore.v)) negStore = { toko: u.toko, v: v };
    });
    if (negStore) {
      otherWarn++;
      actions.push({
        sev: 'y',
        title: negStore.toko + ' masih merugi',
        desc: 'Selisih ' + rp(negStore.v) + '; pengeluaran melebihi omset pada periode ini.',
        href: '#/toko'
      });
    }

    // 4. Skor rendah (< 75)
    var lowList = [];
    ps.forEach(function (p) {
      var s = score(p);
      if (s != null && s < 75) { lowScore++; lowList.push({ nama: p.nama, s: s }); }
    });
    lowList.sort(function (a, b) { return a.s - b.s; });
    lowList.forEach(function (item) {
      if (actions.length < 3) {
        actions.push({
          sev: item.s < 60 ? 'r' : 'y',
          title: 'Skor ' + item.nama + ' di bawah target',
          desc: 'Skor periode ini ' + f1(item.s) + ' (di bawah ambang baik 75).',
          href: '#/anggota/' + item.nama.toLowerCase()
        });
      }
    });

    return {
      actions: actions.slice(0, 3),
      total: lowScore + lowAbs + otherWarn,
      lowScore: lowScore,
      lowAbs: lowAbs,
      otherWarn: otherWarn
    };
  }

  /* ---------- grafik SVG vektor ---------- */
  function svgTrendAll(ps, tim, n) {
    var W = 640, H = 370, L = 40, R = 18, T = 16, B = 32;
    var X = function (i) { return L + (W - L - R) * (i + 0.5) / n; };
    var Y = function (v) { return T + (H - T - B) * (1 - Math.max(0, Math.min(100, v)) / 100); };
    var g = '';
    [0, 20, 40, 60, 80, 100].forEach(function (v) {
      g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="#F1F5F9" stroke-width="1"/>';
      g += '<text x="' + (L - 10) + '" y="' + (Y(v) + 4) + '" text-anchor="end" font-size="12" fill="#94A3B8">' + v + '</text>';
    });
    for (var i = 0; i < n; i++) {
      g += '<text x="' + X(i) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="13" font-weight="600" fill="#64748B">M' + (i + 1) + '</text>';
    }
    g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(85) + '" y2="' + Y(85) + '" stroke="#0F766E" stroke-width="1.5" stroke-dasharray="5 5" opacity="0.65"/>';

    var series = [];
    if (tim) series.push({ nama: 'Rata-rata Tim', w: tim.w, c: '#0F766E', bold: true });
    ps.forEach(function (p) { series.push({ nama: p.nama, w: p.w, c: COLORS[p.nama] || p.warna || '#64748B', bold: false }); });

    series.forEach(function (ln) {
      var pts = [];
      for (var k = 0; k < n; k++) {
        if (ln.w[k] != null) pts.push([X(k), Y(ln.w[k]), ln.w[k]]);
      }
      if (!pts.length) return;
      g += '<polyline points="' + pts.map(function (pt) { return pt[0].toFixed(1) + ',' + pt[1].toFixed(1); }).join(' ') + '" fill="none" stroke="' + ln.c + '" stroke-width="' + (ln.bold ? 3 : 2) + '" stroke-linejoin="round" stroke-linecap="round"' + (ln.bold ? '' : ' opacity="0.9"') + '/>';
      pts.forEach(function (pt) {
        g += '<circle cx="' + pt[0].toFixed(1) + '" cy="' + pt[1].toFixed(1) + '" r="' + (ln.bold ? 4.5 : 3.5) + '" fill="#fff" stroke="' + ln.c + '" stroke-width="' + (ln.bold ? 2.5 : 2) + '"><title>' + esc(ln.nama) + ': ' + f1(pt[2]) + '</title></circle>';
      });
    });
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" style="display:block;font-family:inherit" xmlns="http://www.w3.org/2000/svg">' + g + '</svg>';
  }

  function svgTrendMember(p, tim, n) {
    var W = 620, H = 300, L = 40, R = 20, T = 20, B = 32;
    var X = function (i) { return L + (W - L - R) * (i + 0.5) / n; };
    var Y = function (v) { return T + (H - T - B) * (1 - Math.max(0, Math.min(100, v)) / 100); };
    var col = COLORS[p.nama] || '#D97706';
    var g = '<defs><linearGradient id="gm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + col + '" stop-opacity="0.16"/><stop offset="1" stop-color="' + col + '" stop-opacity="0"/></linearGradient></defs>';
    [0, 20, 40, 60, 80, 100].forEach(function (v) {
      g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="#F1F5F9"/>';
      g += '<text x="' + (L - 10) + '" y="' + (Y(v) + 4) + '" text-anchor="end" font-size="12" fill="#94A3B8">' + v + '</text>';
    });
    for (var i = 0; i < n; i++) {
      g += '<text x="' + X(i) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="13" font-weight="600" fill="#64748B">M' + (i + 1) + '</text>';
    }
    g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(85) + '" y2="' + Y(85) + '" stroke="#94A3B8" stroke-width="1.3" stroke-dasharray="5 5" opacity="0.7"/>';

    var mPts = [];
    for (var k = 0; k < n; k++) if (p.w[k] != null) mPts.push([X(k), Y(p.w[k]), p.w[k], k]);
    if (mPts.length >= 2) {
      var poly = mPts[0][0].toFixed(1) + ',' + Y(0).toFixed(1) + ' ' +
        mPts.map(function (pt) { return pt[0].toFixed(1) + ',' + pt[1].toFixed(1); }).join(' ') + ' ' +
        mPts[mPts.length - 1][0].toFixed(1) + ',' + Y(0).toFixed(1);
      g += '<polygon points="' + poly + '" fill="url(#gm)"/>';
    }
    if (tim) {
      var tPts = [];
      for (var j = 0; j < n; j++) if (tim.w[j] != null) tPts.push([X(j), Y(tim.w[j]), tim.w[j]]);
      if (tPts.length) {
        g += '<polyline points="' + tPts.map(function (pt) { return pt[0].toFixed(1) + ',' + pt[1].toFixed(1); }).join(' ') + '" fill="none" stroke="#0F766E" stroke-width="2.3" stroke-dasharray="6 5" stroke-linejoin="round"/>';
        tPts.forEach(function (pt) {
          g += '<circle cx="' + pt[0].toFixed(1) + '" cy="' + pt[1].toFixed(1) + '" r="4" fill="#fff" stroke="#0F766E" stroke-width="2"/>';
          g += '<text x="' + pt[0].toFixed(1) + '" y="' + (pt[1] - 10).toFixed(1) + '" text-anchor="middle" font-size="11.5" font-weight="600" fill="#0F766E">' + f1(pt[2]) + '</text>';
        });
      }
    }
    if (mPts.length) {
      g += '<polyline points="' + mPts.map(function (pt) { return pt[0].toFixed(1) + ',' + pt[1].toFixed(1); }).join(' ') + '" fill="none" stroke="' + col + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>';
      mPts.forEach(function (pt) {
        var dy = (tim && tim.w[pt[3]] != null && pt[2] > tim.w[pt[3]] + 4) ? -12 : 20;
        g += '<circle cx="' + pt[0].toFixed(1) + '" cy="' + pt[1].toFixed(1) + '" r="5" fill="#fff" stroke="' + col + '" stroke-width="2.5"/>';
        g += '<text x="' + pt[0].toFixed(1) + '" y="' + (pt[1] + dy).toFixed(1) + '" text-anchor="middle" font-size="12" font-weight="700" fill="' + col + '">' + f1(pt[2]) + '</text>';
      });
    }
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" style="display:block;font-family:inherit" xmlns="http://www.w3.org/2000/svg">' + g + '</svg>';
  }

  function svgAbsChart(rows) {
    var W = 560, H = 290, L = 86, R = 48, T = 16, B = 24;
    var rowH = (H - T - B) / Math.max(rows.length, 1);
    var g = '';
    [0, 25, 50, 75, 100].forEach(function (v) {
      var x = L + (W - L - R) * v / 100;
      g += '<line x1="' + x + '" x2="' + x + '" y1="' + T + '" y2="' + (H - B) + '" stroke="#F1F5F9"/>';
      g += '<text x="' + x + '" y="' + (H - 6) + '" text-anchor="middle" font-size="11" fill="#94A3B8">' + v + '%</text>';
    });
    rows.forEach(function (r, idx) {
      var y = T + idx * rowH + 6;
      var w1 = (W - L - R) * Math.min(1, Math.max(0, r.tepatPct || 0));
      var w2 = (W - L - R) * Math.min(1, Math.max(0, r.jamPct || 0));
      var c1 = (r.tepatPct || 0) >= 0.85 ? '#059669' : (r.tepatPct || 0) >= 0.7 ? '#D97706' : '#E11D48';
      g += '<text x="' + (L - 12) + '" y="' + (y + 18) + '" text-anchor="end" font-size="13" font-weight="600" fill="#0F172A">' + esc(r.nama) + '</text>';
      g += '<rect x="' + L + '" y="' + y + '" width="' + (W - L - R) + '" height="11" rx="5.5" fill="#F1F5F9"/>';
      g += '<rect x="' + L + '" y="' + y + '" width="' + w1.toFixed(1) + '" height="11" rx="5.5" fill="' + c1 + '"/>';
      g += '<text x="' + (L + w1 + 7).toFixed(1) + '" y="' + (y + 9.5) + '" font-size="11" font-weight="600" fill="#475569">' + pct(r.tepatPct) + '</text>';

      g += '<rect x="' + L + '" y="' + (y + 16) + '" width="' + (W - L - R) + '" height="11" rx="5.5" fill="#F1F5F9"/>';
      g += '<rect x="' + L + '" y="' + (y + 16) + '" width="' + w2.toFixed(1) + '" height="11" rx="5.5" fill="#0F766E" opacity="0.72"/>';
      g += '<text x="' + (L + w2 + 7).toFixed(1) + '" y="' + (y + 25.5) + '" font-size="11" font-weight="600" fill="#64748B">' + pct(r.jamPct) + '</text>';
    });
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" style="display:block;font-family:inherit" xmlns="http://www.w3.org/2000/svg">' + g + '</svg>';
  }

  /* ---------- TAB 1: RINGKASAN ---------- */
  function viewRingkasan() {
    var ps = people();
    var tim = D.orang['Tim'];
    var n = weekCount();
    var scTim = score(tim);
    var gTim = grade(scTim);
    var absT = absTeam();
    var todoT = todoTeam();
    var alerts = collectAlerts();

    var sorted = ps.slice().sort(function (a, b) { return (score(b) || -1) - (score(a) || -1); });

    // Panel Perlu Tindakan Segera
    var aksiHtml = '';
    if (alerts.actions.length) {
      aksiHtml = '<section class="card aksi"><div class="aksi-hd"><span class="dot r" style="margin:0"></span><h2>Perlu Tindakan Segera</h2><p>· ' + alerts.actions.length + ' poin paling mendesak pada periode ini</p></div><ul>' +
        alerts.actions.map(function (a) {
          return '<li class="click" data-go="' + esc(a.href) + '"><span class="dot ' + a.sev + '"></span><div><b>' + esc(a.title) + '</b><span>' + esc(a.desc) + '</span></div></li>';
        }).join('') + '</ul></section>';
    } else {
      aksiHtml = '<section class="card aksi"><div class="aksi-hd"><span class="dot g" style="margin:0"></span><h2>Kondisi Tim Aman</h2><p>· Tidak ada peringatan mendesak pada periode ini</p></div></section>';
    }

    // 4 Kartu Metrik
    var diffTarget = scTim != null ? (scTim >= 85 ? 'Melampaui target 85 (+' + f1(scTim - 85) + ' poin)' : 'Target 85 · kurang ' + f1(85 - scTim) + ' poin') : 'Belum ada data skor';
    var absBadge = !absT || absT.rate == null ? ['Belum ada data', 'b-neu'] : absT.rate >= 0.85 ? ['Baik', 'b-ok'] : absT.rate >= 0.7 ? ['Perlu perhatian', 'b-warn'] : ['Rendah', 'b-bad'];
    var absBarCls = !absT || absT.rate == null ? '' : absT.rate >= 0.85 ? 'g' : absT.rate >= 0.7 ? 'y' : 'r';
    var alertBadge = alerts.total >= 5 ? ['Tinggi', 'b-bad'] : alerts.total >= 2 ? ['Perlu perhatian', 'b-warn'] : ['Aman', 'b-ok'];

    var metsHtml = '<section class="mets">' +
      '<div class="card met"><div class="k"><span>Skor Tim</span><span class="badge ' + gTim.c + '">' + gTim.t + '</span></div>' +
      '<div class="v">' + f1(scTim) + '<small>/100</small></div><div class="d">' + esc(diffTarget) + '</div>' +
      '<div class="bar"><i style="width:' + (scTim ? Math.min(100, scTim) : 0).toFixed(1) + '%"></i></div></div>' +

      '<div class="card met met-klik" role="button" tabindex="0" data-klik="absensi" aria-label="Absensi Tepat Waktu — buka tab Absensi &amp; Jam"><div class="k"><span>Absensi Tepat Waktu</span><span class="met-kr"><span class="badge ' + absBadge[1] + '">' + absBadge[0] + '</span><span class="met-go" aria-hidden="true"><svg viewBox="0 0 20 20"><path d="M7.5 4.5 13 10l-5.5 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span></span></div>' +
      '<div class="v">' + (absT && absT.rate != null ? f1(absT.rate * 100) + '<small>%</small>' : '—') + '</div>' +
      '<div class="d">' + (absT ? absT.tepat + ' dari ' + absT.hari + ' hari hadir tepat waktu' : 'Data absensi belum tersedia') + '</div>' +
      '<div class="bar"><i class="' + absBarCls + '" style="width:' + (absT && absT.rate != null ? (absT.rate * 100).toFixed(1) : 0) + '%"></i></div></div>' +

      '<div class="card met met-klik" role="button" tabindex="0" data-klik="progres" aria-haspopup="dialog" aria-label="Progres Pekerjaan — lihat pekerjaan per anggota"><div class="k"><span>Progres Pekerjaan</span><span class="met-kr"><span class="badge b-neu">' + pct(todoT.pct) + '</span><span class="met-go" aria-hidden="true"><svg viewBox="0 0 20 20"><path d="M7.5 4.5 13 10l-5.5 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span></span></div>' +
      '<div class="v">' + todoT.done + '<small>/' + todoT.qty + '</small></div>' +
      '<div class="d">Pekerjaan selesai dari total daftar kerja</div>' +
      '<div class="bar"><i style="width:' + (todoT.pct != null ? (todoT.pct * 100).toFixed(1) : 0) + '%"></i></div></div>' +

      '<div class="card met met-klik" role="button" tabindex="0" data-klik="peringatan" aria-haspopup="dialog" aria-label="Peringatan Aktif — lihat siapa dan alasan pemicunya"><div class="k"><span>Peringatan Aktif</span><span class="met-kr"><span class="badge ' + alertBadge[1] + '">' + alertBadge[0] + '</span><span class="met-go" aria-hidden="true"><svg viewBox="0 0 20 20"><path d="M7.5 4.5 13 10l-5.5 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span></span></div>' +
      '<div class="v">' + alerts.total + '<small>poin</small></div>' +
      '<div class="d">' + alerts.lowScore + ' anggota di bawah 75 · absensi · unggahan</div>' +
      '<div class="chips">' +
      (alerts.lowScore ? '<span class="badge b-bad">' + alerts.lowScore + ' skor</span>' : '') +
      (alerts.lowAbs ? '<span class="badge b-warn">' + alerts.lowAbs + ' absensi</span>' : '') +
      (alerts.otherWarn ? '<span class="badge b-warn">' + alerts.otherWarn + ' unggahan &amp; toko</span>' : '') +
      (!alerts.total ? '<span class="badge b-ok">Semua aman</span>' : '') +
      '</div></div></section>';

    // Tabel Peringkat
    var wkHeads = '';
    for (var i = 1; i <= n; i++) wkHeads += '<th class="hide-sm">M' + i + '</th>';
    var tblRows = sorted.map(function (p, idx) {
      var sc = score(p);
      var gr = grade(sc);
      var wkCells = '';
      for (var k = 0; k < n; k++) {
        var v = p.w[k];
        wkCells += '<td class="hide-sm ' + (v != null && v < 60 ? 'txt-bad' : (v == null ? 'mut' : '')) + '">' + f1(v) + '</td>';
      }
      return '<tr class="row-click" data-go="#/anggota/' + p.nama.toLowerCase() + '">' +
        '<td><div class="who"><span class="rk">' + (idx + 1) + '</span>' + avatar(p.nama) + '<div><b>' + esc(p.nama) + '</b><small>' + esc(p.peran) + '</small></div></div></td>' +
        wkCells +
        '<td><div class="skor"><div class="mini"><i style="width:' + (sc != null ? Math.min(100, sc) : 0).toFixed(1) + '%;background:' + barColor(sc) + '"></i></div><b>' + f1(sc) + '</b></div></td>' +
        '<td><span class="badge ' + gr.c + '">' + gr.t + '</span></td></tr>';
    }).join('');

    var timCells = '';
    for (var j = 0; j < n; j++) timCells += '<td class="hide-sm" style="font-weight:600">' + f1(tim ? tim.w[j] : null) + '</td>';
    var timRow = '<tr class="row-sum"><td><div class="who"><span class="rk"></span><div class="team-ico">Tim</div><div><b>Rata-rata Tim</b><small>' + ps.length + ' anggota</small></div></div></td>' +
      timCells +
      '<td><div class="skor"><div class="mini"><i style="width:' + (scTim != null ? Math.min(100, scTim) : 0).toFixed(1) + '%;background:#0F766E"></i></div><b>' + f1(scTim) + '</b></div></td>' +
      '<td><span class="badge ' + gTim.c + '">' + gTim.t + '</span></td></tr>';

    var legendHtml = '<div class="legend"><span><i style="background:#0F766E;height:4px"></i>Rata-rata Tim</span><span><i class="dash"></i>Target 85</span>' +
      sorted.map(function (p) { return '<span><i style="background:' + (COLORS[p.nama] || '#64748B') + '"></i>' + esc(p.nama) + '</span>'; }).join('') + '</div>';

    return '<div class="page-head"><div><h1>Ringkasan Performa — ' + esc(D.meta.bulan) + '</h1><div class="sub">' + esc(periodSubtitle()) + '</div>' +
      '<span class="upd-pill upd-mobile-inline"><i></i>' + esc(formatUpdated(D.meta.updated)) + '</span></div>' + periodPicker() + '</div>' +
      aksiHtml + metsHtml +
      '<section class="grid2">' +
      '<div class="card"><div class="card-head"><h2>Peringkat &amp; Skor Anggota Tim</h2><small>Klik anggota untuk detail</small></div>' +
      '<div class="tbl-wrap"><table style="margin-top:6px"><thead><tr><th>Anggota</th>' + wkHeads + '<th>' + (S.mode === 'bulan' ? 'Skor Akhir' : 'Skor M' + S.wk) + '</th><th>Status</th></tr></thead><tbody>' + tblRows + timRow + '</tbody></table></div></div>' +
      '<div class="card"><div class="card-head"><h2>Grafik Tren Skor Mingguan (M1–M' + n + ')</h2><small>Skor 0–100</small></div>' +
      legendHtml + '<div class="chart">' + svgTrendAll(sorted, tim, n) + '</div></div></section>';
  }

  /* ---------- TAB 2: PER ANGGOTA ---------- */
  function buildEvaluasi(p, stAbs, kpis) {
    var ev = [];
    var n = weekCount();
    // 1. Cek minggu terendah
    var minW = null;
    for (var i = 0; i < n; i++) {
      if (p.w[i] != null && (!minW || p.w[i] < minW.v)) minW = { w: i + 1, v: p.w[i] };
    }
    if (minW && minW.v < 75) {
      var lastV = p.w[n - 1];
      ev.push({
        cls: minW.v < 60 ? 'b-bad' : 'b-warn', ic: '!',
        t: 'Skor turun di Minggu ' + minW.w,
        d: 'Skor tercatat ' + f1(minW.v) + ' pada M' + minW.w + (lastV != null && minW.w < n ? '. Kembali ke ' + f1(lastV) + ' di M' + n + '.' : '.')
      });
    }
    // 2. Komponen lemah (< 75%)
    kpis.forEach(function (k) {
      var c = capOf(k);
      if (c != null && c < 0.75 && ev.length < 4) {
        ev.push({
          cls: c < 0.6 ? 'b-bad' : 'b-warn', ic: '!',
          t: k.kpi + ' masih di bawah target',
          d: 'Capaian ' + pct(c) + (k.tpct ? ' dari target ' + pct(k.tpct) : '') + (function () { var t = capTextKpi(k); return t && t !== 'Belum ada data' ? ' (' + t + ').' : '.'; })()
        });
      }
    });
    // 3. Absensi
    if (stAbs && stAbs.hari > 0) {
      var rate = stAbs.tepat / stAbs.hari;
      if (stAbs.telat > 0 && rate < 0.85) {
        ev.push({
          cls: rate < 0.6 ? 'b-bad' : 'b-warn', ic: '!',
          t: 'Keterlambatan absensi',
          d: stAbs.telat + ' kali terlambat dengan total ' + stAbs.telatMnt + ' menit; ketepatan ' + pct(rate) + '.'
        });
      } else if (stAbs.telat === 0) {
        ev.push({
          cls: 'b-ok', ic: '✓',
          t: 'Absensi sangat disiplin',
          d: stAbs.tepat + ' dari ' + stAbs.hari + ' hari hadir tepat waktu tanpa keterlambatan.'
        });
      }
    }
    // 4. Kekuatan (komponen >= 95%)
    kpis.forEach(function (k) {
      var c = capOf(k);
      if (c != null && c >= 0.95 && ev.length < 5) {
        ev.push({
          cls: 'b-ok', ic: '✓',
          t: k.kpi + ' tercapai optimal',
          d: 'Capaian ' + pct(c) + (function () { var t = capTextKpi(k); return t && t !== 'Belum ada data' ? ' (' + t + ').' : '.'; })()
        });
      }
    });
    if (!ev.length) {
      ev.push({ cls: 'b-neu', ic: 'i', t: 'Belum cukup data evaluasi', d: 'Data komponen KPI untuk periode ini masih berjalan.' });
    }
    return ev.slice(0, 5);
  }

  function minusNames(c) {
    if (!c || !c.minus) return [];
    return String(c.minus).replace(/\(eksekutor belum jelas\)/g, '').split('+').map(function (x) { return x.trim(); }).filter(Boolean);
  }
  function renderSubDetail(p, stAbs) {
    var nama = p.nama;
    var tabs = [
      { id: 'absensi', lb: 'Rekap Absensi' },
      { id: 'item', lb: 'Rincian Item Kerja' }
    ];
    if (nama === 'Ega') {
      tabs.push({ id: 'uang', lb: 'Omset Toko' });
    } else {
      tabs.push({ id: 'cek', lb: 'Cek Unggahan' });
    }
    if (nama === 'Hakim') {
      tabs.push({ id: 'ads', lb: 'Iklan Meta' });
    }
    var valid = tabs.some(function (t) { return t.id === S.sub; });
    if (!valid) S.sub = 'absensi';

    var btnHtml = tabs.map(function (t) {
      return '<button type="button" data-sub="' + t.id + '" class="' + (S.sub === t.id ? 'on' : '') + '">' + t.lb + '</button>';
    }).join('');

    var filterHtml = '';
    var bodyHtml = '';

    if (S.sub === 'absensi') {
      if (!stAbs || !stAbs.rows.length) {
        bodyHtml = '<div class="note-box">Belum ada catatan absensi untuk periode ini.</div>';
      } else {
        var rws = stAbs.rows.slice().reverse().map(function (r) {
          var k = r.ket.toLowerCase();
          var stTag = k === 'alpa' ? '<span class="badge b-bad">Alpa</span>' :
            (k && k !== 'hadir') ? '<span class="badge b-neu">' + esc(r.ket) + '</span>' :
            /^tepat/i.test(r.status) ? '<span class="badge b-ok">' + esc(r.status) + '</span>' :
            /^terlambat/i.test(r.status) ? '<span class="badge b-warn">' + esc(r.status) + '</span>' :
            '<span class="badge b-neu">Belum diisi</span>';
          var ckTag = !r.cukup || r.cukup === '—' ? '<span class="mut">—</span>' :
            /^cukup/i.test(r.cukup) ? '<span class="badge b-ok">' + esc(r.cukup) + '</span>' :
            '<span class="badge b-warn">' + esc(r.cukup) + '</span>';
          return '<tr><td><b>' + ddmm(r.date) + '</b></td><td>' + esc(r.masuk || '—') + '</td><td>' + esc(r.pulang || '—') + '</td><td class="hide-sm">' + esc(r.wajib || '—') + '</td><td>' + esc(r.jam || '—') + '</td><td>' + stTag + '</td><td>' + ckTag + '</td></tr>';
        }).join('');
        bodyHtml = '<div class="tbl-wrap"><table><thead><tr><th>Tanggal</th><th>Masuk</th><th>Pulang</th><th class="hide-sm">Wajib Pulang</th><th>Durasi</th><th>Ketepatan</th><th>Kecukupan Jam</th></tr></thead><tbody>' + rws + '</tbody></table></div>';
      }
    } else if (S.sub === 'item') {
      filterHtml = '<div class="filter-row"><input class="inp" id="item-q" type="search" placeholder="Cari komponen atau keterangan…" value="' + esc(S.q) + '"></div>';
      var q = S.q.trim().toLowerCase();
      var list = D.item.filter(function (it) {
        if (it.nama !== nama || !inPeriod(it)) return false;
        if (q && (it.kpi + ' ' + it.ket + ' ' + it.sumber).toLowerCase().indexOf(q) < 0) return false;
        return true;
      }).slice().reverse();
      if (!list.length) {
        bodyHtml = '<div class="note-box">Tidak ada item kerja yang cocok untuk periode ini.</div>';
      } else {
        var lim = S.showAll ? list.length : Math.min(list.length, 30);
        var iRows = list.slice(0, lim).map(function (it) {
          return '<tr><td>' + ddmm(it.date) + '</td><td class="l"><b>' + esc(it.kpi) + '</b></td><td class="l" style="color:var(--text-2)">' + esc(it.ket || '—') + '</td><td>' + (it.pembagi ? f2(it.nilai) + '/' + f2(it.pembagi) : (it.nilai != null ? f2(it.nilai) : '—')) + '</td><td class="hide-sm" style="color:var(--muted);font-size:12.5px">' + esc(it.sumber || '—') + '</td></tr>';
        }).join('');
        bodyHtml = '<div class="tbl-wrap"><table><thead><tr><th>Tanggal</th><th class="l">Komponen</th><th class="l">Keterangan</th><th>Capaian</th><th class="hide-sm">Sumber</th></tr></thead><tbody>' + iRows + '</tbody></table></div>' +
          (list.length > 30 ? '<button type="button" class="more-btn" id="toggle-all">' + (S.showAll ? 'Tampilkan lebih ringkas' : 'Tampilkan semua (' + list.length + ' item)') + '</button>' : '');
      }
    } else if (S.sub === 'cek') {
      filterHtml = '<div class="filter-row"><select class="sel" id="cek-st">' +
        ['semua', 'Tepat waktu', 'Terlambat', 'Terlewat', 'Belum jatuh tempo'].map(function (v) {
          return '<option value="' + v + '"' + (S.cekSt === v ? ' selected' : '') + '>' + (v === 'semua' ? 'Semua status' : v) + '</option>';
        }).join('') + '</select></div>';
      var cList = D.cek.filter(function (c) {
        if (!inPeriod(c)) return false;
        if (nama !== 'Hakim') {
          var kena = minusNames(c).indexOf(nama) >= 0;
          // Baris eksekutor yang terlambat/terlewat karena unggahan (bukan karena setoran) tidak ditampilkan di panel anggota tsb.
          if (!kena && (c.exe !== nama || c.hasil === 'Terlewat' || c.hasil === 'Terlambat')) return false;
        }
        if (S.cekSt !== 'semua' && c.hasil !== S.cekSt) return false;
        return true;
      }).slice().reverse();
      if (!cList.length) {
        bodyHtml = '<div class="note-box">Tidak ada data cek unggahan pada filter ini.</div>';
      } else {
        var cLim = S.showAll ? cList.length : Math.min(cList.length, 30);
        var cRows = cList.slice(0, cLim).map(function (c) {
          var bc = c.hasil === 'Tepat waktu' ? 'b-ok' : c.hasil === 'Terlambat' ? 'b-warn' : c.hasil === 'Terlewat' ? 'b-bad' : 'b-neu';
          var hc = (c.statusH1 === 'Siap H-1' || c.statusH1.indexOf('Siap (aturan Des') === 0) ? 'b-ok' : c.statusH1 === 'Telat (setor di hari H)' ? 'b-warn' : (c.statusH1 === 'Telat/Belum setor' || c.statusH1 === 'Setoran tidak valid') ? 'b-bad' : 'b-neu';
          var h1Txt = c.statusH1 ? '<span class="badge ' + hc + '">' + esc(c.statusH1) + '</span>' + (c.tglSetor ? ' <span class="mut">' + ddmm(c.tglSetor) + '</span>' : '') : '—';
          var mnTxt = c.minus ? '<span class="mut">' + esc(c.minus) + '</span>' : '—';
          return '<tr><td>' + ddmm(c.date) + ' <span class="mut">' + esc(c.hari) + '</span></td><td class="l"><b>' + esc(c.akun) + '</b></td><td class="l">' + esc(c.jenis) + '</td><td class="hide-sm">' + esc(c.exe || '—') + '</td><td>' + esc(c.jam || '—') + '</td><td><span class="badge ' + bc + '">' + esc(c.hasil) + '</span></td><td class="hide-sm">' + h1Txt + '</td><td class="hide-sm">' + mnTxt + '</td></tr>';
        }).join('');
        bodyHtml = '<div class="tbl-wrap"><table><thead><tr><th>Tanggal</th><th class="l">Akun</th><th class="l">Jenis</th><th class="hide-sm">Pelaksana</th><th>Jam Tayang</th><th>Status Unggah</th><th class="hide-sm">Kesiapan konten</th><th class="hide-sm">Minus Untuk</th></tr></thead><tbody>' + cRows + '</tbody></table></div>' +
          (cList.length > 30 ? '<button type="button" class="more-btn" id="toggle-all">' + (S.showAll ? 'Tampilkan lebih ringkas' : 'Tampilkan semua (' + cList.length + ' baris)') + '</button>' : '');
      }
    } else if (S.sub === 'ads') {
      if (!D.ads.length) {
        bodyHtml = '<div class="note-box">Belum ada data Iklan Meta.</div>';
      } else {
        var n = weekCount();
        var wh = '';
        for (var i = 1; i <= n; i++) wh += '<th>M' + i + '</th>';
        var aRows = D.ads.map(function (a) {
          var wc = '';
          for (var k = 0; k < n; k++) {
            var v = a.w[k] || '—';
            var bc = /✓/.test(v) ? 'b-ok' : /✗/.test(v) ? 'b-bad' : 'b-neu';
            wc += '<td><span class="badge ' + bc + '">' + esc(v) + '</span></td>';
          }
          return '<tr><td><b>' + esc(a.akun) + '</b></td>' + wc + '<td><b>' + esc(a.month || '—') + '</b></td><td>' + rp(a.biayaMonth) + '</td></tr>';
        }).join('');
        bodyHtml = '<div class="tbl-wrap"><table><thead><tr><th>Akun Iklan</th>' + wh + '<th>Rekap Bulan</th><th>Total Biaya</th></tr></thead><tbody>' + aRows + '</tbody></table></div>';
      }
    } else if (S.sub === 'uang') {
      bodyHtml = renderStoreTable();
    }

    return '<section class="card" style="margin-top:16px"><div class="subtabs"><div class="subtab-btns">' + btnHtml + '</div>' + filterHtml + '</div>' + bodyHtml + '</section>';
  }

  function viewAnggota() {
    var ps = people();
    var p = D.orang[S.member] || ps[0];
    if (!p) return '<div class="err-box">Data anggota tidak ditemukan.</div>';
    S.member = p.nama;
    var tim = D.orang['Tim'];
    var n = weekCount();

    var sorted = ps.slice().sort(function (a, b) { return (score(b) || -1) - (score(a) || -1); });
    var rank = sorted.findIndex(function (x) { return x.nama === p.nama; }) + 1;
    var sc = score(p);
    var scTim = score(tim);
    var gr = grade(sc);
    var stAbs = absStat(p.nama);
    var td = D.todo[p.nama];
    var kpis = D.kpi.filter(function (k) { return k.nama === p.nama; });

    var picker = ps.map(function (x) {
      return '<a href="#/anggota/' + x.nama.toLowerCase() + '" class="pk ' + (x.nama === p.nama ? 'on' : '') + '">' + avatar(x.nama, 'ava-sm') + '<span>' + esc(x.nama) + '</span></a>';
    }).join('');

    var diffTxt = (sc != null && scTim != null)
      ? (sc >= scTim ? f1(sc - scTim) + ' poin di atas rata-rata tim' : f1(scTim - sc) + ' poin di bawah rata-rata tim')
      : 'Belum ada pembanding tim';

    var absPct = stAbs && stAbs.hari ? stAbs.tepat / stAbs.hari : null;
    var jamText = stAbs && stAbs.ja != null ? f2(stAbs.ja) + '<small> jam</small>' : '—';
    var jamSub = stAbs && stAbs.jw != null ? 'Wajib ' + f2(stAbs.jw) + ' jam · terpenuhi ' + pct(stAbs.pct) : 'Belum ada data jam kerja';

    var profHtml = '<section class="card prof">' +
      '<div class="prof-p">' + avatar(p.nama, 'ava-lg') + '<div><h2>' + esc(p.nama) + '</h2><small>' + esc(p.peran) + '</small>' +
      '<div class="prof-badges"><span class="badge ' + gr.c + '">Peringkat ' + rank + ' dari ' + ps.length + '</span><span class="badge ' + gr.c + '">' + gr.t + '</span></div></div></div>' +
      '<div class="prof-m"><div class="k">Skor ' + (S.mode === 'bulan' ? esc(D.meta.bulan.split(' ')[0]) : 'Minggu ' + S.wk) + '</div><div class="v">' + f1(sc) + '<small>/100</small></div><div class="d">' + esc(diffTxt) + '</div></div>' +
      '<div class="prof-m"><div class="k">Absensi Tepat Waktu</div><div class="v">' + (absPct != null ? f1(absPct * 100) + '<small>%</small>' : '—') + '</div><div class="d">' + (stAbs ? stAbs.tepat + ' dari ' + stAbs.hari + ' hari · ' + stAbs.telat + ' kali terlambat' : 'Belum ada data') + '</div></div>' +
      '<div class="prof-m"><div class="k">Jam Kerja</div><div class="v">' + jamText + '</div><div class="d">' + esc(jamSub) + '</div></div>' +
      '<div class="prof-m"><div class="k">Progres Pekerjaan</div><div class="v">' + (td ? td.done + '<small>/' + td.qty + '</small>' : '—') + '</div><div class="d">' + (td && td.qty ? pct(td.done / td.qty) + ' daftar kerja selesai' : 'Belum ada data') + '</div></div>' +
      '</section>';

    var evList = buildEvaluasi(p, stAbs, kpis).map(function (e) {
      return '<li><span class="ic ' + e.cls + '">' + e.ic + '</span><div><b>' + esc(e.t) + '</b><span class="t">' + esc(e.d) + '</span></div></li>';
    }).join('');

    var kpiRows = kpis.map(function (k) {
      var c = capOf(k);
      var st = statusKpi(c, k.tpct);
      var ket = capTextKpi(k);
      var capCell = c == null ? '<span class="mut">—</span>' :
        '<div class="skor"><div class="mini" style="width:86px"><i style="width:' + Math.min(100, c * 100).toFixed(1) + '%;background:' + barColor(c * 100) + '"></i></div><b>' + pct(c) + '</b></div>';
      var bobotCell = k.bobot > 0 ? k.bobot + '%' : '<span class="badge b-neu">Rincian</span>';
      return '<tr><td><b style="font-weight:600">' + esc(k.kpi) + '</b><small style="display:block;color:var(--muted);font-size:12px;margin-top:2px">' + esc(k.target || '') + '</small></td>' +
        '<td>' + bobotCell + '</td><td>' + capCell + '</td><td class="hide-sm" style="color:var(--muted);font-size:12.5px">' + esc(ket) + '</td><td><span class="badge ' + st.c + '">' + st.t + '</span></td></tr>';
    }).join('');

    return '<div class="page-head"><div><h1>Performa Per Anggota — ' + esc(D.meta.bulan) + '</h1><div class="sub">Rincian skor, komponen KPI, absensi, dan poin evaluasi tiap anggota</div></div>' + periodPicker() + '</div>' +
      '<div class="pk-row">' + picker + '</div>' + profHtml +
      '<section class="grid2-eq" style="margin-bottom:16px">' +
      '<div class="card"><div class="card-head"><h2>Tren Skor Mingguan ' + esc(p.nama) + ' dibanding Rata-rata Tim</h2><small>Skor 0–100</small></div>' +
      '<div class="legend"><span><i style="background:' + (COLORS[p.nama] || '#D97706') + ';height:4px"></i>' + esc(p.nama) + '</span><span><i style="background:#0F766E"></i>Rata-rata Tim</span><span><i class="dash"></i>Target 85</span></div>' +
      '<div class="chart">' + svgTrendMember(p, tim, n) + '</div></div>' +
      '<div class="card"><div class="card-head"><h2>Poin Evaluasi</h2><small>Disusun otomatis dari data</small></div><ul class="ev">' + evList + '</ul></div>' +
      '</section>' +
      '<section class="card"><div class="card-head"><h2>Rincian Komponen KPI</h2><small>Bobot dan capaian periode ini</small></div>' +
      '<div class="tbl-wrap"><table style="margin-top:6px"><thead><tr><th>Komponen</th><th>Bobot</th><th>Capaian</th><th class="hide-sm">Keterangan</th><th>Status</th></tr></thead><tbody>' + kpiRows + '</tbody></table></div></section>' +
      renderSubDetail(p, stAbs);
  }

  /* ---------- TAB 3: ABSENSI & JAM ---------- */
  function viewAbsensi() {
    if (!D.abs) {
      return '<div class="page-head"><div><h1>Absensi &amp; Jam Kerja</h1></div></div><div class="card note-box">Data absensi belum tersedia pada snapshot ini.</div>';
    }
    var ps = people();
    var absT = absTeam();
    var chartRows = [];

    var tblRows = ps.map(function (p) {
      var st = absStat(p.nama);
      var jr = D.abs.jam[p.nama];
      var jamResmi = jr ? jr.masuk + '–' + jr.pulang : '09:00–17:00';
      var tPct = st && st.hari ? st.tepat / st.hari : null;
      var jPct = st ? st.pct : null;
      chartRows.push({ nama: p.nama, tepatPct: tPct, jamPct: jPct });
      var stB = tPct == null ? ['Belum ada data', 'b-neu'] : tPct >= 0.85 ? ['Disiplin', 'b-ok'] : tPct >= 0.65 ? ['Perlu perhatian', 'b-warn'] : ['Evaluasi', 'b-bad'];
      return '<tr class="row-click" data-go="#/anggota/' + p.nama.toLowerCase() + '">' +
        '<td><div class="who">' + avatar(p.nama) + '<div><b>' + esc(p.nama) + '</b><small>' + esc(p.peran) + '</small></div></div></td>' +
        '<td>' + esc(jamResmi) + '</td>' +
        '<td>' + (st ? st.hari : 0) + ' hari</td>' +
        '<td><b>' + (st ? st.tepat : 0) + '</b> <span class="mut">(' + pct(tPct) + ')</span></td>' +
        '<td class="' + (st && st.telat >= 5 ? 'txt-bad' : '') + '">' + (st ? st.telat + '×' + (st.telatMnt ? ' · ' + st.telatMnt + ' mnt' : '') : '—') + '</td>' +
        '<td><b>' + (st ? f2(st.ja) : '—') + '</b><span class="mut">/' + (st ? f2(st.jw) : '—') + ' jam</span></td>' +
        '<td>' + (st ? st.kurang : 0) + ' hari</td>' +
        '<td><span class="badge ' + stB[1] + '">' + stB[0] + '</span></td></tr>';
    }).join('');

    var m = D.abs.meta;
    var tol = m.tol == null ? 10 : m.tol;
    var ef = m.efektif || 8;
    var aturan = 'Tepat waktu = hadir kurang dari ' + tol + ' menit setelah jam masuk resmi masing-masing (Hakim, Edu, Ega 09.00; Novri 11.00; Yudhis 07.00). Mulai menit ke-' + tol + ' dihitung terlambat dari jam resmi. Wajib pulang = jam masuk + ' + ef + ' jam efektif tanpa potongan istirahat. Izin, sakit, dan cuti tidak mengurangi persentase; alpa dihitung 0 jam. Data terpotong sampai ' + tglPanjang(m.cutoff) + '.';

    return '<div class="page-head"><div><h1>Absensi &amp; Jam Kerja — ' + esc(D.meta.bulan) + '</h1><div class="sub">' + esc(periodSubtitle()) + '</div></div>' + periodPicker() + '</div>' +
      '<section class="mets">' +
      '<div class="card met"><div class="k"><span>Absensi Tepat Waktu Tim</span><span class="badge ' + (absT.rate >= 0.85 ? 'b-ok' : 'b-warn') + '">' + pct(absT.rate) + '</span></div><div class="v">' + absT.tepat + '<small>/' + absT.hari + ' hari</small></div><div class="d">Total kehadiran tepat waktu tim</div><div class="bar"><i class="' + (absT.rate >= 0.85 ? 'g' : 'y') + '" style="width:' + (absT.rate != null ? (absT.rate * 100).toFixed(1) : 0) + '%"></i></div></div>' +
      '<div class="card met"><div class="k"><span>Total Keterlambatan</span><span class="badge ' + (absT.telat > 10 ? 'b-bad' : 'b-warn') + '">' + absT.telat + ' kali</span></div><div class="v">' + absT.telatMnt + '<small> menit</small></div><div class="d">Akumulasi menit terlambat seluruh tim</div><div class="bar"><i class="r" style="width:' + Math.min(100, absT.telat * 4) + '%"></i></div></div>' +
      '<div class="card met"><div class="k"><span>Pemenuhan Jam Kerja</span><span class="badge b-ok">' + pct(absT.jamPct) + '</span></div><div class="v">' + f1(absT.ja) + '<small>/' + f1(absT.jw) + ' jam</small></div><div class="d">Jam aktual dibanding jam wajib tim</div><div class="bar"><i class="g" style="width:' + (absT.jamPct != null ? (absT.jamPct * 100).toFixed(1) : 0) + '%"></i></div></div>' +
      '<div class="card met"><div class="k"><span>Hari Kurang Jam</span><span class="badge ' + (absT.kurang > 5 ? 'b-warn' : 'b-ok') + '">Pantauan</span></div><div class="v">' + absT.kurang + '<small> hari</small></div><div class="d">Jumlah hari pulang sebelum wajib pulang</div><div class="bar"><i class="y" style="width:' + Math.min(100, absT.kurang * 8) + '%"></i></div></div>' +
      '</section>' +
      '<section class="card" style="margin-bottom:16px"><div class="card-head"><h2>Rekap Absensi &amp; Jam Kerja Per Anggota</h2><small>Klik baris untuk rincian harian</small></div>' +
      '<div class="tbl-wrap"><table style="margin-top:6px"><thead><tr><th>Anggota</th><th>Jam Resmi</th><th>Hadir</th><th>Tepat Waktu</th><th>Terlambat</th><th>Jam Aktual / Wajib</th><th>Kurang Jam</th><th>Status</th></tr></thead><tbody>' + tblRows + '</tbody></table></div></section>' +
      '<section class="grid2">' +
      '<div class="card"><div class="card-head"><h2>Perbandingan Ketepatan Waktu &amp; Jam Kerja</h2><small>Skala 0–100%</small></div>' +
      '<div class="legend"><span><i style="background:#059669"></i>Ketepatan waktu</span><span><i style="background:#0F766E;opacity:.72"></i>Pemenuhan jam kerja</span></div>' +
      '<div class="chart">' + svgAbsChart(chartRows) + '</div></div>' +
      '<div class="card"><div class="card-head"><h2>Aturan Jam Kerja &amp; Toleransi</h2><small>Berlaku Desember 2026</small></div><div class="note-box">' + esc(aturan) + '</div></div>' +
      '</section>';
  }

  /* ---------- TAB 4: TOKO & BOBOT ---------- */
  function groupStores() {
    var map = {}, order = [];
    D.uang.forEach(function (u) {
      if (!map[u.toko]) { map[u.toko] = { toko: u.toko, omset: null, keluar: null, selisih: null }; order.push(u.toko); }
      if (/^omset/i.test(u.jenis)) map[u.toko].omset = u;
      else if (/^pengeluaran/i.test(u.jenis)) map[u.toko].keluar = u;
      else if (/^selisih/i.test(u.jenis)) map[u.toko].selisih = u;
    });
    return order.map(function (k) { return map[k]; });
  }

  function renderStoreTable() {
    var stores = groupStores();
    if (!stores.length) return '<div class="note-box">Belum ada data omset toko.</div>';
    var n = weekCount();
    var wh = '';
    for (var i = 1; i <= n; i++) wh += '<th class="hide-sm">M' + i + '</th>';
    var rows = stores.map(function (st) {
      var o = st.omset, k = st.keluar, sl = st.selisih;
      var wc = '';
      for (var j = 0; j < n; j++) wc += '<td class="hide-sm">' + rp(o ? o.w[j] : null) + '</td>';
      var vSel = sl ? valUang(sl) : null;
      return '<tr class="' + (st.toko === 'Total 3 toko' ? 'row-sum' : '') + '"><td><b>' + esc(st.toko) + '</b></td>' + wc +
        '<td><b>' + rp(o ? valUang(o) : null) + '</b></td>' +
        '<td>' + rp(k ? valUang(k) : null) + '</td>' +
        '<td class="' + (vSel != null && vSel < 0 ? 'txt-bad' : 'txt-ok') + '">' + rp(vSel) + '</td></tr>';
    }).join('');
    return '<div class="tbl-wrap"><table><thead><tr><th>Toko</th>' + wh + '<th>Omset</th><th>Pengeluaran</th><th>Selisih</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }

  function viewToko() {
    var stores = groupStores();
    var singleStores = stores.filter(function (s) { return s.toko !== 'Total 3 toko'; });
    var totStore = stores.filter(function (s) { return s.toko === 'Total 3 toko'; })[0];

    var cardsHtml = '';
    if (singleStores.length) {
      cardsHtml = '<section class="stores">' + singleStores.map(function (st) {
        var vo = st.omset ? valUang(st.omset) : null;
        var vk = st.keluar ? valUang(st.keluar) : null;
        var vs = st.selisih ? valUang(st.selisih) : null;
        var bc = vs == null ? 'b-neu' : vs >= 0 ? 'b-ok' : 'b-bad';
        var bt = vs == null ? 'Belum ada data' : vs >= 0 ? 'Surplus' : 'Merugi';
        return '<div class="card store"><div class="store-hd"><h3>' + esc(st.toko) + '</h3><span class="badge ' + bc + '">' + bt + '</span></div>' +
          '<div class="store-kv"><span>Omset (Masuk + Pending)</span><b>' + rp(vo) + '</b></div>' +
          '<div class="store-kv"><span>Pengeluaran</span><b>' + rp(vk) + '</b></div>' +
          '<div class="store-kv"><span>Selisih Bersih</span><b class="' + (vs != null && vs < 0 ? 'txt-bad' : 'txt-ok') + '">' + rp(vs) + '</b></div></div>';
      }).join('') + '</section>';
    }

    var totBanner = totStore ? '<section class="card" style="margin-bottom:16px"><div class="card-head"><h2>Rincian Omset &amp; Pengeluaran Per Minggu</h2><small>Total 3 toko: ' + rp(totStore.omset ? valUang(totStore.omset) : null) + ' · Selisih ' + rp(totStore.selisih ? valUang(totStore.selisih) : null) + '</small></div>' + renderStoreTable() + '</section>' : '';

    var bobotCards = people().map(function (p) {
      var list = D.kpi.filter(function (k) { return k.nama === p.nama; });
      var sumB = list.reduce(function (a, k) { return a + (k.bobot || 0); }, 0);
      var rows = list.map(function (k) {
        return '<tr><td><b style="font-weight:600">' + esc(k.kpi) + '</b><small style="display:block;color:var(--muted);font-size:12px">' + esc(k.target || '') + '</small></td><td>' + (k.bobot > 0 ? '<b>' + k.bobot + '%</b>' : '<span class="badge b-neu">Rincian</span>') + '</td></tr>';
      }).join('');
      return '<div class="card"><div class="card-head"><div class="who">' + avatar(p.nama, 'ava-sm') + '<div><b>' + esc(p.nama) + '</b><small>' + esc(p.peran) + '</small></div></div><span class="badge b-ok">Total ' + sumB + '%</span></div>' +
        '<div class="tbl-wrap"><table style="margin-top:6px"><thead><tr><th>Komponen KPI</th><th>Bobot</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
    }).join('');

    return '<div class="page-head"><div><h1>Toko &amp; Bobot KPI — ' + esc(D.meta.bulan) + '</h1><div class="sub">Ringkasan omset 3 toko Ega dan referensi bobot penilaian tiap peran</div></div>' + periodPicker() + '</div>' +
      cardsHtml + totBanner +
      '<div class="page-head" style="margin-top:22px;margin-bottom:12px"><div><h2 style="font-size:18px;font-weight:700">Referensi Bobot KPI Per Peran</h2><div class="sub">Diambil langsung dari lembar Skor KPI Ruang Rupa</div></div></div>' +
      '<section class="bobot-grid">' + bobotCards + '</section>';
  }


  /* ---------- panel kotak ringkasan (30 Des 2026) ---------- */
  function periodeLabel() {
    var bln = (D.meta && D.meta.bulan) || '';
    if (S.mode === 'bulan') return bln;
    var lb = D.meta.labels[S.wk - 1] || '';
    return 'Minggu ' + S.wk + (lb ? ' (' + lb + ')' : '') + ' · ' + bln;
  }
  function nfmt0(n) { return n == null || !isFinite(n) ? '—' : Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

  /* Daftar peringatan memakai logika yang sama dengan collectAlerts():
     skor < 75 (per anggota), absensi tepat waktu < 75% (per anggota),
     unggahan terlewat (1 poin bila ada), toko merugi (1 poin bila ada selisih < 0). */
  function alertRows() {
    var rows = [];
    var lowList = [];
    people().forEach(function (p) {
      var s = score(p);
      if (s != null && s < 75) lowList.push({ nama: p.nama, s: s });
    });
    lowList.sort(function (a, b) { return a.s - b.s; });
    lowList.forEach(function (x) {
      rows.push({ jenis: 'Skor', chip: x.s < 60 ? 'b-bad' : 'b-warn', siapa: x.nama, anggota: true,
        alasan: 'Skor periode ini di bawah ambang baik 75.',
        angka: 'Skor ' + f1(x.s), ambang: 'Minimal 75 (kategori Baik)',
        href: '#/anggota/' + x.nama.toLowerCase() });
    });
    people().forEach(function (p) {
      var st = absStat(p.nama);
      if (st && st.hari > 0) {
        var r = st.tepat / st.hari;
        if (r < 0.75) rows.push({ jenis: 'Absensi', chip: r < 0.5 ? 'b-bad' : 'b-warn', siapa: p.nama, anggota: true,
          alasan: 'Kehadiran tepat waktu di bawah 75%; ' + st.telat + ' kali terlambat.',
          angka: st.tepat + ' dari ' + st.hari + ' hari tepat waktu (' + pct(r) + ')', ambang: 'Minimal 75%',
          href: '#/anggota/' + p.nama.toLowerCase() });
      }
    });
    var missBy = {}, missAcc = {}, missTot = 0;
    D.cek.forEach(function (c) {
      if (!inPeriod(c) || c.hasil !== 'Terlewat') return;
      missTot++;
      minusNames(c).forEach(function (k) {
        missBy[k] = (missBy[k] || 0) + 1;
        missAcc[k] = missAcc[k] || {};
        missAcc[k][c.akun] = (missAcc[k][c.akun] || 0) + 1;
      });
    });
    var names = Object.keys(missBy).sort(function (a, b) { return missBy[b] - missBy[a]; });
    if (names.length) {
      var top = names[0];
      var detail = names.map(function (k) {
        var accs = missAcc[k] || {};
        var parts = Object.keys(accs).sort(function (a, b) { return accs[b] - accs[a]; }).map(function (a) { return a + ' ' + accs[a]; });
        return k + ' ' + missBy[k] + (parts.length ? ' (' + parts.join(', ') + ')' : '');
      }).join(' · ');
      rows.push({ jenis: 'Unggahan', chip: missBy[top] >= 5 ? 'b-bad' : 'b-warn', siapa: names.join(', '), anggota: false,
        alasan: 'Ada unggahan terlewat pada periode ini. Dihitung 1 poin untuk kotak ini, siapa pun yang kena minus.',
        angka: missTot + ' unggahan terlewat · kena minus: ' + detail, ambang: 'Tidak boleh ada unggahan terlewat',
        href: '#/anggota/' + top.toLowerCase() });
    }
    var negs = [];
    D.uang.forEach(function (u) {
      if (u.toko === 'Total 3 toko' || !/^selisih/i.test(u.jenis)) return;
      var v = valUang(u);
      if (v != null && v < 0) negs.push({ toko: u.toko, v: v });
    });
    if (negs.length) {
      negs.sort(function (a, b) { return a.v - b.v; });
      rows.push({ jenis: 'Toko', chip: 'b-warn', siapa: negs.map(function (x) { return x.toko; }).join(', '), anggota: false,
        alasan: 'Pengeluaran melebihi omset pada periode ini. Dihitung 1 poin untuk kotak ini.',
        angka: negs.map(function (x) { return 'Selisih ' + x.toko + ' ' + rp(x.v); }).join(' · '), ambang: 'Selisih minimal Rp0 (tidak merugi)',
        href: '#/toko' });
    }
    return rows;
  }

  function panelPeringatan() {
    var a = collectAlerts();
    var rows = alertRows();
    var badge = a.total >= 5 ? ['Tinggi', 'b-bad'] : a.total >= 2 ? ['Perlu perhatian', 'b-warn'] : ['Aman', 'b-ok'];
    var body;
    if (!rows.length) {
      body = '<div class="note-box">Tidak ada peringatan aktif pada periode ini.</div>';
    } else {
      body = '<div class="tbl-wrap"><table class="kp-tbl"><thead><tr><th>No.</th><th>Jenis</th><th>Siapa</th><th>Alasan pemicu</th><th>Angka pemicu</th><th>Ambang batas</th></tr></thead><tbody>' +
        rows.map(function (r, i) {
          return '<tr class="row-click" data-go="' + esc(r.href) + '" title="Buka rincian"><td class="mut">' + (i + 1) + '</td>' +
            '<td><span class="badge ' + r.chip + '">' + esc(r.jenis) + '</span></td>' +
            '<td><b>' + esc(r.siapa) + '</b></td>' +
            '<td>' + esc(r.alasan) + '</td>' +
            '<td>' + esc(r.angka) + '</td>' +
            '<td class="mut">' + esc(r.ambang) + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<ol class="kp-alist">' + rows.map(function (r, i) {
          return '<li class="row-click" data-go="' + esc(r.href) + '"><div class="kp-al-hd"><span class="mut">' + (i + 1) + '.</span><span class="badge ' + r.chip + '">' + esc(r.jenis) + '</span><b>' + esc(r.siapa) + '</b></div>' +
            '<p>' + esc(r.alasan) + '</p><dl><dt>Angka pemicu</dt><dd>' + esc(r.angka) + '</dd><dt>Ambang batas</dt><dd>' + esc(r.ambang) + '</dd></dl></li>';
        }).join('') + '</ol>';
    }
    var cocok = rows.length === a.total;
    return '<div class="kp-head"><div><h2 id="kp-title">Peringatan Aktif</h2><p>' + esc(periodeLabel()) + '</p></div>' +
      '<div class="kp-sum"><b>' + a.total + '</b><span>poin</span><span class="badge ' + badge[1] + '">' + badge[0] + '</span></div></div>' +
      '<div class="chips kp-chips">' +
      (a.lowScore ? '<span class="badge b-bad">' + a.lowScore + ' skor</span>' : '') +
      (a.lowAbs ? '<span class="badge b-warn">' + a.lowAbs + ' absensi</span>' : '') +
      (a.otherWarn ? '<span class="badge b-warn">' + a.otherWarn + ' unggahan &amp; toko</span>' : '') +
      (!a.total ? '<span class="badge b-ok">Semua aman</span>' : '') + '</div>' +
      body +
      '<p class="kp-note">' + rows.length + ' baris peringatan' + (cocok ? ' · cocok dengan angka di kotak (' + a.total + ' poin).' : ' · berbeda dari angka di kotak (' + a.total + ' poin).') +
      ' Klik baris untuk membuka rinciannya.</p>';
  }

  function panelProgres() {
    var todoT = todoTeam();
    var items = D.todoItems || [];
    var names = ORDER.filter(function (n) { return D.todo[n] || items.some(function (it) { return it.nama === n; }); });
    var head = '<div class="kp-head"><div><h2 id="kp-title">Progres Pekerjaan per Anggota</h2><p>' + esc((D.meta && D.meta.bulan) || '') +
      (D.todoMeta ? ' · To-do List per ' + esc(D.todoMeta) : '') + '</p></div>' +
      '<div class="kp-sum"><b>' + nfmt0(todoT.done) + '</b><span>/' + nfmt0(todoT.qty) + '</span><span class="badge b-neu">' + pct(todoT.pct) + '</span></div></div>';
    if (!names.length) {
      return head + '<div class="note-box">Data To-do List belum tersedia untuk bulan ini.</div>';
    }
    var belumTim = Math.max(0, todoT.qty - todoT.done);
    var tiles = '<div class="kp-tiles">' +
      '<div class="kp-tile"><span>Total pekerjaan</span><b>' + nfmt0(todoT.qty) + '</b><small>' + names.length + ' anggota tim</small></div>' +
      '<div class="kp-tile ok"><span>Sudah selesai</span><b>' + nfmt0(todoT.done) + '</b><small>' + pct(todoT.pct) + ' dari total</small></div>' +
      '<div class="kp-tile' + (belumTim ? ' left' : ' ok') + '"><span>Belum selesai</span><b>' + nfmt0(belumTim) + '</b><small>' + pct(todoT.qty ? belumTim / todoT.qty : null) + ' dari total</small></div>' +
      '</div>';
    var cards = '<ul class="kp-people">' + names.map(function (n) {
      var t = D.todo[n] || { done: 0, qty: 0 };
      var f = t.qty ? Math.min(1, t.done / t.qty) : 0;
      var belum = Math.max(0, t.qty - t.done);
      var col = COLORS[n] || '#0F766E';
      return '<li style="--c:' + col + '"><div class="kp-who">' + avatar(n, 'ava-sm') + '<b>' + esc(n) + '</b><span class="badge ' + (belum ? 'b-warn' : 'b-ok') + '">' + (belum ? 'Belum ' + belum : 'Selesai') + '</span></div>' +
        '<div class="kp-nums"><span>Total <b>' + nfmt0(t.qty) + '</b></span><span>Sudah <b>' + nfmt0(t.done) + '</b></span><span>Belum <b>' + nfmt0(belum) + '</b></span><span class="kp-pct">' + pct(t.qty ? t.done / t.qty : null) + '</span></div>' +
        '<div class="kp-bar"><i style="width:' + (f * 100).toFixed(1) + '%"></i></div></li>';
    }).join('') + '</ul>';
    var detail = '';
    if (!items.length) {
      detail = '<div class="note-box">Rincian per item To-do belum tersedia untuk data bulan ini. Total, sudah, dan belum per anggota di atas tetap diambil dari To-do List.</div>';
    } else {
      var mismatch = [];
      detail = names.map(function (n) {
        var list = items.filter(function (it) { return it.nama === n; });
        if (!list.length) return '';
        var t = D.todo[n];
        var sd = 0, sq = 0;
        list.forEach(function (it) { sd += it.selesai || 0; sq += it.target || 0; });
        if (t && (sd !== t.done || sq !== t.qty)) mismatch.push(n);
        var open = list.filter(function (it) { return !(it.target != null && (it.selesai || 0) >= it.target); }).length;
        return '<section class="kp-sec"><div class="kp-sec-hd"><span class="kp-dot" style="background:' + (COLORS[n] || '#0F766E') + '"></span><b>' + esc(n) + '</b><small>' + list.length + ' item · ' + (open ? open + ' belum selesai' : 'semua selesai') + '</small></div>' +
          '<div class="tbl-wrap"><table class="kp-tbl kp-items"><thead><tr><th>Jenis pekerjaan</th><th>Akun</th><th>Target</th><th>Selesai</th><th>Status</th></tr></thead><tbody>' +
          list.map(function (it) {
            var ok = it.target != null && (it.selesai || 0) >= it.target;
            var kurang = Math.max(0, (it.target || 0) - (it.selesai || 0));
            var jenis = esc(it.jenis) + (it.bagian === 'By Request' ? ' <span class="badge b-neu">By Request</span>' : '');
            return '<tr class="' + (ok ? '' : 'kp-open') + '"><td>' + jenis + '</td><td>' + esc(it.akun || '—') + '</td><td>' + nfmt0(it.target) + '</td><td><b>' + nfmt0(it.selesai) + '</b></td>' +
              '<td><span class="badge ' + (ok ? 'b-ok' : 'b-warn') + '">' + (ok ? 'Selesai' : '<span class="kp-bl">Belum · </span>kurang ' + kurang) + '</span></td></tr>';
          }).join('') + '</tbody></table></div></section>';
      }).join('');
      if (mismatch.length) detail = '<div class="note-box">Rincian item ' + esc(mismatch.join(', ')) + ' belum sinkron dengan total terbaru di To-do List.</div>' + detail;
    }
    return head + tiles + cards +
      '<p class="kp-note">Sumber: 📃 To-do List hub (Done ÷ Qty). Total bulan ini, tidak mengikuti filter minggu. Baris yang belum selesai disorot.</p>' +
      (detail ? '<h3 class="kp-h3">Rincian per item To-do</h3>' + detail : '');
  }

  function panelEl() {
    var el = document.getElementById('klik-panel');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'klik-panel';
    el.className = 'kp';
    el.hidden = true;
    el.innerHTML = '<div class="kp-back" data-kp-close></div><div class="kp-box" role="dialog" aria-modal="true" aria-labelledby="kp-title">' +
      '<div class="kp-bar-top"><button type="button" class="kp-close" data-kp-close aria-label="Kembali">← Kembali</button><button type="button" class="kp-x" data-kp-close aria-label="Tutup">&times;</button></div>' +
      '<div class="kp-body" id="kp-body"></div></div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      if (e.target.closest('[data-kp-close]')) { closePanel(); return; }
      var go = e.target.closest('[data-go]');
      if (go) { closePanel(true); location.hash = go.getAttribute('data-go'); }
    });
    return el;
  }
  var PANEL_FOCUS = null;
  function openPanel(kind) {
    if (kind === 'absensi') { location.hash = '#/absensi'; return; }
    var el = panelEl();
    PANEL = kind;
    PANEL_FOCUS = document.activeElement;
    document.getElementById('kp-body').innerHTML = kind === 'progres' ? panelProgres() : panelPeringatan();
    el.hidden = false;
    document.body.classList.add('kp-lock');
    var c = el.querySelector('.kp-close');
    if (c) c.focus();
  }
  function closePanel(noFocus) {
    var el = document.getElementById('klik-panel');
    if (!el || el.hidden) return;
    el.hidden = true;
    PANEL = null;
    document.body.classList.remove('kp-lock');
    if (!noFocus && PANEL_FOCUS && PANEL_FOCUS.focus) { try { PANEL_FOCUS.focus(); } catch (e) {} }
  }
  function refreshPanel() {
    if (!PANEL) return;
    var b = document.getElementById('kp-body');
    if (b) b.innerHTML = PANEL === 'progres' ? panelProgres() : panelPeringatan();
  }

  /* ---------- router & render ---------- */
  function parseRoute() {
    var h = (location.hash || '#/').replace(/^#\/?/, '');
    var parts = h.split('/').filter(Boolean);
    if (!parts.length || parts[0] === 'ringkasan') return { tab: 'ringkasan' };
    if (parts[0] === 'anggota') {
      var slug = (parts[1] || '').toLowerCase();
      var found = ORDER.filter(function (n) { return n.toLowerCase() === slug; })[0];
      if (found) S.member = found;
      return { tab: 'anggota' };
    }
    if (parts[0] === 'absensi') return { tab: 'absensi' };
    if (parts[0] === 'toko') return { tab: 'toko' };
    return { tab: 'ringkasan' };
  }

  function syncNav(tab) {
    ['navtabs', 'navtabs-m'].forEach(function (id) {
      var nav = document.getElementById(id);
      if (!nav) return;
      nav.querySelectorAll('a').forEach(function (a) {
        var t = a.getAttribute('data-tab');
        a.classList.toggle('on', t === tab);
        if (t === 'anggota') a.setAttribute('href', '#/anggota/' + S.member.toLowerCase());
      });
    });
  }

  function render() {
    if (!D) return;
    var r = parseRoute();
    syncNav(r.tab);
    var app = document.getElementById('app');
    var html = '';
    if (r.tab === 'ringkasan') html = viewRingkasan();
    else if (r.tab === 'anggota') html = viewAnggota();
    else if (r.tab === 'absensi') html = viewAbsensi();
    else if (r.tab === 'toko') html = viewToko();

    html += '<p class="foot-note">Dasbor KPI Ruang Rupa · Sumber: Lembar Skor &amp; Absensi Ruang Rupa · ' + esc(formatUpdated(D.meta.updated)) + '</p>';
    app.innerHTML = archiveBanner() + html;

    // Bind interaksi
    app.querySelectorAll('[data-per]').forEach(function (b) {
      b.onclick = function () {
        var v = b.getAttribute('data-per');
        if (v === 'bulan') S.mode = 'bulan';
        else { S.mode = 'minggu'; S.wk = parseInt(v.slice(1), 10) || 1; }
        render();
      };
    });
    app.querySelectorAll('[data-klik]').forEach(function (el) {
      var kind = el.getAttribute('data-klik');
      el.onclick = function (e) {
        if (e.target.closest('.ava.ava-open')) return;
        openPanel(kind);
      };
      el.onkeydown = function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPanel(kind); }
      };
    });
    refreshPanel();
    app.querySelectorAll('[data-go]').forEach(function (el) {
      el.onclick = function (e) {
        if (e.target.closest('.ava.ava-open')) return;
        location.hash = el.getAttribute('data-go');
      };
    });
    app.querySelectorAll('[data-sub]').forEach(function (b) {
      b.onclick = function () { S.sub = b.getAttribute('data-sub'); S.showAll = false; render(); };
    });
    var iq = document.getElementById('item-q');
    if (iq) {
      iq.oninput = function () {
        S.q = iq.value;
        var pos = iq.selectionStart;
        render();
        var nq = document.getElementById('item-q');
        if (nq) { nq.focus(); try { nq.setSelectionRange(pos, pos); } catch (e) {} }
      };
    }
    var cs = document.getElementById('cek-st');
    if (cs) cs.onchange = function () { S.cekSt = cs.value; S.showAll = false; render(); };
    var ta = document.getElementById('toggle-all');
    if (ta) ta.onclick = function () { S.showAll = !S.showAll; render(); };
  }

  /* ---------- lightbox foto profil ---------- */
  function lbEl() { return document.getElementById('ava-lightbox'); }
  function openAva(src, name) {
    var lb = lbEl(); if (!lb || !src) return;
    lb.querySelector('img').src = src;
    lb.querySelector('img').alt = name || '';
    lb.querySelector('figcaption').textContent = name || '';
    lb.hidden = false;
    document.body.classList.add('ava-lb-on');
  }
  function closeAva() {
    var lb = lbEl(); if (!lb || lb.hidden) return;
    lb.hidden = true;
    lb.querySelector('img').removeAttribute('src');
    document.body.classList.remove('ava-lb-on');
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('.ava.ava-open.has-photo');
    if (t) {
      e.preventDefault();
      e.stopPropagation();
      openAva(t.getAttribute('data-full'), t.getAttribute('data-name'));
      return;
    }
    var lb = lbEl();
    if (!lb || lb.hidden) return;
    if (e.target === lb || e.target.closest('.ava-lb-x')) closeAva();
  }, true);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeAva();
    var t = e.target.closest && e.target.closest('.ava.ava-open.has-photo');
    if (t && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      e.stopPropagation();
      openAva(t.getAttribute('data-full'), t.getAttribute('data-name'));
    }
  });

  window.addEventListener('hashchange', function () { closePanel(true); render(); window.scrollTo(0, 0); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePanel(); });

  /* ---------- arsip bulanan & pemilih bulan ---------- */
  /* history/index.json = daftar bulan tersedia; history/<YYYY-MM>.json = snapshot permanen tiap bulan.
     data.json tetap berisi bulan aktif terbaru (kompatibel). Kalau daftar arsip gagal dimuat, pakai data.json. */
  var KEY_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
  var HIST = { active: null, months: [], fromIndex: false };
  var CACHE = {};
  var CUR = { key: null, archive: false };
  var loadSeq = 0;

  function fail(msg) {
    document.getElementById('app').innerHTML = '<div class="err-box"><b>Data belum bisa dimuat.</b><br>' + esc(msg) + '</div>';
  }
  function bust() { return '_=' + Math.floor(Date.now() / 60000); }
  function getJSON(url) {
    return fetch(url + (url.indexOf('?') >= 0 ? '&' : '?') + bust(), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error(url.split('?')[0] + ' HTTP ' + r.status); return r.json(); });
  }
  function keyOfData(d) {
    var rows = d && d.rows ? d.rows : d;
    if (!rows || !rows.length) return null;
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (r && r[0] === 'meta') {
        var m = /^(\d{4})-(\d{2})/.exec(String(r[2] || ''));
        if (m) return m[1] + '-' + m[2];
        var p = String(r[1] || '').trim().split(/\s+/);
        var bi = BLN_FULL.indexOf(p[0]);
        if (bi >= 0 && /^\d{4}$/.test(p[p.length - 1])) return p[p.length - 1] + '-' + ('0' + (bi + 1)).slice(-2);
      }
    }
    return null;
  }
  function labelOfKey(k) {
    var y = k.slice(0, 4), m = parseInt(k.slice(5, 7), 10) - 1;
    return (BLN_FULL[m] || k) + ' ' + y;
  }
  function normalizeIndex(ix) {
    var list = [];
    var seen = {};
    ((ix && ix.months) || []).forEach(function (e) {
      if (!e || !KEY_RE.test(String(e.key || '')) || seen[e.key]) return;
      seen[e.key] = 1;
      list.push({ key: e.key, label: e.label || labelOfKey(e.key), file: e.file || ('history/' + e.key + '.json') });
    });
    list.sort(function (a, b) { return a.key < b.key ? 1 : a.key > b.key ? -1 : 0; });
    var active = ix && KEY_RE.test(String(ix.active || '')) ? ix.active : (list[0] ? list[0].key : null);
    if (active && !seen[active] && list.length) active = list[0].key;
    return { active: active, months: list };
  }
  function urlMonth() {
    try {
      var v = new URLSearchParams(location.search).get('bulan');
      return v && KEY_RE.test(v) ? v : null;
    } catch (e) { return null; }
  }
  function setUrlMonth(key) {
    try {
      var u = new URL(location.href);
      if (key && key !== HIST.active) u.searchParams.set('bulan', key);
      else u.searchParams.delete('bulan');
      history.replaceState(null, '', u.pathname + u.search + u.hash);
    } catch (e) {}
  }
  function isArchive(key) { return !!(HIST.active && key && key !== HIST.active); }

  function loadMonthData(key) {
    if (CACHE[key]) return Promise.resolve(CACHE[key]);
    var entry = HIST.months.filter(function (m) { return m.key === key; })[0];
    var file = entry ? entry.file : 'history/' + key + '.json';
    var p;
    if (!HIST.fromIndex && key === HIST.active) {
      p = getJSON('data.json');
    } else {
      p = getJSON(file).catch(function (e) {
        if (key === HIST.active) return getJSON('data.json'); // bulan aktif: cadangan dari data.json
        throw e;
      });
    }
    return p.then(function (d) {
      var k = keyOfData(d);
      if (k && k !== key && key !== HIST.active) throw new Error('Isi arsip ' + key + ' ternyata bulan ' + k + '.');
      CACHE[key] = d;
      return d;
    });
  }

  function applyData(d) {
    var rows = d && d.rows ? d.rows : d;
    if (d && d.generated && rows && rows.length) {
      rows = rows.map(function (r) { return r && r[0] === 'meta' ? r.slice(0, 5).concat([d.generated]).concat(r.slice(6)) : r; });
    }
    D = build(rows);
    S.mode = 'bulan';
    S.wk = weekCount();
    S.q = '';
    S.cekSt = 'semua';
    S.showAll = false;
  }

  function renderMonthPicker() {
    var box = document.getElementById('month-pick');
    var sel = document.getElementById('month-select');
    var badge = document.getElementById('month-badge');
    if (!box || !sel) return;
    if (!HIST.months.length) { box.hidden = true; return; }
    box.hidden = false;
    sel.innerHTML = HIST.months.map(function (m) {
      var t = m.label + (m.key === HIST.active ? ' (Aktif)' : '');
      return '<option value="' + esc(m.key) + '"' + (m.key === CUR.key ? ' selected' : '') + '>' + esc(t) + '</option>';
    }).join('');
    sel.value = CUR.key;
    sel.onchange = function () { switchMonth(sel.value, true); };
    if (badge) badge.hidden = !CUR.archive;
    box.classList.toggle('is-arsip', !!CUR.archive);
  }

  function updatePill() {
    var ut = document.getElementById('upd-text');
    var pill = document.getElementById('upd-pill');
    if (ut && D) ut.textContent = (CUR.archive ? 'Arsip · ' : '') + formatUpdated(D.meta.updated);
    if (pill) pill.classList.toggle('is-arsip', !!CUR.archive);
  }

  function archiveBanner() {
    if (!CUR.archive || !D) return '';
    var act = HIST.months.filter(function (m) { return m.key === HIST.active; })[0];
    return '<div class="arsip-banner" role="status"><span class="month-badge">Arsip</span>' +
      '<span>Menampilkan data <b>' + esc(D.meta.bulan || labelOfKey(CUR.key)) + '</b> yang tersimpan permanen. ' +
      'Bulan aktif saat ini: <b>' + esc(act ? act.label : labelOfKey(HIST.active)) + '</b>.</span>' +
      '<button type="button" class="arsip-back" data-bulan-aktif="1">Kembali ke bulan aktif</button></div>';
  }

  function switchMonth(key, pushUrl) {
    if (!key || !KEY_RE.test(key)) key = HIST.active;
    var known = HIST.months.some(function (m) { return m.key === key; });
    if (!known) key = HIST.active;
    var seq = ++loadSeq;
    var sel = document.getElementById('month-select');
    if (sel) sel.disabled = true;
    return loadMonthData(key).then(function (d) {
      if (seq !== loadSeq) return;
      applyData(d);
      CUR.key = key;
      CUR.archive = isArchive(key);
      if (pushUrl) setUrlMonth(key);
      document.body.classList.toggle('lihat-arsip', CUR.archive);
      renderMonthPicker();
      updatePill();
      render();
    }).catch(function (e) {
      if (seq !== loadSeq) return;
      var msg = (e && e.message) || String(e);
      if (D) {
        renderMonthPicker();
        var app = document.getElementById('app');
        var note = document.createElement('div');
        note.className = 'err-box';
        note.innerHTML = '<b>Data ' + esc(labelOfKey(key)) + ' belum bisa dimuat.</b><br>' + esc(msg);
        app.insertBefore(note, app.firstChild);
      } else {
        fail(msg);
      }
    }).then(function () {
      if (sel && seq === loadSeq) sel.disabled = false;
    });
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-bulan-aktif]');
    if (b && HIST.active) { e.preventDefault(); switchMonth(HIST.active, true); window.scrollTo(0, 0); }
  });
  window.addEventListener('popstate', function () {
    var k = urlMonth() || HIST.active;
    if (k && k !== CUR.key) switchMonth(k, false);
  });

  /* ---------- muat awal ---------- */
  getJSON('history/index.json').then(function (ix) {
    var n = normalizeIndex(ix);
    if (!n.months.length || !n.active) throw new Error('daftar arsip kosong');
    HIST = { active: n.active, months: n.months, fromIndex: true };
  }).catch(function () {
    return getJSON('data.json').then(function (d) {
      var k = keyOfData(d) || 'aktif';
      CACHE[k] = d;
      HIST = { active: k, months: KEY_RE.test(k) ? [{ key: k, label: labelOfKey(k), file: 'data.json' }] : [], fromIndex: false };
    });
  }).then(function () {
    if (!HIST.active) throw new Error('data.json tidak bisa dibaca');
    var want = urlMonth();
    if (want && !HIST.months.some(function (m) { return m.key === want; })) want = null;
    return switchMonth(want || HIST.active, false);
  }).catch(function (e) { fail((e && e.message) || String(e)); });
})();
