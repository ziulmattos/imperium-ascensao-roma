#!/usr/bin/env python3
"""
Builds public/assets/sprites/hd_units_atlas.webp and .json (TexturePacker JSON Hash)
from the 14 generated Total War-style chroma-key sprite sheets plus 3 HD derivations
(macedon companheiros_reais, seleucid catafractarios, macedon/seleucid phalangites)
and luminance-preserving HSV faction recolors for shared unit classes.

Uses only Python 3 stdlib + Pillow (no numpy).
"""
from __future__ import annotations

import collections
import colorsys
import json
import math
import pathlib
import sys
from typing import Callable, Dict, List, Optional, Tuple

from PIL import Image, ImageDraw, ImageFont

REPO_ROOT = pathlib.Path(__file__).resolve().parent.parent
DEFAULT_SRC_DIR = pathlib.Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/c22d3790-ed04-43d8-80d2-7716af2f08b5"
)
OUT_DIR = REPO_ROOT / "public" / "assets" / "sprites"
QA_CONTACT_PATH = DEFAULT_SRC_DIR / "screenshots" / "rivals_hd" / "00_cutout_contact_sheet_v2.png"

ALL_FACTIONS = ["rome", "carthage", "gaul", "macedon", "egypt", "seleucid"]

# Target frame dimensions (pixels, feet anchored 4px above bottom)
FRAME_SIZES: Dict[str, Tuple[int, int]] = {
    "guarda_pretoriana": (136, 156),
    "legionarios": (136, 156),
    "infantaria_pesada": (136, 156),
    "infantaria_leve": (136, 156),
    "lanceiros": (148, 156),
    "phalangite": (164, 168),
    "batalhao_sagrado": (144, 156),
    "guerreiros_jurados": (140, 156),
    "arqueiros": (136, 156),
    "auxiliares": (136, 156),
    "cavalaria": (176, 152),
    "companheiros_reais": (176, 152),
    "catafractarios": (176, 152),
    "carros_guerra": (196, 152),
    "elefantes_guerra": (216, 172),
    "maquinas_cerco": (192, 152),
    "officer": (136, 156),
    "banner": (124, 172),
}

# Recolor target hues (degrees 0..360) and saturation multipliers for Roman crimson -> faction color
FACTION_CLOTH_TARGETS: Dict[str, Tuple[float, float, float]] = {
    # (target_hue_deg, sat_scale, val_scale)
    "carthage": (206.0, 0.96, 0.98),   # Mediterranean blue
    "gaul": (110.0, 0.62, 0.80),       # Earthy Celtic olive-green
    "macedon": (276.0, 0.88, 0.92),    # Royal purple
    "egypt": (190.0, 0.92, 0.96),      # Ptolemaic turquoise
    "seleucid": (26.0, 0.95, 0.96),    # Bronze-amber
}

# Blue-base recolor targets (for Mediterranean cobalt-blue source sheets)
BLUE_BASE_TARGETS: Dict[str, Tuple[float, float, float]] = {
    "gaul": (110.0, 0.62, 0.80),
    "macedon": (276.0, 0.88, 0.92),
    "egypt": (186.0, 0.94, 0.98),
    "seleucid": (22.0, 0.94, 0.95),
}


def find_sheet(src_dir: pathlib.Path, prefix: str) -> pathlib.Path:
    matches = sorted(src_dir.glob(f"{prefix}_*.jpg")) + sorted(src_dir.glob(f"{prefix}_*.png"))
    if not matches:
        raise FileNotFoundError(f"Missing generated sheet for prefix '{prefix}' in {src_dir}")
    return matches[-1]


def find_sheet_optional(src_dir: pathlib.Path, prefix: str) -> Optional[pathlib.Path]:
    matches = sorted(src_dir.glob(f"{prefix}_*.jpg")) + sorted(src_dir.glob(f"{prefix}_*.png"))
    return matches[-1] if matches else None


def avg_corner_color(px, w: int, h: int) -> Tuple[float, float, float]:
    sr = sg = sb = cnt = 0
    for cx, cy in ((0, 0), (w - 10, 0), (0, h - 10), (w - 10, h - 10)):
        for y in range(max(0, cy), min(h, cy + 10)):
            for x in range(max(0, cx), min(w, cx + 10)):
                r, g, b, _ = px[x, y]
                sr += r
                sg += g
                sb += b
                cnt += 1
    return (sr / cnt, sg / cnt, sb / cnt)


def extract_sprite_rgba(path: pathlib.Path, is_gallic: bool = False) -> Image.Image:
    im = Image.open(path).convert("RGBA")
    if im.width > 1280:
        nh = int(round(im.height * (1280.0 / im.width)))
        im = im.resize((1280, nh), Image.Resampling.LANCZOS)
    w, h = im.size
    px = im.load()
    br, bg, bb = avg_corner_color(px, w, h)

    def is_bg_outer(r: int, g: int, b: int) -> bool:
        dr = r - br
        dg = g - bg
        db = b - bb
        dist2 = dr * dr + dg * dg + db * db
        if dist2 < 72 * 72:
            return True
        if g - max(r, b) >= 24 and g >= 85:
            return True
        return False

    # 1. Exterior BFS flood-fill from image borders
    visited = bytearray(w * h)
    q = collections.deque()

    for x in range(w):
        for y in (0, h - 1):
            idx = y * w + x
            if not visited[idx]:
                r, g, b, _ = px[x, y]
                if is_bg_outer(r, g, b):
                    visited[idx] = 1
                    q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            idx = y * w + x
            if not visited[idx]:
                r, g, b, _ = px[x, y]
                if is_bg_outer(r, g, b):
                    visited[idx] = 1
                    q.append((x, y))

    while q:
        x, y = q.popleft()
        r, g, b, _ = px[x, y]
        px[x, y] = (r, g, b, 0)
        if x > 0:
            ni = y * w + (x - 1)
            if not visited[ni]:
                nr, ng, nb, _ = px[x - 1, y]
                if is_bg_outer(nr, ng, nb):
                    visited[ni] = 1
                    q.append((x - 1, y))
        if x + 1 < w:
            ni = y * w + (x + 1)
            if not visited[ni]:
                nr, ng, nb, _ = px[x + 1, y]
                if is_bg_outer(nr, ng, nb):
                    visited[ni] = 1
                    q.append((x + 1, y))
        if y > 0:
            ni = (y - 1) * w + x
            if not visited[ni]:
                nr, ng, nb, _ = px[x, y - 1]
                if is_bg_outer(nr, ng, nb):
                    visited[ni] = 1
                    q.append((x, y - 1))
        if y + 1 < h:
            ni = (y + 1) * w + x
            if not visited[ni]:
                nr, ng, nb, _ = px[x, y + 1]
                if is_bg_outer(nr, ng, nb):
                    visited[ni] = 1
                    q.append((x, y + 1))

    # 2. Clean enclosed neon-green pockets (between legs, bowstring, chariot wheels, spear/arm gaps)
    for y in range(h):
        for x in range(w):
            if visited[y * w + x]:
                continue
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            green_exc = g - max(r, b)
            if green_exc >= 48 and g >= 125 and r < 145 and b < 145:
                px[x, y] = (r, g, b, 0)
                visited[y * w + x] = 1

    # 3. Soft edge alpha + green despill (eliminates green halo around steel/skin/white shields)
    for y in range(h):
        for x in range(w):
            if visited[y * w + x]:
                continue
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            touches_bg = False
            for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < w and 0 <= ny < h and visited[ny * w + nx]:
                    touches_bg = True
                    break
            green_exc = g - max(r, b)
            if touches_bg:
                if green_exc > 4:
                    new_g = min(g, int((r + b) * 0.52 + 6))
                    new_a = max(0, min(255, int(255 * (1.0 - max(0, green_exc - 6) / 68.0))))
                    px[x, y] = (r, new_g, b, new_a)
            elif not is_gallic and green_exc > 24:
                new_g = min(g, int((r + b) * 0.54 + 8))
                px[x, y] = (r, new_g, b, a)

    # 4. Second-pass despill on 2px rim for crisp matte blending against desert/dark backgrounds
    edge2 = []
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            r, g, b, a = px[x, y]
            if a < 180 or g <= max(r, b):
                continue
            if px[x - 1, y][3] < 200 or px[x + 1, y][3] < 200 or px[x, y - 1][3] < 200 or px[x, y + 1][3] < 200:
                edge2.append((x, y, r, g, b, a))
    for x, y, r, g, b, a in edge2:
        new_g = min(g, int((r + b) * 0.52 + 5))
        px[x, y] = (r, new_g, b, a)

    return im


def slice_poses_cc(im: Image.Image, expected_count: int) -> List[Image.Image]:
    """Segment figures using 2D connected components so diagonal spears never clip."""
    w, h = im.size
    px = im.load()
    labels = [-1] * (w * h)
    comps: List[Tuple[int, int, int, int, int, int]] = []  # (id, area, x0, y0, x1, y1)

    comp_id = 0
    for y in range(h):
        row_off = y * w
        for x in range(w):
            idx = row_off + x
            if labels[idx] != -1 or px[x, y][3] <= 24:
                continue
            q = collections.deque([(x, y)])
            labels[idx] = comp_id
            area = 0
            x0 = x1 = x
            y0 = y1 = y
            while q:
                cx, cy = q.popleft()
                area += 1
                if cx < x0:
                    x0 = cx
                if cx > x1:
                    x1 = cx
                if cy < y0:
                    y0 = cy
                if cy > y1:
                    y1 = cy
                # 8-connectivity keeps thin spears/bowstrings joined to the soldier
                for dy in (-1, 0, 1):
                    ny = cy + dy
                    if 0 <= ny < h:
                        ny_off = ny * w
                        for dx in (-1, 0, 1):
                            if dx == 0 and dy == 0:
                                continue
                            nx = cx + dx
                            if 0 <= nx < w:
                                ni = ny_off + nx
                                if labels[ni] == -1 and px[nx, ny][3] > 24:
                                    labels[ni] = comp_id
                                    q.append((nx, ny))
            if area >= 60:
                comps.append((comp_id, area, x0, y0, x1, y1))
            comp_id += 1

    if len(comps) < expected_count:
        print(
            f"  [WARN] Only {len(comps)} connected components found (expected {expected_count}); "
            "using vertical-seam fallback splitter."
        )
        col_counts = [0] * w
        for y in range(h):
            for x in range(w):
                if px[x, y][3] > 24:
                    col_counts[x] += 1
        seams = [0]
        if expected_count == 2:
            lo, hi = int(w * 0.25), int(w * 0.75)
            seam = min(range(lo, hi), key=lambda x: col_counts[x])
            seams.append(seam)
        elif expected_count == 3:
            for k in (1, 2):
                center = w * (k / 3.0)
                lo = max(seams[-1] + 20, int(center - w * 0.16))
                hi = min(w - 20, int(center + w * 0.16))
                seam = min(range(lo, hi), key=lambda x: col_counts[x])
                seams.append(seam)
        else:
            for k in range(1, expected_count):
                center = w * (k / expected_count)
                lo = max(seams[-1] + 20, int(center - w * 0.12))
                hi = min(w - 20, int(center + w * 0.12))
                seam = min(range(lo, hi), key=lambda x: col_counts[x])
                seams.append(seam)
        seams.append(w)

        out_imgs: List[Image.Image] = []
        for idx in range(expected_count):
            sx0, sx1 = seams[idx], seams[idx + 1]
            sub_raw = im.crop((sx0, 0, sx1, h))
            bbox = sub_raw.getbbox()
            if bbox is None:
                raise RuntimeError(f"Empty vertical-seam slice {idx} for {sx0}..{sx1}")
            bx0 = max(0, bbox[0] - 2)
            by0 = max(0, bbox[1] - 2)
            bx1 = min(sub_raw.width, bbox[2] + 2)
            by1 = min(sub_raw.height, bbox[3] + 2)
            out_imgs.append(sub_raw.crop((bx0, by0, bx1, by1)))
        return out_imgs

    # Largest `expected_count` components are the main figures, sorted left -> right
    comps_by_area = sorted(comps, key=lambda c: c[1], reverse=True)
    mains = sorted(comps_by_area[:expected_count], key=lambda c: (c[2] + c[4]) / 2.0)
    main_ids = {m[0]: i for i, m in enumerate(mains)}

    # Attach nearby detached sub-components (e.g. airborne stone next to firing onager)
    group_of: Dict[int, int] = dict(main_ids)
    for cid, area, x0, y0, x1, y1 in comps_by_area[expected_count:]:
        if area < 180:
            continue
        cx, cy = (x0 + x1) / 2.0, (y0 + y1) / 2.0
        best_i = None
        best_d = 1e9
        for i, (_, _, mx0, my0, mx1, my1) in enumerate(mains):
            dx = max(0.0, mx0 - x1, x0 - mx1)
            dy = max(0.0, my0 - y1, y0 - my1)
            d = math.hypot(dx, dy)
            # Only attach if close to the figure bbox
            if d < 120.0 and d < best_d:
                best_d = d
                best_i = i
        if best_i is not None:
            group_of[cid] = best_i

    # Extract each figure image tightly cropped
    out_imgs: List[Image.Image] = []
    for i in range(expected_count):
        bx0, by0, bx1, by1 = w, h, 0, 0
        for cid, gi in group_of.items():
            if gi != i:
                continue
            _, _, x0, y0, x1, y1 = next(c for c in comps if c[0] == cid)
            bx0 = min(bx0, x0)
            by0 = min(by0, y0)
            bx1 = max(bx1, x1)
            by1 = max(by1, y1)
        pad = 2
        cx0 = max(0, bx0 - pad)
        cy0 = max(0, by0 - pad)
        cx1 = min(w - 1, bx1 + pad)
        cy1 = min(h - 1, by1 + pad)
        cw = cx1 - cx0 + 1
        ch = cy1 - cy0 + 1
        sub = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
        sp = sub.load()
        for y in range(cy0, cy1 + 1):
            row_off = y * w
            for x in range(cx0, cx1 + 1):
                lbl = labels[row_off + x]
                if lbl in group_of and group_of[lbl] == i:
                    sp[x - cx0, y - cy0] = px[x, y]
        out_imgs.append(sub)
    return out_imgs


def is_skin_tone(h_deg: float, s: float, v: float) -> bool:
    return 10.0 <= h_deg <= 42.0 and 0.16 <= s <= 0.62 and v >= 0.44


def transform_pixels(im: Image.Image, fn: Callable[[int, int, int, int], Tuple[int, int, int, int]]) -> Image.Image:
    out = im.copy()
    px = out.load()
    w, h = out.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a > 0:
                px[x, y] = fn(r, g, b, a)
    return out


def recolor_crimson_to_faction(im: Image.Image, faction_id: str) -> Image.Image:
    if faction_id == "rome":
        return im
    t_hue, s_scale, v_scale = FACTION_CLOTH_TARGETS[faction_id]
    th = t_hue / 360.0

    def fn(r: int, g: int, b: int, a: int) -> Tuple[int, int, int, int]:
        hv, sv, vv = colorsys.rgb_to_hsv(r / 255.0, g / 255.0, b / 255.0)
        h_deg = hv * 360.0
        # Target Roman crimson / burgundy wool, plumes, shields, banners while skipping skin & gold/bronze
        if (h_deg < 16.0 or h_deg > 336.0) and sv > 0.30 and vv > 0.12 and not is_skin_tone(h_deg, sv, vv):
            nr, ng, nb = colorsys.hsv_to_rgb(th, min(1.0, sv * s_scale), min(1.0, vv * v_scale))
            return (int(nr * 255), int(ng * 255), int(nb * 255), a)
        return (r, g, b, a)

    return transform_pixels(im, fn)


def recolor_carthage_elephant(im: Image.Image, faction_id: str) -> Image.Image:
    if faction_id == "carthage":
        return im
    if faction_id == "seleucid":
        t_hue, s_scale, v_scale = (18.0, 1.25, 1.18)
    elif faction_id == "egypt":
        t_hue, s_scale, v_scale = (186.0, 1.08, 1.08)
    else:
        t_hue, s_scale, v_scale = FACTION_CLOTH_TARGETS[faction_id]
    th = t_hue / 360.0

    def fn(r: int, g: int, b: int, a: int) -> Tuple[int, int, int, int]:
        hv, sv, vv = colorsys.rgb_to_hsv(r / 255.0, g / 255.0, b / 255.0)
        h_deg = hv * 360.0
        if 182.0 <= h_deg <= 242.0 and sv > 0.20 and vv > 0.10:
            nr, ng, nb = colorsys.hsv_to_rgb(th, min(1.0, sv * s_scale), min(1.0, vv * v_scale))
            return (int(nr * 255), int(ng * 255), int(nb * 255), a)
        return (r, g, b, a)

    return transform_pixels(im, fn)


def derive_companion_cavalry(rome_cav: Image.Image) -> Image.Image:
    """Macedonian Royal Companions: black warhorse, royal purple cloth, gilded bronze armor."""
    th = 274.0 / 360.0

    def fn(r: int, g: int, b: int, a: int) -> Tuple[int, int, int, int]:
        hv, sv, vv = colorsys.rgb_to_hsv(r / 255.0, g / 255.0, b / 255.0)
        h_deg = hv * 360.0
        # Crimson cloth/cape/crest/shield -> royal purple
        if (h_deg < 16.0 or h_deg > 336.0) and sv > 0.32 and vv > 0.12 and not is_skin_tone(h_deg, sv, vv):
            nr, ng, nb = colorsys.hsv_to_rgb(th, min(1.0, sv * 0.90), min(1.0, vv * 0.94))
            return (int(nr * 255), int(ng * 255), int(nb * 255), a)
        # Warm bay horse coat -> sleek charcoal-black warhorse
        if 14.0 <= h_deg <= 38.0 and sv > 0.30 and vv < 0.56:
            nv = max(0.06, vv * 0.56)
            nr, ng, nb = colorsys.hsv_to_rgb(220.0 / 360.0, 0.12, nv)
            return (int(nr * 255), int(ng * 255), int(nb * 255), a)
        # Cool steel armor -> gilded bronze
        if sv < 0.18 and vv > 0.32:
            nr, ng, nb = colorsys.hsv_to_rgb(40.0 / 360.0, 0.42, min(1.0, vv * 1.03))
            return (int(nr * 255), int(ng * 255), int(nb * 255), a)
        return (r, g, b, a)

    return transform_pixels(rome_cav, fn)


def derive_cataphract(rome_cav: Image.Image) -> Image.Image:
    """Seleucid Royal Cataphracts: steel-bronze armored barded horse + rust-amber royal cloak."""
    th = 24.0 / 360.0

    def fn(r: int, g: int, b: int, a: int) -> Tuple[int, int, int, int]:
        hv, sv, vv = colorsys.rgb_to_hsv(r / 255.0, g / 255.0, b / 255.0)
        h_deg = hv * 360.0
        # Crimson cloth/cape -> rust-amber royal wool
        if (h_deg < 16.0 or h_deg > 336.0) and sv > 0.32 and vv > 0.12 and not is_skin_tone(h_deg, sv, vv):
            nr, ng, nb = colorsys.hsv_to_rgb(th, min(1.0, sv * 0.92), min(1.0, vv * 0.96))
            return (int(nr * 255), int(ng * 255), int(nb * 255), a)
        # Brown horse coat -> gleaming dark steel-bronze lamellar barding
        if 14.0 <= h_deg <= 38.0 and sv > 0.28 and vv < 0.58:
            metallic_v = min(0.88, vv * 1.28 + 0.08)
            nr, ng, nb = colorsys.hsv_to_rgb(34.0 / 360.0, 0.20, metallic_v)
            return (int(nr * 255), int(ng * 255), int(nb * 255), a)
        return (r, g, b, a)

    return transform_pixels(rome_cav, fn)


def derive_hellenistic_phalangite(sacred_band: Image.Image, faction_id: str) -> Image.Image:
    """Derive Macedonian/Seleucid phalangite from Sacred Band hoplite base."""
    target_hue = 274.0 if faction_id == "macedon" else 22.0
    th = target_hue / 360.0
    shield_h = (274.0 if faction_id == "macedon" else 34.0) / 360.0

    def fn(r: int, g: int, b: int, a: int) -> Tuple[int, int, int, int]:
        hv, sv, vv = colorsys.rgb_to_hsv(r / 255.0, g / 255.0, b / 255.0)
        h_deg = hv * 360.0
        # Turquoise plume -> royal purple / rust-bronze plume
        if 168.0 <= h_deg <= 220.0 and sv > 0.25 and vv > 0.14:
            nr, ng, nb = colorsys.hsv_to_rgb(th, min(1.0, sv * 0.95), min(1.0, vv * 0.90))
            return (int(nr * 255), int(ng * 255), int(nb * 255), a)
        # Bright off-white tunic / shield face -> rich tinted linen / bronze-purple pelta
        if sv < 0.18 and vv > 0.62:
            nv = max(0.32, vv * (0.64 if faction_id == "macedon" else 0.72))
            ns = 0.42 if faction_id == "macedon" else 0.36
            nr, ng, nb = colorsys.hsv_to_rgb(shield_h, ns, nv)
            return (int(nr * 255), int(ng * 255), int(nb * 255), a)
        return (r, g, b, a)

    return transform_pixels(sacred_band, fn)


def recolor_blue_to_faction(
    im: Image.Image,
    faction_id: str,
    hue_override: Optional[float] = None,
    sat_scale_override: Optional[float] = None,
    val_scale_override: Optional[float] = None,
) -> Image.Image:
    """Recolor Mediterranean cobalt-blue cloth/shields/plumes to rival faction colors."""
    if faction_id == "carthage" and hue_override is None and sat_scale_override is None and val_scale_override is None:
        return im
    base_h, base_s, base_v = BLUE_BASE_TARGETS.get(faction_id, (206.0, 1.0, 1.0))
    t_hue = hue_override if hue_override is not None else base_h
    s_scale = sat_scale_override if sat_scale_override is not None else base_s
    v_scale = val_scale_override if val_scale_override is not None else base_v
    th = t_hue / 360.0

    def fn(r: int, g: int, b: int, a: int) -> Tuple[int, int, int, int]:
        hv, sv, vv = colorsys.rgb_to_hsv(r / 255.0, g / 255.0, b / 255.0)
        h_deg = hv * 360.0
        if 176.0 <= h_deg <= 254.0 and sv > 0.18 and vv > 0.08:
            nr, ng, nb = colorsys.hsv_to_rgb(th, min(1.0, sv * s_scale), min(1.0, vv * v_scale))
            return (int(nr * 255), int(ng * 255), int(nb * 255), a)
        return (r, g, b, a)

    return transform_pixels(im, fn)


def recolor_purple_to_faction(
    im: Image.Image,
    faction_id: str,
    silver_shield: bool = False,
) -> Image.Image:
    """Shift royal purple Macedonian cloth/shields to Seleucid bronze-amber or Ptolemaic turquoise."""
    if faction_id == "macedon" and not silver_shield:
        return im
    if faction_id == "egypt":
        t_hue, s_scale, v_scale = (188.0, 0.94, 0.98)
    else:
        t_hue, s_scale, v_scale = (22.0, 0.94, 0.96)
    th = t_hue / 360.0

    def fn(r: int, g: int, b: int, a: int) -> Tuple[int, int, int, int]:
        hv, sv, vv = colorsys.rgb_to_hsv(r / 255.0, g / 255.0, b / 255.0)
        h_deg = hv * 360.0
        if 245.0 <= h_deg <= 332.0 and sv > 0.18 and vv > 0.08:
            nr, ng, nb = colorsys.hsv_to_rgb(th, min(1.0, sv * s_scale), min(1.0, vv * v_scale))
            return (int(nr * 255), int(ng * 255), int(nb * 255), a)
        if silver_shield and 26.0 <= h_deg <= 56.0 and sv >= 0.22 and vv >= 0.56 and not is_skin_tone(h_deg, sv, vv):
            nr, ng, nb = colorsys.hsv_to_rgb(40.0 / 360.0, sv * 0.34, min(0.96, vv * 1.05))
            return (int(nr * 255), int(ng * 255), int(nb * 255), a)
        return (r, g, b, a)

    return transform_pixels(im, fn)


def recolor_sacred_to_punic_spearmen(im: Image.Image) -> Image.Image:
    """Shift Sacred Band crest to deep Punic blue and smoothly tint bright linen/shield to uniform slate-blue."""
    th = 208.0 / 360.0

    def fn(r: int, g: int, b: int, a: int) -> Tuple[int, int, int, int]:
        hv, sv, vv = colorsys.rgb_to_hsv(r / 255.0, g / 255.0, b / 255.0)
        h_deg = hv * 360.0
        # Turquoise plume/straps -> deep Punic cobalt blue
        if 168.0 <= h_deg <= 228.0 and sv > 0.16 and vv > 0.10:
            nr, ng, nb = colorsys.hsv_to_rgb(th, min(1.0, sv * 1.05), min(1.0, vv * 0.86))
            return (int(nr * 255), int(ng * 255), int(nb * 255), a)
        # Ivory/white shield & tunic (bright, low red-blue spread, not bronze/gold/skin)
        rb_diff = r - b
        if vv > 0.44 and sv < 0.36 and rb_diff < 78 and not (h_deg < 30.0 and sv > 0.22):
            w_s = max(0.0, min(1.0, (0.36 - sv) / 0.14))
            w_v = max(0.0, min(1.0, (vv - 0.44) / 0.20))
            w_rb = max(0.0, min(1.0, (78 - rb_diff) / 36.0))
            blend = 0.82 * w_s * w_v * w_rb
            if blend > 0.04:
                tr, tg, tb = colorsys.hsv_to_rgb(th, 0.56, max(0.20, vv * 0.64))
                nr = r * (1.0 - blend) + tr * 255.0 * blend
                ng = g * (1.0 - blend) + tg * 255.0 * blend
                nb = b * (1.0 - blend) + tb * 255.0 * blend
                return (int(nr), int(ng), int(nb), a)
        return (r, g, b, a)

    return transform_pixels(im, fn)


def derive_hellenistic_cavalry(companions_im: Image.Image, faction_id: str) -> Image.Image:
    """Derive Thessalian (Macedon) or Median (Seleucid) cavalry from Royal Companions."""
    if faction_id == "seleucid":
        return recolor_purple_to_faction(companions_im, "seleucid")

    th = 266.0 / 360.0

    def fn(r: int, g: int, b: int, a: int) -> Tuple[int, int, int, int]:
        hv, sv, vv = colorsys.rgb_to_hsv(r / 255.0, g / 255.0, b / 255.0)
        h_deg = hv * 360.0
        if 245.0 <= h_deg <= 332.0 and sv > 0.18 and vv > 0.08:
            nr, ng, nb = colorsys.hsv_to_rgb(th, min(1.0, sv * 0.88), min(1.0, vv * 1.06))
            return (int(nr * 255), int(ng * 255), int(nb * 255), a)
        # Cool gilded bronze armor slightly toward steel-bronze so Thessalians differ from elite Hetairoi
        if 30.0 <= h_deg <= 55.0 and 0.18 <= sv < 0.56 and vv > 0.30 and not is_skin_tone(h_deg, sv, vv):
            nr, ng, nb = colorsys.hsv_to_rgb(38.0 / 360.0, sv * 0.48, min(0.95, vv * 1.02))
            return (int(nr * 255), int(ng * 255), int(nb * 255), a)
        return (r, g, b, a)

    return transform_pixels(companions_im, fn)


def tint_gaul_variant(
    im: Image.Image,
    hue_target: float = 118.0,
    blend: float = 0.65,
    sat_scale: float = 1.15,
    val_scale: float = 0.88,
) -> Image.Image:
    """Distinct earthy Celtic fabric/shield variation on Gallic infantry without touching skin/bright bronze."""
    def fn(r: int, g: int, b: int, a: int) -> Tuple[int, int, int, int]:
        hv, sv, vv = colorsys.rgb_to_hsv(r / 255.0, g / 255.0, b / 255.0)
        h_deg = hv * 360.0
        if (
            48.0 <= h_deg <= 135.0
            and sv > 0.14
            and vv > 0.10
            and not is_skin_tone(h_deg, sv, vv)
        ):
            nh = (h_deg * (1.0 - blend) + hue_target * blend) / 360.0
            ns = max(0.08, min(0.85, sv * sat_scale))
            nv = max(0.08, min(0.95, vv * val_scale))
            nr, ng, nb = colorsys.hsv_to_rgb(nh, ns, nv)
            return (int(nr * 255), int(ng * 255), int(nb * 255), a)
        return (r, g, b, a)

    return transform_pixels(im, fn)


def normalize_frame(im: Image.Image, target_w: int, target_h: int) -> Image.Image:
    pad_x = 4
    pad_top = 4
    pad_bottom = 4
    avail_w = target_w - pad_x * 2
    avail_h = target_h - pad_top - pad_bottom
    scale = min(avail_w / im.width, avail_h / im.height)
    nw = max(1, int(round(im.width * scale)))
    nh = max(1, int(round(im.height * scale)))
    resized = im.resize((nw, nh), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (target_w, target_h), (0, 0, 0, 0))
    px = (target_w - nw) // 2
    py = target_h - pad_bottom - nh
    canvas.paste(resized, (px, py), resized)
    return canvas


def shelf_pack(frames: Dict[str, Image.Image], atlas_w: int = 2048, pad: int = 2) -> Tuple[Image.Image, dict, int]:
    items = sorted(frames.items(), key=lambda kv: (-kv[1].height, -kv[1].width, kv[0]))
    scale_factor = 1.0
    while True:
        x = pad
        y = pad
        row_h = 0
        placed = []
        scaled_imgs = {}
        for name, im in items:
            if scale_factor < 0.999:
                sw = max(1, int(round(im.width * scale_factor)))
                sh = max(1, int(round(im.height * scale_factor)))
                sim = im.resize((sw, sh), Image.Resampling.LANCZOS)
            else:
                sim = im
            scaled_imgs[name] = sim
            if x + sim.width + pad > atlas_w:
                x = pad
                y += row_h + pad
                row_h = 0
            placed.append((name, x, y, sim.width, sim.height))
            x += sim.width + pad
            row_h = max(row_h, sim.height)
        atlas_h = y + row_h + pad
        if atlas_h <= 2048:
            break
        scale_factor *= 0.93
        if scale_factor < 0.5:
            raise RuntimeError(f"Could not pack {len(items)} frames into 2048x2048")

    # Round atlas height up to multiple of 4 for clean GPU alignment
    final_h = min(2048, ((atlas_h + 3) // 4) * 4)
    atlas = Image.new("RGBA", (atlas_w, final_h), (0, 0, 0, 0))
    meta_frames = {}
    for name, px_x, px_y, fw, fh in placed:
        sim = scaled_imgs[name]
        atlas.paste(sim, (px_x, px_y), sim)
        meta_frames[name] = {
            "frame": {"x": px_x, "y": px_y, "w": fw, "h": fh},
            "rotated": False,
            "trimmed": False,
            "spriteSourceSize": {"x": 0, "y": 0, "w": fw, "h": fh},
            "sourceSize": {"w": fw, "h": fh},
        }
    manifest = {
        "frames": meta_frames,
        "meta": {
            "app": "IMPERIUM HD Unit Atlas Pipeline",
            "version": "1.0",
            "image": "hd_units_atlas.webp",
            "format": "RGBA8888",
            "size": {"w": atlas_w, "h": final_h},
            "scale": "1",
        },
    }
    return atlas, manifest, final_h


def build_contact_sheet(frames: Dict[str, Image.Image], out_path: pathlib.Path) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    rows_spec = [
        (
            "Cartago",
            [
                ("Estandarte", "hd_carthage_banner"),
                ("Oficial", "hd_carthage_officer"),
                ("Elefante", "hd_carthage_elefantes_guerra_fight"),
                ("Sagrado", "hd_carthage_batalhao_sagrado_fight"),
                ("Inf. Libia", "hd_carthage_infantaria_pesada_fight"),
                ("Lanceiros", "hd_carthage_lanceiros_fight"),
                ("Arqueiros", "hd_carthage_arqueiros_fight"),
                ("Numida", "hd_carthage_cavalaria_fight"),
            ],
        ),
        (
            "Galia",
            [
                ("Estandarte", "hd_gaul_banner"),
                ("Chefe", "hd_gaul_officer"),
                ("Jurados", "hd_gaul_guerreiros_jurados_fight"),
                ("Inf. Celta", "hd_gaul_infantaria_pesada_fight"),
                ("Lanceiros", "hd_gaul_lanceiros_fight"),
                ("Leve", "hd_gaul_infantaria_leve_fight"),
                ("Arqueiros", "hd_gaul_arqueiros_fight"),
                ("Cavalaria", "hd_gaul_cavalaria_fight"),
            ],
        ),
        (
            "Macedonia",
            [
                ("Estandarte", "hd_macedon_banner"),
                ("Estrateg.", "hd_macedon_officer"),
                ("Companh.", "hd_macedon_companheiros_reais_fight"),
                ("Falange", "hd_macedon_lanceiros_fight"),
                ("Thorakitai", "hd_macedon_infantaria_pesada_fight"),
                ("Peltasta", "hd_macedon_infantaria_leve_fight"),
                ("Arqueiros", "hd_macedon_arqueiros_fight"),
                ("Tessalia", "hd_macedon_cavalaria_fight"),
            ],
        ),
        (
            "Egito",
            [
                ("Estandarte", "hd_egypt_banner"),
                ("Comand.", "hd_egypt_officer"),
                ("Carro", "hd_egypt_carros_guerra_fight"),
                ("Elefante", "hd_egypt_elefantes_guerra_fight"),
                ("Inf. Ptol.", "hd_egypt_infantaria_pesada_fight"),
                ("Falange", "hd_egypt_lanceiros_fight"),
                ("Arqueiros", "hd_egypt_arqueiros_fight"),
                ("Cavalaria", "hd_egypt_cavalaria_fight"),
            ],
        ),
        (
            "Seleucidas",
            [
                ("Estandarte", "hd_seleucid_banner"),
                ("Estrateg.", "hd_seleucid_officer"),
                ("Catafract.", "hd_seleucid_catafractarios_fight"),
                ("Elefante", "hd_seleucid_elefantes_guerra_fight"),
                ("Esc. Prata", "hd_seleucid_lanceiros_fight"),
                ("Thorakitai", "hd_seleucid_infantaria_pesada_fight"),
                ("Arqueiros", "hd_seleucid_arqueiros_fight"),
                ("Cav. Meda", "hd_seleucid_cavalaria_fight"),
            ],
        ),
    ]
    cols = 8
    rows = 5
    cell_w, cell_h = 210, 210
    sheet = Image.new("RGBA", (cols * cell_w, rows * cell_h), (28, 22, 16, 255))
    draw = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 12)
    except Exception:
        font = ImageFont.load_default()

    bg_swatches = [
        (36, 30, 24, 255),      # dark warroom
        (232, 220, 194, 255),   # parchment
        (206, 174, 122, 255),   # desert sand
    ]
    for r, (fac_label, items) in enumerate(rows_spec):
        for c, (label, fname) in enumerate(items):
            x0 = c * cell_w
            y0 = r * cell_h
            bg = bg_swatches[(r + c) % len(bg_swatches)]
            draw.rectangle(
                (x0 + 3, y0 + 3, x0 + cell_w - 3, y0 + cell_h - 3),
                fill=bg,
                outline=(168, 134, 68, 255),
                width=2,
            )
            if fname in frames:
                im = frames[fname]
                sc = min((cell_w - 20) / im.width, (cell_h - 42) / im.height)
                sim = im.resize(
                    (max(1, int(im.width * sc)), max(1, int(im.height * sc))),
                    Image.Resampling.LANCZOS,
                )
                sheet.paste(sim, (x0 + (cell_w - sim.width) // 2, y0 + cell_h - 26 - sim.height), sim)
            txt_col = (242, 222, 162, 255) if bg[0] < 80 else (46, 32, 18, 255)
            draw.text((x0 + 9, y0 + cell_h - 22), f"{fac_label[:3]}: {label}", fill=txt_col, font=font)

    sheet.convert("RGB").save(out_path, "PNG")


def main() -> None:
    src_dir = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_SRC_DIR
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    print(f"Loading HD master sheets from {src_dir}...")
    masters_3 = {
        "guarda_pretoriana": ("hd_rome_guarda_pretoriana", False),
        "legionarios": ("hd_rome_legionarios", False),
        "infantaria_pesada": ("hd_rome_infantaria_pesada", False),
        "rival_banners_west": ("hd_rival_banners_west", True),
        "rival_officers_west": ("hd_rival_officers_west", True),
    }
    masters_2 = {
        "infantaria_leve": ("hd_rome_infantaria_leve", False),
        "lanceiros": ("hd_rome_lanceiros", False),
        "arqueiros": ("hd_rome_arqueiros", False),
        "auxiliares": ("hd_rome_auxiliares", False),
        "cavalaria": ("hd_rome_cavalaria", False),
        "maquinas_cerco": ("hd_rome_maquinas_cerco", False),
        "command": ("hd_rome_command", False),
        "carthage_elefantes": ("hd_carthage_elefantes", False),
        "batalhao_sagrado": ("hd_carthage_batalhao_sagrado", False),
        "guerreiros_jurados": ("hd_gaul_guerreiros_jurados", True),
        "carros_guerra": ("hd_egypt_carros_guerra", False),
        # New v0.9.5 cultural rival masters
        "macedon_companheiros": ("hd_macedon_companheiros_reais", False),
        "seleucid_catafractarios": ("hd_seleucid_catafractarios", False),
        "macedon_falange": ("hd_macedon_falange", False),
        "rival_banners_east": ("hd_rival_banners_east", False),
        "rival_officers_east": ("hd_rival_officers_east", False),
        "gaul_infantry": ("hd_gaul_infantry", True),
        "gaul_cavalry": ("hd_gaul_cavalry", True),
        "carthage_libyan_infantry": ("hd_carthage_libyan_infantry", False),
        "egypt_infantry": ("hd_egypt_infantry", False),
        "carthage_numidian_cavalry": ("hd_carthage_numidian_cavalry", False),
    }

    sliced: Dict[str, Dict[str, Image.Image]] = {}
    for key, (prefix, is_gal) in masters_3.items():
        rgba = extract_sprite_rgba(find_sheet(src_dir, prefix), is_gallic=is_gal)
        parts = slice_poses_cc(rgba, 3)
        if key in ("rival_banners_west", "rival_officers_west"):
            sliced[key] = {"carthage": parts[0], "gaul": parts[1], "macedon": parts[2]}
            print(f"  [OK] {key}: carthage {parts[0].size}, gaul {parts[1].size}, macedon {parts[2].size}")
        else:
            sliced[key] = {"march": parts[0], "fight": parts[1], "testudo": parts[2]}
            print(f"  [OK] {key}: march {parts[0].size}, fight {parts[1].size}, testudo {parts[2].size}")

    for key, (prefix, is_gal) in masters_2.items():
        rgba = extract_sprite_rgba(find_sheet(src_dir, prefix), is_gallic=is_gal)
        parts = slice_poses_cc(rgba, 2)
        if key == "command":
            sliced[key] = {"officer": parts[0], "banner": parts[1]}
            print(f"  [OK] {key}: officer {parts[0].size}, banner {parts[1].size}")
        elif key in ("rival_banners_east", "rival_officers_east"):
            sliced[key] = {"egypt": parts[0], "seleucid": parts[1]}
            print(f"  [OK] {key}: egypt {parts[0].size}, seleucid {parts[1].size}")
        else:
            sliced[key] = {"march": parts[0], "fight": parts[1]}
            print(f"  [OK] {key}: march {parts[0].size}, fight {parts[1].size}")

    # Optional Wave 4 cultural sheets
    for opt_key, opt_prefix in (
        ("eastern_archers", "hd_eastern_archers"),
        ("med_skirmisher", "hd_mediterranean_skirmisher"),
    ):
        opt_path = find_sheet_optional(src_dir, opt_prefix)
        if opt_path is not None:
            rgba = extract_sprite_rgba(opt_path, is_gallic=False)
            parts = slice_poses_cc(rgba, 2)
            sliced[opt_key] = {"march": parts[0], "fight": parts[1]}
            print(f"  [OK] {opt_key} (optional native): march {parts[0].size}, fight {parts[1].size}")
        else:
            print(f"  [FALLBACK] Optional sheet '{opt_prefix}' not found; using cultural fallback.")

    frames: Dict[str, Image.Image] = {}

    def put(name: str, im: Image.Image, unit_key: str, testudo: bool = False) -> None:
        tw, th = FRAME_SIZES[unit_key]
        if testudo:
            th = max(120, th - 8)
        frames[name] = normalize_frame(im, tw, th)

    # --- ROME (23 frames, untouched native masters) ---
    for pose in ("march", "fight", "testudo"):
        put(f"hd_rome_guarda_pretoriana_{pose}", sliced["guarda_pretoriana"][pose], "guarda_pretoriana", pose == "testudo")
        put(f"hd_rome_legionarios_{pose}", sliced["legionarios"][pose], "legionarios", pose == "testudo")
        put(f"hd_rome_infantaria_pesada_{pose}", sliced["infantaria_pesada"][pose], "infantaria_pesada", pose == "testudo")
    for ut in ("infantaria_leve", "lanceiros", "arqueiros", "auxiliares", "cavalaria", "maquinas_cerco"):
        for pose in ("march", "fight"):
            put(f"hd_rome_{ut}_{pose}", sliced[ut][pose], ut)
    put("hd_rome_officer", sliced["command"]["officer"], "officer")
    put("hd_rome_banner", sliced["command"]["banner"], "banner")

    has_east_archers = "eastern_archers" in sliced
    has_med_skirm = "med_skirmisher" in sliced

    def put_rival_archers(fac: str) -> None:
        for pose in ("march", "fight"):
            if has_east_archers:
                im = recolor_blue_to_faction(sliced["eastern_archers"][pose], fac)
            else:
                im = recolor_crimson_to_faction(sliced["arqueiros"][pose], fac)
            put(f"hd_{fac}_arqueiros_{pose}", im, "arqueiros")

    def put_rival_skirmishers(fac: str, aux_hue: float) -> None:
        for pose in ("march", "fight"):
            if has_med_skirm:
                leve_im = recolor_blue_to_faction(sliced["med_skirmisher"][pose], fac)
                aux_im = recolor_blue_to_faction(
                    sliced["med_skirmisher"][pose],
                    fac,
                    hue_override=aux_hue,
                    sat_scale_override=0.58 if fac == "gaul" else None,
                )
            elif fac == "gaul":
                leve_im = tint_gaul_variant(sliced["gaul_infantry"][pose], hue_target=16.0, blend=0.62, sat_scale=1.10, val_scale=0.92)
                aux_im = tint_gaul_variant(sliced["gaul_infantry"][pose], hue_target=190.0, blend=0.58, sat_scale=0.82, val_scale=0.88)
            elif fac == "egypt":
                leve_im = recolor_blue_to_faction(sliced["egypt_infantry"][pose], "egypt", hue_override=176.0, sat_scale_override=0.88, val_scale_override=0.94)
                aux_im = recolor_blue_to_faction(sliced["egypt_infantry"][pose], "egypt", hue_override=198.0, sat_scale_override=0.92, val_scale_override=0.92)
            else:
                # carthage, macedon, seleucid -> cultural thorakitai fallback with subtle lightness/hue shift
                leve_h = 196.0 if fac == "carthage" else (268.0 if fac == "macedon" else 28.0)
                leve_im = recolor_blue_to_faction(sliced["carthage_libyan_infantry"][pose], fac, hue_override=leve_h, sat_scale_override=0.82, val_scale_override=0.94)
                aux_im = recolor_blue_to_faction(sliced["carthage_libyan_infantry"][pose], fac, hue_override=aux_hue, sat_scale_override=0.90, val_scale_override=0.90)
            put(f"hd_{fac}_infantaria_leve_{pose}", leve_im, "infantaria_leve")
            put(f"hd_{fac}_auxiliares_{pose}", aux_im, "auxiliares")

    # --- CARTHAGE (21 frames) ---
    for pose in ("march", "fight"):
        put(f"hd_carthage_elefantes_guerra_{pose}", sliced["carthage_elefantes"][pose], "elefantes_guerra")
        put(f"hd_carthage_batalhao_sagrado_{pose}", sliced["batalhao_sagrado"][pose], "batalhao_sagrado")
        put(f"hd_carthage_infantaria_pesada_{pose}", sliced["carthage_libyan_infantry"][pose], "infantaria_pesada")
        put(f"hd_carthage_lanceiros_{pose}", recolor_sacred_to_punic_spearmen(sliced["batalhao_sagrado"][pose]), "lanceiros")
        put(f"hd_carthage_cavalaria_{pose}", sliced["carthage_numidian_cavalry"][pose], "cavalaria")
        put(f"hd_carthage_maquinas_cerco_{pose}", recolor_crimson_to_faction(sliced["maquinas_cerco"][pose], "carthage"), "maquinas_cerco")
    put("hd_carthage_infantaria_pesada_testudo", sliced["carthage_libyan_infantry"]["fight"], "infantaria_pesada", testudo=True)
    put_rival_archers("carthage")
    put_rival_skirmishers("carthage", aux_hue=196.0)
    put("hd_carthage_officer", sliced["rival_officers_west"]["carthage"], "officer")
    put("hd_carthage_banner", sliced["rival_banners_west"]["carthage"], "banner")

    # --- GAUL (19 frames) ---
    for pose in ("march", "fight"):
        put(f"hd_gaul_guerreiros_jurados_{pose}", sliced["guerreiros_jurados"][pose], "guerreiros_jurados")
        put(f"hd_gaul_infantaria_pesada_{pose}", sliced["gaul_infantry"][pose], "infantaria_pesada")
        put(f"hd_gaul_lanceiros_{pose}", tint_gaul_variant(sliced["gaul_infantry"][pose], hue_target=108.0, blend=0.45, sat_scale=0.82, val_scale=0.85), "lanceiros")
        put(f"hd_gaul_cavalaria_{pose}", sliced["gaul_cavalry"][pose], "cavalaria")
        put(f"hd_gaul_maquinas_cerco_{pose}", recolor_crimson_to_faction(sliced["maquinas_cerco"][pose], "gaul"), "maquinas_cerco")
    put("hd_gaul_infantaria_pesada_testudo", sliced["gaul_infantry"]["fight"], "infantaria_pesada", testudo=True)
    put_rival_archers("gaul")
    put_rival_skirmishers("gaul", aux_hue=88.0)
    put("hd_gaul_officer", sliced["rival_officers_west"]["gaul"], "officer")
    put("hd_gaul_banner", sliced["rival_banners_west"]["gaul"], "banner")

    # --- MACEDON (19 frames) ---
    for pose in ("march", "fight"):
        put(f"hd_macedon_companheiros_reais_{pose}", sliced["macedon_companheiros"][pose], "companheiros_reais")
        put(f"hd_macedon_lanceiros_{pose}", sliced["macedon_falange"][pose], "phalangite")
        put(f"hd_macedon_infantaria_pesada_{pose}", recolor_blue_to_faction(sliced["carthage_libyan_infantry"][pose], "macedon"), "infantaria_pesada")
        put(f"hd_macedon_cavalaria_{pose}", derive_hellenistic_cavalry(sliced["macedon_companheiros"][pose], "macedon"), "cavalaria")
        put(f"hd_macedon_maquinas_cerco_{pose}", recolor_crimson_to_faction(sliced["maquinas_cerco"][pose], "macedon"), "maquinas_cerco")
    put("hd_macedon_infantaria_pesada_testudo", recolor_blue_to_faction(sliced["carthage_libyan_infantry"]["fight"], "macedon"), "infantaria_pesada", testudo=True)
    put_rival_archers("macedon")
    put_rival_skirmishers("macedon", aux_hue=262.0)
    put("hd_macedon_officer", sliced["rival_officers_west"]["macedon"], "officer")
    put("hd_macedon_banner", sliced["rival_banners_west"]["macedon"], "banner")

    # --- EGYPT (21 frames) ---
    for pose in ("march", "fight"):
        put(f"hd_egypt_carros_guerra_{pose}", sliced["carros_guerra"][pose], "carros_guerra")
        put(f"hd_egypt_elefantes_guerra_{pose}", recolor_carthage_elephant(sliced["carthage_elefantes"][pose], "egypt"), "elefantes_guerra")
        put(f"hd_egypt_infantaria_pesada_{pose}", sliced["egypt_infantry"][pose], "infantaria_pesada")
        put(f"hd_egypt_lanceiros_{pose}", recolor_purple_to_faction(sliced["macedon_falange"][pose], "egypt"), "phalangite")
        put(f"hd_egypt_cavalaria_{pose}", recolor_blue_to_faction(sliced["carthage_numidian_cavalry"][pose], "egypt"), "cavalaria")
        put(f"hd_egypt_maquinas_cerco_{pose}", recolor_crimson_to_faction(sliced["maquinas_cerco"][pose], "egypt"), "maquinas_cerco")
    put("hd_egypt_infantaria_pesada_testudo", sliced["egypt_infantry"]["fight"], "infantaria_pesada", testudo=True)
    put_rival_archers("egypt")
    put_rival_skirmishers("egypt", aux_hue=178.0)
    put("hd_egypt_officer", sliced["rival_officers_east"]["egypt"], "officer")
    put("hd_egypt_banner", sliced["rival_banners_east"]["egypt"], "banner")

    # --- SELEUCID (21 frames) ---
    for pose in ("march", "fight"):
        put(f"hd_seleucid_catafractarios_{pose}", sliced["seleucid_catafractarios"][pose], "catafractarios")
        put(f"hd_seleucid_elefantes_guerra_{pose}", recolor_carthage_elephant(sliced["carthage_elefantes"][pose], "seleucid"), "elefantes_guerra")
        put(f"hd_seleucid_lanceiros_{pose}", recolor_purple_to_faction(sliced["macedon_falange"][pose], "seleucid", silver_shield=True), "phalangite")
        put(f"hd_seleucid_infantaria_pesada_{pose}", recolor_blue_to_faction(sliced["carthage_libyan_infantry"][pose], "seleucid"), "infantaria_pesada")
        put(f"hd_seleucid_cavalaria_{pose}", derive_hellenistic_cavalry(sliced["macedon_companheiros"][pose], "seleucid"), "cavalaria")
        put(f"hd_seleucid_maquinas_cerco_{pose}", recolor_crimson_to_faction(sliced["maquinas_cerco"][pose], "seleucid"), "maquinas_cerco")
    put("hd_seleucid_infantaria_pesada_testudo", recolor_blue_to_faction(sliced["carthage_libyan_infantry"]["fight"], "seleucid"), "infantaria_pesada", testudo=True)
    put_rival_archers("seleucid")
    put_rival_skirmishers("seleucid", aux_hue=32.0)
    put("hd_seleucid_officer", sliced["rival_officers_east"]["seleucid"], "officer")
    put("hd_seleucid_banner", sliced["rival_banners_east"]["seleucid"], "banner")

    print(f"Packing {len(frames)} HD frames into 2048px WebP atlas...")
    atlas, manifest, final_h = shelf_pack(frames, atlas_w=2048, pad=2)
    webp_path = OUT_DIR / "hd_units_atlas.webp"
    json_path = OUT_DIR / "hd_units_atlas.json"
    atlas.save(webp_path, "WEBP", quality=90, method=5)
    json_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")

    size_kb = webp_path.stat().st_size / 1024.0
    print(f"Saved {webp_path} ({atlas.width}x{final_h}, {size_kb:.1f} KB)")
    print(f"Saved {json_path} ({len(manifest['frames'])} frames)")

    build_contact_sheet(frames, QA_CONTACT_PATH)
    print(f"Saved QA contact sheet {QA_CONTACT_PATH}")


if __name__ == "__main__":
    main()
