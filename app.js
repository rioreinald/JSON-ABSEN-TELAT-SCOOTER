(() => {
  const STORAGE_KEY = "rekap_keterlambatan_state_v1";

  const DEFAULT_STATE = {
    appName: "Rekap Keterlambatan & Extract Excel",
    locale: "id-ID",
    currency: "Rp",
    rekap: [
      { nama: "Feby", dept: "Bar", menit: 47, denda: 188000 },
      { nama: "Sisi", dept: "Kitchen", menit: 36, denda: 146000 },
      { nama: "Siti", dept: "Kitchen", menit: 27, denda: 109000 },
      { nama: "Rehan", dept: "Kitchen", menit: 27, denda: 108000 },
      { nama: "Yuni", dept: "Kitchen", menit: 17, denda: 69000 },
      { nama: "Nisa", dept: "Kitchen", menit: 7, denda: 29000 },
      { nama: "Roni", dept: "Kitchen", menit: 2, denda: 7000 }
    ]
  };

  function cloneDefault() {
    return JSON.parse(JSON.stringify(DEFAULT_STATE));
  }

  let state = loadState();
  let extractedWorkbook = null;
  let activeSheetName = null;

  const tabBtns = document.querySelectorAll(".tab-btn");
  const tabPanels = document.querySelectorAll(".tab-panel");
  const dropzone = document.getElementById("dropzone");
  const excelFileInput = document.getElementById("excelFileInput");
  const fileInfoBar = document.getElementById("fileInfoBar");
  const fileNameDisplay = document.getElementById("fileNameDisplay");
  const fileMetaDisplay = document.getElementById("fileMetaDisplay");
  const btnClearFile = document.getElementById("btnClearFile");
  const sheetControls = document.getElementById("sheetControls");
  const sheetSelect = document.getElementById("sheetSelect");
  const searchFilter = document.getElementById("searchFilter");
  const extractActions = document.getElementById("extractActions");
  const extractStatsCard = document.getElementById("extractStatsCard");
  const statsGrid = document.getElementById("statsGrid");
  const extractPreviewCard = document.getElementById("extractPreviewCard");
  const rowCountBadge = document.getElementById("rowCountBadge");
  const extractedTable = document.getElementById("extractedTable");

  const manualEntryForm = document.getElementById("manualEntryForm");
  const rekapTableBody = document.querySelector("#rekapTable tbody");
  const grandTotalDenda = document.getElementById("grandTotalDenda");

  const jsonEditorArea = document.getElementById("jsonEditorArea");
  const jsonStatusMsg = document.getElementById("jsonStatusMsg");

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.rekap)) {
          return Object.assign(cloneDefault(), parsed);
        }
      }
    } catch (_) {}
    return cloneDefault();
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
    syncJsonEditor();
  }

  function formatRp(num) {
    return "Rp " + Number(num || 0).toLocaleString("id-ID");
  }

  function showToast(msg) {
    const toast = document.getElementById("toast");
    toast.textContent = msg;
    toast.classList.remove("hidden");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toast.classList.add("hidden"), 2400);
  }

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.tab;
      tabBtns.forEach((b) => {
        b.classList.toggle("active", b === btn);
        b.setAttribute("aria-selected", b === btn ? "true" : "false");
      });
      tabPanels.forEach((p) => {
        p.classList.toggle("active", p.id === target);
      });
      if (target === "admin-json") syncJsonEditor();
    });
  });

  dropzone.addEventListener("click", () => excelFileInput.click());
  dropzone.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      excelFileInput.click();
    }
  });
  dropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropzone.classList.add("dragover");
  });
  dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
  dropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropzone.classList.remove("dragover");
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleExcelFile(e.dataTransfer.files[0]);
    }
  });

  excelFileInput.addEventListener("change", (e) => {
    if (e.target.files && e.target.files[0]) {
      handleExcelFile(e.target.files[0]);
    }
  });

  btnClearFile.addEventListener("click", resetExtractorUI);
  sheetSelect.addEventListener("change", () => {
    activeSheetName = sheetSelect.value;
    renderExtractedView();
  });
  searchFilter.addEventListener("input", renderExtractedView);

  async function handleExcelFile(file) {
    try {
      const result = await ExcelExtractor.parseFile(file);
      extractedWorkbook = result;
      activeSheetName = result.sheetNames[0] || null;

      fileNameDisplay.textContent = result.fileName;
      fileMetaDisplay.textContent = `${result.fileSizeKB} KB • ${result.sheetNames.length} Sheet`;
      fileInfoBar.classList.remove("hidden");

      sheetSelect.innerHTML = result.sheetNames
        .map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)} (${result.sheets[s].rows.length} baris)</option>`)
        .join("");

      sheetControls.classList.remove("hidden");
      extractActions.classList.remove("hidden");
      extractStatsCard.classList.remove("hidden");
      extractPreviewCard.classList.remove("hidden");

      renderExtractedView();
      showToast("File Excel berhasil diekstrak.");
    } catch (err) {
      showToast(err.message);
    }
  }

  function resetExtractorUI() {
    extractedWorkbook = null;
    activeSheetName = null;
    excelFileInput.value = "";
    searchFilter.value = "";
    fileInfoBar.classList.add("hidden");
    sheetControls.classList.add("hidden");
    extractActions.classList.add("hidden");
    extractStatsCard.classList.add("hidden");
    extractPreviewCard.classList.add("hidden");
  }

  function getFilteredRows() {
    if (!extractedWorkbook || !activeSheetName) return [];
    const sheet = extractedWorkbook.sheets[activeSheetName];
    if (!sheet) return [];
    return ExcelExtractor.filterRows(sheet.rows, searchFilter.value);
  }

  function renderExtractedView() {
    if (!extractedWorkbook || !activeSheetName) return;
    const sheet = extractedWorkbook.sheets[activeSheetName];
    const filtered = getFilteredRows();

    statsGrid.innerHTML = `
      <div class="stat-box">
        <div class="stat-label">Total Sheet</div>
        <div class="stat-val">${extractedWorkbook.sheetNames.length}</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">Baris Sheet Ini</div>
        <div class="stat-val">${sheet.rows.length}</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">Baris Ditampilkan</div>
        <div class="stat-val">${filtered.length}</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">Jumlah Kolom</div>
        <div class="stat-val">${sheet.headers.length}</div>
      </div>
    `;

    rowCountBadge.textContent = `${filtered.length} baris`;

    const thead = extractedTable.querySelector("thead");
    const tbody = extractedTable.querySelector("tbody");

    if (sheet.headers.length === 0) {
      thead.innerHTML = "";
      tbody.innerHTML = `<tr><td>Sheet kosong atau tidak memiliki data.</td></tr>`;
      return;
    }

    thead.innerHTML = `<tr>${sheet.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr>`;

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="${sheet.headers.length}">Tidak ada data yang cocok dengan filter.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered
      .slice(0, 200)
      .map(
        (row) =>
          `<tr>${sheet.headers.map((h) => `<td>${escapeHtml(String(row[h] ?? ""))}</td>`).join("")}</tr>`
      )
      .join("");
  }

  document.getElementById("btnExportExtractedXlsx").addEventListener("click", () => {
    const rows = getFilteredRows();
    if (!rows.length) return showToast("Tidak ada data untuk di-export.");
    ExcelExtractor.exportToXlsx(rows, `extract-${activeSheetName || "data"}.xlsx`, activeSheetName || "Data");
    showToast("File .xlsx berhasil diunduh.");
  });

  document.getElementById("btnExportExtractedCsv").addEventListener("click", () => {
    const rows = getFilteredRows();
    if (!rows.length) return showToast("Tidak ada data untuk di-export.");
    ExcelExtractor.exportToCsv(rows, `extract-${activeSheetName || "data"}.csv`);
    showToast("File .csv berhasil diunduh.");
  });

  document.getElementById("btnExportExtractedJson").addEventListener("click", () => {
    const rows = getFilteredRows();
    if (!rows.length) return showToast("Tidak ada data untuk di-export.");
    ExcelExtractor.exportToJson(rows, `extract-${activeSheetName || "data"}.json`);
    showToast("File .json berhasil diunduh.");
  });

  document.getElementById("btnSyncToRekap").addEventListener("click", () => {
    const rows = getFilteredRows();
    if (!rows.length) return showToast("Tidak ada baris terekstrak untuk disinkronkan.");
    const mapped = ExcelExtractor.mapToRekapKeterlambatan(rows);
    if (!mapped.length) {
      return showToast("Kolom nama tidak terdeteksi pada baris terpilih.");
    }
    state.rekap = mapped;
    saveState();
    renderRekapTable();
    showToast(`${mapped.length} data disinkronkan ke Rekap Denda.`);
  });

  manualEntryForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const nama = document.getElementById("inpNama").value.trim();
    const dept = document.getElementById("inpDept").value.trim() || "Umum";
    const menit = Math.max(0, parseInt(document.getElementById("inpMenit").value || "0", 10));
    const denda = Math.max(0, parseInt(document.getElementById("inpDenda").value || "0", 10));
    if (!nama) return;

    const existingIdx = state.rekap.findIndex(
      (item) => item.nama.toLowerCase() === nama.toLowerCase()
    );
    if (existingIdx !== -1) {
      state.rekap[existingIdx] = { nama, dept, menit, denda };
    } else {
      state.rekap.push({ nama, dept, menit, denda });
    }

    saveState();
    renderRekapTable();
    manualEntryForm.reset();
    showToast("Data rekap tersimpan.");
  });

  document.getElementById("btnDownloadRekapXlsx").addEventListener("click", () => {
    const rows = state.rekap.map((r, i) => ({
      No: i + 1,
      Nama: r.nama,
      Dept: r.dept,
      Menit: r.menit,
      Denda_Rp: r.denda
    }));
    ExcelExtractor.exportToXlsx(rows, "rekap-keterlambatan.xlsx", "Rekap Denda");
    showToast("Slip Excel rekap berhasil diunduh.");
  });

  function renderRekapTable() {
    const sorted = [...state.rekap].sort((a, b) => b.denda - a.denda);
    const total = sorted.reduce((acc, item) => acc + Number(item.denda || 0), 0);
    grandTotalDenda.textContent = formatRp(total);

    rekapTableBody.innerHTML = sorted
      .map(
        (item, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td><strong>${escapeHtml(item.nama)}</strong></td>
        <td>${escapeHtml(item.dept || "-")}</td>
        <td>${Number(item.menit || 0)} mnt</td>
        <td>${formatRp(item.denda)}</td>
        <td>
          <button type="button" class="btn btn-danger btn-sm" data-del="${escapeHtml(item.nama)}">Hapus</button>
        </td>
      </tr>
    `
      )
      .join("");

    rekapTableBody.querySelectorAll("[data-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetName = btn.getAttribute("data-del");
        state.rekap = state.rekap.filter((r) => r.nama !== targetName);
        saveState();
        renderRekapTable();
        showToast("Data dihapus.");
      });
    });
  }

  function syncJsonEditor() {
    jsonEditorArea.value = JSON.stringify(state, null, 2);
    jsonStatusMsg.textContent = "";
    jsonStatusMsg.className = "status-msg";
  }

  jsonEditorArea.addEventListener("input", () => {
    try {
      const parsed = JSON.parse(jsonEditorArea.value);
      if (parsed && Array.isArray(parsed.rekap)) {
        state = Object.assign(cloneDefault(), parsed);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        renderRekapTable();
        jsonStatusMsg.textContent = "JSON valid & tersimpan otomatis.";
        jsonStatusMsg.className = "status-msg status-ok";
      } else {
        jsonStatusMsg.textContent = "JSON valid, namun properti 'rekap' harus berupa array.";
        jsonStatusMsg.className = "status-msg status-err";
      }
    } catch (err) {
      jsonStatusMsg.textContent = "Format JSON belum valid: " + err.message;
      jsonStatusMsg.className = "status-msg status-err";
    }
  });

  document.getElementById("btnFormatJson").addEventListener("click", () => {
    try {
      const parsed = JSON.parse(jsonEditorArea.value);
      jsonEditorArea.value = JSON.stringify(parsed, null, 2);
      showToast("JSON dirapikan.");
    } catch (_) {
      showToast("JSON tidak valid.");
    }
  });

  document.getElementById("btnCopyJson").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(jsonEditorArea.value);
      showToast("JSON disalin ke clipboard.");
    } catch (_) {
      jsonEditorArea.select();
      document.execCommand("copy");
      showToast("JSON disalin.");
    }
  });

  document.getElementById("btnDownloadJson").addEventListener("click", () => {
    ExcelExtractor.exportToJson(state, "config-rekap.json");
    showToast("config-rekap.json diunduh.");
  });

  document.getElementById("btnResetDefault").addEventListener("click", () => {
    state = cloneDefault();
    saveState();
    renderRekapTable();
    showToast("Data dikembalikan ke default.");
  });

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  renderRekapTable();
  syncJsonEditor();
})();
