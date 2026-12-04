/**
 * ExcelExtractor
 * Modul ekstraksi file Excel (.xlsx, .xls, .csv) di sisi klien menggunakan SheetJS.
 */
const ExcelExtractor = (() => {
  function parseFile(file) {
    return new Promise((resolve, reject) => {
      if (!file) {
        reject(new Error("File tidak ditemukan."));
        return;
      }
      if (typeof XLSX === "undefined") {
        reject(new Error("Library SheetJS (XLSX) belum termuat."));
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target.result);
          const workbook = XLSX.read(data, { type: "array", cellDates: true });
          const sheets = {};

          workbook.SheetNames.forEach((sheetName) => {
            const ws = workbook.Sheets[sheetName];
            const rawRows = XLSX.utils.sheet_to_json(ws, {
              defval: "",
              raw: false
            });
            const cleanedRows = normalizeRows(rawRows);
            sheets[sheetName] = {
              name: sheetName,
              rawRows,
              rows: cleanedRows,
              headers: extractHeaders(cleanedRows, ws)
            };
          });

          resolve({
            fileName: file.name,
            fileSizeKB: Math.max(1, Math.round(file.size / 1024)),
            sheetNames: workbook.SheetNames,
            sheets
          });
        } catch (err) {
          reject(new Error("Gagal membaca file Excel: " + err.message));
        }
      };

      reader.onerror = () => reject(new Error("Gagal membaca file dari perangkat."));
      reader.readAsArrayBuffer(file);
    });
  }

  function extractHeaders(rows, ws) {
    if (rows && rows.length > 0) {
      return Object.keys(rows[0]);
    }
    const matrix = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" });
    return matrix.length > 0 ? matrix[0].map((h, i) => String(h || `Kolom_${i + 1}`)) : [];
  }

  function normalizeRows(rows) {
    if (!Array.isArray(rows)) return [];
    return rows
      .map((row) => {
        const clean = {};
        let hasValue = false;
        Object.keys(row).forEach((key) => {
          const cleanKey = String(key || "").trim() || "Kolom";
          let val = row[key];
          if (val instanceof Date && !isNaN(val)) {
            val = val.toISOString().slice(0, 10);
          } else if (typeof val === "string") {
            val = val.trim();
          }
          if (val !== "" && val !== null && val !== undefined) {
            hasValue = true;
          }
          clean[cleanKey] = val;
        });
        return hasValue ? clean : null;
      })
      .filter(Boolean);
  }

  function filterRows(rows, keyword) {
    const q = String(keyword || "").trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      Object.values(row).some((v) => String(v).toLowerCase().includes(q))
    );
  }

  function parseCurrencyNumber(val) {
    if (typeof val === "number") return isNaN(val) ? 0 : val;
    const str = String(val || "")
      .replace(/rp/gi, "")
      .replace(/\s+/g, "")
      .replace(/\.(?=\d{3}(\D|$))/g, "")
      .replace(/,/g, ".");
    const num = parseFloat(str.replace(/[^0-9.-]/g, ""));
    return isNaN(num) ? 0 : num;
  }

  /**
   * Memetakan baris hasil ekstrak Excel ke struktur rekap keterlambatan (nama, dept, menit, denda).
   */
  function mapToRekapKeterlambatan(rows) {
    if (!Array.isArray(rows) || rows.length === 0) return [];

    const nameKeys = ["nama", "name", "karyawan", "employee", "staff"];
    const deptKeys = ["dept", "departemen", "department", "divisi", "bagian", "unit"];
    const menitKeys = ["menit", "minute", "minutes", "terlambat", "lateness", "durasi"];
    const dendaKeys = ["denda", "potongan", "fine", "deduction", "nominal", "jumlah", "rp"];

    const findKey = (keys, headers) => {
      const lowerHeaders = headers.map((h) => String(h).toLowerCase());
      for (const k of keys) {
        const idx = lowerHeaders.findIndex((h) => h === k || h.includes(k));
        if (idx !== -1) return headers[idx];
      }
      return null;
    };

    const headers = Object.keys(rows[0]);
    const kNama = findKey(nameKeys, headers) || headers[0];
    const kDept = findKey(deptKeys, headers);
    const kMenit = findKey(menitKeys, headers);
    const kDenda = findKey(dendaKeys, headers);

    return rows
      .map((r) => {
        const nama = String(r[kNama] || "").trim();
        if (!nama) return null;
        const dept = kDept ? String(r[kDept] || "").trim() : "Umum";
        const menit = kMenit ? Math.max(0, Math.round(parseCurrencyNumber(r[kMenit]))) : 0;
        const denda = kDenda ? Math.max(0, Math.round(parseCurrencyNumber(r[kDenda]))) : 0;
        return { nama, dept, menit, denda };
      })
      .filter(Boolean);
  }

  function exportToXlsx(rows, fileName = "hasil-extract-excel.xlsx", sheetName = "Extracted") {
    const ws = XLSX.utils.json_to_sheet(rows && rows.length ? rows : [{ Info: "Kosong" }]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
    XLSX.writeFile(wb, fileName);
  }

  function exportToCsv(rows, fileName = "hasil-extract-excel.csv") {
    const ws = XLSX.utils.json_to_sheet(rows && rows.length ? rows : [{ Info: "Kosong" }]);
    const csv = XLSX.utils.sheet_to_csv(ws);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    triggerDownload(blob, fileName);
  }

  function exportToJson(data, fileName = "hasil-extract-excel.json") {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    triggerDownload(blob, fileName);
  }

  function triggerDownload(blob, fileName) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return {
    parseFile,
    filterRows,
    mapToRekapKeterlambatan,
    exportToXlsx,
    exportToCsv,
    exportToJson
  };
})();
