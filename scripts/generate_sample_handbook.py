"""
SAL'S Detailed Shine — Sample Services Guide
Matches the Safety Handbook branding: navy blue, numbered sections, bilingual.
"""
from reportlab.lib.pagesizes import letter
from reportlab.lib.colors import Color, white, HexColor
from reportlab.lib.units import inch
from reportlab.pdfgen import canvas
from reportlab.lib.enums import TA_LEFT, TA_CENTER
from reportlab.platypus import Paragraph
from reportlab.lib.styles import ParagraphStyle
import os

OUTPUT = os.path.expanduser("~/sas-detail-shine/SAS_Services_Guide.pdf")

# Brand colors
NAVY = HexColor("#1B3A5C")
STEEL_BLUE = HexColor("#5B7FA5")
LIGHT_BG = HexColor("#ECEEF1")
ACCENT = HexColor("#7BA0C4")
WHITE = white

W, H = letter  # 612 x 792


def draw_sidebar(c, height=None, right_accent=True):
    """Draw the left sidebar and optional right accent blocks like the original."""
    # Left sidebar
    c.setFillColor(STEEL_BLUE)
    c.rect(0, 0, 55, H, fill=1, stroke=0)
    # Right top accent
    if right_accent:
        c.setFillColor(ACCENT)
        c.rect(W - 80, H - 60, 80, 60, fill=1, stroke=0)
        # Right mid accent
        c.setFillColor(ACCENT)
        c.rect(W - 15, H / 2 - 30, 15, 60, fill=1, stroke=0)


def draw_page_bg(c):
    """Light gray background."""
    c.setFillColor(LIGHT_BG)
    c.rect(0, 0, W, H, fill=1, stroke=0)


def draw_section_number(c, num, x, y):
    """Draw large italic section number like the original."""
    c.saveState()
    c.setFillColor(NAVY)
    c.setFont("Helvetica-BoldOblique", 54)
    c.drawString(x, y, f"{num:02d}")
    c.restoreState()


def draw_section_title(c, title, x, y):
    """Draw section title next to number."""
    c.saveState()
    c.setFillColor(NAVY)
    c.setFont("Helvetica-Bold", 20)
    lines = title.split("\n")
    for i, line in enumerate(lines):
        c.drawString(x, y - i * 24, line)
    c.restoreState()


def draw_divider(c, x, y, width=300):
    """Horizontal divider line."""
    c.setStrokeColor(NAVY)
    c.setLineWidth(1.5)
    c.line(x, y, x + width, y)


def draw_body_text(c, text, x, y, max_width=380, font_size=11):
    """Draw body text, returns new y position."""
    c.saveState()
    c.setFillColor(NAVY)
    c.setFont("Helvetica", font_size)

    lines = text.split("\n")
    current_y = y
    for line in lines:
        if not line.strip():
            current_y -= font_size + 4
            continue
        # Word wrap
        words = line.split()
        current_line = ""
        for word in words:
            test = current_line + " " + word if current_line else word
            if c.stringWidth(test, "Helvetica", font_size) < max_width:
                current_line = test
            else:
                c.drawString(x, current_y, current_line)
                current_y -= font_size + 4
                current_line = word
        if current_line:
            c.drawString(x, current_y, current_line)
            current_y -= font_size + 4
    c.restoreState()
    return current_y


def draw_bullet_list(c, items, x, y, max_width=360, font_size=11):
    """Draw bulleted list, returns new y."""
    current_y = y
    c.setFillColor(NAVY)
    for item in items:
        c.setFont("Helvetica", font_size)
        bullet_x = x
        text_x = x + 15
        # Bullet
        c.drawString(bullet_x, current_y, "\u2022")
        # Word wrap the item
        words = item.split()
        current_line = ""
        for word in words:
            test = current_line + " " + word if current_line else word
            if c.stringWidth(test, "Helvetica", font_size) < max_width - 15:
                current_line = test
            else:
                c.drawString(text_x, current_y, current_line)
                current_y -= font_size + 4
                current_line = word
        if current_line:
            c.drawString(text_x, current_y, current_line)
            current_y -= font_size + 5
    return current_y


def draw_sub_header(c, text, x, y, font_size=13):
    """Draw a sub-section header."""
    c.setFillColor(NAVY)
    c.setFont("Helvetica-Bold", font_size)
    c.drawString(x, y, text)
    return y - font_size - 6


# ============================================================
# BUILD PDF
# ============================================================
c = canvas.Canvas(OUTPUT, pagesize=letter)

# ── PAGE 1: Cover ──
draw_page_bg(c)

# Top left company name
c.setFillColor(NAVY)
c.setFont("Helvetica", 13)
c.drawString(50, H - 50, "Aquantas LLC")

# Title
c.setFont("Helvetica-BoldOblique", 42)
c.drawString(130, H - 160, "Services")
c.setFont("Helvetica-BoldOblique", 56)
c.drawString(100, H - 220, "Guide")

# Logo circle placeholder
cx, cy, r = W / 2, H / 2 - 20, 120
c.setFillColor(NAVY)
c.circle(cx, cy, r, fill=1, stroke=0)
# Logo text inside circle
c.setFillColor(WHITE)
c.setFont("Helvetica-Bold", 36)
c.drawCentredString(cx, cy + 10, "SAL'S")
c.setFont("Helvetica", 14)
c.drawCentredString(cx, cy - 18, "DETAILED SHINE")
# Decorative lines
c.setStrokeColor(WHITE)
c.setLineWidth(1)
c.line(cx - 70, cy - 2, cx + 70, cy - 2)
c.line(cx - 50, cy + 42, cx + 50, cy + 42)

# Bottom email
c.setFillColor(NAVY)
c.setFont("Helvetica", 10)
c.drawCentredString(W / 2, 60, "Email: AQUANTASLLC@OUTLOOK.COM")
c.setFont("Helvetica", 10)
c.drawCentredString(W / 2, 44, "Phone: 818-987-4286  |  salsdetailedshine.com")

c.showPage()

# ── PAGE 2: Our Services ──
draw_page_bg(c)
draw_sidebar(c)

LM = 90  # left margin after sidebar
TM = H - 100

draw_section_number(c, 1, LM, TM)
draw_section_title(c, "Our\nServices", LM + 70, TM + 5)
draw_divider(c, LM, TM - 30, 350)

y = TM - 55
y = draw_body_text(c, "At Sal's Detailed Shine, we offer a full range of car wash and detailing services. From a quick vacuum to a complete executive detail, every vehicle gets professional care and attention.", LM, y)

y -= 10
services = [
    ("Vacuum Only", "$15 Sedan / $20 SUV", "15 min", "Quick interior vacuum of carpets, mats, and seats."),
    ("Exterior Wash", "$20 Sedan / $30 SUV", "30 min", "Hand wash, wheel cleaning, and tire dressing."),
    ("Super Wash", "$36 Sedan / $46 SUV", "45 min", "Full exterior wash plus interior vacuum and wipe down."),
    ("Interior Detail", "$65 Sedan / $80 SUV", "60 min", "Deep vacuum, carpet shampooing, surface conditioning."),
    ("Deluxe Wash", "$75 Sedan / $95 SUV", "75 min", "Everything in Super Wash plus premium wax and console detail."),
    ("Executive Detail", "$175 Sedan / $195 SUV", "2 hrs", "Ultimate package: clay bar, polish, deep interior, leather conditioning."),
]

for name, price, duration, desc in services:
    if y < 100:
        break
    c.setFillColor(NAVY)
    c.setFont("Helvetica-Bold", 12)
    c.drawString(LM, y, name)
    c.setFont("Helvetica-Bold", 10)
    c.drawRightString(W - 80, y, price)
    y -= 16
    c.setFont("Helvetica", 9)
    c.setFillColor(STEEL_BLUE)
    c.drawString(LM + 10, y, f"{duration}  \u2014  {desc}")
    y -= 22

# Footer
c.setFillColor(NAVY)
c.setFont("Helvetica", 8)
c.drawString(LM, 35, "Aquantas LLC")

c.showPage()

# ── PAGE 3: Nuestros Servicios (Spanish) ──
draw_page_bg(c)
draw_sidebar(c)

draw_section_number(c, 2, LM, TM)
draw_section_title(c, "Nuestros\nServicios", LM + 70, TM + 5)
draw_divider(c, LM, TM - 30, 350)

y = TM - 55
y = draw_body_text(c, "En Sal's Detailed Shine, ofrecemos una gama completa de servicios de lavado y detallado. Desde una aspirada rapida hasta un detallado ejecutivo completo, cada vehiculo recibe cuidado y atencion profesional.", LM, y)

y -= 10
services_es = [
    ("Solo Aspirado", "$15 Sedan / $20 SUV", "15 min", "Aspirado interior de alfombras, tapetes y asientos."),
    ("Lavado Exterior", "$20 Sedan / $30 SUV", "30 min", "Lavado a mano, limpieza de rines y brillo de llantas."),
    ("Super Lavado", "$36 Sedan / $46 SUV", "45 min", "Lavado exterior completo mas aspirado interior y limpieza de superficies."),
    ("Detallado Interior", "$65 Sedan / $80 SUV", "60 min", "Aspirado profundo, shampoo de alfombras, acondicionamiento."),
    ("Lavado Deluxe", "$75 Sedan / $95 SUV", "75 min", "Todo del Super Lavado mas cera premium y detallado de consola."),
    ("Detallado Ejecutivo", "$175 Sedan / $195 SUV", "2 hrs", "Paquete completo: clay bar, pulido, interior profundo, cuero acondicionado."),
]

for name, price, duration, desc in services_es:
    if y < 100:
        break
    c.setFillColor(NAVY)
    c.setFont("Helvetica-Bold", 12)
    c.drawString(LM, y, name)
    c.setFont("Helvetica-Bold", 10)
    c.drawRightString(W - 80, y, price)
    y -= 16
    c.setFont("Helvetica", 9)
    c.setFillColor(STEEL_BLUE)
    c.drawString(LM + 10, y, f"{duration}  \u2014  {desc}")
    y -= 22

c.setFillColor(NAVY)
c.setFont("Helvetica", 8)
c.drawString(LM, 35, "Aquantas LLC")

c.showPage()

# ── PAGE 4: Thank You / Contact ──
draw_page_bg(c)

# Left half — solid blue with "Thank you" text
c.setFillColor(STEEL_BLUE)
c.rect(0, 0, W / 2 - 20, H, fill=1, stroke=0)

# "Thank you" vertical text
c.saveState()
c.setFillColor(WHITE)
c.setFont("Helvetica-BoldOblique", 52)
c.translate(80, H / 2 - 120)
c.rotate(90)
c.drawString(0, 0, "Thank you")
c.restoreState()

# Right side — contact info
rx = W / 2 + 30
c.setFillColor(NAVY)
c.setFont("Helvetica", 11)
c.drawString(rx + 80, H - 50, "Aquantas LLC")

# Logo circle on right
lcx, lcy = rx + 110, H - 180
c.setFillColor(NAVY)
c.circle(lcx, lcy, 70, fill=1, stroke=0)
c.setFillColor(WHITE)
c.setFont("Helvetica-Bold", 22)
c.drawCentredString(lcx, lcy + 8, "SAL'S")
c.setFont("Helvetica", 9)
c.drawCentredString(lcx, lcy - 10, "DETAILED SHINE")
c.setStrokeColor(WHITE)
c.setLineWidth(0.8)
c.line(lcx - 40, lcy, lcx + 40, lcy)

# Section number + Contact Us
draw_section_number(c, 4, rx, H - 320)
c.setFillColor(NAVY)
c.setFont("Helvetica-Bold", 18)
c.drawString(rx + 60, H - 310, "Contact Us")

# Contact details
cy = H - 370
details = [
    ("Phone:", "818-987-4286"),
    ("Email:", "Salsdetailedshine@gmail.com"),
    ("Web:", "salsdetailedshine.com"),
    ("Location:", "Brentwood Country Club"),
]
for label, val in details:
    c.setFont("Helvetica", 10)
    c.setFillColor(STEEL_BLUE)
    c.drawString(rx + 10, cy, label)
    c.setFillColor(NAVY)
    c.setFont("Helvetica-Bold", 11)
    c.drawString(rx + 70, cy, val)
    cy -= 28

c.showPage()
c.save()
print(f"Generated: {OUTPUT}")
