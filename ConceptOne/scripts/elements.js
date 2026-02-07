/*
  elements.js
  - Lógica de creación de elementos: sections y text-blocks
  - No contiene lógica global de selección/drag (eso está en index.js)

  Exports (global): window.AppElements.createSection, window.AppElements.createTextBlock
*/

(function(window){
  let sectionCounter = 1;

  /** Crear una section DOM
   * opts: { left, top, width, height }
   */
  function createSection(opts = {}){
    const s = document.createElement('div');
    s.className = 'section';
    s.dataset.type = 'section';
    s.dataset.id = 'section-' + (sectionCounter++);

    // Posición y tamaño por defecto
    s.style.left = (opts.left ?? 20) + 'px';
    s.style.top = (opts.top ?? 20) + 'px';
    if (opts.width) s.style.width = opts.width + 'px';
    if (opts.height) s.style.height = opts.height + 'px';

    // Header para arrastrar
    const header = document.createElement('div');
    header.className = 'header';
    header.textContent = 'Section';
    s.appendChild(header);

    // Content area para text blocks
    const content = document.createElement('div');
    content.className = 'content';
    s.appendChild(content);

    return s;
  }

  let textCounter = 1;
  /** Crear un bloque de texto dentro de una section
   * parent: elemento .content de la section
   * opts: { left, top, html }
   */
  function createTextBlock(parent, opts = {}){
    const b = document.createElement('div');
    b.className = 'text-block';
    b.dataset.type = 'text';
    b.dataset.id = 'text-' + (textCounter++);
    b.contentEditable = false; // por defecto no editable; doble click lo activa

    b.innerHTML = opts.html ?? 'Nuevo texto';

    // posición relativa al parent (.content)
    b.style.position = 'absolute';
    b.style.left = (opts.left ?? 8) + 'px';
    b.style.top = (opts.top ?? 8) + 'px';

    // tamaño mínimo
    b.style.minWidth = '40px';
    b.style.minHeight = '18px';

    // Añadir al parent
    parent.appendChild(b);

    return b;
  }

  window.AppElements = {
    createSection,
    createTextBlock
  };

})(window);
