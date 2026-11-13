import qrcode from './qrcode-raw.mjs';

/**
 * Generates an SVG string for a given text (e.g. deposit address)
 * @param {string} text - text or address to encode
 * @param {number} cellSize - size of each module in pixels
 * @param {number} margin - margin around the code in module units
 * @returns {string} SVG markup string
 */
export function generateQrSvg(text, cellSize = 6, margin = 2) {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  return qr.createSvgTag({ cellSize, margin, scalable: true });
}

/**
 * Returns a 2D boolean array of modules for custom SVG rendering
 * @param {string} text 
 * @returns {{ count: number, modules: boolean[][] }}
 */
export function getQrModules(text) {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const count = qr.getModuleCount();
  const modules = [];
  for (let r = 0; r < count; r++) {
    const row = [];
    for (let c = 0; c < count; c++) {
      row.push(qr.isDark(r, c));
    }
    modules.push(row);
  }
  return { count, modules };
}

