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
QA_CONTACT_PATH = DEFAULT_SRC_DIR / "screenshots" / "totalwar_qa" / "00_cutout_contact_sheet.png"

ALL_FACTIONS = ["rome", "carthage", "gaul", "macedon", "egypt", "seleucid"]

# Target frame dimensions (pixels, feet anchored 4px above bottom)
FRAME_SIZES: Dict[str, Tuple[int, int]] = {
    "guarda_pretoriana": (136, 156),
    "legionarios": (136, 156),
    "infantaria_pesada": (136, 156),
    "infantaria_leve": (136, 156),
    "lanceiros": (148, 156),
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


def find_sheet(src_dir: pathlib.Path, prefix: str) -> pathlib.Path:
    matches = sorted(src_dir.glob(f"{prefix}_*.jpg")) + sorted(src_dir.glob(f"{prefix}_*.png"))
    if not matches:
        raise FileNotFoundError(f"Missing generated sheet for prefix '{prefix}' in {src_dir}")
    return matches[-1]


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
        raise RuntimeError(f"Expected {expected_count} components, found {len(comps)}")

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
    t_hue, s_scale, v_scale = FACTION_CLOTH_TARGETS[faction_id]
    th = t_hue / 360.0

    def fn(r: int, g: int, b: int, a: int) -> Tuple[int, int, int, int]:
        hv, sv, vv = colorsys.rgb_to_hsv(r / 255.0, g / 255.0, b / 255.0)
        h_deg = hv * 360.0
        if 185.0 <= h_deg <= 240.0 and sv > 0.22 and vv > 0.12:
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
    showcase = [
        ("Rome Pretor.", "hd_rome_guarda_pretoriana_fight"),
        ("Rome Testudo", "hd_rome_legionarios_testudo"),
        ("Rome Legion.", "hd_rome_legionarios_march"),
        ("Rome Pesada", "hd_rome_infantaria_pesada_fight"),
        ("Rome Velites", "hd_rome_infantaria_leve_fight"),
        ("Rome Triario", "hd_rome_lanceiros_fight"),
        ("Rome Arqueiro", "hd_rome_arqueiros_fight"),
        ("Rome Auxiliar", "hd_rome_auxiliares_fight"),
        ("Rome Caval.", "hd_rome_cavalaria_fight"),
        ("Rome Onagro", "hd_rome_maquinas_cerco_fight"),
        ("Rome Centur.", "hd_rome_officer"),
        ("Rome SPQR", "hd_rome_banner"),
        ("Cart Elefante", "hd_carthage_elefantes_guerra_fight"),
        ("Cart Sagrado", "hd_carthage_batalhao_sagrado_fight"),
        ("Gaul Jurados", "hd_gaul_guerreiros_jurados_fight"),
        ("Egito Carro", "hd_egypt_carros_guerra_fight"),
        ("Mac Compan.", "hd_macedon_companheiros_reais_fight"),
        ("Sel Catafr.", "hd_seleucid_catafractarios_fight"),
        ("Mac Falange", "hd_macedon_lanceiros_fight"),
        ("Sel Falange", "hd_seleucid_lanceiros_fight"),
        ("Cart Caval.", "hd_carthage_cavalaria_fight"),
        ("Gaul Pesada", "hd_gaul_infantaria_pesada_fight"),
        ("Egito Elef.", "hd_egypt_elefantes_guerra_fight"),
        ("Mac SPQR*", "hd_macedon_banner"),
    ]
    cols = 6
    rows = 4
    cell_w, cell_h = 240, 210
    sheet = Image.new("RGBA", (cols * cell_w, rows * cell_h), (28, 22, 16, 255))
    draw = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 13)
    except Exception:
        font = ImageFont.load_default()

    bg_swatches = [
        (36, 30, 24, 255),      # dark warroom
        (232, 220, 194, 255),   # parchment
        (206, 174, 122, 255),   # desert sand
    ]
    for idx, (label, fname) in enumerate(showcase):
        r = idx // cols
        c = idx % cols
        x0 = c * cell_w
        y0 = r * cell_h
        bg = bg_swatches[idx % len(bg_swatches)]
        draw.rectangle((x0 + 4, y0 + 4, x0 + cell_w - 4, y0 + cell_h - 4), fill=bg, outline=(168, 134, 68, 255), width=2)
        if fname in frames:
            im = frames[fname]
            sc = min((cell_w - 28) / im.width, (cell_h - 44) / im.height)
            sim = im.resize((max(1, int(im.width * sc)), max(1, int(im.height * sc))), Image.Resampling.LANCZOS)
            sheet.paste(sim, (x0 + (cell_w - sim.width) // 2, y0 + cell_h - 28 - sim.height), sim)
        txt_col = (242, 222, 162, 255) if bg[0] < 80 else (46, 32, 18, 255)
        draw.text((x0 + 12, y0 + cell_h - 24), label, fill=txt_col, font=font)

    sheet.convert("RGB").save(out_path, "PNG")


def main() -> None:
    src_dir = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_SRC_DIR
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    print(f"Loading 14 HD master sheets from {src_dir}...")
    masters_3 = {
        "guarda_pretoriana": ("hd_rome_guarda_pretoriana", False),
        "legionarios": ("hd_rome_legionarios", False),
        "infantaria_pesada": ("hd_rome_infantaria_pesada", False),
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
    }

    sliced: Dict[str, Dict[str, Image.Image]] = {}
    for key, (prefix, is_gal) in masters_3.items():
        rgba = extract_sprite_rgba(find_sheet(src_dir, prefix), is_gallic=is_gal)
        parts = slice_poses_cc(rgba, 3)
        sliced[key] = {"march": parts[0], "fight": parts[1], "testudo": parts[2]}
        print(f"  [OK] {key}: march {parts[0].size}, fight {parts[1].size}, testudo {parts[2].size}")

    for key, (prefix, is_gal) in masters_2.items():
        rgba = extract_sprite_rgba(find_sheet(src_dir, prefix), is_gallic=is_gal)
        parts = slice_poses_cc(rgba, 2)
        if key == "command":
            sliced[key] = {"officer": parts[0], "banner": parts[1]}
            print(f"  [OK] {key}: officer {parts[0].size}, banner {parts[1].size}")
        else:
            sliced[key] = {"march": parts[0], "fight": parts[1]}
            print(f"  [OK] {key}: march {parts[0].size}, fight {parts[1].size}")

    frames: Dict[str, Image.Image] = {}

    def put(name: str, im: Image.Image, unit_key: str, testudo: bool = False) -> None:
        tw, th = FRAME_SIZES[unit_key]
        if testudo:
            th = max(120, th - 8)
        frames[name] = normalize_frame(im, tw, th)

    # Roman exclusive units
    for pose in ("march", "fight", "testudo"):
        put(f"hd_rome_guarda_pretoriana_{pose}", sliced["guarda_pretoriana"][pose], "guarda_pretoriana", pose == "testudo")
        put(f"hd_rome_legionarios_{pose}", sliced["legionarios"][pose], "legionarios", pose == "testudo")

    # Shared classes across all 6 factions
    for fac in ALL_FACTIONS:
        for pose in ("march", "fight", "testudo"):
            recol = recolor_crimson_to_faction(sliced["infantaria_pesada"][pose], fac)
            put(f"hd_{fac}_infantaria_pesada_{pose}", recol, "infantaria_pesada", pose == "testudo")

        for ut in ("infantaria_leve", "arqueiros", "auxiliares", "cavalaria", "maquinas_cerco"):
            for pose in ("march", "fight"):
                recol = recolor_crimson_to_faction(sliced[ut][pose], fac)
                put(f"hd_{fac}_{ut}_{pose}", recol, ut)

        # Spearmen / Phalangites
        for pose in ("march", "fight"):
            if fac in ("macedon", "seleucid"):
                ph = derive_hellenistic_phalangite(sliced["batalhao_sagrado"][pose], fac)
                put(f"hd_{fac}_lanceiros_{pose}", ph, "lanceiros")
            else:
                recol = recolor_crimson_to_faction(sliced["lanceiros"][pose], fac)
                put(f"hd_{fac}_lanceiros_{pose}", recol, "lanceiros")

        # Command officer & standard bearer
        put(f"hd_{fac}_officer", recolor_crimson_to_faction(sliced["command"]["officer"], fac), "officer")
        put(f"hd_{fac}_banner", recolor_crimson_to_faction(sliced["command"]["banner"], fac), "banner")

    # War Elephants (carthage, egypt, seleucid)
    for fac in ("carthage", "egypt", "seleucid"):
        for pose in ("march", "fight"):
            put(f"hd_{fac}_elefantes_guerra_{pose}", recolor_carthage_elephant(sliced["carthage_elefantes"][pose], fac), "elefantes_guerra")

    # Exclusive rival elites (native HD + 2 cavalry HD derivations)
    for pose in ("march", "fight"):
        put(f"hd_carthage_batalhao_sagrado_{pose}", sliced["batalhao_sagrado"][pose], "batalhao_sagrado")
        put(f"hd_gaul_guerreiros_jurados_{pose}", sliced["guerreiros_jurados"][pose], "guerreiros_jurados")
        put(f"hd_egypt_carros_guerra_{pose}", sliced["carros_guerra"][pose], "carros_guerra")
        put(f"hd_macedon_companheiros_reais_{pose}", derive_companion_cavalry(sliced["cavalaria"][pose]), "companheiros_reais")
        put(f"hd_seleucid_catafractarios_{pose}", derive_cataphract(sliced["cavalaria"][pose]), "catafractarios")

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
