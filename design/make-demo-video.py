"""Build design/sodalbo-demo.mp4 from the exported Figma screens.

Needs Python 3 with Pillow and imageio-ffmpeg (which ships its own ffmpeg):
    python -m pip install pillow imageio-ffmpeg
    python design/make-demo-video.py

The screens come from design/screens/customer and design/screens/admin
(PNG exports of the Figma frames, 360x800). Re-export them from Figma and
re-run this script whenever the designs change, e.g. when the placeholder
food photos are replaced.
"""
import os, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageFilter, ImageFont

PROJ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if len(sys.argv) > 1:
    FFMPEG = sys.argv[1]
else:
    import imageio_ffmpeg
    FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
SCR = os.path.join(PROJ, "design", "screens")
OUT = os.path.join(PROJ, "design", "sodalbo-demo.mp4")
TMP = tempfile.mkdtemp(prefix="sodalbo-demo-")

W, H = 1920, 1080
BG = (255, 246, 239)
ORANGE = (244, 123, 53)
INK = (34, 34, 34)
MUTED = (110, 104, 100)
FONTS = "C:/Windows/Fonts/"
def font(bold, size):
    for name in (["segoeuib.ttf", "arialbd.ttf"] if bold else ["segoeui.ttf", "arial.ttf"]):
        try:
            return ImageFont.truetype(FONTS + name, size)
        except OSError:
            pass
    return ImageFont.load_default()

SCREEN_S, CARD_S, FADE = 3.2, 2.6, 0.5

CUSTOMER = [
    ("01-C1-welcome.png", "Welcome", "Amina opens SoDalbo and taps Log in."),
    ("02-C2-login.png", "Log in", "She signs in with her phone number."),
    ("03-C5-home.png", "Home", "She taps the Barwaaqo Kitchen card."),
    ("04-C7-restaurant.png", "Barwaaqo Kitchen", "She picks Bariis iskukaris from the menu."),
    ("05-C8-food.png", "Bariis iskukaris", "She adds it to her cart."),
    ("06-C9-cart.png", "Cart", "2× Bariis iskukaris + 1× Fresh mango juice.\nContinue to checkout."),
    ("07-C10-checkout.png", "Checkout", "Delivery to Jigjiga Yar, paid with ZAAD.\nPlace order · $12.50"),
    ("08-C11-confirmation.png", "Order placed", "Order SD-261206-0042 is in.\nShe submits her ZAAD payment reference."),
    ("09-C12-tracking.png", "Tracking", "She follows the order while the\nkitchen prepares it."),
]
ADMIN = [
    ("01-A1-login.png", "Admin sign in", "The restaurant admin signs in."),
    ("02-A2-dashboard.png", "Dashboard", "A new order is waiting. Open New orders."),
    ("03-A3-orders.png", "Orders", "Tap order SD-261206-0042."),
    ("04-A4-pending.png", "New order", "Review the items and tap Accept."),
    ("05-A4-ready-time.png", "Choose a ready time", "Accept · ready in 30 min."),
    ("06-A4b-accepted.png", "Accepted", "Tap Start preparing."),
    ("07-A4c-preparing.png", "Preparing", "When the food is ready: Out for delivery."),
    ("08-A4d-out-for-delivery.png", "Out for delivery", "Mark completed stays locked until the\npayment is confirmed. Review & confirm."),
    ("09-A9-payment.png", "Payment details", "Check the ZAAD reference, then\nConfirm payment."),
    ("10-A9b-confirm.png", "Confirm payment?", "Yes, confirm."),
    ("11-A4e-paid.png", "Paid", "Payment confirmed. Mark completed."),
    ("12-A4f-completed.png", "Completed", "Order SD-261206-0042 is done."),
]

# Accept Figma's default export names (frame name + .png) and rename them.
ALIASES = {
    "02-A2-dashboard.png": "A2 ", "03-A3-orders.png": "A3 Orders", "04-A4-pending.png": "A4 Order details",
    "05-A4-ready-time.png": "A4 Accept", "06-A4b-accepted.png": "A4b", "07-A4c-preparing.png": "A4c",
    "08-A4d-out-for-delivery.png": "A4d", "09-A9-payment.png": "A9 ", "10-A9b-confirm.png": "A9b",
    "11-A4e-paid.png": "A4e", "12-A4f-completed.png": "A4f",
}
adir = os.path.join(SCR, "admin")
for target, prefix in ALIASES.items():
    if os.path.exists(os.path.join(adir, target)):
        continue
    for f in os.listdir(adir):
        if f.lower().endswith(".png") and f.startswith(prefix) and not f[0].isdigit():
            os.rename(os.path.join(adir, f), os.path.join(adir, target))
            print("renamed", f, "->", target)
            break

def rounded(img, r):
    mask = Image.new("L", img.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, img.size[0] - 1, img.size[1] - 1], r, fill=255)
    out = Image.new("RGBA", img.size, (0, 0, 0, 0))
    out.paste(img, (0, 0), mask)
    return out, mask

def base():
    im = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([90, 70, 146, 126], 14, fill=ORANGE)
    d.text((118, 97), "Q", font=font(True, 34), fill="white", anchor="mm")
    d.text((166, 98), "SoDalbo", font=font(True, 34), fill=INK, anchor="lm")
    return im, d

def screen_slide(path, section, idx, total, title, body):
    im, d = base()
    shot = Image.open(path).convert("RGBA")
    ph = 900
    pw = round(shot.width * ph / shot.height)
    shot = shot.resize((pw, ph), Image.LANCZOS)
    shot, mask = rounded(shot, 40)
    px, py = 420, (H - ph) // 2 + 20
    shadow = Image.new("RGBA", (pw + 120, ph + 120), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle([60, 70, pw + 60, ph + 70], 40, fill=(80, 40, 10, 70))
    shadow = shadow.filter(ImageFilter.GaussianBlur(24))
    im.paste(shadow, (px - 60, py - 60), shadow)
    im.paste(shot, (px, py), shot)
    tx = px + pw + 140
    d.text((tx, 330), section.upper(), font=font(True, 28), fill=ORANGE)
    d.text((tx, 372), f"Step {idx} of {total}", font=font(False, 28), fill=MUTED)
    d.text((tx, 430), title, font=font(True, 72), fill=INK)
    d.multiline_text((tx, 540), body, font=font(False, 38), fill=INK, spacing=14)
    # progress bar
    bx, bw = tx, 640
    d.rounded_rectangle([bx, 760, bx + bw, 770], 5, fill=(240, 222, 208))
    d.rounded_rectangle([bx, 760, bx + round(bw * idx / total), 770], 5, fill=ORANGE)
    return im

def card(kicker, title, body):
    im, d = base()
    d.text((W // 2, 400), kicker.upper(), font=font(True, 32), fill=ORANGE, anchor="mm")
    d.text((W // 2, 500), title, font=font(True, 84), fill=INK, anchor="mm")
    d.multiline_text((W // 2, 640), body, font=font(False, 38), fill=MUTED, anchor="mm", align="center", spacing=14)
    return im

slides, missing = [], []
def add(im, dur):
    p = os.path.join(TMP, f"{len(slides):02d}.png")
    im.save(p)
    slides.append((p, dur))

add(card("Clickable prototype demo", "SoDalbo", "Restaurant ordering for Somaliland\nOne order, from the customer's phone to the restaurant's admin app"), CARD_S + 0.6)
for section, folder, steps, kicker, title, body in [
    ("Customer app", "customer", CUSTOMER, "Part 1", "Customer app",
     "Amina Yusuf orders 2× Bariis iskukaris and a Fresh mango juice\nfor delivery to Jigjiga Yar, paid with ZAAD: $12.50"),
    ("Admin app", "admin", ADMIN, "Part 2", "Restaurant admin app",
     "Barwaaqo Kitchen handles the same order SD-261206-0042"),
]:
    add(card(kicker, title, body), CARD_S)
    present = [s for s in steps if os.path.exists(os.path.join(SCR, folder, s[0]))]
    missing += [f"{folder}/{s[0]}" for s in steps if s not in present]
    for i, (fn, t, b) in enumerate(present, 1):
        add(screen_slide(os.path.join(SCR, folder, fn), section, i, len(present), t, b), SCREEN_S)
add(card("Thank you", "SoDalbo", "Customer and admin flows: clickable prototypes in Figma"), CARD_S + 0.6)

# ffmpeg: one looped input per slide, chained xfades
args = [FFMPEG, "-y", "-loglevel", "error"]
for p, dur in slides:
    args += ["-loop", "1", "-framerate", "30", "-t", f"{dur}", "-i", p]
parts, prev, offset = [], "[0:v]", 0.0
for i in range(1, len(slides)):
    offset += slides[i - 1][1] - FADE
    lab = f"[x{i}]"
    parts.append(f"{prev}[{i}:v]xfade=transition=fade:duration={FADE}:offset={offset:.3f}{lab}")
    prev = lab
parts.append(f"{prev}format=yuv420p[out]")
args += ["-filter_complex", ";".join(parts), "-map", "[out]", "-r", "30",
         "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-movflags", "+faststart", OUT]
subprocess.run(args, check=True)
total = sum(d for _, d in slides) - FADE * (len(slides) - 1)
print(f"slides={len(slides)} expected_length={total:.1f}s out={OUT}")
print("missing:", missing or "none")
