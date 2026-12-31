# From the pictures of a room to what the glass reads (src/buildings/rooms.js).
#
#   python tools/rooms_layers.py <base> <pictures> free
#   ROOMS_SCALE=2 ROOMS_STAGE=walls blender ... tools/rooms.py -- <base> all 1
#   python tools/rooms_layers.py <base> <pictures> <out> [preview folder]
#
# The first call asks the cut-outs which objects of our model are furniture; the
# second measures the room without them.
#
# <base>      output of tools/rooms.py at ROOMS_SCALE=2, also with ROOMS_STAGE=numbers
# <pictures>  foto/, vuota/, arredi/ and mappa/, one <room>-1.png each (or the
#             take named in scelte.json), 1536x1024 with the room in the middle
#             896 rows. mappa/ paints every piece of furniture in one flat colour
#
# shell.webp    the room without furniture           colour, 1152x672 a room
# things.webp   the furniture alone, colours bled    colour, 1152x672 a room
#               past its outline
# cards.json    the distances at which the furniture of each room stands
# masks.webp    r coverage of the furniture, g its distance, b distance of the
#               walls and of what is fixed to them   lossless, 768x448 a room
# relight.webp  lamplight to daylight, as a ratio    lossless, 96x56 a room
import json, os, sys
from multiprocessing import get_context
import numpy as np
from PIL import Image, ImageFilter

base, pics, out = sys.argv[1:4]
preview = sys.argv[4] if len(sys.argv) > 4 else None
ROOMS = "salotto biblioteca cucina pranzo camera atelier serra bambini ufficio riunioni direzione corridoio tatami monolocale caffe bottega".split()
# Other households behind the same plan: photographed anew over the model of the
# room named before the dash.
HOUSES = "salotto-modesto salotto-ricco cucina-vecchia cucina-moderna pranzo-semplice camera-modesta camera-elegante monolocale-studente".split()
plan = lambda room: room.split("-")[0]
BIG, MID, LOW = (1152, 672), (768, 448), (96, 56)
takes = {}
if os.path.exists(f"{pics}/scelte.json"):
    takes = json.load(open(f"{pics}/scelte.json"))


def lin(a):
    return np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)


def srgb(a):
    a = np.clip(a, 0, 1)
    return np.where(a <= 0.0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - 0.055)


def picture(kind, room, mode):
    take = takes.get(room, {}).get(kind, 1)
    im = Image.open(f"{pics}/{kind}/{room}-{take}.png").convert(mode)
    if im.size != (1536, 1024):
        im = im.resize((1536, 1024), Image.LANCZOS)
    return np.asarray(im.crop((0, 64, 1536, 960)), np.float32) / 255


def sized(a, size, how=Image.LANCZOS):
    f = lambda c: np.asarray(Image.fromarray(c.astype(np.float32), "F").resize(size, how))
    return np.clip(f(a) if a.ndim == 2 else np.stack([f(a[..., i]) for i in range(a.shape[2])], -1), 0, 1)


def nearest(values, known):
    """Every unknown pixel takes the value of a close known one (jump flooding)."""
    h, w = known.shape
    y, x = np.mgrid[0:h, 0:w].astype(np.int32)
    sy, sx = np.where(known, y, -9999), np.where(known, x, -9999)
    step = 512
    while step:
        for dy in (-step, 0, step):
            for dx in (-step, 0, step):
                if dy or dx:
                    ny, nx = np.clip(y + dy, 0, h - 1), np.clip(x + dx, 0, w - 1)
                    cy, cx = sy[ny, nx], sx[ny, nx]
                    win = (cy - y) ** 2 + (cx - x) ** 2 < (sy - y) ** 2 + (sx - x) ** 2
                    sy, sx = np.where(win, cy, sy), np.where(win, cx, sx)
        step //= 2
    return values[sy, sx]


def membrane(values, weight):
    """Known values kept, the holes filled smoothly from their rim (pull-push)."""
    h, w = weight.shape
    if min(h, w) < 2:
        return values / np.maximum(weight, 1e-6)[..., None] * (weight > 0)[..., None]
    H, W = (h + 1) // 2, (w + 1) // 2
    v = np.pad(values, ((0, 2 * H - h), (0, 2 * W - w), (0, 0)), "edge")
    k = np.pad(weight, ((0, 2 * H - h), (0, 2 * W - w)), "edge")
    pull = lambda a: (a[0::2, 0::2] + a[1::2, 0::2] + a[0::2, 1::2] + a[1::2, 1::2]) / 4
    v, k = pull(v), pull(k)
    # A cell counts in full as soon as part of it is known.
    full = np.minimum(1, 4 * k)
    low = membrane(v * (full / np.maximum(k, 1e-6))[..., None], full)
    f = lambda c: np.asarray(Image.fromarray(c.astype(np.float32), "F").resize((w, h), Image.BICUBIC))
    low = np.stack([f(low[..., c]) for c in range(low.shape[2])], -1)
    return values + low * (1 - np.minimum(1, weight))[..., None]


def spread(mask, n, grow=True):
    """Grow or shrink a mask by n pixels."""
    a = mask if grow else ~mask
    for axis in (0, 1):
        done = 0
        while done < n:
            by = min(done + 1, n - done)
            low, high = [slice(None)] * 2, [slice(None)] * 2
            low[axis], high[axis] = slice(None, -by), slice(by, None)
            wide = a.copy()
            wide[tuple(low)] |= a[tuple(high)]
            wide[tuple(high)] |= a[tuple(low)]
            a, done = wide, done + by
    return a if grow else ~a


def flush(depth, n, ops=(np.minimum, np.maximum)):
    """Bring every recess narrower than 2n pixels level with what surrounds it
    (or, with the operations swapped, every thin thing that sticks out)."""
    for op in ops:
        for axis in (0, 1):
            done = 0
            while done < n:
                by = min(done + 1, n - done)
                low, high = [slice(None)] * 2, [slice(None)] * 2
                low[axis], high[axis] = slice(None, -by), slice(by, None)
                wide = depth.copy()
                wide[tuple(low)] = op(wide[tuple(low)], depth[tuple(high)])
                wide[tuple(high)] = op(wide[tuple(high)], depth[tuple(low)])
                depth, done = wide, done + by
    return depth


ROWS = (np.arange(896) + 0.5) / 896
# Where the floor is, in metres from the window, at each row of the picture.
FLOOR = np.where(ROWS > 0.7, 3.5 / np.maximum(2 * ROWS - 1, 0.05) - 3.5, 9)


INKS = np.array([(0, 0, 0), (1, 0, 0), (0, 1, 0), (0, 0, 1), (1, 1, 0), (1, 0, 1), (0, 1, 1), (1, 0.55, 0), (1, 1, 1)], np.float32)


def pieces(room, solid, metres):
    """Who stands where, from the object map: one distance for each piece, that of
    its feet when they show. Returns the distances of the cards, the map of them,
    what belongs to the room (rugs, pictures on the back wall, long things along
    a side wall), and the rugs alone."""
    a, d = solid[1::2, 1::2], metres[1::2, 1::2]
    h, w = a.shape
    ink = picture("mappa", room, "RGB")[1::2, 1::2]
    ink = np.argmin(((ink[:, :, None] - INKS) ** 2).sum(-1), -1)
    ink = nearest(ink, ink > 0)
    who, count = np.zeros((h, w), np.int32), 0
    for y0, x0 in zip(*np.nonzero(a)):
        if who[y0, x0]:
            continue
        count += 1
        who[y0, x0], edge, mine = count, [(y0, x0)], ink[y0, x0]
        while edge:
            y, x = edge.pop()
            for q in range(max(0, y - 1), min(h, y + 2)):
                for u in range(max(0, x - 1), min(w, x + 2)):
                    if a[q, u] and not who[q, u] and ink[q, u] == mine:
                        who[q, u] = count
                        edge.append((q, u))
    size = np.bincount(who.ravel(), minlength=count + 1)
    floor, u = FLOOR[1::2], (np.arange(w) + 0.5) / w - 0.5

    def measure(me):
        z = d[me]
        rows = np.nonzero(me.any(1))[0]
        cols = me.any(0)
        last = h - 1 - np.argmax(me[::-1], 0)
        free = cols & ~a[np.minimum(last + 1, h - 1), np.arange(w)]
        ends = floor[last[free]]
        feet = ends[ends < 4.9]
        far = float(np.median(z))
        # Only the lowest ends are feet: the rest is the underside of a seat.
        if len(feet) and floor[rows[-1]] < 4.9:
            low = feet[feet < feet.min() + 0.9]
            # A lamp on a cable or a plant on a shelf has no feet to trust.
            if len(low) > 0.12 * cols.sum() or len(low) > 12:
                far = float(np.median(low))
        elif floor[::-1][rows[0]] < 4.9 and len(rows) > 0.8 * cols.sum():
            # A lamp on its cable is measured from the ceiling.
            far = float(floor[::-1][rows[0]])
        return far, z, np.abs(u[None] * 4.63 * (3.5 + d) / 3.5)[me], me.sum() / max(1, len(rows) * cols.sum()), rows

    cards, stay, rugs = [], np.zeros((h, w), bool), np.zeros((h, w), bool)
    for i in np.nonzero(size[1:] >= 30)[0] + 1:
        me = who == i
        far, z, x, fill, rows = measure(me)
# Rugs and cushions: wide, and wholly below the foot of the back wall.
        flat = rows[0] > 0.7 * h and me.any(0).sum() > 2.2 * len(rows)
        long = np.ptp(np.percentile(z, (10, 90))) > 0.9 and np.median(x) > 1.4 and fill > 0.55
        rugs |= me & flat
        if flat or long or (np.median(z) > 4.75 and rows[-1] < 0.7 * h):
            stay |= me
        else:
            cards.append([min(far, 4.9), int(me.sum()), [i]])
    while len(cards) > 1:
        cards.sort(key=lambda c: c[0])
        gap = [n[0] - c[0] for c, n in zip(cards, cards[1:])]
        k = int(np.argmin(gap))
        if gap[k] > 0.12 and len(cards) <= 8:
            break
        (za, na, ia), (zb, nb, ib) = cards[k], cards.pop(k + 1)
        cards[k] = [(za * na + zb * nb) / (na + nb), na + nb, ia + ib]
    far = np.zeros((h, w), np.float32)
    for z, _, ids in cards:
        far[np.isin(who, ids)] = z
    # Crumbs go with whoever is beside them.
    lost = a & (far == 0) & ~stay
    far = np.where(lost, nearest(np.where(stay, 0, far), (far > 0) | stay), far)
    stay |= lost & (far == 0)
    up = lambda m: np.repeat(np.repeat(m, 2, 0), 2, 1)
    return [round(float(c[0]), 3) for c in cards], up(far), up(stay), up(rugs)


def coverage(room):
    """The cut-out, with solid objects (240 to 254 of 255 from Codex) made solid."""
    a = picture("arredi", room, "RGBA")
    return a[..., :3], np.clip((a[..., 3] - 0.06) / 0.86, 0, 1)


Image.MAX_IMAGE_PIXELS = None
only = os.environ.get("ONLY", "").split() or ROOMS + HOUSES
numbers = np.load(f"{base}/numbers.npz")
if out == "free":
    for room in ROOMS:
        n = numbers[room].ravel()
        free = list(range(1, 4000))
        if room in only:
            alpha = spread(coverage(room)[1] > 0.5, 14).ravel()
            seen, hidden = np.bincount(n, minlength=4000), np.bincount(n[alpha], minlength=4000)
            # An object nobody sees is behind the furniture: it goes too.
            free = [i for i in range(1, 4000) if hidden[i] >= 0.6 * seen[i]]
        json.dump(free, open(f"{base}/{room}-free.json", "w"))
    sys.exit()

os.makedirs(out, exist_ok=True)
sheet = {k: Image.open(f"{base}/{k}.png").convert("RGB") for k in ("day", "lamps", "depth")}
LUMA = np.array([0.2126, 0.7152, 0.0722], np.float32)
soft = lambda a: sized(np.clip(a, 0, 4) / 4, (24, 14), Image.BOX) * 4
def layers(room):
    # Opened here: the workers must not share one file handle.
    i, numbers = ROOMS.index(plan(room)), np.load(f"{base}/numbers.npz")
    bare = np.load(f"{base}/walls.npz")
    cut = lambda k: np.asarray(sheet[k].crop((0, 896 * i, 1536, 896 * (i + 1))), np.float32) / 255
    if room in only:
        photo, empty = lin(picture("foto", room, "RGB")), lin(picture("vuota", room, "RGB"))
        rgb, alpha = coverage(room)
        walls = np.clip(bare[plan(room)].astype(np.float32), 0, 1)
    else:
        # Not photographed yet: our own model, in one piece.
        photo = empty = lin(cut("lamps"))
        rgb, alpha, walls = cut("lamps"), np.zeros((896, 1536), np.float32), cut("depth")[..., 0]
    depth = np.minimum(cut("depth")[..., 0], walls)

    # Furniture stands as cards, one distance for each piece: a relief would be
    # drawn out into streaks as soon as the sight comes from the side. The model
    # gives the distance, corrected where the photographed piece is larger: its
    # lowest pixel stands on the floor, and nothing above can be much farther.
    solid = alpha > 0.4
    front, cards = np.ones_like(walls), []
    if solid.any():
        foot = np.zeros(solid.shape, np.int32)
        below = np.full(1536, 895, np.int32)
        for y in range(895, -1, -1):
            edge = solid[y] & (~solid[min(y + 1, 895)] | (y == 895))
            below = np.where(edge, y, below)
            foot[y] = below
        size = FLOOR[foot]
        far = (size < 4.95) & (depth > size / 5 + 0.14)
        metres = np.where(solid & far, size + 0.15, depth * 5)
        cards, far, stay, rugs = pieces(room, solid, metres)
        edge = spread(stay, 6) & (far == 0)
        walls = np.where(stay, np.minimum(walls, metres / 5), walls)
        alpha = np.where(edge, 0, alpha)
        known = far > 0
        front = np.where(spread(known, 16), nearest(far, known) / 5, 1) if known.any() else front
    # In the middle of the room the photograph may show plain floor where our
    # model had a chair. Nothing stands there: only what lines a wall, or was
    # recognised in the picture, keeps its distance.
    if room in only:
        u = np.abs((np.arange(1536) + 0.5) / 1536 - 0.5)[None]
        box = np.minimum(np.minimum(FLOOR, FLOOR[::-1])[:, None], np.minimum(5, 3.5 * (2.4 / (4.63 * u) - 1)))
        aside = u * 4.63 * (3.5 + walls * 5) / 3.5
        ghost = (walls * 5 < box - 0.1) & (walls * 5 < 4.1) & (aside < 1.55)
        # Nor does anything low stand in the front corners, under a bare wall.
        corner = (walls * 5 < box - 0.35) & (walls * 5 < 1.6) & (walls * 5 > box - 0.35)[627][None]
        ghost |= corner & (np.arange(896)[:, None] > 627)
        if solid.any():
            # A rug lies on the floor, whatever our model had standing there.
            ghost = (ghost & ~spread(stay, 6)) | spread(rugs, 12)
        walls = np.where(ghost, box / 5, walls).astype(np.float32)
    # Shelves and mouldings end flush: their recesses are painted, not carved.
    # A cable or the edge of a shelf would be drawn out into a streak.
    walls = flush(flush(walls, 12, (np.maximum, np.minimum)), 34)

    # The room without furniture is the photograph itself, with its shadows and
    # its fire, and the emptied picture only where something stood in the way.
    f = lambda c: Image.fromarray(c.astype(np.float32), "F").resize((256, 149), Image.BOX)
    blur = lambda a: np.stack([np.asarray(f(a[..., c]).resize((1536, 896), Image.BILINEAR)) for c in range(3)], -1)
    taken = spread(alpha > 0.03, 9)
    # The cut-out can sit a few pixels off the photograph: what still differs
    # sharply just outside it is a sliver of the same piece of furniture.
    apart = np.log(photo + 0.01) - np.log(empty + 0.01)
    apart = np.abs(apart - blur(apart)).max(-1) > 0.22
    apart = spread(spread(apart, 1, False), 5)
    # What our model hangs on a wall (a painting, a shelf) belongs to the room.
    if room in only:
        n = numbers[plan(room)]
        size = np.bincount(n.ravel(), minlength=4000)[n] / n.size
        fixed = ~np.isin(n, json.load(open(f"{base}/{plan(room)}-free.json")))
        kept = fixed & (size > 0.0035) & (size < 0.03)
        apart &= ~spread(kept, 10)
    taken |= apart & spread(alpha > 0.03, 30)
    hole = Image.fromarray((taken * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(4))
    hole = np.asarray(hole, np.float32)[..., None] / 255
    # The two pictures never have quite the same light. Their ratio is read all
    # round the furniture and carried across, so no outline stays on the wall.
    clear = 1 - spread(taken, 5).astype(np.float32)
    k = clear[..., None]
    match = np.clip(blur(photo * k) / (blur(empty * k) + 1e-4), 0.3, 3)
    match = np.exp(membrane(np.log(match) * k, clear))
    shell = photo * (1 - hole) + empty * match * hole

    # Colour under the soft edge comes from inside the object.
    inner = nearest(rgb, alpha > 0.93) if (alpha > 0.93).any() else rgb
    keep = np.clip((alpha - 0.75) / 0.18, 0, 1)[..., None]
    rgb = lin(rgb * keep + inner * (1 - keep))

    # One exposure for every room, measured on the whole photograph.
    gain = 0.12 / float(np.exp(np.mean(np.log(photo @ LUMA + 1e-3))))
    gain = float(np.clip(gain, 0.5, 1.8))

    def expose(a):
        a = a * gain
        over = np.maximum(a - 0.6, 0)
        return srgb(a - over + 0.4 * over / (over + 0.4))

    # Daylight keeps the colours of the photograph: brightness changes from
    # place to place, the lamps' warmth is taken away once for the whole room.
    day, lamps = lin(cut("day")), lin(cut("lamps"))
    level = np.clip((soft(day) @ LUMA) / (soft(lamps) @ LUMA + 0.01), 0.1, 2.6)
    warm = np.array([np.percentile(photo[..., c], 90) for c in range(3)])
    white = np.clip((warm @ LUMA) / warm, 0.6, 1.9) ** 0.75
    ratio = np.clip(level[..., None] * white, 0, 4).astype(np.float32)
    if preview:
        size = (768, 448)
        a = sized(alpha, size)[..., None]
        flat = sized(expose(shell), size) * (1 - a) + sized(expose(rgb), size) * a
        by_day = srgb(lin(flat) * sized(ratio / 4, size, Image.BICUBIC) * 4)
        shots = [flat, sized(expose(shell), size), by_day]
        shots += [np.repeat(sized(np.clip(m, 0, 1), size)[..., None], 3, 2) for m in (alpha, front * alpha, walls)]
        os.makedirs(preview, exist_ok=True)
        board = np.concatenate([np.concatenate(shots[:3], 1), np.concatenate(shots[3:], 1)])
        Image.fromarray((np.clip(board, 0, 1) * 255).astype(np.uint8)).save(f"{preview}/{room}.jpg", quality=88)
    near = lambda a: a[1::2, 1::2]
    print(room, "gain", round(gain, 2), "cover", round(float(alpha.mean()), 3), "cards", cards, flush=True)
    done = {
        "shell": sized(expose(shell), BIG),
        "things": sized(expose(rgb), BIG),
        "masks": np.stack([sized(alpha, MID), near(front), near(walls)], -1),
        "relight": sized(np.sqrt(ratio / 4), LOW, Image.BICUBIC),
    }
    return cards, {k: (np.clip(v, 0, 1) * 255 + 0.5).astype(np.uint8) for k, v in done.items()}


# Each worker holds about a gigabyte of floats: six are quick and leave room.
with get_context("fork").Pool(6) as pool:
    done = pool.map(layers, ROOMS + HOUSES, chunksize=1)
json.dump([c for c, _ in done], open(f"{out}/cards.json", "w"))
for k in done[0][1]:
    Image.fromarray(np.concatenate([d[k] for _, d in done])).save(f"{out}/{k}.png")
