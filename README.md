# Demos para pequeños negocios

Tres demos funcionales de webs para negocios de barrio. Los negocios y los datos de ejemplo son ficticios.

| Demo | Negocio ficticio | Qué resuelve |
|---|---|---|
| `#reservas` | Taberna La Esquina | Reservas por día, hora y personas con aforo por franja, revisión antes de confirmar, código para consultar o cancelar y vista del local con la ocupación. |
| `#presupuesto` | Pinturas Alba | Precio en vivo por m² según trabajo y estado de la pared, con mínimo, IVA y desglose. Al enviar se guarda una instantánea del cálculo que no cambia aunque cambien las tarifas. |
| `#espera` | Taller Barro | Lista de espera con cupos por grupo, lugar en la fila visible, cambio de grupo como una sola operación (si no hay hueco, conservas tu plaza) y vista del taller con estados. |

Hecho con React, TypeScript, Tailwind CSS y Vite. Sin backend: los datos se guardan en el navegador (localStorage).

## Cómo correrlo

```bash
npm install
npm run dev      # abre http://localhost:5173
npm test         # tests de la lógica (Vitest)
npm run build    # genera la carpeta dist/ para publicar
```

## Cómo está organizado

```
src/
  lib/store.ts                 almacén en localStorage (una clave por demo, respaldo y recuperación)
  ui.tsx                       barra de demo, campos, avisos
  demos/reservas/logic.ts      reglas de aforo, validación y códigos
  demos/presupuesto/logic.ts   tarifas de ejemplo y cálculo del importe
  demos/espera/logic.ts        filas, cupos, estados y cambio de grupo
  demos/logic.test.ts          tests de las tres demos
```

Las reglas viven en funciones puras (`logic.ts`) y las pantallas solo las llaman. Así se prueban sin navegador y se podrían mover a un servidor sin reescribirlas.

## Cómo se guardan los datos

- Cada demo guarda todo su estado en **una sola clave** de localStorage (`demo.reservas.v1`, `demo.presupuesto.v1`, `demo.espera.v1`).
- Cada operación lee el estado guardado, lo valida otra vez y lo escribe de una vez. Si algo falla o la regla lo rechaza, no cambia nada.
- Antes de escribir se guarda la versión anterior en `<clave>.respaldo`. Si la clave principal se corrompe, se restaura sola al cargar.
- Cada envío lleva un identificador de operación: un doble clic o un reintento no duplica la reserva o la solicitud.

## Probar la demo

En la barra superior de cada demo:

- **Cargar ejemplo**: rellena con datos ficticios.
- **Borrar todo**: vacía la demo (pide confirmación).
- **Simular fallo al guardar**: hace que el guardado falle para ver el aviso y comprobar que no se pierde lo escrito.

## Cambiar precios, horarios y grupos

- Reservas: `CONFIG` en `src/demos/reservas/logic.ts` (aforo, franjas, días cerrados).
- Presupuesto: `TARIFAS` en `src/demos/presupuesto/logic.ts` (precios por m² en céntimos, recargos, mínimo, IVA).
- Lista de espera: `TALLER` en `src/demos/espera/logic.ts` (grupos, horarios y cupos).

## Publicar

`npm run build` genera `dist/`, que se puede subir tal cual a Netlify, Vercel o GitHub Pages (la configuración usa rutas relativas).
