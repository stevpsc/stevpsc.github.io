// ==========================================
// 1. DATOS REALES DE LOS ESTUDIANTES Y MATERIAS
// ==========================================
const INITIAL_STUDENTS = [
  { id: "TIC-LC-01", name: "ALCIVAR CAGUA ANGEL ADRIANO" },
  { id: "TIC-LC-02", name: "ANGULO MECIAS AURA MARIA" },
  { id: "TIC-LC-03", name: "ARBOLEDA PRECIADO DAYANNA MARINA" },
  { id: "TIC-LC-04", name: "ARBOLEDA CEDEÑO ERICK ALEXANDER" },
  { id: "TIC-LC-05", name: "BRAVO BENAVIDEZ JOSTHYN JAIR" },
  { id: "TIC-LC-06", name: "DELGADO BONE SARA VERONICA" },
  { id: "TIC-LC-07", name: "ERAZO MENDIETA CARLOS MAXIMILIANO" },
  { id: "TIC-LC-08", name: "INTRIAGO PARRAGA MARIA JESUS" },
  { id: "TIC-LC-09", name: "OCHOA LINO OSCAR ADRIAN" },
  { id: "TIC-LC-10", name: "PILLAJO VILLALBA ALAN JAIR" },
  { id: "TIC-LC-11", name: "PINCAY PICO DEIVY JAHIR" },
  { id: "TIC-LC-12", name: "POROZO MARTINEZ NOELIA JAMILETH" },
  { id: "TIC-LC-13", name: "PROAÑO VARELA JERAMY TOMAS" },
  { id: "TIC-LC-14", name: "QUIÑONEZ CHEME SKARLETH JAMILETH" },
  { id: "TIC-LC-15", name: "RIVERA PINARGOTE JOSÉ CARLOS" },
  { id: "TIC-LC-16", name: "RODRÍGUEZ RAMÍREZ DANIELA ESTEFANÍA" },
  { id: "TIC-LC-17", name: "ROMERO CAICEDO HUGO WLADIMIR" },
  { id: "TIC-LC-18", name: "SAMANIEGO QUINTERO MELANY DENISSE" },
  { id: "TIC-LC-19", name: "TADAY CHAVES JORDY" },
  { id: "TIC-LC-20", name: "VELEZ CEDEÑO CHARLIE JOEL" },
  { id: "TIC-LC-21", name: "VELIZ PLAZA STEVEN JOSUE" },
  { id: "TIC-LC-22", name: "ZAMBRANO DELGADO JESSICA MONSERRATE" },
  { id: "TIC-LC-23", name: "SCARLETH JULIETH GONZALEZ LOOR" },
  { id: "TIC-LC-24", name: "PAVÓN SOLEDISPA YERICK GABRIEL" }
];

const SUBJECTS = [
  { id: "TIC-101", name: "Expresión Oral y Escrita", teacher: "Ing. Belky Quintero" },
  { id: "TIC-102", name: "Introducción a la Programación", teacher: "Ing. María Nela Quiñonez Cortes" },
  { id: "TIC-103", name: "Cátedra", teacher: "Ing. María Nela Quiñonez Cortes" },
  { id: "TIC-104", name: "Introducción a las Matemáticas", teacher: "Ing. Geoconda Parra" },
  { id: "TIC-105", name: "Introducción a la Estadística Básica", teacher: "Ing. Claribel Trello" },
  { id: "TIC-106", name: "Técnica de Estudio", teacher: "Lic. Maria Chasin Preciado" },
  { id: "TIC-107", name: "Proyecto Integrador de Saberes", teacher: "Ing. Pamela Burgos Torres" }
];

// ==========================================
// 2. ESTADO GLOBAL Y VARIABLES
// ==========================================
let html5QrCode = null;
let currentCameraIndex = 0;
let availableCameras = [];
let isScanning = false;

// ==========================================
// 3. INICIALIZACIÓN UNIFICADA
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
  initStorage();
  initPestanas();
  initSubjects();
  initDatePicker();
  renderStudentsList();
  renderAttendanceTable();
  setupEventListeners();

  if (typeof THREE !== "undefined") {
    init3DBackground();
  }
  
  init3DTiltEffect();
});

function initStorage() {
  const currentSaved = localStorage.getItem("canvas_students");
  if (!currentSaved || JSON.parse(currentSaved).length !== INITIAL_STUDENTS.length) {
    localStorage.setItem("canvas_students", JSON.stringify(INITIAL_STUDENTS));
  }
  if (!localStorage.getItem("canvas_attendance")) {
    localStorage.setItem("canvas_attendance", JSON.stringify({}));
  }
}

function getStudents() {
  return JSON.parse(localStorage.getItem("canvas_students")) || INITIAL_STUDENTS;
}

function getAttendanceData() {
  return JSON.parse(localStorage.getItem("canvas_attendance")) || {};
}

function saveAttendanceData(data) {
  localStorage.setItem("canvas_attendance", JSON.stringify(data));
}

// ==========================================
// 4. CONTROL DE PESTAÑAS (NAVEGACIÓN)
// ==========================================
function initPestanas() {
  const currentPath = window.location.pathname;
  const navButtons = document.querySelectorAll("nav.pestanas button");

  navButtons.forEach(btn => {
    const link = btn.querySelector("a");
    if (link && currentPath.includes(link.getAttribute("href").replace("./", ""))) {
      navButtons.forEach(b => b.classList.remove("activo"));
      btn.classList.add("activo");
    }
  });
}

// ==========================================
// 5. ASISTENCIA Y MATERIAS
// ==========================================
function initDatePicker() {
  const dateInput = document.getElementById("attDate");
  if (dateInput && !dateInput.value) {
    const today = new Date().toISOString().split("T")[0];
    dateInput.value = today;
  }
}

function initSubjects() {
  const subjectSelect = document.getElementById("attSubject");
  const teacherInput = document.getElementById("attTeacher");

  if (!subjectSelect) return;

  subjectSelect.innerHTML = "";
  SUBJECTS.forEach(sub => {
    const option = document.createElement("option");
    option.value = sub.id;
    option.textContent = `${sub.id} - ${sub.name}`;
    subjectSelect.appendChild(option);
  });

  const updateTeacher = () => {
    const selected = SUBJECTS.find(s => s.id === subjectSelect.value);
    if (selected && teacherInput) {
      teacherInput.value = selected.teacher;
    }
  };

  subjectSelect.addEventListener("change", () => {
    updateTeacher();
    renderAttendanceTable();
  });

  updateTeacher();
}

function getKey() {
  const date = document.getElementById("attDate")?.value || new Date().toISOString().split("T")[0];
  const subject = document.getElementById("attSubject")?.value || "GENERAL";
  return `${date}_${subject}`;
}

// ==========================================
// 6. RENDERIZAR VISTAS Y ASISTENCIA
// ==========================================
function renderStudentsList(filterText = "") {
  const grid = document.getElementById("stuGrid");
  if (!grid) return;

  const students = getStudents();
  grid.innerHTML = "";

  const filtered = students.filter(s => 
    s.name.toLowerCase().includes(filterText.toLowerCase()) || 
    s.id.toLowerCase().includes(filterText.toLowerCase())
  );

  filtered.forEach(stu => {
    const card = document.createElement("div");
    card.className = "estudiante-tarjeta";
    card.innerHTML = `
      <div class="estudiante-superior">
        <div class="avatar">${stu.name.charAt(0)}</div>
        <div>
          <div class="estudiante-nombre">${stu.name}</div>
          <div class="estudiante-codigo">${stu.id}</div>
        </div>
      </div>
      <div class="estudiante-acciones">
        <button class="boton boton-primario" onclick="openCarnet('${stu.id}', '${stu.name.replace(/'/g, "\\'")}')">🪪 Ver Carné QR</button>
      </div>
    `;
    grid.appendChild(card);
  });

  init3DTiltEffect();
}

function renderAttendanceTable() {
  const attBody = document.getElementById("attBody");
  if (!attBody) return;

  const students = getStudents();
  const allData = getAttendanceData();
  const currentKey = getKey();
  const sessionData = allData[currentKey] || {};

  attBody.innerHTML = "";

  let countPresente = 0;
  let countAusente = 0;
  let countTarde = 0;

  students.forEach(stu => {
    const record = sessionData[stu.id] || { status: "ausente", time: "--:--" };

    if (record.status === "presente") countPresente++;
    else if (record.status === "tarde") countTarde++;
    else countAusente++;

    const row = document.createElement("div");
    row.className = "fila-asistencia";
    row.innerHTML = `
      <div class="columna nombre">${stu.name}</div>
      <div class="columna codigo">${stu.id}</div>
      <div class="columna estado">
        <span class="estado-pastilla ${record.status}">${record.status.toUpperCase()}</span>
      </div>
      <div class="columna hora">${record.time}</div>
      <div class="columna acciones">
        <div class="fila-acciones">
          <button class="${record.status === 'presente' ? 'activo presente' : ''}" onclick="setAttendanceStatus('${stu.id}', 'presente')">Presente</button>
          <button class="${record.status === 'tarde' ? 'activo tarde' : ''}" onclick="setAttendanceStatus('${stu.id}', 'tarde')">Atraso</button>
          <button class="${record.status === 'ausente' ? 'activo ausente' : ''}" onclick="setAttendanceStatus('${stu.id}', 'ausente')">Ausente</button>
        </div>
      </div>
    `;
    attBody.appendChild(row);
  });

  renderCounters(students.length, countPresente, countTarde, countAusente);
  init3DTiltEffect();
}

function renderCounters(total, presente, tarde, ausente) {
  const countersEl = document.getElementById("counters");
  if (!countersEl) return;

  countersEl.innerHTML = `
    <div class="contador total">Total: ${total}</div>
    <div class="contador presente">Presentes: ${presente}</div>
    <div class="contador tarde">Atrasos: ${tarde}</div>
    <div class="contador ausente">Ausentes: ${ausente}</div>
  `;
}

function setAttendanceStatus(studentId, status, customTime = null) {
  const allData = getAttendanceData();
  const currentKey = getKey();

  if (!allData[currentKey]) {
    allData[currentKey] = {};
  }

  const now = new Date();
  const timeStr = customTime || now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  allData[currentKey][studentId] = {
    status: status,
    time: status === 'ausente' ? '--:--' : timeStr
  };

  saveAttendanceData(allData);
  renderAttendanceTable();
}

// ==========================================
// 7. GENERACIÓN DE CÓDIGO QR Y MODAL
// ==========================================
function openCarnet(id, name) {
  const modal = document.getElementById("qrOverlay");
  const nameEl = document.getElementById("carnetName");
  const codeEl = document.getElementById("carnetCode");
  const qrHolder = document.getElementById("qrCanvasHolder");

  if (!modal || !qrHolder) return;

  nameEl.textContent = name;
  codeEl.textContent = id;
  qrHolder.innerHTML = "";

  new QRCode(qrHolder, {
    text: id,
    width: 160,
    height: 160,
    colorDark: "#12213B",
    colorLight: "#ffffff",
    correctLevel: QRCode.CorrectLevel.H
  });

  modal.classList.add("activo");
}

function closeCarnet() {
  const modal = document.getElementById("qrOverlay");
  if (modal) modal.classList.remove("activo");
}

function downloadQrCode() {
  const canvas = document.querySelector("#qrCanvasHolder canvas");
  const img = document.querySelector("#qrCanvasHolder img");

  let imageSrc = "";
  if (canvas) {
    imageSrc = canvas.toDataURL("image/png");
  } else if (img) {
    imageSrc = img.src;
  }

  if (imageSrc) {
    const link = document.createElement("a");
    link.href = imageSrc;
    link.download = `Carnet_QR_${document.getElementById("carnetCode").textContent}.png`;
    link.click();
  }
}

// ==========================================
// 8. ESCÁNER QR CON SELECCIÓN DE CÁMARA
// ==========================================
async function startQrScanner() {
  const readerEl = document.getElementById("reader");
  const btnStart = document.getElementById("btnStartScan");
  const btnStop = document.getElementById("btnStopScan");
  const btnSwitch = document.getElementById("btnSwitchCam");
  const feedback = document.getElementById("scanFeedback");

  if (!readerEl) return;

  try {
    availableCameras = await Html5Qrcode.getCameras();
    if (!availableCameras || availableCameras.length === 0) {
      if (feedback) {
        feedback.className = "error";
        feedback.textContent = "No se encontraron cámaras disponibles.";
      }
      return;
    }

    if (!html5QrCode) {
      html5QrCode = new Html5Qrcode("reader");
    }

    const cameraId = availableCameras[currentCameraIndex].id;

    await html5QrCode.start(
      cameraId,
      {
        fps: 10,
        qrbox: { width: 220, height: 220 }
      },
      onScanSuccess,
      onScanFailure
    );

    isScanning = true;
    if (readerEl) readerEl.style.display = "block";
    if (btnStart) btnStart.style.display = "none";
    if (btnStop) btnStop.style.display = "inline-flex";
    if (btnSwitch && availableCameras.length > 1) {
      btnSwitch.style.display = "inline-flex";
    }

    if (feedback) {
      feedback.className = "correcto";
      feedback.textContent = "Cámara activa. Escaneando...";
    }
  } catch (err) {
    if (feedback) {
      feedback.className = "error";
      feedback.textContent = "Error al acceder a la cámara: " + err;
    }
  }
}

async function stopQrScanner() {
  if (html5QrCode && isScanning) {
    await html5QrCode.stop();
    isScanning = false;
  }

  const btnStart = document.getElementById("btnStartScan");
  const btnStop = document.getElementById("btnStopScan");
  const btnSwitch = document.getElementById("btnSwitchCam");
  const feedback = document.getElementById("scanFeedback");

  if (btnStart) btnStart.style.display = "inline-flex";
  if (btnStop) btnStop.style.display = "none";
  if (btnSwitch) btnSwitch.style.display = "none";
  if (feedback) feedback.textContent = "";
}

async function switchCamera() {
  if (availableCameras.length <= 1) return;

  currentCameraIndex = (currentCameraIndex + 1) % availableCameras.length;
  await stopQrScanner();
  await startQrScanner();
}

function onScanSuccess(decodedText) {
  const students = getStudents();
  const student = students.find(s => s.id === decodedText.trim());
  const feedback = document.getElementById("scanFeedback");

  if (student) {
    setAttendanceStatus(student.id, "presente");
    if (feedback) {
      feedback.className = "correcto";
      feedback.textContent = `✓ Registrado: ${student.name} (${student.id})`;
    }
  } else {
    if (feedback) {
      feedback.className = "error";
      feedback.textContent = `❌ Código no reconocido: ${decodedText}`;
    }
  }
}

function onScanFailure(error) {
  // Búsqueda continua en streaming
}

// ==========================================
// 9. EXPORTACIÓN A CSV
// ==========================================
function exportToCSV() {
  const students = getStudents();
  const allData = getAttendanceData();
  const currentKey = getKey();
  const sessionData = allData[currentKey] || {};

  let csvContent = "data:text/csv;charset=utf-8,Codigo,Nombre,Estado,Hora\n";

  students.forEach(stu => {
    const rec = sessionData[stu.id] || { status: "ausente", time: "--:--" };
    csvContent += `"${stu.id}","${stu.name}","${rec.status}","${rec.time}"\n`;
  });

  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `Asistencia_${currentKey}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// ==========================================
// 10. EVENT LISTENERS
// ==========================================
function setupEventListeners() {
  const searchInput = document.getElementById("stuSearch");
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      renderStudentsList(e.target.value);
    });
  }

  const dateInput = document.getElementById("attDate");
  if (dateInput) {
    dateInput.addEventListener("change", () => {
      renderAttendanceTable();
    });
  }

  document.getElementById("btnStartScan")?.addEventListener("click", startQrScanner);
  document.getElementById("btnStopScan")?.addEventListener("click", stopQrScanner);
  document.getElementById("btnSwitchCam")?.addEventListener("click", switchCamera);
  document.getElementById("btnExport")?.addEventListener("click", exportToCSV);
  document.getElementById("closeCarnet")?.addEventListener("click", closeCarnet);
  document.getElementById("btnDownloadQr")?.addEventListener("click", downloadQrCode);
}

// ==========================================
// 11. MOTOR Y EFECTOS 3D
// ==========================================
function init3DBackground() {
  if (document.getElementById("canvas-3d-bg")) return;

  const bgCanvas = document.createElement("canvas");
  bgCanvas.id = "canvas-3d-bg";
  document.body.appendChild(bgCanvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.z = 400;

  const renderer = new THREE.WebGLRenderer({ canvas: bgCanvas, alpha: true, antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const geometry = new THREE.BufferGeometry();
  const count = 120;
  const positions = new Float32Array(count * 3);

  for (let i = 0; i < count * 3; i++) {
    positions[i] = (Math.random() - 0.5) * 800;
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const material = new THREE.PointsMaterial({
    size: 4,
    color: 0x2FB6A6,
    transparent: true,
    opacity: 0.6
  });

  const particles = new THREE.Points(geometry, material);
  scene.add(particles);

  let mouseX = 0;
  let mouseY = 0;

  window.addEventListener("mousemove", (e) => {
    mouseX = (e.clientX - window.innerWidth / 2) * 0.05;
    mouseY = (e.clientY - window.innerHeight / 2) * 0.05;
  });

  function animate() {
    requestAnimationFrame(animate);

    particles.rotation.y += 0.0015;
    particles.rotation.x += 0.0008;

    camera.position.x += (mouseX - camera.position.x) * 0.03;
    camera.position.y += (-mouseY - camera.position.y) * 0.03;
    camera.lookAt(scene.position);

    renderer.render(scene, camera);
  }

  animate();

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
}

function init3DTiltEffect() {
  // Desactivado en teléfonos y dispositivos táctiles para permitir scroll natural
  if (window.innerWidth <= 768 || 'ontouchstart' in window) return;

  const cards = document.querySelectorAll(".tarjeta, .portada-tarjeta, .estudiante-tarjeta, .ejemplo, .escaneo-contenedor, .asistencia-barra, .fila-asistencia");

  cards.forEach(card => {
    if (card.dataset.tiltInitialized) return;
    card.dataset.tiltInitialized = "true";

    card.addEventListener("mousemove", (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;

      const rotateX = (-y / rect.height) * 10; 
      const rotateY = (x / rect.width) * 10;

      card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(8px)`;
    });

    card.addEventListener("mouseleave", () => {
      card.style.transform = "perspective(1000px) rotateX(0deg) rotateY(0deg) translateZ(0px)";
    });
  });
}