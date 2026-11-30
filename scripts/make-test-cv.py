# Generates a minimal one-page test CV PDF for E2E testing.
from pathlib import Path

content = b"""%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj
4 0 obj<</Length 320>>stream
BT /F1 18 Tf 72 700 Td (ASHARUL ISLAM - AI Engineer) Tj ET
BT /F1 11 Tf 72 660 Td (GitHub: github.com/ashrafulislamse) Tj ET
BT /F1 11 Tf 72 640 Td (Skills: Python, TypeScript, React, LLM agents) Tj ET
endstream
endobj
5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj
trailer<</Root 1 0 R>>
%%EOF"""

out = Path(__file__).resolve().parent.parent / ".data" / "test-cv.pdf"
out.parent.mkdir(parents=True, exist_ok=True)
out.write_bytes(content)
print("wrote", out, out.stat().st_size, "bytes")
