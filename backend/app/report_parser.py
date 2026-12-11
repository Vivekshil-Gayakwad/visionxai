"""
VisionXAI: Diabetes Clinical Report Parser (PDF + Image OCR)
Extracts the 8 structured diabetic screening parameters for ASHA Worker Portal:
1. Age (Years)
2. Diabetes type (Type 1 / Type 2)
3. Duration of diabetes (Years)
4. HbA1c (%)
5. Fasting blood glucose (mg/dL)
6. Systolic BP (mmHg)
7. Diastolic BP (mmHg)
8. Kidney disease history (Yes / No)
"""

import io
import re
from datetime import datetime
from statistics import median
from typing import Any, Dict, Optional
import numpy as np
from PIL import Image

_ocr_engine = None


def _get_ocr_engine():
    global _ocr_engine
    if _ocr_engine is None:
        from rapidocr_onnxruntime import RapidOCR
        _ocr_engine = RapidOCR()
    return _ocr_engine


def _ocr_pil_image(pil_img: Image.Image) -> str:
    """Runs local RapidOCR ONNX inference and clusters boxes adaptively into aligned rows."""
    engine = _get_ocr_engine()
    arr = np.array(pil_img.convert("RGB"))
    result, _ = engine(arr)
    if not result:
        return ""

    items = []
    heights = []
    for box, txt, _conf in result:
        ys = [pt[1] for pt in box]
        xs = [pt[0] for pt in box]
        y_center = (min(ys) + max(ys)) / 2.0
        h = max(1.0, max(ys) - min(ys))
        heights.append(h)
        items.append((y_center, min(xs), txt.strip()))

    med_h = median(heights) if heights else 20.0
    line_tol = max(10.0, med_h * 0.55)

    items.sort(key=lambda it: (it[0], it[1]))
    rows = []
    current_row = []
    current_y = None
    for y_center, x_left, txt in items:
        if current_y is None or abs(y_center - current_y) <= line_tol:
            current_row.append((x_left, txt))
            current_y = y_center if current_y is None else (current_y * 0.7 + y_center * 0.3)
        else:
            rows.append(current_row)
            current_row = [(x_left, txt)]
            current_y = y_center
    if current_row:
        rows.append(current_row)

    lines = []
    for row in rows:
        row.sort(key=lambda col: col[0])
        lines.append(" ".join(col[1] for col in row if col[1]))
    return "\n".join(lines)


def _extract_raw_text(file_bytes: bytes, filename: str = "") -> tuple[str, str]:
    """Extracts text from PDF (native text or OCR-rendered page), plain text, or image."""
    lower = (filename or "").lower()

    if lower.endswith(".txt") or lower.endswith(".csv"):
        return file_bytes.decode("utf-8", errors="ignore"), "text"

    if lower.endswith(".pdf") or file_bytes[:4] == b"%PDF":
        import pymupdf
        doc = pymupdf.open(stream=file_bytes, filetype="pdf")
        pages_text = []
        for page in doc:
            words = page.get_text("words") or []
            raw_plain = (page.get_text("text") or "").strip()
            if len(words) >= 6 and len(raw_plain) >= 30:
                # Reconstruct coordinate-aligned rows so multi-column PDF tables keep label + value on the same line
                heights = [max(2.0, w[3] - w[1]) for w in words]
                med_h = median(heights) if heights else 10.0
                tol = max(4.0, med_h * 0.55)
                word_items = [((w[1] + w[3]) / 2.0, w[0], str(w[4]).strip()) for w in words if str(w[4]).strip()]
                word_items.sort(key=lambda it: (it[0], it[1]))
                rows = []
                cur_row = []
                cur_y = None
                for yc, x0, tok in word_items:
                    if cur_y is None or abs(yc - cur_y) <= tol:
                        cur_row.append((x0, tok))
                        cur_y = yc if cur_y is None else (cur_y * 0.7 + yc * 0.3)
                    else:
                        rows.append(cur_row)
                        cur_row = [(x0, tok)]
                        cur_y = yc
                if cur_row:
                    rows.append(cur_row)
                reconstructed = "\n".join(
                    " ".join(col[1] for col in sorted(r, key=lambda c: c[0]))
                    for r in rows
                )
                pages_text.append(reconstructed)
            elif len(raw_plain) >= 30:
                pages_text.append(raw_plain)
            else:
                # Scanned PDF page: render to 200 DPI image and run OCR
                pix = page.get_pixmap(dpi=200)
                img = Image.open(io.BytesIO(pix.tobytes("png")))
                ocr_txt = _ocr_pil_image(img)
                if ocr_txt:
                    pages_text.append(ocr_txt)
        doc.close()
        return "\n".join(pages_text), "pdf"

    # Standard image upload (.jpg, .jpeg, .png, .webp, .bmp)
    img = Image.open(io.BytesIO(file_bytes))
    return _ocr_pil_image(img), "image_ocr"


def _first_match(patterns, text: str, flags=re.IGNORECASE) -> Optional[re.Match]:
    for pat in patterns:
        m = re.search(pat, text, flags)
        if m:
            return m
    return None


def parse_diabetes_parameters_from_text(raw_text: str) -> Dict[str, Any]:
    """
    Parses the 8 required diabetes parameters from extracted lab report text.
    Handles varied table layouts, dot leaders, clinical abbreviations, and narrative summaries.
    Unavailable fields are intentionally left empty ('') so ASHA workers can enter them manually.
    """
    text = raw_text or ""
    norm = re.sub(r"[ \t]+", " ", text)
    # Normalize dot/dash/underscore leaders ("HbA1c ....... 8.4") into clean delimiters
    norm = re.sub(r"\s*(?:\.{3,}|_{3,}|-{3,})\s*", " : ", norm)

    # 1. Age (Years)
    age_val = ""
    m_age = _first_match([
        r"\b(?:patient\s*)?(?:age\s*(?:/\s*(?:sex|gender))?|(?:sex|gender)\s*/\s*age)\b\s*[:\-=]?\s*(?:(?:male|female|m|f)\s*/\s*)?(\d{1,3})\s*(?:yrs?|years?|y\b)?",
        r"\b(\d{1,3})\s*(?:years?|yrs?|y)\s*/\s*(?:male|female|m\b|f\b)",
        r"\b(\d{1,2})\s*(?:years?|yrs)\s*(?:/|\s)+\s*(?:male|female|m\b|f\b)",
    ], norm)
    if m_age:
        try:
            a = int(m_age.group(1))
            if 1 <= a <= 120:
                age_val = str(a)
        except Exception:
            pass

    # 2. Diabetes Type (Type 1 / Type 2)
    diabetes_type = ""
    m_type = _first_match([
        r"(?:diabetes\s*(?:mellitus\s*)?type|type\s*of\s*diabetes|dm\s*type|diagnosis|known\s*case\s*of)\s*[:\-=]?\s*(type[\s\-]*[12]|type[\s\-]*(?:ii|i)\b|t[12]dm|iddm|niddm)",
        r"\b(type[\s\-]*1(?:\s*dm)?|type[\s\-]*2(?:\s*dm)?|type\s+ii\b|type\s+i\b|t1dm|t2dm|iddm|niddm)\b",
    ], norm)
    if m_type:
        tok = m_type.group(1).lower().replace("-", " ")
        if "2" in tok or "ii" in tok or "niddm" in tok or "t2" in tok:
            diabetes_type = "Type 2"
        elif "1" in tok or "i" in tok or "iddm" in tok or "t1" in tok:
            diabetes_type = "Type 1"

    # 3. Duration of Diabetes (Years)
    duration_val = ""
    m_dur = _first_match([
        r"\b(?:duration\s*(?:of\s*)?(?:diabetes|dm)|diabetes\s*duration|dm\s*duration|diabetic\s*(?:since|for)|history\s*of\s*(?:diabetes|dm)\s*(?:since|for|x)?)\b\s*[:\-=]?\s*(\d+(?:\.\d+)?)\s*(?:yrs?|years?|y\b)",
        r"\b(?:duration\s*(?:of\s*)?(?:diabetes|dm)|diabetes\s*duration|dm\s*duration)\b\s*(?:\([^)]*\))?\s*[:\-=]?\s*(\d+(?:\.\d+)?)\b",
        r"\bk/?c/?o\s*(?:diabetes|dm|t2dm|t1dm)\s*(?:x|since|for)?\s*(\d+(?:\.\d+)?)\s*(?:yrs?|years?|y\b)",
        r"\bduration\b\s*(?:\([^)]*\))?\s*[:\-=]?\s*(\d+(?:\.\d+)?)\s*(?:yrs?|years?|y\b)",
    ], norm)
    if m_dur:
        try:
            d = float(m_dur.group(1))
            if 0 <= d <= 70:
                duration_val = str(int(round(d))) if d.is_integer() else str(round(d, 1))
        except Exception:
            pass
    else:
        m_since_yr = _first_match([
            r"(?:diabetic|diabetes|dm|t[12]dm|k/?c/?o[^.\n]{0,20})\s*(?:since|diagnosed\s*(?:in|since))\s*(19\d\d|20[0-2]\d)\b",
        ], norm)
        if m_since_yr:
            try:
                yr = int(m_since_yr.group(1))
                d = max(0, min(70, datetime.now().year - yr))
                duration_val = str(d)
            except Exception:
                pass

    # 4. HbA1c (%)
    hba1c_val = ""
    m_hba1c = _first_match([
        r"(?:hba1c|hb\s*a1c|glycated\s*h(?:a)?emoglobin|glycosylated\s*h(?:a)?emoglobin)\s*(?:[-–]\s*[a-z0-9\s]+)?(?:\s*\([^)]*\)){0,2}\s*[:\-=]?\s*(?<![<>]\s)(?<![<>])(\d{1,2}(?:\.\d{1,2})?)\s*%?",
        r"\ba1c\b\s*(?:\([^)]*\))?\s*[:\-=]?\s*(?<![<>]\s)(?<![<>])(\d{1,2}(?:\.\d{1,2})?)\s*%?",
    ], norm)
    if m_hba1c:
        try:
            h = float(m_hba1c.group(1))
            if 3.5 <= h <= 20.0:
                hba1c_val = str(round(h, 2))
        except Exception:
            pass

    # 5. Fasting Blood Glucose (mg/dL)
    fasting_glucose_val = ""
    m_fbg = _first_match([
        r"(?:fasting\s*(?:blood\s*|plasma\s*|serum\s*)?(?:glucose|sugar)|blood\s*(?:glucose|sugar)\s*(?:\(\s*f(?:asting)?\s*\)|[-–]\s*fasting)|sugar\s*[-–\s]*\(\s*f(?:asting)?\s*\)|glucose\s*,?\s*fasting(?:\s*plasma)?|\bfbg\b|\bfbs\b|\bfpg\b)\s*(?:\([^)]*\)){0,2}\s*[:\-=]?\s*(?<![<>]\s)(?<![<>])(\d{2,3}(?:\.\d+)?)\s*(?:mg\s*/?\s*dl)?",
    ], norm)
    if m_fbg:
        try:
            fg = float(m_fbg.group(1))
            if 40 <= fg <= 700:
                fasting_glucose_val = str(int(round(fg))) if fg.is_integer() else str(round(fg, 1))
        except Exception:
            pass

    # 6 & 7. Systolic BP & Diastolic BP (mmHg)
    systolic_bp_val = ""
    diastolic_bp_val = ""
    m_sbp = _first_match([
        r"(?:systolic\s*(?:blood\s*pressure|b\.?p\.?)|\bsbp\b)\s*(?:\([^)]*\))?\s*[:\-=]?\s*(\d{2,3})\s*(?:mm\s*hg)?",
    ], norm)
    m_dbp = _first_match([
        r"(?:diastolic\s*(?:blood\s*pressure|b\.?p\.?)|\bdbp\b)\s*(?:\([^)]*\))?\s*[:\-=]?\s*(\d{2,3})\s*(?:mm\s*hg)?",
    ], norm)
    if m_sbp:
        sbp = int(m_sbp.group(1))
        if 60 <= sbp <= 260:
            systolic_bp_val = str(sbp)
    if m_dbp:
        dbp = int(m_dbp.group(1))
        if 40 <= dbp <= 160:
            diastolic_bp_val = str(dbp)

    if not systolic_bp_val or not diastolic_bp_val:
        m_bp = _first_match([
            r"(?:blood\s*pressure|\bb\.?p\.?)\s*(?:\([^)]*\)){0,2}\s*[:\-=]?\s*(\d{2,3})\s*/\s*(\d{2,3})\s*(?:mm\s*hg)?",
        ], norm)
        if m_bp:
            sbp, dbp = int(m_bp.group(1)), int(m_bp.group(2))
            if 60 <= sbp <= 260 and not systolic_bp_val:
                systolic_bp_val = str(sbp)
            if 40 <= dbp <= 160 and not diastolic_bp_val:
                diastolic_bp_val = str(dbp)

    # 8. Kidney Disease History (Yes / No)
    kidney_val = ""
    m_kid = _first_match([
        r"(?:kidney\s*disease(?:\s*history)?|renal\s*(?:disease|status)(?:\s*history)?|diabetic\s*nephropathy|nephropathy|chronic\s*kidney\s*disease|\bckd\b(?:\s*status)?|kidney\s*history)\s*(?:\([^)]*\))?\s*[:\-=]?\s*(yes|no|present|absent|positive|negative|nil|none|normal|diagnosed)",
        r"(no\s+(?:history\s+of\s+)?(?:kidney|renal)\s*disease|no\s+(?:diabetic\s+)?nephropathy|normal\s+renal\s+function)",
        r"((?:history\s+of\s+)?(?:diabetic\s+nephropathy|chronic\s+kidney\s+disease|renal\s+impairment)\s*(?:present|diagnosed|yes|positive))",
    ], norm)
    if m_kid:
        tok = m_kid.group(1).lower()
        if any(neg in tok for neg in ["no", "absent", "negative", "nil", "none", "normal"]):
            kidney_val = "No"
        elif any(pos in tok for pos in ["yes", "present", "positive", "diagnosed", "nephropathy", "ckd", "impairment"]):
            kidney_val = "Yes"

    extracted = {
        "age": age_val,
        "diabetesType": diabetes_type,
        "diabetesYears": duration_val,
        "hba1c": hba1c_val,
        "fastingGlucose": fasting_glucose_val,
        "systolicBp": systolic_bp_val,
        "diastolicBp": diastolic_bp_val,
        "kidneyDisease": kidney_val,
    }
    filled_count = sum(1 for v in extracted.values() if v != "")
    return {
        "extracted": extracted,
        "filled_count": filled_count,
        "total_fields": 8,
        "raw_text_preview": norm[:600],
    }


def extract_diabetes_report_parameters(file_bytes: bytes, filename: str = "") -> Dict[str, Any]:
    raw_text, source_mode = _extract_raw_text(file_bytes, filename)
    parsed = parse_diabetes_parameters_from_text(raw_text)
    parsed["source_mode"] = source_mode
    parsed["filename"] = filename
    return parsed
