/* ==========================================================================
   SCN FILE VALIDATION / PARSE HELPERS
   ========================================================================== */

import { validateScnStructure } from './scnExport.js';

export class FileParser {
  /**
   * Lightweight header + structure validation for X32 .scn text.
   */
  static validateAndParseSCN(text) {
    try {
      if (!text || typeof text !== 'string') {
        return { ok: false, error: 'Invalid file format: Empty or binary content.', errors: ['Empty or binary content'] };
      }

      const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0);
      if (lines.length === 0) {
        return { ok: false, error: 'File is empty.', errors: ['File is empty'] };
      }

      const firstLine = lines[0];
      const validHeaders = ['#2.7#', '#2.1#', '#2.0#', '#1.0#'];
      const hasHeader = validHeaders.some((h) => firstLine.startsWith(h));

      if (!hasHeader && !firstLine.startsWith('/')) {
        return {
          ok: false,
          error: 'Invalid X32 scene header. Missing #2.7# or #2.1# declaration.',
          errors: ['Invalid X32 scene header']
        };
      }

      const structure = validateScnStructure(text);
      if (!structure.ok) {
        return {
          ok: false,
          error: structure.errors.join('; '),
          errors: structure.errors,
          header: firstLine,
          lineCount: lines.length,
          lines
        };
      }

      return {
        ok: true,
        header: firstLine,
        lineCount: lines.length,
        lines,
        errors: []
      };
    } catch (e) {
      return { ok: false, error: `File Parsing Crash Prevented: ${e.message}`, errors: [e.message] };
    }
  }

  static validateScnStructure(text) {
    return validateScnStructure(text);
  }
}
