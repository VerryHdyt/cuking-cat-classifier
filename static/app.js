const $ = (id) => document.getElementById(id);
const fileInput = $("fileInput"), dropzone = $("dropzone"), preview = $("preview");
const dropText = $("dropText"), btnPredict = $("btnPredict"), btnReset = $("btnReset");
const statusEl = $("status"), resultsEl = $("results"), warningEl = $("warning");
const previewMeta = $("previewMeta"), fileName = $("fileName"), fileSize = $("fileSize");
let currentFile = null;

function setStatus(msg, isError = false) {
  statusEl.innerHTML = `<div class="status-ring"><span></span></div><div><strong>${isError ? "Gambar tidak dapat diproses" : "Menunggu gambar"}</strong><p>${msg}</p></div>`;
  statusEl.className = "status" + (isError ? " error" : "");
  statusEl.hidden = !msg;
}

function clearResults() {
  resultsEl.hidden = true; resultsEl.innerHTML = "";
  warningEl.hidden = true;
}

function loadFile(file) {
  if (!file || !file.type.startsWith("image/")) {
    setStatus("File harus berupa gambar (JPG, PNG, atau WEBP).", true);
    return;
  }
  if (file.size > 8 * 1024 * 1024) {
    setStatus("Ukuran gambar melebihi batas 8 MB.", true);
    return;
  }
  currentFile = file;
  preview.src = URL.createObjectURL(file);
  preview.hidden = false; dropText.hidden = true;
  previewMeta.hidden = false;
  fileName.textContent = file.name;
  fileSize.textContent = `${(file.size / 1024 / 1024).toFixed(1)} MB`;
  btnPredict.disabled = false; btnReset.disabled = false;
  clearResults();
  statusEl.innerHTML = '<div class="status-ring"><span></span></div><div><strong>Gambar siap</strong><p>Mulai analisis untuk melihat hasil.</p></div>';
  statusEl.className = "status";
}

function reset() {
  currentFile = null; fileInput.value = "";
  preview.hidden = true; preview.removeAttribute("src"); dropText.hidden = false;
  previewMeta.hidden = true;
  btnPredict.disabled = true; btnReset.disabled = true;
  clearResults();
  dropzone.classList.remove("scanning");
  statusEl.innerHTML = '<div class="status-ring"><span></span></div><div><strong>Menunggu gambar</strong><p>Pilih foto untuk memulai analisis.</p></div>';
  statusEl.className = "status";
}

function render(hasil) {
  resultsEl.innerHTML = "";
  hasil.forEach((h, i) => {
    const pct = (h.probabilitas * 100).toFixed(1);
    const row = document.createElement("div");
    row.className = "row" + (i === 0 ? " first" : "");
    row.innerHTML = `<div class="head"><span class="breed-name"><span class="rank">${String(i + 1).padStart(2,"0")}</span><span></span></span><span class="pct">${pct}%</span></div>
                     <div class="track"><div class="fill"></div></div>`;
    row.querySelector(".breed-name span:last-child").textContent = h.ras;
    resultsEl.appendChild(row);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      row.querySelector(".fill").style.width = pct + "%";
    }));
  });
  resultsEl.hidden = false;
  setStatus("");
  if (hasil[0].probabilitas < 0.5) {
    warningEl.textContent = "Keyakinan model rendah. Coba foto lain yang lebih jelas, dengan kucing di bagian tengah gambar.";
    warningEl.hidden = false;
  }
}

async function predict() {
  if (!currentFile) return;
  btnPredict.disabled = true;
  btnPredict.classList.add("loading");
  btnPredict.querySelector("span").textContent = "Menganalisis";
  dropzone.classList.add("scanning");
  clearResults();
  statusEl.innerHTML = '<div class="status-ring"><span></span></div><div><strong>Menganalisis citra</strong><p>Mengekstrak pola visual dan ras.</p></div>';
  statusEl.className = "status loading";
  const form = new FormData();
  form.append("gambar", currentFile);
  try {
    const res = await fetch("/predict", { method: "POST", body: form });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Terjadi kesalahan pada server.");
    render(data.hasil);
  } catch (err) {
    setStatus(err.message, true);
  } finally {
    btnPredict.disabled = false;
    btnPredict.classList.remove("loading");
    btnPredict.querySelector("span").textContent = "Analisis foto";
    dropzone.classList.remove("scanning");
  }
}

fileInput.addEventListener("change", () => loadFile(fileInput.files[0]));
btnPredict.addEventListener("click", predict);
btnReset.addEventListener("click", reset);
["dragenter", "dragover"].forEach((ev) =>
  dropzone.addEventListener(ev, (e) => { e.preventDefault(); dropzone.classList.add("drag"); }));
["dragleave", "drop"].forEach((ev) =>
  dropzone.addEventListener(ev, (e) => { e.preventDefault(); dropzone.classList.remove("drag"); }));
dropzone.addEventListener("drop", (e) => loadFile(e.dataTransfer.files[0]));
dropzone.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fileInput.click(); } });

const ambientOne = document.querySelector(".ambient-one");
const ambientTwo = document.querySelector(".ambient-two");
window.addEventListener("pointermove", (event) => {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const x = event.clientX / window.innerWidth - .5;
  const y = event.clientY / window.innerHeight - .5;
  ambientOne.style.transform = `translate(${x * 18}px, ${y * 18}px)`;
  ambientTwo.style.transform = `translate(${-x * 12}px, ${-y * 12}px)`;
}, { passive: true });

const photoSlides = [...document.querySelectorAll(".photo-slide")];
let activePhoto = 0;
if (photoSlides.length > 1) {
  setInterval(() => {
    photoSlides[activePhoto].classList.remove("active");
    activePhoto = (activePhoto + 1) % photoSlides.length;
    photoSlides[activePhoto].classList.add("active");
  }, 6500);
}
