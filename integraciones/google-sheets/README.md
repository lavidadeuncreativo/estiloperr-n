# Google Sheets

La conexión se hace desde el panel: **Panel → Google Sheets → Conectar mi Google Sheet**.

El panel crea una llave nueva (en Supabase solo se guarda su hash) y muestra el código de Apps Script ya listo para pegar, con pasos guiados. El código vive en `src/lib/panel/sheets-script.ts`.

- `/api/sheets` (GET) llena las pestañas Inventario y Pedidos.
- `/api/sheets` (POST) recibe los cambios de Precio, Stock y Se ve en tienda.
- Sin una llave válida responde 404. "Crear código nuevo" invalida la llave anterior, y "Desconectar" la borra.
- Opcional: `SHEETS_TOKEN` en Vercel (32 caracteres o más) también sirve como llave.
