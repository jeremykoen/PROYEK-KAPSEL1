/*
  REST API - Data Populasi Penduduk
  Sumber data: World Bank API (indikator SP.POP.TOTL)

  File ini merupakan tambahan untuk simulator yang sudah ada.
  File model.js, optimasi.js, app.js, model-lab.js, dan tiny-world.js
  tidak perlu diubah.
*/

(function () {
  "use strict";

  var dataPopulasi = [];
  var dataTerpilih = null;
  var chartApi = null;

  var daftarNegara = [
    { kode: "IDN", nama: "Indonesia" },
    { kode: "MYS", nama: "Malaysia" },
    { kode: "SGP", nama: "Singapura" },
    { kode: "JPN", nama: "Jepang" },
    { kode: "CHN", nama: "Tiongkok" },
    { kode: "IND", nama: "India" },
    { kode: "USA", nama: "Amerika Serikat" }
  ];

  // Membuat panel API setelah panel Parameter Model.
  function buatPanelApi() {
    var tempatParameter = document.getElementById("formParameter");

    if (!tempatParameter) {
      console.error("REST API: elemen formParameter tidak ditemukan.");
      return;
    }

    if (document.getElementById("restApiPanel")) {
      return;
    }

    var panelParameter = tempatParameter.closest(".panel");

    if (!panelParameter) {
      console.error("REST API: panel Parameter Model tidak ditemukan.");
      return;
    }

    var panel = document.createElement("section");
    panel.id = "restApiPanel";
    panel.className = "panel rest-api-panel";

    var pilihanNegara = "";

    for (var i = 0; i < daftarNegara.length; i++) {
      pilihanNegara +=
        '<option value="' + daftarNegara[i].kode + '">' +
        daftarNegara[i].nama + "</option>";
    }

    panel.innerHTML =
      '<h2>🌍 Data Populasi dari REST API</h2>' +
      '<p class="rest-api-desc">' +
        'Ambil data jumlah penduduk berdasarkan negara dari World Bank. ' +
        'Permintaan data menggunakan metode HTTP GET.' +
      '</p>' +
      '<label class="rest-api-label" for="apiCountry">Pilih negara</label>' +
      '<select id="apiCountry" class="rest-api-select">' +
        pilihanNegara +
      '</select>' +
      '<button type="button" id="btnAmbilApi" class="tombol tombol-utama">' +
        'Ambil Data (GET)' +
      '</button>' +
      '<p id="apiStatus" class="rest-api-status" aria-live="polite">' +
        'Belum ada data yang diambil.' +
      '</p>' +
      '<div id="apiResult"></div>' +
      '<button type="button" id="btnGunakanP0" class="tombol" disabled>' +
        'Gunakan Data Terbaru sebagai P₀' +
      '</button>' +
      '<p class="rest-api-note">' +
        'Data P₀ dimasukkan dalam satuan juta jiwa. Sesuaikan nilai K ' +
        'agar satuannya sama.' +
      '</p>' +
      '<p class="rest-api-source">' +
        'Sumber: <a id="apiSourceLink" target="_blank" rel="noopener">' +
        'World Bank – Population, total</a>' +
      '</p>';

    panelParameter.insertAdjacentElement("afterend", panel);

    // Grafik data API dibuat sebagai panel lebar di kolom kanan,
    // tepat di bawah grafik utama simulator, dengan ukuran yang sama besar.
    var panelGrafikUtama = document.querySelector(".panel-grafik");
    var kolomKanan = document.querySelector(".kolom-kanan");
    var panelChart = document.createElement("section");
    panelChart.id = "apiChartWrap";
    panelChart.className = "panel rest-api-chart-panel";
    panelChart.hidden = true;
    panelChart.innerHTML =
      '<h2>Grafik Data Penduduk dari REST API</h2>' +
      '<div class="rest-api-chart-box"><canvas id="apiChart"></canvas></div>' +
      '<p id="apiChartNote" class="rest-api-note"></p>';

    if (panelGrafikUtama) {
      panelGrafikUtama.insertAdjacentElement("afterend", panelChart);
    } else if (kolomKanan) {
      kolomKanan.appendChild(panelChart);
    } else {
      panel.appendChild(panelChart);
    }

    document.getElementById("btnAmbilApi").addEventListener(
      "click",
      ambilDataPopulasi
    );

    document.getElementById("btnGunakanP0").addEventListener(
      "click",
      gunakanDataSebagaiP0
    );

    document.getElementById("apiCountry").addEventListener(
      "change",
      function () {
        dataPopulasi = [];
        dataTerpilih = null;
        document.getElementById("apiResult").innerHTML = "";
        hapusChartApi();
        document.getElementById("btnGunakanP0").disabled = true;
        document.getElementById("apiStatus").textContent =
          "Negara berubah. Klik Ambil Data (GET) untuk mengambil data baru.";
        ubahLinkSumber();
      }
    );

    ubahLinkSumber();
    pasangStyleApi();
  }

  // Menyusun alamat REST API sesuai negara yang dipilih.
  function buatAlamatApi(kodeNegara) {
    return "https://api.worldbank.org/v2/country/" + kodeNegara +
      "/indicator/SP.POP.TOTL?format=json&mrnev=20&per_page=20";
  }

  // Mengubah tautan sumber data sesuai negara.
  function ubahLinkSumber() {
    var negara = document.getElementById("apiCountry");
    var tautan = document.getElementById("apiSourceLink");

    if (negara && tautan) {
      tautan.href = buatAlamatApi(negara.value);
    }
  }

  // Mengirim permintaan HTTP GET dan membaca respons JSON.
  function ambilDataPopulasi() {
    var negara = document.getElementById("apiCountry").value;
    var alamatApi = buatAlamatApi(negara);
    var tombol = document.getElementById("btnAmbilApi");
    var status = document.getElementById("apiStatus");

    tombol.disabled = true;
    tombol.textContent = "Sedang mengambil data...";
    status.className = "rest-api-status";
    status.textContent = "Mengirim permintaan GET ke World Bank...";

    dataPopulasi = [];
    dataTerpilih = null;
    document.getElementById("apiResult").innerHTML = "";
    document.getElementById("btnGunakanP0").disabled = true;
    hapusChartApi();

    fetch(alamatApi, {
      method: "GET",
      headers: {
        Accept: "application/json"
      }
    })
      .then(function (response) {
        if (!response.ok) {
          throw new Error("Permintaan gagal. Kode status: " + response.status);
        }

        return response.json();
      })
      .then(function (hasil) {
        if (!Array.isArray(hasil) || !Array.isArray(hasil[1])) {
          throw new Error("Format respons JSON dari API tidak sesuai.");
        }

        dataPopulasi = hasil[1].filter(function (item) {
          return item && item.value !== null &&
            Number.isFinite(Number(item.value));
        });

        dataPopulasi.sort(function (a, b) {
          return Number(b.date) - Number(a.date);
        });

        if (dataPopulasi.length === 0) {
          throw new Error("Data populasi tidak tersedia untuk negara ini.");
        }

        dataTerpilih = dataPopulasi[0];
        tampilkanDataPopulasi();
        gambarChartApi();

        status.className = "rest-api-status berhasil";
        status.textContent =
          "Data berhasil diambil. Tahun terbaru yang tersedia: " +
          dataTerpilih.date + ".";

        document.getElementById("btnGunakanP0").disabled = false;
      })
      .catch(function (error) {
        status.className = "rest-api-status gagal";
        status.textContent = "Gagal mengambil data: " + error.message;
      })
      .finally(function () {
        tombol.disabled = false;
        tombol.textContent = "Ambil Data (GET)";
      });
  }

  // Menampilkan ringkasan dan tabel data populasi.
  function tampilkanDataPopulasi() {
    var tempatHasil = document.getElementById("apiResult");
    var itemTerbaru = dataPopulasi[0];
    var namaNegara = itemTerbaru.country && itemTerbaru.country.value
      ? itemTerbaru.country.value
      : "Negara terpilih";

    var jumlah = Number(itemTerbaru.value);
    var jumlahJuta = jumlah / 1000000;

    var formatAngka = new Intl.NumberFormat("id-ID", {
      maximumFractionDigits: 0
    });

    var formatJuta = new Intl.NumberFormat("id-ID", {
      maximumFractionDigits: 2
    });

    var ringkasan = document.createElement("div");
    ringkasan.className = "rest-api-summary";

    var judul = document.createElement("strong");
    judul.textContent = namaNegara + " · " + itemTerbaru.date;

    var nilai = document.createElement("p");
    nilai.textContent = formatAngka.format(jumlah) + " jiwa";

    var nilaiJuta = document.createElement("small");
    nilaiJuta.textContent = "Setara " + formatJuta.format(jumlahJuta) +
      " juta jiwa";

    ringkasan.appendChild(judul);
    ringkasan.appendChild(nilai);
    ringkasan.appendChild(nilaiJuta);
    tempatHasil.appendChild(ringkasan);

    var tabel = document.createElement("table");
    tabel.className = "rest-api-table";

    var kepala = document.createElement("thead");
    kepala.innerHTML = "<tr><th>Tahun</th><th>Jumlah penduduk</th></tr>";
    tabel.appendChild(kepala);

    var badan = document.createElement("tbody");

    for (var i = 0; i < Math.min(dataPopulasi.length, 5); i++) {
      var baris = document.createElement("tr");
      var kolomTahun = document.createElement("td");
      var kolomJumlah = document.createElement("td");

      kolomTahun.textContent = dataPopulasi[i].date;
      kolomJumlah.textContent = formatAngka.format(
        Number(dataPopulasi[i].value)
      );

      baris.appendChild(kolomTahun);
      baris.appendChild(kolomJumlah);
      badan.appendChild(baris);
    }

    tabel.appendChild(badan);
    tempatHasil.appendChild(tabel);
  }

  // Menghapus grafik data API (dipakai saat negara diganti atau data diambil ulang).
  function hapusChartApi() {
    if (chartApi) {
      chartApi.destroy();
      chartApi = null;
    }

    var wrap = document.getElementById("apiChartWrap");
    if (wrap) {
      wrap.hidden = true;
    }
  }

  // Menggambar grafik garis dari data hasil GET (juta jiwa per tahun).
  // Sebagai pembanding, kurva model logistik dari simulator ikut digambar:
  // titik awalnya data tahun pertama, K diambil dari panel Parameter Model,
  // dan r dicari dengan optimasi bisection (optimasi.js) agar kurva melewati
  // data tahun terakhir.
  function gambarChartApi() {
    var wrap = document.getElementById("apiChartWrap");
    var canvas = document.getElementById("apiChart");
    var catatan = document.getElementById("apiChartNote");

    if (!wrap || !canvas || typeof Chart === "undefined") {
      return;
    }

    var urut = dataPopulasi.slice().sort(function (a, b) {
      return Number(a.date) - Number(b.date);
    });

    var titikData = urut.map(function (item) {
      return { x: Number(item.date), y: Number(item.value) / 1000000 };
    });

    var tahunAwal = titikData[0].x;
    var tahunAkhir = titikData[titikData.length - 1].x;
    var nilaiAwal = titikData[0].y;
    var nilaiAkhir = titikData[titikData.length - 1].y;
    var nilaiMaks = Math.max.apply(null, titikData.map(function (p) {
      return p.y;
    }));

    var namaNegara = urut[0].country && urut[0].country.value
      ? urut[0].country.value
      : "Negara terpilih";

    var datasets = [{
      label: "Data World Bank (" + namaNegara + ")",
      data: titikData,
      borderColor: "#c9822a",
      backgroundColor: "#c9822a",
      borderWidth: 2.5,
      pointRadius: 3,
      tension: 0.2
    }];

    var teksCatatan = "Satuan: juta jiwa. Data diambil dengan HTTP GET dari World Bank.";
    var inputK = document.getElementById("K");
    var nilaiK = inputK ? Number(inputK.value) : NaN;

    if (window.ModelLogistik && window.OptimasiPopulasi &&
        Number.isFinite(nilaiK) && nilaiK > nilaiMaks * 1.01 &&
        tahunAkhir > tahunAwal) {
      try {
        var hasil = window.OptimasiPopulasi.cariROptimal({
          P0: nilaiAwal,
          K: nilaiK,
          pTarget: nilaiAkhir,
          tTarget: tahunAkhir - tahunAwal,
          rMin: 0,
          rMax: 1
        });

        var titikModel = titikData.map(function (p) {
          return {
            x: p.x,
            y: window.ModelLogistik.populasiLogistik(
              p.x - tahunAwal, nilaiAwal, hasil.rOptimal, nilaiK
            )
          };
        });

        datasets.push({
          label: "Model logistik (r ≈ " + hasil.rOptimal.toFixed(4) + ")",
          data: titikModel,
          borderColor: "#1f6f5c",
          backgroundColor: "#1f6f5c",
          borderWidth: 2,
          borderDash: [6, 4],
          pointRadius: 0,
          tension: 0
        });

        teksCatatan += " Kurva putus-putus adalah model logistik dengan K = " +
          nilaiK.toLocaleString("id-ID") + " juta dan r hasil optimasi " +
          "agar sesuai dengan data tahun " + tahunAkhir + ".";
      } catch (galat) {
        teksCatatan += " Kurva model tidak dapat dibuat: " + galat.message;
      }
    } else {
      teksCatatan += " Kurva model logistik tidak ditampilkan karena K di panel " +
        "Parameter Model harus lebih besar dari populasi tertinggi pada data (" +
        formatJutaSingkat(nilaiMaks) + " juta).";
    }

    wrap.hidden = false;
    wrap.scrollIntoView({ behavior: "smooth", block: "nearest" });
    catatan.textContent = teksCatatan;

    if (chartApi) {
      chartApi.destroy();
    }

    chartApi = new Chart(canvas, {
      type: "line",
      data: { datasets: datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        parsing: false,
        animation: { duration: 250 },
        interaction: { intersect: false, mode: "nearest" },
        scales: {
          x: {
            type: "linear",
            title: { display: true, text: "Tahun" },
            ticks: {
              precision: 0,
              callback: function (nilai) {
                return String(nilai);
              }
            }
          },
          y: {
            title: { display: true, text: "Penduduk (juta jiwa)" }
          }
        },
        plugins: {
          legend: { position: "bottom" },
          tooltip: {
            callbacks: {
              label: function (konteks) {
                return konteks.dataset.label + ": " +
                  formatJutaSingkat(konteks.parsed.y) + " juta jiwa";
              }
            }
          }
        }
      }
    });
  }

  function formatJutaSingkat(angka) {
    return new Intl.NumberFormat("id-ID", {
      maximumFractionDigits: 1
    }).format(angka);
  }

  // Memasukkan data terbaru ke input P₀ pada simulator.
  function gunakanDataSebagaiP0() {
    if (!dataTerpilih) {
      return;
    }

    var inputP0 = document.getElementById("P0");
    var sliderP0 = document.getElementById("slider_P0");
    var status = document.getElementById("apiStatus");

    if (!inputP0) {
      status.textContent = "Input populasi awal (P₀) tidak ditemukan.";
      return;
    }

    // Simulator menggunakan satuan juta jiwa dan P₀ berupa bilangan bulat.
    var nilaiP0 = Math.round(Number(dataTerpilih.value) / 1000000);
    var nilaiMaksimum = Number(inputP0.max);
    var nilaiMinimum = Number(inputP0.min);

    if (!Number.isFinite(nilaiP0) || nilaiP0 < nilaiMinimum ||
        nilaiP0 > nilaiMaksimum) {
      status.className = "rest-api-status gagal";
      status.textContent =
        "Nilai populasi berada di luar rentang input P₀ (" +
        nilaiMinimum + "–" + nilaiMaksimum + " juta jiwa).";
      return;
    }

    inputP0.value = nilaiP0;

    if (sliderP0) {
      sliderP0.value = nilaiP0;
    }

    // Memicu event input agar grafik dan parameter ikut diperbarui.
    inputP0.dispatchEvent(new Event("input", { bubbles: true }));

    status.className = "rest-api-status berhasil";
    status.textContent =
      "P₀ berhasil diisi " + nilaiP0.toLocaleString("id-ID") +
      " juta jiwa dari data tahun " + dataTerpilih.date + ".";

    if (document.getElementById("K") &&
        Number(document.getElementById("K").value) <= nilaiP0) {
      status.textContent +=
        " Perhatikan: nilai K saat ini tidak lebih besar dari P₀.";
    }
  }

  // Menambahkan tampilan sederhana tanpa mengubah app.css.
  function pasangStyleApi() {
    var style = document.createElement("style");

    style.textContent =
      ".rest-api-desc{margin:-4px 0 12px;color:var(--muted);font-size:13px;line-height:1.5}" +
      ".rest-api-label{display:block;margin-bottom:4px;color:var(--muted);font-size:13px}" +
      ".rest-api-select{width:100%;padding:8px;border:1px solid var(--garis);border-radius:7px;background:#fff;color:var(--ink);font:inherit}" +
      "#btnAmbilApi{margin-top:10px}" +
      ".rest-api-status{margin:10px 0 0;padding:8px 10px;border-radius:7px;background:#f3f6f5;color:var(--muted);font-size:12px}" +
      ".rest-api-status.berhasil{background:#e8f6ed;color:#17653a}" +
      ".rest-api-status.gagal{background:#fff0ee;color:#9b2c20}" +
      ".rest-api-summary{margin-top:10px;padding:10px;border:1px solid var(--garis);border-radius:8px;background:#f8fbfa}" +
      ".rest-api-summary strong{display:block;font-size:13px}" +
      ".rest-api-summary p{margin:3px 0;font-size:18px;font-weight:700;color:var(--ink)}" +
      ".rest-api-summary small{color:var(--muted);font-size:11px}" +
      ".rest-api-table{width:100%;margin-top:10px;border-collapse:collapse;font-size:12px}" +
      ".rest-api-table th,.rest-api-table td{padding:6px 5px;border-bottom:1px solid var(--garis);text-align:left}" +
      ".rest-api-table th{color:var(--muted);font-weight:700}" +
      ".rest-api-chart-panel[hidden]{display:none}" +
      ".rest-api-chart-box{position:relative;height:380px}" +
      "#btnGunakanP0{margin-top:10px}" +
      "#btnGunakanP0:disabled{opacity:.5;cursor:not-allowed}" +
      ".rest-api-note,.rest-api-source{margin:8px 0 0;color:var(--muted);font-size:11px;line-height:1.45}" +
      ".rest-api-source a{color:var(--hijau)}";

    document.head.appendChild(style);
  }

  // Menjalankan pembuatan panel setelah script utama selesai dimuat.
  buatPanelApi();
})();
