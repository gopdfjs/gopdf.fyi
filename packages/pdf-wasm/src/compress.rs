use flate2::{write::ZlibEncoder, Compression};
use std::io::Write;

/// Compression preset → flate2 level mapping.
fn compression_level(level: &str) -> Compression {
    match level {
        "extreme" => Compression::best(),
        "low" => Compression::fast(),
        _ => Compression::default(), // "recommended"
    }
}

/// Re-compress all FlateDecode streams found in the raw PDF bytes.
///
/// Strategy:
///   1. Scan for FlateDecode stream markers in the raw bytes.
///   2. Inflate each stream back to raw bytes.
///   3. Re-deflate at the target compression level.
///   4. Splice the re-compressed stream back into the output buffer.
///
/// This is a byte-level operation — it does not parse the full PDF object graph,
/// which keeps the implementation simple and allocation-predictable.
pub fn compress_pdf(bytes: &[u8], level: &str) -> Result<Vec<u8>, String> {
    let compression = compression_level(level);
    let mut output = bytes.to_vec();

    // Locate every "stream\r\n" or "stream\n" marker and its matching "endstream".
    // Walk through the bytes finding stream boundaries and re-compress them.
    let mut i = 0;
    let mut result: Vec<u8> = Vec::with_capacity(bytes.len());

    while i < bytes.len() {
        // Look for the byte sequence b"stream\n" or b"stream\r\n"
        if let Some(stream_start) = find_stream_start(&output, i) {
            // Copy everything up to and including "stream\n"
            let header_end = stream_start.end;
            result.extend_from_slice(&output[i..header_end]);

            // Find the matching "endstream"
            let rest = &output[header_end..];
            if let Some(end_offset) = find_bytes(rest, b"endstream") {
                let raw_stream = &rest[..end_offset];

                // Attempt to inflate (it may already be deflated)
                match inflate_stream(raw_stream) {
                    Ok(inflated) => {
                        // Re-deflate at target level
                        let recompressed = deflate_stream(&inflated, compression)?;
                        result.extend_from_slice(&recompressed);
                    }
                    Err(_) => {
                        // Not a deflated stream (e.g. raw image data) — pass through unchanged
                        result.extend_from_slice(raw_stream);
                    }
                }

                i = header_end + end_offset;
            } else {
                // No endstream found — copy remainder as-is
                result.extend_from_slice(&output[i..]);
                return Ok(result);
            }
        } else {
            // No more streams — copy remainder
            result.extend_from_slice(&output[i..]);
            break;
        }
    }

    // Rebuild xref offsets is skipped here — pdf-lib on the JS side will do a
    // clean save after receiving the re-compressed bytes, which rebuilds xref.
    // (See worker.ts: the result is passed through pdf-lib.PDFDocument.load → save)
    output = result;
    Ok(output)
}

// ── Helpers ───────────────────────────────────────────────────────────────────

struct StreamBounds {
    /// Byte offset of the first byte AFTER the "stream\n" or "stream\r\n" marker.
    end: usize,
}

fn find_stream_start(bytes: &[u8], from: usize) -> Option<StreamBounds> {
    let marker_lf = b"stream\n";
    let marker_crlf = b"stream\r\n";

    let slice = &bytes[from..];

    // Check CRLF first (longer match)
    if let Some(pos) = find_bytes(slice, marker_crlf) {
        return Some(StreamBounds {
            end: from + pos + marker_crlf.len(),
        });
    }
    if let Some(pos) = find_bytes(slice, marker_lf) {
        return Some(StreamBounds {
            end: from + pos + marker_lf.len(),
        });
    }
    None
}

fn find_bytes(haystack: &[u8], needle: &[u8]) -> Option<usize> {
    if needle.is_empty() || haystack.len() < needle.len() {
        return None;
    }
    haystack
        .windows(needle.len())
        .position(|w| w == needle)
}

fn inflate_stream(data: &[u8]) -> Result<Vec<u8>, String> {
    use flate2::read::ZlibDecoder;
    use std::io::Read;

    let mut decoder = ZlibDecoder::new(data);
    let mut out = Vec::new();
    decoder
        .read_to_end(&mut out)
        .map_err(|e| format!("inflate error: {e}"))?;
    Ok(out)
}

fn deflate_stream(data: &[u8], level: Compression) -> Result<Vec<u8>, String> {
    let mut encoder = ZlibEncoder::new(Vec::new(), level);
    encoder
        .write_all(data)
        .map_err(|e| format!("deflate write error: {e}"))?;
    encoder
        .finish()
        .map_err(|e| format!("deflate finish error: {e}"))
}
