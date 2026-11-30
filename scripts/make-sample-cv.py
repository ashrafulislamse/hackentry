# Generates the sample resume served at /biplob-resume.pdf (auto-loaded by
# the mission planning page when no CV has been uploaded yet).
import base64
from pathlib import Path

# 1x1 transparent PNG pixel — placeholder graphic slot in the PDF body.
PX = base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="
)

def esc(s: str) -> str:
    return s.replace("\\", r"\\").replace("(", r"\(").replace(")", r"\)")

LINES = [
    (18, "BIPLOB H. - Sample Resume"),
    (11, "AI Engineer - Hackathon Builder"),
    (10, ""),
    (10, "Email: biplob@example.com | GitHub: github.com/biplob"),
    (10, "Portfolio: biplob.dev"),
    (10, ""),
    (12, "SUMMARY"),
    (10, "Builder of AI agents and full-stack web apps. Hackathon regular."),
    (10, ""),
    (12, "SKILLS"),
    (10, "Python, TypeScript, React, Next.js, Cloudflare Workers, Docker, LLM agents"),
    (10, ""),
    (12, "EXPERIENCE"),
    (10, "AI Engineer - Indie (2024 - present)"),
    (10, "- Built autonomous browser agents with browser-use and Playwright"),
    (10, "- Shipped Next.js + Cloudflare Pages apps end to end"),
    (10, ""),
    (12, "EDUCATION"),
    (10, "BSc Computer Science"),
]

stream_parts = []
y = 740
for size, text in LINES:
    if not text:
        y -= 10
        continue
    stream_parts.append(f"BT /F1 {size} Tf 72 {y} Td ({esc(text)}) Tj ET".encode())
    y -= size + 8
stream = b"\n".join(stream_parts)

pdf = f"""%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj
4 0 obj<</Length {len(stream)}>>stream
{stream.decode()}
endstream
endobj
5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj
trailer<</Root 1 0 R>>
%%EOF""".encode()

out = Path(__file__).resolve().parent.parent / "public" / "biplob-resume.pdf"
out.write_bytes(pdf)
print("wrote", out, out.stat().st_size, "bytes")
