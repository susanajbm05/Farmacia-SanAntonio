# San Antonio, venta de medicamentos (MERN)

Sistema administrativo para la farmacia: inventario, ventas, clientes con crédito, panel de
resultados y un catálogo público de solo lectura para clientes.

```
farmacia/
├── server/   API (Node + Express + MongoDB)   -> http://localhost:5000
└── client/   Interfaz (React + Vite)          -> http://localhost:5173
```

## Puesta en marcha (dos terminales)

**Terminal 1: backend**
```bash
cd server
npm install
cp .env.example .env      # edita MONGO_URI y JWT_SECRET
npm run dev
```

**Terminal 2: frontend**
```bash
cd client
npm install
npm run dev
```

Abre http://localhost:5173

- `/` catálogo público (precios y disponibilidad, sin cantidades exactas)
- `/admin` entrada del personal. Admin inicial: `admin@farmacia.com` / `Admin1234` (cámbialo en `.env` antes del seed)

## Qué incluye

| Sección | Qué hace | Acceso |
|---|---|---|
| Inicio | Menú con accesos y datos del día (ventas de hoy, stock bajo, por cobrar) | todos |
| Panel | Ventas por período, gráfico por día, más y menos vendidos, por cobrar, inventario | admin |
| Productos | Alta, edición (con foto y descripción opcionales) y desactivación; filtros de stock bajo y por vencer; orden por columna | ver: todos; editar: admin |
| Ventas | Historial filtrable por cliente y fecha; botón "Nueva venta" (modal con buscador, cantidades, contado con nombre del cliente y cambio, o crédito) y anulación | vender: todos; anular: admin |
| Clientes | Límite de crédito, deuda, abonos e historial | ver y abonar: todos; crear/editar: admin |
| Catálogo público | Tarjetas con foto, etiqueta Disponible / Pocas unidades / Agotado, búsqueda en vivo, filtros y vista de detalle | público |



## Reglas de negocio
- El precio de cada venta lo toma el servidor de la base de datos, nunca el navegador.
- Una venta se rechaza si no alcanza el stock o si supera el límite de crédito; en ese caso todo queda como estaba.
- El saldo de un cliente solo cambia con ventas a crédito, abonos y anulaciones.
- Un abono no puede superar la deuda actual.
- Anular una venta devuelve el stock y, si fue a crédito, descuenta esa deuda (sin bajar de cero).
- Productos y ventas no se borran: se desactivan o se anulan, para conservar el historial.

