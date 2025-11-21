/* app.js
   Implementación del algoritmo voraz (Greedy) para asignación de becas.
   - Datos embebidos (dataset de 20 estudiantes).
   - Normalización y cálculo de puntajes.
   - Controles: Iniciar, Siguiente decisión, Ver resultado final, Reiniciar.
   - Métricas en tiempo real y animación de barras.
*/

/* ----------------------------
   Datos: dataset con 20 estudiantes
   Campos: id, nombre, promedio, participacion ('Alta','Media','Baja','Ninguna'), sisben (A1,A2,A3,B1..)
   ---------------------------- */
const DATASET = [
  { id: 1,  nombre: "Ana Torres",        promedio: 4.6, participacion: "Alta",   sisben: "A2" },
  { id: 2,  nombre: "Camilo Pérez",      promedio: 4.3, participacion: "Media",  sisben: "B1" },
  { id: 3,  nombre: "Luisa Gómez",       promedio: 4.8, participacion: "Alta",   sisben: "A1" },
  { id: 4,  nombre: "Julián García",     promedio: 4.0, participacion: "Baja",   sisben: "B3" },
  { id: 5,  nombre: "Daniela Ruiz",      promedio: 3.9, participacion: "Alta",   sisben: "B2" },
  { id: 6,  nombre: "María Martínez",    promedio: 4.7, participacion: "Media",  sisben: "A3" },
  { id: 7,  nombre: "Juan Esteban",      promedio: 3.8, participacion: "Ninguna",sisben: "B4" },
  { id: 8,  nombre: "Paola Morales",     promedio: 4.5, participacion: "Alta",   sisben: "A1" },
  { id: 9,  nombre: "Esteban Vega",      promedio: 4.1, participacion: "Media",  sisben: "B1" },
  { id: 10, nombre: "Valeria Ramos",     promedio: 4.9, participacion: "Alta",   sisben: "A2" },
  { id: 11, nombre: "Samuel Peña",       promedio: 3.7, participacion: "Baja",   sisben: "B3" },
  { id: 12, nombre: "Natalia Cordero",   promedio: 4.2, participacion: "Media",  sisben: "A3" },
  { id: 13, nombre: "Andrés Barrios",    promedio: 3.5, participacion: "Ninguna",sisben: "B4" },
  { id: 14, nombre: "Laura Quintero",    promedio: 4.4, participacion: "Alta",   sisben: "A1" },
  { id: 15, nombre: "Felipe Mendoza",    promedio: 4.0, participacion: "Baja",   sisben: "B2" },
  { id: 16, nombre: "Carolina Díaz",     promedio: 4.6, participacion: "Alta",   sisben: "A3" },
  { id: 17, nombre: "Mateo Herrera",     promedio: 4.3, participacion: "Media",  sisben: "A2" },
  { id: 18, nombre: "Sara Villalba",     promedio: 3.9, participacion: "Alta",   sisben: "B1" },
  { id: 19, nombre: "Luis Fernández",    promedio: 4.8, participacion: "Media",  sisben: "A1" },
  { id: 20, nombre: "Isabella López",    promedio: 4.2, participacion: "Baja",   sisben: "B3" }
];

/* ----------------------------
   Mapeos y utilidades de normalización
   ---------------------------- */
const PART_MAP = { "Alta": 1.0, "Media": 0.7, "Baja": 0.4, "Ninguna": 0.0 };
const SIS_MAP = { /* SISBEN más vulnerable => más puntos */
  "A1": 1.0, "A2": 1.0, "A3": 1.0,
  "B1": 0.7, "B2": 0.7, "B3": 0.7, "B4": 0.7
};

/* ----------------------------
   DOM elements
   ---------------------------- */
const weightProm = document.getElementById('weightProm');
const weightPart = document.getElementById('weightPart');
const weightSis = document.getElementById('weightSis');

const btnInit = document.getElementById('btnInit');
const btnNext = document.getElementById('btnNext');
const btnFinal = document.getElementById('btnFinal');
const btnReset = document.getElementById('btnReset');

const rankingEl = document.getElementById('ranking');
const studentsTbody = document.querySelector('#studentsTable tbody');
const selectedListEl = document.getElementById('selectedList');

const numBecasEl = document.getElementById('numBecas');
const totalStudentsEl = document.getElementById('totalStudents');
const selectedCountEl = document.getElementById('selectedCount');
const execTimeEl = document.getElementById('execTime');

/* ----------------------------
   Estado de la simulación
   ---------------------------- */
const NUM_BECAS = 10;
let workingStudents = []; // copia con puntajes
let selectedIndices = [];  // índices en workingStudents ya seleccionados
let sortedStudents = [];   // referencia ordenada
let stepIndex = 0;         // cuántos seleccionados hemos hecho
let lastExecTime = 0;

/* Mostrar total estudiantes y número de becas */
numBecasEl.textContent = NUM_BECAS;
totalStudentsEl.textContent = DATASET.length;

/* ----------------------------
   Funciones principales
   ---------------------------- */

/**
 * normalizaPesos: toma los pesos ingresados (pueden no sumar 100)
 * devuelve pesos normalizados en forma de fracción (suma 1).
 */
function normalizaPesos(p1, p2, p3) {
  const s = p1 + p2 + p3;
  if (s <= 0) return [0.5, 0.3, 0.2];
  return [p1 / s, p2 / s, p3 / s];
}

/**
 * calculaPuntajes: crea una copia del dataset con el campo 'puntaje'.
 * Usa la fórmula:
 * puntaje = (promedio/5 * wProm) + (participacionNorm * wPart) + (sisbenNorm * wSis)
 */
function calculaPuntajes(weights) {
  const [wProm, wPart, wSis] = weights;
  const start = performance.now();

  const arr = DATASET.map(s => {
    const promNorm = Math.max(0, Math.min(1, s.promedio / 5));
    const partNorm = PART_MAP[s.participacion] ?? 0;
    const sisNorm = SIS_MAP[s.sisben] ?? 0.4;
    const puntaje = (promNorm * wProm) + (partNorm * wPart) + (sisNorm * wSis);
    return { ...s, promNorm, partNorm, sisNorm, puntaje };
  });

  const end = performance.now();
  lastExecTime = Math.round(end - start);
  execTimeEl.textContent = `${lastExecTime} ms`;
  return arr;
}

/**
 * renderRanking: muestra la lista ordenada con barras animadas según puntaje.
 */
function renderRanking(arr) {
  rankingEl.innerHTML = '';
  // Encontrar máximo para escalar
  const maxScore = Math.max(...arr.map(x => x.puntaje), 1);
  arr.forEach((s, i) => {
    const item = document.createElement('div'); item.className = 'item';
    const info = document.createElement('div'); info.className = 'info';
    info.innerHTML = `<strong>${s.nombre}</strong> <div style="font-size:0.85rem;color:#cfe5ff">Prom: ${s.promedio.toFixed(2)} — Part: ${s.participacion} — ${s.sisben}</div>`;
    const barwrap = document.createElement('div'); barwrap.className = 'barwrap';
    const bar = document.createElement('span'); bar.className = 'bar';
    // width porcentaje según la relación con el máximo
    const pct = Math.round((s.puntaje / maxScore) * 100);
    bar.style.width = '0%'; // inicia en 0 para animar
    const scoreEl = document.createElement('div'); scoreEl.className = 'score';
    scoreEl.textContent = s.puntaje.toFixed(3);

    barwrap.appendChild(bar);
    item.appendChild(info);
    item.appendChild(barwrap);
    item.appendChild(scoreEl);

    rankingEl.appendChild(item);
    // animar (usar timeout para que transicione)
    setTimeout(() => { bar.style.width = pct + '%'; }, 40 + i * 40);
    // añadir un atributo para identificar el index
    item.dataset.index = i;
  });
}

/**
 * renderTable: muestra la tabla con puntajes (orden original o actual)
 */
function renderTable(arr) {
  studentsTbody.innerHTML = '';
  arr.forEach(s => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${s.id}</td>
                    <td>${s.nombre}</td>
                    <td>${s.promedio.toFixed(2)}</td>
                    <td>${s.participacion} (${s.partNorm ?? s.partNorm})</td>
                    <td>${s.sisben}</td>
                    <td>${s.puntaje.toFixed(3)}</td>`;
    studentsTbody.appendChild(tr);
  });
}

/**
 * ordenarPorPuntaje: ordena descendentemente y guarda referencia
 */
function ordenarPorPuntaje(arr) {
  const copy = [...arr];
  copy.sort((a,b) => b.puntaje - a.puntaje);
  return copy;
}

/* ----------------------------
   Controladores de los botones
   ---------------------------- */

btnInit.addEventListener('click', () => {
  // leer pesos desde inputs
  const w1 = Number(weightProm.value);
  const w2 = Number(weightPart.value);
  const w3 = Number(weightSis.value);
  const weights = normalizaPesos(w1, w2, w3);

  // calcular puntajes y ordenar
  workingStudents = calculaPuntajes(weights);
  sortedStudents = ordenarPorPuntaje(workingStudents);

  // reset estado de selección
  selectedIndices = [];
  stepIndex = 0;
  selectedListEl.innerHTML = '';
  selectedCountEl.textContent = '0';
  execTimeEl.textContent = `${lastExecTime} ms`;

  // render inicial
  renderRanking(sortedStudents);
  renderTable(sortedStudents);

  // habilitar botones de control
  btnNext.disabled = false;
  btnFinal.disabled = false;
  btnReset.disabled = false;

  // actualizar métricas
  totalStudentsEl.textContent = DATASET.length;
});

btnNext.addEventListener('click', () => {
  // seleccionar el siguiente mayor puntaje que NO esté seleccionado
  if (!sortedStudents || sortedStudents.length === 0) return;
  // saltar ya seleccionados
  let idx = 0;
  while (idx < sortedStudents.length && selectedIndices.includes(idx)) idx++;
  if (idx >= sortedStudents.length) return;

  // seleccionar la siguiente opción disponible
  const seleccionado = sortedStudents[idx];
  selectedIndices.push(idx);
  stepIndex++;

  // pintar en la lista de seleccionados
  const li = document.createElement('li');
  li.textContent = `${seleccionado.nombre} — Puntaje: ${seleccionado.puntaje.toFixed(3)} — Prom: ${seleccionado.promedio.toFixed(2)}`;
  selectedListEl.appendChild(li);

  selectedCountEl.textContent = `${selectedIndices.length}`;

  // resaltar en ranking visualmente (buscamos el elemento)
  const items = rankingEl.querySelectorAll('.item');
  const item = items[idx];
  if (item) {
    item.style.outline = '3px solid rgba(255,215,120,0.12)';
    item.style.transform = 'scale(1.01)';
    setTimeout(() => { item.style.transform = 'scale(1)'; }, 400);
  }

  // Si ya alcanzó numero de becas, deshabilitar avanzar
  if (selectedIndices.length >= NUM_BECAS) {
    btnNext.disabled = true;
    btnFinal.disabled = true;
  }
});

btnFinal.addEventListener('click', () => {
  // seleccionar los top NUM_BECAS de golpe
  selectedListEl.innerHTML = '';
  selectedIndices = [];
  for (let i = 0; i < Math.min(NUM_BECAS, sortedStudents.length); i++) {
    selectedIndices.push(i);
    const s = sortedStudents[i];
    const li = document.createElement('li');
    li.textContent = `${s.nombre} — Puntaje: ${s.puntaje.toFixed(3)} — Prom: ${s.promedio.toFixed(2)}`;
    selectedListEl.appendChild(li);
  }
  selectedCountEl.textContent = `${selectedIndices.length}`;
  btnNext.disabled = true;
  btnFinal.disabled = true;
});

btnReset.addEventListener('click', () => {
  // volver al estado inicial
  selectedIndices = [];
  sortedStudents = [];
  workingStudents = [];
  selectedListEl.innerHTML = '';
  rankingEl.innerHTML = '';
  studentsTbody.innerHTML = '';
  execTimeEl.textContent = '0 ms';
  selectedCountEl.textContent = '0';
  btnNext.disabled = true;
  btnFinal.disabled = true;
  btnReset.disabled = true;
});

/* ----------------------------
   Inicialización: mostrar tabla vacía (solo datos sin puntaje)
   ---------------------------- */
(function initUI(){
  // render tabla original sin puntaje calculado
  const base = DATASET.map(s => ({ ...s, puntaje: 0 }));
  renderTable(base);
})();
