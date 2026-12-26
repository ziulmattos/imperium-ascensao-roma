#!/usr/bin/env python3
"""
Synthesizes 9 visually distinct painterly 1600x900 WebP battle terrain maps
from existing painted micro-textures in public/assets/images/ using pure
Python 3 stdlib + Pillow (no numpy), plus a 3x3 QA contact sheet.

Playable battlefield [0..1600, 0..960] maps to normalized region:
  u in [0.265..0.735], v in [0.252..0.747]
when stretched over (3400x1940) centered at (800, 480).
"""
from __future__ import annotations

import math
import pathlib
from typing import Callable, List, Tuple

from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter, ImageFont, ImageOps

REPO_ROOT = pathlib.Path(__file__).resolve().parent.parent
IMG_DIR = REPO_ROOT / "public" / "assets" / "images"
OUT_DIR = IMG_DIR / "terrains"
ARTIFACT_DIR = pathlib.Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/c22d3790-ed04-43d8-80d2-7716af2f08b5"
)
CONTACT_PATH = ARTIFACT_DIR / "screenshots" / "scenarios_v10" / "00_terrains_contact_sheet.png"

OUT_W, OUT_H = 1600, 900
CW, CH = 240, 135  # Coarse field resolution for fast pure-Python fBm


def hash2(ix: int, iy: int, seed: int) -> float:
    n = (ix * 374761393 + iy * 668265263 + seed * 1442695041) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    n = n ^ (n >> 16)
    return n / 4294967295.0


def smoothstep(t: float) -> float:
    if t <= 0.0:
        return 0.0
    if t >= 1.0:
        return 1.0
    return t * t * (3.0 - 2.0 * t)


def value_noise(x: float, y: float, seed: int) -> float:
    ix = math.floor(x)
    iy = math.floor(y)
    fx = smoothstep(x - ix)
    fy = smoothstep(y - iy)
    v00 = hash2(ix, iy, seed)
    v10 = hash2(ix + 1, iy, seed)
    v01 = hash2(ix, iy + 1, seed)
    v11 = hash2(ix + 1, iy + 1, seed)
    top = v00 + (v10 - v00) * fx
    bot = v01 + (v11 - v01) * fx
    return top + (bot - top) * fy


def fbm(x: float, y: float, seed: int, octaves: int = 4) -> float:
    val = 0.0
    amp = 0.5
    freq = 1.0
    norm = 0.0
    for o in range(octaves):
        val += value_noise(x * freq, y * freq, seed + o * 97) * amp
        norm += amp
        amp *= 0.5
        freq *= 2.03
    return val / norm


def clamp01(x: float) -> float:
    return 0.0 if x < 0.0 else (1.0 if x > 1.0 else x)


def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


def build_height_grid(fn: Callable[[float, float], float]) -> List[float]:
    data = [0.0] * (CW * CH)
    for y in range(CH):
        v = y / (CH - 1)
        row = y * CW
        for x in range(CW):
            u = x / (CW - 1)
            data[row + x] = clamp01(fn(u, v))
    return data


def grid_to_L(data: List[float], blur: float = 1.2) -> Image.Image:
    im = Image.new("L", (CW, CH))
    im.putdata([int(clamp01(v) * 255) for v in data])
    im = im.resize((OUT_W, OUT_H), Image.Resampling.BICUBIC)
    if blur > 0:
        im = im.filter(ImageFilter.GaussianBlur(blur))
    return im


def hillshade_image(height: List[float], strength: float = 4.2, bias: float = 0.52) -> Image.Image:
    """Directional upper-left sunlight hillshading converted to neutral soft multiply map."""
    out = [128] * (CW * CH)
    for y in range(CH):
        ym = max(0, y - 1)
        yp = min(CH - 1, y + 1)
        for x in range(CW):
            xm = max(0, x - 1)
            xp = min(CW - 1, x + 1)
            dx = (height[y * CW + xp] - height[y * CW + xm]) * strength
            dy = (height[yp * CW + x] - height[ym * CW + x]) * strength
            # Light from upper-left (-0.7, -0.7, 0.7)
            shade = bias + (-dx * 0.72 - dy * 0.72) * 0.45
            out[y * CW + x] = int(clamp01(shade) * 255)
    im = Image.new("L", (CW, CH))
    im.putdata(out)
    im = im.resize((OUT_W, OUT_H), Image.Resampling.BICUBIC)
    im = im.filter(ImageFilter.GaussianBlur(1.4))
    return Image.merge("RGB", (im, im, im))


def apply_hillshade(base: Image.Image, h_grid: List[float], strength: float = 4.5, alpha: float = 0.62) -> Image.Image:
    hs = hillshade_image(h_grid, strength=strength, bias=0.52)
    # Soft-light style blending centered around mid-gray (128)
    blended = ImageChops.soft_light(base, hs)
    return Image.blend(base, blended, alpha)


def tint_image(im: Image.Image, rgb: Tuple[int, int, int], strength: float = 0.5) -> Image.Image:
    solid = Image.new("RGB", im.size, rgb)
    mult = ImageChops.multiply(im, solid)
    return Image.blend(im, mult, strength)


def colorize_from_src(src: Image.Image, dark: Tuple[int, int, int], mid: Tuple[int, int, int], light: Tuple[int, int, int], blend: float = 0.65) -> Image.Image:
    gray = ImageOps.grayscale(src)
    gray = ImageOps.autocontrast(gray, cutoff=2)
    mapped = ImageOps.colorize(gray, black=dark, mid=mid, white=light, midpoint=132)
    return Image.blend(src, mapped, blend)


def tile_crop(im: Image.Image, box: Tuple[float, float, float, float], flip_x: bool = False, flip_y: bool = False, rot180: bool = False) -> Image.Image:
    w, h = im.size
    crop = im.crop((int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h)))
    if flip_x:
        crop = ImageOps.mirror(crop)
    if flip_y:
        crop = ImageOps.flip(crop)
    if rot180:
        crop = crop.rotate(180)
    return crop.resize((OUT_W, OUT_H), Image.Resampling.BICUBIC)


_TILE_SEQ = 0


def build_seamless_tile(
    im: Image.Image,
    box: Tuple[float, float, float, float],
    tiles_x: int = 2,
    tiles_y: int = 2,
) -> Image.Image:
    """Create an organic non-symmetric painterly plate by noise-blending two varied un-mirrored crops."""
    global _TILE_SEQ
    _TILE_SEQ += 1
    seed = 1000 + _TILE_SEQ * 73 + tiles_x * 11 + tiles_y * 17
    w, h = im.size
    bw = box[2] - box[0]
    bh = box[3] - box[1]
    crop_a = im.crop((int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h))).resize(
        (OUT_W, OUT_H), Image.Resampling.BICUBIC
    )
    # Second offset/zoomed crop from a shifted window inside the source texture (rotated 180 if large)
    sub_w = bw * 0.72
    sub_h = bh * 0.72
    ox = box[0] + (bw - sub_w) * (0.2 + 0.6 * hash2(_TILE_SEQ, 1, seed))
    oy = box[1] + (bh - sub_h) * (0.2 + 0.6 * hash2(_TILE_SEQ, 2, seed))
    crop_b = im.crop((int(ox * w), int(oy * h), int((ox + sub_w) * w), int((oy + sub_h) * h)))
    if _TILE_SEQ % 2 == 0:
        crop_b = crop_b.rotate(180)
    crop_b = crop_b.resize((OUT_W, OUT_H), Image.Resampling.BICUBIC)
    # Blend asymmetrically with low-frequency fBm mask (no straight seams, no mirror axis)
    mask = grid_to_L(
        build_height_grid(lambda u, v, s=seed: smoothstep((fbm(u * 3.8, v * 3.8, s, 3) - 0.36) / 0.30)),
        blur=5.0,
    )
    return Image.composite(crop_b, crop_a, mask)


def load_sources() -> dict[str, Image.Image]:
    return {
        "plains": Image.open(IMG_DIR / "battle_terrain_plains.jpg").convert("RGB"),
        "desert": Image.open(IMG_DIR / "battle_terrain_desert.jpg").convert("RGB"),
        "med": Image.open(IMG_DIR / "tex_land_mediterranean.jpg").convert("RGB"),
        "north": Image.open(IMG_DIR / "tex_land_forest_north.jpg").convert("RGB"),
        "ocean": Image.open(IMG_DIR / "tex_ocean_mediterranean.jpg").convert("RGB"),
    }


def make_water_plate(ocean_src: Image.Image, deep: Tuple[int, int, int], light: Tuple[int, int, int], blend: float = 0.65) -> Image.Image:
    w = build_seamless_tile(ocean_src, (0.04, 0.04, 0.96, 0.96), tiles_x=2, tiles_y=2)
    return colorize_from_src(w, dark=deep, mid=(int((deep[0]+light[0])/2), int((deep[1]+light[1])/2), int((deep[2]+light[2])/2)), light=light, blend=blend)


# ---------------------------------------------------------------------------
# 9 DISTINCT REGIONAL THEMES
# ---------------------------------------------------------------------------

def gen_tuscan_lakeshore(src: dict[str, Image.Image]) -> Image.Image:
    # Base: warm olive-moss lakeside terrace from inner plains + north forest
    terrace = colorize_from_src(
        tile_crop(src["north"], (0.08, 0.12, 0.88, 0.88), flip_x=False),
        dark=(38, 48, 28), mid=(96, 108, 62), light=(158, 152, 98), blend=0.58,
    )
    wood_hills = colorize_from_src(
        build_seamless_tile(src["north"], (0.05, 0.05, 0.95, 0.90), 2, 2),
        dark=(24, 34, 20), mid=(58, 74, 42), light=(102, 114, 68), blend=0.52,
    )
    lake_water = make_water_plate(src["ocean"], deep=(26, 56, 72), light=(118, 152, 168), blend=0.70)
    road_plate = colorize_from_src(
        build_seamless_tile(src["plains"], (0.20, 0.20, 0.80, 0.80), 2, 2),
        dark=(122, 112, 92), mid=(176, 164, 138), light=(214, 204, 178), blend=0.68,
    )
    mud_bank = colorize_from_src(
        build_seamless_tile(src["med"], (0.10, 0.10, 0.90, 0.90), 2, 2),
        dark=(56, 48, 34), mid=(102, 88, 62), light=(146, 128, 92), blend=0.65,
    )

    h_grid = build_height_grid(lambda u, v: fbm(u * 4.5, v * 4.5, 101, 4) * (0.45 + 0.55 * clamp01((0.46 - v) * 2.4)))
    wood_mask = grid_to_L(build_height_grid(lambda u, v: smoothstep((0.39 + (fbm(u * 5.0, v * 3.0, 112, 3) - 0.5) * 0.10 - v) / 0.11)))
    lake_mask = grid_to_L(build_height_grid(lambda u, v: smoothstep((v - (0.715 + (fbm(u * 5.2, 2.1, 131, 3) - 0.5) * 0.095)) / 0.032)), blur=1.6)
    bank_mask = grid_to_L(build_height_grid(lambda u, v: smoothstep((v - (0.682 + (fbm(u * 5.2, 2.1, 131, 3) - 0.5) * 0.095)) / 0.038)), blur=2.0)

    def road_v(u: float) -> float:
        return 0.565 + math.sin(u * 5.2 + 0.6) * 0.022 + math.sin(u * 11.0) * 0.006

    road_mask = grid_to_L(build_height_grid(lambda u, v: smoothstep((0.022 - abs(v - road_v(u))) / 0.011)), blur=1.0)

    out = Image.composite(wood_hills, terrace, wood_mask)
    out = apply_hillshade(out, h_grid, strength=6.2, alpha=0.70)
    out = Image.composite(road_plate, out, road_mask)
    out = Image.composite(mud_bank, out, bank_mask)
    out = Image.composite(lake_water, out, lake_mask)

    # Subtle misty dawn coolness across the Tuscan lake & lower valley
    mist = Image.new("RGB", (OUT_W, OUT_H), (196, 206, 208))
    mist_mask = grid_to_L(build_height_grid(lambda u, v: clamp01((v - 0.58) * 0.85) * (0.28 + 0.25 * fbm(u * 3.0, v * 3.0, 149, 3))), blur=4.0)
    out = Image.composite(Image.blend(out, mist, 0.34), out, mist_mask)
    return out


def gen_apulia_plains(src: dict[str, Image.Image]) -> Image.Image:
    wheat_plate = colorize_from_src(
        build_seamless_tile(src["plains"], (0.16, 0.16, 0.84, 0.84), 2, 2),
        dark=(128, 96, 44), mid=(198, 162, 86), light=(234, 206, 134), blend=0.68,
    )
    plowed_plate = colorize_from_src(
        build_seamless_tile(src["med"], (0.10, 0.10, 0.90, 0.90), 2, 2),
        dark=(88, 56, 32), mid=(152, 102, 58), light=(196, 142, 88), blend=0.68,
    )
    pasture_plate = colorize_from_src(
        tile_crop(src["plains"], (0.12, 0.15, 0.88, 0.88), flip_x=True),
        dark=(92, 88, 44), mid=(152, 140, 74), light=(204, 186, 112), blend=0.52,
    )
    river_water = make_water_plate(src["ocean"], deep=(32, 76, 86), light=(108, 166, 168), blend=0.68)
    bank_grass = colorize_from_src(
        build_seamless_tile(src["north"], (0.10, 0.10, 0.90, 0.90), 2, 2),
        dark=(46, 68, 30), mid=(92, 122, 56), light=(140, 162, 84), blend=0.62,
    )

    # Angled parallel harvest furrow lines over wheat plate
    furrows = Image.new("L", (OUT_W, OUT_H), 128)
    fd = ImageDraw.Draw(furrows)
    for k in range(-900, OUT_W + 900, 11):
        shade = 114 if (k // 11) % 2 == 0 else 142
        fd.line((k, 0, k + 340, OUT_H), fill=shade, width=3)
    wheat_plate = ImageChops.soft_light(wheat_plate, Image.merge("RGB", (furrows, furrows, furrows)))

    # Patchwork agricultural plots (angled rotated grid)
    plot_wheat = grid_to_L(build_height_grid(lambda u, v: (
        0.0 if v < 0.23 else
        (0.88 if (int((u * 1.1 + v * 0.35) * 6.0) + int((v * 1.1 - u * 0.25) * 5.0)) % 3 == 0 else 0.0)
        * (0.65 + 0.35 * fbm(u * 8.0, v * 8.0, 204, 3))
    )), blur=3.0)
    plot_plowed = grid_to_L(build_height_grid(lambda u, v: (
        0.0 if v < 0.23 else
        (0.85 if (int((u * 1.1 + v * 0.35) * 6.0) + int((v * 1.1 - u * 0.25) * 5.0)) % 3 == 1 else 0.0)
        * (0.60 + 0.40 * fbm(u * 7.5, v * 7.5, 221, 3))
    )), blur=3.0)

    def aufidus_v(u: float) -> float:
        return 0.165 + math.sin(u * 4.6 + 0.4) * 0.036 + math.cos(u * 9.0) * 0.012

    bank_mask = grid_to_L(build_height_grid(lambda u, v: smoothstep((0.068 - abs(v - aufidus_v(u))) / 0.025)), blur=2.2)
    water_mask = grid_to_L(build_height_grid(lambda u, v: smoothstep((0.042 - abs(v - aufidus_v(u))) / 0.010)), blur=1.2)

    h_grid = build_height_grid(lambda u, v: fbm(u * 4.2, v * 4.2, 233, 4) * 0.55)
    out = Image.composite(wheat_plate, pasture_plate, plot_wheat)
    out = Image.composite(plowed_plate, out, plot_plowed)
    # Soft pale dusty farm track cutting diagonally across Apulian plain
    track_mask = grid_to_L(build_height_grid(lambda u, v: smoothstep((0.014 - abs(v - (0.58 - (u - 0.5) * 0.24 + math.sin(u * 6.0) * 0.018))) / 0.008)), blur=1.8)
    dust = Image.new("RGB", (OUT_W, OUT_H), (218, 194, 146))
    out = Image.composite(Image.blend(out, dust, 0.50), out, track_mask)
    out = Image.composite(bank_grass, out, bank_mask)
    out = Image.composite(river_water, out, water_mask)
    out = apply_hillshade(out, h_grid, strength=2.8, alpha=0.45)
    return out


def gen_tunisia_steppe(src: dict[str, Image.Image]) -> Image.Image:
    # 100% arid red-ochre / burnt-sienna North African interior — ZERO water, ZERO green!
    base_tile = build_seamless_tile(src["desert"], (0.04, 0.06, 0.58, 0.62), 2, 2)
    clay_plate = colorize_from_src(
        base_tile,
        dark=(122, 66, 36), mid=(188, 122, 68), light=(228, 174, 114), blend=0.72,
    )
    dune_plate = colorize_from_src(
        tile_crop(src["desert"], (0.0, 0.0, 0.52, 0.52), flip_x=True, flip_y=True),
        dark=(138, 76, 40), mid=(204, 136, 78), light=(240, 190, 128), blend=0.76,
    )
    scree_plate = colorize_from_src(
        build_seamless_tile(src["med"], (0.14, 0.14, 0.86, 0.86), 2, 2),
        dark=(94, 52, 30), mid=(152, 92, 54), light=(196, 136, 88), blend=0.78,
    )

    h_grid = build_height_grid(lambda u, v: (
        fbm(u * 5.2, v * 5.2, 307, 4) * 0.60 +
        0.40 * clamp01(abs(u - 0.5) * 1.45 + abs(v - 0.5) * 0.9 - 0.25)
    ))
    ridge_mask = grid_to_L(build_height_grid(lambda u, v: smoothstep((
        abs(u - 0.5) * 1.15 + abs(v - 0.5) * 0.85 + (fbm(u * 4.5, v * 4.5, 319, 3) - 0.5) * 0.35 - 0.48
    ) / 0.18)), blur=3.0)
    scree_mask = grid_to_L(build_height_grid(lambda u, v: smoothstep((
        fbm(u * 7.0, v * 7.0, 331, 4) - 0.54
    ) / 0.16)), blur=1.6)

    out = Image.composite(dune_plate, clay_plate, ridge_mask)
    out = Image.composite(scree_plate, out, scree_mask)
    # Subtle sun-baked clay crack striations across center
    cracks = Image.new("L", (OUT_W, OUT_H), 128)
    cd = ImageDraw.Draw(cracks)
    for i in range(65):
        cx = int(hash2(i, 1, 347) * OUT_W)
        cy = int(hash2(i, 2, 347) * OUT_H)
        ang = hash2(i, 3, 347) * math.pi
        ln = 24 + hash2(i, 4, 347) * 58
        cd.line((cx, cy, cx + math.cos(ang) * ln, cy + math.sin(ang) * ln), fill=98, width=2)
    cracks = cracks.filter(ImageFilter.GaussianBlur(0.8))
    out = ImageChops.soft_light(out, Image.merge("RGB", (cracks, cracks, cracks)))
    out = apply_hillshade(out, h_grid, strength=4.8, alpha=0.60)
    # Warm sunlit Maghreb boost
    out = ImageEnhance.Color(out).enhance(1.12)
    return out


def gen_nile_delta(src: dict[str, Image.Image]) -> Image.Image:
    # Polar opposite of Zama: pale-gold Egyptian dunes framing a LUSH EMERALD Nile floodplain + dark silt corridor!
    gold_dunes = colorize_from_src(
        build_seamless_tile(src["desert"], (0.02, 0.02, 0.44, 0.44), 2, 2),
        dark=(186, 148, 80), mid=(228, 198, 128), light=(250, 232, 174), blend=0.72,
    )
    lush_nile = colorize_from_src(
        build_seamless_tile(src["north"], (0.06, 0.06, 0.94, 0.94), 2, 2),
        dark=(36, 74, 28), mid=(78, 126, 52), light=(132, 172, 82), blend=0.68,
    )
    bright_crops = colorize_from_src(
        build_seamless_tile(src["plains"], (0.18, 0.18, 0.82, 0.82), 2, 2),
        dark=(46, 86, 32), mid=(106, 152, 62), light=(162, 198, 96), blend=0.72,
    )
    black_silt = colorize_from_src(
        build_seamless_tile(src["med"], (0.15, 0.15, 0.85, 0.85), 2, 2),
        dark=(42, 38, 24), mid=(74, 68, 44), light=(108, 100, 66), blend=0.76,
    )

    # Undulating irrigated floodplain mask: wide emerald band u in [0.24..0.76]
    def flood_val(u: float, v: float) -> float:
        wobble = (fbm(u * 4.0, v * 5.0, 409, 3) - 0.5) * 0.11
        dist = abs(u - 0.5) + wobble
        return smoothstep((0.285 - dist) / 0.085)

    flood_mask = grid_to_L(build_height_grid(flood_val), blur=4.0)

    # Organic warped lush meadow & irrigated patch variation inside the Nile floodplain
    crop_mask = grid_to_L(build_height_grid(lambda u, v: (
        flood_val(u, v)
        * smoothstep((fbm(u * 7.2, v * 5.6, 415, 4) - 0.42) / 0.28)
        * smoothstep((abs(u - 0.5) - 0.055) / 0.04)
    )), blur=2.8)

    # Fertile dark Nile black-earth silt ribbon along central corridor (around live dynamic river)
    silt_mask = grid_to_L(build_height_grid(lambda u, v: (
        smoothstep((0.052 - abs(u - (0.5 + math.sin(v * 6.0) * 0.015) + (fbm(u * 6.0, v * 6.0, 421, 3) - 0.5) * 0.025)) / 0.028)
    )), blur=3.0)

    out = Image.composite(lush_nile, gold_dunes, flood_mask)
    out = Image.composite(bright_crops, out, crop_mask)
    out = Image.composite(black_silt, out, silt_mask)

    # Thin organic turquoise irrigation feeder canals branching outward from Nile floodplain
    canal_layer = Image.new("RGBA", (OUT_W, OUT_H), (0, 0, 0, 0))
    cd = ImageDraw.Draw(canal_layer)
    for idx_c, y_frac in enumerate((0.33, 0.45, 0.57, 0.68)):
        y0 = int(y_frac * OUT_H)
        l_pts = [
            (int(0.47 * OUT_W), y0),
            (int(0.41 * OUT_W), y0 + (12 if idx_c % 2 == 0 else -10)),
            (int(0.35 * OUT_W), y0 + (4 if idx_c % 2 == 0 else 14)),
            (int(0.29 * OUT_W), y0 + (22 if idx_c % 2 == 0 else -6)),
        ]
        r_pts = [
            (int(0.53 * OUT_W), y0 + 6),
            (int(0.59 * OUT_W), y0 + (-8 if idx_c % 2 == 0 else 12)),
            (int(0.65 * OUT_W), y0 + (8 if idx_c % 2 == 0 else -6)),
            (int(0.71 * OUT_W), y0 + (-14 if idx_c % 2 == 0 else 16)),
        ]
        cd.line(l_pts, fill=(46, 162, 174, 130), width=4, joint="curve")
        cd.line(l_pts, fill=(148, 222, 220, 88), width=2, joint="curve")
        cd.line(r_pts, fill=(46, 162, 174, 130), width=4, joint="curve")
        cd.line(r_pts, fill=(148, 222, 220, 88), width=2, joint="curve")
    canal_layer = canal_layer.filter(ImageFilter.GaussianBlur(0.9))
    out = Image.alpha_composite(out.convert("RGBA"), canal_layer).convert("RGB")

    h_grid = build_height_grid(lambda u, v: (
        fbm(u * 6.0, v * 6.0, 439, 4) * 0.45 + 0.55 * (1.0 - flood_val(u, v))
    ))
    out = apply_hillshade(out, h_grid, strength=3.6, alpha=0.52)
    return out


def gen_greek_highlands(src: dict[str, Image.Image]) -> Image.Image:
    # Cool silver-grey karst limestone ridges ("Cabecas de Cao") + sparse grey-olive maquis
    karst_light = colorize_from_src(
        build_seamless_tile(src["med"], (0.06, 0.06, 0.94, 0.94), 2, 2),
        dark=(84, 86, 80), mid=(148, 148, 136), light=(208, 206, 194), blend=0.80,
    )
    karst_shadow = colorize_from_src(
        build_seamless_tile(src["north"], (0.12, 0.12, 0.88, 0.88), 2, 2),
        dark=(56, 60, 54), mid=(102, 108, 92), light=(152, 156, 138), blend=0.82,
    )
    maquis_val = colorize_from_src(
        tile_crop(src["plains"], (0.14, 0.14, 0.86, 0.86), flip_y=True),
        dark=(66, 74, 54), mid=(114, 120, 88), light=(162, 162, 128), blend=0.72,
    )

    def ridge_h(u: float, v: float) -> float:
        # Dramatic diagonal SW -> NE limestone mountain ridges
        diag = math.sin((u * 0.85 - v * 0.95) * 14.0 + fbm(u * 4.5, v * 4.5, 503, 3) * 3.8)
        ridge = 0.5 + 0.5 * diag
        return ridge * 0.65 + fbm(u * 7.0, v * 7.0, 521, 4) * 0.35

    h_grid = build_height_grid(ridge_h)
    rock_mask = grid_to_L(build_height_grid(lambda u, v: smoothstep((ridge_h(u, v) - 0.42) / 0.28)), blur=1.8)
    crest_mask = grid_to_L(build_height_grid(lambda u, v: smoothstep((ridge_h(u, v) - 0.68) / 0.16)), blur=1.2)

    out = Image.composite(karst_shadow, maquis_val, rock_mask)
    out = Image.composite(karst_light, out, crest_mask)
    out = apply_hillshade(out, h_grid, strength=7.8, alpha=0.78)
    out = ImageEnhance.Color(out).enhance(0.75)
    return out


def gen_anatolia_valley(src: dict[str, Image.Image]) -> Image.Image:
    # Stormy rain-darkened Anatolian olive-umber floodplain + wet churned mud + subtle slate puddles
    overcast_plain = colorize_from_src(
        tile_crop(src["plains"], (0.10, 0.10, 0.90, 0.90), flip_x=True, flip_y=True),
        dark=(38, 38, 28), mid=(84, 80, 58), light=(128, 120, 88), blend=0.68,
    )
    wet_mud = colorize_from_src(
        build_seamless_tile(src["med"], (0.08, 0.08, 0.92, 0.92), 2, 2),
        dark=(34, 28, 20), mid=(74, 62, 46), light=(116, 98, 74), blend=0.72,
    )
    puddle_col = make_water_plate(src["ocean"], deep=(52, 58, 60), light=(96, 106, 110), blend=0.88)

    mud_mask = grid_to_L(build_height_grid(lambda u, v: (
        smoothstep((0.28 - abs(v - 0.50) + (fbm(u * 6.0, v * 6.0, 607, 4) - 0.5) * 0.22) / 0.14)
    )), blur=2.8)
    puddle_mask = grid_to_L(build_height_grid(lambda u, v: (
        smoothstep((fbm(u * 10.5, v * 9.5, 619, 4) - 0.70) / 0.06) *
        smoothstep((0.30 - abs(v - 0.50)) / 0.12)
    )), blur=1.6)

    h_grid = build_height_grid(lambda u, v: fbm(u * 5.0, v * 5.0, 641, 4) * 0.6)
    out = Image.composite(wet_mud, overcast_plain, mud_mask)
    out = apply_hillshade(out, h_grid, strength=4.2, alpha=0.58)
    out = Image.composite(Image.blend(out, puddle_col, 0.42), out, puddle_mask)
    out = ImageEnhance.Brightness(out).enhance(0.86)
    return out


def gen_macedon_foothills(src: dict[str, Image.Image]) -> Image.Image:
    # Warm golden-bronze Macedonian upland grass + reddish-slate rocky scree terraces
    amber_grass = colorize_from_src(
        build_seamless_tile(src["plains"], (0.14, 0.14, 0.86, 0.86), 2, 2),
        dark=(88, 68, 36), mid=(164, 132, 76), light=(218, 184, 114), blend=0.64,
    )
    red_scree = colorize_from_src(
        tile_crop(src["med"], (0.05, 0.05, 0.95, 0.95), rot180=True),
        dark=(74, 52, 42), mid=(132, 98, 78), light=(184, 146, 116), blend=0.72,
    )
    dry_ridge = colorize_from_src(
        build_seamless_tile(src["desert"], (0.12, 0.12, 0.62, 0.62), 2, 2),
        dark=(104, 80, 48), mid=(176, 142, 90), light=(222, 188, 128), blend=0.65,
    )

    # Terraced hills on upper-right and lower-left flanks
    def foothill_h(u: float, v: float) -> float:
        flank = clamp01((u * 0.7 + (1.0 - v) * 0.6 - 0.55) * 1.6) + clamp01(((1.0 - u) * 0.7 + v * 0.6 - 0.55) * 1.6)
        raw = flank * 0.55 + fbm(u * 5.2, v * 5.2, 709, 4) * 0.45
        # Subtle stepped geological strata feel
        return clamp01(raw * 0.75 + (math.floor(raw * 6.0) / 6.0) * 0.25)

    h_grid = build_height_grid(foothill_h)
    scree_mask = grid_to_L(build_height_grid(lambda u, v: smoothstep((foothill_h(u, v) - 0.50) / 0.22)), blur=2.2)
    ridge_mask = grid_to_L(build_height_grid(lambda u, v: smoothstep((foothill_h(u, v) - 0.68) / 0.18)), blur=2.6)

    out = Image.composite(red_scree, amber_grass, scree_mask)
    out = Image.composite(dry_ridge, out, ridge_mask)
    out = apply_hillshade(out, h_grid, strength=6.6, alpha=0.72)
    return out


def gen_gallic_siege(src: dict[str, Image.Image]) -> Image.Image:
    # Deep emerald-moss Gallic forest plateau + rain-mud lanes + Roman earthwork ditches/ramparts
    moss_floor = colorize_from_src(
        build_seamless_tile(src["north"], (0.04, 0.04, 0.96, 0.96), 2, 2),
        dark=(26, 42, 20), mid=(58, 86, 42), light=(102, 130, 68), blend=0.62,
    )
    mud_plate = colorize_from_src(
        build_seamless_tile(src["med"], (0.12, 0.12, 0.88, 0.88), 2, 2),
        dark=(44, 32, 20), mid=(84, 62, 42), light=(126, 98, 68), blend=0.74,
    )
    rampart_earth = colorize_from_src(
        build_seamless_tile(src["plains"], (0.18, 0.18, 0.82, 0.82), 2, 2),
        dark=(62, 48, 30), mid=(114, 90, 58), light=(160, 132, 92), blend=0.68,
    )

    # Curved organic Roman siege earthwork ditches & ramparts framing north & south flanks
    def north_line(u: float) -> float:
        return 0.238 + math.sin(u * math.pi) * 0.032 + (fbm(u * 6.0, 1.3, 817, 2) - 0.5) * 0.022

    def south_line(u: float) -> float:
        return 0.768 - math.sin(u * math.pi) * 0.030 + (fbm(u * 6.0, 7.9, 823, 2) - 0.5) * 0.022

    def trench_h(u: float, v: float) -> float:
        base = fbm(u * 5.0, v * 5.0, 811, 4) * 0.45
        dn = abs(v - north_line(u))
        ds = abs(v - south_line(u))
        d = min(dn, ds)
        if d < 0.014:
            base -= 0.32 * (1.0 - d / 0.014)  # Ditch
        elif d < 0.032:
            base += 0.28 * (1.0 - abs(d - 0.022) / 0.010)  # Raised rampart mound
        return base

    h_grid = build_height_grid(trench_h)
    mud_mask = grid_to_L(build_height_grid(lambda u, v: (
        smoothstep((0.065 - abs(v - (0.50 + math.sin(u * 4.5) * 0.035))) / 0.030) * 0.72 +
        smoothstep((fbm(u * 8.0, v * 8.0, 829, 3) - 0.58) / 0.14) * 0.50
    )), blur=2.5)
    rampart_mask = grid_to_L(build_height_grid(lambda u, v: (
        smoothstep((0.026 - min(abs(v - north_line(u)), abs(v - south_line(u)))) / 0.012)
    )), blur=1.2)

    out = Image.composite(mud_plate, moss_floor, mud_mask)
    out = Image.composite(rampart_earth, out, rampart_mask)
    out = apply_hillshade(out, h_grid, strength=6.4, alpha=0.72)
    out = ImageEnhance.Brightness(out).enhance(0.88)
    return out


def gen_northern_forest(src: dict[str, Image.Image]) -> Image.Image:
    # Primeval Celtic/Germanic forest clearing & heather moorland (NO Roman siege works)
    deep_woods = colorize_from_src(
        build_seamless_tile(src["north"], (0.04, 0.04, 0.96, 0.96), 2, 2),
        dark=(24, 42, 20), mid=(60, 92, 46), light=(108, 138, 72), blend=0.58,
    )
    heather = colorize_from_src(
        tile_crop(src["north"], (0.12, 0.14, 0.88, 0.88), flip_x=True, flip_y=True),
        dark=(56, 46, 38), mid=(102, 82, 68), light=(148, 122, 98), blend=0.68,
    )
    clearing_moss = colorize_from_src(
        tile_crop(src["plains"], (0.18, 0.18, 0.82, 0.82), flip_x=True),
        dark=(46, 66, 32), mid=(96, 124, 62), light=(146, 168, 92), blend=0.62,
    )

    h_grid = build_height_grid(lambda u, v: fbm(u * 5.0, v * 5.0, 907, 4))
    clearing_mask = grid_to_L(build_height_grid(lambda u, v: (
        smoothstep((0.40 - math.hypot((u - 0.5) * 1.15, (v - 0.5) * 1.25) + (fbm(u * 5.0, v * 5.0, 919, 3) - 0.5) * 0.22) / 0.14)
    )), blur=3.2)
    heather_mask = grid_to_L(build_height_grid(lambda u, v: (
        smoothstep((fbm(u * 6.5, v * 6.5, 937, 4) - 0.52) / 0.18) * 0.82
    )), blur=2.4)
    trail_mask = grid_to_L(build_height_grid(lambda u, v: (
        smoothstep((0.016 - abs(v - (0.50 + math.sin(u * 5.5) * 0.045))) / 0.009)
    )), blur=1.6)
    trail = Image.new("RGB", (OUT_W, OUT_H), (112, 92, 66))

    out = Image.composite(clearing_moss, deep_woods, clearing_mask)
    out = Image.composite(heather, out, heather_mask)
    out = Image.composite(Image.blend(out, trail, 0.55), out, trail_mask)
    out = apply_hillshade(out, h_grid, strength=4.8, alpha=0.60)
    return out


THEMES: List[Tuple[str, str, Callable[[dict[str, Image.Image]], Image.Image]]] = [
    ("tuscan_lakeshore", "Margem do Lago Etrusco (Trasimeno)", gen_tuscan_lakeshore),
    ("apulia_plains", "Planicie da Apulia (Canas / Roma)", gen_apulia_plains),
    ("tunisia_steppe", "Estepe Tunisiense (Zama / Cartago)", gen_tunisia_steppe),
    ("nile_delta", "Delta do Nilo (Nilo / Egito)", gen_nile_delta),
    ("greek_highlands", "Cordilheira Calcaria (Cinoscefalos)", gen_greek_highlands),
    ("anatolia_valley", "Vale do Rio Frigio (Magnesia)", gen_anatolia_valley),
    ("macedon_foothills", "Sopes da Macedonia (Pidna)", gen_macedon_foothills),
    ("gallic_siege", "Cerco de Alesia (Alesia)", gen_gallic_siege),
    ("northern_forest", "Floresta do Norte (Galia/Brit./Germ.)", gen_northern_forest),
]


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    CONTACT_PATH.parent.mkdir(parents=True, exist_ok=True)
    src = load_sources()

    cols, rows = 3, 3
    cell_w, cell_h = 560, 344
    sheet = Image.new("RGB", (cols * cell_w, rows * cell_h), (24, 18, 12))
    draw = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 14)
    except Exception:
        font = ImageFont.load_default()

    for idx, (slug, label, fn) in enumerate(THEMES):
        im = fn(src)
        out_path = OUT_DIR / f"terrain_{slug}.webp"
        im.save(out_path, "WEBP", quality=82, method=4)
        kb = out_path.stat().st_size / 1024.0
        print(f"  [OK] {out_path.name:34s} {im.size[0]}x{im.size[1]}  {kb:6.1f} KB")

        r, c = divmod(idx, cols)
        x0, y0 = c * cell_w, r * cell_h
        thumb = im.resize((cell_w - 16, cell_h - 40), Image.Resampling.LANCZOS)
        sheet.paste(thumb, (x0 + 8, y0 + 8))
        draw.rectangle((x0 + 8, y0 + 8, x0 + cell_w - 8, y0 + cell_h - 32), outline=(196, 158, 72), width=2)
        draw.text((x0 + 14, y0 + cell_h - 26), label, fill=(242, 224, 166), font=font)

    sheet.save(CONTACT_PATH, "PNG")
    print(f"Saved contact sheet: {CONTACT_PATH}")


if __name__ == "__main__":
    main()
