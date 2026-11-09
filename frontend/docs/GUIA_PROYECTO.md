# Guia rapida de MarketplaceNative

## Arquitectura y composicion

La aplicacion usa una arquitectura cliente-servidor y esta construida con Expo, React Native, TypeScript y Expo Router. Actualmente solo esta implementado el cliente y se utiliza `json-server` como API local de prueba.

```text
Usuario
  |
  v
Pantallas Expo Router (`src/app`)
  |
  v
Secciones y componentes React (`src/components`)
  |
  +--> Hooks (`src/hooks`) ------+
  |                             |
  +--> Stores Zustand (`src/stores`)
  |                             |
  +--> API generica (`src/lib/api.ts`)
                                |
                                v
                     json-server + `db.json`
```

La aplicacion esta separada en estas capas:

- **Rutas y pantallas:** `src/app` contiene las rutas basadas en archivos. Cada archivo representa una pantalla y coordina sus componentes.
- **Presentacion:** `src/components/sections` contiene bloques completos por funcionalidad; `src/components/common` y `src/components/ui` contienen piezas reutilizables.
- **Logica reutilizable:** `src/hooks` encapsula filtros, peticiones y transformaciones para no repetir logica en las pantallas.
- **Estado global:** `src/stores` mantiene sesion, catalogos y filtros compartidos entre varias rutas.
- **Acceso a datos y reglas comunes:** `src/lib` contiene la funcion HTTP, constantes, logger, utilidades y token demo.
- **Validacion y tipos:** `src/schemas` define validaciones Zod y deriva tipos TypeScript para usuarios, productos, categorias, sedes e intercambios.
- **Estilos:** `src/theme` centraliza colores, tipografia, espaciado, radios y breakpoints; `src/global.css` contiene estilos globales para web.
- **Datos locales:** `db.json` simula la base de datos y `npm run server` la expone mediante `json-server` en el puerto `3001`.

El flujo normal es: una pantalla usa un hook o store, este solicita datos mediante `Api()`, la respuesta se valida o transforma y finalmente React actualiza la interfaz. En la arquitectura futura, `json-server` sera reemplazado por una API real que se comunicara con PostgreSQL, almacenamiento multimedia, autenticacion y pagos.

## 1. Que es

MarketplaceNative es una aplicacion Expo/React Native para publicar, buscar e intercambiar productos entre usuarios de una institucion. Puede ejecutarse en Android, iOS y web.

El cliente esta en desarrollo: para trabajar localmente usa `json-server` y `db.json` como API de prueba. Todavia no existe un backend productivo, OAuth real, pagos ni persistencia de chats/transacciones.

## 2. Como ejecutarlo

```bash
npm install
npm run server
npm start
```

El servidor de prueba queda en `http://localhost:3001`. En otra terminal se puede usar:

```bash
npm run web       # navegador
npm run android   # emulador Android
npm run ios       # simulador iOS
```

`src/lib/api.ts` calcula la URL correcta para cada plataforma: en Android usa `10.0.2.2` o la IP del equipo, porque `localhost` apunta al dispositivo.

## 3. Como funciona

1. `src/app/_layout.tsx` es el punto de entrada. Carga la fuente, los catalogos de categorias y sedes, y restaura la sesion guardada.
2. Expo Router convierte cada archivo de `src/app` en una ruta.
3. Las pantallas combinan componentes generales (`src/components/common`), secciones por caso de uso (`src/components/sections`) y controles reutilizables (`src/components/ui`).
4. Las llamadas HTTP pasan por `Api()` en `src/lib/api.ts` y consultan recursos de `db.json`.
5. Zustand mantiene el estado compartido:
    - `auth.store.ts`: usuario, token y sesion local.
    - `catalog.store.ts`: categorias y sedes.
    - `filter.store.ts`: texto, sede y categoria seleccionados.
6. `useMarketplace.ts` carga productos e imagenes, y filtra los productos visibles y disponibles.

## 4. Rutas principales

| Ruta                                                    | Responsabilidad                                  |
| ------------------------------------------------------- | ------------------------------------------------ |
| `/`                                                     | Landing page, buscador y acceso al marketplace.  |
| `/auth`                                                 | Redirecciona al login.                           |
| `/auth/login`                                           | Inicio de sesion.                                |
| `/auth/register`                                        | Registro.                                        |
| `/marketplace`                                          | Listado, busqueda y filtros de productos.        |
| `/product/[id]`                                         | Detalle de un producto.                          |
| `/publish`                                              | Crear o editar una publicacion; requiere sesion. |
| `/publications`                                         | Publicaciones del usuario.                       |
| `/requests`                                             | Solicitudes de intercambio del usuario.          |
| `/request/[id]`                                         | Redireccion al chat de una solicitud.            |
| `/chat`                                                 | Chat asociado a una solicitud o intercambio.     |
| `/profile`                                              | Perfil del usuario.                              |
| `/admin/users`, `/admin/locations`, `/admin/categories` | Gestion administrativa.                          |

Las rutas dinamicas reciben parametros mediante `useLocalSearchParams`, por ejemplo `/product/3` o `/chat?type=solicitud&id=1`.

## 5. Zod y los esquemas

`zod` es la libreria usada para validar datos en tiempo de ejecucion. TypeScript verifica tipos durante la compilacion, pero Zod comprueba que los datos recibidos de formularios o de la API tengan la estructura esperada.

Los esquemas se encuentran en `src/schemas`:

- `auth.schema.ts`: valida login, registro, usuarios y sesiones. Comprueba el correo institucional `@utp.edu.pe`, contrasenas, sede y rol.
- `product.schema.ts`: valida productos, estados, atributos, imagenes y el formulario de publicacion.
- `exchange.schema.ts`: valida solicitudes de intercambio y el estado de un intercambio.
- `category.schema.ts`: valida categorias y el formulario de administracion de categorias.
- `campus.scheme.ts`: valida sedes y el formulario de administracion de sedes.

`z.infer<typeof MiSchema>` genera automaticamente el tipo TypeScript a partir del esquema. Asi se obtienen tipos como `UserType`, `ProductType` y `PublicationFormType` sin duplicar definiciones.

## 6. Zustand y los stores

`zustand` es una libreria de estado global. Un store concentra datos que necesitan varias pantallas y expone funciones para actualizarlos. Los componentes acceden a una parte del store mediante hooks como `useAuthStore((state) => state.currentUser)`.

- `src/stores/auth.store.ts`: guarda `currentUser`, `token`, `isAuthenticated` e `isHydrated`. `setSession` guarda la sesion en `localStorage`, `clearSession` la elimina y `restoreSession` la recupera al iniciar la app. En este prototipo la persistencia es local.
- `src/stores/catalog.store.ts`: carga categorias y sedes en paralelo desde `/categorias` y `/sedes`. Expone los datos, `isLoading`, `error` y `loadCatalogs`.
- `src/stores/filter.store.ts`: mantiene el texto de busqueda, la sede seleccionada y la categoria seleccionada. `setFilters` actualiza parcialmente los filtros y `clearFilters` los devuelve a sus valores iniciales.

Los stores no reemplazan a la API: conservan el estado del cliente y coordinan la informacion que muestran las pantallas.

## 7. Archivos de `src/lib`

La carpeta `src/lib` contiene utilidades compartidas que no pertenecen a una pantalla concreta:

- `api.ts`: define `API_URL` y la funcion generica `Api<T>`. Resuelve la direccion del servidor segun web, Android, iOS o dispositivo fisico; hace el `fetch`, comprueba `response.ok` y devuelve el JSON tipado.
- `constants.ts`: centraliza valores fijos del dominio, como filtros por defecto, estados de solicitudes, estados de intercambios, estados de productos y roles.
- `jwt.ts`: crea y revisa un token con forma de JWT para el modo demo. `createDemoToken` incluye usuario, correo, rol y expiracion de una hora; `isDemoTokenExpired` comprueba la expiracion. No es un token firmado y no debe usarse como seguridad real.
- `logger.ts`: unifica los mensajes de consola con los metodos `info`, `warn` y `error`, todos con el prefijo `[INTIDO]`.
- `utils.ts`: contiene utilidades pequenas. `getFieldErrors` transforma errores de validacion con varios mensajes por campo en un solo mensaje para mostrarlo en formularios.

## 8. Hooks personalizados

Los hooks encapsulan logica reutilizable de React para que las pantallas no tengan que implementar directamente las peticiones y transformaciones.

- `src/hooks/useMarketplace.ts`: obtiene productos e imagenes desde `/productos` y `/productosImagenes`. Lee los filtros de `useFilterStore`, conserva `products`, `isLoading` y `error`, descarta productos no visibles o no disponibles, aplica busqueda por titulo o descripcion, filtra por sede y categoria, y asocia las imagenes ordenadas a cada producto. La pantalla llama a `loadProducts` para iniciar la carga.
- `src/hooks/useFilters.ts`: adapta el estado tecnico de `useFilterStore` a los controles visuales. Filtra solo sedes y categorias activas, genera las opciones de los selectores, traduce nombres seleccionados a IDs y expone `setSearch`, `setCampus`, `setCategory` y `clearFilters`.
