// =========================================================
// APP.JS: aquí se decide lo que la app HACE.
// Las líneas que empiezan con // son comentarios: el navegador las ignora.
// =========================================================

// --- 1. Mostrar la fecha de hoy arriba del título ---
const hoy = new Date();
const textoFecha = hoy.toLocaleDateString('es-CL', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});
document.getElementById('fecha-hoy').textContent = textoFecha;

// --- 2. Cambiar de pantalla al tocar una pestaña ---

// Los títulos que se muestran arriba según la pantalla
const titulos = {
  hoy: 'Hoy',
  calendario: 'Calendario',
  rutinas: 'Rutinas',
  progreso: 'Progreso',
};

// Buscamos todos los botones de la barra de abajo
const pestanas = document.querySelectorAll('.pestana');

// A cada botón le decimos: "cuando te toquen, haz esto"
pestanas.forEach(function (boton) {
  boton.addEventListener('click', function () {
    const nombre = boton.dataset.pantalla; // ej: "calendario"
    mostrarPantalla(nombre);
  });
});

function mostrarPantalla(nombre) {
  // a) Quitamos "activa" de todas las pantallas y pestañas
  document.querySelectorAll('.pantalla').forEach(function (p) {
    p.classList.remove('activa');
  });
  pestanas.forEach(function (b) {
    b.classList.remove('activa');
  });

  // b) Se la ponemos solo a la elegida
  document.getElementById('pantalla-' + nombre).classList.add('activa');
  document.querySelector('[data-pantalla="' + nombre + '"]').classList.add('activa');

  // c) Cambiamos el título de arriba
  document.getElementById('titulo').textContent = titulos[nombre];
}

// =========================================================
// ETAPA 2: GUARDAR ENTRENOS
// =========================================================

// --- 3. Las actividades: nombre, ícono y color de cada una ---
// Esto es un "objeto": una lista de pares  clave: valor
const ACTIVIDADES = {
  workout:    { nombre: 'Workout',    icono: '🏋️', color: '#f97316' },
  escalada:   { nombre: 'Escalada',   icono: '🧗', color: '#eab308' },
  natacion:   { nombre: 'Natación',   icono: '🏊', color: '#06b6d4' },
  trote:      { nombre: 'Trote',      icono: '👟', color: '#22c55e' },
};

// --- 4. La memoria: localStorage ---
// localStorage guarda TEXTO en el navegador, y no se borra al cerrar la app.
// Nuestros entrenos son una lista (array), así que la convertimos a texto
// con JSON.stringify para guardarla, y de vuelta con JSON.parse para leerla.
const CLAVE = 'entrenos';

function cargarEntrenos() {
  const texto = localStorage.getItem(CLAVE);
  if (texto) {
    return JSON.parse(texto);
  }
  return []; // la primera vez no hay nada: lista vacía
}

function guardarEntrenos() {
  localStorage.setItem(CLAVE, JSON.stringify(entrenos));
}

// Al abrir la app, cargamos lo que había guardado
let entrenos = cargarEntrenos();

// --- 5. Ayudantes de fechas ---
// Convierte una fecha a texto "2026-12-06" (así la guarda el campo de fecha)
function aTextoFecha(fecha) {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0'); // enero = 0, por eso +1
  const dia = String(fecha.getDate()).padStart(2, '0');
  return anio + '-' + mes + '-' + dia;
}

// Devuelve el lunes y el domingo de la semana actual
function semanaActual() {
  const lunes = new Date(hoy);
  const diasDesdeLunes = (hoy.getDay() + 6) % 7; // getDay(): domingo=0, lunes=1...
  lunes.setDate(hoy.getDate() - diasDesdeLunes);
  const domingo = new Date(lunes);
  domingo.setDate(lunes.getDate() + 6);
  return { desde: aTextoFecha(lunes), hasta: aTextoFecha(domingo) };
}

// Evita que un texto escrito por ti se confunda con código HTML
function limpiar(texto) {
  const caja = document.createElement('div');
  caja.textContent = texto;
  return caja.innerHTML;
}

// --- 6. Dibujar la pantalla Hoy con los datos guardados ---
function dibujarHoy() {
  const textoHoy = aTextoFecha(hoy);
  dibujarRutinasHoy(); // la sección "Rutina de hoy" (etapa 4)

  // a) Contador: entrenos cuya fecha cae dentro de esta semana
  const semana = semanaActual();
  const deLaSemana = entrenos.filter(function (e) {
    return e.fecha >= semana.desde && e.fecha <= semana.hasta;
  });
  document.getElementById('contador-semana').textContent = deLaSemana.length;

  // b) Lista: solo los entrenos de hoy
  const deHoy = entrenos.filter(function (e) {
    return e.fecha === textoHoy;
  });

  const lista = document.getElementById('lista-hoy');
  if (deHoy.length === 0) {
    lista.innerHTML = '<p class="vacio">Aún no hay registros, que esperas?.</p>';
    return; // terminamos aquí
  }

  // Por cada entreno armamos una tarjeta de HTML y las juntamos
  lista.innerHTML = deHoy.map(tarjetaEntreno).join('');
}

// La tarjeta de un entreno (la usan Hoy y el Calendario)
function tarjetaEntreno(e) {
  const act = ACTIVIDADES[e.tipo];
  return `
    <div class="tarjeta entreno" data-id="${e.id}">
      <span class="icono-entreno">${act.icono}</span>
      <div class="crece">
        <b>${e.nombre ? limpiar(e.nombre) : act.nombre}</b>
        <p class="subtitulo">${resumen(e)}</p>
        ${e.notas ? `<p class="subtitulo">${limpiar(e.notas)}</p>` : ''}
      </div>
      ${e.completado ? '<span class="hecha-hoy">✓</span>' : ''}
    </div>`;
}

// "1 serie" / "3 series": agrega la "s" solo si no es 1
function plural(cantidad, palabra) {
  return cantidad + ' ' + palabra + (cantidad === 1 ? '' : 's');
}

// Muestra 62.5 como "62,5" (formato chileno)
function conComa(numero) {
  return String(numero).replace('.', ',');
}

// Texto corto bajo el nombre de cada entreno, ej: "3 ejercicios · 9 series · 60 min"
function resumen(e) {
  const partes = [];
  if (e.ejercicios && e.ejercicios.length > 0) {
    let series = 0;
    e.ejercicios.forEach(function (ej) { series += ej.series.length; });
    partes.push(plural(e.ejercicios.length, 'ejercicio') + ' · ' + plural(series, 'serie'));
  }
  if (e.metros) partes.push(e.metros.toLocaleString('es-CL') + ' m');
  if (e.km) partes.push(conComa(e.km) + ' km');
  if (e.vias && e.vias.length > 0) {
    const encadenadas = e.vias.filter(function (v) { return v.encadenada; }).length;
    partes.push(plural(e.vias.length, 'vía') + ' · ' + plural(encadenadas, 'encadenada'));
  }
  if (e.duracion) partes.push(e.duracion + ' min');
  const r = ritmo(e);
  if (r) partes.push(r);
  if (e.esfuerzo) partes.push('💪 ' + e.esfuerzo + '/10');
  return partes.length ? partes.join(' · ') : 'Sin detalles';
}

// --- 7. Abrir y cerrar el formulario ---
const hoja = document.getElementById('hoja');
const formulario = document.getElementById('formulario');

// "Borrador": lo que estás escribiendo en el formulario, antes de guardar
let ejercicios = [];     // los ejercicios con sus series
let editandoId = null;   // null = entreno nuevo; un número = estás editando ese
let lugar = 'Piscina';   // natación: 'Piscina' o 'Aguas abiertas'
let intervalos = [];     // natación: [{ reps, metros, descanso }]
let vias = [];           // escalada: [{ grado, intentos, encadenada }]
let esfuerzo = 0;        // 1 a 10 (0 = sin marcar)
let rutinaDelEntreno = null; // { id, nombre } si empezaste desde una rutina
let completado = false;      // true cuando tocas "Rutina realizada"
let hayCambios = false;      // true apenas escribes o tocas algo en el formulario

// Abre el formulario. Si le pasas un entreno, lo abre para editarlo.
// Si el entreno NO tiene id (viene de una rutina), es uno nuevo ya relleno.
function abrirFormulario(entreno) {
  formulario.reset();
  if (entreno) {
    editandoId = entreno.id || null;
    formulario.tipo.value = entreno.tipo;
    formulario.fecha.value = entreno.fecha;
    formulario.duracion.value = entreno.duracion || '';
    formulario.notas.value = entreno.notas || '';
    formulario.metros.value = entreno.metros || '';
    formulario.km.value = entreno.km ? conComa(entreno.km) : '';
    // Copiamos las listas para no tocar el original hasta guardar
    ejercicios = copiar(entreno.ejercicios);
    intervalos = copiar(entreno.intervalos);
    vias = copiar(entreno.vias);
    lugar = entreno.lugar || 'Piscina';
    esfuerzo = entreno.esfuerzo || 0;
    completado = entreno.completado || false;
  } else {
    editandoId = null;
    formulario.fecha.value = aTextoFecha(hoy);
    ejercicios = [];
    intervalos = [];
    vias = [];
    lugar = 'Piscina';
    esfuerzo = 0;
    completado = false;
  }
  hayCambios = false;
  abierto = primerPendiente(); // se abre el primer ejercicio que falta
  // ¿Viene de una rutina? Guardamos cuál, para marcarla "✓ Hecha"
  rutinaDelEntreno = entreno && entreno.rutinaId
    ? { id: entreno.rutinaId, nombre: entreno.nombre }
    : null;

  // Título: "Editar entreno", el nombre de la rutina o "Nuevo entreno"
  let titulo = 'Nuevo entreno';
  if (rutinaDelEntreno) titulo = rutinaDelEntreno.nombre;
  else if (editandoId) titulo = 'Editar entreno';
  document.getElementById('titulo-hoja').textContent = titulo;
  document.getElementById('boton-eliminar').hidden = !editandoId; // solo al editar

  // Indicaciones de la rutina (si las tiene)
  const rutina = rutinaDelEntreno && rutinas.find(function (r) { return r.id === rutinaDelEntreno.id; });
  const cajaIndicaciones = document.getElementById('indicaciones-entreno');
  cajaIndicaciones.hidden = !(rutina && rutina.indicaciones);
  cajaIndicaciones.textContent = rutina ? '📋 ' + rutina.indicaciones : '';

  // Botón final: "Rutina realizada" (o "Entreno realizado" si no viene de una rutina).
  // Si ya estaba realizado, lo escondemos.
  const botonCompletar = document.getElementById('boton-completar');
  botonCompletar.textContent = rutinaDelEntreno ? '✅ Rutina realizada' : '✅ Entreno realizado';
  botonCompletar.hidden = completado;

  prepararSecciones();
  hoja.scrollTop = 0;
  hoja.classList.add('abierta');
}

// Hace una copia independiente de una lista (o lista vacía si no existe)
function copiar(lista) {
  return JSON.parse(JSON.stringify(lista || []));
}

function cerrarFormulario() {
  hoja.classList.remove('abierta');
  borrarBorrador(); // al cerrar ya no hay nada "en curso"
}

document.getElementById('boton-agregar').addEventListener('click', function () {
  abrirFormulario(null);
});

// Confirmación "de dos toques" (en vez de la ventanita confirm() del navegador):
// el 1er toque cambia el texto del botón a una pregunta; el 2º toque ejecuta.
// Si no vuelves a tocar en 4 segundos, el botón vuelve a la normalidad.
// Devuelve true solo en el segundo toque.
function pedirConfirmacion(boton, pregunta) {
  if (boton.dataset.confirmando === 'si') {
    boton.dataset.confirmando = '';
    boton.textContent = boton.dataset.textoOriginal;
    boton.classList.remove('confirmando');
    return true;
  }
  boton.dataset.textoOriginal = boton.textContent;
  boton.dataset.confirmando = 'si';
  boton.textContent = pregunta;
  boton.classList.add('confirmando');
  setTimeout(function () {
    if (boton.dataset.confirmando !== 'si') return;
    boton.dataset.confirmando = '';
    boton.textContent = boton.dataset.textoOriginal;
    boton.classList.remove('confirmando');
  }, 4000);
  return false;
}

// Cancelar: si anotaste algo, pide un segundo toque antes de perderlo
document.getElementById('boton-cancelar').addEventListener('click', function () {
  if (hayCambios && !pedirConfirmacion(this, '¿Descartar?')) return;
  cerrarFormulario();
});

// Al tocar un entreno (en Hoy o en el Calendario), se abre para editarlo
document.querySelector('main').addEventListener('click', function (evento) {
  const tarjeta = evento.target.closest('.entreno[data-id]'); // ¿tocaste una tarjeta de entreno?
  if (!tarjeta) return;
  const id = Number(tarjeta.dataset.id);
  const entreno = entrenos.find(function (e) { return e.id === id; });
  abrirFormulario(entreno);
});

// =========================================================
// ETAPA 3A: EJERCICIOS Y SERIES (Workout)
// =========================================================

// --- 8. Mostrar u ocultar partes del formulario según la actividad ---
function esFuerza(tipo) {
  return tipo === 'workout';
}

function prepararSecciones() {
  const tipo = formulario.tipo.value;
  const fuerza = esFuerza(tipo);
  // Si es de fuerza y no hay ejercicios, dejamos uno vacío listo para escribir
  if (fuerza && ejercicios.length === 0) {
    agregarEjercicio();
    abierto = 0; // y lo dejamos abierto
  }
  // Lo mismo con escalada: una vía vacía lista
  if (tipo === 'escalada' && vias.length === 0) agregarVia();

  // Cada sección se ve solo si corresponde a la actividad elegida
  document.getElementById('seccion-fuerza').hidden = !fuerza;
  document.getElementById('seccion-natacion').hidden = tipo !== 'natacion';
  document.getElementById('seccion-escalada').hidden = tipo !== 'escalada';
  document.getElementById('seccion-trote').hidden = tipo !== 'trote';

  dibujarEjercicios();
  dibujarNatacion();
  dibujarVias();
  dibujarEsfuerzo();
  actualizarRitmos();
}

// Cuando cambias la actividad en la lista, revisamos qué mostrar
formulario.tipo.addEventListener('change', prepararSecciones);

// --- 9. Dibujar los ejercicios del borrador ---
// Cada campo lleva "data-e" (n° de ejercicio) y "data-s" (n° de serie)
// para saber dónde guardar lo que escribes.
// Los ejercicios son "desplegables": solo el n° "abierto" muestra sus series.
let abierto = 0;

// El primer ejercicio que falta por hacer (o -1 si están todos listos)
function primerPendiente() {
  return ejercicios.findIndex(function (ej) { return !ej.realizado; });
}

function dibujarEjercicios() {
  const contenedor = document.getElementById('lista-ejercicios');

  contenedor.innerHTML = ejercicios.map(function (ej, e) {
    const hechas = ej.series.filter(function (s) { return s.hecha; }).length;
    const clases = 'tarjeta ejercicio' + (ej.realizado ? ' realizado' : '');

    // Cabecera: siempre visible. Al tocarla se abre o se cierra.
    const cabecera = `
      <button type="button" class="cabecera-ejercicio" data-accion="abrir" data-e="${e}">
        <span>${ej.realizado ? '✅' : (e === abierto ? '▾' : '▸')}</span>
        <b class="crece">${ej.nombre ? limpiar(ej.nombre) : 'Ejercicio nuevo'}</b>
        <span class="subtitulo">${hechas}/${ej.series.length} series</span>
      </button>`;

    // Si este ejercicio está cerrado, mostramos solo la cabecera
    if (e !== abierto) {
      return `<div class="${clases}">${cabecera}</div>`;
    }

    const filasSeries = ej.series.map(function (s, n) {
      return `
        <div class="serie ${s.hecha ? 'hecha' : ''}">
          <span class="subtitulo">${n + 1}</span>
          <input inputmode="numeric" placeholder="10" value="${s.reps || ''}"
                 data-e="${e}" data-s="${n}" data-campo="reps">
          <input inputmode="decimal" placeholder="kg" value="${s.kg ? conComa(s.kg) : ''}"
                 data-e="${e}" data-s="${n}" data-campo="kg">
          <button type="button" class="check" data-accion="marcar" data-e="${e}" data-s="${n}">✓</button>
          <button type="button" class="boton-mini" data-accion="quitar-serie" data-e="${e}" data-s="${n}">−</button>
        </div>`;
    }).join('');

    // Botón grande al final: marcar el ejercicio como realizado (o deshacerlo)
    const botonRealizado = ej.realizado
      ? `<button type="button" class="boton" data-accion="pendiente" data-e="${e}">↺ Marcar pendiente</button>`
      : `<button type="button" class="boton verde" data-accion="realizado" data-e="${e}">✓ Ejercicio realizado</button>`;

    return `
      <div class="${clases}">
        ${cabecera}
        <div class="fila">
          <input list="lista-nombres" placeholder="Ejercicio (ej: Sentadilla)"
                 value="${limpiar(ej.nombre)}" data-e="${e}" data-campo="nombre">
          <button type="button" class="boton-mini" data-accion="quitar-ejercicio" data-e="${e}">✕</button>
        </div>
        <p class="subtitulo ultima" id="ultima-${e}">${ultimaVez(ej.nombre)}</p>
        <div class="serie encabezado-serie">
          <span>#</span><span>Reps</span><span>Kg</span><span>Hecha</span><span></span>
        </div>
        ${filasSeries}
        <div class="botones-ejercicio">
          <button type="button" class="boton" data-accion="agregar-serie" data-e="${e}">+ Serie</button>
          ${botonRealizado}
        </div>
      </div>`;
  }).join('');

  llenarSugerencias();
}

// Sugerencias de nombres: los ejercicios que ya has hecho antes
function llenarSugerencias() {
  document.getElementById('lista-nombres').innerHTML = nombresAnteriores().map(function (n) {
    return `<option value="${limpiar(n)}">`;
  }).join('');
}

function agregarEjercicio() {
  ejercicios.push({ nombre: '', series: [{ reps: '', kg: '', hecha: false }], realizado: false });
}

// --- 10. Cuando escribes en un campo, lo guardamos en el borrador ---
document.getElementById('seccion-fuerza').addEventListener('input', function (evento) {
  const campo = evento.target;
  const e = Number(campo.dataset.e);
  if (campo.dataset.campo === 'nombre') {
    ejercicios[e].nombre = campo.value;
    // Actualizamos "Última vez" y la cabecera sin redibujar todo (así no se cierra el teclado)
    document.getElementById('ultima-' + e).textContent = ultimaVez(campo.value);
    campo.closest('.ejercicio').querySelector('.cabecera-ejercicio b').textContent =
      campo.value || 'Ejercicio nuevo';
  } else if (campo.dataset.campo) {
    const n = Number(campo.dataset.s);
    ejercicios[e].series[n][campo.dataset.campo] = campo.value;
  }
});

// --- 11. Botones dentro de los ejercicios (+ Serie, ✓, −, ✕) ---
document.getElementById('seccion-fuerza').addEventListener('click', function (evento) {
  const boton = evento.target.closest('[data-accion]');
  if (!boton) return;
  const accion = boton.dataset.accion;
  const e = Number(boton.dataset.e);
  const n = Number(boton.dataset.s);

  if (accion === 'abrir') {
    abierto = abierto === e ? -1 : e; // si ya estaba abierto, se cierra
  } else if (accion === 'realizado') {
    // Marca el ejercicio y todas sus series, y abre el siguiente pendiente
    ejercicios[e].realizado = true;
    ejercicios[e].series.forEach(function (s) { s.hecha = true; });
    abierto = primerPendiente();
  } else if (accion === 'pendiente') {
    ejercicios[e].realizado = false;
  } else if (accion === 'agregar-ejercicio') {
    agregarEjercicio();
    abierto = ejercicios.length - 1; // abrimos el nuevo
  } else if (accion === 'quitar-ejercicio') {
    ejercicios.splice(e, 1); // splice(posición, cuántos) borra elementos
    abierto = primerPendiente();
  } else if (accion === 'agregar-serie') {
    // La nueva serie copia las reps y kg de la anterior (lo más común)
    const series = ejercicios[e].series;
    const anterior = series[series.length - 1] || { reps: '', kg: '' };
    series.push({ reps: anterior.reps, kg: anterior.kg, hecha: false });
  } else if (accion === 'quitar-serie') {
    ejercicios[e].series.splice(n, 1);
  } else if (accion === 'marcar') {
    const serie = ejercicios[e].series[n];
    serie.hecha = !serie.hecha; // ! invierte: true pasa a false y viceversa
  }
  dibujarEjercicios(); // datos cambiaron → volvemos a dibujar
});

// --- 12. "Última vez": busca el entreno anterior más reciente con ese ejercicio ---
function mismoNombre(a, b) {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

function ultimaVez(nombre) {
  if (!nombre.trim()) return '';
  // Ordenamos de más nuevo a más viejo
  const ordenados = entrenos.slice().sort(function (a, b) {
    return a.fecha < b.fecha ? 1 : -1;
  });
  for (const entreno of ordenados) {
    if (entreno.id === editandoId) continue; // saltamos el que estás editando
    const ej = (entreno.ejercicios || []).find(function (x) { return mismoNombre(x.nombre, nombre); });
    if (ej) {
      const series = ej.series.map(function (s) {
        return s.kg ? s.reps + '×' + conComa(s.kg) : s.reps;
      }).join(', ');
      const fecha = new Date(entreno.fecha + 'T12:00').toLocaleDateString('es-CL', { day: 'numeric', month: 'short' });
      return 'Última vez (' + fecha + '): ' + series + (ej.series.some(function (s) { return s.kg; }) ? ' kg' : ' reps');
    }
  }
  return '';
}

// Lista sin repetir de todos los nombres de ejercicios que has usado
function nombresAnteriores() {
  const nombres = [];
  entrenos.forEach(function (entreno) {
    (entreno.ejercicios || []).forEach(function (ej) {
      const yaEsta = nombres.some(function (n) { return mismoNombre(n, ej.nombre); });
      if (!yaEsta) nombres.push(ej.nombre);
    });
  });
  // También los ejercicios de tus rutinas
  rutinas.forEach(function (r) {
    r.ejercicios.forEach(function (ej) {
      const yaEsta = nombres.some(function (n) { return mismoNombre(n, ej.nombre); });
      if (!yaEsta) nombres.push(ej.nombre);
    });
  });
  return nombres;
}

// =========================================================
// ETAPA 3B: NATACIÓN, ESCALADA, TROTE Y ESFUERZO
// =========================================================

// --- 13a. Ritmo: se calcula solo con la duración y la distancia ---
// Convierte minutos con decimales a "m:ss", ej: 5.6 → "5:36"
function minutosASegundos(minutos) {
  const totalSegundos = Math.round(minutos * 60);
  const min = Math.floor(totalSegundos / 60);
  const seg = String(totalSegundos % 60).padStart(2, '0');
  return min + ':' + seg;
}

// Recibe un entreno (o el borrador) y devuelve el texto del ritmo
function ritmo(e) {
  if (!e.duracion) return '';
  if (e.tipo === 'natacion' && e.metros) {
    return minutosASegundos(e.duracion / (e.metros / 100)) + ' /100 m';
  }
  if (e.tipo === 'trote' && e.km) {
    return minutosASegundos(e.duracion / e.km) + ' /km';
  }
  return '';
}

// Lee un número del formulario aceptando coma: "5,2" → 5.2
function leerNumero(texto) {
  return Number(String(texto).replace(',', '.')) || 0;
}

// Suma los metros de todos los intervalos: 8×100 + 4×50 = 1000
function metrosDeIntervalos() {
  let total = 0;
  intervalos.forEach(function (i) {
    total += leerNumero(i.reps) * leerNumero(i.metros);
  });
  return total;
}

// Metros de natación: lo que escribiste, o si está vacío, la suma de intervalos
function metrosTotales() {
  return leerNumero(formulario.metros.value) || metrosDeIntervalos();
}

function actualizarRitmos() {
  const duracion = leerNumero(formulario.duracion.value);
  const natacion = ritmo({ tipo: 'natacion', duracion: duracion, metros: metrosTotales() });
  const trote = ritmo({ tipo: 'trote', duracion: duracion, km: leerNumero(formulario.km.value) });
  document.getElementById('ritmo-natacion').textContent = natacion || 'Escribe metros y duración';
  document.getElementById('ritmo-trote').textContent = trote || 'Escribe km y duración';
  const suma = metrosDeIntervalos();
  document.getElementById('suma-intervalos').textContent =
    suma ? 'Total de los intervalos: ' + suma.toLocaleString('es-CL') + ' m' : '';
}

// Cada vez que escribes duración, metros o km, recalculamos el ritmo
formulario.addEventListener('input', function (evento) {
  const nombre = evento.target.name;
  if (nombre === 'duracion' || nombre === 'metros' || nombre === 'km') actualizarRitmos();
});

// --- 13b. Natación: lugar e intervalos ---
function dibujarNatacion() {
  // Los dos botones de lugar: el elegido lleva la clase "on"
  document.querySelectorAll('[data-accion="lugar"]').forEach(function (boton) {
    boton.classList.toggle('on', boton.dataset.valor === lugar);
  });

  document.getElementById('lista-intervalos').innerHTML = intervalos.map(function (i, n) {
    return `
      <div class="intervalo">
        <input inputmode="numeric" placeholder="8" value="${i.reps}" data-i="${n}" data-campo="reps">
        <input inputmode="numeric" placeholder="100" value="${i.metros}" data-i="${n}" data-campo="metros">
        <input inputmode="numeric" placeholder="20" value="${i.descanso}" data-i="${n}" data-campo="descanso">
        <button type="button" class="boton-mini" data-accion="quitar-intervalo" data-i="${n}">−</button>
      </div>`;
  }).join('');
  // El encabezado solo se muestra si hay intervalos
  document.getElementById('encabezado-intervalos').hidden = intervalos.length === 0;
}

document.getElementById('seccion-natacion').addEventListener('input', function (evento) {
  const campo = evento.target;
  if (campo.dataset.i === undefined) return; // no es un campo de intervalo
  intervalos[Number(campo.dataset.i)][campo.dataset.campo] = campo.value;
  actualizarRitmos(); // la suma de intervalos puede cambiar el ritmo
});

document.getElementById('seccion-natacion').addEventListener('click', function (evento) {
  const boton = evento.target.closest('[data-accion]');
  if (!boton) return;
  const accion = boton.dataset.accion;
  if (accion === 'lugar') {
    lugar = boton.dataset.valor;
  } else if (accion === 'agregar-intervalo') {
    const anterior = intervalos[intervalos.length - 1] || { reps: '', metros: '', descanso: '' };
    intervalos.push({ reps: anterior.reps, metros: anterior.metros, descanso: anterior.descanso });
  } else if (accion === 'quitar-intervalo') {
    intervalos.splice(Number(boton.dataset.i), 1);
  }
  dibujarNatacion();
  actualizarRitmos();
});

// --- 13c. Escalada: vías con grado, intentos y "Encadené" ---
function agregarVia() {
  vias.push({ grado: '', intentos: '', encadenada: false });
}

function dibujarVias() {
  document.getElementById('lista-vias').innerHTML = vias.map(function (v, n) {
    return `
      <div class="via">
        <input placeholder="6a" value="${limpiar(v.grado)}" data-v="${n}" data-campo="grado">
        <input inputmode="numeric" placeholder="1" value="${v.intentos}" data-v="${n}" data-campo="intentos">
        <button type="button" class="chip ${v.encadenada ? 'on' : ''}" data-accion="encadenar" data-v="${n}">Encadené</button>
        <button type="button" class="boton-mini" data-accion="quitar-via" data-v="${n}">−</button>
      </div>`;
  }).join('');
}

document.getElementById('seccion-escalada').addEventListener('input', function (evento) {
  const campo = evento.target;
  if (campo.dataset.v === undefined) return;
  vias[Number(campo.dataset.v)][campo.dataset.campo] = campo.value;
});

document.getElementById('seccion-escalada').addEventListener('click', function (evento) {
  const boton = evento.target.closest('[data-accion]');
  if (!boton) return;
  const accion = boton.dataset.accion;
  const n = Number(boton.dataset.v);
  if (accion === 'agregar-via') {
    agregarVia();
  } else if (accion === 'quitar-via') {
    vias.splice(n, 1);
  } else if (accion === 'encadenar') {
    vias[n].encadenada = !vias[n].encadenada;
  }
  dibujarVias();
});

// --- 13d. Esfuerzo del 1 al 10 (para todas las actividades) ---
function dibujarEsfuerzo() {
  let botones = '';
  for (let numero = 1; numero <= 10; numero++) { // repite del 1 al 10
    botones += `<button type="button" class="chip ${esfuerzo === numero ? 'on' : ''}" data-valor="${numero}">${numero}</button>`;
  }
  document.getElementById('lista-esfuerzo').innerHTML = botones;
}

document.getElementById('lista-esfuerzo').addEventListener('click', function (evento) {
  const boton = evento.target.closest('[data-valor]');
  if (!boton) return;
  const numero = Number(boton.dataset.valor);
  esfuerzo = esfuerzo === numero ? 0 : numero; // tocar el mismo lo desmarca
  dibujarEsfuerzo();
});

// --- 13. Guardar al tocar "Guardar" ---
formulario.addEventListener('submit', function (evento) {
  evento.preventDefault(); // evita que la página se recargue (comportamiento normal de un form)

  // Limpiamos el borrador: quitamos series vacías y ejercicios vacíos
  let ejerciciosLimpios = [];
  if (esFuerza(formulario.tipo.value)) {
    ejerciciosLimpios = ejercicios.map(function (ej) {
      return {
        nombre: ej.nombre.trim() || 'Ejercicio',
        series: ej.series
          .filter(function (s) { return s.reps !== '' || s.kg !== ''; })
          .map(function (s) {
            return {
              reps: Number(s.reps) || 0,
              kg: Number(String(s.kg).replace(',', '.')) || 0, // acepta "62,5"
              hecha: s.hecha,
            };
          }),
        realizado: !!ej.realizado, // !! convierte cualquier cosa a true/false
      };
    }).filter(function (ej) { return ej.series.length > 0; });
  }

  // Armamos el entreno con lo que escribiste en cada campo (por su "name")
  const tipo = formulario.tipo.value;
  const entreno = {
    id: editandoId || Date.now(), // número único: los milisegundos desde 1970
    tipo: tipo,
    fecha: formulario.fecha.value,
    duracion: Number(formulario.duracion.value) || 0,
    notas: formulario.notas.value.trim(),
    esfuerzo: esfuerzo,
    completado: completado,
    ejercicios: ejerciciosLimpios,
  };

  // Si viene de una rutina, guardamos de cuál (para marcarla "✓ Hecha")
  if (rutinaDelEntreno) {
    entreno.rutinaId = rutinaDelEntreno.id;
    entreno.nombre = rutinaDelEntreno.nombre;
  }

  // Datos extra según la actividad
  if (tipo === 'natacion') {
    entreno.lugar = lugar;
    entreno.metros = metrosTotales();
    entreno.intervalos = intervalos
      .filter(function (i) { return i.reps !== '' || i.metros !== ''; })
      .map(function (i) {
        return { reps: leerNumero(i.reps), metros: leerNumero(i.metros), descanso: leerNumero(i.descanso) };
      });
  }
  if (tipo === 'escalada') {
    entreno.vias = vias
      .filter(function (v) { return v.grado.trim() !== '' || v.intentos !== ''; })
      .map(function (v) {
        return { grado: v.grado.trim(), intentos: leerNumero(v.intentos), encadenada: v.encadenada };
      });
  }
  if (tipo === 'trote') {
    entreno.km = leerNumero(formulario.km.value);
  }

  if (editandoId) {
    // Reemplazamos el entreno viejo por el editado
    entrenos = entrenos.map(function (e) { return e.id === editandoId ? entreno : e; });
  } else {
    entrenos.push(entreno); // lo agregamos a la lista
  }
  guardarEntrenos();     // guardamos la lista en el teléfono
  cerrarFormulario();
  dibujarTodo();         // volvemos a dibujar para que aparezca
});

// --- 14. Eliminar (botón dentro del formulario, solo al editar) ---
document.getElementById('boton-eliminar').addEventListener('click', function () {
  if (!pedirConfirmacion(this, '¿Seguro? Toca otra vez para eliminar')) return;
  entrenos = entrenos.filter(function (e) {
    return e.id !== editandoId; // nos quedamos con todos MENOS ese
  });
  guardarEntrenos();
  cerrarFormulario();
  dibujarTodo();
});

// =========================================================
// ETAPA 4: RUTINAS POR DÍA
// =========================================================

// --- 16. Días de la semana (lunes = 0 ... domingo = 6) ---
const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const DIAS_CORTOS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

// getDay() da domingo = 0; lo corremos para que lunes sea 0
function diaSemana(fecha) {
  return (fecha.getDay() + 6) % 7;
}

// --- 17. Las rutinas se guardan aparte, con su propia clave ---
// Una rutina se ve así:
// { id, nombre: 'Tren superior', tipo: 'workout', dias: [0, 3],
//   ejercicios: [{ nombre: 'Press banca', series: 4, reps: 8, kg: 60 }],
//   indicaciones: '...' }
const CLAVE_RUTINAS = 'rutinas';
let rutinas = JSON.parse(localStorage.getItem(CLAVE_RUTINAS) || '[]');

function guardarRutinas() {
  localStorage.setItem(CLAVE_RUTINAS, JSON.stringify(rutinas));
}

// --- 17b. "Migración": Pesas y Calistenia ahora se llaman Workout ---
// Los datos guardados antes del cambio todavía dicen 'pesas' o 'calistenia'.
// Al abrir la app los convertimos una vez y guardamos. Así no se pierde nada.
function pasarAWorkout(lista) {
  let huboCambios = false;
  lista.forEach(function (x) {
    if (x.tipo === 'pesas' || x.tipo === 'calistenia') {
      x.tipo = 'workout';
      huboCambios = true;
    }
  });
  return huboCambios;
}
if (pasarAWorkout(entrenos)) guardarEntrenos();
if (pasarAWorkout(rutinas)) guardarRutinas();

// --- 17c. Rutinas quitadas de un día puntual ---
// Si no cumpliste una rutina, la puedes quitar SOLO de esa fecha.
// Guardamos una lista de textos "idRutina|fecha", ej: "1796745846816|2026-12-08"
const CLAVE_OMITIDAS = 'omitidas';
let omitidas = JSON.parse(localStorage.getItem(CLAVE_OMITIDAS) || '[]');

function guardarOmitidas() {
  localStorage.setItem(CLAVE_OMITIDAS, JSON.stringify(omitidas));
}

// Rutinas que siguen pendientes para una fecha:
// le tocan ese día de la semana, ya existían, no las quitaste y no las hiciste.
function programadasPara(textoFecha) {
  const fecha = new Date(textoFecha + 'T12:00');
  return rutinas.filter(function (r) {
    const creada = aTextoFecha(new Date(r.id)); // el id es el momento en que la creaste
    const hecha = entrenos.some(function (e) { return e.rutinaId === r.id && e.fecha === textoFecha; });
    return r.dias.includes(diaSemana(fecha))
      && textoFecha >= creada
      && !omitidas.includes(r.id + '|' + textoFecha)
      && !hecha;
  });
}

let diaElegido = diaSemana(hoy); // en la pestaña Rutinas parte en el día de hoy

// ¿Ya registraste hoy un entreno desde esta rutina?
// Devuelve el entreno de hoy que empezaste desde esta rutina (o undefined)
function entrenoDeHoy(rutina) {
  return entrenos.find(function (e) {
    return e.rutinaId === rutina.id && e.fecha === aTextoFecha(hoy);
  });
}

// --- 18. Tarjeta de una rutina ---
// "completa": muestra ejercicios y botón Empezar. Si no, solo nombre y días.
function tarjetaRutina(r, completa) {
  const act = ACTIVIDADES[r.tipo];
  const dias = r.dias.slice().sort().map(function (d) { return DIAS_CORTOS[d]; }).join(' ') || 'Sin día';

  let derecha = '<span class="subtitulo">›</span>';
  if (completa) {
    // 3 estados: realizada ✓ / empezada pero sin terminar → Continuar / sin empezar → Empezar
    const entreno = entrenoDeHoy(r);
    if (entreno && entreno.completado) {
      derecha = '<span class="hecha-hoy">✓ Hecha</span>';
    } else if (entreno) {
      derecha = `<button type="button" class="boton principal" data-continuar="${entreno.id}">Continuar</button>`;
    } else {
      derecha = `<button type="button" class="boton principal" data-empezar="${r.id}">Empezar</button>`;
    }
  }

  let detalle = '';
  if (completa) {
    detalle = r.ejercicios.map(function (ej) {
      const objetivo = ej.series + '×' + ej.reps + (ej.kg ? ' · ' + conComa(ej.kg) + ' kg' : '');
      return `<div class="fila-rutina"><span>${limpiar(ej.nombre)}</span><span class="subtitulo">${objetivo}</span></div>`;
    }).join('');
    if (r.indicaciones) detalle += `<p class="subtitulo">${limpiar(r.indicaciones)}</p>`;
    if (detalle) detalle = `<div class="detalle-rutina">${detalle}</div>`;
  }

  return `
    <div class="tarjeta" data-rutina="${r.id}">
      <div class="cabecera-rutina">
        <span class="icono-entreno">${act.icono}</span>
        <div class="crece">
          <b>${limpiar(r.nombre)}</b>
          <p class="subtitulo">${act.nombre} · ${dias}</p>
        </div>
        ${derecha}
      </div>
      ${detalle}
    </div>`;
}

// --- 19. Dibujar "Rutina de hoy" (pantalla Hoy) ---
function dibujarRutinasHoy() {
  // Las de hoy, menos las que quitaste del día (las hechas sí se ven, con ✓)
  const deHoy = rutinas.filter(function (r) {
    return r.dias.includes(diaSemana(hoy)) && !omitidas.includes(r.id + '|' + aTextoFecha(hoy));
  });
  document.getElementById('rutinas-hoy').innerHTML = deHoy.length
    ? deHoy.map(function (r) { return tarjetaRutina(r, true); }).join('')
    : '<p class="subtitulo">No tienes rutinas para hoy. Créalas en la pestaña Rutinas.</p>';
}

// --- 20. Dibujar la pestaña Rutinas ---
function dibujarRutinas() {
  // a) Botones L M X J V S D
  document.getElementById('selector-dias').innerHTML = DIAS_CORTOS.map(function (letra, i) {
    const clases = 'dia' + (i === diaElegido ? ' on' : '') + (i === diaSemana(hoy) ? ' es-hoy' : '');
    return `<button type="button" class="${clases}" data-dia="${i}">${letra}</button>`;
  }).join('');
  document.getElementById('nombre-dia').textContent = DIAS[diaElegido];

  // b) Las rutinas del día elegido
  const delDia = rutinas.filter(function (r) { return r.dias.includes(diaElegido); });
  document.getElementById('rutinas-del-dia').innerHTML = delDia.length
    ? delDia.map(function (r) { return tarjetaRutina(r, true); }).join('')
    : '<p class="vacio">Día de descanso 😴</p>';

  // c) Todas las rutinas, en versión corta
  document.getElementById('todas-rutinas').innerHTML = rutinas.length
    ? rutinas.map(function (r) { return tarjetaRutina(r, false); }).join('')
    : '<p class="subtitulo">Aún no tienes rutinas. ¡Crea la primera!</p>';
}

// Dibuja todas las pantallas que dependen de los datos
function dibujarTodo() {
  dibujarHoy();
  dibujarRutinas();
  dibujarCalendario();
  dibujarProgreso();
}

// Tocar un día en la pestaña Rutinas
document.getElementById('selector-dias').addEventListener('click', function (evento) {
  const boton = evento.target.closest('[data-dia]');
  if (!boton) return;
  diaElegido = Number(boton.dataset.dia);
  dibujarRutinas();
});

// --- 21. "Empezar": abre el formulario de entreno ya lleno con la rutina ---
// "fecha" es opcional: si no la das, usa hoy (el calendario sí la da)
function empezarRutina(id, fecha) {
  const r = rutinas.find(function (x) { return x.id === id; });
  abrirFormulario({
    // sin id → el formulario lo trata como entreno NUEVO
    rutinaId: r.id,
    nombre: r.nombre,
    tipo: r.tipo,
    fecha: fecha || aTextoFecha(hoy),
    // Cada ejercicio de la rutina se convierte en N series listas para marcar ✓
    ejercicios: r.ejercicios.map(function (ej) {
      const series = [];
      for (let n = 0; n < (ej.series || 1); n++) {
        series.push({ reps: ej.reps || '', kg: ej.kg || '', hecha: false });
      }
      return { nombre: ej.nombre, series: series };
    }),
  });
}

// Un solo "escuchador" para toda la página: botón Empezar o tocar una tarjeta de rutina
document.addEventListener('click', function (evento) {
  const empezar = evento.target.closest('[data-empezar]');
  if (empezar) {
    empezarRutina(Number(empezar.dataset.empezar), empezar.dataset.fechaRutina);
    return;
  }
  // "Continuar": abre el entreno que guardaste a medias
  const continuar = evento.target.closest('[data-continuar]');
  if (continuar) {
    const id = Number(continuar.dataset.continuar);
    abrirFormulario(entrenos.find(function (e) { return e.id === id; }));
    return;
  }
  const tarjeta = evento.target.closest('[data-rutina]');
  if (tarjeta) {
    const r = rutinas.find(function (x) { return x.id === Number(tarjeta.dataset.rutina); });
    abrirRutina(r);
  }
});

// --- 22. Crear y editar rutinas ---
const hojaRutina = document.getElementById('hoja-rutina');
const formRutina = document.getElementById('formulario-rutina');

// Borrador de la rutina
let editandoRutinaId = null;
let rutinaDias = [];
let rutinaEjercicios = [];

function abrirRutina(r) {
  formRutina.reset();
  editandoRutinaId = r ? r.id : null;
  formRutina.nombre.value = r ? r.nombre : '';
  formRutina.tipo.value = r ? r.tipo : 'workout';
  formRutina.indicaciones.value = r ? r.indicaciones || '' : '';
  rutinaDias = r ? r.dias.slice() : [diaElegido]; // nueva: parte con el día que estás viendo
  rutinaEjercicios = r ? copiar(r.ejercicios) : [];
  document.getElementById('titulo-rutina').textContent = r ? 'Editar rutina' : 'Nueva rutina';
  document.getElementById('eliminar-rutina').hidden = !r;
  prepararRutina();
  llenarSugerencias();
  hojaRutina.scrollTop = 0;
  hojaRutina.classList.add('abierta');
}

function cerrarRutina() {
  hojaRutina.classList.remove('abierta');
}

function prepararRutina() {
  const fuerza = esFuerza(formRutina.tipo.value);
  if (fuerza && rutinaEjercicios.length === 0) {
    rutinaEjercicios.push({ nombre: '', series: 3, reps: 10, kg: '' });
  }
  document.getElementById('seccion-rutina-fuerza').hidden = !fuerza;
  dibujarFormRutina();
}

function dibujarFormRutina() {
  // Días: se pueden marcar varios
  document.getElementById('dias-rutina').innerHTML = DIAS_CORTOS.map(function (letra, i) {
    return `<button type="button" class="dia ${rutinaDias.includes(i) ? 'on' : ''}" data-accion="dia" data-dia="${i}">${letra}</button>`;
  }).join('');

  // Ejercicios con su objetivo: series × reps × kg
  document.getElementById('ejercicios-rutina').innerHTML = rutinaEjercicios.map(function (ej, n) {
    return `
      <div class="tarjeta ejercicio">
        <div class="fila">
          <input list="lista-nombres" placeholder="Ejercicio" value="${limpiar(ej.nombre)}" data-r="${n}" data-campo="nombre">
          <button type="button" class="boton-mini" data-accion="quitar" data-r="${n}">✕</button>
        </div>
        <div class="objetivo">
          <label>Series<input inputmode="numeric" value="${ej.series}" data-r="${n}" data-campo="series"></label>
          <label>Reps<input inputmode="numeric" value="${ej.reps}" data-r="${n}" data-campo="reps"></label>
          <label>Kg<input inputmode="decimal" value="${ej.kg ? conComa(ej.kg) : ''}" data-r="${n}" data-campo="kg"></label>
        </div>
      </div>`;
  }).join('');
}

document.getElementById('boton-nueva-rutina').addEventListener('click', function () {
  abrirRutina(null);
});
document.getElementById('cancelar-rutina').addEventListener('click', cerrarRutina);
formRutina.tipo.addEventListener('change', prepararRutina);

// Escribir en un ejercicio de la rutina
formRutina.addEventListener('input', function (evento) {
  const campo = evento.target;
  if (campo.dataset.r === undefined) return;
  rutinaEjercicios[Number(campo.dataset.r)][campo.dataset.campo] = campo.value;
});

// Botones del formulario de rutina: días, agregar y quitar ejercicios
formRutina.addEventListener('click', function (evento) {
  const boton = evento.target.closest('[data-accion]');
  if (!boton) return;
  const accion = boton.dataset.accion;
  if (accion === 'dia') {
    const dia = Number(boton.dataset.dia);
    if (rutinaDias.includes(dia)) {
      rutinaDias = rutinaDias.filter(function (d) { return d !== dia; }); // lo quitamos
    } else {
      rutinaDias.push(dia); // lo agregamos
    }
  } else if (accion === 'agregar') {
    rutinaEjercicios.push({ nombre: '', series: 3, reps: 10, kg: '' });
  } else if (accion === 'quitar') {
    rutinaEjercicios.splice(Number(boton.dataset.r), 1);
  }
  dibujarFormRutina();
});

// Guardar la rutina
formRutina.addEventListener('submit', function (evento) {
  evento.preventDefault();
  const rutina = {
    id: editandoRutinaId || Date.now(),
    nombre: formRutina.nombre.value.trim(),
    tipo: formRutina.tipo.value,
    dias: rutinaDias,
    indicaciones: formRutina.indicaciones.value.trim(),
    ejercicios: esFuerza(formRutina.tipo.value)
      ? rutinaEjercicios
          .filter(function (ej) { return ej.nombre.trim() !== ''; })
          .map(function (ej) {
            return {
              nombre: ej.nombre.trim(),
              series: leerNumero(ej.series) || 1,
              reps: leerNumero(ej.reps),
              kg: leerNumero(ej.kg),
            };
          })
      : [],
  };
  if (editandoRutinaId) {
    rutinas = rutinas.map(function (r) { return r.id === editandoRutinaId ? rutina : r; });
  } else {
    rutinas.push(rutina);
  }
  guardarRutinas();
  cerrarRutina();
  dibujarTodo();
});

document.getElementById('eliminar-rutina').addEventListener('click', function () {
  // Los entrenos que ya registraste con esta rutina NO se borran
  if (!pedirConfirmacion(this, '¿Seguro? Toca otra vez para eliminar')) return;
  rutinas = rutinas.filter(function (r) { return r.id !== editandoRutinaId; });
  guardarRutinas();
  cerrarRutina();
  dibujarTodo();
});

// =========================================================
// ETAPA 5A: CALENDARIO
// =========================================================

// --- 23. Qué mes y qué día estás mirando ---
let mesVisible = new Date(hoy.getFullYear(), hoy.getMonth(), 1); // día 1 del mes actual
let diaCalendario = aTextoFecha(hoy);                            // día tocado

// --- 24. Dibujar la grilla del mes ---
function dibujarCalendario() {
  const anio = mesVisible.getFullYear();
  const mes = mesVisible.getMonth();
  const nombreMes = mesVisible.toLocaleDateString('es-CL', { month: 'long', year: 'numeric' });
  // Solo la primera letra en mayúscula: "diciembre de 2026" → "Diciembre de 2026"
  document.getElementById('nombre-mes').textContent =
    nombreMes.charAt(0).toUpperCase() + nombreMes.slice(1);

  // La grilla parte en el lunes de la semana del día 1
  // (por eso a veces se ven días grises del mes anterior)
  const primero = new Date(anio, mes, 1);
  const inicio = new Date(anio, mes, 1 - diaSemana(primero));
  const diasEnMes = new Date(anio, mes + 1, 0).getDate(); // "día 0 del mes siguiente" = último día de este
  const totalCeldas = Math.ceil((diaSemana(primero) + diasEnMes) / 7) * 7; // semanas completas

  let html = '';
  for (let i = 0; i < totalCeldas; i++) {
    const fecha = new Date(inicio);
    fecha.setDate(inicio.getDate() + i);
    const texto = aTextoFecha(fecha);

    // Punto relleno = entreno hecho. Círculo vacío = rutina programada pendiente.
    const hechos = entrenos
      .filter(function (e) { return e.fecha === texto; })
      .map(function (e) { return `<i style="background:${ACTIVIDADES[e.tipo].color}"></i>`; });
    const programados = programadasPara(texto)
      .map(function (r) { return `<i class="programado" style="border-color:${ACTIVIDADES[r.tipo].color}"></i>`; });
    const puntos = hechos.concat(programados).slice(0, 4).join(''); // máximo 4

    let clases = 'celda';
    if (fecha.getMonth() !== mes) clases += ' fuera';
    if (texto === aTextoFecha(hoy)) clases += ' hoy';
    if (texto === diaCalendario) clases += ' elegido';
    // Día con algún entreno realizado → borde verde
    if (entrenos.some(function (e) { return e.fecha === texto && e.completado; })) clases += ' completado';

    html += `
      <button type="button" class="${clases}" data-fecha="${texto}">
        <span>${fecha.getDate()}</span>
        <span class="puntos">${puntos}</span>
      </button>`;
  }
  document.getElementById('grilla-mes').innerHTML = html;

  // Leyenda: qué color es cada actividad
  document.getElementById('leyenda').innerHTML = Object.values(ACTIVIDADES).map(function (a) {
    return `<span><i style="background:${a.color}"></i>${a.nombre}</span>`;
  }).join('') + '<span><i class="programado" style="border-color:var(--texto-suave)"></i>Programado</span>'
    + '<span><i class="completo"></i>Realizado</span>';

  dibujarDiaElegido();
}

// --- 25. Debajo del calendario: lo que hiciste el día tocado ---
function dibujarDiaElegido() {
  const fecha = new Date(diaCalendario + 'T12:00');
  document.getElementById('titulo-dia-elegido').textContent =
    fecha.toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' });

  const delDia = entrenos.filter(function (e) { return e.fecha === diaCalendario; });
  let html = delDia.length
    ? delDia.map(tarjetaEntreno).join('')
    : '<p class="subtitulo">No registraste entrenos este día.</p>';

  // Rutinas programadas que siguen pendientes ese día
  const pendientes = programadasPara(diaCalendario);
  if (pendientes.length) {
    html += '<h2>Programado</h2>' + pendientes.map(function (r) {
      const act = ACTIVIDADES[r.tipo];
      return `
        <div class="tarjeta programada">
          <div class="cabecera-rutina">
            <span class="icono-entreno">${act.icono}</span>
            <div class="crece">
              <b>${limpiar(r.nombre)}</b>
              <p class="subtitulo">${act.nombre} · pendiente</p>
            </div>
            <button type="button" class="boton principal" data-empezar="${r.id}" data-fecha-rutina="${diaCalendario}">Hacer</button>
            <button type="button" class="boton-mini borrar" data-omitir="${r.id}" aria-label="Quitar de este día">🗑</button>
          </div>
        </div>`;
    }).join('');
  }
  document.getElementById('entrenos-del-dia').innerHTML = html;
}

// Botón 🗑: quita esa rutina solo de este día
document.getElementById('entrenos-del-dia').addEventListener('click', function (evento) {
  const boton = evento.target.closest('[data-omitir]');
  if (!boton) return;
  const r = rutinas.find(function (x) { return x.id === Number(boton.dataset.omitir); });
  // Se quita solo de este día: la rutina sigue programada los otros días
  if (!pedirConfirmacion(boton, '¿Quitar?')) return;
  omitidas.push(r.id + '|' + diaCalendario);
  guardarOmitidas();
  dibujarTodo();
});

// --- 26. Botones del calendario ---
// Cambiar de mes: setMonth(+1 / -1) maneja solo los cambios de año
document.getElementById('mes-anterior').addEventListener('click', function () {
  mesVisible.setMonth(mesVisible.getMonth() - 1);
  dibujarCalendario();
});
document.getElementById('mes-siguiente').addEventListener('click', function () {
  mesVisible.setMonth(mesVisible.getMonth() + 1);
  dibujarCalendario();
});

// Tocar un día de la grilla
document.getElementById('grilla-mes').addEventListener('click', function (evento) {
  const celda = evento.target.closest('[data-fecha]');
  if (!celda) return;
  diaCalendario = celda.dataset.fecha;
  dibujarCalendario();
});

// Registrar un entreno en el día elegido (por si se te olvidó anotarlo)
document.getElementById('registrar-en-dia').addEventListener('click', function () {
  abrirFormulario(null);
  formulario.fecha.value = diaCalendario;
});

// =========================================================
// ETAPA 5B: PROGRESO
// =========================================================

let periodo = 'mes';        // 'semana', 'mes' o 'anio'
let ejercicioElegido = '';  // el ejercicio del gráfico de Workout

// --- 30. Fechas de inicio y fin del período elegido ---
function rangoPeriodo() {
  const anio = hoy.getFullYear();
  if (periodo === 'semana') return semanaActual();
  if (periodo === 'mes') {
    return {
      desde: aTextoFecha(new Date(anio, hoy.getMonth(), 1)),
      hasta: aTextoFecha(new Date(anio, hoy.getMonth() + 1, 0)),
    };
  }
  return { desde: anio + '-01-01', hasta: anio + '-12-31' };
}

function fechaCorta(texto) {
  return new Date(texto + 'T12:00').toLocaleDateString('es-CL', { day: 'numeric', month: 'short' });
}

// Ordena entrenos del más viejo al más nuevo
function porFecha(a, b) {
  return a.fecha < b.fecha ? -1 : 1;
}

// --- 31. Qué series cuentan: solo las marcadas ✓.
// Si en ese entreno no marcaste ninguna, cuentan todas (ej: entrenos antiguos).
function seriesQueCuentan(entreno, ej) {
  const hayMarcadas = entreno.ejercicios.some(function (x) {
    return x.series.some(function (s) { return s.hecha; });
  });
  return hayMarcadas ? ej.series.filter(function (s) { return s.hecha; }) : ej.series;
}

// --- 32. Gráfico de línea hecho con SVG (dibujo con coordenadas x, y) ---
// puntos: [{ etiqueta: '3 dic', valor: 62.5 }], formato: convierte un valor en texto
// elegido (opcional): n° del punto a destacar. Los puntos llevan data-punto para poder tocarlos.
function graficoLinea(puntos, formato, elegido) {
  if (puntos.length === 0) return '<p class="subtitulo">Aún no hay datos para este gráfico.</p>';

  const ancho = 320, alto = 150;
  const izq = 44, der = 14, arriba = 16, abajo = 26; // márgenes para los textos
  const valores = puntos.map(function (p) { return p.valor; });
  const maximo = Math.max.apply(null, valores);
  const minimo = Math.min.apply(null, valores);
  // Si todos los valores son iguales, abrimos un poco el rango para que la línea quede al medio
  const tope = maximo === minimo ? maximo + 1 : maximo;
  const piso = maximo === minimo ? minimo - 1 : minimo;

  // Convierte posición y valor en coordenadas del dibujo.
  // Ojo: en SVG la "y" crece hacia ABAJO, por eso restamos.
  function x(i) {
    if (puntos.length === 1) return (izq + ancho - der) / 2;
    return izq + i * (ancho - izq - der) / (puntos.length - 1);
  }
  function y(valor) {
    return arriba + (tope - valor) * (alto - arriba - abajo) / (tope - piso);
  }

  const linea = puntos.map(function (p, i) { return x(i).toFixed(1) + ',' + y(p.valor).toFixed(1); }).join(' ');
  // Cada punto: un círculo visible + uno invisible más grande (más fácil de tocar con el dedo)
  const circulos = puntos.map(function (p, i) {
    const cx = x(i).toFixed(1), cy = y(p.valor).toFixed(1);
    return `<circle cx="${cx}" cy="${cy}" r="${i === elegido ? 6 : 3.5}" class="${i === elegido ? 'elegido' : ''}"></circle>
            <circle cx="${cx}" cy="${cy}" r="12" class="zona-toque" data-punto="${i}"></circle>`;
  }).join('');

  let guias = `
    <line class="guia" x1="${izq}" x2="${ancho - der}" y1="${y(maximo)}" y2="${y(maximo)}"></line>
    <text x="${izq - 6}" y="${y(maximo) + 4}" text-anchor="end">${formato(maximo)}</text>`;
  if (minimo !== maximo) {
    guias += `
      <line class="guia" x1="${izq}" x2="${ancho - der}" y1="${y(minimo)}" y2="${y(minimo)}"></line>
      <text x="${izq - 6}" y="${y(minimo) + 4}" text-anchor="end">${formato(minimo)}</text>`;
  }

  const ultimo = puntos.length - 1;
  return `
    <svg class="grafico" viewBox="0 0 ${ancho} ${alto}">
      ${guias}
      <polyline points="${linea}"></polyline>
      ${circulos}
      <text x="${x(0)}" y="${alto - 6}" text-anchor="${puntos.length === 1 ? 'middle' : 'start'}">${puntos[0].etiqueta}</text>
      ${puntos.length > 1 ? `<text x="${x(ultimo)}" y="${alto - 6}" text-anchor="end">${puntos[ultimo].etiqueta}</text>` : ''}
    </svg>`;
}

// --- 33. Workout: las sesiones de un ejercicio, con su mejor peso y reps ---
function sesionesDe(nombre) {
  const sesiones = [];
  entrenos.filter(function (e) { return esFuerza(e.tipo); }).sort(porFecha).forEach(function (e) {
    e.ejercicios.forEach(function (ej) {
      if (!mismoNombre(ej.nombre, nombre)) return;
      const series = seriesQueCuentan(e, ej);
      if (series.length === 0) return;
      // Volumen: suma de reps × kg (si no hay peso, suma de reps)
      let volumen = 0;
      series.forEach(function (s) { volumen += s.kg ? (s.reps || 0) * s.kg : (s.reps || 0); });
      sesiones.push({
        fecha: e.fecha,
        maxKg: Math.max.apply(null, series.map(function (s) { return s.kg || 0; })),
        maxReps: Math.max.apply(null, series.map(function (s) { return s.reps || 0; })),
        volumen: Math.round(volumen * 10) / 10,
        series: series,
      });
    });
  });
  return sesiones;
}

// Nombres de ejercicios que tienen al menos una sesión con series válidas
function ejerciciosConDatos() {
  return nombresAnteriores().filter(function (n) { return sesionesDe(n).length > 0; });
}

// --- 34. Escalada: convertir un grado en número para poder compararlos ---
// Francés: 6a < 6a+ < 6b < ... < 7a.   Boulder: V0 < V1 < ...
function valorGrado(texto) {
  const t = String(texto).trim().toLowerCase();
  let m = t.match(/^([3-9])([abc])?(\+)?$/); // ej: "6b+" → 6, b, +
  if (m) return { escala: 'fr', valor: Number(m[1]) * 6 + (m[2] ? 'abc'.indexOf(m[2]) * 2 : 0) + (m[3] ? 1 : 0) };
  m = t.match(/^v(\d{1,2})$/);               // ej: "V3" → 3
  if (m) return { escala: 'v', valor: Number(m[1]) };
  return null; // no lo entendemos: no cuenta para el gráfico
}

// Mejor grado encadenado de cada sesión de escalada (en la escala que más usas)
function sesionesEscalada() {
  const todas = [];
  entrenos.filter(function (e) { return e.tipo === 'escalada'; }).sort(porFecha).forEach(function (e) {
    (e.vias || []).forEach(function (v) {
      const g = v.encadenada && valorGrado(v.grado);
      if (g) todas.push({ fecha: e.fecha, escala: g.escala, valor: g.valor, texto: v.grado });
    });
  });
  const francesas = todas.filter(function (s) { return s.escala === 'fr'; }).length;
  const escala = francesas >= todas.length - francesas ? 'fr' : 'v';

  // Por cada fecha nos quedamos con la vía más difícil
  const porDia = {};
  todas.filter(function (s) { return s.escala === escala; }).forEach(function (s) {
    if (!porDia[s.fecha] || s.valor > porDia[s.fecha].valor) porDia[s.fecha] = s;
  });
  return Object.values(porDia).sort(porFecha);
}

// --- 35. Racha: semanas seguidas (lunes a domingo) con al menos un entreno ---
function rachaSemanas() {
  const lunes = new Date(semanaActual().desde + 'T12:00');
  function huboEntreno(inicio) {
    const fin = new Date(inicio);
    fin.setDate(fin.getDate() + 6);
    const desde = aTextoFecha(inicio), hasta = aTextoFecha(fin);
    return entrenos.some(function (e) { return e.fecha >= desde && e.fecha <= hasta; });
  }
  // Si esta semana todavía no entrenas, la racha no se corta: partimos de la anterior
  if (!huboEntreno(lunes)) lunes.setDate(lunes.getDate() - 7);
  let racha = 0;
  while (huboEntreno(lunes)) { // "while" repite mientras la condición sea verdadera
    racha++;
    lunes.setDate(lunes.getDate() - 7);
  }
  return racha;
}

// --- 36. Rutinas cumplidas: programadas vs. realizadas en el período ---
// No cuenta días futuros, ni las que quitaste con 🗑, ni las de hoy que aún no haces.
function cumplimiento(rango) {
  let programadas = 0, cumplidas = 0;
  const textoHoy = aTextoFecha(hoy);
  const fin = rango.hasta < textoHoy ? rango.hasta : textoHoy;
  const dia = new Date(rango.desde + 'T12:00');
  while (aTextoFecha(dia) <= fin) {
    const t = aTextoFecha(dia);
    rutinas.forEach(function (r) {
      if (!r.dias.includes(diaSemana(dia))) return;
      if (t < aTextoFecha(new Date(r.id))) return;      // aún no existía
      if (omitidas.includes(r.id + '|' + t)) return;    // la quitaste
      const hecha = entrenos.some(function (e) { return e.rutinaId === r.id && e.fecha === t && e.completado; });
      if (t === textoHoy && !hecha) return;             // hoy todavía tienes tiempo
      programadas++;
      if (hecha) cumplidas++;
    });
    dia.setDate(dia.getDate() + 1);
  }
  return { programadas: programadas, cumplidas: cumplidas };
}

// --- 37. Dibujar la pestaña Progreso ---
function dibujarProgreso() {
  // a) Botones de período
  document.querySelectorAll('[data-periodo]').forEach(function (b) {
    b.classList.toggle('on', b.dataset.periodo === periodo);
  });
  const rango = rangoPeriodo();
  const delPeriodo = entrenos.filter(function (e) { return e.fecha >= rango.desde && e.fecha <= rango.hasta; });

  // b) Números grandes
  let minutos = 0;
  delPeriodo.forEach(function (e) { minutos += e.duracion || 0; });
  const racha = rachaSemanas();
  document.getElementById('estadisticas').innerHTML = `
    <div class="estadistica"><b>${delPeriodo.length}</b><span>entrenos</span></div>
    <div class="estadistica"><b>${conComa(Math.round(minutos / 6) / 10)}</b><span>horas</span></div>
    <div class="estadistica"><b>${racha}🔥</b><span>${racha === 1 ? 'semana' : 'semanas'} seguidas</span></div>`;

  // c) Rutinas cumplidas, con una barra de porcentaje
  const c = cumplimiento(rango);
  const porcentaje = c.programadas ? Math.round(c.cumplidas * 100 / c.programadas) : 0;
  document.getElementById('cumplimiento').innerHTML = c.programadas
    ? `<div class="tarjeta">
         <div class="fila-rutina"><b>${c.cumplidas} de ${c.programadas}</b><b>${porcentaje}%</b></div>
         <div class="barra"><div style="width:${porcentaje}%"></div></div>
       </div>`
    : '<p class="subtitulo">No hay rutinas programadas en este período.</p>';

  // d) Resumen por actividad
  const tarjetas = Object.keys(ACTIVIDADES).map(function (tipo) {
    const lista = delPeriodo.filter(function (e) { return e.tipo === tipo; });
    if (lista.length === 0) return '';
    const act = ACTIVIDADES[tipo];
    const datos = [lista.length === 1 ? '1 sesión' : lista.length + ' sesiones'];
    let min = 0;
    lista.forEach(function (e) { min += e.duracion || 0; });
    if (min) datos.push(min + ' min');
    if (tipo === 'workout') {
      let series = 0;
      lista.forEach(function (e) {
        e.ejercicios.forEach(function (ej) { series += seriesQueCuentan(e, ej).length; });
      });
      datos.push(plural(series, 'serie'));
    }
    if (tipo === 'trote') {
      let km = 0;
      lista.forEach(function (e) { km += e.km || 0; });
      datos.push(conComa(Math.round(km * 10) / 10) + ' km');
    }
    if (tipo === 'natacion') {
      let metros = 0;
      lista.forEach(function (e) { metros += e.metros || 0; });
      datos.push(metros.toLocaleString('es-CL') + ' m');
    }
    if (tipo === 'escalada') {
      let total = 0, encadenadas = 0;
      lista.forEach(function (e) {
        (e.vias || []).forEach(function (v) { total++; if (v.encadenada) encadenadas++; });
      });
      datos.push(plural(total, 'vía') + ' · ' + plural(encadenadas, 'encadenada'));
    }
    return `
      <div class="tarjeta cabecera-rutina resumen-actividad" style="border-left-color:${act.color}">
        <span class="icono-entreno">${act.icono}</span>
        <div class="crece"><b>${act.nombre}</b><p class="subtitulo">${datos.join(' · ')}</p></div>
      </div>`;
  }).join('');
  document.getElementById('resumen-actividades').innerHTML =
    tarjetas || '<p class="subtitulo">No registraste entrenos en este período.</p>';

  // e) Gráfico de Workout: lista de ejercicios + línea del peso máximo
  const nombres = ejerciciosConDatos();
  if (!nombres.some(function (n) { return n === ejercicioElegido; })) ejercicioElegido = nombres[0] || '';
  const selector = document.getElementById('ejercicio-progreso');
  selector.hidden = nombres.length === 0;
  selector.innerHTML = nombres.map(function (n) {
    return `<option ${n === ejercicioElegido ? 'selected' : ''}>${limpiar(n)}</option>`;
  }).join('');

  dibujarAnalisisEjercicio();

  // f) Gráfico de Escalada
  const escalada = sesionesEscalada().slice(-15);
  const textoDeValor = {}; // para mostrar "6b+" en vez del número interno
  escalada.forEach(function (s) { textoDeValor[s.valor] = s.texto; });
  document.getElementById('grafico-escalada').innerHTML = escalada.length
    ? graficoLinea(
        escalada.map(function (s) { return { etiqueta: fechaCorta(s.fecha), valor: s.valor }; }),
        function (v) { return limpiar(textoDeValor[v] || ''); })
    : '<p class="subtitulo">Marca "Encadené" en tus vías (ej: 6a, 6b+ o V3) y aquí verás tu grado máximo.</p>';

  // g) Récords personales (de siempre, no del período)
  dibujarRecords(nombres);
}

// --- 37b. Análisis de un ejercicio: comparar tu evolución en el tiempo ---
let medidaProgreso = 'peso';  // 'peso' (máximo) o 'volumen' (reps × kg de todas las series)
let rangoProgreso = 'todo';   // '1' / '3' / '6' meses, o 'todo'
let puntoElegido = -1;        // punto del gráfico que tocaste (-1 = ninguno)

function dibujarAnalisisEjercicio() {
  const caja = document.getElementById('grafico-ejercicio');
  if (!ejercicioElegido) {
    caja.innerHTML = '<p class="subtitulo">Marca series ✓ en tus Workouts y aquí verás cómo subes de peso.</p>';
    return;
  }

  // a) Sesiones dentro del rango elegido
  let sesiones = sesionesDe(ejercicioElegido);
  if (rangoProgreso !== 'todo') {
    const desde = new Date(hoy);
    desde.setMonth(desde.getMonth() - Number(rangoProgreso));
    sesiones = sesiones.filter(function (s) { return s.fecha >= aTextoFecha(desde); });
  }

  // b) ¿Qué medimos? Sin peso (ej: fondos) usamos reps en vez de kg
  const conPeso = sesiones.some(function (s) { return s.maxKg > 0; });
  function valorDe(s) {
    if (medidaProgreso === 'volumen') return s.volumen;
    return conPeso ? s.maxKg : s.maxReps;
  }
  function formato(v) {
    if (medidaProgreso === 'volumen') return v.toLocaleString('es-CL') + (conPeso ? ' kg' : ' reps');
    return conPeso ? conComa(v) + ' kg' : v + ' reps';
  }

  // c) Botones de medida y rango
  const botonesMedida = [['peso', conPeso ? 'Peso máx.' : 'Reps máx.'], ['volumen', 'Volumen']].map(function (m) {
    return `<button type="button" class="chip ${medidaProgreso === m[0] ? 'on' : ''}" data-medida="${m[0]}">${m[1]}</button>`;
  }).join('');
  const botonesRango = [['1', '1 mes'], ['3', '3 meses'], ['6', '6 meses'], ['todo', 'Todo']].map(function (r) {
    return `<button type="button" class="chip ${rangoProgreso === r[0] ? 'on' : ''}" data-rango="${r[0]}">${r[1]}</button>`;
  }).join('');
  let html = `<div class="chips">${botonesMedida}</div><div class="chips">${botonesRango}</div>`;

  if (sesiones.length === 0) {
    caja.innerHTML = html + '<p class="subtitulo">No hay sesiones en este rango.</p>';
    return;
  }

  // d) Primero vs. ahora
  const primera = sesiones[0];
  const ultima = sesiones[sesiones.length - 1];
  const diferencia = valorDe(ultima) - valorDe(primera);
  const porcentaje = valorDe(primera) ? Math.round(diferencia * 100 / valorDe(primera)) : 0;
  const claseDif = diferencia > 0 ? 'sube' : (diferencia < 0 ? 'baja' : '');
  const signo = diferencia > 0 ? '+' : '';
  html += `
    <div class="comparacion">
      <div><span class="subtitulo">Primero · ${fechaCorta(primera.fecha)}</span><b>${formato(valorDe(primera))}</b></div>
      <div class="flecha">→</div>
      <div><span class="subtitulo">Ahora · ${fechaCorta(ultima.fecha)}</span><b>${formato(valorDe(ultima))}</b></div>
      <div class="${claseDif}"><span class="subtitulo">Cambio</span><b>${signo}${formato(Math.round(diferencia * 10) / 10)} (${signo}${porcentaje}%)</b></div>
    </div>`;

  // e) El gráfico, con puntos que se pueden tocar
  if (puntoElegido >= sesiones.length) puntoElegido = -1;
  const puntos = sesiones.map(function (s) { return { etiqueta: fechaCorta(s.fecha), valor: valorDe(s) }; });
  html += graficoLinea(puntos, formato, puntoElegido);

  // f) Detalle del punto tocado: todas las series de ese día
  if (puntoElegido >= 0) {
    const s = sesiones[puntoElegido];
    const series = s.series.map(function (x) { return x.kg ? x.reps + '×' + conComa(x.kg) : x.reps + ' reps'; }).join(', ');
    html += `<div class="detalle-punto"><b>📅 ${fechaCorta(s.fecha)}</b> · ${plural(s.series.length, 'serie')}<br>
             <span class="subtitulo">${series}${conPeso ? ' kg' : ''}</span></div>`;
  } else {
    html += '<p class="subtitulo">Toca un punto del gráfico para ver el detalle de ese día.</p>';
  }

  // g) Historial: cada sesión con ↑ si subiste o ↓ si bajaste respecto a la anterior
  const filas = sesiones.map(function (s, i) {
    let cambio = '<span class="subtitulo">—</span>';
    if (i > 0) {
      const d = valorDe(s) - valorDe(sesiones[i - 1]);
      if (d > 0) cambio = `<span class="sube">↑ ${formato(Math.round(d * 10) / 10)}</span>`;
      else if (d < 0) cambio = `<span class="baja">↓ ${formato(Math.round(-d * 10) / 10)}</span>`;
      else cambio = '<span class="subtitulo">= igual</span>';
    }
    return `<div class="fila-rutina fila-historial ${i === puntoElegido ? 'elegida' : ''}" data-punto="${i}">
              <span>${fechaCorta(s.fecha)}</span><b>${formato(valorDe(s))}</b>${cambio}</div>`;
  }).reverse().join(''); // reverse(): lo más nuevo arriba
  html += `<h2>Historial</h2>${filas}`;

  caja.innerHTML = html;
}

// Botones y toques dentro del análisis
document.getElementById('grafico-ejercicio').addEventListener('click', function (evento) {
  const medida = evento.target.closest('[data-medida]');
  const rango = evento.target.closest('[data-rango]');
  const punto = evento.target.closest('[data-punto]');
  if (medida) medidaProgreso = medida.dataset.medida;
  else if (rango) { rangoProgreso = rango.dataset.rango; puntoElegido = -1; }
  else if (punto) {
    const i = Number(punto.dataset.punto);
    puntoElegido = puntoElegido === i ? -1 : i; // tocar el mismo lo deselecciona
  } else return;
  dibujarAnalisisEjercicio();
});

// --- 38. Récords personales ---
function dibujarRecords(nombres) {
  const filas = [];

  // Workout: mejor peso (o reps) de cada ejercicio
  nombres.forEach(function (n) {
    const sesiones = sesionesDe(n);
    const conPeso = sesiones.some(function (s) { return s.maxKg > 0; });
    let mejor = sesiones[0];
    sesiones.forEach(function (s) {
      if ((conPeso ? s.maxKg : s.maxReps) >= (conPeso ? mejor.maxKg : mejor.maxReps)) mejor = s;
    });
    filas.push(['🏋️ ' + limpiar(n), (conPeso ? conComa(mejor.maxKg) + ' kg' : mejor.maxReps + ' reps'), mejor.fecha]);
  });

  // Trote: el más rápido (de 1 km o más) y el más largo
  const trotes = entrenos.filter(function (e) { return e.tipo === 'trote' && e.km >= 1 && e.duracion; });
  if (trotes.length) {
    const rapido = trotes.reduce(function (a, b) { return b.duracion / b.km < a.duracion / a.km ? b : a; });
    const largo = trotes.reduce(function (a, b) { return b.km > a.km ? b : a; });
    filas.push(['👟 Ritmo más rápido', ritmo(rapido), rapido.fecha]);
    filas.push(['👟 Trote más largo', conComa(largo.km) + ' km', largo.fecha]);
  }

  // Natación: más metros en una sesión
  const nados = entrenos.filter(function (e) { return e.tipo === 'natacion' && e.metros; });
  if (nados.length) {
    const mas = nados.reduce(function (a, b) { return b.metros > a.metros ? b : a; });
    filas.push(['🏊 Más metros', mas.metros.toLocaleString('es-CL') + ' m', mas.fecha]);
  }

  // Escalada: la vía más difícil encadenada
  const escalada = sesionesEscalada();
  if (escalada.length) {
    const dificil = escalada.reduce(function (a, b) { return b.valor >= a.valor ? b : a; });
    filas.push(['🧗 Grado más difícil', limpiar(dificil.texto), dificil.fecha]);
  }

  document.getElementById('records').innerHTML = filas.length
    ? '<div class="tarjeta">' + filas.map(function (f) {
        return `<div class="fila-rutina"><span>${f[0]}</span><span><b>${f[1]}</b> <span class="subtitulo">${fechaCorta(f[2])}</span></span></div>`;
      }).join('') + '</div>'
    : '<p class="subtitulo">Tus récords aparecerán aquí a medida que entrenes.</p>';
}

// --- 39. Botones de Progreso ---
document.getElementById('selector-periodo').addEventListener('click', function (evento) {
  const boton = evento.target.closest('[data-periodo]');
  if (!boton) return;
  periodo = boton.dataset.periodo;
  dibujarProgreso();
});
document.getElementById('ejercicio-progreso').addEventListener('change', function (evento) {
  ejercicioElegido = evento.target.value;
  puntoElegido = -1; // ejercicio nuevo: ningún punto tocado
  dibujarProgreso();
});

// =========================================================
// MODO ENTRENAMIENTO: terminar y guardado automático
// =========================================================

// --- 27. "Rutina realizada": marca el entreno como completo y lo guarda ---
document.getElementById('boton-completar').addEventListener('click', function () {
  completado = true;
  formulario.requestSubmit(); // es como tocar "Guardar"
  // Si no se pudo guardar (ej: falta la fecha), la hoja sigue abierta: deshacemos
  if (hoja.classList.contains('abierta')) completado = false;
});

// --- 28. Guardado automático del entreno en curso ---
// Cada vez que escribes o tocas un botón, guardamos el borrador en localStorage.
// Si el iPhone se bloquea o cierras la app, al volver lo recuperamos.
const CLAVE_BORRADOR = 'borrador';

function guardarBorrador() {
  if (!hoja.classList.contains('abierta')) return; // si no hay formulario abierto, nada
  hayCambios = true;
  localStorage.setItem(CLAVE_BORRADOR, JSON.stringify({
    id: editandoId,
    rutinaId: rutinaDelEntreno ? rutinaDelEntreno.id : null,
    nombre: rutinaDelEntreno ? rutinaDelEntreno.nombre : '',
    tipo: formulario.tipo.value,
    fecha: formulario.fecha.value,
    duracion: formulario.duracion.value,
    notas: formulario.notas.value,
    metros: formulario.metros.value,
    km: formulario.km.value,
    ejercicios: ejercicios,
    intervalos: intervalos,
    vias: vias,
    lugar: lugar,
    esfuerzo: esfuerzo,
    completado: completado,
    abierto: abierto,
  }));
}

function borrarBorrador() {
  localStorage.removeItem(CLAVE_BORRADOR);
  hayCambios = false;
}

formulario.addEventListener('input', guardarBorrador);   // al escribir
formulario.addEventListener('change', guardarBorrador);  // al cambiar actividad o fecha
formulario.addEventListener('click', function (evento) {
  // Al tocar un botón (✓, + Serie, etc.). setTimeout(…, 0) espera a que
  // el botón termine su trabajo y recién ahí guarda.
  if (evento.target.closest('button')) setTimeout(guardarBorrador, 0);
});

// =========================================================
// ETAPA 6: RESPALDO E INSTALACIÓN
// =========================================================

// --- 40. Exportar: arma un archivo .json con todos tus datos ---
function mostrarEstado(html) {
  document.getElementById('estado-respaldo').innerHTML = `<p class="subtitulo estado">${html}</p>`;
}

document.getElementById('exportar').addEventListener('click', function () {
  const datos = {
    app: 'mi-entreno',
    version: 1,
    exportado: new Date().toISOString(),
    entrenos: entrenos,
    rutinas: rutinas,
    omitidas: omitidas,
  };
  const nombre = 'mi-entreno-respaldo-' + aTextoFecha(new Date()) + '.json';
  const archivo = new File([JSON.stringify(datos, null, 2)], nombre, { type: 'application/json' });

  // En el iPhone abre el menú "Compartir" (guardar en Archivos, AirDrop, correo...)
  if (navigator.canShare && navigator.canShare({ files: [archivo] })) {
    navigator.share({ files: [archivo], title: 'Respaldo Mi Entreno' }).catch(function () {});
    return;
  }
  // En el computador: lo descarga
  const enlace = document.createElement('a');
  enlace.href = URL.createObjectURL(archivo);
  enlace.download = nombre;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  mostrarEstado('Respaldo descargado: ' + nombre);
});

// --- 41. Importar: lee un respaldo y, si confirmas, reemplaza tus datos ---
let respaldoLeido = null;

document.getElementById('importar').addEventListener('change', function (evento) {
  const archivo = evento.target.files[0];
  evento.target.value = ''; // permite elegir el mismo archivo otra vez
  if (!archivo) return;

  const lector = new FileReader();
  lector.onload = function () {
    try { // "try": intenta; si algo falla, salta al "catch"
      const datos = JSON.parse(lector.result);
      if (datos.app !== 'mi-entreno' || !Array.isArray(datos.entrenos) || !Array.isArray(datos.rutinas)) {
        throw new Error('no es un respaldo');
      }
      respaldoLeido = datos;
      const fecha = new Date(datos.exportado).toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' });
      mostrarEstado(`Respaldo del ${fecha}: ${plural(datos.entrenos.length, 'entreno')} y ${plural(datos.rutinas.length, 'rutina')}.
        <b>Esto reemplaza tus datos actuales.</b>
        <button type="button" class="boton peligro ancho" id="confirmar-importar">Reemplazar mis datos</button>`);
    } catch (error) {
      respaldoLeido = null;
      mostrarEstado('Ese archivo no es un respaldo de Mi Entreno.');
    }
  };
  lector.readAsText(archivo);
});

document.getElementById('estado-respaldo').addEventListener('click', function (evento) {
  const boton = evento.target.closest('#confirmar-importar');
  if (!boton || !respaldoLeido) return;
  if (!pedirConfirmacion(boton, '¿Seguro? Toca otra vez para reemplazar')) return;
  entrenos = respaldoLeido.entrenos;
  rutinas = respaldoLeido.rutinas;
  omitidas = respaldoLeido.omitidas || [];
  pasarAWorkout(entrenos);
  pasarAWorkout(rutinas);
  guardarEntrenos();
  guardarRutinas();
  guardarOmitidas();
  respaldoLeido = null;
  dibujarTodo();
  mostrarEstado('✅ Datos importados.');
});

// --- 42. Instalación: el "service worker" (sw.js) guarda la app para usarla sin internet.
// Solo funciona en https (cuando la app está publicada), no en localhost.
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js');
}
// Le pedimos al teléfono que no borre nuestros datos para liberar espacio
if (navigator.storage && navigator.storage.persist) {
  navigator.storage.persist();
}

// --- 29. Al abrir la app, dibujamos lo guardado ---
dibujarTodo();

// ¿Quedó un entreno a medias? Lo volvemos a abrir tal como estaba
const borradorGuardado = JSON.parse(localStorage.getItem(CLAVE_BORRADOR) || 'null');
if (borradorGuardado) {
  abrirFormulario(borradorGuardado);
  abierto = borradorGuardado.abierto;
  dibujarEjercicios();
  hayCambios = true;
}
