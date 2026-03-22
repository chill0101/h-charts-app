# H-Charts Org Builder

Editor interactivo de organigramas empresariales. Crea, personaliza y exporta estructuras organizacionales de forma visual. Es una primera versión, el next step es implementar una estructura orientada a SaaS con base de datos, autenticación y colaboración entre usuarios. La idea de trabajar con localStorage es generar una experiencia práctica para el usuario casual, para luego ofrecer base de datos y features a los usuarios recurrentes. Logo pendiente (quedó un svg genérico mientras tanto).

## Tech Stack

- **Framework**: Next.js 16.2.1 (Turbopack) con React 19
- **Estilos**: Tailwind CSS v4
- **Lienzo Gráfico**: @xyflow/react (React Flow)
- **Estado Global**: Zustand (con persistencia en LocalStorage)
- **Formularios**: React Hook Form + Zod
- **Testing**: Vitest + Playwright

## Getting Started

```bash
# Instalar dependencias
npm install

# Desarrollo
npm run dev

# Build de producción
npm run build

# Preview
npm run start
```

## Scripts Disponibles

| Script | Descripción |
|--------|-------------|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción |
| `npm run start` | Iniciar servidor de producción |
| `npm run lint` | Linting con ESLint |
| `npm run test` | Tests con Vitest (watch mode) |
| `npm run test:run` | Tests con Vitest (single run) |
| `npm run test:e2e` | Tests E2E con Playwright |

## Features

### Editor Visual
- Lienzo interactivo con pan, zoom y fit view
- Drag & drop de nodos en el organigrama
- MiniMap para navegación rápida
- Controles de zoom integrados

### Gestión de Empleados
- Agregar, editar y eliminar empleados
- Asignación de superior (parent) por drag & drop
- Reasignación automática de subordinados al eliminar
- Prevención de dependencias cíclicas
- Búsqueda por nombre o rol
- Collapso de ramas del organigrama

### Layout y Dirección
- Orientación vertical (Top-Bottom) u horizontal (Left-Right)
- Auto-arrange para reorganizar nodos automáticamente
- Algoritmo de layout jerárquico con D3

### Personalización Visual (Style Studio)

**Nodos:**
- 5 variantes: Standard, Photo Focus, Compact Pill, Name Card, Department Block
- 3 presets: Flat, Elevated, Brutalist
- 3 niveles de densidad: Compact, Standard, Detailed
- Color de fondo y borde personalizable
- Estilos de borde: solid o dashed
- Corner radius ajustable

**Avatares:**
- Formas: circle, rounded, square
- Iniciales automáticas cuando no hay imagen

**Tipografía:**
- Escala: small, medium, large
- Colores personalizados para nombre, rol y badges

**Líneas conectoras:**
- Estilos: straight, stepped, curved
- Grosor ajustable
- Animación de flujo toggle
- Color personalizable

**Temas por Departamento:**
- Color por departamento con toggle on/off
- Presets de paleta: Ocean, Sunset, Forest, Corporate
- Asignación manual de colores por departamento

### Exportación
- **PNG**: Imagen del organigrama completo
- **PDF**: Documento con el organigrama
- **PPTX**: Presentación de PowerPoint editable con nodos agrupados
- **CSV**: Importación masiva con mapeo de columnas

### Historia y Persistencia
- Undo/Redo con atajos Ctrl+Z / Ctrl+Y
- Historial de hasta 50 estados
- Persistencia automática en LocalStorage
- Galería de templates predefinidos

## Arquitectura

```
src/
├── components/
│   ├── HChartEditor.tsx      # Editor principal
│   ├── nodes/                # Nodos del organigrama
│   ├── panels/               # Paneles (Settings, StyleStudio, EmployeeDrawer, AppHeader)
│   └── modals/               # Modales (Add/Edit Employee, CSV Mapping, Templates)
├── store/
│   ├── orgStore.ts           # Estado global con Zustand
│   └── themeConfig.ts        # Configuración de temas
└── app/
    └── api/proxy-image/       # Proxy para imágenes remotas (CORS)
```

## Deploy

Despliegue automático en Vercel conectado a GitHub con CI/CD integrado.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new)

## Learn More

- [Next.js Documentation](https://nextjs.org/docs)
- [@xyflow/react Documentation](https://reactflow.dev/docs)
- [Tailwind CSS v4](https://tailwindcss.com/docs/upgrade-guide)
- [Zustand Documentation](https://zustand.docs.pmnd.rs)
- [React Hook Form](https://react-hook-form.com/)
- [Zod Validation](https://zod.dev/)

# Pending
- Logo
- Mejora en la descarga de pptx y calidad de imagen
- Implementación de base de datos y autenticación
- Colaboración entre usuarios
- Mejorar la experiencia de estilos

Gracias por pasarte por acá!