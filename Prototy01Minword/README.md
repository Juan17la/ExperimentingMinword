# MinWord - Editor de Layout Flexible

Un editor de documentos con sistema de layout flexible construido con React, TypeScript y Vite. Permite crear documentos complejos mediante un árbol jerárquico de secciones con soporte para drag & drop.

![MinWord Editor](https://img.shields.io/badge/React-18-blue) ![TypeScript](https://img.shields.io/badge/TypeScript-5-blue) ![Vite](https://img.shields.io/badge/Vite-6-purple)

## ✨ Características

- 🎯 **Secciones Flex**: Organización automática de contenido en filas/columnas
- 🎨 **Secciones Free**: Posicionamiento absoluto con control de capas (z-index)
- 🔄 **Drag & Drop**: Reordena secciones completas o elementos individuales
- 🌲 **Layout Jerárquico**: Sistema de grupos que permite layouts complejos
- 📝 **Edición en Vivo**: Modifica texto, estilos y posiciones en tiempo real
- 🔍 **Inspector JSON**: Visualiza la estructura del documento

## 🚀 Inicio Rápido

### Instalación

```bash
# Instalar dependencias
npm install

# Iniciar servidor de desarrollo
npm run dev

# Compilar para producción
npm run build
```

### Uso Básico

1. **Agregar Secciones**: Usa los botones `+ Flex Section` o `+ Free Section` en la barra de herramientas
2. **Seleccionar Sección**: Haz clic en una sección para seleccionarla
3. **Mover Secciones**: Arrastra el handle `⠿` de una sección seleccionada
4. **Agregar Contenido**: Selecciona una sección y usa `+ Text` para agregar elementos
5. **Editar Texto**: Haz doble clic en cualquier texto para editarlo

## 📚 Documentación

### 📖 [Arquitectura Completa](ARCHITECTURE.md)

Lee el documento de arquitectura para entender en profundidad:
- 🏗️ Sistema de Layout y Grupos
- 📦 Sistema de Secciones (Flex vs Free)
- 🎮 Sistema de Drag & Drop
- 🔄 Flujo de Datos y Estado
- 🔑 Patrones de Diseño utilizados

## 🎨 Tipos de Secciones

### Sección Flex

Organiza elementos automáticamente usando flexbox:
- Los elementos se apilan verticalmente por defecto
- Arrastrar horizontalmente crea grupos en fila
- Perfecto para contenido estructurado (párrafos, listas, etc.)

```
┌─────────────────────┐
│ Título              │
│ ┌────────┬────────┐ │
│ │ Img    │ Texto  │ │ ← Grupo horizontal
│ └────────┴────────┘ │
│ Más contenido       │
└─────────────────────┘
```

### Sección Free

Posiciona elementos con coordenadas absolutas:
- Arrastra elementos a cualquier posición
- Control manual de capas con botones ▲▼
- Ideal para diseños personalizados

```
┌─────────────────────┐
│  ┌──────┐           │
│  │ A    │  ┌──────┐ │ ← Posiciones libres
│  └──────┘  │  B   │ │
│            └──────┘ │
└─────────────────────┘
```

## 🏗️ Estructura del Proyecto

```
src/
├── App.tsx                 # Componente principal y estado central
├── types.ts                # Definiciones de tipos TypeScript
├── components/
│   ├── layout/
│   │   ├── LayoutRenderer.tsx    # Renderizado recursivo del árbol
│   │   └── SectionWrapper.tsx    # Wrapper con drag & drop
│   ├── sections/
│   │   ├── FlexSection.tsx       # Sección con layout automático
│   │   └── FreeSection.tsx       # Sección con posición absoluta
│   └── elements/
│       └── TextElement.tsx       # Elemento de texto editable
├── context/
│   └── DragContext.tsx     # Estado global de drag & drop
└── logic/
    └── layoutHelpers.ts    # Funciones puras de transformación
```

## 🔧 Tecnologías

- **React 18**: UI framework
- **TypeScript 5**: Type safety
- **Vite 6**: Build tool y dev server
- **Context API**: Manejo de estado compartido
- **Pointer Events**: Drag & drop nativo (sin librerías)

## 🎯 Conceptos Técnicos Clave

### 1. Árbol de Layout

El documento se representa como un árbol jerárquico:

```typescript
GroupColumn (root)
├── SectionFlex #1
├── GroupRow
│   ├── SectionFlex #2
│   └── SectionFlex #3
└── SectionFree #4
```

### 2. Transformaciones Inmutables

Todas las operaciones retornan nuevos árboles sin modificar el original:

```typescript
const newTree = moveSection(oldTree, dragId, targetId, "left");
// oldTree no se modifica
```

### 3. Drag & Drop en Dos Niveles

- **Nivel Sección**: Reorganiza la estructura del documento
- **Nivel Elemento**: Reordena contenido dentro de secciones flex

## 🧩 Patrones de Diseño

- **Composite Pattern**: Para el árbol de layout
- **Context Pattern**: Para compartir estado de drag
- **Pure Functions**: Todas las transformaciones son puras
- **Recursive Rendering**: Para árboles de profundidad arbitraria

## 📝 Scripts

```bash
npm run dev          # Servidor de desarrollo
npm run build        # Compilar para producción
npm run preview      # Vista previa de producción
npm run lint         # Linter ESLint
```

## 🤝 Contribuir

Las contribuciones son bienvenidas. Por favor:

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📄 Licencia

Este proyecto es de código abierto y está disponible bajo la licencia MIT.

## 🙏 Agradecimientos

- Construido con [Vite](https://vitejs.dev/)
- Powered by [React](https://react.dev/)
- Tipado con [TypeScript](https://www.typescriptlang.org/)

---

**[Ver Arquitectura Completa →](ARCHITECTURE.md)**
