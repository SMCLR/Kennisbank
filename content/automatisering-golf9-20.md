---
id: auto-data-regex-lookahead-named-groups
title: Gevorderde reguliere expressies met named capture groups en lookaround
category: automatisering
subcategory: Tekstverwerking
description: Gevorderde reguliere expressies met named capture groups, non-greedy quantifiers en lookahead/lookbehind inzetten om complexe logregels en configuraties nauwkeurig te parsen.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Regex, Python, PowerShell, PCRE2]
tags: [regex, named-capture-groups, lookahead, lookbehind, non-greedy, backtracking, Python, PowerShell, tekstverwerking]
wp: [P2-K1-W2, B1-K2-W2]
related: [regex-reguliere-expressies-beheer, regex-powershell-bash-praktijk, auto-data-log-parsing-grok-patronen]
status: practice
errorcodes: []
source: Python re module documentation | https://docs.python.org/3/library/re.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard reguliere expressies met genummerde groepen (`$1`, `\1`) en hebzuchtige (greedy) patronen zoals `.*` worden bij complexe logregels en configuratiebestanden snel onleesbaar en foutgevoelig. Met named capture groups, non-greedy matching en lookaround-asserties (lookahead en lookbehind) bouw je onderhoudbare patronen die exact de gewenste velden extraheren zonder omliggende scheidingstekens mee te nemen.

## Kernonderdelen en opties

| Constructie | Syntaxis (Python / .NET) | Werking | Praktisch voorbeeld |
| --- | --- | --- | --- |
| Named capture group | `(?P<naam>...)` (Python) / `(?<naam>...)` (.NET) | Slaat de match op onder een leesbare veldnaam | `(?P<ip>\d{1,3}(?:\.\d{1,3}){3})` |
| Non-capturing group | `(?:...)` | Groepeert zonder een capture-slot te verbruiken | `(?:GET\|POST)` |
| Non-greedy quantifier | `*?`, `+?`, `??` | Matcht zo weinig mogelijk tekens tot het volgende anker | `"(?P<pad>.*?)"` |
| Positive lookahead | `(?=...)` | Vereist dat het patroon direct volgt zonder het te consumeren | `\d+(?=ms\b)` |
| Negative lookahead | `(?!...)` | Sluit een vervolgpatroon uit zonder tekens te consumeren | `user=(?!root\b)\w+` |
| Positive lookbehind | `(?<=...)` | Vereist dat het patroon direct voorafgaat | `(?<=status=)\d{3}` |
| Negative lookbehind | `(?<!...)` | Sluit een voorafgaand patroon uit | `(?<!# )Listen\s+\d+` |

Let bij lookbehind op de engine-beperkingen: Python `re` vereist een vaste lengte binnen `(?<=...)` (bijvoorbeeld `(?<=id=)` wel, `(?<=id=\s*)` niet), terwijl PowerShell (.NET) wel variabele lengte in lookbehind ondersteunt.

## Stappenplan en voorbeeldscript

Het volgende Python-script gebruikt `re.VERBOSE` om een gevorderde regex leesbaar op te splitsen met commentaar, named capture groups, non-greedy aanhalingstekens en een negative lookahead om interne healthchecks uit te sluiten.

```python safe
import re

LOG_LINES = [
    '2026-12-09T08:14:22Z src=10.20.4.18 user=jansen method="POST" path="/api/v1/orders" status=201 dur=42ms',
    '2026-12-09T08:14:23Z src=10.20.4.19 user=healthcheck method="GET" path="/healthz" status=200 dur=3ms',
    '2026-12-09T08:14:25Z src=192.168.10.5 user=admin method="DELETE" path="/api/v1/tokens" status=403 dur=118ms',
]

PATTERN = re.compile(
    r"""
    ^(?P<timestamp>\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z)\s+
    src=(?P<src_ip>\d{1,3}(?:\.\d{1,3}){3})\s+
    user=(?!healthcheck\b)(?P<user>\w+)\s+
    method="(?P<method>GET|POST|PUT|DELETE)"\s+
    path="(?P<path>[^"]+?)"\s+
    status=(?P<status>\d{3})\s+
    dur=(?P<duration_ms>\d+)(?=ms\b)
    """,
    re.VERBOSE,
)

for line in LOG_LINES:
    match = PATTERN.search(line)
    if match:
        print(match.groupdict())
```

In PowerShell (.NET regex) gebruik je `(?<naam>...)` in combinatie met de automatische variabele `$Matches` en ondersteuning voor variabele lookbehind.

```powershell safe
$regels = @(
    'Listen 8080 # app-poort',
    '# Listen 9090',
    'Listen 8443 # tls-poort'
)

$patroon = '(?<!#\s*)Listen\s+(?<poort>\d+)(?=\s+#|\s*$)'

foreach ($regel in $regels) {
    if ($regel -match $patroon) {
        [pscustomobject]@{
            Poort = [int]$Matches.poort
            Regel = $regel
        }
    }
}
```

## Voorbeeld

```text output
{'timestamp': '2026-12-09T08:14:22Z', 'src_ip': '10.20.4.18', 'user': 'jansen', 'method': 'POST', 'path': '/api/v1/orders', 'status': '201', 'duration_ms': '42'}
{'timestamp': '2026-12-09T08:14:25Z', 'src_ip': '192.168.10.5', 'user': 'admin', 'method': 'DELETE', 'path': '/api/v1/tokens', 'status': '403', 'duration_ms': '118'}
```

## Veelvoorkomende fouten

- **Catastrophic backtracking door geneste quantifiers**: Patronen zoals `(a+)+` of `.*?.*` op lange niet-matchende regels veroorzaken exponentiële CPU-belasting. Gebruik bij voorkeur een negated character class zoals `[^"]+` in plaats van `.*?` wanneer je tot een vast scheidingsteken leest.
- **Variabele lookbehind in Python `re`**: `(?<=user=\s*)` geeft `re.error: look-behind requires fixed-width pattern`. Verplaats het variabele deel buiten de lookbehind of gebruik een named group met een vaste prefix.
- **Vergeten van ankers of woordgrenzen**: Zonder `\b` of `$` matcht `(?!root)` nog steeds op `root` door één teken terug te schuiven of op `rootadmin`. Voeg altijd `\b` toe bij uitsluiting van hele woorden.
- **Verkeerde syntaxis tussen engines**: Python gebruikt `(?P<naam>...)`, terwijl PowerShell/.NET en PCRE2 `(?<naam>...)` gebruiken. Controleer altijd het dialect van je runtime.

## Controle achteraf

Test het patroon tegen zowel geldige regels, randgevallen (lege waarden, ontsnapte tekens) als een lange niet-matchende regel om prestaties en nauwkeurigheid te verifiëren.

```python safe
import time

bad_line = "2026-12-09T08:14:22Z " + "a" * 50000
start = time.perf_counter()
assert PATTERN.search(bad_line) is None
elapsed_ms = (time.perf_counter() - start) * 1000
print(f"Niet-matchende test afgerond in {elapsed_ms:.2f} ms")
```

---
id: auto-data-sed-multiregelselectie-patronen
title: Geavanceerde sed-patronen met adresbereiken en alternatieve delimiters
category: automatisering
subcategory: Bash
description: Configuratieblokken in Linux-bestanden gericht uitlezen en aanpassen met sed-adresbereiken, alternatieve scheidingstekens en veilige in-place bewerking.
kind: procedure
platform: Linux / Bash
difficulty: gemiddeld
tech: [GNU sed, Bash, Linux]
tags: [sed, adresbereik, in-place, delimiter, tekstverwerking, Bash, Linux, configuratiebeheer]
wp: [P2-K1-W2, B1-K2-W2]
related: [bash-tekstverwerking-awk-sed-cut, regex-powershell-bash-praktijk, auto-data-diff-patch-config-vergelijken]
status: practice
errorcodes: []
source: GNU sed manual | https://www.gnu.org/software/sed/manual/sed.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In configuratiebestanden zoals `sshd_config`, Nginx-vhosts of `/etc/fstab` wil je vaak alleen regels binnen een specifiek blok aanpassen, of paden met schuine strepen (`/var/www/...`) vervangen zonder onleesbare escape-reeksen (`\/`). Met `sed`-adresbereiken (`/start/,/eind/`), alternatieve delimiters en een veilige back-upworkflow voer je gerichte en herhaalbare aanpassingen uit vanuit Bash-scripts.

## Kernonderdelen en opties

| Onderdeel / vlag | Functie | Praktische toepassing |
| --- | --- | --- |
| `-n` | Onderdrukt standaard uitvoer; alleen expliciete `p`-acties worden getoond | Gericht blokken extraheren uit grote configs |
| `-E` | Activeert Extended Regular Expressions (ERE) | Minder escapes voor `+`, `?`, `(` en `\|` |
| `-i.bak` | Bewerkt het bestand in-place en bewaart direct een `.bak`-kopie | Veilig wijzigen in scripts met terugvaloptie |
| `/start/,/eind/` | Selecteert alle regels van het eerste startpatroon tot en met het eindpatroon | Alleen binnen een sectie of `location`-blok werken |
| `s\|oud\|nieuw\|g` | Vervangingscommando met `\|` of `#` als scheidingsteken | Voorkomt `\/`-chaos bij bestandspaden en URL's |
| `{ ... }` | Groepeert meerdere `sed`-opdrachten voor hetzelfde adresbereik | Meerdere substituties binnen één geselecteerd blok |

## Stappenplan en voorbeeldscript

Bekijk eerst het doelblok met `-n` zonder wijzigingen aan te brengen. Hieronder selecteren we een Nginx `location /api/`-blok en controleren we de huidige `proxy_pass`-regel.

```bash safe
CONFIG="/etc/nginx/sites-available/app.conf"

# Alleen het blok vanaf 'location /api/' tot de sluitende accolade tonen
sed -n '/location \/api\//,/^[[:space:]]*}/p' "$CONFIG"
```

Pas daarna met `-i.bak` en een alternatieve delimiter (`|`) uitsluitend de regels binnen dat adresbereik aan. We testen eerst op een tijdelijke kopie of controleren het verschil met `diff -u` voordat een service wordt herladen.

```bash change
#!/usr/bin/env bash
set -euo pipefail

CONFIG="/etc/nginx/sites-available/app.conf"
NEW_UPSTREAM="http://10.20.5.12:8080/v2/"
BACKUP="${CONFIG}.$(date +%Y%m%d-%H%M%S).bak"

cp -p "$CONFIG" "$BACKUP"

# Wijzig proxy_pass en verwijder verouderde debug-header alleen binnen location /api/
sed -E -i '/location \/api\//,/^[[:space:]]*}/ {
    s|(proxy_pass[[:space:]]+)[^;]+;|\1'"$NEW_UPSTREAM"';|
    /X-Debug-Mode/d
}' "$CONFIG"

diff -u "$BACKUP" "$CONFIG" || true
```

Wanneer je niet wilt dat een variabele in de `sed`-expressie speciale tekens zoals `&` of `|` breekt, escape je deze vooraf in Bash.

```bash safe
RAW_VALUE="https://api.intern.local/v2?a=1&b=2"
ESCAPED_VALUE=$(printf '%s\n' "$RAW_VALUE" | sed -e 's/[&|\\]/\\&/g')
printf 'Veilig ge-escaped voor sed: %s\n' "$ESCAPED_VALUE"
```

## Voorbeeld

```text output
--- /etc/nginx/sites-available/app.conf.20261209-091500.bak
+++ /etc/nginx/sites-available/app.conf
@@ -14,7 +14,6 @@
     location /api/ {
-        proxy_pass http://10.20.5.10:8080/v1/;
-        add_header X-Debug-Mode "true";
+        proxy_pass http://10.20.5.12:8080/v2/;
         proxy_set_header Host $host;
     }
```

## Veelvoorkomende fouten

- **Verschil tussen GNU `sed` en BSD/macOS `sed` bij `-i`**: Op Linux volstaat `sed -i`, terwijl BSD/macOS `sed -i ''` vereist. Maak een expliciete back-up met `cp -p` of gebruik `sed -i.bak` (zonder spatie) voor portabiliteit.
- **Te ruim adresbereik bij geneste accolades**: `/location/,/}/` stopt bij de eerste regel met `}`. Veranker het eindpatroon met inspringing (`^[[:space:]]*}`) of gebruik voor diep geneste formaten liever een echte parser.
- **Niet-ge-escapede `&` in vervangingstekst**: In het vervangingsgedeelte van `sed` betekent `&` de volledige gematchte tekst. Zonder escaping verandert een URL met `&` in een ongeldige regel.
- **Startpatroon zonder eindpatroon**: Als het eindpatroon ontbreekt in het bestand, past `sed` de bewerking toe tot en met de allerlaatste regel van het bestand.

## Controle achteraf

Verifieer dat de bewerking idempotent is (een tweede uitvoering geeft geen diff) en controleer de configuratiesyntaxis van de doelservice.

```bash safe
# Controleer het aangepaste blok en valideer Nginx-syntaxis
sed -n '/location \/api\//,/^[[:space:]]*}/p' /etc/nginx/sites-available/app.conf
sudo nginx -t
```

---
id: auto-data-jq-complexe-transformaties
title: Complexe JSON-transformaties met jq (reduce, group_by en @csv)
category: automatisering
subcategory: Bash
description: Geneste JSON-API-uitvoer aggregeren, groeperen, omzetten naar CSV en veilig ontbrekende velden afvangen met geavanceerde jq-filters.
kind: script
platform: Linux / Bash
difficulty: gevorderd
tech: [jq, JSON, Bash, CSV]
tags: [jq, JSON, reduce, group_by, csv, alternatief-operator, API, Bash, datatransformatie]
wp: [P2-K1-W2, B1-K2-W2]
related: [jq-spiekbrief-json-verwerken-scripts, bash-jq-json-verwerken-cli, yq-yaml-verwerken-twee-tools-bash-powershell]
status: practice
errorcodes: []
source: jq Manual | https://jqlang.github.io/jq/manual/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor het ophalen van één veld volstaat `jq '.name'`, maar echte API-responsen van Azure, Kubernetes, Ansible of monitoringtools bevatten diep geneste lijsten, ontbrekende optionele velden (`null`) en metrische waarden die je wilt optellen of exporteren naar CSV. Met `group_by`, `map`, `reduce`, `@csv` en de fallback-operator `//` bouw je een volledige ETL-stap rechtstreeks in je shell-pipeline zonder extra Python-script.

## Kernonderdelen en opties

| Filter / operator | Werking | Typisch gebruik |
| --- | --- | --- |
| `//` (alternative operator) | Levert de rechterwaarde als links `null` of `false` is | Veilige standaardwaarde bij ontbrekende JSON-velden |
| `?` (optional object/index) | Onderdrukt foutmelding als het type niet klopt | `.tags.owner? // "onbekend"` op wisselende schema's |
| `group_by(.veld)` | Sorteert en groepeert een array in sub-arrays per sleutel | Servers groeperen per omgeving of datacenter |
| `map(expr)` | Past een expressie toe op elk element in een array | Velden normaliseren of berekenen per groep |
| `reduce EXPR as $x (INIT; UPDATE)` | Bouwt stapsgewijs één eindobject of totaal op | Lookup-tabellen of sommaties maken over grote lijsten |
| `@csv` + `-r` | Formatteert een array correct als RFC 4180 CSV-regel | Rapportages genereren voor Excel of BI-tools |

## Stappenplan en voorbeeldscript

Stel dat een cloud-inventarisatiebestand `servers.json` VM-objecten bevat waarbij sommige machines geen `tags.owner` of `cost_monthly` hebben. Het onderstaande script groepeert per omgeving, berekent aantallen en maandkosten en exporteert zowel een JSON-samenvatting als een nette CSV-rapportage.

```bash safe
#!/usr/bin/env bash
set -euo pipefail

INPUT_JSON="servers.json"

# 1. Groeperen per omgeving en totalen berekenen met map en //
jq '
  group_by(.env // "unassigned")
  | map({
      environment: (.[0].env // "unassigned"),
      vm_count: length,
      running_count: (map(select(.state == "running")) | length),
      total_monthly_eur: (map(.cost_monthly // 0) | add),
      owners: (map(.tags.owner? // "onbekend") | unique)
    })
' "$INPUT_JSON"
```

Met `reduce` bouw je in één doorloop een sleutel-waarde-index (`hostname -> kostprijs`) en met `@csv` plus `-r` schrijf je direct een CSV met kopregel.

```bash safe
# 2. Lookup-object bouwen met reduce
jq '
  reduce .[] as $vm ({}; .[$vm.hostname] = {
    env: ($vm.env // "unassigned"),
    owner: ($vm.tags.owner? // "onbekend"),
    cost: ($vm.cost_monthly // 0)
  })
' servers.json

# 3. Exporteren naar CSV met kopregel en veilige fallback-waarden
jq -r '
  ["hostname","env","state","owner","cost_monthly"],
  (.[] | [
    .hostname,
    (.env // "unassigned"),
    (.state // "unknown"),
    (.tags.owner? // "onbekend"),
    (.cost_monthly // 0)
  ])
  | @csv
' servers.json > rapport-servers.csv
```

## Voorbeeld

```text output
[
  {
    "environment": "prod",
    "vm_count": 2,
    "running_count": 2,
    "total_monthly_eur": 245.5,
    "owners": ["platform-team"]
  },
  {
    "environment": "test",
    "vm_count": 1,
    "running_count": 0,
    "total_monthly_eur": 0,
    "owners": ["onbekend"]
  }
]
```

## Veelvoorkomende fouten

- **Vergeten van `-r` (raw output) bij `@csv`**: Zonder `-r` zet `jq` de hele CSV-regel nogmaals tussen dubbele aanhalingstekens en escaped hij interne quotes met `\"`.
- **`false // "default"` overschrijft legitieme booleans**: De operator `//` triggert op zowel `null` als `false`. Gebruik voor booleans liever `if .enabled == null then true else .enabled end`.
- **Null-fouten bij `add` op een lege array**: `[] | add` geeft `null` terug. Combineer daarom altijd met `// 0` wanneer je rekenkundige sommen maakt: `(map(.cost // 0) | add) // 0`.
- **Ongequote filterbestanden bij complexe queries**: Zet lange `jq`-filters in een apart `.jq`-bestand en roep ze aan met `jq -f transform.jq` om shell-escapingproblemen te vermijden.

## Controle achteraf

Valideer dat het gegenereerde JSON-document geldig is met `jq empty` en controleer het aantal regels in het CSV-bestand.

```bash safe
jq empty servers.json && echo "Invoer-JSON is geldig"
wc -l rapport-servers.csv
head -n 5 rapport-servers.csv
```

---
id: auto-data-powershell-convertfrom-stringdata-ini
title: INI-bestanden, key-value configs en vaste-breedte tabellen parsen in PowerShell
category: automatisering
subcategory: PowerShell
description: INI-bestanden, key-value configuraties en vaste-breedte CLI-tabellen omzetten naar gestructureerde PowerShell-objecten met ConvertFrom-StringData en regex.
kind: script
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gemiddeld
tech: [PowerShell, INI, Regex]
tags: [PowerShell, ConvertFrom-StringData, INI, key-value, tekstverwerking, vaste-breedte, PSCustomObject, configuratie]
wp: [P2-K1-W2, B1-K2-W2]
related: [powershell-csv-json-xml-verwerken, regex-powershell-bash-praktijk, auto-data-regex-lookahead-named-groups]
status: practice
errorcodes: []
source: Microsoft Learn ConvertFrom-StringData | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/convertfrom-stringdata | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Niet elke applicatie of Windows-tool levert JSON of XML. Oudere services gebruiken `.ini`-bestanden met `[Sectie]`-koppen, Linux-achtige `.env`-bestanden bevatten `sleutel=waarde`-regels en consoletools zoals `netstat` of `quser` geven teksttabellen met vaste kolombreedtes terug. Door deze formaten om te zetten naar hashtables en `PSCustomObject`-instanties kun je ze alsnog betrouwbaar filteren met `Where-Object` en exporteren naar CSV of JSON.

## Kernonderdelen en opties

| Techniek / cmdlet | Geschikt voor | Aandachtspunt |
| --- | --- | --- |
| `ConvertFrom-StringData` | Eenvoudige `sleutel=waarde`-regels zonder secties | Behandelt `\` als escape-teken; verdubbel paden (`\\`) vooraf |
| `switch -Regex -File` | INI-bestanden met `[Sectie]`-koppen en commentaarregels | Snel, geheugenzuinig en behoudt sectiestructuur |
| `-split '\s{2,}'` | Console-uitvoer met minstens twee spaties tussen kolommen | Werkt betrouwbaar zolang lege cellen niet ontbreken |
| `Substring(start, lengte)` | Strikte vaste-breedte tabellen met lege cellen | Vereist vooraf bekende of uit de header afgeleide kolomposities |

## Stappenplan en voorbeeldscript

De volgende functie parst een compleet INI-bestand (inclusief commentaar met `;` of `#` en Windows-paden met backslashes) naar een geneste `[ordered]`-hashtable per sectie.

```powershell safe
function ConvertFrom-IniFile {
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)]
        [ValidateScript({ Test-Path $_ -PathType Leaf })]
        [string]$Path
    )

    $resultaat = [ordered]@{}
    $huidigeSectie = 'Global'
    $resultaat[$huidigeSectie] = [ordered]@{}

    switch -Regex -File $Path {
        '^\s*[;#]' { continue }
        '^\s*$' { continue }
        '^\s*\[(?<sectie>[^\]]+)\]\s*$' {
            $huidigeSectie = $Matches.sectie.Trim()
            if (-not $resultaat.Contains($huidigeSectie)) {
                $resultaat[$huidigeSectie] = [ordered]@{}
            }
            continue
        }
        '^\s*(?<key>[^=]+?)\s*=\s*(?<val>.*)$' {
            $resultaat[$huidigeSectie][$Matches.key.Trim()] = $Matches.val.Trim()
        }
    }

    return $resultaat
}

# Voorbeeld: eenvoudig key-value blok met ConvertFrom-StringData (paden eerst escapen)
$rawEnv = @(
    'APP_ENV=Production'
    'LOG_DIR=C:\Logs\App'
    'TIMEOUT_SEC=30'
) -join "`n"

$envData = ConvertFrom-StringData -StringData ($rawEnv -replace '\\', '\\')
$envData
```

Voor vaste-breedte uitvoer (bijvoorbeeld een tabel met vaste kolomposities waarbij sommige kolommen leeg kunnen zijn) lees je de startpositie van de koppen of gebruik je `-split '\s{2,}'` na het overslaan van de kopregel.

```powershell safe
$tabel = @(
    'NAAM                STATUS      POORT   OMSCHRIJVING'
    'AppWorker01         Running     8080    Primaire API'
    'AppWorker02         Stopped             Reserve instantie'
)

$objecten = foreach ($regel in ($tabel | Select-Object -Skip 1)) {
    $aangevuld = $regel.PadRight(60)
    [pscustomobject]@{
        Naam         = $aangevuld.Substring(0, 20).Trim()
        Status       = $aangevuld.Substring(20, 12).Trim()
        Poort        = $aangevuld.Substring(32, 8).Trim()
        Omschrijving = $aangevuld.Substring(40).Trim()
    }
}

$objecten | Format-Table -AutoSize
```

## Voorbeeld

```text output
Name        Value
----        -----
APP_ENV     Production
LOG_DIR     C:\Logs\App
TIMEOUT_SEC 30

Naam        Status  Poort Omschrijving
----        ------  ----- ------------
AppWorker01 Running 8080  Primaire API
AppWorker02 Stopped       Reserve instantie
```

## Veelvoorkomende fouten

- **Verdwenen backslashes in `ConvertFrom-StringData`**: `ConvertFrom-StringData` interpreteert `\t`, `\n` en `\\` als escape-sequenties, waardoor `C:\Temp\new` verminkt raakt. Vervang `\` altijd eerst door `\\` met `-replace '\\', '\\'`.
- **Dubbele sleutels in dezelfde sectie**: `ConvertFrom-StringData` gooit een foutmelding bij dubbele keys in één stringblok. Gebruik de `switch -Regex`-methode als latere waarden eerdere mogen overschrijven of als je waarden in een lijst wilt verzamelen.
- **`ArgumentOutOfRangeException` bij `Substring()`**: Als een regel korter is dan de verwachte kolompositie (bijvoorbeeld door een lege laatste kolom), faalt `Substring()`. Roep eerst `.PadRight()` aan op een veilige minimumlengte.
- **Onzichtbare BOM of CRLF-resten**: Bij het inlezen van externe bestanden met `Get-Content -Raw` kan `\r` achter de waarde blijven hangen; gebruik altijd `.Trim()` op zowel sleutel als waarde.

## Controle achteraf

Controleer dat alle secties en sleutels correct zijn ingelezen en dat numerieke of lege waarden het verwachte type hebben.

```powershell safe
$cfg = ConvertFrom-IniFile -Path '.\app.ini'
$cfg.Keys
$cfg['Database']['Server']
$objecten | Where-Object { $_.Status -eq 'Stopped' } | ConvertTo-Json
```

---
id: auto-data-python-textfsm-ntc-templates
title: CLI-uitvoer omzetten naar JSON met TextFSM en ntc-templates
category: automatisering
subcategory: Netwerkautomatisering
description: Ongestructureerde Cisco IOS-, NX-OS- en Linux CLI-uitvoer automatisch parsen naar gestructureerde Python-dicts en JSON met TextFSM en ntc-templates.
kind: script
platform: Python 3
difficulty: gevorderd
tech: [Python, TextFSM, ntc-templates, JSON]
tags: [TextFSM, ntc-templates, Python, netwerkautomatisering, Cisco, CLI-parsing, JSON, SSH]
wp: [P2-K1-W2, P2-K2-W1]
related: [python-jinja2-netwerkconfiguraties-genereren, auto-data-regex-lookahead-named-groups, auto-data-log-parsing-grok-patronen]
status: practice
errorcodes: []
source: NTC Templates documentation | https://ntc-templates.readthedocs.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Netwerkapparatuur zonder RESTCONF- of NETCONF-ondersteuning (zoals oudere switches en routers) geeft statusinformatie terug als menselijk leesbare CLI-tabellen (`show ip interface brief`, `show vlan`, `show bgp summary`). In plaats van per commando breekbare regex-scripts te schrijven, gebruik je Google's TextFSM-state machine en de community-bibliotheek `ntc-templates` om CLI-uitvoer direct om te zetten naar gestructureerde JSON.

## Kernonderdelen en opties

| Component | Functie | Praktische rol |
| --- | --- | --- |
| `Value` (in `.textfsm`) | Definieert een uitvoerveld met een reguliere expressie | Bepaalt de JSON-sleutelnamen en verwachte patronen |
| `Start` / staten | Beschrijft regels en overgangen in de state machine | Verwerkt meerregelige blokken zoals interface-details |
| `-> Record` | Slaat de gevulde waarden op als één resultaatrij en wist ze | Maakt per interface of VLAN een afzonderlijk object |
| `Filldown` | Houdt een waarde vast over meerdere records heen | Handig voor een gedeelde context zoals `VRF` of `VLAN` |
| `ntc_templates.parse.parse_output()` | Kiest automatisch het juiste template op basis van platform en commando | Direct bruikbaar voor honderden Cisco-, Juniper-, Arista- en Linux-commando's |

## Stappenplan en voorbeeldscript

Installeer `textfsm` en `ntc-templates` in een virtuele Python-omgeving.

```bash change
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade textfsm ntc-templates
```

Gebruik `parse_output()` om standaard CLI-uitvoer direct te parsen, of laad een eigen `.textfsm`-template voor maatwerkuitvoer.

```python safe
import json
from ntc_templates.parse import parse_output

RAW_OUTPUT = """
Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0     10.10.1.1       YES NVRAM  up                    up
GigabitEthernet0/1     10.10.2.1       YES NVRAM  up                    up
GigabitEthernet0/2     unassigned      YES unset  administratively down down
"""

parsed = parse_output(
    platform="cisco_ios",
    command="show ip interface brief",
    data=RAW_OUTPUT,
)

# Filter op interfaces die niet 'up' zijn
down_interfaces = [
    intf for intf in parsed
    if intf["status"] != "up" or intf["proto"] != "up"
]

print(json.dumps(parsed, indent=2))
print(f"Aantal interfaces niet operationeel: {len(down_interfaces)}")
```

Voor eigen of afwijkende CLI-uitvoer (bijvoorbeeld een interne Linux-tool) schrijf je een klein `.textfsm`-templatebestand en verwerk je het rechtstreeks met `textfsm.TextFSM`.

```text
Value INTERFACE (\S+)
Value IP_ADDRESS (\S+)
Value STATUS (up|down|administratively down)

Start
  ^${INTERFACE}\s+${IP_ADDRESS}\s+\S+\s+\S+\s+${STATUS} -> Record
```

```python safe
import textfsm

with open("custom_interfaces.textfsm", encoding="utf-8") as tpl_file:
    fsm = textfsm.TextFSM(tpl_file)
    rows = fsm.ParseTextToDicts(RAW_OUTPUT)

for row in rows:
    print(row)
```

## Voorbeeld

```text output
[
  {
    "intf": "GigabitEthernet0/0",
    "ipaddr": "10.10.1.1",
    "status": "up",
    "proto": "up"
  },
  {
    "intf": "GigabitEthernet0/1",
    "ipaddr": "10.10.2.1",
    "status": "up",
    "proto": "up"
  },
  {
    "intf": "GigabitEthernet0/2",
    "ipaddr": "unassigned",
    "status": "administratively down",
    "proto": "down"
  }
]
Aantal interfaces niet operationeel: 1
```

## Veelvoorkomende fouten

- **Lege lijst `[]` als uitvoer**: De kolomopmaak of commandonaam wijkt subtiel af van het template (bijvoorbeeld een nieuwere IOS-XE versie). Controleer het exacte templatebestand in `ntc_templates/templates/` en pas zo nodig een eigen kopie aan via de omgevingsvariabele `NTC_TEMPLATES_DIR`.
- **Verkeerde platformnaam**: `ntc-templates` gebruikt Netmiko-platformnamen zoals `cisco_ios`, `cisco_nxos`, `arista_eos` en `linux`. Een typfout levert een `Exception: No template found` op.
- **Ontbrekende `Record`-actie op de laatste regel**: Bij meerregelige blokken wordt het laatste record soms niet weggeschreven als er geen EOF-trigger is. TextFSM schrijft bij `EOF` automatisch het laatste gevulde record weg, mits de velden niet tussentijds zijn geleegd.
- **Windows-regeleinden (`\r\n`) in CLI-captures**: Normaliseer captures uit SSH-sessies met `data.replace("\r\n", "\n")` om ankerfouten bij `$` te voorkomen.

## Controle achteraf

Controleer in een geautomatiseerde test dat het aantal geparste records overeenkomt met het verwachte aantal interfaces en dat verplichte sleutels aanwezig zijn.

```python safe
assert len(parsed) == 3, f"Verwachtte 3 interfaces, kreeg {len(parsed)}"
assert all("intf" in row and "status" in row for row in parsed)
print("TextFSM-validatie geslaagd")
```

---
id: auto-data-diff-patch-config-vergelijken
title: Configuratiebestanden vergelijken en patchen met diff -u en patch
category: automatisering
subcategory: Bash
description: Verschillen tussen configuratiebestanden geautomatiseerd detecteren, visualiseren en gecontroleerd doorvoeren met diff -u, colordiff en patch --dry-run.
kind: procedure
platform: Linux / Bash
difficulty: gemiddeld
tech: [GNU diff, patch, colordiff, Bash]
tags: [diff, patch, colordiff, unified-diff, dry-run, configuratiebeheer, Linux, Bash]
wp: [P2-K1-W2, B1-K2-W1]
related: [bash-tekstverwerking-awk-sed-cut, auto-data-sed-multiregelselectie-patronen, auto-data-template-rendering-mustache-jinja]
status: practice
errorcodes: []
source: GNU Diffutils Manual | https://www.gnu.org/software/diffutils/manual/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voordat je een configuratiewijziging uitrolt op een productieserver, wil je exact zien welke regels veranderen en de wijziging herhaalbaar en terugdraaibaar kunnen toepassen. Met `diff -u` maak je een gestandaardiseerd unified patchbestand, met `colordiff` lees je verschillen snel af en met `patch --dry-run` controleer je vooraf of de patch schoon aansluit zonder de doelconfiguratie te beschadigen.

## Kernonderdelen en opties

| Commando / vlag | Functie | Praktisch gebruik |
| --- | --- | --- |
| `diff -u oud nieuw` | Genereert een unified diff met 3 contextregels | Standaardformaat voor reviews en `patch` |
| `diff -ruN dir_a/ dir_b/` | Vergelijkt hele mappen recursief inclusief nieuwe bestanden | Volledige `/etc/nginx`-structuur vergelijken |
| `colordiff` | Kleurt `-`-regels rood en `+`-regels groen | Snelle visuele controle in de terminal |
| `patch --dry-run -p1 < f.patch` | Simuleert het patchen zonder bestanden te wijzigen | Verplichte veiligheidscontrole in scripts |
| `patch -b -p1 < f.patch` | Past de patch toe en bewaart originele bestanden als `.orig` | Veilige uitrol met lokale back-up |
| `patch -R -p1 < f.patch` | Draait een eerder toegepaste patch om (reverse) | Snelle rollback bij onverwachte regressie |

Let op de exitcodes van `diff`: `0` betekent geen verschillen, `1` betekent verschillen gevonden (geen fout!) en `2` betekent een echte fout zoals een ontbrekend bestand.

## Stappenplan en voorbeeldscript

Maak eerst een patchbestand op basis van een getest voorbeeldbestand en inspecteer het resultaat met `colordiff`.

```bash safe
# Verschillen zichtbaar maken met kleur (val terug op diff als colordiff ontbreekt)
diff -u /etc/ssh/sshd_config /tmp/sshd_config.new | colordiff || true

# Patchbestand genereren voor gecontroleerde uitrol
diff -u /etc/ssh/sshd_config /tmp/sshd_config.new > /tmp/sshd-hardening.patch || [ $? -eq 1 ]
```

Pas de patch in een script altijd eerst met `--dry-run` toe. Alleen als de simulatie slaagt, wordt de daadwerkelijke wijziging met back-up (`-b`) doorgevoerd.

```bash change
#!/usr/bin/env bash
set -euo pipefail

TARGET="/etc/ssh/sshd_config"
PATCH_FILE="/tmp/sshd-hardening.patch"

# Stap 1: Dry-run controleren (zonder wijzigingen)
if ! patch --dry-run --silent "$TARGET" < "$PATCH_FILE"; then
    echo "FOUT: Patch sluit niet schoon aan op $TARGET. Uitrol afgebroken." >&2
    exit 1
fi

# Stap 2: Patch toepassen en origineel bewaren als .orig
patch -b "$TARGET" < "$PATCH_FILE"

# Stap 3: Configuratiesyntaxis valideren vóór herladen
if ! sshd -t; then
    echo "FOUT: Ongeldige sshd_config; patch wordt teruggedraaid." >&2
    patch -R "$TARGET" < "$PATCH_FILE"
    exit 1
fi

echo "Patch succesvol toegepast en gevalideerd."
```

## Voorbeeld

```text output
--- /etc/ssh/sshd_config	2026-12-09 08:00:00.000000000 +0100
+++ /tmp/sshd_config.new	2026-12-09 08:12:15.000000000 +0100
@@ -32,7 +32,7 @@
 #PermitRootLogin prohibit-password
-PermitRootLogin yes
+PermitRootLogin no
 #StrictModes yes
-PasswordAuthentication yes
+PasswordAuthentication no
Patch succesvol toegepast en gevalideerd.
```

## Veelvoorkomende fouten

- **Script breekt af door `set -e` op `diff`**: Omdat `diff` exitcode `1` teruggeeft wanneer bestanden verschillen, stopt een script met `set -e` direct. Vang dit af met `diff -u a b > out.patch || [ $? -eq 1 ]`.
- **Verkeerde `-p`-stripwaarde bij `patch`**: Als paden in de patch beginnen met `a/etc/nginx/...` moet je `-p1` gebruiken om het eerste padsegment te strippen; bij een los enkel bestand geef je het doelbestand direct als argument mee.
- **`.rej`-bestanden negeren**: Wanneer een deel van een patch niet past (hunk failed), schrijft `patch` het afgewezen stuk naar `bestand.rej` en past de rest wel toe. Gebruik daarom altijd eerst `--dry-run` om half-gepatchte configuraties te voorkomen.
- **Regelovergangen (CRLF vs LF)**: Een patch gemaakt op Windows kan op Linux falen door `\r\n`. Normaliseer bestanden met `dos2unix` of `tr -d '\r'` voordat je een diff genereert.

## Controle achteraf

Verifieer dat er geen `.rej`-bestanden zijn achtergebleven en dat een nieuwe `diff` tegen de gewenste referentieconfiguratie exitcode `0` geeft.

```bash safe
ls -la /etc/ssh/sshd_config*
diff -q /etc/ssh/sshd_config /tmp/sshd_config.new && echo "Configuratie is identiek aan doelbestand"
```

---
id: auto-data-base64-hashing-encoding-scripts
title: Base64, URL-encoding, UTF-8 en SHA-256 checksums in scripts
category: automatisering
subcategory: Tekstverwerking
description: Gegevens veilig coderen met Base64 en URL-encoding, UTF-8-problemen voorkomen en bestandsintegriteit verifiëren met SHA-256 in Bash, PowerShell en Python.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Bash, PowerShell, Python, OpenSSL]
tags: [base64, sha256, url-encoding, utf-8, checksum, hashing, Bash, PowerShell, Python]
wp: [P2-K1-W2, B1-K2-W2]
related: [csv-parsen-problemen-delimiter-encoding-bom, auto-data-grote-bestanden-streaming-verwerken, auto-data-powershell-convertfrom-stringdata-ini]
status: practice
errorcodes: []
source: Python hashlib & base64 documentation | https://docs.python.org/3/library/hashlib.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In automatiseringsscripts wissel je continu data uit tussen API's, Kubernetes-secrets, webhooks en downloads. Daarbij gaan subtiele fouten met regelafbreking in Base64, vergeten URL-encoding van speciale tekens, Windows UTF-16 versus UTF-8 of niet-gecontroleerde SHA-256 checksums vaak pas in productie mis. Met consistente one-liners en bibliotheekfuncties in Bash, PowerShell en Python verwerk je encoding en integriteitscontroles foutloos.

## Kernonderdelen en opties

| Bewerking | Bash / Linux | PowerShell | Python 3 |
| --- | --- | --- | --- |
| Base64 (zonder regeleinden) | `base64 -w 0` | `[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($s))` | `base64.b64encode(s.encode("utf-8")).decode("ascii")` |
| URL-encoding | `jq -sRr @uri` of `python3` | `[Uri]::EscapeDataString($s)` | `urllib.parse.quote(s, safe="")` |
| SHA-256 bestandshash | `sha256sum bestand` | `(Get-FileHash bestand -Algorithm SHA256).Hash` | `hashlib.file_digest(f, "sha256").hexdigest()` |
| SHA-256 controleren | `sha256sum -c SHA256SUMS` | Vergelijken met `-eq` (case-insensitive) | `hmac.compare_digest(actual, expected)` |

## Stappenplan en voorbeeldscript

Gebruik in Bash altijd `printf '%s'` in plaats van `echo` wanneer je een string naar Base64 of `sha256sum` stuurt, omdat `echo` een extra newline (`\n`) toevoegt die de uitkomst volledig verandert.

```bash safe
# Base64 zonder newline aan invoer en zonder 76-tekens regelafbreking
TOKEN_PLACEHOLDER="<API_TOKEN>"
B64=$(printf '%s' "$TOKEN_PLACEHOLDER" | base64 -w 0)
printf 'Base64: %s\n' "$B64"

# URL-encoding van een query-parameter met spaties en &
PARAM="team=ops & netwerk/prod"
ENCODED=$(printf '%s' "$PARAM" | jq -sRr @uri)
printf 'URL-encoded: %s\n' "$ENCODED"

# SHA-256 checksum maken en verifiëren
sha256sum release.tar.gz > release.tar.gz.sha256
sha256sum -c release.tar.gz.sha256
```

In PowerShell geef je expliciet `[System.Text.Encoding]::UTF8` op (niet `Unicode`, want dat is UTF-16LE in .NET) en gebruik je `Get-FileHash` voor integriteitscontrole.

```powershell safe
$tekst = 'gebruiker:wachtwoord-placeholder'
$bytes = [System.Text.Encoding]::UTF8.GetBytes($tekst)
$b64 = [System.Convert]::ToBase64String($bytes)

$queryWaarde = [System.Uri]::EscapeDataString('ops & netwerk/prod')
$hash = (Get-FileHash -Path '.\release.zip' -Algorithm SHA256).Hash.ToLowerInvariant()

[pscustomobject]@{
    Base64     = $b64
    UrlEncoded = $queryWaarde
    Sha256     = $hash
}
```

In Python 3.11+ gebruik je `hashlib.file_digest()` zodat ook grote bestanden streaming en zonder hoog geheugengebruik worden gehasht, en `hmac.compare_digest()` om timing-safe te vergelijken.

```python safe
import base64
import hashlib
import hmac
from urllib.parse import quote

encoded_b64 = base64.b64encode("beheer:placeholder".encode("utf-8")).decode("ascii")
encoded_url = quote("ops & netwerk/prod", safe="")

expected_sha256 = "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
with open("leeg-testbestand.bin", "rb") as fh:
    actual_sha256 = hashlib.file_digest(fh, "sha256").hexdigest()

is_valid = hmac.compare_digest(actual_sha256, expected_sha256)
print(f"Base64={encoded_b64} URL={encoded_url} ChecksumOK={is_valid}")
```

## Voorbeeld

```text output
Base64: PEFQSV9UT0tFTj4=
URL-encoded: team%3Dops%20%26%20netwerk%2Fprod
release.tar.gz: OK
Base64=YmVoZWVyOnBsYWNlaG9sZGVy URL=ops%20%26%20netwerk%2Fprod ChecksumOK=True
```

## Veelvoorkomende fouten

- **Onbedoelde newline door `echo`**: `echo "secret" | base64` codeert `secret\n` in plaats van `secret`, waardoor Basic Auth of Kubernetes-secrets falen. Gebruik altijd `printf '%s'`.
- **Base64-regelafbreking na 76 tekens**: GNU `base64` breekt standaard regels af. Gebruik `base64 -w 0` (Linux) of `tr -d '\n'` voor één doorlopende regel in HTTP-headers en YAML.
- **UTF-16LE in plaats van UTF-8 in PowerShell**: `[Text.Encoding]::Unicode` is UTF-16LE en levert een andere Base64-string op dan Linux/Python. Gebruik expliciet `[Text.Encoding]::UTF8`, behalve voor PowerShell `-EncodedCommand` (dat wel UTF-16LE vereist).
- **Verkeerde `safe`-parameter bij `urllib.parse.quote`**: Standaard laat Python `/` ongecodeerd (`safe='/'`). Geef `safe=""` mee als de waarde als query-parameter of padsegment wordt gebruikt.

## Controle achteraf

Voer een round-trip test uit (coderen en direct terugdecoderen) en controleer of het resultaat byte-voor-byte identiek is aan de oorspronkelijke invoer.

```bash safe
ORIG="ops & netwerk/prod"
ROUNDTRIP=$(printf '%s' "$ORIG" | base64 -w 0 | base64 -d)
[ "$ORIG" = "$ROUNDTRIP" ] && echo "Round-trip Base64 geslaagd"
```

---
id: auto-data-template-rendering-mustache-jinja
title: Configuratiebestanden genereren vanuit YAML met Jinja2
category: automatisering
subcategory: Python
description: Configuraties voor Nginx, DNS-zones en firewallregels consistent genereren vanuit één YAML-bronbestand met Python en Jinja2 StrictUndefined.
kind: script
platform: Python 3
difficulty: gemiddeld
tech: [Python, Jinja2, YAML, Nginx]
tags: [Jinja2, YAML, templating, Nginx, DNS, firewall, Python, configuratiegeneratie]
wp: [P2-K1-W2, P2-K2-W1]
related: [python-jinja2-netwerkconfiguraties-genereren, yq-yaml-verwerken-twee-tools-bash-powershell, auto-data-diff-patch-config-vergelijken]
status: practice
errorcodes: []
source: Jinja2 Documentation | https://jinja.palletsprojects.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een nieuwe applicatie live gaat, moet je vaak tegelijk een Nginx reverse proxy, een DNS-record en een firewallregel aanmaken. Als je die drie bestanden handmatig onderhoudt, ontstaan gegarandeerd afwijkingen in IP-adressen of poorten. Door één YAML-bestand als Single Source of Truth te gebruiken en met Python en Jinja2 alle configuraties te renderen, zijn alle lagen altijd synchroon en herhaalbaar.

## Kernonderdelen en opties

| Jinja2-optie / constructie | Functie | Waarom belangrijk bij configs |
| --- | --- | --- |
| `StrictUndefined` | Gooit direct een fout bij een ontbrekende variabele | Voorkomt lege IP's of poorten in productieconfiguraties |
| `trim_blocks=True` | Verwijdert de eerste newline na een `{% ... %}`-tag | Houdt gegenereerde configs schoon zonder overtollige witregels |
| `lstrip_blocks=True` | Verwijdert inspringing vóór een `{% ... %}`-regel | Zorgt voor nette uitlijning in Nginx- en firewallbestanden |
| `{% for item in lijst %}` | Herhaalt een blok voor elke service of regel | Schaalbaar toevoegen van backends zonder duplicatie |
| `{{ var \| default('443') }}` | Stelt een expliciete standaardwaarde in | Veilige optionele velden naast `StrictUndefined` |

## Stappenplan en voorbeeldscript

Definieer eerst het centrale YAML-bestand `services.yml` als enige bron van waarheid.

```yaml
domain: intern.example.nl
services:
  - name: api
    fqdn: api.intern.example.nl
    backend_ip: 10.20.10.15
    backend_port: 8080
    allowed_cidrs:
      - 10.20.0.0/16
  - name: portal
    fqdn: portal.intern.example.nl
    backend_ip: 10.20.10.22
    backend_port: 3000
    allowed_cidrs:
      - 10.20.0.0/16
      - 192.168.50.0/24
```

Maak daarna per doelconfiguratie een template in `templates/` (bijvoorbeeld `templates/nginx.conf.j2`) en render alles vanuit één Python-script met `StrictUndefined`.

```text
# Gegenereerd vanuit services.yml - niet handmatig bewerken
{% for svc in services %}
server {
    listen 443 ssl;
    server_name {{ svc.fqdn }};

    location / {
{% for cidr in svc.allowed_cidrs %}
        allow {{ cidr }};
{% endfor %}
        deny all;
        proxy_pass http://{{ svc.backend_ip }}:{{ svc.backend_port }};
    }
}
{% endfor %}
```

```python change
from pathlib import Path
import yaml
from jinja2 import Environment, FileSystemLoader, StrictUndefined

BASE_DIR = Path(".")
DATA_FILE = BASE_DIR / "services.yml"
OUT_DIR = BASE_DIR / "rendered"
OUT_DIR.mkdir(exist_ok=True)

with DATA_FILE.open(encoding="utf-8") as fh:
    context = yaml.safe_load(fh)

env = Environment(
    loader=FileSystemLoader(str(BASE_DIR / "templates")),
    undefined=StrictUndefined,
    trim_blocks=True,
    lstrip_blocks=True,
)

targets = {
    "nginx.conf.j2": OUT_DIR / "nginx-services.conf",
    "dns.zone.j2": OUT_DIR / "intern.zone",
    "nftables.conf.j2": OUT_DIR / "services.nft",
}

for template_name, output_path in targets.items():
    if (BASE_DIR / "templates" / template_name).exists():
        rendered = env.get_template(template_name).render(**context)
        output_path.write_text(rendered + "\n", encoding="utf-8")
        print(f"Gegenereerd: {output_path}")
```

## Voorbeeld

```text output
Gegenereerd: rendered/nginx-services.conf
# Gegenereerd vanuit services.yml - niet handmatig bewerken
server {
    listen 443 ssl;
    server_name api.intern.example.nl;

    location / {
        allow 10.20.0.0/16;
        deny all;
        proxy_pass http://10.20.10.15:8080;
    }
}
```

## Veelvoorkomende fouten

- **Stilzwijgend lege waarden zonder `StrictUndefined`**: Standaard vervangt Jinja2 een onbekende variabele door een lege string, wat leidt tot `proxy_pass http://:8080;`. Zet altijd `undefined=StrictUndefined`.
- **Onveilig YAML laden met `yaml.load()`**: Gebruik altijd `yaml.safe_load()` om willekeurige object-instantiatie uit onbetrouwbare YAML-invoer te blokkeren.
- **Conflicterende accolades in Nginx of Go-templates**: Als het doelbestand zelf `{{ ... }}` bevat, omsluit dat gedeelte dan met `{% raw %}...{% endraw %}` zodat Jinja2 het ongemoeid laat.
- **Geen validatie vóór deployment**: Een succesvol gerenderd template garandeert geen geldige Nginx-, BIND- of nftables-syntaxis; voer altijd de bijbehorende validator uit.

## Controle achteraf

Valideer de gegenereerde configuraties met de officiële tools van het doelsysteem en vergelijk ze met de huidige productieconfiguratie via `diff -u`.

```bash safe
# Voorbeeldvalidatie voor Nginx en nftables (zonder direct te activeren)
nginx -t -c "$(pwd)/rendered/nginx-services.conf" || true
nft -c -f rendered/services.nft || true
```

---
id: auto-data-log-parsing-grok-patronen
title: Onregelmatige logs parsen naar gestructureerde velden met Grok
category: automatisering
subcategory: Tekstverwerking
description: Onregelmatige applicatie-, syslog- en firewalllogs omzetten naar gestructureerde JSON-velden met herbruikbare Grok-patronen in Logstash en Python.
kind: procedure
platform: Linux / Platformonafhankelijk
difficulty: gevorderd
tech: [Grok, Logstash, Python, Regex]
tags: [Grok, Logstash, pygrok, log-parsing, firewall-logs, syslog, SIEM, regex]
wp: [P2-K1-W2, B1-K3-W2]
related: [regex-reguliere-expressies-beheer, auto-data-regex-lookahead-named-groups, auto-data-python-textfsm-ntc-templates]
status: practice
errorcodes: []
source: Elastic Logstash Grok Filter Plugin | https://www.elastic.co/guide/en/logstash/current/plugins-filters-grok.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Applicatie-, proxy- en firewalllogs hebben zelden een strak JSON-formaat. Ruwe regex-patronen voor tijdstempels, IPv4/IPv6-adressen en syslog-headers zijn lang en foutgevoelig om steeds opnieuw te schrijven. Grok lost dit op door benoemde, herbruikbare regex-macro's (`%{PATROON:veldnaam}`) te bieden die je direct kunt inzetten in Logstash, Filebeat, OpenSearch of Python-scripts.

## Kernonderdelen en opties

| Grok-patroon | Wat het matcht | Voorbeeldveld |
| --- | --- | --- |
| `%{TIMESTAMP_ISO8601:ts}` | ISO-8601 datum en tijd met tijdzone | `2026-12-09T10:15:02Z` |
| `%{SYSLOGTIMESTAMP:ts}` | Klassieke syslog-datum (`Dec  9 10:15:02`) | `Dec  9 10:15:02` |
| `%{IP:src_ip}` | Zowel IPv4- als IPv6-adressen | `10.20.4.18` |
| `%{INT:src_port:int}` | Geheel getal (met `:int` typeconversie in Logstash) | `54321` |
| `%{WORD:action}` | Enkel alfanumeriek woord | `ALLOW` of `DENY` |
| `%{DATA:msg}` | Non-greedy willekeurige tekst (`.+?`) | Korte veldinhoud tot scheidingsteken |
| `%{GREEDYDATA:rest}` | Alles tot het einde van de regel (`.*`) | Vrije foutmelding aan het einde |

## Stappenplan en voorbeeldscript

In een Logstash-pipeline definieer je het Grok-patroon met ankers (`^`), typeconversies (`:int`) en meerdere alternatieve patronen als logregels per gebeurtenis verschillen.

```text
filter {
  grok {
    match => {
      "message" => [
        "^%{TIMESTAMP_ISO8601:event_time} %{HOSTNAME:fw_host} FW-(?<action>ALLOW|DENY) proto=%{WORD:proto} src=%{IP:src_ip}:%{INT:src_port:int} dst=%{IP:dst_ip}:%{INT:dst_port:int} rule=%{NOTSPACE:rule_id}(?: reason=%{GREEDYDATA:reason})?$",
        "^%{TIMESTAMP_ISO8601:event_time} %{HOSTNAME:fw_host} FW-INFO %{GREEDYDATA:info_message}$"
      ]
    }
    tag_on_failure => ["_grokparsefailure"]
  }
}
```

Om Grok-patronen lokaal in Python te testen en logs offline naar JSON te converteren zonder een volledige Logstash-stack te draaien, gebruik je `pygrok`.

```python safe
import json
from pygrok import Grok

LOG_SAMPLE = [
    "2026-12-09T10:15:02Z fw-edge-01 FW-DENY proto=TCP src=198.51.100.24:51822 dst=10.20.1.10:22 rule=block-ssh reason=geo-policy",
    "2026-12-09T10:15:04Z fw-edge-01 FW-ALLOW proto=TCP src=10.20.5.14:49110 dst=10.20.1.10:443 rule=allow-https",
]

GROK_EXPR = (
    r"^%{TIMESTAMP_ISO8601:event_time} %{HOSTNAME:fw_host} "
    r"FW-%{WORD:action} proto=%{WORD:proto} "
    r"src=%{IP:src_ip}:%{INT:src_port} dst=%{IP:dst_ip}:%{INT:dst_port} "
    r"rule=%{NOTSPACE:rule_id}(?: reason=%{GREEDYDATA:reason})?$"
)

grok = Grok(GROK_EXPR)

for line in LOG_SAMPLE:
    parsed = grok.match(line)
    if parsed:
        print(json.dumps(parsed, ensure_ascii=False))
    else:
        print(f"GEEN MATCH: {line}")
```

## Voorbeeld

```text output
{"event_time": "2026-12-09T10:15:02Z", "fw_host": "fw-edge-01", "action": "DENY", "proto": "TCP", "src_ip": "198.51.100.24", "src_port": "51822", "dst_ip": "10.20.1.10", "dst_port": "22", "rule_id": "block-ssh", "reason": "geo-policy"}
{"event_time": "2026-12-09T10:15:04Z", "fw_host": "fw-edge-01", "action": "ALLOW", "proto": "TCP", "src_ip": "10.20.5.14", "src_port": "49110", "dst_ip": "10.20.1.10", "dst_port": "443", "rule_id": "allow-https", "reason": null}
```

## Veelvoorkomende fouten

- **Ontbrekende startanker `^`**: Zonder `^` aan het begin van het Grok-patroon probeert de engine bij een niet-matchende regel op elke tekenpositie opnieuw te matchen, wat hoge CPU-belasting en timeouts veroorzaakt.
- **Meerdere `DATA` of `GREEDYDATA` in één patroon**: Twee open patronen achter elkaar veroorzaken zwaar backtracking. Gebruik specifiekere patronen zoals `NOTSPACE`, `WORD`, `INT` of `QUOTEDSTRING` en bewaar `GREEDYDATA` uitsluitend voor het allerlaatste veld.
- **Vergeten van optionele groepen**: Als een veld zoals `reason=...` niet op elke logregel voorkomt, faalt de hele Grok-match met `_grokparsefailure`. Maak het optioneel met `(?: ...)?`.
- **Verkeerde veldtypes in SIEM/Elasticsearch**: Grok levert standaard strings op. Voeg `:int` of `:float` toe in Logstash (of cast in Python) zodat poorten en responstijden numeriek doorzoekbaar zijn.

## Controle achteraf

Test het Grok-patroon op een representatieve steekproef van minstens 1.000 echte logregels en controleer dat het percentage niet-gematchte regels (`_grokparsefailure`) nul of verklaarbaar laag is.

```python safe
matched = sum(1 for line in LOG_SAMPLE if grok.match(line) is not None)
print(f"Gematcht: {matched}/{len(LOG_SAMPLE)} ({matched / len(LOG_SAMPLE) * 100:.1f}%)")
assert matched == len(LOG_SAMPLE)
```

---
id: auto-data-grote-bestanden-streaming-verwerken
title: Gigabytes aan log- en CSV-bestanden streaming verwerken
category: automatisering
subcategory: Python
description: Grote log- en CSV-bestanden van meerdere gigabytes filteren en aggregeren zonder geheugenuitputting met generators in Python en streaming pipelines in PowerShell.
kind: script
platform: Python 3 / PowerShell 7
difficulty: gevorderd
tech: [Python, PowerShell, CSV, Streaming]
tags: [streaming, grote-bestanden, geheugengebruik, generators, StreamReader, Python, PowerShell, CSV]
wp: [P2-K1-W2, B1-K2-W2]
related: [csv-parsen-problemen-delimiter-encoding-bom, powershell-csv-json-xml-verwerken, auto-data-base64-hashing-encoding-scripts]
status: practice
errorcodes: []
source: Python csv module & generators | https://docs.python.org/3/library/csv.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zodra een logbestand of CSV-export enkele gigabytes groot is, lopen standaardpatronen zoals `file.readlines()`, `pandas.read_csv()` of `(Get-Content groot.log)` direct vast op `MemoryError` of `OutOfMemoryException`. Door bestanden regel voor regel (streaming) te verwerken met Python-generators of .NET `StreamReader` in PowerShell houd je het RAM-verbruik constant op enkele megabytes, ongeacht de bestandsgrootte.

## Kernonderdelen en opties

| Aanpak | Geheugengebruik | Snelheid | Wanneer gebruiken |
| --- | --- | --- | --- |
| Python `for line in fh:` + generator (`yield`) | Constant (O(1)) | Hoog | Grote logbestanden en tekstbestanden filteren |
| Python `csv.DictReader(fh)` | Constant per rij | Hoog | Gigabytes aan CSV aggregeren met `collections.Counter` |
| PowerShell `System.IO.StreamReader` | Constant (O(1)) | Zeer hoog | Snelle regelverwerking op grote bestanden in Windows/Linux |
| PowerShell `Get-Content -ReadCount 1000` | Beperkt (batchgrootte) | Gemiddeld | Snel alternatief als je in de PowerShell-pipeline wilt blijven |
| PowerShell `Get-Content -Raw` of `Import-Csv` in variabele | Volledige bestandsgrootte in RAM | N.v.t. (crasht bij GB's) | Vermijden bij bestanden boven enkele honderden MB |

## Stappenplan en voorbeeldscript

Het volgende Python-script verwerkt een groot CSV-bestand (inclusief optionele `.gz`-compressie) volledig streaming met een generator en `collections.Counter`, zodat alleen de aggregatie per statuscode in het geheugen blijft.

```python safe
import csv
import gzip
from collections import Counter
from pathlib import Path


def open_text_stream(path: Path):
    if path.suffix == ".gz":
        return gzip.open(path, mode="rt", encoding="utf-8-sig", newline="")
    return path.open(mode="r", encoding="utf-8-sig", newline="")


def filter_error_rows(path: Path, min_status: int = 500):
    with open_text_stream(path) as fh:
        reader = csv.DictReader(fh)
        for row in reader:
            try:
                status = int(row["status"])
            except (KeyError, ValueError):
                continue
            if status >= min_status:
                yield row


def summarize_errors(input_path: Path, output_path: Path) -> None:
    counts = Counter()
    with output_path.open(mode="w", encoding="utf-8", newline="") as out_fh:
        writer = csv.DictWriter(out_fh, fieldnames=["timestamp", "endpoint", "status"])
        writer.writeheader()
        for err in filter_error_rows(input_path):
            counts[err["endpoint"]] += 1
            writer.writerow({
                "timestamp": err["timestamp"],
                "endpoint": err["endpoint"],
                "status": err["status"],
            })

    for endpoint, total in counts.most_common(5):
        print(f"{endpoint}: {total} fouten")
```

In PowerShell is `[System.IO.StreamReader]` aanzienlijk sneller en zuiniger dan `Get-Content` op bestanden van meerdere gigabytes. Sluit de reader altijd in een `finally`-blok om file locks te voorkomen.

```powershell safe
$invoer = 'C:\Logs\access-5gb.log'
$uitvoer = 'C:\Logs\errors-5xx.log'
$telling = 0

$reader = [System.IO.StreamReader]::new($invoer, [System.Text.Encoding]::UTF8)
$writer = [System.IO.StreamWriter]::new($uitvoer, $false, [System.Text.Encoding]::UTF8)
try {
    while ($null -ne ($regel = $reader.ReadLine())) {
        if ($regel -match ' status=5\d{2}\b') {
            $writer.WriteLine($regel)
            $telling++
        }
    }
}
finally {
    $reader.Dispose()
    $writer.Dispose()
}

Write-Output "Streaming afgerond: $telling 5xx-regels weggeschreven naar $uitvoer"
```

## Voorbeeld

```text output
/api/v1/checkout: 4812 fouten
/api/v1/payments: 1904 fouten
/api/v1/inventory: 317 fouten
Streaming afgerond: 7033 5xx-regels weggeschreven naar C:\Logs\errors-5xx.log
```

## Veelvoorkomende fouten

- **Onbewust een lijst bouwen in het geheugen**: `results = [r for r in filter_error_rows(p)]` of `$data = Import-Csv groot.csv` laadt alsnog alles in RAM. Schrijf resultaten direct weg naar het uitvoerbestand of aggregeer met tellers.
- **Vergeten van `newline=""` bij Python `csv`**: Op Windows zorgt het weglaten van `newline=""` bij `csv.writer` voor dubbele lege regels tussen elke CSV-rij.
- **UTF-8 BOM in eerste kolomnaam**: CSV-exports uit Excel beginnen vaak met een BOM (`\ufeff`), waardoor `row["timestamp"]` een `KeyError` geeft. Open het bestand in Python met `encoding="utf-8-sig"`.
- **Geen `try/finally` rond `StreamReader` in PowerShell**: Bij een fout halverwege blijft het bestand vergrendeld totdat de PowerShell-sessie wordt afgesloten. Roep altijd `.Dispose()` aan in `finally`.

## Controle achteraf

Meet het piekgeheugengebruik en de doorlooptijd tijdens een testrun op een representatief bestand om te bevestigen dat het RAM-verbruik vlak blijft.

```python safe
import tracemalloc
from pathlib import Path

tracemalloc.start()
summarize_errors(Path("sample-access.csv"), Path("sample-errors.csv"))
current_kb, peak_kb = tracemalloc.get_traced_memory()
tracemalloc.stop()
print(f"Huidig geheugen: {current_kb / 1024:.1f} KB | Piek: {peak_kb / 1024:.1f} KB")
```
