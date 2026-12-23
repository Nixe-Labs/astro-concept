# Cuts src/app/fonts/draft-outline-{300,800}.woff2 from the Mona Sans that next/font downloads (after `npm run build`):
#   uv run --no-project --with fonttools --with skia-pathops --with brotli python scripts/draft-outline-fonts.py \
#     out/_next/static/media/<the Mona Sans latin woff2>.woff2 src/app/fonts
# Re-run it if Google updates Mona Sans, or the outlines drift off the letters.
# Static cuts of the site's Mona Sans (latin, variable) at the weights headlines use, normal width, with each glyph's
# overlapping contours merged, for the drafted headlines' stroked outlines. Renamed: an instance is a modified version,
# and the licence reserves the name "Mona" (kept only in the copyright notice).
import sys
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

src, out_dir = sys.argv[1], sys.argv[2]
for weight in (300, 800):
    font = instancer.instantiateVariableFont(TTFont(src), {"wght": weight, "wdth": 100}, overlap=instancer.OverlapMode.REMOVE, updateFontNames=True)
    for rec in font["name"].names:
        if rec.nameID in (0, 7, 13, 14):  # copyright, trademark and licence stay as they are
            continue
        s = rec.toUnicode()
        rec.string = s.replace("Mona Sans", "Draft Outline").replace("MonaSans", "DraftOutline").replace("Mona", "Draft")
    style = {300: "Light", 800: "ExtraBold"}[weight]
    name = font["name"]
    name.removeNames(platformID=1)  # Windows-platform records only, set plainly below
    for nid, text in ((1, f"Draft Outline {style}"), (2, "Regular"), (3, f"DraftOutline-{style}"), (4, f"Draft Outline {style}"),
                      (6, f"DraftOutline-{style}"), (16, "Draft Outline"), (17, style)):
        name.setName(text, nid, 3, 1, 0x409)
    font.flavor = "woff2"
    path = f"{out_dir}/draft-outline-{weight}.woff2"
    font.save(path)
    left = [(r.nameID, r.toUnicode()) for r in font["name"].names if "Mona" in r.toUnicode() and r.nameID != 0]
    print(path, "| name:", font["name"].getDebugName(4), "| fvar:", "fvar" in font, "| 'Mona' outside the copyright:", left)
