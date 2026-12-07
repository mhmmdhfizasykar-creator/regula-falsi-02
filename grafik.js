function buatGrafik(wadah, titik, opsi) {
    const kiri = 72;
    const kanan = 404;
    const atas = 21;
    const bawah = 167;
    const lebar = 420;
    const tinggi = 220;
    const nilaiY = titik.filter(Boolean).map(([, y]) => y);
    if (opsi.penanda) nilaiY.push(opsi.penanda[1]);
    if (opsi.garisNol) nilaiY.push(0);
    let minimum = Math.min(...nilaiY);
    let maksimum = Math.max(...nilaiY);
    if (minimum === maksimum) {
        const ruang = minimum === 0 ? 1 : Math.max(Math.abs(minimum) * 0.05, Number.MIN_VALUE);
        minimum = Math.max(-Number.MAX_VALUE, minimum - ruang);
        maksimum = Math.min(Number.MAX_VALUE, maksimum + ruang);
    }

    function posisi(nilai, min, max) {
        const rentang = max - min;
        return Number.isFinite(rentang)
            ? (nilai - min) / rentang
            : (nilai / 2 - min / 2) / (max / 2 - min / 2);
    }

    const x = nilai => kiri + posisi(nilai, ...opsi.rentangX) * (kanan - kiri);
    const y = nilai => bawah - posisi(nilai, minimum, maksimum) * (bawah - atas);
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', `0 0 ${lebar} ${tinggi}`);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', opsi.label);

    function gambar(nama, atribut, tulisan) {
        const elemen = document.createElementNS(svg.namespaceURI, nama);
        for (const [kunci, nilai] of Object.entries(atribut)) elemen.setAttribute(kunci, nilai);
        if (tulisan !== undefined) elemen.textContent = tulisan;
        svg.append(elemen);
        return elemen;
    }

    function garis(x1, y1, x2, y2, stroke, tambahan = {}) {
        gambar('line', {x1, y1, x2, y2, stroke, ...tambahan});
    }

    function angka(nilai) {
        return new Intl.NumberFormat('id-ID', {
            maximumSignificantDigits: 5,
            notation: Math.abs(nilai) >= 1e5 || (nilai !== 0 && Math.abs(nilai) < 1e-3)
                ? 'scientific' : 'standard'
        }).format(nilai);
    }

    for (let i = 0; i <= 4; i++) {
        const bagian = i / 4;
        const letak = bawah - bagian * (bawah - atas);
        const nilai = minimum * (1 - bagian) + maksimum * bagian;
        garis(kiri, letak, kanan, letak, '#dce6df');
        gambar('text', {x: kiri - 8, y: letak + 4, 'text-anchor': 'end'}, angka(nilai));
    }
    for (const nilai of new Set(opsi.tandaX)) {
        const letak = x(nilai);
        garis(letak, atas, letak, bawah, '#e7eee9');
        gambar('text', {x: letak, y: bawah + 19, 'text-anchor': 'middle'}, angka(nilai));
    }
    garis(kiri, atas, kiri, bawah, '#728279');
    garis(kiri, bawah, kanan, bawah, '#728279');
    if (opsi.garisNol) garis(kiri, y(0), kanan, y(0), '#728279', {'stroke-dasharray': '4 4'});
    gambar('text', {x: kiri + 2, y: 15}, opsi.labelY);
    gambar('text', {x: (kiri + kanan) / 2, y: tinggi - 13, 'text-anchor': 'middle'}, opsi.labelX);

    let mulaiSegmen = true;
    const jalur = titik.map(t => {
        if (!t) {
            mulaiSegmen = true;
            return '';
        }
        const perintah = mulaiSegmen ? 'M' : 'L';
        mulaiSegmen = false;
        return `${perintah}${x(t[0]).toFixed(2)} ${y(t[1]).toFixed(2)}`;
    }).join(' ');
    if (jalur.trim()) {
        gambar('path', {d: jalur, fill: 'none', stroke: '#176348', 'stroke-width': 2.5});
    }
    if (opsi.tampilkanTitik && titik.length <= 30) {
        for (const [i, c] of titik) gambar('circle', {cx: x(i), cy: y(c), r: 3, fill: '#176348'});
    }
    if (opsi.penanda) {
        const [px, py] = opsi.penanda;
        gambar('circle', {
            cx: x(px), cy: y(py), r: 5, fill: '#b54b13',
            stroke: 'white', 'stroke-width': 1.5
        });
    }
    wadah.append(svg);
}

function tampilkanGrafik(wadahFungsi, wadahIterasi, f, a, b, hasil) {
    function keterangan(wadah, teks, tampilkanPenanda = false) {
        const p = document.createElement('p');
        p.className = 'keterangan-grafik';
        if (tampilkanPenanda) {
            const tanda = document.createElement('span');
            tanda.className = 'tanda-akar';
            tanda.setAttribute('aria-hidden', 'true');
            p.append(tanda);
        }
        p.append(document.createTextNode(teks));
        wadah.append(p);
    }

    const minX = Math.min(a, b);
    const maksX = Math.max(a, b);
    const kurva = [];
    for (let i = 0; i <= 200; i++) {
        const bagian = i / 200;
        const x = minX * (1 - bagian) + maksX * bagian;
        try {
            kurva.push([x, f(x)]);
        } catch {
            kurva.push(null);
        }
    }
    const akhir = hasil.rows.at(-1);
    const pendekatan = hasil.x;
    const penanda = pendekatan === null ? null : [pendekatan, akhir ? akhir[6] : 0];
    buatGrafik(wadahFungsi, kurva, {
        label: 'Kurva f(x) pada interval awal, dengan garis putus-putus pada f(x) sama dengan nol.',
        labelX: 'x',
        labelY: 'f(x)',
        rentangX: [minX, maksX],
        tandaX: [minX, minX / 2 + maksX / 2, maksX],
        garisNol: true,
        penanda
    });
    if (penanda) keterangan(wadahFungsi, `Pendekatan terakhir c = ${pendekatan.toLocaleString('id-ID', {maximumSignificantDigits: 16})}`, true);

    const iterasi = hasil.rows.map(row => [row[0], row[5]]);
    const jumlah = iterasi.length;
    if (jumlah === 0) {
        keterangan(wadahIterasi, 'Grafik iterasi muncul setelah setidaknya satu iterasi dilakukan.');
        return;
    }
    const tandaIterasi = jumlah <= 4
        ? iterasi.map(([i]) => i)
        : [1, Math.round(1 + (jumlah - 1) / 3), Math.round(1 + 2 * (jumlah - 1) / 3), jumlah];
    buatGrafik(wadahIterasi, iterasi, {
        label: `Grafik nilai pendekatan akar c dari iterasi pertama sampai iterasi ke-${jumlah}.`,
        labelX: 'Iterasi',
        labelY: 'c',
        rentangX: jumlah === 1 ? [0.5, 1.5] : [1, jumlah],
        tandaX: tandaIterasi,
        tampilkanTitik: true,
        penanda: iterasi[jumlah - 1]
    });
}
