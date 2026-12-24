"""Körs av GitHub på en virtuell telefon: går igenom appen och kontrollerar varje skärm."""
import base64, io, json, re, subprocess, sys, time
from PIL import Image

APP = "se.unicorndevelopment.malmocityquiz"
FRAGOR = json.load(open("data/fragor.json"))["fragor"][1:]
RATT = {r[3]: r[4] for r in FRAGOR}
FEL = {r[3]: r[5] for r in FRAGOR}


def adb(*a):
    return subprocess.run(["adb", *a], capture_output=True, timeout=90).stdout


def bild(namn):
    time.sleep(1)
    d = adb("exec-out", "screencap", "-p")
    open(namn + ".png", "wb").write(d)
    b = Image.open(io.BytesIO(d)).convert("RGB")
    b.thumbnail((400, 900))
    ut = io.BytesIO()
    b.save(ut, "JPEG", quality=52)
    t = base64.b64encode(ut.getvalue()).decode()
    for i in range(0, len(t), 4000):
        print("BILD", namn, t[i : i + 4000], flush=True)


def texter():
    # Tas bort först: när något rör sig hela tiden går skärmen inte att läsa, och då ska gammal text inte användas
    adb("shell", "rm", "-f", "/sdcard/u.xml")
    adb("shell", "uiautomator", "dump", "/sdcard/u.xml")
    x = adb("exec-out", "cat", "/sdcard/u.xml").decode("utf8", "ignore")
    ut = []
    for m in re.finditer(r'text="([^"]*)"[^>]*?content-desc="([^"]*)"[^>]*?bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', x):
        t = (m[1] or m[2]).replace("&amp;", "&").replace("&#10;", " ").replace("&quot;", '"')
        if t:
            ut.append((t, (int(m[3]) + int(m[5])) // 2, (int(m[4]) + int(m[6])) // 2))
    return ut


def logg():
    return adb("logcat", "-d", "-s", "ReactNativeJS:*", "AndroidRuntime:E").decode("utf8", "ignore")


def fel(varfor):
    print("FEL:", varfor)
    print("På skärmen:", [t[0] for t in texter()])
    print(logg()[-3000:])
    bild("fel")
    sys.exit(1)


def vanta(monster, sek=60):
    slut = time.time() + sek
    while time.time() < slut:
        ts = texter()
        # Den virtuella telefonens egna program hänger sig ibland vid uppstart
        if any("isn't responding" in t[0] for t in ts):
            for t in ts:
                if t[0] == "Wait":
                    adb("shell", "input", "tap", str(t[1]), str(t[2]))
        for t in ts:
            if re.search(monster, t[0]):
                return t
        time.sleep(1.5)
    fel("väntade på " + monster)


def tryck(monster, sek=60):
    t = vanta(monster, sek)
    adb("shell", "input", "tap", str(t[1]), str(t[2]))
    time.sleep(2)
    return t


def startsida(knapp=None, sek=60):
    """Startsidan rör sig hela tiden och går inte att läsa som text. Den känns igen på den gula knappen."""
    slut = time.time() + sek
    while time.time() < slut:
        b = Image.open(io.BytesIO(adb("exec-out", "screencap", "-p"))).convert("RGB")
        B, H = b.size
        p = b.getpixel((B // 2, round(H * 0.76)))
        if abs(p[0] - 232) + abs(p[1] - 196) + abs(p[2] - 92) < 30:
            if knapp:
                x, y = {"stan": (0.5, 0.794), "soffan": (0.5, 0.902), "installningar": (0.885, 0.091)}[knapp]
                adb("shell", "input", "tap", str(round(B * x)), str(round(H * y)))
                time.sleep(2.5)
            return
        time.sleep(2)
    fel("startsidan syns inte")


def har(monster):
    return any(re.search(monster, t[0]) for t in texter())


def svara(fel_svar=False):
    """Svarar rätt (eller fel) på frågan som visas."""
    slut = time.time() + 40
    while time.time() < slut:
        ts = texter()
        for f, r in (FEL if fel_svar else RATT).items():
            if any(t[0] == f for t in ts):
                for t in ts:
                    if t[0] == r:
                        adb("shell", "input", "tap", str(t[1]), str(t[2]))
                        time.sleep(2.5)
                        return f
        time.sleep(1.5)
    fel("hittar ingen fråga att svara på")


adb("install", "-r", "Malmo-CityQuiz.apk")
adb("shell", "settings", "put", "global", "hide_error_dialogs", "1")
adb("shell", "pm", "grant", APP, "android.permission.ACCESS_FINE_LOCATION")
adb("shell", "pm", "grant", APP, "android.permission.ACCESS_COARSE_LOCATION")
time.sleep(75)
adb("logcat", "-c")
adb("emu", "geo", "fix", "13.000244", "55.606133")
adb("shell", "monkey", "-p", APP, "-c", "android.intent.category.LAUNCHER", "1")
startsida(sek=180)
time.sleep(2)
bild("1-start")
startsida("installningar")
vanta("Börja om från noll")
bild("2-installningar")
tryck("^English$")
vanta("^Settings$")
tryck("^Svenska$")
adb("shell", "input", "keyevent", "BACK")
time.sleep(2)
startsida("stan")
vanta("Vad vill du ha frågor om")
bild("3-kategori")
for k in ("Historia", "Arkitektur & konst", "Kultur & personer", "Mat & kuriosa"):
    if not har("^" + k + "$"):
        fel("kategorin saknas: " + k)
tryck("^Starta$")
vanta("Så fungerar det")
bild("4-hjalp")
tryck("^Till kartan$")
vanta("^platser klara$")
for _ in range(30):
    adb("emu", "geo", "fix", "13.000244", "55.606133")
    if "CITYQUIZ karta klar" in logg():
        break
    time.sleep(2)
else:
    fel("kartan laddades inte")
time.sleep(14)
bild("5-karta")
print("Ark:", re.findall(r"CITYQUIZ ark.*", logg()))
# Appen ska ha flyttat kartan till Stortorget. Statyn är mitt på skärmen, under den blå pricken.
b = Image.open("5-karta.png")
B, H = b.size
for dy in (0, 70, -50, 140):
    adb("shell", "input", "tap", str(B // 2), str(H // 2 + dy))
    time.sleep(3)
    if har("Fråga 1 av"):
        break
else:
    fel("markören gick inte att trycka på")
bild("6-fraga")
if not har("Du är på plats"):
    fel("GPS-bonusen visas inte fast telefonen står på platsen")
print("Svarade på:", svara())
vanta("^Rätt svar!$")
bild("7-svar")
if not har(r"^\+30 poäng$"):
    fel("30 poäng visas inte")
tryck("^Nästa fråga$", 20)
print("Svarade på:", svara())
for _ in range(4):
    time.sleep(2)
    if not har("^Till kartan$"):
        break
    tryck("^Till kartan$")
if not re.search(r"CITYQUIZ poäng'?, 60", logg()):
    fel("poängen ska vara 60 efter två rätta svar på plats")
time.sleep(4)
bild("8-karta-efter")
adb("shell", "input", "keyevent", "BACK")
startsida("soffan")
vanta("Fråga 1 av 20")
bild("9-soffa")
svara()
bild("10-soffa-svar")
tryck("^Nästa fråga$")
svara(fel_svar=True)
vanta("^Fel svar$")
bild("11-fel-svar")
tryck("^Nästa fråga$")
for i in range(3, 21):
    svara()
    tryck("^Nästa fråga$" if i < 20 else "^Se resultatet$")
vanta("^rätt av 20$")
if not har("^19$"):
    fel("resultatet ska vara 19 rätt")
bild("12-resultat")
tryck("^Till start$")
startsida()
if re.search(r"FATAL|AndroidRuntime", logg()):
    fel("appen kraschade")
print("Telefonen: alla kontroller godkända")
