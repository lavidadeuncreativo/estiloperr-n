/**
 * Estilo Perrón ↔ Google Sheets
 * Pega este código en Extensiones → Apps Script de tu Sheet y corre "configurar".
 *
 * - La pestaña "Inventario" se llena con la tienda cada 5 minutos.
 *   Si cambias Precio, Stock o "Se ve en tienda", el cambio se manda a la tienda al momento.
 * - La pestaña "Pedidos" es solo para consultar.
 */

var URL_TIENDA = 'https://www.estiloperron.com/api/sheets';
var INV = 'Inventario';
var PED = 'Pedidos';
var HEAD_INV = ['Producto', 'Color', 'Talla', 'SKU', 'Precio', 'Stock', 'Se ve en tienda', 'id'];
var COL = { precio: 5, stock: 6, visible: 7, id: 8 };
var HEAD_PED = ['Folio', 'Fecha', 'Estado', 'Cliente', 'Teléfono', 'Lugar', 'Prendas', 'Total', 'Paquetería', 'Guía'];

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Estilo Perrón')
    .addItem('Traer datos de la tienda', 'traerDeLaTienda')
    .addItem('Configurar conexión', 'configurar')
    .addToUi();
}

function configurar() {
  var ui = SpreadsheetApp.getUi();
  var r = ui.prompt('Conectar con la tienda', 'Pega la llave SHEETS_TOKEN (la misma que pusiste en Vercel):', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  var token = r.getResponseText().trim();
  if (token.length < 32) {
    ui.alert('Esa llave es muy corta. Debe tener al menos 32 caracteres.');
    return;
  }
  PropertiesService.getScriptProperties().setProperty('TOKEN', token);

  var ss = SpreadsheetApp.getActive();
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('alEditar').forSpreadsheet(ss).onEdit().create();
  ScriptApp.newTrigger('traerDeLaTienda').timeBased().everyMinutes(5).create();

  traerDeLaTienda();
  ui.alert('Listo. El Sheet se actualiza cada 5 minutos y tus cambios de precio, stock y visibilidad se mandan a la tienda.');
}

function llamar_(metodo, cuerpo) {
  var token = PropertiesService.getScriptProperties().getProperty('TOKEN');
  if (!token) throw new Error('Falta configurar la conexión (menú Estilo Perrón → Configurar conexión).');
  var opt = { method: metodo, muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + token } };
  if (cuerpo) {
    opt.contentType = 'application/json';
    opt.payload = JSON.stringify(cuerpo);
  }
  var res = UrlFetchApp.fetch(URL_TIENDA, opt);
  var code = res.getResponseCode();
  if (code === 404) throw new Error('La tienda no reconoció la llave. Revisa SHEETS_TOKEN.');
  if (code >= 300) throw new Error('La tienda respondió con error ' + code + ': ' + res.getContentText().slice(0, 200));
  return JSON.parse(res.getContentText());
}

function hoja_(nombre, encabezados) {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(nombre) || ss.insertSheet(nombre);
  sh.getRange(1, 1, 1, encabezados.length).setValues([encabezados]).setFontWeight('bold');
  sh.setFrozenRows(1);
  return sh;
}

function traerDeLaTienda() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return;
  try {
    var data = llamar_('get');

    var inv = hoja_(INV, HEAD_INV);
    var filas = data.inventory.map(function (r) {
      return [r.product, r.color, r.size, r.sku, r.price, r.stock, r.visible, r.variantId];
    });
    var viejas = inv.getLastRow() - 1;
    if (viejas > 0) inv.getRange(2, 1, viejas, HEAD_INV.length).clearContent().clearNote();
    if (filas.length) {
      inv.getRange(2, 1, filas.length, HEAD_INV.length).setValues(filas);
      inv.getRange(2, COL.precio, filas.length, 1).setNumberFormat('"$"#,##0.00');
      inv.getRange(2, COL.precio, filas.length, 3).setBackground('#fff7d6');
      inv.getRange(2, 1, filas.length, 4).setBackground('#f3f3f3');
      inv.getRange(2, COL.visible, filas.length, 1).setDataValidation(
        SpreadsheetApp.newDataValidation().requireValueInList(['Sí', 'No', 'Borrador'], true).build()
      );
    }
    inv.hideColumns(COL.id);
    inv.getRange(1, COL.precio, 1, 3).setNote('Puedes editar estas columnas. El cambio se manda a la tienda.');

    var ped = hoja_(PED, HEAD_PED);
    var pf = data.orders.map(function (o) {
      return [o.number, new Date(o.date), o.status, o.customer, o.phone, o.place, o.items, o.total, o.carrier, o.tracking];
    });
    var vp = ped.getLastRow() - 1;
    if (vp > 0) ped.getRange(2, 1, vp, HEAD_PED.length).clearContent();
    if (pf.length) {
      ped.getRange(2, 1, pf.length, HEAD_PED.length).setValues(pf);
      ped.getRange(2, 2, pf.length, 1).setNumberFormat('dd/mm/yyyy hh:mm');
      ped.getRange(2, 8, pf.length, 1).setNumberFormat('"$"#,##0.00');
    }

    SpreadsheetApp.getActive().setSpreadsheetTimeZone('America/Mexico_City');
    inv.getRange(1, HEAD_INV.length + 2).setValue('Actualizado: ' + Utilities.formatDate(new Date(), 'America/Mexico_City', 'dd/MM HH:mm'));
  } finally {
    lock.releaseLock();
  }
}

function alEditar(e) {
  var sh = e.range.getSheet();
  if (sh.getName() !== INV) return;
  var r0 = e.range.getRow(), c0 = e.range.getColumn();
  var nR = e.range.getNumRows(), nC = e.range.getNumColumns();
  if (r0 + nR - 1 < 2 || c0 > COL.visible || c0 + nC - 1 < COL.precio) return;

  var desde = Math.max(r0, 2);
  var filas = sh.getRange(desde, 1, r0 + nR - desde, HEAD_INV.length).getValues();
  var cambios = [];
  filas.forEach(function (f, i) {
    var id = f[COL.id - 1];
    if (!id) return;
    var c = { variantId: id };
    var precio = Number(f[COL.precio - 1]);
    var stock = Number(f[COL.stock - 1]);
    if (!isNaN(precio) && precio >= 0) c.price = precio;
    if (!isNaN(stock) && stock >= 0 && Math.floor(stock) === stock) c.stock = stock;
    var vis = String(f[COL.visible - 1]).trim();
    if (['Sí', 'Si', 'No', 'Borrador'].indexOf(vis) >= 0) c.visible = vis;
    cambios.push({ fila: desde + i, cambio: c });
  });
  if (!cambios.length) return;

  try {
    var res = llamar_('post', { changes: cambios.map(function (x) { return x.cambio; }) });
    res.results.forEach(function (r, i) {
      var celda = sh.getRange(cambios[i].fila, COL.precio, 1, 3);
      celda.setNote(r.ok ? null : 'No se guardó: ' + (r.error || 'error'));
      if (!r.ok) celda.setBackground('#fde2e2');
    });
  } catch (err) {
    e.range.setNote('No se guardó en la tienda: ' + err.message);
  }
}
