# Conectar la tienda con Google Sheets

Funciona en los dos sentidos:

- La tienda llena tu Sheet cada 5 minutos: pestaña **Inventario** (una fila por color y talla) y pestaña **Pedidos**.
- En **Inventario** puedes cambiar **Precio**, **Stock** y **Se ve en tienda** (Sí / No / Borrador). El cambio se guarda en la tienda en cuanto sales de la celda.
- Las columnas grises y la pestaña Pedidos son solo para consultar: lo que cambies ahí se reemplaza en la siguiente actualización.
- "Se ve en tienda" aplica a todo el producto, no solo a esa talla.

## Instalar (una sola vez)

1. **Crea una llave.** Una contraseña larga y al azar de al menos 32 caracteres. Por ejemplo, en la terminal: `openssl rand -hex 32`.
2. **Ponla en Vercel.** Proyecto estiloperr-n → Settings → Environment Variables → `SHEETS_TOKEN`, tipo Secret, en Production. Luego haz Redeploy.
3. **Crea un Google Sheet nuevo.** Ve a Extensiones → Apps Script, borra lo que haya y pega todo el contenido de `Codigo.gs`. Guarda.
4. **Recarga el Sheet.** Aparece el menú **Estilo Perrón**. Elige **Configurar conexión** y pega la misma llave. Google te pide permiso la primera vez: acéptalo.

Listo. Para traer datos al momento usa **Estilo Perrón → Traer datos de la tienda**.

## Seguridad

- Sin la llave, la dirección `/api/sheets` responde como si no existiera.
- La llave vive en Vercel y en las propiedades del script, nunca en el Sheet ni en este repo.
- Si la llave se filtra, cámbiala en Vercel y vuelve a correr **Configurar conexión**.
- Quien tenga acceso de edición al Sheet puede cambiar precios y stock de la tienda. Compártelo solo con quien deba.
