/* index.js
     - Lógica de selección, drag & drop y botones
     - Implementa arrastre manual con mousedown/mousemove/mouseup
*/

const sheet = document.getElementById('sheet');
const canvas = document.getElementById('canvas');
const btnNewSection = document.getElementById('btnNewSection');
const btnAddText = document.getElementById('btnAddText');
const btnSave = document.getElementById('btnSave');

// Estado global
let selectedEl = null; // elemento seleccionado (section o text-block)
let dragState = null;   // { type, el, startX, startY, origLeft, origTop, parent }
window._lastSavedLayout = null; // bonus: JSON en memoria

/* --------------------------- Selección --------------------------- */
function clearSelection(){
    if (selectedEl) {
        selectedEl.classList.remove('selected');
        selectedEl = null;
    }
}

function selectElement(el){
    if (!el) return clearSelection();
    if (selectedEl === el) return; // ya seleccionado
    clearSelection();
    selectedEl = el;
    selectedEl.classList.add('selected');
}

/* Delegación de clicks para seleccionar */
canvas.addEventListener('click', (ev) => {
    const tb = ev.target.closest('.text-block');
    if (tb && canvas.contains(tb)) { selectElement(tb); return; }

    const sec = ev.target.closest('.section');
    if (sec && canvas.contains(sec)) { selectElement(sec); return; }

    // clic fuera
    clearSelection();
});

/* Doble click en text-block activa edición */
canvas.addEventListener('dblclick', (ev) => {
    const tb = ev.target.closest('.text-block');
    if (!tb) return;
    tb.contentEditable = true;
    tb.focus();
    // selección visual si no estaba
    selectElement(tb);
});

/* Al salir de foco, desactivar contentEditable */
document.addEventListener('focusout', (ev) => {
    const tb = ev.target.closest && ev.target.closest('.text-block');
    if (tb) tb.contentEditable = false;
});

/* --------------------------- Creación --------------------------- */
btnNewSection.addEventListener('click', () => {
    const sec = AppElements.createSection({ left: 40, top: 40, width: 220, height: 140 });
    canvas.appendChild(sec);
    // seleccionar la nueva section
    selectElement(sec);
});

btnAddText.addEventListener('click', () => {
    if (!selectedEl || !selectedEl.classList.contains('section')) {
        alert('Seleccione primero una sección para agregar texto');
        return;
    }
    const content = selectedEl.querySelector('.content');
    const tb = AppElements.createTextBlock(content, { left: 8, top: 8, html: 'Texto editable' });
    selectElement(tb);
});

/* --------------------------- Drag & Drop --------------------------- */
// Umbral para distinguir click vs drag
const DRAG_THRESHOLD = 4;

canvas.addEventListener('mousedown', (ev) => {
    // sólo interesan drag en header (section) o en text-block
    const header = ev.target.closest('.header');
    const tb = ev.target.closest('.text-block');
    if (header && canvas.contains(header)) {
        const section = header.parentElement;
        // seleccionar y preparar drag
        selectElement(section);
        startDrag('section', section, ev);
        ev.preventDefault();
    } else if (tb && canvas.contains(tb)) {
        // seleccionar y preparar drag
        selectElement(tb);
        startDrag('text', tb, ev);
        // allow focus/edit on click only if no drag occurs
        ev.preventDefault();
    }
});

function startDrag(type, el, ev){
    const rect = el.getBoundingClientRect();
    const parent = (type === 'section') ? sheet : el.parentElement; // text parent is .content
    const parentRect = parent.getBoundingClientRect();
    dragState = {
        type, el, startX: ev.clientX, startY: ev.clientY,
        origLeft: rect.left - parentRect.left,
        origTop: rect.top - parentRect.top,
        parent, dragging: false
    };

    function onMove(e){
        if (!dragState) return;
        const dx = e.clientX - dragState.startX;
        const dy = e.clientY - dragState.startY;

        // activar drag real después del umbral
        if (!dragState.dragging && Math.hypot(dx,dy) > DRAG_THRESHOLD) dragState.dragging = true;
        if (!dragState.dragging) return;

        // calcular nueva posición relativa al parent
        let newLeft = dragState.origLeft + dx;
        let newTop = dragState.origTop + dy;

        // límites
        const parentW = dragState.parent.clientWidth;
        const parentH = dragState.parent.clientHeight;
        const elW = dragState.el.offsetWidth;
        const elH = dragState.el.offsetHeight;

        newLeft = Math.max(0, Math.min(newLeft, parentW - elW));
        newTop = Math.max(0, Math.min(newTop, parentH - elH));

        // aplicar (posiciones relativas al parent)
        dragState.el.style.left = newLeft + 'px';
        dragState.el.style.top = newTop + 'px';
    }

    function onUp(){
        if (dragState && dragState.dragging){
            // finalización
        }
        dragState = null;
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
    }

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
}

/* Evitar que se arrastre fuera cuando se redimensiona la hoja (por si cambian unidades) */
window.addEventListener('resize', () => {
    // opcional: podríamos ajustar posiciones si fuese necesario
});

/* --------------------------- Guardar layout (JSON) --------------------------- */
btnSave.addEventListener('click', () => {
    const sections = [];
    canvas.querySelectorAll('.section').forEach(sec => {
        const r = sec.getBoundingClientRect();
        const pr = canvas.getBoundingClientRect();
        const left = r.left - pr.left;
        const top = r.top - pr.top;
        const w = sec.offsetWidth;
        const h = sec.offsetHeight;

        const texts = [];
        sec.querySelectorAll('.text-block').forEach(tb => {
            texts.push({ id: tb.dataset.id, left: parseInt(tb.style.left||0,10), top: parseInt(tb.style.top||0,10), html: tb.innerHTML });
        });

        sections.push({ id: sec.dataset.id, left, top, width: w, height: h, texts });
    });

    const layout = { timestamp: Date.now(), sections };
    window._lastSavedLayout = layout;
    console.log('Layout JSON:', JSON.stringify(layout, null, 2));
    alert('Layout guardado en consola (variable window._lastSavedLayout)');
});

/* --------------------------- Notas adicionales --------------------------- */
// - Regla: Solo el elemento seleccionado se puede mover: lo garantizamos seleccionando
//   primero en el mousedown y usando `selectedEl`.
// - Los límites se calculan respecto al contenedor padre (sheet para sections, .content para text-blocks).
