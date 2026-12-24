#!/usr/bin/env python3
"""
Gera o mapa geográfico histórico real do Mediterrâneo Antigo (264 a.C.)
com as 14 regiões históricas a partir de dados em domínio público:
  - Natural Earth 50m Land (ne_50m_land.geojson)
  - Natural Earth 50m Rivers & Lake Centerlines (ne_50m_rivers_lake_centerlines.geojson)

Execução:
  uv run --with shapely --with pillow python3 scripts/generate-historical-map.py

Saídas:
  - src/data/territories.json
  - /tmp/map_geometry_preview.png (validação visual)
"""

from __future__ import annotations

import json
import math
import pathlib
import sys
import urllib.request
from collections import deque
from typing import Any

from PIL import Image, ImageDraw
from shapely.geometry import (
    LineString,
    MultiLineString,
    MultiPolygon,
    Point,
    Polygon,
    box,
)
from shapely.ops import unary_union
from shapely.validation import make_valid

ROOT = pathlib.Path(__file__).resolve().parent.parent
CACHE_DIR = pathlib.Path("/tmp/ne_50m_cache")
OUT_JSON = ROOT / "src" / "data" / "territories.json"
PREVIEW_PNG = pathlib.Path("/tmp/map_geometry_preview.png")

NE_LAND_URL = (
    "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/"
    "geojson/ne_50m_land.geojson"
)
NE_RIVERS_URL = (
    "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/"
    "geojson/ne_50m_rivers_lake_centerlines.geojson"
)

WORLD_WIDTH = 3200
WORLD_HEIGHT = 2000
LON_MIN = -11.5
LON_MAX = 50.5
LAT_MIN = 24.5
LAT_MAX = 55.8

# Fronteiras geográficas compartilhadas (lon, lat) — garantem partição exata sem frestas.
PYRENEES = [
    (-1.8, 44.2),
    (-1.8, 43.45),
    (-0.5, 42.85),
    (1.0, 42.65),
    (2.2, 42.45),
    (3.3, 42.40),
    (4.2, 42.2),
]

RHINE = [
    (3.2, 53.0),
    (3.8, 52.3),
    (4.4, 51.95),
    (5.9, 51.85),
    (6.8, 51.2),
    (7.6, 50.35),
    (8.3, 49.95),
    (8.2, 49.0),
    (7.75, 48.55),
    (7.6, 47.55),
]

WESTERN_ALPS = [
    (7.6, 47.55),
    (6.9, 46.5),
    (6.85, 45.85),
    (6.7, 45.1),
    (7.0, 44.3),
    (7.45, 43.75),
    (7.8, 43.1),
]

NORTHERN_ALPS = [
    (7.6, 47.55),
    (9.5, 47.4),
    (10.5, 47.0),
    (11.5, 47.05),
    (12.8, 46.8),
    (13.7, 46.55),
]

ISTRIA = [
    (13.7, 46.55),
    (13.85, 45.7),
    (13.75, 45.55),
    (13.3, 45.1),
]

NORICUM = [
    (13.7, 46.55),
    (15.2, 46.9),
    (16.8, 47.4),
    (18.0, 47.8),
]

DANUBE = [
    (18.0, 47.8),
    (19.0, 46.2),
    (19.1, 45.3),
    (20.4, 44.8),
    (22.5, 44.6),
    (23.0, 43.8),
    (25.0, 43.7),
    (27.5, 44.1),
    (28.1, 45.1),
]

DACIA_NORTH_EAST = [
    (18.0, 47.8),
    (18.6, 49.3),
    (22.0, 49.2),
    (25.0, 48.6),
    (27.6, 47.5),
    (28.3, 46.2),
    (28.1, 45.1),
]

GERMANIA_EAST_NORTH = [
    (18.6, 49.3),
    (16.8, 50.6),
    (15.4, 52.4),
    (14.4, 54.05),
    (13.6, 54.55),
    (11.2, 54.5),
    (9.9, 54.82),
    (8.3, 54.9),
    (6.2, 53.7),
    (3.2, 53.0),
]

OLYMPUS = [
    (19.0, 39.3),
    (20.2, 39.65),
    (21.2, 39.75),
    (22.1, 40.0),
    (22.65, 39.95),
    (24.0, 39.6),
    (26.0, 39.5),
]

BOSPHORUS_NORTH = [
    (29.2, 41.6),
    (29.06, 41.15),
    (27.5, 40.55),
    (26.25, 40.05),
    (26.0, 39.5),
]

BOSPHORUS_SOUTH = [
    (26.0, 39.5),
    (26.4, 38.4),
    (26.9, 37.2),
    (27.9, 36.5),
    (28.6, 35.6),
]

BOSPHORUS_AEGEAN = BOSPHORUS_NORTH + BOSPHORUS_SOUTH[1:]

TAURUS_WEST = [
    (35.8, 36.4),
    (36.2, 36.9),
    (37.1, 37.15),
    (38.2, 37.3),
]

TAURUS_EAST = [
    (38.2, 37.3),
    (39.8, 37.6),
    (41.8, 38.2),
]

CILICIA_SEA = [
    (35.8, 36.4),
    (35.2, 35.6),
    (34.9, 34.4),
]

EUPHRATES_BORDER = [
    (38.2, 37.3),
    (39.2, 36.2),
    (40.5, 35.3),
    (40.9, 34.4),
    (40.5, 33.4),
    (38.9, 32.6),
]

LEVANT_BORDER = [
    (34.7, 33.15),
    (35.6, 33.15),
    (36.6, 32.85),
    (38.9, 32.6),
]

SINAI_BORDER = [
    (33.9, 31.5),
    (34.3, 30.8),
    (34.95, 29.55),
]

# Fronteira Tunísia (Cabo Bon) vs Itália (Sicília / Sardenha)
TUNISIA_ITALY_SEA = [
    (7.5, 38.3),
    (11.5, 37.9),
    (11.8, 37.25),
    (14.5, 36.2),
]

# Fronteira Egito vs Norte da África (Cirenaica / Marmárica)
EGYPT_LIBYA = [
    (24.8, 33.2),
    (24.8, 32.3),
    (25.0, 31.5),
    (25.0, 28.5),
]


# Fronteira no Canal da Mancha (Dover <-> Calais)
CHANNEL_BORDER = [
    (-5.9, 49.5),
    (-1.0, 50.0),
    (1.55, 51.02),
    (2.5, 51.3),
]

# Fronteira no Mar Adriático e Jônico (Itália <-> Ilíria/Epiro)
ADRIATIC_SEA = [
    (13.3, 45.1),
    (15.0, 43.5),
    (18.0, 41.5),
    (19.1, 40.1),
]


def download_cached(url: str, filename: str) -> dict[str, Any]:
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    path = CACHE_DIR / filename
    if not path.exists():
        print(f"Downloading {url} -> {path}")
        req = urllib.request.Request(url, headers={"User-Agent": "ImperiumMapBuilder/1.0"})
        with urllib.request.urlopen(req, timeout=30) as resp:
            path.write_bytes(resp.read())
    return json.loads(path.read_text(encoding="utf-8"))


def ll_to_xy(lon: float, lat: float) -> tuple[float, float]:
    x = (lon - LON_MIN) / (LON_MAX - LON_MIN) * WORLD_WIDTH
    y = (LAT_MAX - lat) / (LAT_MAX - LAT_MIN) * WORLD_HEIGHT
    return (round(x, 1), round(y, 1))


def ll_list_to_xy(coords: list[tuple[float, float]]) -> list[dict[str, float]]:
    pts = [ll_to_xy(lon, lat) for lon, lat in coords]
    return [{"x": p[0], "y": p[1]} for p in pts]


def ring_to_ll_clean(ring) -> list[tuple[float, float]]:
    coords = [(float(x), float(y)) for x, y in ring.coords]
    if len(coords) > 1 and coords[0] == coords[-1]:
        coords = coords[:-1]
    return coords


def extract_polygons(geom) -> list[Polygon]:
    if geom.is_empty:
        return []
    geom = make_valid(geom)
    if isinstance(geom, Polygon):
        return [geom]
    if isinstance(geom, MultiPolygon):
        return list(geom.geoms)
    if hasattr(geom, "geoms"):
        out: list[Polygon] = []
        for g in geom.geoms:
            out.extend(extract_polygons(g))
        return out
    return []


def poly_area_px(poly: Polygon) -> float:
    ext = [ll_to_xy(lon, lat) for lon, lat in poly.exterior.coords]
    if len(ext) < 3:
        return 0.0
    return abs(Polygon(ext).area)


def simplify_poly_px(poly: Polygon, tol_px: float = 1.6) -> Polygon:
    # Converte tol_px para graus médios
    deg_per_px_x = (LON_MAX - LON_MIN) / WORLD_WIDTH
    deg_per_px_y = (LAT_MAX - LAT_MIN) / WORLD_HEIGHT
    tol_deg = tol_px * (deg_per_px_x + deg_per_px_y) * 0.5
    simp = poly.simplify(tol_deg, preserve_topology=True)
    return make_valid(simp)


def build_region_masks() -> dict[str, Polygon]:
    masks_ll: dict[str, list[tuple[float, float]]] = {
        "britania": [
            *CHANNEL_BORDER,
            (2.5, 55.2),
            (0.5, 55.2),
            (-1.4, 55.05),
            (-3.2, 54.95),
            (-4.7, 54.9),
            (-5.15, 53.6),
            (-5.7, 51.8),
        ],
        "hispania": [
            (-10.5, 44.5),
            (-1.8, 44.2),
            *PYRENEES[1:],
            (5.2, 40.5),
            (4.8, 38.5),
            (0.0, 36.6),
            (-5.6, 35.95),
            (-10.5, 35.95),
        ],
        "galia": [
            *CHANNEL_BORDER,
            (3.2, 53.0),
            *RHINE[1:],
            *WESTERN_ALPS[1:],
            (7.5, 42.9),
            (4.2, 42.2),
            *list(reversed(PYRENEES))[1:],
            (-6.0, 47.0),
        ],
        "germania": [
            *RHINE,
            *NORTHERN_ALPS[1:],
            *NORICUM[1:],
            (18.6, 49.3),
            *GERMANIA_EAST_NORTH[1:],
        ],
        "roma": [
            *list(reversed(WESTERN_ALPS)),
            *NORTHERN_ALPS[1:],
            *ISTRIA[1:],
            *ADRIATIC_SEA[1:],
            (18.2, 37.5),
            (15.6, 36.2),
            *list(reversed(TUNISIA_ITALY_SEA)),
            (7.5, 42.9),
        ],
        "dacia": [
            *DACIA_NORTH_EAST,
            *list(reversed(DANUBE))[1:],
        ],
        "macedonia": [
            *list(reversed(ISTRIA)),
            *NORICUM[1:],
            *DANUBE[1:],
            (29.7, 45.2),
            (30.5, 43.2),
            *BOSPHORUS_NORTH,
            *list(reversed(OLYMPUS))[1:],
            *list(reversed(ADRIATIC_SEA)),
        ],
        "grecia": [
            *OLYMPUS,
            *BOSPHORUS_SOUTH[1:],
            (27.5, 34.4),
            (22.5, 34.4),
            (19.5, 36.2),
        ],
        "asia_menor": [
            *list(reversed(BOSPHORUS_AEGEAN)),
            (34.0, 42.5),
            (41.5, 41.6),
            (41.6, 39.8),
            (41.8, 38.2),
            *list(reversed(TAURUS_EAST))[1:],
            *list(reversed(TAURUS_WEST))[1:],
            *CILICIA_SEA[1:],
            (31.5, 34.3),
        ],
        "siria": [
            *TAURUS_WEST,
            *EUPHRATES_BORDER[1:],
            *list(reversed(LEVANT_BORDER))[1:],
            (34.9, 34.4),
            *list(reversed(CILICIA_SEA))[1:],
        ],
        "mesopotamia": [
            *TAURUS_EAST,
            (43.8, 37.0),
            (45.4, 35.4),
            (46.8, 33.6),
            (47.6, 31.8),
            (47.2, 31.0),
            (45.6, 30.2),
            (42.8, 30.8),
            (40.5, 31.8),
            (38.9, 32.6),
            *list(reversed(EUPHRATES_BORDER))[1:],
        ],
        "judeia": [
            *LEVANT_BORDER,
            (38.2, 30.6),
            (36.2, 29.6),
            (34.95, 29.55),
            *list(reversed(SINAI_BORDER))[1:],
        ],
        "egito": [
            (24.8, 32.3),
            (33.9, 31.5),
            *SINAI_BORDER[1:],
            (36.8, 24.8),
            (25.0, 24.8),
            (25.0, 28.5),
            (25.0, 31.5),
        ],
        "cartago": [
            (-10.8, 35.95),
            (-5.6, 35.95),
            (0.0, 36.6),
            *TUNISIA_ITALY_SEA,
            (19.0, 34.0),
            *EGYPT_LIBYA,
            (19.0, 28.8),
            (12.0, 29.6),
            (6.0, 31.2),
            (0.0, 31.6),
            (-5.0, 30.8),
            (-10.8, 30.2),
        ],
    }

    masks: dict[str, Polygon] = {}
    for tid, pts in masks_ll.items():
        poly = make_valid(Polygon(pts))
        if not poly.is_valid:
            raise RuntimeError(f"Máscara inválida para {tid}")
        masks[tid] = poly
    return masks


# Metadados históricos das 14 regiões em 264 a.C.
REGION_SPECS: list[dict[str, Any]] = [
    {
        "id": "roma",
        "name": "Itália",
        "capitalCityName": "Roma",
        "regionLabel": "Roma • Península Itálica",
        "initialOwner": "rome",
        "isRome": True,
        "isCapital": True,
        "isCoastal": True,
        "terrain": "planicie",
        "biome": "mediterranean",
        "treeStyle": "cypress",
        "neighbors": ["galia", "germania", "macedonia", "grecia", "cartago"],
        "seaNeighbors": ["grecia", "cartago"],
        "cityLL": (12.5, 41.9),
        "portLL": (12.15, 41.65),
        "mountainsLL": [(13.5, 42.5, 0.92), (10.5, 44.4, 0.85), (15.6, 40.3, 0.78), (9.8, 46.2, 1.05)],
        "forestsLL": [(11.3, 43.3), (12.4, 44.6), (14.4, 41.3)],
        "initialStats": {
            "population": 6800,
            "wealth": 740,
            "agriculture": 760,
            "recruitmentCap": 420,
            "happiness": 82,
            "loyalty": 95,
            "culture": "romana",
            "taxLevel": "normal",
            "infrastructure": 3,
            "garrisonPower": 220,
            "buildings": ["estradas", "quarteis", "templos"],
        },
    },
    {
        "id": "galia",
        "name": "Gália",
        "capitalCityName": "Lugduno",
        "regionLabel": "Céltica Ocidental",
        "initialOwner": "gaul",
        "isRome": False,
        "isCapital": True,
        "isCoastal": True,
        "terrain": "floresta",
        "biome": "forest",
        "treeStyle": "pine",
        "neighbors": ["britania", "hispania", "germania", "roma"],
        "seaNeighbors": ["britania"],
        "cityLL": (3.2, 46.5),
        "portLL": (5.35, 43.25),
        "mountainsLL": [(3.0, 45.1, 0.82), (6.3, 45.5, 1.0)],
        "forestsLL": [(1.6, 47.6), (3.8, 48.9), (0.3, 45.2), (6.2, 48.1)],
        "initialStats": {
            "population": 3800,
            "wealth": 340,
            "agriculture": 360,
            "recruitmentCap": 260,
            "happiness": 74,
            "loyalty": 86,
            "culture": "gaulesa",
            "taxLevel": "normal",
            "infrastructure": 2,
            "garrisonPower": 160,
            "buildings": ["quarteis", "fazendas"],
        },
    },
    {
        "id": "hispania",
        "name": "Hispânia",
        "capitalCityName": "Tarraco",
        "regionLabel": "Península Ibérica",
        "initialOwner": "carthage",
        "isRome": False,
        "isCapital": False,
        "isCoastal": True,
        "terrain": "colina",
        "biome": "mediterranean",
        "treeStyle": "olive",
        "neighbors": ["galia", "cartago"],
        "seaNeighbors": ["cartago"],
        "cityLL": (-3.5, 40.3),
        "portLL": (-0.95, 37.58),
        "mountainsLL": [(-0.5, 42.6, 0.95), (-4.0, 41.2, 0.82), (-3.2, 37.2, 0.88)],
        "forestsLL": [(-6.5, 40.8), (-2.2, 38.9)],
        "initialStats": {
            "population": 3100,
            "wealth": 390,
            "agriculture": 310,
            "recruitmentCap": 210,
            "happiness": 72,
            "loyalty": 76,
            "culture": "iberica",
            "taxLevel": "normal",
            "infrastructure": 2,
            "garrisonPower": 140,
            "buildings": ["mercados", "portos"],
        },
    },
    {
        "id": "britania",
        "name": "Britânia",
        "capitalCityName": "Londínio",
        "regionLabel": "Ilha da Britânia",
        "initialOwner": "gaul",
        "isRome": False,
        "isCapital": False,
        "isCoastal": True,
        "terrain": "floresta",
        "biome": "forest",
        "treeStyle": "pine",
        "neighbors": ["galia"],
        "seaNeighbors": ["galia"],
        "cityLL": (-1.2, 52.0),
        "portLL": (1.32, 51.12),
        "mountainsLL": [(-3.6, 52.6, 0.78), (-2.1, 54.0, 0.76)],
        "forestsLL": [(-0.4, 52.6), (-2.3, 51.5)],
        "initialStats": {
            "population": 2200,
            "wealth": 230,
            "agriculture": 260,
            "recruitmentCap": 190,
            "happiness": 70,
            "loyalty": 74,
            "culture": "britanica",
            "taxLevel": "normal",
            "infrastructure": 1,
            "garrisonPower": 120,
            "buildings": ["fazendas"],
        },
    },
    {
        "id": "germania",
        "name": "Germânia",
        "capitalCityName": "Mogoncíaco",
        "regionLabel": "Florestas do Reno e Elba",
        "initialOwner": "gaul",
        "isRome": False,
        "isCapital": False,
        "isCoastal": True,
        "terrain": "floresta",
        "biome": "forest",
        "treeStyle": "pine",
        "neighbors": ["galia", "roma", "macedonia", "dacia"],
        "seaNeighbors": [],
        "cityLL": (10.4, 50.8),
        "portLL": (8.65, 53.85),
        "mountainsLL": [(11.5, 48.0, 0.92), (14.5, 50.3, 0.85)],
        "forestsLL": [(8.8, 49.0), (12.4, 52.0), (14.2, 51.8), (10.0, 52.8)],
        "initialStats": {
            "population": 2900,
            "wealth": 220,
            "agriculture": 270,
            "recruitmentCap": 230,
            "happiness": 70,
            "loyalty": 75,
            "culture": "germanica",
            "taxLevel": "normal",
            "infrastructure": 1,
            "garrisonPower": 135,
            "buildings": ["muralhas"],
        },
    },
    {
        "id": "dacia",
        "name": "Dácia",
        "capitalCityName": "Sarmizegetusa",
        "regionLabel": "Bacia dos Cárpatos",
        "initialOwner": "gaul",
        "isRome": False,
        "isCapital": False,
        "isCoastal": False,
        "terrain": "colina",
        "biome": "forest",
        "treeStyle": "pine",
        "neighbors": ["germania", "macedonia"],
        "seaNeighbors": [],
        "cityLL": (23.2, 46.2),
        "portLL": None,
        "mountainsLL": [(24.6, 46.9, 0.96), (22.6, 47.6, 0.90), (25.6, 45.6, 0.92)],
        "forestsLL": [(21.2, 46.8), (26.2, 46.8)],
        "initialStats": {
            "population": 2350,
            "wealth": 260,
            "agriculture": 265,
            "recruitmentCap": 195,
            "happiness": 71,
            "loyalty": 76,
            "culture": "dacia",
            "taxLevel": "normal",
            "infrastructure": 1,
            "garrisonPower": 130,
            "buildings": ["muralhas", "fazendas"],
        },
    },
    {
        "id": "macedonia",
        "name": "Macedônia",
        "capitalCityName": "Pela",
        "regionLabel": "Reino Antigónida • Balcãs",
        "initialOwner": "macedon",
        "isRome": False,
        "isCapital": True,
        "isCoastal": True,
        "terrain": "colina",
        "biome": "mediterranean",
        "treeStyle": "olive",
        "neighbors": ["roma", "germania", "dacia", "grecia", "asia_menor"],
        "seaNeighbors": ["asia_menor"],
        "cityLL": (22.3, 41.3),
        "portLL": (22.95, 40.55),
        "mountainsLL": [(17.5, 43.2, 0.92), (24.5, 42.3, 0.95), (21.1, 42.1, 0.85)],
        "forestsLL": [(19.5, 44.0), (26.2, 42.5)],
        "initialStats": {
            "population": 3400,
            "wealth": 370,
            "agriculture": 330,
            "recruitmentCap": 250,
            "happiness": 76,
            "loyalty": 84,
            "culture": "macedonia",
            "taxLevel": "normal",
            "infrastructure": 2,
            "garrisonPower": 160,
            "buildings": ["quarteis", "estradas"],
        },
    },
    {
        "id": "grecia",
        "name": "Grécia",
        "capitalCityName": "Atenas",
        "regionLabel": "Hélade e Peloponeso",
        "initialOwner": "macedon",
        "isRome": False,
        "isCapital": False,
        "isCoastal": True,
        "terrain": "colina",
        "biome": "mediterranean",
        "treeStyle": "olive",
        "neighbors": ["macedonia", "roma", "asia_menor", "egito"],
        "seaNeighbors": ["roma", "asia_menor", "egito"],
        "cityLL": (22.9, 38.4),
        "portLL": (23.72, 37.90),
        "mountainsLL": [(21.5, 39.2, 0.86), (22.2, 37.3, 0.72)],
        "forestsLL": [(21.2, 38.2), (22.5, 39.0)],
        "initialStats": {
            "population": 3250,
            "wealth": 430,
            "agriculture": 280,
            "recruitmentCap": 200,
            "happiness": 74,
            "loyalty": 78,
            "culture": "grega",
            "taxLevel": "normal",
            "infrastructure": 3,
            "garrisonPower": 145,
            "buildings": ["portos", "mercados", "templos"],
        },
    },
    {
        "id": "asia_menor",
        "name": "Ásia Menor",
        "capitalCityName": "Éfeso",
        "regionLabel": "Anatólia e Jônia",
        "initialOwner": "seleucid",
        "isRome": False,
        "isCapital": False,
        "isCoastal": True,
        "terrain": "colina",
        "biome": "mediterranean",
        "treeStyle": "olive",
        "neighbors": ["macedonia", "grecia", "siria", "mesopotamia"],
        "seaNeighbors": ["macedonia", "grecia"],
        "cityLL": (29.2, 38.6),
        "portLL": (27.15, 37.85),
        "mountainsLL": [(31.5, 37.3, 0.90), (34.5, 37.4, 0.95), (39.0, 39.6, 1.0)],
        "forestsLL": [(29.5, 40.3), (35.5, 40.8)],
        "initialStats": {
            "population": 4100,
            "wealth": 490,
            "agriculture": 360,
            "recruitmentCap": 240,
            "happiness": 74,
            "loyalty": 80,
            "culture": "oriental",
            "taxLevel": "normal",
            "infrastructure": 2,
            "garrisonPower": 155,
            "buildings": ["mercados", "portos"],
        },
    },
    {
        "id": "siria",
        "name": "Síria",
        "capitalCityName": "Antioquia",
        "regionLabel": "Levante Setentrional",
        "initialOwner": "seleucid",
        "isRome": False,
        "isCapital": True,
        "isCoastal": True,
        "terrain": "planicie",
        "biome": "mediterranean",
        "treeStyle": "olive",
        "neighbors": ["asia_menor", "mesopotamia", "judeia", "egito"],
        "seaNeighbors": ["egito"],
        "cityLL": (37.4, 35.6),
        "portLL": (35.95, 36.12),
        "mountainsLL": [(36.5, 36.4, 0.85), (36.1, 34.1, 0.82)],
        "forestsLL": [(36.3, 35.0), (37.8, 36.6)],
        "initialStats": {
            "population": 3850,
            "wealth": 470,
            "agriculture": 350,
            "recruitmentCap": 250,
            "happiness": 75,
            "loyalty": 85,
            "culture": "oriental",
            "taxLevel": "normal",
            "infrastructure": 3,
            "garrisonPower": 165,
            "buildings": ["quarteis", "mercados", "portos"],
        },
    },
    {
        "id": "judeia",
        "name": "Judeia",
        "capitalCityName": "Jerusalém",
        "regionLabel": "Levante Meridional",
        "initialOwner": "egypt",
        "isRome": False,
        "isCapital": False,
        "isCoastal": True,
        "terrain": "colina",
        "biome": "arid",
        "treeStyle": "palm",
        "neighbors": ["siria", "egito"],
        "seaNeighbors": [],
        "cityLL": (35.6, 31.8),
        "portLL": (34.80, 32.42),
        "mountainsLL": [(35.8, 30.8, 0.78), (36.8, 32.1, 0.74)],
        "forestsLL": [(35.4, 32.6)],
        "initialStats": {
            "population": 2500,
            "wealth": 310,
            "agriculture": 270,
            "recruitmentCap": 175,
            "happiness": 70,
            "loyalty": 76,
            "culture": "oriental",
            "taxLevel": "normal",
            "infrastructure": 2,
            "garrisonPower": 125,
            "buildings": ["templos", "muralhas"],
        },
    },
    {
        "id": "mesopotamia",
        "name": "Mesopotâmia",
        "capitalCityName": "Babilônia",
        "regionLabel": "Entre o Tigre e o Eufrates",
        "initialOwner": "seleucid",
        "isRome": False,
        "isCapital": False,
        "isCoastal": False,
        "terrain": "planicie",
        "biome": "arid",
        "treeStyle": "palm",
        "neighbors": ["asia_menor", "siria"],
        "seaNeighbors": [],
        "cityLL": (44.0, 33.1),
        "portLL": None,
        "mountainsLL": [(43.6, 36.2, 0.96), (45.2, 34.8, 0.92)],
        "forestsLL": [(44.4, 33.8), (45.8, 32.2), (42.8, 34.5)],
        "initialStats": {
            "population": 4200,
            "wealth": 510,
            "agriculture": 460,
            "recruitmentCap": 230,
            "happiness": 74,
            "loyalty": 78,
            "culture": "oriental",
            "taxLevel": "normal",
            "infrastructure": 2,
            "garrisonPower": 150,
            "buildings": ["fazendas", "mercados"],
        },
    },
    {
        "id": "egito",
        "name": "Egito",
        "capitalCityName": "Alexandria",
        "regionLabel": "Reino Ptolomaico • Nilo",
        "initialOwner": "egypt",
        "isRome": False,
        "isCapital": True,
        "isCoastal": True,
        "terrain": "planicie",
        "biome": "arid",
        "treeStyle": "palm",
        "neighbors": ["cartago", "judeia", "grecia", "siria"],
        "seaNeighbors": ["grecia", "siria"],
        "cityLL": (30.5, 30.6),
        "portLL": (29.85, 31.26),
        "mountainsLL": [(33.8, 28.4, 0.78), (34.4, 26.8, 0.80)],
        "forestsLL": [(31.2, 30.8), (32.4, 26.6), (31.0, 28.2)],
        "initialStats": {
            "population": 4900,
            "wealth": 580,
            "agriculture": 540,
            "recruitmentCap": 260,
            "happiness": 79,
            "loyalty": 88,
            "culture": "egipcia",
            "taxLevel": "normal",
            "infrastructure": 3,
            "garrisonPower": 170,
            "buildings": ["fazendas", "portos", "mercados"],
        },
    },
    {
        "id": "cartago",
        "name": "Norte da África",
        "capitalCityName": "Cartago",
        "regionLabel": "Domínio de Cartago",
        "initialOwner": "carthage",
        "isRome": False,
        "isCapital": True,
        "isCoastal": True,
        "terrain": "planicie",
        "biome": "arid",
        "treeStyle": "palm",
        "neighbors": ["hispania", "roma", "egito"],
        "seaNeighbors": ["hispania", "roma"],
        "cityLL": (10.0, 35.7),
        "portLL": (10.32, 36.84),
        "mountainsLL": [(-4.5, 32.5, 0.96), (2.5, 35.0, 0.88), (6.5, 35.2, 0.82)],
        "forestsLL": [(9.2, 36.4), (13.2, 32.4), (21.2, 32.3)],
        "initialStats": {
            "population": 4100,
            "wealth": 520,
            "agriculture": 390,
            "recruitmentCap": 260,
            "happiness": 78,
            "loyalty": 88,
            "culture": "cartaginesa",
            "taxLevel": "normal",
            "infrastructure": 3,
            "garrisonPower": 175,
            "buildings": ["portos", "mercados", "quarteis"],
        },
    },
]

# Rotas comerciais e militares com waypoints reais (lon, lat).
ROUTES_SPEC: list[dict[str, Any]] = [
    # Rotas marítimas (100% sobre água entre os portos)
    {
        "from": "britania",
        "to": "galia",
        "type": "sea",
        "pointsLL": [(1.32, 51.12), (1.50, 50.96), (1.62, 50.74)],
    },
    {
        "from": "hispania",
        "to": "cartago",
        "type": "sea",
        "pointsLL": [(-0.95, 37.58), (2.0, 37.6), (6.0, 37.9), (9.6, 37.6), (10.32, 36.84)],
    },
    {
        "from": "roma",
        "to": "cartago",
        "type": "sea",
        "pointsLL": [(12.15, 41.65), (11.2, 40.3), (11.4, 38.6), (11.0, 37.4), (10.32, 36.84)],
    },
    {
        "from": "roma",
        "to": "grecia",
        "type": "sea",
        "pointsLL": [
            (12.15, 41.65),
            (13.4, 40.1),
            (15.20, 38.35),
            (15.64, 38.24),
            (15.60, 37.85),
            (17.2, 37.1),
            (20.8, 36.2),
            (23.6, 36.2),
            (24.4, 37.2),
            (23.72, 37.90),
        ],
    },
    {
        "from": "macedonia",
        "to": "asia_menor",
        "type": "sea",
        "pointsLL": [(22.95, 40.55), (24.4, 39.7), (25.6, 38.7), (27.15, 37.85)],
    },
    {
        "from": "grecia",
        "to": "asia_menor",
        "type": "sea",
        "pointsLL": [(23.72, 37.90), (24.8, 37.2), (26.0, 37.3), (27.15, 37.85)],
    },
    {
        "from": "grecia",
        "to": "egito",
        "type": "sea",
        "pointsLL": [(23.72, 37.90), (24.5, 36.5), (27.2, 35.6), (28.5, 33.4), (29.85, 31.26)],
    },
    {
        "from": "siria",
        "to": "egito",
        "type": "sea",
        "pointsLL": [(35.95, 36.12), (34.4, 34.0), (32.0, 32.6), (29.85, 31.26)],
    },
    # Rotas terrestres históricas (passagens e estradas reais)
    {
        "from": "hispania",
        "to": "galia",
        "type": "land",
        "pointsLL": [(-3.5, 40.3), (-0.5, 41.7), (2.2, 42.5), (2.8, 44.5), (3.2, 46.5)],
    },
    {
        "from": "galia",
        "to": "germania",
        "type": "land",
        "pointsLL": [(3.2, 46.5), (5.8, 48.0), (8.2, 49.7), (10.4, 50.8)],
    },
    {
        "from": "galia",
        "to": "roma",
        "type": "land",
        "pointsLL": [(3.2, 46.5), (5.6, 45.2), (7.6, 44.8), (10.0, 44.2), (12.5, 41.9)],
    },
    {
        "from": "germania",
        "to": "roma",
        "type": "land",
        "pointsLL": [(10.4, 50.8), (11.2, 48.8), (11.4, 47.0), (11.5, 44.8), (12.5, 41.9)],
    },
    {
        "from": "roma",
        "to": "macedonia",
        "type": "land",
        "pointsLL": [(12.5, 41.9), (12.3, 44.2), (13.6, 45.8), (16.4, 45.2), (19.6, 43.2), (22.3, 41.3)],
    },
    {
        "from": "germania",
        "to": "macedonia",
        "type": "land",
        "pointsLL": [(10.4, 50.8), (13.8, 49.0), (16.5, 47.8), (18.8, 45.5), (20.8, 43.4), (22.3, 41.3)],
    },
    {
        "from": "germania",
        "to": "dacia",
        "type": "land",
        "pointsLL": [(10.4, 50.8), (14.4, 49.8), (18.4, 48.7), (21.2, 47.4), (23.2, 46.2)],
    },
    {
        "from": "dacia",
        "to": "macedonia",
        "type": "land",
        "pointsLL": [(23.2, 46.2), (22.5, 44.8), (22.4, 43.0), (22.3, 41.3)],
    },
    {
        "from": "macedonia",
        "to": "grecia",
        "type": "land",
        "pointsLL": [(22.3, 41.3), (22.4, 39.8), (22.9, 38.4)],
    },
    {
        "from": "asia_menor",
        "to": "siria",
        "type": "land",
        "pointsLL": [(29.2, 38.6), (32.5, 38.0), (35.5, 37.0), (37.4, 35.6)],
    },
    {
        "from": "asia_menor",
        "to": "mesopotamia",
        "type": "land",
        "pointsLL": [(29.2, 38.6), (34.0, 38.9), (39.5, 37.8), (42.8, 35.6), (44.0, 33.1)],
    },
    {
        "from": "siria",
        "to": "mesopotamia",
        "type": "land",
        "pointsLL": [(37.4, 35.6), (40.2, 35.1), (42.4, 34.1), (44.0, 33.1)],
    },
    {
        "from": "siria",
        "to": "judeia",
        "type": "land",
        "pointsLL": [(37.4, 35.6), (36.5, 34.0), (35.9, 32.8), (35.6, 31.8)],
    },
    {
        "from": "judeia",
        "to": "egito",
        "type": "land",
        "pointsLL": [(35.6, 31.8), (34.4, 31.2), (32.4, 30.9), (30.5, 30.6)],
    },
    {
        "from": "cartago",
        "to": "egito",
        "type": "land",
        "pointsLL": [
            (10.0, 35.7),
            (10.6, 33.4),
            (13.6, 32.6),
            (15.4, 32.0),
            (17.2, 30.8),
            (19.0, 30.25),
            (20.4, 31.8),
            (24.0, 31.8),
            (27.8, 31.0),
            (30.5, 30.6),
        ],
    },
]

# Rótulos cartográficos clássicos
MAP_LABELS_LL = [
    ("MARE NOSTRUM", 18.0, 34.6, "sea", 30),
    ("MARE TYRRHENUM", 11.4, 39.8, "sea", 15),
    ("MARE HADRIATICUM", 16.0, 42.6, "sea", 14),
    ("MARE AEGAEUM", 25.0, 38.8, "sea", 14),
    ("PONTUS EUXINUS", 34.5, 43.8, "sea", 22),
    ("OCEANUS ATLANTICUS", -7.8, 45.2, "sea", 20),
    ("OCEANUS GERMANICUS", 3.6, 54.4, "sea", 15),
    ("SINUS ARABICUS", 36.4, 26.8, "sea", 15),
    ("DESERTO DO SAARA", 12.0, 26.8, "region", 22),
    ("ARÁBIA", 40.5, 27.6, "region", 22),
    ("PÁRTIA", 46.8, 36.2, "region", 18),
    ("SARMÁCIA", 30.5, 50.6, "region", 22),
    ("CALEDÔNIA", -4.2, 55.4, "region", 13),
    ("HIBÉRNIA", -8.0, 53.3, "region", 14),
]

WANTED_RIVER_TOKENS = [
    "Danube",
    "Donau",
    "Rhine",
    "Rhein",
    "Rhin",
    "Rhône",
    "Seine",
    "Loire",
    "Garonne",
    "Po",
    "Ebro",
    "Tajo",
    "Tejo",
    "Duero",
    "Thames",
    "Elbe",
    "Oder",
    "Nile",
    "Damietta Branch",
    "Rosetta Branch",
    "Tigris",
    "Dicle",
    "Euphrates",
    "Firat",
    "Al Furat",
    "Shatt al Arab",
    "Jordan",
    "Tisza",
    "Tisa",
    "Drava",
]

EXCLUDED_RIVER_TOKENS = ["Suez", "Ismailiya", "Ferenc"]
FERTILE_RIVER_TOKENS = [
    "Nile",
    "Damietta",
    "Rosetta",
    "Tigris",
    "Dicle",
    "Euphrates",
    "Firat",
    "Al Furat",
    "Shatt al Arab",
]


def clip_and_extract_rivers(rivers_gj: dict[str, Any], bbox_geom: Polygon) -> list[dict[str, Any]]:
    rivers_out: list[dict[str, Any]] = []
    for feat in rivers_gj.get("features", []):
        props = feat.get("properties") or {}
        name = str(props.get("name") or props.get("name_en") or "")
        if any(ex in name for ex in EXCLUDED_RIVER_TOKENS):
            continue
        if not any(tok == name or tok in name for tok in WANTED_RIVER_TOKENS):
            continue

        geom_raw = feat.get("geometry")
        if not geom_raw:
            continue
        gtype = geom_raw.get("type")
        lines = []
        if gtype == "LineString":
            lines = [LineString(geom_raw["coordinates"])]
        elif gtype == "MultiLineString":
            lines = [LineString(c) for c in geom_raw["coordinates"]]

        fertile = any(tok in name for tok in FERTILE_RIVER_TOKENS)
        for ln in lines:
            clipped = ln.intersection(bbox_geom)
            if clipped.is_empty:
                continue
            segs = []
            if isinstance(clipped, LineString):
                segs = [clipped]
            elif isinstance(clipped, MultiLineString):
                segs = list(clipped.geoms)
            for seg in segs:
                simp = seg.simplify(0.035, preserve_topology=True)
                coords = list(simp.coords)
                if len(coords) < 2:
                    continue
                xy = ll_list_to_xy([(float(c[0]), float(c[1])) for c in coords])
                rivers_out.append({"name": name, "points": xy, "fertile": fertile})

    # Rio Tibre manual (não listado na camada 50m da Natural Earth)
    tiber_ll = [(12.08, 43.78), (12.35, 43.1), (12.42, 42.45), (12.48, 41.90), (12.24, 41.73)]
    rivers_out.append({"name": "Tiber", "points": ll_list_to_xy(tiber_ll), "fertile": False})
    return rivers_out


def clamp_point_inside(poly: Polygon, lon: float, lat: float, label: str) -> tuple[float, float]:
    pt = Point(lon, lat)
    if poly.contains(pt):
        return (lon, lat)
    # Tenta mover ligeiramente para dentro do centroide representativo
    rp = poly.representative_point()
    for t in [0.08, 0.16, 0.25, 0.35, 0.5, 0.7, 0.9, 1.0]:
        cand = Point(lon + (rp.x - lon) * t, lat + (rp.y - lat) * t)
        if poly.contains(cand):
            print(f"  [adjust] {label}: ({lon:.2f},{lat:.2f}) -> ({cand.x:.2f},{cand.y:.2f})")
            return (cand.x, cand.y)
    return (rp.x, rp.y)


def main() -> int:
    land_gj = download_cached(NE_LAND_URL, "ne_50m_land.geojson")
    rivers_gj = download_cached(NE_RIVERS_URL, "ne_50m_rivers_lake_centerlines.geojson")

    bbox_ll = box(LON_MIN, LAT_MIN, LON_MAX, LAT_MAX)
    print("Building clipped Natural Earth 50m land union...")
    land_polys: list[Polygon] = []
    for feat in land_gj["features"]:
        graw = feat["geometry"]
        if graw["type"] == "Polygon":
            poly = Polygon(graw["coordinates"][0], graw["coordinates"][1:])
            if poly.intersects(bbox_ll):
                land_polys.extend(extract_polygons(make_valid(poly).intersection(bbox_ll)))
        elif graw["type"] == "MultiPolygon":
            for pc in graw["coordinates"]:
                poly = Polygon(pc[0], pc[1:])
                if poly.intersects(bbox_ll):
                    land_polys.extend(extract_polygons(make_valid(poly).intersection(bbox_ll)))

    land_union = make_valid(unary_union(land_polys))
    print(f"Land union built ({len(extract_polygons(land_union))} polygons inside bbox).")

    masks = build_region_masks()

    # Verificar zero sobreposição entre máscaras
    m_ids = list(masks.keys())
    for i in range(len(m_ids)):
        for j in range(i + 1, len(m_ids)):
            inter = masks[m_ids[i]].intersection(masks[m_ids[j]])
            if not inter.is_empty and inter.area > 1e-4:
                print(
                    f"WARNING mask overlap {m_ids[i]} vs {m_ids[j]}: area={inter.area:.5f}",
                    file=sys.stderr,
                )

    territories_out: list[dict[str, Any]] = []
    region_geoms: dict[str, Any] = {}
    used_land_parts = []

    for spec in REGION_SPECS:
        tid = spec["id"]
        geom = make_valid(land_union.intersection(masks[tid]))
        if used_land_parts:
            prior_union = make_valid(unary_union(used_land_parts))
            geom = make_valid(geom.difference(prior_union))
        polys = [p for p in extract_polygons(geom) if poly_area_px(p) >= 45.0]
        polys = [simplify_poly_px(p, tol_px=1.2) for p in polys]
        if used_land_parts:
            prior_union = make_valid(unary_union(used_land_parts))
            polys = [p for ep in polys for p in extract_polygons(make_valid(ep.difference(prior_union))) if poly_area_px(p) >= 45.0]
        else:
            polys = [p for p in extract_polygons(unary_union(polys)) if poly_area_px(p) >= 45.0]
        polys.sort(key=poly_area_px, reverse=True)

        if not polys:
            raise RuntimeError(f"Território {tid} ficou vazio após interseção!")

        main_poly = polys[0]
        extra_polys = polys[1:]
        main_area = poly_area_px(main_poly)
        if main_area < 4000.0:
            raise RuntimeError(f"Território {tid} tem área principal muito pequena: {main_area:.1f} px²")

        region_union = unary_union(polys)
        region_geoms[tid] = region_union
        used_land_parts.append(region_union)

        city_ll = clamp_point_inside(main_poly, spec["cityLL"][0], spec["cityLL"][1], f"{tid}.city")
        center_pt = main_poly.representative_point()
        if not main_poly.contains(center_pt):
            center_pt = Point(city_ll)

        mountains = []
        for mx, my, mscale in spec["mountainsLL"]:
            adj_x, adj_y = clamp_point_inside(main_poly, mx, my, f"{tid}.mountain")
            px, py = ll_to_xy(adj_x, adj_y)
            mountains.append({"x": px, "y": py, "scale": mscale})

        forests = []
        for fx, fy in spec["forestsLL"]:
            adj_x, adj_y = clamp_point_inside(main_poly, fx, fy, f"{tid}.forest")
            px, py = ll_to_xy(adj_x, adj_y)
            forests.append({"x": px, "y": py})

        port_pos = None
        if spec["portLL"] is not None:
            px, py = ll_to_xy(spec["portLL"][0], spec["portLL"][1])
            port_pos = {"x": px, "y": py}

        cx, cy = ll_to_xy(center_pt.x, center_pt.y)
        city_x, city_y = ll_to_xy(city_ll[0], city_ll[1])

        entry: dict[str, Any] = {
            "id": tid,
            "name": spec["name"],
            "capitalCityName": spec["capitalCityName"],
            "regionLabel": spec["regionLabel"],
            "initialOwner": spec["initialOwner"],
            "isRome": spec["isRome"],
            "isCapital": spec["isCapital"],
            "isCoastal": spec["isCoastal"],
            "terrain": spec["terrain"],
            "biome": spec["biome"],
            "treeStyle": spec["treeStyle"],
            "neighbors": spec["neighbors"],
            "seaNeighbors": spec["seaNeighbors"],
            "center": {"x": cx, "y": cy},
            "cityPos": {"x": city_x, "y": city_y},
            "polygon": ll_list_to_xy(ring_to_ll_clean(main_poly.exterior)),
            "mountains": mountains,
            "forests": forests,
            "initialStats": spec["initialStats"],
        }
        if port_pos is not None:
            entry["portPos"] = port_pos
        if extra_polys:
            entry["extraPolygons"] = [ll_list_to_xy(ring_to_ll_clean(ep.exterior)) for ep in extra_polys]

        territories_out.append(entry)
        print(
            f"  Region {tid:12s}: main_area={main_area:8.0f} px², "
            f"main_pts={len(entry['polygon']):3d}, islands={len(extra_polys)}"
        )

    # Verificar zero sobreposição entre territórios projetados
    for i in range(len(territories_out)):
        for j in range(i + 1, len(territories_out)):
            a = territories_out[i]["id"]
            b = territories_out[j]["id"]
            inter = region_geoms[a].intersection(region_geoms[b])
            if not inter.is_empty:
                area_px = sum(poly_area_px(p) for p in extract_polygons(inter))
                if area_px >= 2.0:
                    raise RuntimeError(f"Sobreposição detectada entre {a} e {b}: {area_px:.2f} px²")

    # Continentes envoltórios (Terra Incognita)
    all_regions_union = make_valid(unary_union(used_land_parts))
    backdrop_geom = make_valid(land_union.difference(all_regions_union))
    backdrop_out: list[dict[str, Any]] = []
    for bp in extract_polygons(backdrop_geom):
        if poly_area_px(bp) < 35.0:
            continue
        sp = simplify_poly_px(bp, tol_px=2.0)
        for p in extract_polygons(sp):
            if poly_area_px(p) < 35.0:
                continue
            cent = p.centroid
            tone = "desert" if (cent.y < 36.0 or cent.x > 41.0) else "north"
            backdrop_out.append(
                {
                    "tone": tone,
                    "points": ll_list_to_xy(ring_to_ll_clean(p.exterior)),
                }
            )
    print(f"Backdrop land polygons: {len(backdrop_out)}")

    # Verificar simetria e conectividade do grafo
    by_id = {t["id"]: t for t in territories_out}
    for t in territories_out:
        tid = t["id"]
        for nb in t["neighbors"]:
            if nb not in by_id or tid not in by_id[nb]["neighbors"]:
                raise RuntimeError(f"Aresta assimétrica em neighbors: {tid} <-> {nb}")
        for snb in t["seaNeighbors"]:
            if snb not in t["neighbors"]:
                raise RuntimeError(f"seaNeighbor {snb} não está em neighbors de {tid}")
            if tid not in by_id[snb]["seaNeighbors"]:
                raise RuntimeError(f"Aresta assimétrica em seaNeighbors: {tid} <-> {snb}")

    visited = {"roma"}
    q = deque(["roma"])
    while q:
        cur = q.popleft()
        for nb in by_id[cur]["neighbors"]:
            if nb not in visited:
                visited.add(nb)
                q.append(nb)
    if len(visited) != 14:
        raise RuntimeError(f"Grafo desconectado! Visitados: {len(visited)}/14 ({sorted(visited)})")
    print("Graph symmetry & full connectivity (14/14) VERIFIED.")

    # Rotas comerciais com validação de rotas marítimas sobre água
    routes_out: list[dict[str, Any]] = []
    for r in ROUTES_SPEC:
        pts_ll = r["pointsLL"]
        if r["type"] == "sea":
            # Checar pontos intermediários na água (evitando extremos encostados nos portos)
            for idx in range(1, len(pts_ll) - 1):
                lon, lat = pts_ll[idx]
                pt = Point(lon, lat)
                if land_union.contains(pt):
                    print(
                        f"  [WARN sea route] {r['from']}->{r['to']} pt[{idx}]=({lon},{lat}) inside land! Adjusting...",
                        file=sys.stderr,
                    )
                    # Busca deslocamento mínimo para fora da terra
                    found = False
                    for dist in [0.25, 0.5, 0.85, 1.3]:
                        for ang in range(0, 360, 30):
                            rad = math.radians(ang)
                            cand = (lon + math.cos(rad) * dist, lat + math.sin(rad) * dist)
                            if not land_union.contains(Point(cand)):
                                pts_ll[idx] = cand
                                found = True
                                break
                        if found:
                            break
        routes_out.append(
            {
                "from": r["from"],
                "to": r["to"],
                "type": r["type"],
                "points": ll_list_to_xy(pts_ll),
            }
        )

    # Verificar que nenhum ponto intermediário de rota marítima caiu em terra
    for r in ROUTES_SPEC:
        if r["type"] == "sea":
            for idx in range(1, len(r["pointsLL"]) - 1):
                lon, lat = r["pointsLL"][idx]
                if land_union.contains(Point(lon, lat)):
                    raise RuntimeError(f"Rota marítima {r['from']}->{r['to']} ainda cruza terra em ({lon:.2f},{lat:.2f})")

    # Rios reais
    rivers_out = clip_and_extract_rivers(rivers_gj, bbox_ll)
    print(f"Rivers extracted: {len(rivers_out)}")

    # Pontos de onda estritamente em água aberta (margem de ~0.5° da costa)
    sea_wave_pts: list[dict[str, float]] = []
    sea_margin = land_union.buffer(0.45)
    for lat in [53.2, 50.2, 46.2, 43.2, 40.2, 37.8, 35.6, 33.4, 31.8, 27.2]:
        for lon in range(-9, 44, 5):
            if lon < LON_MIN + 1 or lon > LON_MAX - 1:
                continue
            pt = Point(lon + (lat * 0.13) % 1.4, lat)
            if not sea_margin.contains(pt):
                px, py = ll_to_xy(pt.x, pt.y)
                sea_wave_pts.append({"x": px, "y": py})
    print(f"Sea wave points in open water: {len(sea_wave_pts)}")

    # Rótulos cartográficos
    map_labels = []
    for text, lon, lat, kind, size in MAP_LABELS_LL:
        px, py = ll_to_xy(lon, lat)
        map_labels.append({"text": text, "x": px, "y": py, "kind": kind, "size": size})

    out_payload = {
        "plannedExpansionRegions": [spec["name"] for spec in REGION_SPECS],
        "worldWidth": WORLD_WIDTH,
        "worldHeight": WORLD_HEIGHT,
        "territories": territories_out,
        "backdropLand": backdrop_out,
        "rivers": rivers_out,
        "decorativeIslands": [],
        "tradeRoutes": routes_out,
        "mapLabels": map_labels,
        "seaWavePoints": sea_wave_pts,
    }

    OUT_JSON.write_text(json.dumps(out_payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {OUT_JSON} ({OUT_JSON.stat().st_size // 1024} KB)")

    # Gerar preview geométrico para validação visual
    preview_scale = 0.5
    pw = int(WORLD_WIDTH * preview_scale)
    ph = int(WORLD_HEIGHT * preview_scale)
    img = Image.new("RGB", (pw, ph), (22, 62, 92))
    draw = ImageDraw.Draw(img)

    def scale_pts(pts):
        return [(p["x"] * preview_scale, p["y"] * preview_scale) for p in pts]

    # Backdrop
    for b in backdrop_out:
        col = (182, 162, 126) if b["tone"] == "desert" else (112, 118, 96)
        draw.polygon(scale_pts(b["points"]), fill=col, outline=(72, 62, 46))

    faction_cols = {
        "rome": (155, 42, 42),
        "carthage": (36, 98, 130),
        "gaul": (68, 108, 62),
        "macedon": (96, 68, 132),
        "egypt": (188, 142, 52),
        "seleucid": (148, 88, 42),
    }

    for t in territories_out:
        col = faction_cols[t["initialOwner"]]
        draw.polygon(scale_pts(t["polygon"]), fill=col, outline=(235, 206, 120))
        for ep in t.get("extraPolygons", []):
            draw.polygon(scale_pts(ep), fill=col, outline=(235, 206, 120))

    for rv in rivers_out:
        col = (74, 174, 210) if not rv["fertile"] else (106, 204, 232)
        draw.line(scale_pts(rv["points"]), fill=col, width=2)

    for rt in routes_out:
        col = (245, 224, 132) if rt["type"] == "land" else (210, 235, 248)
        draw.line(scale_pts(rt["points"]), fill=col, width=2)

    for t in territories_out:
        cx, cy = t["cityPos"]["x"] * preview_scale, t["cityPos"]["y"] * preview_scale
        draw.ellipse((cx - 4, cy - 4, cx + 4, cy + 4), fill=(255, 248, 220), outline=(20, 14, 10))
        draw.text((cx + 6, cy - 6), f"{t['name']} ({t['capitalCityName']})", fill=(255, 250, 230))
        if t.get("portPos"):
            px, py = t["portPos"]["x"] * preview_scale, t["portPos"]["y"] * preview_scale
            draw.rectangle((px - 3, py - 3, px + 3, py + 3), fill=(240, 190, 80))

    for wp in sea_wave_pts:
        wx, wy = wp["x"] * preview_scale, wp["y"] * preview_scale
        draw.line((wx - 6, wy, wx + 6, wy), fill=(180, 228, 245), width=1)

    img.save(PREVIEW_PNG)
    print(f"Saved preview image -> {PREVIEW_PNG}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
