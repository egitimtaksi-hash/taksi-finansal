const SHEET_NAME = 'logs';
const HEADERS = [
  'date',
  'driver',
  'startKm',
  'endKm',
  'revenue',
  'fuel',
  'expense',
  'note'
];

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }

  const currentHeaders = sheet.getRange(1, 1, 1, HEADERS.length).getValues()[0];
  const missingHeaders = HEADERS.some((header, index) => currentHeaders[index] !== header);

  if (missingHeaders) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
  }

  return sheet;
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function parsePayload_(rawPayload) {
  if (!rawPayload) return {};

  try {
    return JSON.parse(rawPayload);
  } catch (e) {
    return {};
  }
}

function doGet() {
  const sheet = getSheet_();
  const lastRow = sheet.getLastRow();

  if (lastRow <= 1) {
    return jsonResponse_({ success: true, logs: [] });
  }

  const values = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
  const logs = values.map((row, idx) => {
    const record = {
      rowNumber: idx + 2
    };

    HEADERS.forEach((key, keyIndex) => {
      const val = row[keyIndex];
      if (key === 'date') {
        if (val instanceof Date && !isNaN(val)) {
          const y = val.getFullYear();
          const m = String(val.getMonth() + 1).padStart(2, '0');
          const d = String(val.getDate()).padStart(2, '0');
          record[key] = `${y}-${m}-${d}`;
        } else {
          const s = String(val ?? '');
          // Sheets bazen "Thu Apr 23 2026..." formatında döner, ISO'ya çevir
          const parsed = new Date(s);
          if (!isNaN(parsed)) {
            const y = parsed.getFullYear();
            const mo = String(parsed.getMonth() + 1).padStart(2, '0');
            const d = String(parsed.getDate()).padStart(2, '0');
            record[key] = `${y}-${mo}-${d}`;
          } else {
            record[key] = s;
          }
        }
      } else {
        record[key] = String(val ?? '');
      }
    });

    return record;
  });

  return jsonResponse_({ success: true, logs });
}

function doPost(e) {
  const sheet = getSheet_();
  const action = e.parameter.action;
  const payload = parsePayload_(e.parameter.payload);

  if (action === 'add') {
    const record = payload.record || {};
    const row = HEADERS.map((key) => String(record[key] ?? ''));
    sheet.appendRow(row);
    return jsonResponse_({ success: true });
  }

  if (action === 'update') {
    const rowNumber = Number(payload.rowNumber);
    if (!rowNumber || rowNumber < 2 || rowNumber > sheet.getLastRow()) {
      return jsonResponse_({ success: false, error: 'Gecersiz satir numarasi.' });
    }

    const record = payload.record || {};
    const row = HEADERS.map((key) => String(record[key] ?? ''));
    sheet.getRange(rowNumber, 1, 1, HEADERS.length).setValues([row]);

    return jsonResponse_({ success: true });
  }

  if (action === 'delete') {
    const rowNumber = Number(payload.rowNumber);
    if (!rowNumber || rowNumber < 2 || rowNumber > sheet.getLastRow()) {
      return jsonResponse_({ success: false, error: 'Gecersiz satir numarasi.' });
    }

    sheet.deleteRow(rowNumber);
    return jsonResponse_({ success: true });
  }

  return jsonResponse_({ success: false, error: 'Gecersiz action.' });
}
