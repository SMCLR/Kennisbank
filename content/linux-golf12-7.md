---
id: lnx12-awk-kolommen-aggregatie-loganalyse
title: Logbestanden filteren, kolommen extraheren en totalen berekenen met awk
category: linux
subcategory: Shell & Tekstverwerking
description: Gebruik awk om kolommen uit logbestanden te halen, regels te filteren op voorwaarden en aantallen of totalen per waarde te berekenen.
kind: command
platform: Linux (Debian/Ubuntu/RHEL)
difficulty: gemiddeld
tech: [Linux, Bash, awk, GNU awk]
tags: [awk, loganalyse, tekstverwerking, shell, aggregatie]
wp: [B1-K1-W2, P2-K1-W2]
related: [lnx12-sed-in-place-vervangen-regex, lnx12-jq-json-filteren-transformeren-cli, lnx12-logrotate-eigen-applicatielogs-config]
status: unverified
---

## Doel en werking

Met `awk` verwerk je gestructureerde tekstbestanden regel voor regel en splits je elke regel automatisch in velden (`$1`, `$2`, `$3`, ...). Daardoor is `awk` bijzonder geschikt voor snelle loganalyse op de commandline zonder zware tools of scripts.

De basisstructuur van een `awk`-commando is:

```bash safe
awk 'patroon { actie }' bestand
```

Belangrijke ingebouwde variabelen:

| Variabele | Betekenis |
|---|---|
| `$0` | De volledige huidige regel |
| `$1`, `$2`, ... | Eerste, tweede, ... veld van de regel |
| `NF` | Aantal velden op de huidige regel (`$NF` is het laatste veld) |
| `NR` | Huidig regelnummer |
| `FS` | Veldscheidingsteken voor invoer (in te stellen met `-F`) |
| `OFS` | Veldscheidingsteken voor uitvoer |

## Kolommen extraheren met een eigen scheidingsteken

Voor bestanden met een vast scheidingsteken zoals `/etc/passwd` (gescheiden door `:`) gebruik je `-F`:

```bash safe
awk -F: '$3 >= 1000 && $7 !~ /nologin|false/ { print $1, $6, $7 }' /etc/passwd
```

Voorbeelduitvoer:

```output
beheer /home/beheer /bin/bash
deploy /home/deploy /bin/bash
```

Hier filtert `awk` op UID `>= 1000` (reguliere gebruikers op veel distributies) en sluit shells uit die op `nologin` of `false` lijken.

## Webserverlogs filteren en aggregeren

In een standaard Nginx- of Apache-accesslog (`combined` format) staat het IP-adres in `$1`, de HTTP-statuscode in `$9` en het aantal verzonden bytes in `$10`.

### Aantal aanvragen per HTTP-statuscode tellen

```bash safe
awk '{ count[$9]++ } END { for (code in count) printf "%s\t%d\n", code, count[code] }' /var/log/nginx/access.log | sort -k2 -nr
```

Voorbeelduitvoer:

```output
200	14820
304	2310
404	412
502	19
```

### Top 10 IP-adressen met 5xx-fouten

```bash safe
awk '$9 ~ /^5[0-9][0-9]$/ { err[$1]++ } END { for (ip in err) print err[ip], ip }' /var/log/nginx/access.log | sort -nr | head -n 10
```

### Totaal dataverkeer in megabytes berekenen

```bash safe
awk '$10 ~ /^[0-9]+$/ { bytes += $10 } END { printf "Totaal: %.2f MB\n", bytes / 1048576 }' /var/log/nginx/access.log
```

Voorbeelduitvoer:

```output
Totaal: 384.62 MB
```

De controle `$10 ~ /^[0-9]+$/` voorkomt dat regels met een streepje (`-`) als byte-aantal foutieve berekeningen of waarschuwingen veroorzaken.

## Werken met BEGIN, END en geformatteerde uitvoer

Met `BEGIN` stel je eenmalig variabelen of kopregels in voordat de eerste regel wordt gelezen. Met `END` druk je samenvattingen af na de laatste regel.

```bash safe
awk -F, 'BEGIN { printf "%-15s %10s\n", "Host", "Gem. ms" }
NR > 1 { sum[$1] += $2; n[$1]++ }
END { for (h in sum) printf "%-15s %10.1f\n", h, sum[h] / n[h] }' /var/log/app/latency.csv
```

> [!TIP] Gebruik `NR > 1` om een headerregel in een CSV-bestand over te slaan. Voor CSV-bestanden met aanhalingstekens en komma's binnen velden is een echte CSV-parser (zoals Python `csv` of `mlr`) betrouwbaarder dan `awk -F,`.

## Veelgemaakte fouten

- **Dubbele aanhalingstekens rond het awk-programma:** In Bash worden `$1` en `$9` binnen `"..."` uitgebreid door de shell zelf in plaats van door `awk`. Gebruik daarom altijd enkele aanhalingstekens `'...'`.
- **Onverwachte kolomverschuiving door spaties:** Als een tijdstempel of request-string extra spaties bevat, schuiven kolomnummers op. Controleer eerst de veldindeling op enkele regels met:

```bash safe
head -n 3 /var/log/nginx/access.log | awk '{ for (i=1; i<=NF; i++) printf "$%d=%s ", i, $i; print "" }'
```

- **Verschillen tussen `mawk` en `gawk`:** Debian en Ubuntu leveren standaard vaak `mawk`, dat sneller is maar enkele GNU-extensies (zoals `PROCINFO["sorted_in"]` of `strftime`) mist. Controleer welke variant je gebruikt met `awk -W version 2>&1 || awk --version`.

## Controle

Test je `awk`-expressie altijd eerst op een klein stuk van het bestand met `head -n 20` voordat je het op grote logbestanden van meerdere gigabytes loslaat. Controleer of de som van de gegroepeerde aantallen overeenkomt met `wc -l` van het bronbestand.

---
id: lnx12-sed-in-place-vervangen-regex
title: Configuratiebestanden veilig aanpassen met sed en reguliere expressies
category: linux
subcategory: Shell & Tekstverwerking
description: Voer gerichte zoek-en-vervangacties uit in tekst- en configuratiebestanden met sed, inclusief dry-run, automatische backup en veilige scheidingstekens.
kind: command
platform: Linux (Debian/Ubuntu/RHEL)
difficulty: gemiddeld
tech: [Linux, Bash, GNU sed, Regex]
tags: [sed, regex, tekstverwerking, configuratie, in-place]
wp: [B1-K1-W2, P2-K1-W2]
related: [lnx12-awk-kolommen-aggregatie-loganalyse, lnx12-find-xargs-parallel-bestandsbeheer, lnx12-bash-strict-mode-foutafhandeling-trap]
status: unverified
---

## Doel en werking

Met `sed` (stream editor) bewerk je tekststromen en configuratiebestanden automatisch zonder een interactieve editor te openen. Dit is handig bij terugkerende wijzigingen, provisioning en onderhoudsscripts.

De meest gebruikte opdracht is de substitutie:

```text
s/patroon/vervanging/vlaggen
```

Veelgebruikte vlaggen:
- `g`: vervang alle treffers op een regel (niet alleen de eerste).
- `i`: hoofdletterongevoelig zoeken (GNU `sed`).
- `p`: druk de gewijzigde regel af (vaak gecombineerd met `-n`).

## Altijd eerst een dry-run uitvoeren

Standaard wijzigt `sed` het bronbestand niet; de uitvoer gaat naar `stdout`. Gebruik dat om een wijziging eerst te controleren en vergelijk met `diff`:

```bash safe
sed 's/^#PermitRootLogin.*/PermitRootLogin no/' /etc/ssh/sshd_config | diff -u /etc/ssh/sshd_config -
```

Voorbeelduitvoer:

```output
--- /etc/ssh/sshd_config	2026-04-01 09:12:00.000000000 +0200
+++ -	2026-04-10 14:22:18.000000000 +0200
@@ -31,7 +31,7 @@
 #LoginGraceTime 2m
-#PermitRootLogin prohibit-password
+PermitRootLogin no
 #StrictModes yes
```

Als de diff exact laat zien wat je verwacht, pas je de wijziging daadwerkelijk toe.

## Veilig in-place aanpassen met backup

Gebruik `-i.bak` zodat GNU `sed` automatisch een kopie van het originele bestand bewaart voordat het wordt overschreven:

```bash change admin
sudo sed -i.bak 's/^#PermitRootLogin.*/PermitRootLogin no/' /etc/ssh/sshd_config
```

> [!WAARSCHUWING] In GNU `sed` mag er geen spatie staan tussen `-i` en de extensie `.bak`. Als je `-i .bak` typt, ziet `sed` `.bak` als een bestandsnaam in plaats van een backup-extensie.

Na controle en testen van de service kun je het backupbestand opruimen of bewaren in een backupmap.

## Andere scheidingstekens bij paden en URL's

Wanneer je bestandspaden of URL's met `/` vervangt, wordt `s/\/var\/www/\/srv\/www/` snel onleesbaar. Kies in plaats daarvan een ander scheidingsteken, zoals `|` of `#`:

```bash change
sed -i.bak 's|/var/www/html|/srv/www/app|g' /etc/nginx/sites-available/app.conf
```

## Uitgebreide reguliere expressies (-E) en terugverwijzingen

Met `-E` activeer je Extended Regular Expressions (ERE), waardoor je haakjes `(...)`, `+` en `?` zonder backslashes kunt gebruiken. Met `\1`, `\2` verwijs je naar gevangen groepen:

```bash change admin
sudo sed -i.bak -E 's/^(max_connections[[:space:]]*=[[:space:]]*)[0-9]+/\1200/' /etc/postgresql/16/main/postgresql.conf
```

Hier blijft het eerste deel (`max_connections = `) exact behouden met `\1` en wordt alleen het getal vervangen door `200`.

## Alleen binnen een regelbereik of blok wijzigen

Je kunt `sed` beperken tot een specifiek bereik, bijvoorbeeld regels 10 tot en met 30, of tussen twee patronen:

```bash safe
sed -n '/^\[mysqld\]/,/^\[/p' /etc/mysql/mysql.conf.d/mysqld.cnf
```

Een parameter aanpassen binnen een specifiek INI-blok:

```bash change admin
sudo sed -i.bak '/^\[mysqld\]/,/^\[/ s/^bind-address.*/bind-address = 127.0.0.1/' /etc/mysql/mysql.conf.d/mysqld.cnf
```

## Regels verwijderen of commentaar weghalen

Lege regels en commentaarregels wegfilteren voor een schoon overzicht van de actieve configuratie:

```bash safe
sed -E '/^[[:space:]]*(#|$)/d' /etc/ssh/sshd_config
```

## Veelgemaakte fouten

- **Symlinks verbreken met `sed -i`:** Standaard vervangt `sed -i` een symlink door een nieuw regulier bestand. Voeg `--follow-symlinks` toe als het doel van een symlink bewerkt moet worden.
- **Onverwachte treffers midden in een woord:** Gebruik ankers zoals `^` (begin van regel), `$` (einde van regel) en woordgrenzen `\b` zodat `port` niet ook `import` of `report` raakt.
- **Niet controleren of de configuratie nog geldig is:** Test na elke `sed`-wijziging altijd de syntax van de betreffende daemon (zoals `sshd -t` of `nginx -t`) voordat je herlaadt.

## Controle

Vergelijk het gewijzigde bestand met de gemaakte backup en valideer de configuratiesyntax:

```bash safe admin
diff -u /etc/ssh/sshd_config.bak /etc/ssh/sshd_config
sudo sshd -t
```

Pas als beide controles foutloos zijn, herlaad je de service met `sudo systemctl reload ssh`.

---
id: lnx12-jq-json-filteren-transformeren-cli
title: JSON-uitvoer van API's en CLI-tools filteren en omzetten met jq
category: linux
subcategory: Shell & Tekstverwerking
description: Parseer, filter en herformatteer JSON-gegevens uit REST-API's en Linux CLI-tools met jq, inclusief ruwe uitvoer en tabelvorm voor Bash-scripts.
kind: command
platform: Linux (Debian/Ubuntu/RHEL)
difficulty: gemiddeld
tech: [Linux, Bash, jq, JSON]
tags: [jq, json, api, tekstverwerking, cli]
wp: [B1-K1-W2, P2-K1-W2]
related: [lnx12-awk-kolommen-aggregatie-loganalyse, lnx12-bash-strict-mode-foutafhandeling-trap]
status: unverified
---

## Doel en werking

Steeds meer Linux-tools (`ip -j`, `lsblk -J`, `journalctl -o json`, `docker inspect`) en REST-API's leveren uitvoer in JSON-formaat. JSON verwerken met `grep` of `awk` is foutgevoelig zodra de opmaak of sleutelvolgorde verandert. Met `jq` bevraag en transformeer je JSON betrouwbaar op structuurniveau.

## Installatie

Controleer of `jq` aanwezig is of installeer het via de pakketbeheerder:

```bash change admin
sudo apt update && sudo apt install -y jq
```

Op RHEL/Rocky/AlmaLinux:

```bash change admin
sudo dnf install -y jq
```

## Basisfilters en inspectie

Het eenvoudigste filter `.` formatteert (pretty-print) JSON leesbaar in kleur:

```bash safe
ip -j addr show | jq '.'
```

Specifieke velden uit een array ophalen:

```bash safe
ip -j addr show | jq '.[] | {iface: .ifname, state: .operstate}'
```

Voorbeelduitvoer:

```output
{
  "iface": "lo",
  "state": "UNKNOWN"
}
{
  "iface": "eth0",
  "state": "UP"
}
```

## Filteren met select() en geneste arrays uitpakken

Met `select(voorwaarde)` houd je alleen objecten over die aan een criterium voldoen. Zo vraag je alleen actieve netwerkinterfaces met hun IPv4-adres op:

```bash safe
ip -j addr show | jq -r '.[] | select(.operstate == "UP") | .ifname as $if | .addr_info[] | select(.family == "inet") | "\($if)\t\(.local)/\(.prefixlen)"'
```

Voorbeelduitvoer:

```output
eth0	192.168.10.25/24
```

De optie `-r` (`--raw-output`) verwijdert de omliggende aanhalingstekens bij strings, wat noodzakelijk is als je de uitvoer verder gebruikt in Bash-variabelen of pipes.

## Omzetten naar TSV of CSV

Met `@tsv` of `@csv` maak je direct tabeluitvoer geschikt voor `column`, spreadsheets of rapportages:

```bash safe
lsblk -J -b -o NAME,SIZE,TYPE,MOUNTPOINT | jq -r '.blockdevices[] | select(.type == "disk") | [.name, (.size / 1073741824 | floor), (.mountpoint // "-")] | @tsv'
```

Voorbeelduitvoer:

```output
sda	100	-
nvme0n1	512	-
```

De operator `//` (alternative operator) geeft een standaardwaarde (`"-"`) terug wanneer een veld `null` of `false` is.

## JSON veilig genereren vanuit Bash-variabelen

Bouw JSON in een script nooit met handmatige stringconcatenatie (risico op ongeldige JSON door aanhalingstekens of newlines). Gebruik `jq -n` met `--arg` (string) en `--argjson` (getal/boolean):

```bash safe
host="web-01"
code=502
jq -n --arg host "$host" --argjson status "$code" '{hostname: $host, http_status: $status}'
```

Voorbeelduitvoer:

```output
{
  "hostname": "web-01",
  "http_status": 502
}
```

## Handige opties voor scripts

| Optie | Werking |
|---|---|
| `-r` | Ruwe stringuitvoer zonder aanhalingstekens |
| `-e` | Exitcode `1` als resultaat `false` of `null` is (handig in `if`-checks) |
| `-c` | Compacte uitvoer (één JSON-object per regel) |
| `-n` | Lees geen invoer, bouw nieuwe JSON op |
| `-s` | Lees alle losse JSON-objecten in als één array (`slurp`) |

> [!TIP] Bij `journalctl -o json` krijg je één JSON-object per regel (NDJSON). Gebruik `jq -s` als je over alle regels heen wilt groeperen of tellen, bijvoorbeeld `journalctl -u ssh -n 50 -o json | jq -s 'length'`.

## Veelgemaakte fouten

- **Vergeten van `-r` in Bash-scripts:** Zonder `-r` bevat een variabele letterlijke dubbele aanhalingstekens (`"eth0"` in plaats van `eth0`), waardoor vervolgcommando's falen.
- **Ontbrekende sleutels geven `null`:** Gebruik `// "onbekend"` of `?` (zoals `.items[]?`) om fouten bij optionele velden of ontbrekende arrays te voorkomen.
- **Ongeldige invoer van `curl`:** Als een API bij een fout HTML teruggeeft in plaats van JSON, stopt `jq` met een parsefout. Gebruik `curl -fsS` zodat HTTP-fouten eerst worden afgevangen.

## Controle

Controleer of de uitvoer geldig JSON is door het resultaat nogmaals door `jq empty` te halen; exitcode `0` betekent geldige JSON:

```bash safe
jq empty /etc/docker/daemon.json && echo "Geldige JSON"
```

---
id: lnx12-find-xargs-parallel-bestandsbeheer
title: Bestanden veilig zoeken en bulkbewerken met find -print0 en xargs
category: linux
subcategory: Bestandsbeheer
description: Zoek bestanden op naam, grootte of leeftijd met find en voer veilig en eventueel parallel bulkacties uit met -print0 en xargs -0.
kind: procedure
platform: Linux (Debian/Ubuntu/RHEL)
difficulty: gemiddeld
tech: [Linux, Bash, find, xargs]
tags: [find, xargs, bestandsbeheer, parallel, opschonen]
wp: [B1-K1-W2, B1-K1-W3]
related: [lnx12-sed-in-place-vervangen-regex, lnx12-tar-zstd-compressie-archief-herstel, lnx12-acl-setfacl-getfacl-gedeelde-mappen]
status: unverified
---

## Doel en werking

Wanneer je honderden of duizenden bestanden wilt inspecteren, verplaatsen, comprimeren of opruimen, schiet een simpele wildcard (`*`) vaak tekort (bijvoorbeeld door `Argument list too long` of submappen). De combinatie van `find` en `xargs` lost dit op en kan bovendien meerdere verwerkingsprocessen tegelijk starten.

## Waarom -print0 en xargs -0 onmisbaar zijn

Bestandsnamen op Linux mogen spaties, aanhalingstekens en zelfs regelafbrekingen bevatten. Zonder null-scheiding splitst `xargs` op spaties, waardoor een bestand als `rapport 2026.log` wordt gezien als twee losse namen (`rapport` en `2026.log`).

Met `-print0` scheidt `find` resultaten met een null-byte (`\0`), en met `xargs -0` leest `xargs` exact op die null-byte.

```bash safe
find /var/log/app -type f -name '*.log' -mtime +30 -print0 | xargs -0 -r ls -lh
```

De optie `-r` (`--no-run-if-empty`, GNU `xargs`) voorkomt dat het doelcommando eenmaal zonder argumenten wordt uitgevoerd als `find` niets vindt.

## Veelgebruikte zoekfilters in find

| Filter | Betekenis |
|---|---|
| `-type f` / `-type d` | Alleen reguliere bestanden / alleen mappen |
| `-name '*.log'` | Naampatroon (hoofdlettergevoelig; `-iname` is ongevoelig) |
| `-mtime +30` | Laatst gewijzigd meer dan 30 dagen geleden |
| `-size +100M` | Groter dan 100 MiB |
| `-maxdepth 2` | Maximaal 2 niveaus diep zoeken |
| `-user www-data` | Eigendom van specifieke gebruiker |

## Veilig eerst testen (dry-run)

Voordat je bestanden verwijdert of wijzigt, controleer je altijd eerst de volledige lijst met gevonden paden:

```bash safe
find /srv/uploads/tmp -type f -mtime +14 -print
```

Wil je ook zien welk exact commando `xargs` zou uitvoeren zonder iets te doen, plaats dan `echo` voor het commando:

```bash safe
find /srv/uploads/tmp -type f -mtime +14 -print0 | xargs -0 -r -n 1 echo rm --
```

## Parallel verwerken met xargs -P

Met `-P N` draait `xargs` maximaal `N` processen tegelijk. Dit versnelt CPU-intensieve taken zoals het comprimeren van oude logbestanden aanzienlijk:

```bash change
find /var/log/app -type f -name '*.log' -mtime +7 -print0 | xargs -0 -r -n 1 -P 4 gzip -9
```

Uitleg van de vlaggen:
- `-0`: invoer gescheiden door null-bytes.
- `-r`: niets uitvoeren bij lege invoer.
- `-n 1`: geef 1 bestand per `gzip`-proces mee.
- `-P 4`: draai maximaal 4 processen parallel.

## Bestanden verplaatsen naar een doelmap

Bij `mv` en `cp` staat de doelmap normaal als laatste argument. Gebruik de GNU-optie `-t` (`--target-directory`) zodat `xargs` de bronbestanden achteraan kan plakken:

```bash change
find /srv/inbox -maxdepth 1 -type f -name '*.csv' -print0 | xargs -0 -r mv -t /srv/archive/
```

## Wanneer find -exec + gebruiken in plaats van xargs?

Voor enkelvoudige, niet-parallelle acties heeft `find` zelf `-exec ... {} +`. Dat is net zo veilig bij spaties en bespaart een pipe:

```bash change admin
sudo find /srv/project -type d -exec chmod 2775 {} +
sudo find /srv/project -type f -exec chmod 0664 {} +
```

Voor eenvoudig verwijderen van bestanden biedt `find` bovendien `-delete` (zet `-delete` altijd helemaal aan het eind van de expressie):

```bash danger
find /srv/uploads/tmp -type f -mtime +14 -delete
```

> [!GEVAAR] Zet `-delete` nooit vóór een filter zoals `-name '*.tmp'`. `find` evalueert expressies van links naar rechts; met `-delete -name '*.tmp'` worden eerst alle bestanden verwijderd voordat de naamfilter wordt bekeken.

## Veelgemaakte fouten

- **Wildcard niet tussen aanhalingstekens zetten:** Bij `find . -name *.log` breidt de shell `*.log` al uit in de huidige map. Zet patronen altijd tussen enkele aanhalingstekens: `-name '*.log'`.
- **Te hoge waarde voor `-P`:** Meer parallelle processen dan beschikbare CPU-cores of schijf-IOPS kan een productieserver juist traag maken. Beperk `-P` op productiesystemen (bijvoorbeeld `-P 2` of `-P 4`).
- **Vergeten van `--` bij bestandsnamen die met `-` beginnen:** Gebruik `--` (zoals `rm --`) zodat bestandsnamen die starten met een koppelteken niet als optie worden gezien.

## Controle

Tel na afloop hoeveel bestanden nog aan het criterium voldoen om te verifiëren dat de bulkactie volledig is geslaagd:

```bash safe
find /var/log/app -type f -name '*.log' -mtime +7 | wc -l
```

De verwachte uitvoer na het comprimeren of opruimen is `0`.

---
id: lnx12-rsync-incrementele-backup-hardlinks
title: Ruimtebesparende incrementele backups maken met rsync --link-dest
category: linux
subcategory: Backup & Herstel
description: Maak dagelijkse snapshot-achtige backups met rsync en --link-dest, waarbij ongewijzigde bestanden via hardlinks geen extra schijfruimte kosten.
kind: procedure
platform: Linux (Debian/Ubuntu/RHEL)
difficulty: gevorderd
tech: [Linux, Bash, rsync, SSH]
tags: [rsync, backup, hardlinks, incrementeel, herstel]
wp: [B1-K1-W3, P2-K1-W2]
related: [lnx12-tar-zstd-compressie-archief-herstel, lnx12-bash-strict-mode-foutafhandeling-trap, lnx12-tmux-sessies-beheer-remote-werk]
status: unverified
---

## Doel en werking

Met `rsync --link-dest` maak je periodieke backupmappen die er elk uitzien als een volledige kopie van de bron, maar intern alleen schijfruimte gebruiken voor nieuwe en gewijzigde bestanden. Ongewijzigde bestanden worden als **hardlink** gekoppeld aan de vorige backupmap.

Voordelen van deze aanpak:
- Herstellen is eenvoudig: elke datum-map bevat de volledige mappenstructuur van dat moment.
- Oude snapshots kun je veilig met `rm -rf` verwijderen zonder dat nieuwere backups bestanden kwijtraken (een bestand verdwijnt pas van schijf als de laatste hardlink weg is).
- Vereist een Linux-bestandssysteem op de bestemming dat hardlinks ondersteunt (zoals ext4, XFS of Btrfs; niet FAT32/exFAT).

## Mappenstructuur op de backupserver

Een overzichtelijke indeling op de backupopslag (bijvoorbeeld `/srv/backups/web01`):

```text
/srv/backups/web01/
├── 2026-04-08_020000/
├── 2026-04-09_020000/
├── 2026-04-10_020000/
└── latest -> /srv/backups/web01/2026-04-10_020000
```

De symlink `latest` wijst altijd naar de laatst geslaagde backup.

## Eerste volledige backup uitvoeren

Maak de doelmap aan en test eerst met `--dry-run` (`-n`):

```bash safe admin
sudo mkdir -p /srv/backups/web01
sudo rsync -aHAX --numeric-ids --delete --dry-run --stats /srv/data/ /srv/backups/web01/2026-04-10_020000/
```

Betekenis van de belangrijkste vlaggen:
- `-a`: archiefmodus (recursief, behoudt symlinks, rechten, tijden, eigenaar/groep).
- `-H`: behoudt bestaande hardlinks binnen de bron.
- `-A`: behoudt POSIX ACL's.
- `-X`: behoudt extended attributes (zoals SELinux-contexten).
- `--numeric-ids`: bewaar numerieke UID/GID in plaats van op naam te mappen (belangrijk bij herstel naar een andere host).
- `--delete`: verwijder bestanden in de doelmap die in de bron niet meer bestaan.

> [!LET OP] De afsluitende slash (`/`) achter `/srv/data/` is cruciaal. Met slash kopieert `rsync` de *inhoud* van `/srv/data` naar de doelmap; zonder slash maakt `rsync` een extra submap `data/` aan in de doelmap.

Voer daarna de eerste echte backup uit en zet de `latest`-symlink:

```bash change admin
sudo rsync -aHAX --numeric-ids --delete /srv/data/ /srv/backups/web01/2026-04-10_020000/
sudo ln -sfn /srv/backups/web01/2026-04-10_020000 /srv/backups/web01/latest
```

## Incrementele backup met --link-dest

Bij elke volgende run geef je `--link-dest` mee met het **absolute pad** naar de vorige geslaagde backup:

```bash change admin
DATUM=$(date +%Y-%m-%d_%H%M%S)
BACKUP_ROOT="/srv/backups/web01"
DOEL="${BACKUP_ROOT}/${DATUM}"

sudo rsync -aHAX --numeric-ids --delete \
  --link-dest="${BACKUP_ROOT}/latest" \
  --exclude='/tmp/*' \
  --exclude='*.cache' \
  /srv/data/ "${DOEL}/"

sudo ln -sfn "${DOEL}" "${BACKUP_ROOT}/latest"
```

Over SSH naar een externe backupserver werkt dit op dezelfde manier (het pad van `--link-dest` is dan een pad op de externe server):

```bash change
rsync -aHAX --numeric-ids --delete -e "ssh -i /root/.ssh/id_backup" \
  --link-dest="/srv/backups/web01/latest" \
  /srv/data/ backup@backup01.example.local:/srv/backups/web01/2026-04-11_020000/
```

## Controleren of hardlinks echt werken

Controleer het totale schijfgebruik van meerdere snapshots samen met `du -sh`:

```bash safe admin
sudo du -sh /srv/backups/web01/2026-04-*
```

Voorbeelduitvoer:

```output
4.2G	/srv/backups/web01/2026-04-08_020000
85M	/srv/backups/web01/2026-04-09_020000
112M	/srv/backups/web01/2026-04-10_020000
```

`du` telt gedeelde inodes maar één keer mee. De tweede en derde map tonen daarom alleen de daadwerkelijk extra gebruikte ruimte. Je kunt ook op één ongewijzigd bestand de link-count controleren met `stat`:

```bash safe admin
sudo stat -c '%i %h %n' /srv/backups/web01/2026-04-09_020000/config.yml /srv/backups/web01/2026-04-10_020000/config.yml
```

Beide regels moeten hetzelfde inode-nummer (`%i`) en een link-count (`%h`) van `>= 2` tonen.

## Veelgemaakte fouten

- **Relatief pad bij `--link-dest`:** `rsync` interpreteert een relatief `--link-dest`-pad ten opzichte van de *doelmap*, niet ten opzichte van de huidige werkmap. Gebruik daarom altijd een absoluut pad.
- **`latest` updaten na een mislukte backup:** Als `rsync` halverwege afbreekt en `latest` toch wordt verzet, mist de volgende backup de juiste referentie. Werk `latest` alleen bij als `rsync` met exitcode `0` eindigt (of kopieer eerst naar `.in-progress` en hernoem daarna).
- **Verschillende rechten of timestamps:** Als de bronmap bij elke run nieuwe timestamps of andere eigenaars krijgt, kan `rsync` geen hardlink maken en kopieert het bestand opnieuw.

## Controle en hersteltest

Test periodiek een herstel van een enkel bestand of map naar een tijdelijke locatie:

```bash safe admin
sudo rsync -aHAX /srv/backups/web01/latest/config.yml /tmp/herstel-test/
diff -q /srv/data/config.yml /tmp/herstel-test/config.yml
```

---
id: lnx12-tar-zstd-compressie-archief-herstel
title: Snelle archieven maken en gedeeltelijk herstellen met tar en zstd
category: linux
subcategory: Backup & Herstel
description: Maak snel compacte archieven met tar en zstd (Zstandard), bekijk de inhoud zonder uitpakken en herstel gericht losse bestanden of mappen.
kind: procedure
platform: Linux (Debian/Ubuntu/RHEL)
difficulty: gemiddeld
tech: [Linux, Bash, tar, zstd]
tags: [tar, zstd, compressie, archief, herstel]
wp: [B1-K1-W3, P2-K1-W2]
related: [lnx12-rsync-incrementele-backup-hardlinks, lnx12-find-xargs-parallel-bestandsbeheer]
status: unverified
---

## Doel en werking

`zstd` (Zstandard) biedt een veel hogere compressie- en vooral decompressiesnelheid dan `gzip` en `xz`, bij een betere compressieverhouding dan `gzip`. Moderne versies van GNU `tar` ondersteunen `zstd` direct via `--zstd` of `-I`.

## Vereisten installeren

Controleer of `zstd` aanwezig is en installeer het indien nodig:

```bash change admin
sudo apt update && sudo apt install -y zstd
```

Op RHEL/Rocky/AlmaLinux:

```bash change admin
sudo dnf install -y zstd
```

## Archief maken met tar en zstd

Met `--zstd` gebruikt `tar` het standaard compressieniveau (3):

```bash change admin
sudo tar --zstd -cf /var/backups/etc-2026-04-10.tar.zst -C / etc
```

Door `-C /` en daarna `etc` te gebruiken worden relatieve paden (`etc/...`) in het archief opgeslagen zonder leidende `/`. Dat voorkomt dat je bij het uitpakken per ongeluk het live `/etc` overschrijft.

### Multithreaded comprimeren en compressieniveau kiezen

Met `-I 'zstd -T0 -6'` gebruikt `zstd` automatisch alle beschikbare CPU-cores (`-T0`) op compressieniveau `6` (bereik `1` t/m `19`):

```bash change admin
sudo tar -I 'zstd -T0 -6' -cf /var/backups/srv-app-2026-04-10.tar.zst \
  --exclude='cache/*' \
  --exclude='*.tmp' \
  -C /srv app
```

> [!TIP] Voor dagelijkse backups is niveau `3` tot `6` met `-T0` meestal de beste balans tussen snelheid en grootte. Hogere niveaus (`15+`) kosten veel CPU-tijd voor relatief weinig extra ruimtewinst.

## Inhoud bekijken zonder uit te pakken

Inspecteer eerst welke paden in het archief staan voordat je iets herstelt:

```bash safe
tar --zstd -tvf /var/backups/etc-2026-04-10.tar.zst | head -n 20
```

Voorbeelduitvoer:

```output
drwxr-xr-x root/root         0 2026-04-10 08:15 etc/
-rw-r--r-- root/root      1420 2026-03-18 11:02 etc/fstab
drwxr-xr-x root/root         0 2026-04-09 19:40 etc/nginx/
-rw-r--r-- root/root      1582 2026-04-09 19:40 etc/nginx/nginx.conf
```

Zoek een specifiek bestand in het archief:

```bash safe
tar --zstd -tf /var/backups/etc-2026-04-10.tar.zst | grep 'nginx.conf'
```

## Gedeeltelijk herstellen naar een veilige map

Pak herstelbestanden altijd eerst uit in een lege, tijdelijke map met `-C` zodat je geen actieve configuratie overschrijft:

```bash change admin
sudo mkdir -p /tmp/restore-nginx
sudo tar --zstd -xpf /var/backups/etc-2026-04-10.tar.zst -C /tmp/restore-nginx etc/nginx/nginx.conf
```

De vlag `-p` (`--preserve-permissions`) behoudt de oorspronkelijke bestandsrechten. Wil je een hele submap uit het archief halen zonder de bovenliggende mappen (`etc/nginx/`), voeg dan `--strip-components=2` toe:

```bash change admin
sudo tar --zstd -xpf /var/backups/etc-2026-04-10.tar.zst -C /tmp/restore-nginx --strip-components=2 etc/nginx/sites-available
```

## Integriteit van het archief verifiëren

Test of het gecomprimeerde archief onbeschadigd is en volledig leesbaar is zonder bestanden op schijf te schrijven:

```bash safe
zstd -t /var/backups/etc-2026-04-10.tar.zst
tar --zstd -tf /var/backups/etc-2026-04-10.tar.zst > /dev/null && echo "Archief OK"
```

## Veelgemaakte fouten

- **`--exclude` achter het bronpad zetten:** Bij sommige `tar`-versies werkt `--exclude` alleen betrouwbaar als het *vóór* de bronpaden en `-C` staat.
- **Rechten en ACL's vergeten bij systeembackups:** Standaard slaat GNU `tar` geen ACL's en extended attributes op. Voeg `--acls --xattrs` toe als je die nodig hebt (en gebruik dezelfde vlaggen bij het uitpakken).
- **Verkeerde padnotatie bij gedeeltelijk herstel:** Het opgegeven pad moet exact overeenkomen met de uitvoer van `tar -tf` (dus `etc/nginx/nginx.conf`, niet `/etc/nginx/nginx.conf`).

## Controle

Vergelijk een hersteld bestand met de actieve versie en controleer de bestandsrechten:

```bash safe admin
diff -u /etc/nginx/nginx.conf /tmp/restore-nginx/etc/nginx/nginx.conf
ls -la /tmp/restore-nginx/etc/nginx/nginx.conf
```

---
id: lnx12-tmux-sessies-beheer-remote-werk
title: Lange beheertaken veilig uitvoeren in persistente tmux-sessies over SSH
category: linux
subcategory: Shell & Tekstverwerking
description: Gebruik tmux om upgrades, migraties en lange scripts op een externe Linux-server te laten doorlopen wanneer de SSH-verbinding wegvalt.
kind: procedure
platform: Linux (Debian/Ubuntu/RHEL)
difficulty: beginner
tech: [Linux, Bash, tmux, SSH]
tags: [tmux, ssh, terminal, sessiebeheer, remote]
wp: [B1-K1-W2, B1-K1-W3]
related: [lnx12-rsync-incrementele-backup-hardlinks, lnx12-bash-strict-mode-foutafhandeling-trap]
status: unverified
---

## Doel en werking

Als een SSH-verbinding wegvalt tijdens een systeemupgrade (`apt upgrade`), grote database-import of `rsync`-kopieeractie, stuurt de shell een `SIGHUP`-signaal en wordt het lopende proces afgebroken. Met `tmux` (terminal multiplexer) draait je shellsessie op de server zelf door. Je kunt op elk moment loskoppelen (*detach*) en later opnieuw aankoppelen (*attach*), zelfs vanaf een andere werkplek.

## Installatie

Installeer `tmux` op de doelserver:

```bash change admin
sudo apt update && sudo apt install -y tmux
```

Op RHEL/Rocky/AlmaLinux:

```bash change admin
sudo dnf install -y tmux
```

## Sessies aanmaken, loskoppelen en hervatten

Start altijd een sessie met een herkenbare naam (`-s`):

```bash change
tmux new -s upgrade-db
```

Je zit nu in de `tmux`-sessie (herkenbaar aan de groene statusbalk onderaan). Start daar je lange beheertaak.

### Belangrijkste toetscombinaties

De standaard prefix-toets van `tmux` is `Ctrl+b` (druk `Ctrl+b`, laat los, en druk daarna de volgende toets):

| Combinatie | Actie |
|---|---|
| `Ctrl+b` gevolgd door `d` | Sessie loskoppelen (*detach*); processen draaien door |
| `Ctrl+b` gevolgd door `c` | Nieuw venster (*window*) aanmaken |
| `Ctrl+b` gevolgd door `n` / `p` | Volgend / vorig venster |
| `Ctrl+b` gevolgd door `%` | Scherm verticaal splitsen (links/rechts) |
| `Ctrl+b` gevolgd door `"` | Scherm horizontaal splitsen (boven/onder) |
| `Ctrl+b` gevolgd door pijltjestoets | Wisselen tussen deelvensters (*panes*) |
| `Ctrl+b` gevolgd door `[` | Scroll- en kopieermodus openen (`q` om te sluiten) |

### Lopende sessies bekijken en opnieuw verbinden

Na opnieuw inloggen via SSH bekijk je de actieve sessies:

```bash safe
tmux ls
```

Voorbeelduitvoer:

```output
upgrade-db: 1 windows (created Fri Apr 10 14:05:12 2026)
```

Koppel opnieuw aan op de sessie:

```bash change
tmux attach -t upgrade-db
```

Of gebruik één commando dat aankoppelt als de sessie bestaat en anders een nieuwe maakt:

```bash change
tmux new -As upgrade-db
```

## Uitvoer van een beheertaak vastleggen

Voor audittrail of foutopsporing kun je tijdens een sessie alle schermuitvoer wegschrijven naar een logbestand met `pipe-pane`:

```bash change
tmux pipe-pane -o 'cat >> ~/tmux-upgrade-db.log'
```

Nog een keer uitvoeren schakelt het loggen weer uit.

## Praktische standaardconfiguratie (~/.tmux.conf)

Met een korte gebruikersconfiguratie maak je `tmux` prettiger in gebruik (grotere scrollgeschiedenis en muisondersteuning voor scrollen):

```conf
set -g history-limit 50000
set -g mouse on
set -g base-index 1
setw -g pane-base-index 1
```

Herlaad de configuratie in een lopende sessie met:

```bash change
tmux source-file ~/.tmux.conf
```

## Sessie netjes afsluiten

Zodra de taak klaar is, typ je `exit` in de shell binnen `tmux`. Wil je een sessie van buitenaf beëindigen:

```bash change
tmux kill-session -t upgrade-db
```

## Veelgemaakte fouten

- **Vergeten dat `tmux` per gebruiker draait:** Een sessie gestart als `root` (`sudo tmux`) is niet zichtbaar met `tmux ls` als gewone gebruiker. Start `tmux` bij voorkeur als gewone gebruiker en gebruik `sudo` *binnen* de sessie.
- **Scrollen werkt niet zoals in een normale terminal:** Gebruik `Ctrl+b` gevolgd door `[` om met PageUp/pijltjestoetsen terug te scrollen, of zet `set -g mouse on` in `~/.tmux.conf`.
- **Geneste `tmux`-sessies:** Als je lokaal al in `tmux` zit en via SSH op de server nog een `tmux` opent, moet je voor de binnenste sessie twee keer `Ctrl+b` drukken.

## Controle

Test vooraf of loskoppelen en opnieuw verbinden werkt door `Ctrl+b` en `d` te drukken en daarna `tmux ls` uit te voeren. De sessie moet blijven staan met status `(detached)` totdat je opnieuw aankoppelt.

---
id: lnx12-bash-strict-mode-foutafhandeling-trap
title: Betrouwbare Bash-beheerscripts schrijven met set -euo pipefail en trap
category: linux
subcategory: Beheerscripts
description: Voorkom stille fouten, halve uitvoering en achterblijvende tijdelijke bestanden in Bash-scripts met strict mode, foutafhandeling en trap.
kind: script
platform: Linux (Debian/Ubuntu/RHEL)
difficulty: gevorderd
tech: [Linux, Bash, ShellCheck]
tags: [bash, scripting, strict-mode, trap, foutafhandeling]
wp: [B1-K1-W2, P2-K1-W2]
related: [lnx12-rsync-incrementele-backup-hardlinks, lnx12-jq-json-filteren-transformeren-cli, lnx12-sed-in-place-vervangen-regex]
status: unverified
---

## Doel en werking

Standaard gaat Bash bij een mislukt commando of een niet-bestaande variabele gewoon door naar de volgende regel. In een beheerscript kan dat gevaarlijk zijn (bijvoorbeeld `rm -rf "${WORK_DIR}/"` wanneer `WORK_DIR` leeg is). Met **strict mode** en `trap` stopt een script direct bij een fout en ruimt het tijdelijke bestanden netjes op.

## Betekenis van set -euo pipefail

| Optie | Werking |
|---|---|
| `-e` (`errexit`) | Stop het script direct als een commando een exitcode ongelijk aan `0` geeft |
| `-u` (`nounset`) | Geef een foutmelding en stop wanneer een ongedefinieerde variabele wordt gebruikt |
| `-o pipefail` | Een pipeline (`cmd1 \| cmd2`) faalt als *een* van de commando's in de pipe faalt, niet alleen de laatste |

## Compleet sjabloon voor een veilig beheerscript

```bash change
#!/usr/bin/env bash
set -euo pipefail

# Veilige woordscheiding (geen splitsing op spaties)
IFS=$'\n\t'

readonly SCRIPT_NAME="$(basename "$0")"
TMP_DIR=""

log() {
  printf '%s [%s] %s\n' "$(date -Iseconds)" "$SCRIPT_NAME" "$*" >&2
}

cleanup() {
  local exit_code=$?
  if [[ -n "${TMP_DIR}" && -d "${TMP_DIR}" ]]; then
    rm -rf -- "${TMP_DIR}"
  fi
  if (( exit_code != 0 )); then
    log "Script afgebroken met foutcode ${exit_code}"
  fi
}

trap cleanup EXIT

main() {
  local target_dir="${1:?Gebruik: ${SCRIPT_NAME} <doelmap>}"

  if [[ ! -d "${target_dir}" ]]; then
    log "Fout: doelmap bestaat niet: ${target_dir}"
    exit 1
  fi

  TMP_DIR="$(mktemp -d)"
  log "Werkmap aangemaakt: ${TMP_DIR}"

  # Voorbeeldactie met veilige variabele-quoting
  find "${target_dir}" -maxdepth 1 -type f -name '*.conf' > "${TMP_DIR}/lijst.txt"
  local aantal
  aantal="$(wc -l < "${TMP_DIR}/lijst.txt")"
  log "Aantal gevonden configuratiebestanden: ${aantal}"
}

main "$@"
```

### Waarom `trap cleanup EXIT` zo sterk is

De `EXIT`-trap draait altijd wanneer het script stopt: bij normaal einde, bij een fout onder `set -e`, én bij onderbreking (`Ctrl+C` / `SIGTERM`, mits je zo nodig `trap cleanup EXIT` combineert met nette exit-afhandeling). Daardoor blijven `mktemp`-mappen of lockbestanden niet achter.

## Omgaan met verwachte non-zero exitcodes onder set -e

Sommige commando's geven een exitcode ongelijk aan `0` terug terwijl dat geen fout is, zoals `grep` wanneer er geen treffers zijn (exitcode `1`) of `(( teller++ ))` wanneer `teller` nog `0` is.

Veilige patronen onder `set -e`:

```bash safe
# grep mag 0 treffers geven zonder het script te stoppen
matches="$(grep -c 'ERROR' /var/log/app.log || true)"

# Veilig optellen in Bash onder set -e
teller=0
teller=$((teller + 1))

# Optionele omgevingsvariabele met standaardwaarde onder set -u
LOG_LEVEL="${LOG_LEVEL:-INFO}"
```

> [!LET OP] `(( teller++ ))` levert onder `set -e` een fout op als `teller` gelijk is aan `0`, omdat een rekenkundige expressie die evalueert naar `0` exitcode `1` teruggeeft. Gebruik `teller=$((teller + 1))` of `(( ++teller ))`.

## Voorkomen dat een script twee keer tegelijk draait

Voor cronjobs of periodieke backups kun je `flock` gebruiken zodat een tweede instantie direct stopt als de eerste nog bezig is:

```bash change
exec 9>/var/lock/mijn-backup.lock
flock -n 9 || { echo "Script draait al" >&2; exit 0; }
```

## Veelgemaakte fouten

- **Variabelen niet tussen dubbele aanhalingstekens zetten:** Schrijf altijd `"${var}"`, nooit `$var`, om onbedoelde splitsing op spaties en wildcard-uitbreiding te voorkomen.
- **Lokale variabelen vullen met command substitution op één regel:** `local output=$(mislukt_commando)` maskeert de exitcode van het commando door `local` (dat zelf exitcode `0` geeft). Declareer eerst `local output` en wijs daarna op de volgende regel toe: `output="$(mislukt_commando)"`.
- **Geen statische controle draaien:** Veel subtiele quoting- en syntaxfouten worden direct gevonden door `shellcheck`.

## Controle

Valideer de syntax en kwaliteit van elk script met `bash -n` en `shellcheck` voordat je het in productie zet:

```bash safe
bash -n /usr/local/sbin/beheerscript.sh
shellcheck /usr/local/sbin/beheerscript.sh
```

---
id: lnx12-logrotate-eigen-applicatielogs-config
title: Eigen logrotate-configuratie maken en testen voor applicatielogs
category: linux
subcategory: Logging & Monitoring
description: Configureer logrotate voor eigen applicatielogs met rotatiebeleid, compressie en postrotate-actie, en test de configuratie veilig met -d en -f.
kind: procedure
platform: Linux (Debian/Ubuntu/RHEL)
difficulty: gemiddeld
tech: [Linux, logrotate, systemd]
tags: [logrotate, logging, onderhoud, schijfruimte, configuratie]
wp: [B1-K1-W3, P2-K1-W2]
related: [lnx12-awk-kolommen-aggregatie-loganalyse, lnx12-tar-zstd-compressie-archief-herstel]
status: unverified
---

## Doel en werking

Applicaties die buiten `journald` om naar eigen tekstbestanden in `/var/log/` schrijven, kunnen ongemerkt een hele schijf vullen. `logrotate` draait dagelijks via een systemd-timer (`logrotate.timer`) of cron en roteert, comprimeert en verwijdert oude logbestanden volgens regels in `/etc/logrotate.d/`.

## Configuratiebestand aanmaken

Maak voor een eigen applicatie een nieuw bestand aan onder `/etc/logrotate.d/`, bijvoorbeeld `/etc/logrotate.d/mijn-app`:

```conf
/var/log/mijn-app/*.log {
    daily
    rotate 14
    maxsize 100M
    missingok
    notifempty
    compress
    delaycompress
    dateext
    create 0640 appuser adm
    sharedscripts
    postrotate
        systemctl reload mijn-app.service >/dev/null 2>&1 || true
    endscript
}
```

### Belangrijkste richtlijnen uitgelegd

| Richtlijn | Betekenis |
|---|---|
| `daily` | Controleer en roteer dagelijks (alternatieven: `weekly`, `monthly`) |
| `rotate 14` | Bewaar maximaal 14 geroteerde archieven; oudere worden verwijderd |
| `maxsize 100M` | Roteer ook eerder dan dagelijks als het log groter wordt dan 100 MiB |
| `missingok` | Geef geen foutmelding als het logbestand niet bestaat |
| `notifempty` | Roteer geen lege logbestanden |
| `compress` | Comprimeer geroteerde bestanden (standaard met `gzip`) |
| `delaycompress` | Comprimeer het laatst geroteerde bestand pas bij de volgende rotatie |
| `dateext` | Gebruik de datum (`-20260410`) in plaats van `.1`, `.2` |
| `create 0640 appuser adm` | Maak direct een nieuw leeg logbestand aan met deze rechten en eigenaar |
| `sharedscripts` | Voer `postrotate` maar één keer uit voor alle gematchte logbestanden samen |

## create + postrotate versus copytruncate

De voorkeursmethode is `create` in combinatie met een `postrotate`-reload (of `USR1`-signaal), zodat de applicatie de oude file descriptor sluit en het nieuwe logbestand opent.

Ondersteunt een applicatie geen reload of heropenen van logs? Gebruik dan als alternatief `copytruncate` (zonder `create` en `postrotate`):

```conf
/var/log/legacy-app/*.log {
    weekly
    rotate 8
    missingok
    notifempty
    compress
    delaycompress
    copytruncate
}
```

> [!WAARSCHUWING] Bij `copytruncate` bestaat een klein risico dat logregels tussen het kopiëren en leegmaken verloren gaan, en de tijdelijke kopie vereist extra vrije schijfruimte. Gebruik `copytruncate` alleen als de applicatie logbestanden niet kan heropenen.

## Rechten en su-richtlijn bij niet-root logmappen

Als `/var/log/mijn-app` schrijfbaar is voor een andere gebruiker dan `root` (bijvoorbeeld `appuser`), weigert `logrotate` om veiligheidsredenen te roteren met een melding over `insecure permissions`. Voeg dan expliciet toe als welke gebruiker en groep `logrotate` mag werken:

```conf
    su appuser adm
```

## Configuratie testen zonder wijzigingen (dry-run)

Test altijd eerst met `-d` (debugmodus; past niets aan op schijf):

```bash safe admin
sudo logrotate -d /etc/logrotate.d/mijn-app
```

Voorbeelduitvoer (fragment):

```output
reading config file /etc/logrotate.d/mijn-app
Handling 1 logs
rotating pattern: /var/log/mijn-app/*.log  after 1 days (14 rotations)
empty log files are not rotated, old logs are removed
considering log /var/log/mijn-app/app.log
  log does not need rotating (log has been already rotated)
```

Controleer de uitvoer zorgvuldig op foutmeldingen over rechten, onbekende opties of `skipping`.

## Geforceerd testen en status controleren

Om één keer echt een rotatie te forceren en te controleren of de applicatie door blijft loggen in het nieuwe bestand:

```bash change admin
sudo logrotate -vf /etc/logrotate.d/mijn-app
```

Controleer daarna of de systemd-timer actief is:

```bash safe
systemctl status logrotate.timer
```

## Veelgemaakte fouten

- **Verkeerde bestandsrechten op `/etc/logrotate.d/mijn-app`:** Het configuratiebestand moet eigendom zijn van `root:root` met rechten `0644`, anders slaat `logrotate` het bestand over.
- **Vergeten van `postrotate` bij een daemon:** Zonder reload blijft de applicatie schrijven naar het geroteerde (en later verwijderde) bestand, waardoor schijfruimte toch volloopt (zichtbaar via `lsof +L1`).
- **Wildcard die ook al gecomprimeerde `.gz`-bestanden raakt:** Gebruik `/var/log/mijn-app/*.log` in plaats van `/var/log/mijn-app/*`, anders roteert `logrotate` de oude `.gz`-bestanden opnieuw.

## Controle

Controleer na `logrotate -vf` of het nieuwe logbestand is aangemaakt, de rechten kloppen en er nieuwe regels in verschijnen:

```bash safe admin
ls -la /var/log/mijn-app/
grep 'mijn-app' /var/lib/logrotate/status
```

---
id: lnx12-acl-setfacl-getfacl-gedeelde-mappen
title: Fijnmazige bestandsrechten op gedeelde Linux-mappen instellen met setfacl en default ACL's
category: linux
subcategory: Bestandsbeheer
description: Geef meerdere gebruikers en groepen afzonderlijke rechten op een gedeelde map met POSIX ACL's (setfacl en getfacl), inclusief overerving voor nieuwe bestanden.
kind: procedure
platform: Linux (Debian/Ubuntu/RHEL)
difficulty: gemiddeld
tech: [Linux, ACL, setfacl, getfacl]
tags: [acl, setfacl, getfacl, permissies, bestandsbeheer]
wp: [B1-K1-W2, B1-K1-W3]
related: [lnx12-find-xargs-parallel-bestandsbeheer, lnx12-rsync-incrementele-backup-hardlinks]
status: unverified
---

## Doel en werking

Met standaard Unix-rechten (`chmod`, `chown`) kun je een map maar aan één eigenaar en één groep toewijzen. Zodra bijvoorbeeld de groep `beheer` lees- en schrijfrechten nodig heeft, de groep `audit` alleen leesrechten en een specifieke service-account `backup` alleen leesrechten op dezelfde map, schieten klassieke rechten tekort. **POSIX ACL's** (Access Control Lists) lossen dit op.

## Vereisten controleren

Op moderne Linux-systemen met `ext4` of `xfs` is ACL-ondersteuning standaard actief. Installeer indien nodig het pakket `acl` voor `setfacl` en `getfacl`:

```bash change admin
sudo apt update && sudo apt install -y acl
```

Op RHEL/Rocky/AlmaLinux:

```bash change admin
sudo dnf install -y acl
```

## Huidige ACL's inspecteren met getfacl

```bash safe
getfacl /srv/gedeeld
```

Voorbeelduitvoer zonder extra ACL's:

```output
# file: srv/gedeeld
# owner: root
# group: beheer
user::rwx
group::rwx
other::---
```

In `ls -ld` herken je een bestand of map met actieve ACL's aan het plusteken (`+`) achter de rechten, bijvoorbeeld `drwxrwx---+`.

## Rechten instellen op bestaande mappen en bestanden

Gebruik `setfacl -m` (*modify*) om rechten toe te voegen of te wijzigen. Met `-R` pas je dit recursief toe. De hoofdletter `X` geeft uitvoerrechten (`x`) alleen aan mappen en aan bestanden die al uitvoerbaar zijn, zodat gewone documenten niet onbedoeld uitvoerbaar worden:

```bash change admin
sudo setfacl -R -m g:beheer:rwX /srv/gedeeld
sudo setfacl -R -m g:audit:r-X /srv/gedeeld
sudo setfacl -R -m u:backup:r-X /srv/gedeeld
```

Zorg dat `other` geen toegang heeft:

```bash change admin
sudo setfacl -R -m o::--- /srv/gedeeld
```

## Overerving instellen met default ACL's (-d)

Bovenstaande commando's gelden alleen voor bestanden en mappen die nu al bestaan. Om te zorgen dat **nieuwe** bestanden en submappen automatisch dezelfde ACL's erven, stel je ook **default ACL's** in met `-d` (alleen op mappen):

```bash change admin
sudo setfacl -R -d -m g:beheer:rwX /srv/gedeeld
sudo setfacl -R -d -m g:audit:r-X /srv/gedeeld
sudo setfacl -R -d -m u:backup:r-X /srv/gedeeld
sudo setfacl -R -d -m o::--- /srv/gedeeld
```

> [!INFO] Een default ACL werkt alleen op mappen. Als een gebruiker een bestand *aanmaakt* in `/srv/gedeeld`, erft het bestand de default ACL. Als een gebruiker een bestand van elders *verplaatst* met `mv` binnen hetzelfde bestandssysteem, behoudt het bestand echter zijn oude rechten.

## De ACL-mask begrijpen

Zodra een bestand of map extra gebruikers- of groeps-ACL's heeft, verschijnt een `mask::`-regel in `getfacl`. De `mask` bepaalt de **maximale effectieve rechten** voor alle genoemde gebruikers, genoemde groepen en de bezittende groep.

Als `getfacl` `#effective:r--` toont achter een `rw-`-regel, beperkt de `mask` de rechten. Dat gebeurt vaak nadat iemand `chmod 750` op een map met ACL's heeft uitgevoerd (want `chmod` past bij ACL-objecten de `mask` aan, niet de groepsrechten).

Herstel de mask indien nodig met:

```bash change admin
sudo setfacl -R -m m::rwX /srv/gedeeld
```

## ACL-regels verwijderen en opschonen

Één specifieke regel verwijderen met `-x`:

```bash change admin
sudo setfacl -R -x u:backup /srv/gedeeld
sudo setfacl -R -d -x u:backup /srv/gedeeld
```

Alle uitgebreide ACL's en default ACL's volledig verwijderen met `-b`:

```bash change admin
sudo setfacl -R -b /srv/gedeeld
```

## ACL's back-uppen en herstellen

Je kunt alle ACL's van een mappenboom opslaan in een tekstbestand en later terugzetten:

```bash safe admin
sudo getfacl -R /srv/gedeeld > /var/backups/gedeeld-acls.txt
```

Terugzetten:

```bash change admin
sudo setfacl --restore=/var/backups/gedeeld-acls.txt
```

## Veelgemaakte fouten

- **Kleine `x` gebruiken bij `-R`:** Met `setfacl -R -m g:beheer:rwx` worden ook tekstbestanden en configuratiebestanden uitvoerbaar. Gebruik altijd hoofdletter `X`.
- **Vergeten van default ACL's (`-d`):** Bestaande bestanden zijn dan wel toegankelijk, maar nieuw aangemaakte bestanden van collega's niet.
- **ACLs verliezen bij kopiëren of backuppen:** Standaard `cp` en `rsync -a` nemen geen ACL's mee. Gebruik `cp -a` (of `--preserve=all`) en `rsync -aA`.

## Controle

Maak een testbestand aan in de gedeelde map en controleer met `getfacl` of zowel de directe rechten als de overgeërfde rechten en effectieve rechten kloppen:

```bash safe admin
sudo -u beheerder touch /srv/gedeeld/acl-test.txt
getfacl /srv/gedeeld/acl-test.txt
sudo rm -f /srv/gedeeld/acl-test.txt
```

Controleer in de uitvoer dat `group:beheer:rw-`, `group:audit:r--` en `other::---` aanwezig zijn zonder ongewenste `#effective:`-beperkingen.
