/* ==========================================================================
   AGENT 4: CRASH-PROOF ASYNCHRONOUS FILE PARSER
   ========================================================================== */

export class FileParser {
  static validateAndParseSCN(text) {
    try {
      if (!text || typeof text !== 'string') {
        return { ok: false, error: 'Invalid file format: Empty or binary content.' };
      }

      const lines = text.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
      if (lines.length === 0) {
        return { ok: false, error: 'File is empty.' };
      }

      const firstLine = lines[0];
      const validHeaders = ['#2.7#', '#2.1#', '#2.0#', '#1.0#'];
      const hasHeader = validHeaders.some(h => firstLine.startsWith(h));

      if (!hasHeader && !firstLine.startsWith('/')) {
        return { ok: false, error: 'Invalid X32 scene header. Missing #2.7# or #2.1# declaration.' };
      }

      return {
        ok: true,
        header: firstLine,
        lineCount: lines.length,
        lines
      };
    } catch (e) {
      return { ok: false, error: `File Parsing Crash Prevented: ${e.message}` };
    }
  }
}
