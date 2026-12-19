# SPDX-License-Identifier: AGPL-3.0-only
"""
Reads one PDF (bytes on stdin) and writes its pages as JSON on stdout. Run by server.py in a process of its
own, with limits on time and memory: a PDF is somebody else's file, and a broken or hostile one must not
take the OCR service down. Opens nothing but the bytes it is given, and stores nothing.

  {"pages": [{"text": "..."} | {"image": "<base64 jpeg>"}, ...], "pictures": bool, "forms": bool, "hidden": bool}

MarkItDown (Microsoft, MIT) reads each page that has text, tables included. A page whose words are in a
picture is a scan: it comes back as a picture for the OCR. "pictures" says a text page also shows pictures, "forms" that
the file has fill-in fields; neither is in the text. "hidden" says text that nobody reading the page can see was
left out: white on white, under a box or a picture, off the page, or too small. It may be an instruction meant
for an AI, or something its author thought was blacked out.
"""
import base64, ctypes, io, json, math, os, re, sys

MAX_PAGES = int(os.environ.get("OCR_PDF_PAGES", 100))
MAX_SCANS = int(os.environ.get("OCR_PDF_SCANS", 6))  # each takes 5 to 9 seconds on a small server
LONG_SIDE = 2200  # pixels of a scanned page's longer side: small print stays readable

try:
    import resource  # not on Windows, where only tests run this
    memory = int(os.environ.get("OCR_PDF_MEMORY_MB", 1024)) * 1024 * 1024
    resource.setrlimit(resource.RLIMIT_AS, (memory, memory))
except ImportError:
    pass

import numpy as np
import pypdfium2 as pdfium
import pypdfium2.raw as pdfium_c
from markitdown import StreamInfo
from markitdown.converters import PdfConverter


def stop(reason, error):
    json.dump({"reason": reason, "error": error}, sys.stdout)
    sys.exit(0)


def picture_share(page):
    """How much of the page its largest picture covers"""
    w, h = page.get_size()
    best = 0.0
    for o in page.get_objects(filter=[pdfium_c.FPDF_PAGEOBJ_IMAGE], max_depth=4):
        l, b, r, t = o.get_bounds()
        best = max(best, max(0, min(r, w) - max(l, 0)) * max(0, min(t, h) - max(b, 0)) / max(1, w * h))
    return best


def picture(page):
    w, h = page.get_size()
    shot = page.render(scale=min(200 / 72, LONG_SIDE / max(1, w, h))).to_pil().convert("RGB")
    buf = io.BytesIO()
    shot.save(buf, "JPEG", quality=92)
    return base64.b64encode(buf.getvalue()).decode()


SCALE = 1.5  # pixels per point when looking for hidden text
CHANGED = 24  # of 256 shades of grey: fainter than this, nobody reads it
TINY = 2  # points


def hidden_text(page, share):
    """The text objects of a page that nobody can see, and whether others are partly covered. The page is drawn with and without its text: text that
    changes nothing is hidden, whatever the trick.
    ponytail: the words a scanner program puts behind its picture are kept where the picture has ink, right or
    wrong; compare them with an OCR reading if that is ever abused"""
    raw = pdfium_c
    texts = []
    for o in page.get_objects(filter=[raw.FPDF_PAGEOBJ_TEXT], max_depth=15):
        mode = raw.FPDFTextObj_GetTextRenderMode(o)
        texts.append((o, mode))
    if not texts:
        return [], False
    turn = page.get_rotation()
    page.set_rotation(0)
    left, bottom, right, top = page.get_bbox()
    draw = lambda: page.render(scale=SCALE, grayscale=True).to_numpy().reshape(round_up(top - bottom), round_up(right - left), -1)[:, :, 0].astype(np.int16)
    seen = draw()
    for o, _ in texts:
        raw.FPDFTextObj_SetTextRenderMode(o, raw.FPDF_TEXTRENDERMODE_INVISIBLE)
    under = draw()
    for o, mode in texts:
        raw.FPDFTextObj_SetTextRenderMode(o, mode)
    page.set_rotation(turn)
    change = np.abs(seen - under)
    words = page.get_textpage()
    out = []
    for o, _ in texts:
        n = raw.FPDFTextObj_GetText(o, words, None, 0)
        buf = (raw.FPDF_WCHAR * (n // 2 + 1))()
        raw.FPDFTextObj_GetText(o, words, buf, n)
        if not bytes(buf).decode("utf-16-le", "ignore").strip("\0 \t\r\n\u00a0"):
            continue  # a space shows nothing either
        x0, y0, x1, y1 = box_on_page(o)
        part = (slice(max(0, int((top - y1) * SCALE)), max(0, int((top - y0) * SCALE) + 1)), slice(max(0, int((x0 - left) * SCALE)), max(0, int((x1 - left) * SCALE) + 1)))
        spot = change[part]
        size = ctypes.c_float()
        raw.FPDFTextObj_GetFontSize(o, size)
        tiny = size.value * height_of(o) < TINY
        if spot.size and spot.max() > CHANGED and not tiny:
            continue
        ink = under[part]
        if share > 0.5 and ink.size and int(ink.max()) - int(ink.min()) > 60 and not tiny:
            continue
        out.append(o)
    # a box over a few words of a longer line: four letters in a row that change nothing
    gone = {ctypes.addressof(o.raw.contents) for o in out}
    partly, run = False, 0
    for i in range(0 if share > 0.5 else raw.FPDFText_CountChars(words)):
        if not chr(raw.FPDFText_GetUnicode(words, i)).isalnum():
            continue
        o = raw.FPDFText_GetTextObject(words, i)
        if not o or ctypes.addressof(o.contents) in gone:
            run = 0
            continue
        l, r, b, t = (ctypes.c_double() for _ in range(4))
        raw.FPDFText_GetCharBox(words, i, l, r, b, t)
        spot = change[max(0, int((top - t.value) * SCALE)):max(0, int((top - b.value) * SCALE) + 1), max(0, int((l.value - left) * SCALE)):max(0, int((r.value - left) * SCALE) + 1)]
        run = 0 if spot.size and spot.max() > CHANGED else run + 1
        if run == 4:
            partly = True
            break
    words.close()
    return out, partly


def round_up(points):
    return math.ceil(points * SCALE)


def matrices(o):
    """The object's own matrix, then those of the groups it is in"""
    while o is not None:
        yield o.get_matrix()
        o = o.container


def height_of(o):
    scale = 1.0
    for m in matrices(o):
        scale *= math.hypot(m.c, m.d)
    return scale


def box_on_page(o):
    l, b, r, t = o.get_bounds()
    corners = [(l, b), (l, t), (r, b), (r, t)]
    up = o.container
    while up is not None:
        m = up.get_matrix()
        corners = [(m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f) for x, y in corners]
        up = up.container
    xs, ys = [x for x, _ in corners], [y for _, y in corners]
    return min(xs), min(ys), max(xs), max(ys)


def markdown(doc, i, share):
    """One page through MarkItDown, so the pages keep their order and each can be checked on its own.
    The third value: hidden text was found, "cut" when it is gone from the text, "left" when it can't be taken out"""
    one = pdfium.PdfDocument.new()
    one.import_pages(doc, [i])
    page = one[0]
    gone, partly = hidden_text(page, share)
    if partly or any(o.container is not None for o in gone):
        return "", 0, "left"
    for o in gone:
        page.remove_obj(o)
    if gone:
        page.gen_content()
    buf = io.BytesIO()
    one.save(buf)
    one.close()
    buf.seek(0)
    text, unknown = re.subn(r"\(cid:\d+\)", "", PdfConverter().convert(buf, StreamInfo(extension=".pdf", mimetype="application/pdf")).markdown)
    return text.strip(), unknown, "cut" if gone else ""  # unknown: letters the file gives no meaning for


def main():
    try:
        doc = pdfium.PdfDocument(sys.stdin.buffer.read())
    except pdfium.PdfiumError as e:
        if "password" in str(e).lower():
            stop("locked", "it is locked with a password")
        stop("damaged", "it is damaged or not a PDF")
    if len(doc) > MAX_PAGES:
        stop("long", f"it has {len(doc)} pages and {MAX_PAGES} is the most")
    pages, pictures, scans, hidden = [], False, 0, False
    for i in range(len(doc)):
        page = doc[i]
        share = picture_share(page)
        text, unknown, found = markdown(doc, i, share)
        hidden = hidden or bool(found)
        letters = len(re.sub(r"\W", "", text))
        shapes = sum(1 for _ in page.get_objects(filter=[pdfium_c.FPDF_PAGEOBJ_PATH], max_depth=4))
        # no text, or so little that the words must be in a picture or drawn as shapes; a full-page picture
        # with a caption; letters without a meaning; hidden text that only a picture leaves out
        if found == "left" or (letters < 80 and (share > 0.1 or shapes > 200)) or (share > 0.5 and letters < 400) or unknown > letters or (not letters and (share or shapes)):
            scans += 1
            if scans > MAX_SCANS:
                stop("scans", f"it has more than {MAX_SCANS} scanned pages")
            pages.append({"image": picture(page)})
        else:
            pictures = pictures or share > 0.02
            pages.append({"text": text})
    json.dump({"pages": pages, "pictures": pictures, "forms": doc.get_formtype() != pdfium_c.FORMTYPE_NONE, "hidden": hidden}, sys.stdout)


if __name__ == "__main__":
    main()
