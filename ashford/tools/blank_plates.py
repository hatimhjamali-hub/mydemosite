"""Blank plates: paint the characters out (inpaint), then a light feathered blur, so the plate looks clean, not smudged."""
import cv2, numpy as np
def blank_plates(rgb, boxes):
    out = rgb.copy()
    h, w = out.shape[:2]
    for item in boxes:
        x0, y0, x1, y1 = (int(v) for v in item['box'])
        x0, y0, x1, y1 = max(0, x0), max(0, y0), min(w, x1), min(h, y1)
        bw, bh = x1 - x0, y1 - y0
        if bw < 4 or bh < 4: continue
        patch = out[y0:y1, x0:x1].copy()
        gray = cv2.cvtColor(patch, cv2.COLOR_RGB2GRAY)
        k = max(3, (bh // 2) | 1)
        bg = cv2.medianBlur(gray, k)
        mask = (np.abs(gray.astype(int) - bg.astype(int)) > 18).astype(np.uint8) * 255
        # Only the inside of the plate: keep its frame/edge.
        ix, iy = max(1, bw // 30), max(1, bh // 8)
        inner = np.zeros_like(mask); inner[iy:bh - iy, ix:bw - ix] = 255
        mask = cv2.bitwise_and(mask, inner)
        mask = cv2.dilate(mask, np.ones((3, 3), np.uint8), iterations=max(1, bh // 25))
        clean = cv2.inpaint(patch, mask, max(3, bh // 10), cv2.INPAINT_TELEA)
        # Light blur over the cleaned plate to hide any trace, fading out at the edges.
        sigma = max(3.0, bh / 3)
        inside = clean[iy:bh - iy, ix:bw - ix]
        soft = clean.copy(); soft[iy:bh - iy, ix:bw - ix] = cv2.GaussianBlur(inside, (0, 0), sigma, borderType=cv2.BORDER_REPLICATE)
        m = np.zeros((bh, bw), np.float32); m[iy:bh - iy, ix:bw - ix] = 1
        m = cv2.GaussianBlur(m, (0, 0), max(1.0, bh / 30))[..., None]
        out[y0:y1, x0:x1] = (clean * (1 - m) + soft * m).astype(np.uint8)
    return out
