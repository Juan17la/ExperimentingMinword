# MinWord - Arquitectura del Editor de Layout

Este documento explica en detalle cómo funciona el sistema de layout, secciones y drag & drop del editor MinWord.

---

## 📋 Tabla de Contenidos

1. [Visión General](#-visión-general)
2. [Sistema de Tipos](#-sistema-de-tipos)
3. [Sistema de Secciones](#-sistema-de-secciones)
4. [Sistema de Layout](#-sistema-de-layout)
5. [Sistema de Drag & Drop](#-sistema-de-drag--drop)
6. [Flujo de Datos](#-flujo-de-datos)

---

## 🎯 Visión General

MinWord es un editor de documentos con layout flexible que permite crear documentos complejos mediante un **árbol jerárquico** compuesto por:

- **Grupos (Groups)**: Contenedores que organizan el layout en filas o columnas
- **Secciones (Sections)**: Bloques de contenido que pueden ser de dos tipos:
  - **Flex**: Elementos organizados automáticamente
  - **Free**: Elementos posicionados absolutamente
- **Elementos**: Contenido individual (texto, imágenes, etc.)

### Arquitectura de Árbol

```
GroupColumn (root)
├── SectionFlex #1
│   ├── TextElement
│   └── FlexElementGroup (row)
│       ├── TextElement
│       └── TextElement
├── GroupRow
│   ├── SectionFlex #2
│   └── SectionFlex #3
└── SectionFree #4
    ├── TextElement (x: 20, y: 20)
    └── TextElement (x: 160, y: 50)
```

---

## 📐 Sistema de Tipos

### Estructura de Tipos Principal

El sistema de tipos está definido en [`src/types.ts`](src/types.ts) y sigue una jerarquía clara:

#### 1. **Elementos (Elements)**

Los elementos son el contenido básico del documento:

```typescript
// Elementos en modo Flex (se organizan automáticamente)
interface TextFlex {
  type: "text";
  mode: "flex";
  id: number;
  innerText: string;
  styles: TextStyles;
}

// Elementos en modo Free (posición absoluta)
interface TextFree {
  type: "text";
  mode: "free";
  id: number;
  xCords: number;      // Posición X
  yCords: number;      // Posición Y
  innerText: string;
  styles: TextStyles;
}
```

**Observación clave**: El `mode` determina cómo se posiciona el elemento dentro de su sección.

#### 2. **Secciones (Sections)**

Las secciones son contenedores de elementos:

```typescript
// Sección Flex: hijos organizados en filas/columnas
interface SectionFlex {
  type: "section";
  mode: "flex";
  id: number;
  children: FlexChild[];  // Árbol interno de elementos
}

// Sección Free: hijos con posicionamiento absoluto
interface SectionFree {
  type: "section";
  mode: "free";
  id: number;
  children: (TextFree | ImageFree)[];  // Lista plana
}
```

#### 3. **Grupos (Groups)**

Los grupos organizan secciones u otros grupos:

```typescript
// Grupo columna: apila elementos verticalmente
interface GroupColumn {
  type: "group";
  direction: "column";
  children: LayoutNode[];  // Puede contener sections o grupos
}

// Grupo fila: organiza elementos horizontalmente
interface GroupRow {
  type: "group";
  direction: "row";
  children: SectionNode[];  // Solo secciones
}
```

#### 4. **Grupos de Elementos Flex**

Dentro de una `SectionFlex`, los elementos pueden agruparse:

```typescript
interface FlexElementGroup {
  type: "element-group";
  direction: "row" | "column";
  id: number;
  children: FlexChild[];  // Elementos o más grupos
}

type FlexChild = FlexElement | FlexElementGroup;
```

**Esto crea un mini-árbol dentro de cada sección flex**, permitiendo layouts complejos.

---

## 🎨 Sistema de Secciones

### 1. Sección Flex (`FlexSection`)

**Ubicación**: [`src/components/sections/FlexSection.tsx`](src/components/sections/FlexSection.tsx)

#### Características

- **Layout automático**: Los elementos se organizan en filas o columnas
- **Árbol interno recursivo**: Permite anidar grupos de elementos
- **Drag & drop interno**: Arrastrar elementos dentro de la sección

#### Funcionamiento del Layout Flex

El layout flex usa un árbol recursivo donde:

1. **Por defecto**: Los elementos se apilan en columna
2. **Al arrastrar horizontalmente**: Se crea un grupo `row` que contiene los elementos lado a lado
3. **Al arrastrar verticalmente**: Se inserta en la columna actual

**Ejemplo de transformación**:

```
Estado Inicial (column):          Después de arrastrar a la derecha:
┌─────────────────────┐           ┌─────────────────────┐
│ Text A              │           │ ┌────────┬────────┐ │
│ Text B              │    →      │ │ Text A │ Text B │ │
│ Text C              │           │ └────────┴────────┘ │
└─────────────────────┘           │ Text C              │
                                  └─────────────────────┘
```

#### Componentes Internos

```tsx
FlexSection (componente principal)
  └── FlexChildList (renderizado recursivo)
      ├── FlexElementWrapper (wrapper con drag & drop)
      │   └── TextElement (contenido)
      └── FlexChildList (grupo anidado)
          └── ... (recursión)
```

#### Manejo del Estado de Drag

```typescript
const [dragId, setDragId] = useState<number | null>(null);
const [overId, setOverId] = useState<number | null>(null);
const [overSide, setOverSide] = useState<DropSide | null>(null);

const handleDrop = (targetId: number, side: DropSide) => {
  const newChildren = moveFlexChild(section.children, dragId, targetId, side);
  onSectionUpdate({ ...section, children: newChildren });
};
```

### 2. Sección Free (`FreeSection`)

**Ubicación**: [`src/components/sections/FreeSection.tsx`](src/components/sections/FreeSection.tsx)

#### Características

- **Posicionamiento absoluto**: Cada elemento tiene coordenadas `x, y`
- **Z-index manual**: Control de capas con botones ▲▼
- **Arrastrar libremente**: Los elementos se pueden mover a cualquier posición

#### Funcionamiento del Posicionamiento

```tsx
<div style={{ position: "relative", width: "100%", height: "100%" }}>
  {section.children.map((child, idx) => (
    <div key={child.id} style={{ zIndex: idx }}>
      <TextElement
        element={child}
        // Posición absoluta dentro del contenedor padre
        style={{
          position: "absolute",
          left: child.xCords,
          top: child.yCords
        }}
      />
    </div>
  ))}
</div>
```

#### Control de Capas (Z-index)

```typescript
const moveLayer = (idx: number, dir: "up" | "down") => {
  const children = [...section.children];
  const swap = dir === "up" ? idx + 1 : idx - 1;
  // Intercambiar posiciones en el array (que determina el z-index)
  [children[idx], children[swap]] = [children[swap], children[idx]];
  onSectionUpdate({ ...section, children });
};
```

**Nota importante**: El z-index está determinado por la posición en el array `children`, no por una propiedad explícita.

---

## 🏗️ Sistema de Layout

### LayoutRenderer - Renderizado Recursivo

**Ubicación**: [`src/components/layout/LayoutRenderer.tsx`](src/components/layout/LayoutRenderer.tsx)

El `LayoutRenderer` es el componente que recorre el árbol de layout recursivamente y renderiza cada nodo.

#### Algoritmo de Renderizado

```typescript
function LayoutRenderer({ node, ... }) {
  // Caso base: es una sección
  if (node.type === "section") {
    return <SectionWrapper section={node} {...props} />;
  }

  // Caso recursivo: es un grupo
  const group = node as GroupColumn | GroupRow;
  return (
    <div style={{ 
      display: "flex",
      flexDirection: group.direction === "row" ? "row" : "column"
    }}>
      {group.children.map((child) => (
        <LayoutRenderer node={child} {...props} />
      ))}
    </div>
  );
}
```

#### Flujo de Renderizado

```
LayoutRenderer (root: GroupColumn)
  │
  ├─→ LayoutRenderer (SectionFlex #1)
  │     └─→ SectionWrapper → FlexSection
  │
  ├─→ LayoutRenderer (GroupRow)
  │     ├─→ LayoutRenderer (SectionFlex #2)
  │     │     └─→ SectionWrapper → FlexSection
  │     └─→ LayoutRenderer (SectionFlex #3)
  │           └─→ SectionWrapper → FlexSection
  │
  └─→ LayoutRenderer (SectionFree #4)
        └─→ SectionWrapper → FreeSection
```

### SectionWrapper - Wrapper con Drag & Drop

**Ubicación**: [`src/components/layout/SectionWrapper.tsx`](src/components/layout/SectionWrapper.tsx)

El `SectionWrapper` envuelve cada sección con:
- **Manejo de drag & drop** de la sección completa
- **Indicadores visuales** de drop zones
- **Selección** de secciones
- **Delegación** al componente de sección apropiado (Flex o Free)

#### Características Clave

```tsx
const SectionWrapper = ({ section, ... }) => {
  const { state, startDrag, updateOver, endDrag } = useDrag();
  
  // Estado de drag
  const isDragging = state.draggingSectionId === section.id;
  const isOver = state.overSectionId === section.id;
  const dropSide = isOver ? state.dropSide : null;

  // Renderizar indicador de drop
  const indicatorStyle = () => {
    if (!dropSide) return {};
    const color = "3px solid #4a90d9";
    switch (dropSide) {
      case "top": return { borderTop: color };
      case "bottom": return { borderBottom: color };
      case "left": return { borderLeft: color };
      case "right": return { borderRight: color };
    }
  };
};
```

---

## 🎮 Sistema de Drag & Drop

El sistema de drag & drop opera en **dos niveles**:

1. **Nivel de Sección**: Mover secciones completas dentro del documento
2. **Nivel de Elemento**: Mover elementos dentro de una sección flex

### 1. Drag & Drop de Secciones

#### DragContext - Estado Compartido

**Ubicación**: [`src/context/DragContext.tsx`](src/context/DragContext.tsx)

El contexto mantiene el estado global del drag:

```typescript
interface DragState {
  draggingSectionId: number | null;  // ID de la sección siendo arrastrada
  overSectionId: number | null;      // ID de la sección sobre la que está
  dropSide: DropSide | null;          // Lado del drop: top/bottom/left/right
}
```

#### API del DragContext

```typescript
const { state, startDrag, updateOver, clearOver, endDrag } = useDrag();

// Iniciar drag
startDrag(sectionId);

// Actualizar posición sobre target
updateOver(targetSectionId, "left");

// Limpiar hover
clearOver();

// Finalizar drag
endDrag();
```

#### Flujo de Eventos

```
Usuario agarra el handle → startDrag(id)
  ↓
Usuario mueve sobre otra sección → updateOver(targetId, side)
  ↓ (repetido mientras se mueve)
Usuario suelta → onDrop(dragId, targetId, side) → endDrag()
```

#### Detección de Lado de Drop

**Ubicación**: [`src/logic/layoutHelpers.ts`](src/logic/layoutHelpers.ts#L81-L93)

```typescript
function detectDropSide(
  rect: DOMRect,
  clientX: number,
  clientY: number
): DropSide {
  const relX = (clientX - rect.left) / rect.width;
  const relY = (clientY - rect.top) / rect.height;

  // Prioridad horizontal en los bordes
  if (relX < 0.25) return "left";
  if (relX > 0.75) return "right";

  // Vertical en el centro
  return relY < 0.5 ? "top" : "bottom";
}
```

**Visualización**:

```
┌─────────────────────┐
│  top   │            │  relY < 0.5
│────────┤            │
│ left   │   center   │  relX < 0.25 || relX > 0.75
│────────┤            │
│ bottom │            │  relY >= 0.5
└─────────────────────┘
   < 0.25   > 0.75
```

### 2. Transformaciones del Árbol

#### Operación moveSection

**Ubicación**: [`src/logic/layoutHelpers.ts`](src/logic/layoutHelpers.ts#L203-L212)

```typescript
function moveSection(
  root: LayoutNode,
  dragId: number,
  targetId: number,
  side: DropSide
): LayoutNode {
  // 1. Clonar el árbol (inmutabilidad)
  const [treeWithout, section] = removeSection(cloneTree(root), dragId);
  
  // 2. Insertar en la nueva posición
  return insertSection(treeWithout, targetId, section, side);
}
```

#### Lógica de Inserción

La función `insertSection` determina cómo modificar el árbol:

**Caso 1: Drop vertical (top/bottom)**
```typescript
// Si el grupo es columna → insertar directamente
if (group.direction === "column") {
  const pos = side === "top" ? idx : idx + 1;
  group.children.splice(pos, 0, section);
}
// Si el grupo es fila → envolver target + section en una columna
else {
  const col: GroupColumn = {
    type: "group",
    direction: "column",
    children: side === "top" ? [section, target] : [target, section]
  };
  group.children[idx] = col;
}
```

**Caso 2: Drop horizontal (left/right)**
```typescript
// Si el grupo es fila → insertar directamente
if (group.direction === "row") {
  const pos = side === "left" ? idx : idx + 1;
  group.children.splice(pos, 0, section);
}
// Si el grupo es columna → envolver en una fila
else {
  const row: GroupRow = {
    type: "group",
    direction: "row",
    children: side === "left" ? [section, target] : [target, section]
  };
  group.children[idx] = row;
}
```

#### Colapso de Grupos

Al remover una sección, los grupos con un solo hijo se colapsan:

```typescript
// Después de remover
if (newChildren.length === 0) return [null, removed];
if (newChildren.length === 1) return [newChildren[0], removed];  // ← Colapso
```

**Ejemplo**:

```
Antes de remover:            Después de remover:
GroupColumn                  SectionFlex #2
├── GroupRow                 (el grupo se colapsa)
│   ├── SectionFlex #1 (X)
│   └── SectionFlex #2
└── SectionFlex #3
```

### 3. Drag & Drop de Elementos Flex

El drag & drop interno de secciones flex funciona de manera similar pero opera en el árbol `FlexChild`:

#### Funciones Paralelas

```typescript
// Para secciones                    // Para elementos flex
removeSection()          →           removeFlexChild()
insertSection()          →           insertFlexChild()
moveSection()            →           moveFlexChild()
```

#### Diferencias Clave

1. **Scope**: Solo afecta el árbol `children` de una sección
2. **Root virtual**: Se envuelve el array en un grupo virtual para reutilizar la lógica
3. **IDs auto-generados**: Los `FlexElementGroup` reciben IDs automáticos

```typescript
function moveFlexChild(root: FlexChild[], dragId, targetId, side) {
  // Envolver en root virtual
  const virtualRoot: FlexElementGroup = {
    type: "element-group",
    direction: "column",
    id: -1,
    children: cloneTree(root)
  };

  const [afterRemove, removed] = removeFlexChild(virtualRoot, dragId);
  const afterInsert = insertFlexChild(afterRemove, targetId, removed, side);
  
  // Desenvolver
  return afterInsert.children;
}
```

---

## 🔄 Flujo de Datos

### Arquitectura de Estado

```
App (estado central)
 └─ tree: LayoutNode
    │
    ├─ setTree() ← Modificaciones globales
    │
    └─ Callbacks:
       ├─ handleSectionDrop(dragId, targetId, side)
       │    └─→ setTree(moveSection(...))
       │
       └─ handleSectionUpdate(updatedSection)
            └─→ setTree(replaceSection(...))
```

### Flujo de Actualización de Sección

```
Usuario edita elemento en FlexSection
  ↓
FlexSection.handleElementUpdate(updatedElement)
  ↓
onSectionUpdate({ ...section, children: [...] })
  ↓
App.handleSectionUpdate(updatedSection)
  ↓
setTree(prev => replaceSection(cloneTree(prev), updatedSection))
  ↓
Re-render completo del árbol
```

### Inmutabilidad

**Todos los helpers son puros y retornan nuevos objetos**:

```typescript
export const cloneTree = <T>(node: T): T =>
  JSON.parse(JSON.stringify(node));

// Todas las funciones clonan antes de modificar
export function moveSection(root: LayoutNode, ...) {
  const [treeWithout, section] = removeSection(cloneTree(root), dragId);
  //                                           ^^^^^^^^^^^ ← Clonación
  return insertSection(treeWithout, targetId, section, side);
}
```

### Optimizaciones

- **Context para drag**: Evita prop drilling del estado de drag
- **useCallback**: Previene recreación de handlers en cada render
- **Clonación profunda**: Simple pero efectiva con `JSON.parse/stringify`

---

## 🔑 Conceptos Clave

### 1. Patrón Composite

El árbol de layout implementa el patrón **Composite**:
- **Component**: `LayoutNode`
- **Leaf**: `SectionNode`
- **Composite**: `GroupNode`

### 2. Renderizado Recursivo

Los componentes `LayoutRenderer` y `FlexChildList` usan recursión para recorrer árboles de profundidad arbitraria.

### 3. Transformaciones Inmutables

Todas las operaciones retornan nuevos árboles sin modificar el original (principio de React).

### 4. Dual-Mode Elements

Los elementos pueden ser `flex` o `free`, cambiando radicalmente su comportamiento y estructura.

### 5. Context API

El `DragContext` centraliza el estado de drag para evitar prop drilling en componentes profundamente anidados.

---

## 📝 Guía de Extensión

### Agregar un Nuevo Tipo de Elemento

1. **Definir tipos** en `types.ts`:
```typescript
interface VideoFlex { type: "video"; mode: "flex"; id: number; src: string; }
interface VideoFree { type: "video"; mode: "free"; id: number; xCords: number; yCords: number; src: string; }
```

2. **Actualizar tipos union**:
```typescript
export type FlexElement = TextFlex | ImageFlex | VideoFlex;
export type FreeElement = TextFree | ImageFree | VideoFree;
```

3. **Crear componente** `VideoElement.tsx`:
```typescript
const VideoElement = ({ element, onUpdate }) => {
  // Renderizado específico
};
```

4. **Integrar en secciones**:
```typescript
// En FlexSection.tsx
{child.type === "video" && <VideoElement ... />}

// En FreeSection.tsx
{child.type === "video" && <VideoElement ... />}
```

### Agregar Nueva Dirección de Drop

Actualmente soporta 4 lados. Para agregar más:

1. Actualizar tipo:
```typescript
export type DropSide = "top" | "bottom" | "left" | "right" | "center";
```

2. Modificar `detectDropSide()` en `layoutHelpers.ts`

3. Actualizar lógica de inserción en `insertSection()` y `insertFlexChild()`

---

## 🎓 Conclusión

El sistema de MinWord combina:
- **Recursión** para manejar estructuras arbitrarias
- **Inmutabilidad** para un estado predecible
- **Context API** para comunicación eficiente
- **Transformaciones funcionales** para manipular el árbol

Este diseño permite crear layouts complejos mientras mantiene el código mantenible y extensible.
