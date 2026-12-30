// 1. CONECTAR CON EL HTML
const inputNotaMaxima = document.getElementById("notaMaxima");
const inputNotaMinima = document.getElementById("notaMinima");
const checkRedondeo = document.getElementById("redondeo");

const inputNombreCurso = document.getElementById("nombreCurso");
const inputCreditosCurso = document.getElementById("creditosCurso");
const btnAgregarCurso = document.getElementById("btnAgregarCurso");
const listaCursosDiv = document.getElementById("listaCursos");
const spanTotalCreditos = document.getElementById("totalCreditos");
const spanPromedioCiclo = document.getElementById("promedioCiclo");

const sinCursoMensaje = document.getElementById("sinCursoMensaje");
const panelCursoActivo = document.getElementById("panelCursoActivo");
const tituloCursoActivo = document.getElementById("tituloCursoActivo");

const inputNombre = document.getElementById("nombre");
const inputNota = document.getElementById("nota");
const inputPeso = document.getElementById("peso");
const btnAgregar = document.getElementById("btnAgregar");

const listaEvaluaciones = document.getElementById("listaEvaluaciones");
const spanPromedio = document.getElementById("promedioActual");
const pMensajeFinal = document.getElementById("mensajeFinal");

// 2. ESTADO GLOBAL Y LOCALSTORAGE
const CLAVE_STORAGE = "planificador_notas_v1";

let estado = {
  config: {
    notaMaxima: 20,
    notaMinima: 11,
    redondeo: true
  },
  cursos: [],
  cursoActivoId: null
};

function guardarDatos() {
  // Convierte el objeto JavaScript a texto JSON y lo guarda en el navegador
  localStorage.setItem(CLAVE_STORAGE, JSON.stringify(estado));
}

function cargarDatos() {
  const guardado = localStorage.getItem(CLAVE_STORAGE);
  if (!guardado) return;

  try {
    const datos = JSON.parse(guardado);
    if (datos && Array.isArray(datos.cursos)) {
      estado = datos;
      inputNotaMaxima.value = estado.config.notaMaxima;
      inputNotaMinima.value = estado.config.notaMinima;
      checkRedondeo.checked = estado.config.redondeo;
    }
  } catch (error) {
    console.error("Error al leer datos guardados:", error);
  }
}

// 3. FUNCIONES AUXILIARES DE CÁLCULO
function obtenerCursoActivo() {
  return estado.cursos.find((curso) => curso.id === estado.cursoActivoId) || null;
}

function calcularResumenCurso(curso) {
  let puntosAcumulados = 0;
  let pesoTotal = 0;

  for (let i = 0; i < curso.evaluaciones.length; i++) {
    const item = curso.evaluaciones[i];
    puntosAcumulados += item.nota * (item.peso / 100);
    pesoTotal += item.peso;
  }

  return { puntosAcumulados, pesoTotal };
}

// 4. GESTIÓN DE CURSOS
function agregarCurso() {
  const nombre = inputNombreCurso.value.trim();
  const creditos = parseFloat(inputCreditosCurso.value);

  if (nombre === "" || isNaN(creditos) || creditos <= 0) {
    alert("Ingresa el nombre del curso y una cantidad válida de créditos (mayor a 0).");
    return;
  }

  const nuevoCurso = {
    id: Date.now(), // Número único basado en la hora actual en milisegundos
    nombre: nombre,
    creditos: creditos,
    evaluaciones: []
  };

  estado.cursos.push(nuevoCurso);
  estado.cursoActivoId = nuevoCurso.id;

  inputNombreCurso.value = "";
  inputCreditosCurso.value = "";

  guardarDatos();
  actualizarPantalla();
}

function seleccionarCurso(id) {
  estado.cursoActivoId = id;
  guardarDatos();
  actualizarPantalla();
}

function eliminarCurso(id, evento) {
  // Evita que el clic en la "X" active también el clic de seleccionar la tarjeta
  evento.stopPropagation();

  estado.cursos = estado.cursos.filter((curso) => curso.id !== id);

  if (estado.cursoActivoId === id) {
    estado.cursoActivoId = estado.cursos.length > 0 ? estado.cursos[0].id : null;
  }

  guardarDatos();
  actualizarPantalla();
}

// 5. GESTIÓN DE EVALUACIONES DEL CURSO ACTIVO
function agregarEvaluacion() {
  const curso = obtenerCursoActivo();
  if (!curso) return;

  const nombre = inputNombre.value.trim();
  const nota = parseFloat(inputNota.value);
  const peso = parseFloat(inputPeso.value);
  const notaMaxima = parseFloat(inputNotaMaxima.value);

  if (isNaN(notaMaxima) || notaMaxima <= 0) {
    alert("Ingresa una nota máxima válida en la configuración.");
    return;
  }

  if (nombre === "" || isNaN(nota) || isNaN(peso)) {
    alert("Por favor, completa el nombre, la nota y el peso.");
    return;
  }

  if (nota < 0 || nota > notaMaxima) {
    alert(`La nota debe estar entre 0 y ${notaMaxima}.`);
    return;
  }

  if (peso <= 0 || peso > 100) {
    alert("El peso debe ser mayor a 0% y máximo 100%.");
    return;
  }

  const { pesoTotal } = calcularResumenCurso(curso);
  if (Number((pesoTotal + peso).toFixed(2)) > 100) {
    const disponible = Number((100 - pesoTotal).toFixed(2));
    alert(`El peso total no puede pasar de 100%. Solo te queda ${disponible}% disponible.`);
    return;
  }

  curso.evaluaciones.push({ nombre, nota, peso });

  inputNombre.value = "";
  inputNota.value = "";
  inputPeso.value = "";
  inputNombre.focus();

  guardarDatos();
  actualizarPantalla();
}

function eliminarEvaluacion(indice) {
  const curso = obtenerCursoActivo();
  if (!curso) return;

  curso.evaluaciones.splice(indice, 1);
  guardarDatos();
  actualizarPantalla();
}

// 6. DIBUJAR TODA LA PANTALLA
function actualizarPantalla() {
  // A) Dibujar tarjetas de cursos y calcular promedio ponderado del ciclo
  listaCursosDiv.innerHTML = "";

  let sumaPonderadaCiclo = 0;
  let totalCreditos = 0;

  for (let i = 0; i < estado.cursos.length; i++) {
    const curso = estado.cursos[i];
    const { puntosAcumulados } = calcularResumenCurso(curso);

    sumaPonderadaCiclo += puntosAcumulados * curso.creditos;
    totalCreditos += curso.creditos;

    const tarjeta = document.createElement("div");
    tarjeta.className = "curso-item" + (curso.id === estado.cursoActivoId ? " activo" : "");
    tarjeta.addEventListener("click", () => seleccionarCurso(curso.id));

    const info = document.createElement("div");
    info.className = "curso-info";

    const titulo = document.createElement("strong");
    titulo.textContent = curso.nombre;

    const detalle = document.createElement("span");
    detalle.textContent = `${curso.creditos} créd. • Prom: ${puntosAcumulados.toFixed(2)}`;

    info.appendChild(titulo);
    info.appendChild(detalle);

    const btnEliminar = document.createElement("button");
    btnEliminar.className = "btn-eliminar-curso";
    btnEliminar.textContent = "×";
    btnEliminar.title = "Eliminar curso";
    btnEliminar.addEventListener("click", (e) => eliminarCurso(curso.id, e));

    tarjeta.appendChild(info);
    tarjeta.appendChild(btnEliminar);
    listaCursosDiv.appendChild(tarjeta);
  }

  const promedioCiclo = totalCreditos > 0 ? sumaPonderadaCiclo / totalCreditos : 0;
  spanTotalCreditos.textContent = totalCreditos;
  spanPromedioCiclo.textContent = promedioCiclo.toFixed(2);

  // B) Mostrar u ocultar el panel de evaluaciones según haya un curso activo
  const cursoActivo = obtenerCursoActivo();
  if (!cursoActivo) {
    panelCursoActivo.classList.add("oculto");
    sinCursoMensaje.classList.remove("oculto");
    return;
  }

  panelCursoActivo.classList.remove("oculto");
  sinCursoMensaje.classList.add("oculto");
  tituloCursoActivo.textContent = `Evaluaciones de: ${cursoActivo.nombre} (${cursoActivo.creditos} créditos)`;

  // C) Dibujar evaluaciones del curso seleccionado
  listaEvaluaciones.innerHTML = "";
  const { puntosAcumulados, pesoTotal } = calcularResumenCurso(cursoActivo);

  for (let i = 0; i < cursoActivo.evaluaciones.length; i++) {
    const item = cursoActivo.evaluaciones[i];
    const aporte = item.nota * (item.peso / 100);

    const li = document.createElement("li");

    const texto = document.createElement("span");
    texto.textContent = `${item.nombre}: Nota ${item.nota} (${item.peso}%) → Aporta ${aporte.toFixed(2)} pts `;

    const btnEliminar = document.createElement("button");
    btnEliminar.textContent = "Eliminar";
    btnEliminar.addEventListener("click", () => eliminarEvaluacion(i));

    li.appendChild(texto);
    li.appendChild(btnEliminar);
    listaEvaluaciones.appendChild(li);
  }

  spanPromedio.textContent = puntosAcumulados.toFixed(2);

  if (cursoActivo.evaluaciones.length === 0) {
    pMensajeFinal.textContent = "Agrega la primera evaluación de este curso para ver el cálculo.";
    return;
  }

  const notaMaxima = parseFloat(inputNotaMaxima.value);
  const notaMinima = parseFloat(inputNotaMinima.value);

  if (isNaN(notaMaxima) || isNaN(notaMinima)) {
    pMensajeFinal.textContent = "Ingresa valores válidos en la configuración de tu universidad.";
    return;
  }

  const usaRedondeo = checkRedondeo.checked;
  const notaAprobatoriaReal = usaRedondeo ? notaMinima - 0.5 : notaMinima;
  const pesoRestante = Number((100 - pesoTotal).toFixed(2));

  if (pesoRestante <= 0) {
    if (puntosAcumulados >= notaAprobatoriaReal) {
      pMensajeFinal.textContent = `¡Felicidades! Terminaste ${cursoActivo.nombre} aprobado con ${puntosAcumulados.toFixed(2)}.`;
    } else {
      pMensajeFinal.textContent = `Terminaste ${cursoActivo.nombre} con ${puntosAcumulados.toFixed(2)}. No alcanzaste el mínimo (${notaAprobatoriaReal}).`;
    }
  } else {
    const puntosFaltantes = notaAprobatoriaReal - puntosAcumulados;

    if (puntosFaltantes <= 0) {
      pMensajeFinal.textContent = `¡Ya aprobaste matemáticamente! Llevas ${puntosAcumulados.toFixed(2)} pts y aún falta el ${pesoRestante}%.`;
    } else {
      const notaNecesaria = puntosFaltantes / (pesoRestante / 100);

      if (notaNecesaria > notaMaxima) {
        pMensajeFinal.textContent = `Te falta el ${pesoRestante}%. Necesitarías ${notaNecesaria.toFixed(2)} (supera el máximo de ${notaMaxima}), ya no alcanza matemáticamente.`;
      } else {
        pMensajeFinal.textContent = `Te falta el ${pesoRestante}% del curso. Necesitas sacar al menos ${notaNecesaria.toFixed(2)} en lo que queda para aprobar.`;
      }
    }
  }
}

function actualizarConfiguracion() {
  const max = parseFloat(inputNotaMaxima.value);
  const min = parseFloat(inputNotaMinima.value);

  if (!isNaN(max)) estado.config.notaMaxima = max;
  if (!isNaN(min)) estado.config.notaMinima = min;
  estado.config.redondeo = checkRedondeo.checked;

  guardarDatos();
  actualizarPantalla();
}

// 7. EVENTOS E INICIO
btnAgregarCurso.addEventListener("click", agregarCurso);
btnAgregar.addEventListener("click", agregarEvaluacion);
inputNotaMaxima.addEventListener("input", actualizarConfiguracion);
inputNotaMinima.addEventListener("input", actualizarConfiguracion);
checkRedondeo.addEventListener("change", actualizarConfiguracion);

cargarDatos();
actualizarPantalla();