# ManthanBites: naya article Facebook Page par post karta hai
import os, sys, urllib.request, urllib.parse, urllib.error
import xml.etree.ElementTree as ET

SITE = "https://manthanbites.github.io/"
FEEDS = ["feed.xml", "rss.xml", "atom.xml", "feed"]
DONE = "posted_facebook.txt"


def read_feed():
    for name in FEEDS:
        try:
            req = urllib.request.Request(SITE + name, headers={"User-Agent": "Mozilla/5.0"})
            root = ET.fromstring(urllib.request.urlopen(req, timeout=30).read())
        except Exception as e:
            print("Feed nahi mili:", name, e)
            continue
        items = []
        for el in root.iter():
            if el.tag.split("}")[-1] not in ("item", "entry"):
                continue
            title, link = "", ""
            for c in el:
                tag = c.tag.split("}")[-1]
                if tag == "title":
                    title = (c.text or "").strip()
                if tag == "link" and c.get("rel", "alternate") == "alternate":
                    link = (c.get("href") or c.text or "").strip()
            if link:
                items.append((urllib.parse.urljoin(SITE, link), title))
        if items:
            return items
    sys.exit("Koi feed nahi padhi ja saki.")


import re, html, zlib

BASE_TAGS = ["#ManthanBites", "#HealthTips", "#Nutrition"]
KEYWORD_TAGS = [
    (["weight", "वज़न", "motapa", "मोटापा"], "#WeightManagement"),
    (["mindful", "chaba", "चबा"], "#MindfulEating"),
    (["mobile", "phone", "फ़ोन", "फोन", "tv"], "#MindfulEating"),
    (["thali", "थाली", "roti", "रोटी"], "#BalancedDiet"),
    (["protein", "प्रोटीन"], "#Protein"),
    (["chai", "चाय"], "#ChaiLovers"),
    (["sleep", "नींद"], "#SleepWell"),
    (["sugar", "meetha", "मीठ", "चीनी"], "#SugarCravings"),
    (["bloating", "gas", "पाचन", "pachan"], "#GutHealth"),
    (["paani", "पानी", "water"], "#Hydration"),
]
QUESTIONS = [
    "आपकी इस बारे में क्या राय है? कमेंट में बताइए 👇",
    "क्या आप भी ऐसा करते हैं? कमेंट में लिखिए 👇",
    "आपके लिए सबसे आसान आदत कौन-सी है? कमेंट में बताइए 👇",
    "यह जानकारी किसी अपने के काम आ सकती है, उन्हें शेयर करें 💚",
]


def page_info(link, fallback_title):
    title, desc = fallback_title, ""
    try:
        req = urllib.request.Request(link, headers={"User-Agent": "Mozilla/5.0"})
        page = urllib.request.urlopen(req, timeout=30).read().decode("utf-8", "ignore")
        m = re.search(r'<meta[^>]+property="og:description"[^>]+content="([^"]*)"', page)
        if m:
            desc = html.unescape(m.group(1)).strip()
        m = re.search(r'<meta[^>]+property="og:title"[^>]+content="([^"]*)"', page)
        if m:
            title = html.unescape(m.group(1)).strip()
    except Exception as e:
        print("Page info nahi mili:", e)
    return title, desc


def make_message(link, title):
    title, desc = page_info(link, title)
    text = (title + " " + link).lower()
    tags = list(BASE_TAGS)
    for words, tag in KEYWORD_TAGS:
        if tag not in tags and any(w.lower() in text for w in words):
            tags.append(tag)
    question = QUESTIONS[zlib.crc32(link.encode()) % len(QUESTIONS)]
    parts = ["🌿 " + title]
    if desc:
        parts.append(desc)
    parts.append(question)
    parts.append("👉 पूरा लेख पढ़ें: " + link)
    parts.append(" ".join(tags[:5]))
    return "\n\n".join(parts)


def post(link, title):
    data = urllib.parse.urlencode({
        "message": make_message(link, title),
        "link": link,
        "access_token": os.environ["FB_PAGE_TOKEN"],
    }).encode()
    url = "https://graph.facebook.com/v25.0/" + os.environ["FB_PAGE_ID"] + "/feed"
    try:
        print("Post ho gaya:", link, urllib.request.urlopen(url, data, timeout=30).read().decode())
    except urllib.error.HTTPError as e:
        sys.exit("Facebook error: " + e.read().decode())


items = read_feed()
if not os.path.exists(DONE):
    # Pehli baar: purane article post NAHI honge, sirf list banegi
    open(DONE, "w").write("".join(l + "\n" for l, t in items))
    print("Pehli baar:", len(items), "purane article note kar liye.")
    sys.exit()

done = set(open(DONE).read().split())
new = [(l, t) for l, t in items if l not in done]
if not new:
    print("Koi naya article nahi.")
    sys.exit()

link, title = new[-1]  # ek baar me ek hi post
post(link, title)
open(DONE, "a").write(link + "\n")
