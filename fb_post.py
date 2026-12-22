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


def post(link, title):
    data = urllib.parse.urlencode({
        "message": "नया लेख: " + title + "\n\nपूरा पढ़ें 👇",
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
