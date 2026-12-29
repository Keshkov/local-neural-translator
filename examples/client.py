import json
import sys
from urllib.request import Request, urlopen

payload = {"text": "Good morning!", "from": "en", "to": "es"}
port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
request = Request(f"http://127.0.0.1:{port}/translate",
                  data=json.dumps(payload).encode(),
                  headers={"Content-Type": "application/json"})
with urlopen(request, timeout=30) as response:
    print(json.load(response)["translation"])
