---
id: auth-log-sudo-en-succesvolle-logins-recepten
title: auth.log-recepten: sudo-gebruik en geslaagde SSH-logins tellen
category: automatisering
subcategory: Bash voor Linux-beheer
description: Met grep, awk, sort en uniq uit /var/log/auth.log halen wie sudo gebruikte, welke commando's en vanaf welk IP gebruikers succesvol inlogden, inclusief geroteerde logs.
kind: script
platform: Debian/Ubuntu (auth.log), Bash
difficulty: gemiddeld
tech: [Bash, awk, grep, sort, uniq]
tags: [auth.log, sudo audit, sudo gebruik, geslaagde logins, accepted publickey, accepted password, logrecepten, awk, uniq -c, zcat, geroteerde logs, who used sudo, successful ssh login, log analysis]
wp: [B1-K1-W2, P2-K1-W2]
related: [ssh-aanvallen-auth-log-analyseren-linux, linux-tekstverwerking-awk-sed-cut-sort, bash-tekstverwerking-awk-sed-cut]
status: practice
source: GNU Awk manual (hoofd-URL, niet live gecontroleerd) | https://www.gnu.org/software/gawk/manual/ | official | niet live gecontroleerd
source: Ubuntu manpages (hoofd-URL, niet live gecontroleerd) | https://manpages.ubuntu.com/ | official | niet live gecontroleerd
---
## Doel

Het bestaande artikel over SSH-aanvallen kijkt naar mislukte pogingen. Dit artikel kijkt naar de andere kant: wie gebruikte `sudo`, welke commando's liepen via sudo en welke accounts logden **succesvol** in, vanaf welk IP. Dat zijn de vragen bij een audit of na een incident.

## Wanneer gebruik je dit?

- Je wilt weten wie op een server beheerrechten gebruikte in de afgelopen week.
- Je ziet een vreemd inlogmoment en zoekt het bronadres.
- Je moet een korte auditsamenvatting maken zonder logplatform.

> [!INFO] Op Debian en Ubuntu staan deze meldingen in `/var/log/auth.log`. Op RHEL-achtige systemen heet het bestand `/var/log/secure`. Op systemen zonder tekstlog gebruik je `journalctl` (zie het journalctl-artikel in Related).

## Voorbereiding: huidige en geroteerde logs samen lezen

`zcat -f` leest zowel gewone als gzip-bestanden, zodat je `auth.log`, `auth.log.1` en `auth.log.2.gz` in een keer verwerkt. Lezen vraagt meestal root of groep `adm`.

```bash safe
zcat -f /var/log/auth.log* | wc -l
```

## Wie gebruikte sudo?

Het tijdstempelformaat verschilt per distributie (klassiek `Dec  2 10:15:01` of ISO `2026-12-02T10:15:01+01:00`). Daarom zoekt dit awk-recept het woord `sudo:` en pakt het veld erna, in plaats van een vast kolomnummer.

```bash safe admin
zcat -f /var/log/auth.log* \
  | awk '/ sudo: .*COMMAND=/ { for (i=1;i<=NF;i++) if ($i=="sudo:") { print $(i+1); break } }' \
  | sort | uniq -c | sort -rn
```

Verwachte uitvoer (voorbeeld, waarden verzonnen):

```text output
     42 alice
     17 bob
      3 deploy
```

## Welke commando's via sudo?

```bash safe admin
zcat -f /var/log/auth.log* \
  | grep ' sudo: ' | grep 'COMMAND=' \
  | sed -E 's/.*COMMAND=//' | sort | uniq -c | sort -rn | head -20
```

Let op: argumenten kunnen gevoelige waarden bevatten (wachtwoorden op de commandoregel). Deel zo'n overzicht niet breed.

## Mislukte sudo-pogingen

```bash safe admin
zcat -f /var/log/auth.log* | grep -E 'sudo:.*(incorrect password attempts|authentication failure)'
```

## Geslaagde SSH-logins: gebruiker en bron-IP

De regel heeft de vorm `Accepted publickey for alice from 192.0.2.10 port 51514 ssh2`. Het recept pakt het woord na `for` en na `from`.

```bash safe admin
zcat -f /var/log/auth.log* \
  | awk '/sshd.*Accepted/ { for (i=1;i<=NF;i++) { if ($i=="for") u=$(i+1); if ($i=="from") ip=$(i+1) } print u, ip }' \
  | sort | uniq -c | sort -rn
```

Onderscheid de methode (`publickey` of `password`) door het woord direct na `Accepted` te tellen:

```bash safe admin
zcat -f /var/log/auth.log* | grep -o 'Accepted [a-z-]*' | sort | uniq -c
```

## Veelvoorkomende fouten

- **Lege uitvoer**: bestand heet `secure` of logt alleen in journald. Probeer `journalctl -u ssh` (Debian/Ubuntu) of `journalctl -u sshd`.
- **Permission denied**: gebruik `sudo` of word lid van `adm`.
- **Tijdzone verwarring**: logs gebruiken de lokale tijd van de server.
- **Ongebruikelijk logformaat**: pas de zoektekst aan; controleer eerst met `grep -m3 sudo`.

## Controle achteraf

Vergelijk steekproefsgewijs: `grep -c 'Accepted' /var/log/auth.log` moet gelijk zijn aan de som van de tellingen over dezelfde periode in het awk-resultaat.

> [!WAARSCHUWING] Logbestanden bevatten gebruikersnamen en IP-adressen: persoonsgegevens. Bewaar en deel rapporten volgens het beleid van de organisatie.
---
id: accesslog-statistiek-recepten-awk-nginx-apache
title: Webserver access.log-statistiek met awk: verkeer, statuscodes en traagste verzoeken
category: automatisering
subcategory: Bash voor Linux-beheer
description: Recepten voor het combined-logformaat van nginx en Apache: requests per uur, statuscodes, top-paden, bandbreedte per IP en foutpercentage, zonder extra software.
kind: script
platform: Linux, nginx/Apache combined log
difficulty: gemiddeld
tech: [Bash, awk, nginx, Apache]
tags: [access.log, nginx, apache, combined log format, requests per uur, statuscodes, 404, 500, bandbreedte, top paden, awk recepten, traffic statistics, log analysis, foutpercentage]
wp: [B1-K1-W2, P2-K1-W2]
related: [webserver-accesslog-aanvallen-analyseren, linux-tekstverwerking-awk-sed-cut-sort, bash-tekstverwerking-awk-sed-cut]
status: practice
source: GNU Awk manual (hoofd-URL, niet live gecontroleerd) | https://www.gnu.org/software/gawk/manual/ | official | niet live gecontroleerd
source: nginx documentatie, log-module (hoofd-URL, niet live gecontroleerd) | https://nginx.org/en/docs/ | official | niet live gecontroleerd
---
## Doel

Het bestaande artikel over access-logs zoekt aanvallen. Dit artikel is voor **gewone statistiek**: hoeveel verkeer, welke fouten, welke pagina's. Alles met awk, sort en uniq.

## Wanneer gebruik je dit?

- Een site voelt traag of de server is plotseling druk en je wilt weten welke URL of welk IP dat veroorzaakt.
- Je wilt snel het aandeel 4xx en 5xx weten.
- Je hebt geen analyse-tool, alleen SSH.

## Het combined-formaat

Een regel in combined-formaat (standaard voor Apache en nginx) ziet er zo uit:

```text output
192.0.2.55 - - [02/Dec/2026:10:15:01 +0100] "GET /index.html HTTP/1.1" 200 5123 "-" "Mozilla/5.0"
```

Met standaard awk-splitsing op spaties (veld 1 = IP, 4 = datumdeel, 7 = pad, 9 = status, 10 = bytes) werken de recepten hieronder. Pas ze aan als je een eigen `log_format` gebruikt.

> [!LET OP] Een URL of user-agent met spaties verschuift velden niet vanaf veld 1 tot 10, want die staan binnen aanhalingstekens achter veld 10. De eerste tien velden zijn dus betrouwbaar voor het standaardformaat.

## Requests per uur

Het datumdeel `[02/Dec/2026:10:15:01` bevat het uur op de posities 14-15 (na het haakje).

```bash safe
awk '{ print substr($4, 2, 14) }' /var/log/nginx/access.log | sort | uniq -c
```

Resultaat is een regel per dag-en-uur, bijvoorbeeld `02/Dec/2026:10`.

## Statuscodes verdeeld

```bash safe
awk '{ print $9 }' /var/log/nginx/access.log | sort | uniq -c | sort -rn
```

## Foutpercentage (5xx)

```bash safe
awk '$9 ~ /^5/ { e++ } END { if (NR) printf "%d van %d requests (%.2f%%) is 5xx\n", e, NR, 100*e/NR }' /var/log/nginx/access.log
```

## Top-10 paden en top-10 paden met 404

```bash safe
awk '{ print $7 }' /var/log/nginx/access.log | sort | uniq -c | sort -rn | head -10
awk '$9 == 404 { print $7 }' /var/log/nginx/access.log | sort | uniq -c | sort -rn | head -10
```

## Bandbreedte per IP

Veld 10 is het aantal verzonden bytes (`-` bij geen inhoud). De test `$10 ~ /^[0-9]+$/` voorkomt rekenfouten.

```bash safe
awk '$10 ~ /^[0-9]+$/ { b[$1] += $10 } END { for (ip in b) printf "%10.1f MB %s\n", b[ip]/1048576, ip }' /var/log/nginx/access.log | sort -rn | head -10
```

## Traagste verzoeken

Standaard staat de verwerkingstijd niet in het log. Voeg bij nginx `$request_time` toe aan het `log_format` (zie nginx-documentatie) en lees dan het extra veld. Zonder dat veld bestaat deze statistiek niet; raad niet.

## Geroteerde logs meenemen

```bash safe
zcat -f /var/log/nginx/access.log* | awk '{ print $9 }' | sort | uniq -c | sort -rn
```

## Veelvoorkomende fouten

- **Kolommen kloppen niet**: de site draait achter een proxy en `$remote_addr` is het proxy-IP; kijk naar `X-Forwarded-For` in een eigen logformaat.
- **Verkeerd pad**: Apache op Debian/Ubuntu logt in `/var/log/apache2/access.log`, op RHEL in `/var/log/httpd/access_log`.
- **Percentage 0 bij lege log**: de `if (NR)` voorkomt delen door nul.

## Controle achteraf

`wc -l` van het logbestand moet gelijk zijn aan de som van de tellingen per statuscode (let op regels met afwijkend formaat, bijvoorbeeld 400-fouten zonder netjes verzoek).
---
id: syslog-journald-recepten-meldingen-per-programma-uur
title: syslog en journald samenvatten: meldingen per programma, per uur en per prioriteit
category: automatisering
subcategory: Bash voor Linux-beheer
description: Recepten om /var/log/syslog en journalctl-uitvoer te tellen per programma, per uur en per prioriteit, zodat je de lawaaiige bron snel vindt.
kind: script
platform: Debian/Ubuntu, systemd
difficulty: gemiddeld
tech: [Bash, awk, journalctl, jq]
tags: [syslog, journald, journalctl, meldingen tellen, per programma, per uur, prioriteit, log flood, noisy service, awk, jq, journalctl -o json, logspam]
wp: [B1-K1-W2, P2-K1-W2]
related: [linux-journalctl-filters, linux-syslog-severity-prioriteit, bash-jq-json-verwerken-cli, linux-tekstverwerking-awk-sed-cut-sort]
status: practice
source: systemd man pages, journalctl (hoofd-URL, niet live gecontroleerd) | https://www.freedesktop.org/software/systemd/man/ | official | niet live gecontroleerd
---
## Doel

Een logbestand dat snel groeit heeft meestal één boosdoener. Met drie of vier tellers vind je welk programma, welk uur en welke prioriteit het meeste lawaai maakt.

## Wanneer gebruik je dit?

- `/var/log` loopt vol en je wilt weten welke service spamt.
- Je zoekt het tijdstip waarop de storing begon.
- Je wilt in een ticket in een paar regels onderbouwen dat een service ernstig veel meldingen maakt.

## Tekstlog: meldingen per programma

In klassiek syslogformaat staat na de hostnaam het programma als `naam[pid]:`. Het recept zoekt het eerste veld dat op een dubbele punt eindigt, ongeacht tijdstempelstijl.

```bash safe
awk '{ for (i=1;i<=NF;i++) if ($i ~ /:$/ && $i !~ /^[0-9][0-9]:/) { sub(/\[[0-9]+\]:$/, "", $i); sub(/:$/, "", $i); print $i; break } }' /var/log/syslog \
  | sort | uniq -c | sort -rn | head -15
```

Dit is een benadering: regels met een tijd zoals `10:15:01` worden overgeslagen door de extra test. Gebruik het voor een grove top-lijst, niet voor audits.

## Tekstlog: meldingen per uur

Bij klassiek formaat staat de tijd in veld 3 (`10:15:01`).

```bash safe
awk '{ print $1, $2, substr($3, 1, 2) ":00" }' /var/log/syslog | sort | uniq -c
```

Bij ISO-tijdstempels (`2026-12-02T10:15:01...`) gebruik je `substr($1, 1, 13)`.

## journald: per eenheid en per prioriteit

`journalctl -o json` geeft per regel een JSON-object. Velden als `_SYSTEMD_UNIT` en `PRIORITY` staan erin. Met jq tel je ze.

```bash safe
journalctl --since "24 hours ago" -o json --no-pager \
  | jq -r '._SYSTEMD_UNIT // "onbekend"' | sort | uniq -c | sort -rn | head -15
```

```bash safe
journalctl --since "24 hours ago" -o json --no-pager \
  | jq -r '.PRIORITY' | sort | uniq -c
```

Prioriteit 0 is emerg, 3 is err, 4 is warning, 6 is info (zie het artikel over syslog-prioriteit in Related).

## Alleen fouten van vandaag

```bash safe
journalctl -p err --since today --no-pager | wc -l
```

## Veelvoorkomende fouten

- **Lege uitvoer van journalctl als gewone gebruiker**: je moet lid zijn van `systemd-journal` of `adm`, of sudo gebruiken.
- **jq niet geinstalleerd**: installeer het pakket `jq` of gebruik de tekstvariant.
- **Grote uitvoer**: gebruik altijd `--since` en `--no-pager`; zonder tijdvenster leest journalctl de volledige geschiedenis.

## Controle achteraf

Controleer de top-bron met `journalctl -u <eenheid> --since "1 hour ago" | tail`. Ziet de inhoud er inderdaad repetitief uit, dan is de bron gevonden. Pak daarna de oorzaak aan; verberg het lawaai niet alleen door te roteren.
---
id: bash-logregels-laatste-n-minuten-filteren
title: Logregels van de laatste N minuten filteren in Bash
category: automatisering
subcategory: Bash voor Linux-beheer
description: Alleen de recente regels uit een tekstlog halen met date en awk, voor monitoring-scripts die elke paar minuten draaien, met de valkuilen rond tijdzone en jaarwisseling.
kind: script
platform: Linux, GNU date
difficulty: gevorderd
tech: [Bash, awk, date]
tags: [log filteren op tijd, laatste 5 minuten, date -d, epoch, awk strftime, tijdvenster, monitoring script, log tail since, ISO timestamp, tijdzone, jaarwisseling]
wp: [B1-K1-W2, P2-K1-W2]
related: [auth-log-sudo-en-succesvolle-logins-recepten, bash-datum-tijd-rekenen-retentie, linux-journalctl-filters]
status: practice
source: GNU coreutils manual, date (hoofd-URL, niet live gecontroleerd) | https://www.gnu.org/software/coreutils/manual/ | official | niet live gecontroleerd
---
## Doel

Een script dat elke 5 minuten draait wil alleen de laatste 5 minuten van een log bekijken, niet het hele bestand. Voor journald bestaat `--since`; voor tekstlogs moet je het zelf doen.

## Wanneer gebruik je dit?

- Een alertscript telt fouten in de afgelopen N minuten.
- Je wilt een tekstlog doorzoeken op een incidentvenster.

## Aanpak 1: ISO-tijdstempels (eenvoudig)

Staat elke regel te beginnen met `2026-12-02T10:15:01`, dan vergelijkt een tekstuele vergelijking correct, want ISO-tijd sorteert alfabetisch gelijk aan chronologisch. GNU date maakt de grens.

```bash safe
grens=$(date -d '5 minutes ago' '+%Y-%m-%dT%H:%M:%S')
awk -v g="$grens" '$1 >= g' /var/log/syslog
```

Dit werkt alleen als veld 1 een ISO-datum zonder spatie is en de tijdzone consistent is. Bij `+01:00` aan het einde vergelijk je alleen de eerste 19 tekens met `substr($1,1,19)`.

## Aanpak 2: klassiek syslog (`Dec  2 10:15:01`)

Hier staat geen jaar in de regel. Zet de regel om naar epoch-seconden met `date -d` of, sneller, vergelijk als tekst binnen dezelfde dag:

```bash safe
vanaf=$(date -d '5 minutes ago' '+%b %e %H:%M:%S')
awk -v v="$vanaf" 'BEGIN{ FS=" " } { t = sprintf("%s %2s %s", $1, $2, $3); if (t >= v) print }' /var/log/syslog
```

Valkuil: tekstvergelijking van `%b` (maandnaam) klopt alleen binnen dezelfde maand. Over een maandwissel of jaarwisseling werkt dit niet. Gebruik dan epoch:

```bash safe
grens=$(date -d '5 minutes ago' +%s)
while IFS= read -r regel; do
  ts=$(date -d "$(echo "$regel" | cut -c1-15)" +%s 2>/dev/null) || continue
  [ "$ts" -ge "$grens" ] && printf '%s\n' "$regel"
done < /var/log/syslog
```

Dit is correct maar traag (een `date` per regel). Beperk de invoer dan met `tail -n 20000`.

## Aanpak 3: gebruik journald

```bash safe
journalctl --since "5 minutes ago" -p err --no-pager
```

Op een systemd-host is dit de eenvoudigste en robuustste route.

## Tellen en alert

```bash safe
aantal=$(journalctl --since "5 minutes ago" -p err --no-pager -q | wc -l)
[ "$aantal" -gt 10 ] && echo "ALERT: $aantal fouten in 5 minuten"
```

## Veelvoorkomende fouten

- **Venster loopt vast op middernacht**: klassieke tekstvergelijking breekt niet op het uur maar wel op de dag- en maandwissel.
- **Tijdzone**: `date` gebruikt de lokale tijdzone van het script; logs kunnen UTC zijn. Gebruik `TZ=UTC date ...` als de log UTC bevat.
- **BusyBox date** ondersteunt `-d '5 minutes ago'` niet; gebruik GNU coreutils.

## Controle achteraf

Draai de filter met een venster van `1 minute ago` terwijl je zelf een testregel maakt met `logger test-venster`, en controleer dat de regel verschijnt.
---
id: bash-systeem-healthcheck-script-schijf-geheugen-load
title: Bash-healthcheckscript voor schijf, geheugen en load met drempels en exitcodes
category: automatisering
subcategory: Bash voor Linux-beheer
description: Een compact script dat vrije schijfruimte, beschikbaar geheugen en load per CPU meet, tegen drempels toetst en met exitcode 0, 1 of 2 eindigt, geschikt voor cron en monitoring.
kind: script
platform: Linux, Bash 4+
difficulty: gemiddeld
tech: [Bash, df, free, awk]
tags: [healthcheck, disk usage, geheugen, load average, drempel, exitcode, nagios stijl, monitoring script, df -P, free -m, nproc, /proc/loadavg, alert, systeem health script]
wp: [B1-K1-W2, P2-K1-W2]
related: [bash-scriptbasis, exitcodes-foutafhandeling, bash-logfunctie-syslog-mail-alert-bij-fout, linux-cron-crontab]
status: practice
source: GNU Bash manual (hoofd-URL, niet live gecontroleerd) | https://www.gnu.org/software/bash/manual/ | official | niet live gecontroleerd
source: procps-ng free(1) en proc(5) via man7 (hoofd-URL, niet live gecontroleerd) | https://man7.org/linux/man-pages/ | official | niet live gecontroleerd
---
## Doel

Een klein script dat drie basiswaarden toetst en met een betekenisvolle exitcode eindigt. De conventie die veel monitoringtools gebruiken: **0 = OK, 1 = waarschuwing, 2 = kritiek**.

## Wanneer gebruik je dit?

- Je hebt geen monitoringplatform maar wilt wel een melding bij een volle schijf.
- Je wilt een vaste controle in cron of een systemd-timer.
- Je wilt een eerste stap die later door een agent van een monitoringsysteem kan worden aangeroepen.

## Script

```bash change
#!/usr/bin/env bash
# healthcheck.sh - controleert schijf (/), geheugen en load.
# Exit: 0 OK, 1 waarschuwing, 2 kritiek
set -u

DISK_WARN=80; DISK_CRIT=90      # % gebruikt
MEM_WARN=20;  MEM_CRIT=10       # % beschikbaar
LOAD_WARN=1.0; LOAD_CRIT=2.0    # load per CPU

status=0
meld() { # niveau tekst
  echo "$1: $2"
  [ "$1" = "KRITIEK" ] && status=2
  [ "$1" = "WAARSCHUWING" ] && [ "$status" -lt 1 ] && status=1
}

# Schijf: -P geeft vaste kolommen
disk=$(df -P / | awk 'NR==2 { gsub("%","",$5); print $5 }')
if   [ "$disk" -ge "$DISK_CRIT" ]; then meld KRITIEK "schijf / is ${disk}% vol"
elif [ "$disk" -ge "$DISK_WARN" ]; then meld WAARSCHUWING "schijf / is ${disk}% vol"
fi

# Geheugen: MemAvailable uit /proc/meminfo
mem=$(awk '/MemTotal/ {t=$2} /MemAvailable/ {a=$2} END { printf "%d", 100*a/t }' /proc/meminfo)
if   [ "$mem" -le "$MEM_CRIT" ]; then meld KRITIEK "nog ${mem}% geheugen beschikbaar"
elif [ "$mem" -le "$MEM_WARN" ]; then meld WAARSCHUWING "nog ${mem}% geheugen beschikbaar"
fi

# Load per CPU (1-minuutsgemiddelde)
cpus=$(nproc)
load=$(awk '{ print $1 }' /proc/loadavg)
per_cpu=$(awk -v l="$load" -v c="$cpus" 'BEGIN { printf "%.2f", l/c }')
if   awk -v p="$per_cpu" -v t="$LOAD_CRIT" 'BEGIN { exit !(p >= t) }'; then meld KRITIEK "load per CPU ${per_cpu}"
elif awk -v p="$per_cpu" -v t="$LOAD_WARN" 'BEGIN { exit !(p >= t) }'; then meld WAARSCHUWING "load per CPU ${per_cpu}"
fi

[ "$status" -eq 0 ] && echo "OK: schijf ${disk}%, geheugen vrij ${mem}%, load/CPU ${per_cpu}"
exit "$status"
```

Sla het op als `/usr/local/sbin/healthcheck.sh` en maak het uitvoerbaar. Dit wijzigt het systeem (een bestand wordt aangemaakt).

```bash change admin
install -m 0755 healthcheck.sh /usr/local/sbin/healthcheck.sh
```

## Uitvoeren en uitvoer

```bash safe
/usr/local/sbin/healthcheck.sh; echo "exit=$?"
```

```text output
OK: schijf 47%, geheugen vrij 61%, load/CPU 0.12
exit=0
```

## Plannen met een alert bij niet-nul

Zie het artikel over cron voor de syntaxis. Een voorbeeldregel die elke 10 minuten draait en alleen bij problemen logt via `logger`:

```bash change
*/10 * * * * /usr/local/sbin/healthcheck.sh || logger -t healthcheck "probleem, exit=$?"
```

(`$?` in een crontab-regel geeft hier de exit van het script.)

## Veelvoorkomende fouten

- **`df` met lange regels**: zonder `-P` kan `df` een regel breken en verschuift het veld. Gebruik altijd `df -P`.
- **`free` in plaats van /proc/meminfo**: de kolom heet per versie anders; `MemAvailable` in `/proc/meminfo` is stabiel op moderne kernels.
- **Floats in `[ ]`**: de shell vergelijkt geen kommagetallen; daarom gebruikt het script awk.
- **Drempel te laag**: een load van 1.0 per CPU is bij een batchserver normaal. Pas de drempels aan op de rol.

## Controle achteraf

Test de drempels door ze tijdelijk laag te zetten (bijvoorbeeld `DISK_WARN=1`) en controleer dat de exit `1` of `2` wordt. Zet ze daarna terug.

> [!TIP] Voeg per extra mountpoint een kopie van het schijfblok toe, of loop met `df -P | awk` over alle mounts. Beperk dan tot echte bestandssystemen met `df -P -x tmpfs -x devtmpfs`.
---
id: bash-datum-tijd-rekenen-retentie
title: Datum- en tijdrekenen in Bash voor retentie, bestandsleeftijd en rapporten
category: automatisering
subcategory: Bash voor Linux-beheer
description: Met GNU date en find datums opmaken, epoch-seconden rekenen, bestanden op leeftijd selecteren en retentieregels schrijven die ook bij zomertijd en maandwissels kloppen.
kind: reference
platform: Linux, GNU coreutils
difficulty: gemiddeld
tech: [Bash, date, find, stat]
tags: [date, epoch, date -d, find -mtime, find -mmin, stat -c %Y, retentie, bewaartermijn, bestandsleeftijd, datum rekenen, ISO 8601, dagen geleden, timestamp, zomertijd]
wp: [B1-K1-W2, P2-K1-W2]
related: [bash-logregels-laatste-n-minuten-filteren, bash-scriptbasis, linux-tar-gzip-rsync-archiveren]
status: practice
source: GNU coreutils manual, date input formats (hoofd-URL, niet live gecontroleerd) | https://www.gnu.org/software/coreutils/manual/ | official | niet live gecontroleerd
source: GNU findutils manual (hoofd-URL, niet live gecontroleerd) | https://www.gnu.org/software/findutils/manual/ | official | niet live gecontroleerd
---
## Doel

Bijna elk beheerscript rekent met tijd: "verwijder bestanden ouder dan 14 dagen", "geef de datum van gisteren", "hoe oud is deze back-up in uren?". Dit artikel geeft de bouwstenen en de bekende valkuilen.

## Wanneer gebruik je dit?

- Bij het schrijven van retentie in een back-upscript.
- Bij rapporten die per dag of week gegroepeerd worden.
- Bij het vergelijken van een bestandstijd met een drempel.

## Datum opmaken en verschuiven

```bash safe
date '+%Y-%m-%d'                 # 2026-12-02
date '+%Y%m%d-%H%M%S'            # bestandsnaamvriendelijk
date -d 'yesterday' '+%F'        # gisteren, %F = %Y-%m-%d
date -d '7 days ago' '+%F'
date -d 'last monday' '+%F'
date -u '+%Y-%m-%dT%H:%M:%SZ'    # UTC, ISO 8601
```

> [!INFO] `date -d` is een GNU-uitbreiding. Op BSD, macOS en BusyBox werkt dit anders of niet.

## Epoch-seconden

Epoch is het aantal seconden sinds 1970-01-01 UTC. Rekenen in epoch vermijdt problemen met maanden en zomertijd.

```bash safe
nu=$(date +%s)
bestand_tijd=$(stat -c %Y /var/backups/db.tar.gz)
leeftijd_uren=$(( (nu - bestand_tijd) / 3600 ))
echo "back-up is $leeftijd_uren uur oud"
```

`stat -c %Y` geeft de wijzigingstijd in epoch (GNU stat).

Een datum omzetten naar epoch en terug:

```bash safe
date -d '2026-12-25 00:00' +%s
date -d @1798156800 '+%F %T'
```

## Dagen tot een datum

```bash safe
deadline=$(date -d '2027-01-31' +%s)
dagen=$(( (deadline - $(date +%s)) / 86400 ))
echo "nog $dagen dagen"
```

De deling rondt naar beneden af. Bij zomertijdwissels kan een dag 23 of 25 uur zijn; voor een afgerond aantal dagen is dat meestal acceptabel, voor exacte facturatie niet.

## Bestanden op leeftijd selecteren met find

| Optie | Betekenis |
|---|---|
| `-mtime +14` | gewijzigd meer dan 14 volle perioden van 24 uur geleden (dus vanaf 15 dagen) |
| `-mtime 0` | gewijzigd in de laatste 24 uur |
| `-mmin -30` | gewijzigd in de laatste 30 minuten |
| `-newermt '2026-12-01'` | gewijzigd na een opgegeven datum |

Eerst bekijken wat er geselecteerd wordt (alleen lezen):

```bash safe
find /var/backups/app -type f -name '*.tar.gz' -mtime +14 -print
```

Pas daarna verwijderen. Dit is destructief; doe eerst bovenstaande controle.

```bash danger
find /var/backups/app -type f -name '*.tar.gz' -mtime +14 -delete
```

## Retentie op aantal in plaats van leeftijd

"Bewaar de 7 nieuwste" is vaak veiliger dan een leeftijdsgrens, omdat een mislukte back-upreeks niet alle oude kopieen opeet.

```bash danger
ls -1t /var/backups/app/*.tar.gz | tail -n +8 | xargs -r rm --
```

Dit werkt voor bestandsnamen zonder spaties of newlines. `-r` voorkomt dat `rm` zonder argumenten draait. Controleer eerst met `ls -1t ... | tail -n +8`.

## Veelvoorkomende fouten

- **`-mtime +14` verwarring**: het is "meer dan 14 volle dagen", dus een bestand van 14,5 dag valt er niet onder.
- **Modificatietijd versus aanmaaktijd**: `find` gebruikt standaard mtime; een kopie met `cp -p` behoudt oude mtime en wordt dus eerder verwijderd.
- **Locale**: `date '+%b'` geeft een maandnaam in de locale; gebruik numerieke notatie in scripts.
- **Lege variabele**: een kapotte `stat` geeft lege `bestand_tijd` en dan rekent het script met 0; test met `[ -n "$bestand_tijd" ]`.

## Controle achteraf

Maak een testbestand met `touch -d '20 days ago' /tmp/oud.txt` en controleer met `find /tmp -name oud.txt -mtime +14 -print` dat de selectie klopt voor je iets verwijdert.
---
id: bash-atomair-schrijven-mktemp-mv
title: Bestanden atomair schrijven in Bash met mktemp en mv
category: automatisering
subcategory: Bash voor Linux-beheer
description: Voorkom halve of lege bestanden door eerst naar een tijdelijk bestand op hetzelfde bestandssysteem te schrijven, te controleren en pas dan met mv op de definitieve plek te zetten.
kind: procedure
platform: Linux, Bash
difficulty: gemiddeld
tech: [Bash, mktemp, mv, trap]
tags: [atomair schrijven, mktemp, mv rename, tijdelijk bestand, half bestand, race condition, config genereren, trap cleanup, same filesystem, atomic write, partial file, rapport schrijven]
wp: [B1-K1-W2, P2-K1-W2]
related: [bash-script-signalen-opruimen-trap, veilig-scripten-checklist-idempotentie, bash-locatie-onafhankelijk-idempotent-script]
status: practice
source: GNU coreutils manual, mktemp (hoofd-URL, niet live gecontroleerd) | https://www.gnu.org/software/coreutils/manual/ | official | niet live gecontroleerd
source: POSIX specificatie, rename (hoofd-URL, niet live gecontroleerd) | https://pubs.opengroup.org/onlinepubs/9699919799/ | official | niet live gecontroleerd
---
## Doel

Schrijft je script rechtstreeks naar het doelbestand en crasht het halverwege, dan blijft een half bestand achter. Een ander proces (webserver, monitoring, import) kan dat halve bestand lezen. Door eerst naar een tijdelijk bestand te schrijven en dat met `mv` te hernoemen, is het doelbestand altijd compleet of ongewijzigd.

## Wanneer gebruik je dit?

- Een script genereert een configuratie, rapport of lijst die door een ander proces wordt gelezen.
- Je schrijft een statusbestand voor een monitoringtool.
- Je wilt dat een mislukte run het vorige goede bestand niet vernietigt.

## Waarom `mv` atomair is

Een `rename` binnen **hetzelfde bestandssysteem** is voor lezers een enkele stap: ze zien het oude of het nieuwe bestand, nooit iets ertussen. Over bestandssystemen heen (bijvoorbeeld van `/tmp` naar `/etc` als dat een andere mount is) kopieert `mv` en is het niet meer atomair.

> [!LET OP] Maak het tijdelijke bestand daarom in dezelfde map als het doel, niet in `/tmp`.

## Patroon

```bash change
#!/usr/bin/env bash
set -euo pipefail

doel=/var/lib/rapport/hosts.txt
tmp=$(mktemp "${doel}.XXXXXX")        # zelfde map, willekeurige suffix
trap 'rm -f "$tmp"' EXIT              # opruimen bij fout of normaal einde

# 1. schrijf volledig naar het tijdelijke bestand
getent hosts web01 web02 db01 > "$tmp"

# 2. controleer de inhoud voor je publiceert
[ -s "$tmp" ] || { echo "leeg resultaat, doel blijft ongewijzigd" >&2; exit 1; }

# 3. zet rechten zoals gewenst en verplaats atomair
chmod 0644 "$tmp"
mv -f "$tmp" "$doel"
trap - EXIT                           # tmp bestaat niet meer
```

`mktemp` maakt het bestand met modus 0600 aan. Zet daarom expliciet `chmod` voor `mv`.

## Uitvoeren en controleren

```bash safe
ls -l /var/lib/rapport/
cat /var/lib/rapport/hosts.txt
```

Er mogen geen `hosts.txt.XXXXXX`-resten blijven staan na een geslaagde of mislukte run.

## Variant: configbestand pas na validatie activeren

Veel diensten kunnen hun config testen. Schrijf de nieuwe config naast de huidige, test, en verplaats dan. Voorbeeld voor nginx (test met `nginx -t -c`):

```bash change admin
tmp=$(mktemp /etc/nginx/nginx.conf.XXXXXX)
cat nieuwe-config > "$tmp"
if nginx -t -c "$tmp"; then mv -f "$tmp" /etc/nginx/nginx.conf; else rm -f "$tmp"; echo "config ongeldig" >&2; fi
```

Daarna herladen met `systemctl reload nginx`. Pas het hoofdbestand alleen aan als je een back-up hebt.

## Veelvoorkomende fouten

- **tmp in /tmp op andere mount**: `mv` kopieert, dus niet atomair; een lezer kan een half bestand zien.
- **Eigenaar en rechten vergeten**: `mktemp` maakt 0600 en de eigenaar is de gebruiker van het script.
- **`trap` niet opgeruimd na `mv`**: `rm -f` op een niet-bestaand bestand geeft met `-f` geen fout, dus onschuldig.
- **Symlink als doel**: `mv` vervangt de symlink zelf, niet het doel. Gebruik zo nodig `mv -T` en weet wat je wilt.

## Controle achteraf

Simuleer een crash: voeg `exit 1` in na het schrijven naar `$tmp` en controleer dat het doel ongewijzigd is en de tmp-restanten verdwenen zijn.
---
id: bash-sed-configregel-veilig-wijzigen-idempotent
title: Configregels veilig wijzigen met sed -i en grep, idempotent en met back-up
category: automatisering
subcategory: Bash voor Linux-beheer
description: Een instelling in een configbestand aanpassen of toevoegen met sed en grep zonder dubbele regels, met .bak-back-up, diff-controle en een validatiestap.
kind: procedure
platform: Linux, GNU sed
difficulty: gemiddeld
tech: [Bash, sed, grep, diff]
tags: [sed -i, configregel wijzigen, idempotent, grep -q, back-up .bak, diff, sshd_config, sysctl, dubbele regels, anchors, regel toevoegen als niet aanwezig, config management, sed -E]
wp: [B1-K1-W2, B1-K3-W1]
related: [bash-tekstverwerking-awk-sed-cut, bash-locatie-onafhankelijk-idempotent-script, veilig-scripten-checklist-idempotentie]
status: practice
source: GNU sed manual (hoofd-URL, niet live gecontroleerd) | https://www.gnu.org/software/sed/manual/ | official | niet live gecontroleerd
---
## Doel

Een script dat "MaxAuthTries 3" in een configbestand wil zetten moet drie gevallen aankunnen: de regel bestaat met een andere waarde, de regel staat uitgecommentarieerd, of de regel ontbreekt. En het moet bij een tweede run niets meer wijzigen (idempotent).

## Wanneer gebruik je dit?

- Je past dezelfde instelling aan op veel servers via een script.
- Je wilt geen volledige configuratiemanagementtool inzetten voor een enkele regel.
- Je zoekt een veilig recept met back-up en controle.

## Stap 1: vooraf bekijken wat er gaat veranderen

Maak eerst een werkkopie en vergelijk. Zo zie je het effect zonder het echte bestand aan te raken.

```bash safe
cp /etc/ssh/sshd_config /tmp/sshd_config.test
sed -E -i 's/^#?[[:space:]]*MaxAuthTries[[:space:]].*/MaxAuthTries 3/' /tmp/sshd_config.test
diff -u /etc/ssh/sshd_config /tmp/sshd_config.test
```

Het patroon `^#?[[:space:]]*MaxAuthTries[[:space:]].*` pakt zowel de actieve als de uitgecommentarieerde regel (`#MaxAuthTries 6`). `-E` activeert uitgebreide reguliere expressies.

## Stap 2: idempotent patroon met toevoegen

```bash change admin
bestand=/etc/ssh/sshd_config
sleutel=MaxAuthTries
waarde=3

cp -p "$bestand" "$bestand.bak.$(date +%Y%m%d%H%M%S)"

if grep -Eq "^[[:space:]]*${sleutel}[[:space:]]" "$bestand"; then
  # actieve regel bestaat: vervang waarde
  sed -E -i "s/^[[:space:]]*${sleutel}[[:space:]].*/${sleutel} ${waarde}/" "$bestand"
elif grep -Eq "^#[[:space:]]*${sleutel}[[:space:]]" "$bestand"; then
  # alleen uitgecommentarieerd: activeer
  sed -E -i "s/^#[[:space:]]*${sleutel}[[:space:]].*/${sleutel} ${waarde}/" "$bestand"
else
  printf '%s %s\n' "$sleutel" "$waarde" >> "$bestand"
fi
```

Bij een tweede run vervangt de eerste tak dezelfde waarde door dezelfde waarde: geen verandering, geen dubbele regel.

## Stap 3: valideren voor je de dienst herlaadt

Veel daemons hebben een testmodus. Voor OpenSSH is dat `sshd -t`:

```bash safe admin
sshd -t && echo "config OK"
```

Alleen bij een geslaagde test herladen:

```bash change admin
systemctl reload ssh
```

(De eenheid heet op Debian/Ubuntu `ssh`, op RHEL `sshd`.)

> [!WAARSCHUWING] Test een gewijzigde sshd-config altijd met `sshd -t` en houd een tweede SSH-sessie open voor je herlaadt. Een fout kan je buitensluiten.

## Valkuilen van sed

- **Scheidingstekens in waarde**: staat er een `/` in de nieuwe waarde (een pad), gebruik een ander scheidingsteken: `s|^Foo=.*|Foo=/var/data|`.
- **Speciale tekens `&` en `\`** in de vervanging krijgen betekenis. Escape ze of gebruik `printf` en een tijdelijk bestand.
- **Meerdere voorkomens**: bij `Match`-blokken in sshd_config kan een regel binnen een blok staan en dan geldt het anders. Controleer de plek.
- **Opties zonder spatie** (`key=value`): pas het patroon aan op `=`.
- **`-i` op een symlink** vervangt de link door een gewoon bestand (op GNU sed zonder `--follow-symlinks`).

## Controle achteraf

```bash safe admin
grep -n 'MaxAuthTries' /etc/ssh/sshd_config
sshd -T | grep -i maxauthtries
```

`sshd -T` (hoofdletter) toont de effectieve configuratie en vereist rechten. Het moet precies een regel met de gewenste waarde tonen.
---
id: bash-service-watchdog-script-herstartlimiet
title: Service-watchdog in Bash: controleren, herstarten met limiet en melden
category: automatisering
subcategory: Bash voor Linux-beheer
description: Een script dat een systemd-service controleert, hem maximaal een paar keer herstart, het aantal pogingen bijhoudt en een melding stuurt, met de nadelen ten opzichte van Restart= in de unit.
kind: script
platform: Linux, systemd
difficulty: gemiddeld
tech: [Bash, systemctl, logger]
tags: [watchdog, service herstarten, systemctl is-active, herstartlimiet, cooldown, statebestand, service monitor, auto restart, flapping, logger, watchdog script, restart limit]
wp: [B1-K1-W2, P2-K1-W2]
related: [linux-systemd-service-restartbeleid, bash-logfunctie-syslog-mail-alert-bij-fout, linux-cron-crontab, linux-systemd-unit-aanmaken]
status: practice
source: systemd man pages, systemctl (hoofd-URL, niet live gecontroleerd) | https://www.freedesktop.org/software/systemd/man/ | official | niet live gecontroleerd
---
## Doel

Een script dat elke minuut kijkt of een service draait, die bij een storing herstart, en dat **stopt met proberen** na een aantal keer, zodat een kapotte service niet eindeloos herstart en de logs vult.

## Wanneer gebruik je dit?

- De service heeft geen eigen `Restart=` en je mag de unit niet aanpassen.
- Je wilt een melding bij het herstarten, niet alleen een stille herstart.
- Je zoekt een tijdelijke maatregel tijdens een bekende bug.

> [!TIP] Is de service van jezelf, gebruik dan liever `Restart=on-failure` met `StartLimitIntervalSec` en `StartLimitBurst` in de unit (zie het artikel over het herstartbeleid). Dat is robuuster dan een extern script.

## Script

```bash change
#!/usr/bin/env bash
# svc-watchdog.sh <servicenaam> [max_pogingen]
set -u
svc=${1:?gebruik: svc-watchdog.sh <service> [max]}
max=${2:-3}
state=/var/lib/svc-watchdog/$svc.count
mkdir -p "$(dirname "$state")"

if systemctl is-active --quiet "$svc"; then
  rm -f "$state"                      # gezond: teller terug naar nul
  exit 0
fi

n=$(cat "$state" 2>/dev/null || echo 0)
if [ "$n" -ge "$max" ]; then
  logger -t svc-watchdog -p daemon.crit "$svc blijft uit na $n pogingen, geen herstart meer"
  exit 2
fi

echo $((n + 1)) > "$state"
logger -t svc-watchdog -p daemon.warning "$svc inactief, herstartpoging $((n + 1)) van $max"
systemctl restart "$svc" || logger -t svc-watchdog -p daemon.err "restart van $svc mislukt"
```

`systemctl is-active --quiet` geeft exitcode 0 als de eenheid actief is en anders niet-nul, zonder uitvoer.

## Installeren en plannen

```bash change admin
install -m 0755 svc-watchdog.sh /usr/local/sbin/svc-watchdog.sh
echo '* * * * * root /usr/local/sbin/svc-watchdog.sh nginx 3' > /etc/cron.d/svc-watchdog-nginx
```

Een bestand in `/etc/cron.d/` heeft een extra veld voor de gebruiker (`root`). Zie het artikel over cronvalkuilen.

## Controleren

```bash safe
journalctl -t svc-watchdog --since today --no-pager
systemctl status nginx --no-pager
```

Test op een testserver door de service te stoppen met `systemctl stop nginx` en na een minuut de journal te bekijken.

## Veelvoorkomende fouten

- **Opzettelijk gestopte service wordt herstart**: het script weet het niet. Gebruik `systemctl mask` of verwijder de cronregel bij onderhoud.
- **Teller nooit gereset**: gebeurt als `is-active` altijd faalt door een verkeerde eenheidsnaam. Controleer met `systemctl list-units --type=service | grep nginx`.
- **Terugvallende service (flapping)**: restart helpt even en valt weer om. Het script stopt na het maximum; zoek de oorzaak in de journal.
- **Twee instanties tegelijk**: bij trage herstart kan cron een tweede run starten. Gebruik `flock` (zie het artikel in Related bij Bash).

## Controle achteraf

Na een geslaagde herstart verwijdert de volgende run het statebestand: `ls /var/lib/svc-watchdog/` moet leeg zijn als alles gezond is.

> [!WAARSCHUWING] Herstarten kan verbindingen verbreken en data in het geheugen kwijtraken. Gebruik `reload` waar de service dat ondersteunt en herstart geen databases zonder te weten wat de gevolgen zijn.
---
id: bash-ufw-regelset-uit-bestand-toepassen
title: ufw-regels vanuit een bestand toepassen met een Bash-script (met lockout-bescherming)
category: automatisering
subcategory: Bash voor Linux-beheer
description: Een vaste set ufw-regels uit een tekstbestand idempotent toepassen, SSH eerst toestaan, de actuele status vergelijken en een back-up van de regels bewaren voordat je de firewall wijzigt.
kind: script
platform: Ubuntu/Debian met ufw
difficulty: gevorderd
tech: [Bash, ufw]
tags: [ufw script, firewall regels bulk, regels uit bestand, ufw allow, ssh lockout, idempotent firewall, ufw status numbered, ufw reset, firewall back-up, user.rules, firewall automatisering]
wp: [B1-K1-W2, B1-K3-W1]
related: [linux-ufw-firewall, bash-locatie-onafhankelijk-idempotent-script, veilig-scripten-checklist-idempotentie]
status: practice
source: Ubuntu Server documentatie, firewall (hoofd-URL, niet live gecontroleerd) | https://ubuntu.com/server/docs | official | niet live gecontroleerd
source: ufw manpage (hoofd-URL, niet live gecontroleerd) | https://manpages.ubuntu.com/ | official | niet live gecontroleerd
---
## Doel

Meerdere servers moeten dezelfde firewallregels krijgen. Een script leest een lijst regels uit een bestand en past ze toe, zonder dubbelen en zonder jezelf buiten te sluiten.

## Wanneer gebruik je dit?

- Je beheert een handvol servers met dezelfde basisregels (SSH, HTTP, HTTPS).
- Je wilt de regels in versiebeheer houden en reproduceerbaar uitrollen.

## Regelbestand

Een bestand `ufw-regels.txt` met een regel per ufw-argumentreeks. Regels beginnend met `#` zijn commentaar.

```text
# poort/protocol van waar
allow from 192.0.2.0/24 to any port 22 proto tcp
allow 80/tcp
allow 443/tcp
```

## Script

Het script laat ufw zelf dubbelingen negeren: een bestaande identieke regel levert de melding `Skipping adding existing rule` op. Het voegt als eerste de SSH-regel toe, zodat een later fout in het bestand je niet buitensluit.

```bash change admin
#!/usr/bin/env bash
set -euo pipefail
regels=${1:?gebruik: ufw-apply.sh <regelbestand>}

# 0. back-up van de huidige regels
mkdir -p /root/ufw-backup
cp -a /etc/ufw /root/ufw-backup/ufw.$(date +%Y%m%d%H%M%S)

# 1. eerst SSH toestaan, voor welke andere wijziging ook
ufw allow OpenSSH >/dev/null 2>&1 || ufw allow 22/tcp

# 2. regels uit bestand toepassen
while IFS= read -r regel; do
  [[ -z "$regel" || "$regel" =~ ^[[:space:]]*# ]] && continue
  echo "ufw $regel"
  # shellcheck disable=SC2086
  ufw $regel
done < "$regels"

# 3. inschakelen als dat nog niet zo is (--force: geen vraag)
ufw status | grep -q '^Status: active' || ufw --force enable

ufw status numbered
```

`ufw $regel` laat bewust woordsplitsing toe omdat elke regel meerdere argumenten is. Gebruik het alleen met een bestand dat je zelf beheert.

## Uitvoeren

Eerst op een testserver, met een tweede open SSH-sessie.

```bash change admin
sudo ./ufw-apply.sh ufw-regels.txt
```

## Controle van de resultaten

```bash safe admin
ufw status verbose
ufw status numbered
```

Verwachte uitvoer (voorbeeld):

```text output
Status: active

     To                         Action      From
     --                         ------      ----
[ 1] 22/tcp                     ALLOW IN    192.0.2.0/24
[ 2] 80/tcp                     ALLOW IN    Anywhere
```

## Veelvoorkomende fouten

- **Buitengesloten door `default deny`**: voor de SSH-regel bestaat, schakel je de firewall in. Het script zet SSH daarom als eerste.
- **`ERROR: Could not find a profile matching 'OpenSSH'`**: het profiel bestaat niet, het script valt terug op `22/tcp`.
- **Regel met bronnet breekt je eigen toegang**: staat SSH alleen voor `192.0.2.0/24` en jij verbindt vanaf een ander adres, dan sluit de regel je buiten.
- **IPv6 vergeten**: `ufw` past regels op IPv4 en IPv6 toe zolang `IPV6=yes` staat in `/etc/default/ufw`.

> [!GEVAAR] Een verkeerde firewallregel kan je op afstand buitensluiten. Test op een machine met console-toegang (hypervisor, KVM) en laat nooit een nieuw script direct los op productie via alleen SSH.

## Terugdraaien

Herstel de back-upmap alleen als je weet dat ufw uit staat en je toegang hebt. Veiliger: verwijder een regel gericht.

```bash change admin
ufw status numbered
ufw delete 2
```

`ufw delete <nummer>` vraagt om bevestiging. Nummers verschuiven na elke verwijdering, dus bekijk de lijst opnieuw.
---
id: bash-ssh-authorized-keys-audit-script
title: SSH-sleutelaudit-script: authorized_keys van alle gebruikers inventariseren
category: automatisering
subcategory: Bash voor Linux-beheer
description: Met een script per gebruiker de sleutels in authorized_keys tonen met vingerafdruk, type en commentaar en vergelijken met een lijst goedgekeurde sleutels, zodat vergeten of onbekende sleutels opvallen.
kind: script
platform: Linux, OpenSSH
difficulty: gevorderd
tech: [Bash, ssh-keygen, getent]
tags: [authorized_keys audit, ssh-keygen -lf, vingerafdruk, fingerprint, onbekende sleutel, sleutelbeheer, offboarding, allowlist sleutels, ssh key inventory, getent passwd, SHA256 fingerprint, key rotation]
wp: [B1-K1-W2, B1-K3-W1]
related: [linux-ssh-sleutels, linux-ssh-authorized-keys-rechten, linux-ops-user-offboarding-host-keys]
status: practice
source: OpenSSH manpages, ssh-keygen (hoofd-URL, niet live gecontroleerd) | https://www.openssh.com/manual.html | official | niet live gecontroleerd
---
## Doel

Na verloop van tijd staan er sleutels in `authorized_keys` waarvan niemand meer weet van wie ze zijn. Dit script maakt per gebruiker een lijst met vingerafdrukken en markeert sleutels die niet op de goedgekeurde lijst staan.

## Wanneer gebruik je dit?

- Bij een periodieke controle van toegang.
- Na het vertrek van een medewerker (zie ook het offboardingartikel).
- Voor je een server overdraagt of migreert.

## Werking

`ssh-keygen -l -f <bestand>` toont voor elke sleutel in een `authorized_keys`-bestand lengte, vingerafdruk (SHA256), commentaar en type. De goedgekeurde lijst bevat alleen vingerafdrukken.

Voorbeeld (waarden verzonnen):

```text output
256 SHA256:AbCdEfGhIjKlMnOpQrStUvWxYz0123456789abcdefg alice@laptop (ED25519)
```

## Script

```bash safe admin
#!/usr/bin/env bash
# ssh-key-audit.sh [goedgekeurd.txt]
# goedgekeurd.txt: een vingerafdruk (SHA256:...) per regel
set -u
ok=${1:-/etc/ssh/goedgekeurde-sleutels.txt}

while IFS=: read -r user _ uid _ _ home shell; do
  # alleen accounts met een gewone login: uid >= 1000 of root
  { [ "$uid" -ge 1000 ] || [ "$user" = root ]; } || continue
  f="$home/.ssh/authorized_keys"
  [ -r "$f" ] || continue
  ssh-keygen -l -f "$f" 2>/dev/null | while read -r bits fp comment type; do
    if [ -f "$ok" ] && grep -qxF "$fp" "$ok"; then status=OK; else status=ONBEKEND; fi
    printf '%-10s %-9s %s %s\n' "$user" "$status" "$fp" "$comment"
  done
done < <(getent passwd)
```

Het script leest alleen en wijzigt niets. Het leest bestanden van andere gebruikers en heeft dus root nodig.

## Uitvoeren

```bash safe admin
sudo ./ssh-key-audit.sh /etc/ssh/goedgekeurde-sleutels.txt | sort
```

Sleutels met status `ONBEKEND` verdienen onderzoek: vraag de gebruiker of eigenaar. Verwijder een sleutel pas na bevestiging, want je kunt een geautomatiseerde taak laten falen.

## Beperkingen

- Bevat een regel opties (`command="..."`, `from="..."`), dan toont `ssh-keygen -l` de vingerafdruk maar niet de opties. Kijk in het bestand zelf voor beperkingen.
- Regels met onbekend of beschadigd formaat geven een foutmelding op stderr; het script onderdrukt die met `2>/dev/null`. Verwijder de onderdrukking tijdens een grondige controle.
- Sleutels in een centrale map (`AuthorizedKeysFile` in `sshd_config`, of sleutels via `AuthorizedKeysCommand`) worden niet gevonden. Controleer `sshd -T | grep -i authorizedkeys`.

## Veelvoorkomende fouten

- **`Permission denied`**: draai met sudo.
- **Alles onbekend**: de goedgekeurde lijst heeft een ander formaat (bijvoorbeeld MD5). Gebruik dezelfde SHA256-notatie.
- **Systeemaccounts overgeslagen**: het uid-filter is bewust; pas het aan voor servicegebruikers die via SSH inloggen.

## Controle achteraf

Vergelijk de uitvoer met `getent passwd` en met de actieve sessies (`last -a | head`). Account zonder bijbehorende persoon of ticket is een kandidaat voor opschoning.

> [!INFO] Bewaar de uitvoer als bewijs voor een audit, maar verwerk geen privésleutels: de vingerafdrukken zijn openbaar, privésleutels nooit.
---
id: apt-update-rapport-script-beveiligingsupdates-reboot
title: apt-updaterapport per server: openstaande updates, beveiliging en herstart nodig
category: automatisering
subcategory: Bash voor Linux-beheer
description: Een leesscript dat zonder iets te installeren meldt hoeveel updates openstaan, hoeveel daarvan beveiligingsupdates zijn en of een herstart nodig is, handig als wekelijks rapport.
kind: script
platform: Debian/Ubuntu, apt
difficulty: gemiddeld
tech: [Bash, apt, apt-get]
tags: [apt update rapport, apt list --upgradable, reboot-required, beveiligingsupdates, patchstatus, apt-get -s upgrade, update overzicht, patch management klein, needrestart, /var/run/reboot-required, updaterapport, openstaande updates]
wp: [B1-K1-W2, B1-K3-W1]
related: [linux-apt-pakketbeheer, linux-unattended-upgrades-beveiligingsupdates, linux-apt-unattended-upgrades-log, linux-cron-crontab]
status: practice
source: Debian apt documentatie (hoofd-URL, niet live gecontroleerd) | https://wiki.debian.org/Apt | official | niet live gecontroleerd
source: Ubuntu Server documentatie (hoofd-URL, niet live gecontroleerd) | https://ubuntu.com/server/docs | official | niet live gecontroleerd
---
## Doel

Een rapport dat per server toont: hoeveel pakketten een update hebben, welke daarvan uit het beveiligingskanaal komen en of een herstart nodig is. Het script installeert niets.

## Wanneer gebruik je dit?

- Je wilt wekelijks zien welke servers achterlopen.
- Je plant een onderhoudsvenster en wilt weten of een herstart nodig is.
- Je wilt het resultaat mailen of in een ticket plakken.

## Onderdelen

1. **Lijsten verversen** met `apt-get update` (wijzigt de pakketlijsten, niet de software; vraagt root).
2. **Openstaande updates tellen** met `apt list --upgradable`.
3. **Beveiligingsupdates** herkennen aan het kanaal in de herkomst.
4. **Herstart nodig** op basis van `/var/run/reboot-required`.

```bash change admin
apt-get update -qq
```

```bash safe
apt list --upgradable 2>/dev/null | tail -n +2 | wc -l
```

`apt list` waarschuwt dat de CLI nog niet stabiel is voor scripts. De eerste regel is de kop `Listing...`; `tail -n +2` slaat hem over. Voor strikt scriptgedrag werkt een simulatie robuuster:

```bash safe
apt-get -s upgrade | grep -c '^Inst '
```

`-s` simuleert: er wordt niets geinstalleerd. Elke regel `Inst <pakket> ...` is een geplande upgrade.

## Beveiligingsupdates tellen

Op Ubuntu bevat de simulatieregel de pocket, bijvoorbeeld `jammy-security`. Op Debian heet het bijvoorbeeld `bookworm-security`.

```bash safe
apt-get -s upgrade | grep '^Inst ' | grep -ci 'security'
```

Dit is een benadering op basis van tekst; controleer de uitvoer van `apt-get -s upgrade` op jouw systeem.

## Herstart nodig?

Pakketten als de kernel of libc zetten bij installatie het bestand `/var/run/reboot-required`.

```bash safe
[ -f /var/run/reboot-required ] && cat /var/run/reboot-required || echo "geen herstart gevraagd"
[ -f /var/run/reboot-required.pkgs ] && cat /var/run/reboot-required.pkgs
```

## Complete rapportregel

```bash change admin
#!/usr/bin/env bash
apt-get update -qq
nieuw=$(apt-get -s upgrade | grep -c '^Inst ')
sec=$(apt-get -s upgrade | grep '^Inst ' | grep -ci 'security')
reboot=nee; [ -f /var/run/reboot-required ] && reboot=ja
echo "$(hostname) updates=$nieuw beveiliging=$sec herstart=$reboot"
```

Verwachte uitvoer (voorbeeld):

```text output
web01 updates=12 beveiliging=3 herstart=ja
```

Verzamel de regels van meerdere servers via SSH (`ssh server 'sudo /usr/local/sbin/updaterapport.sh'`) of laat elke server het rapport naar een gedeelde map schrijven.

## Veelvoorkomende fouten

- **`Could not get lock /var/lib/apt/lists/lock`**: een ander apt-proces draait (bijvoorbeeld unattended-upgrades). Wacht of controleer met `pgrep -a apt`.
- **Verouderde lijsten**: zonder `apt-get update` rapporteert het script niets nieuws.
- **Beveiligingsteller te laag**: een pakket kan zowel in security als updates zitten; de tekstmatch telt alleen regels met `security`.

## Controle achteraf

Controleer de som: het aantal regels van `apt list --upgradable` (min. kopregel) moet in dezelfde orde van grootte liggen als het gerapporteerde aantal. Verschillen komen door pakketten die vastgehouden worden (`apt-mark showhold`).

> [!INFO] Dit script rapporteert alleen. Installeren doe je bewust met `apt-get upgrade` of automatisch met unattended-upgrades (zie Related).
---
id: cron-valkuilen-procentteken-dom-dow-cron-d-run-parts
title: Cronvalkuilen: procenttekens, dag-van-de-maand/week, cron.d-formaat en run-parts-namen
category: automatisering
subcategory: Bash voor Linux-beheer
description: De klassieke redenen waarom een cronjob niet draait of verkeerd draait: % in het commando, nieuwe regel aan het einde, DOM en DOW samen, extra gebruikerskolom in cron.d en bestandsnamen in cron.daily.
kind: troubleshooting
platform: Linux, Vixie-cron/cronie (Debian, Ubuntu, RHEL)
difficulty: gemiddeld
tech: [cron, crontab, run-parts]
tags: [cron valkuilen, cron werkt niet, procentteken crontab, escape %, cron.d gebruiker, run-parts bestandsnaam, cron.daily, dom dow, laatste regel newline, crontab -l, syslog cron, MAILTO, cron troubleshooting, cronjob draait niet]
wp: [B1-K1-W2, P2-K1-W2]
related: [linux-cron-crontab, linux-cron-omgeving-pad-diagnose, linux-cron-output-mail-delivery, cron-versus-systemd-timer]
status: practice
source: crontab(5) manpage (hoofd-URL, niet live gecontroleerd) | https://man7.org/linux/man-pages/ | official | niet live gecontroleerd
source: Debian cron documentatie (hoofd-URL, niet live gecontroleerd) | https://wiki.debian.org/cron | official | niet live gecontroleerd
---
## Doel

De bestaande artikelen behandelen een afwijkende omgeving (PATH) en mailafhandeling. Dit artikel behandelt de **syntaxisvalkuilen** die ervoor zorgen dat een cronjob stil niets doet of op het verkeerde moment draait.

## Wanneer gebruik je dit?

- De regel staat in crontab, maar er gebeurt niets.
- Het script werkt handmatig, maar in cron niet.
- Een taak draait vaker dan bedoeld.

## 1. Het procentteken

In een crontab-regel betekent `%` een nieuwe regel; alles na de eerste `%` gaat als standaardinvoer naar het commando. Een `date +%F` breekt dus.

Fout:

```text
0 2 * * * tar czf /backup/db-$(date +%F).tar.gz /var/lib/db
```

Goed: escape de procenttekens met een backslash.

```text
0 2 * * * tar czf /backup/db-$(date +\%F).tar.gz /var/lib/db
```

Nog beter: stop de logica in een script en roep alleen het script aan.

## 2. Nieuwe regel aan het einde

Een crontab-bestand moet eindigen met een newline. Mist die bij de laatste regel, dan negeert sommige cron-implementaties die regel. `crontab -e` zorgt hier normaal voor; handmatig bewerkte bestanden niet.

## 3. Dag van de maand en dag van de week samen

Zijn beide velden ingevuld (geen `*`), dan draait de taak als **een van beide** klopt, niet allebei. `0 3 1 * 1` draait op de eerste van de maand en op elke maandag. Wil je "eerste maandag", dan zet je de controle in het script:

```text
0 3 * * 1 [ "$(date +\%d)" -le 7 ] && /usr/local/sbin/maandrapport.sh
```

## 4. Extra gebruikerskolom in /etc/cron.d en /etc/crontab

Bestanden in `/etc/cron.d/` en `/etc/crontab` hebben een zesde veld met de gebruiker; in een gewone `crontab -e` van een gebruiker niet.

```text
# /etc/cron.d/mijntaak
*/5 * * * * root /usr/local/sbin/taak.sh
```

Staat de gebruikersnaam er niet in, dan leest cron het eerste woord van het commando als gebruikersnaam en faalt de regel. Bestanden in `cron.d` moeten bovendien eigendom van root zijn en mogen niet door anderen beschrijfbaar zijn.

## 5. Bestandsnamen in cron.daily, cron.hourly en cron.weekly

Debian-systemen voeren die mappen uit met `run-parts`, dat bestanden met een **punt** in de naam overslaat (zoals `backup.sh`). Het bestand moet uitvoerbaar zijn.

```bash change admin
cp backup.sh /etc/cron.daily/backup
chmod 0755 /etc/cron.daily/backup
```

Test welke scripts `run-parts` zou starten, zonder ze uit te voeren:

```bash safe
run-parts --test /etc/cron.daily
```

## Controle: draait het wel?

```bash safe
crontab -l
grep CRON /var/log/syslog | tail -20
journalctl -u cron --since "1 hour ago" --no-pager
```

(De eenheid heet `cron` op Debian/Ubuntu en `crond` op RHEL.)

## Veelvoorkomende fouten

- **Alleen `$PATH` anders**: zie het artikel over de cronomgeving.
- **Output verdwijnt**: zonder lokale mail gaat uitvoer verloren; zet `>> /var/log/taak.log 2>&1` achter het commando.
- **Tijdzone van de server**: cron draait op de lokale tijd van de server, tenzij je `CRON_TZ` gebruikt (ondersteuning verschilt per implementatie).
- **Zomertijd**: taken om 02:30 kunnen bij de wissel overgeslagen of dubbel gestart worden. Plan op andere tijden.

## Controle achteraf

Zet tijdelijk een testregel `* * * * * date >> /tmp/crontest.txt` en controleer na twee minuten dat er regels bijkomen. Verwijder de regel daarna.
---
id: python-sqlite3-scriptdata-bijhouden
title: Python en SQLite: scriptdata bijhouden met de sqlite3-module
category: automatisering
subcategory: Python voor Linux-beheer
description: Een SQLite-database gebruiken om status, historie of gezien-lijsten van een beheerscript bij te houden, met parametrische queries, transacties en een primaire sleutel tegen dubbelen.
kind: reference
platform: Python 3, Linux
difficulty: gemiddeld
tech: [Python, SQLite, sqlite3]
tags: [python sqlite3, sqlite scriptstatus, parametrische query, placeholder ?, transactie, commit, INSERT OR IGNORE, UNIQUE, gezien lijst, historie bijhouden, context manager, row_factory, state opslaan script]
wp: [B1-K1-W2, P2-K1-W2]
related: [sqlite-basis-cli-beheer, sqlite-online-backup-herstel, python-systeembeheer]
status: official
source: Python documentatie, sqlite3 | https://docs.python.org/3/library/sqlite3.html | official | niet live gecontroleerd
---
## Doel

Een beheerscript moet vaak iets onthouden: welke tickets al gemeld zijn, wat de vorige meetwaarde was, welke certificaten al een waarschuwing kregen. Een tekstbestand wordt snel rommelig; SQLite is een bestand, heeft geen server en zit in de standaardbibliotheek van Python.

## Wanneer gebruik je dit?

- Je wilt dubbele meldingen voorkomen ("al verzonden").
- Je wilt meetwaarden bewaren om trends of een verschil te berekenen.
- Je wilt een kleine tabel doorzoeken zonder CSV-gepruts.

## Basis: tabel, invoegen, lezen

```python change
import sqlite3

conn = sqlite3.connect("/var/lib/mijnscript/state.db")
conn.row_factory = sqlite3.Row          # kolommen op naam benaderen

conn.execute("""
CREATE TABLE IF NOT EXISTS meldingen (
    sleutel   TEXT PRIMARY KEY,         -- uniek per melding
    eerst_gezien TEXT NOT NULL,
    laatst_gezien TEXT NOT NULL
)""")
conn.commit()
```

## Parametrische queries, nooit string-opbouw

Gebruik `?` als placeholder en geef de waarden apart mee. Plak nooit waarden in de SQL-tekst; dat opent de weg naar SQL-injectie en kapotte quotes.

```python change
from datetime import datetime, timezone

def nu():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")

def markeer(conn, sleutel):
    """True als sleutel nieuw is, False als al eerder gezien."""
    cur = conn.execute(
        "INSERT OR IGNORE INTO meldingen (sleutel, eerst_gezien, laatst_gezien) VALUES (?, ?, ?)",
        (sleutel, nu(), nu()),
    )
    if cur.rowcount == 0:
        conn.execute("UPDATE meldingen SET laatst_gezien = ? WHERE sleutel = ?", (nu(), sleutel))
    conn.commit()
    return cur.rowcount == 1
```

`INSERT OR IGNORE` slaat de rij over als de primaire sleutel al bestaat; `rowcount` is dan 0.

## Gebruik in een script

```python safe
if markeer(conn, "cert-verloopt:web01.example.test"):
    print("nieuw: melding versturen")
else:
    print("al gemeld: overslaan")
```

## Context manager voor transacties

`with conn:` commit bij succes en doet rollback bij een uitzondering. Het sluit de verbinding **niet**.

```python change
with conn:
    conn.execute("DELETE FROM meldingen WHERE laatst_gezien < ?", ("2026-01-01T00:00:00+00:00",))
conn.close()
```

## Gelijktijdige toegang

Twee processen die tegelijk schrijven kunnen `database is locked` geven. Geef de verbinding een timeout:

```python safe
conn = sqlite3.connect("/var/lib/mijnscript/state.db", timeout=10)
```

Voor scripts die door cron overlappend draaien: voorkom dubbel draaien met een lock (zie het flock-artikel in de Bash-reeks).

## Back-up

Kopieer een SQLite-bestand niet midden in een schrijfactie. Gebruik de online back-upmethode uit het artikel over SQLite-back-up (in Related).

## Veelvoorkomende fouten

- **`sqlite3.OperationalError: unable to open database file`**: de map bestaat niet of je hebt geen schrijfrechten.
- **`database is locked`**: een ander proces schrijft; verhoog `timeout` of voorkom parallelle runs.
- **Vergeten `commit()`**: zonder commit gaan wijzigingen verloren.
- **String-opbouw met f-strings**: onveilig; gebruik placeholders. Tabel- of kolomnamen kunnen niet via placeholders, controleer ze tegen een vaste lijst.
- **Tijd als tekst**: sla tijd op als ISO 8601 (UTC); dat sorteert correct als tekst.

## Controle achteraf

Open het bestand met de CLI (zie het SQLite-basisartikel):

```bash safe
sqlite3 /var/lib/mijnscript/state.db "SELECT sleutel, eerst_gezien FROM meldingen ORDER BY eerst_gezien DESC LIMIT 10;"
```
---
id: python-shlex-subprocess-commando-injectie-voorkomen
title: Commando-injectie voorkomen in Python: lijst-argumenten, shlex.quote en shlex.split
category: automatisering
subcategory: Python voor Linux-beheer
description: Waarom shell=True met gebruikersinvoer gevaarlijk is, hoe je commando's als lijst doorgeeft, wanneer shlex.quote of shlex.split nodig is en hoe je de invoer vooraf valideert.
kind: concept
platform: Python 3, Linux
difficulty: gemiddeld
tech: [Python, subprocess, shlex]
tags: [commando-injectie, shell=True, shlex.quote, shlex.split, subprocess lijst argumenten, command injection, input validatie, ssh commando bouwen, veilig aanroepen, shell metacharacters, allowlist, os.system]
wp: [B1-K1-W2, P2-K1-W2, P2-K2-W1]
related: [python-subprocess-timeout-exitstatus, script-injectie-en-geheimen-reviewchecklist, python-systeembeheer]
status: official
source: Python documentatie, shlex | https://docs.python.org/3/library/shlex.html | official | niet live gecontroleerd
source: Python documentatie, subprocess (beveiligingsoverwegingen) | https://docs.python.org/3/library/subprocess.html | official | niet live gecontroleerd
---
## Doel

Gebruik je invoer van buiten (een CSV, een ticket, een formulier, een bestandsnaam) in een shell-commando, dan kan die invoer extra commando's bevatten. Dit artikel laat zien hoe je dat in Python voorkomt.

## Wanneer gebruik je dit?

- Je roept externe programma's aan met waarden die niet van jezelf zijn.
- Je bouwt een commando voor SSH of `sudo`.
- Je reviewt een script dat `shell=True` of `os.system` gebruikt.

## Het probleem

```python danger
import subprocess
naam = "alice; rm -rf /tmp/data"       # uit een CSV
subprocess.run(f"id {naam}", shell=True)
```

Met `shell=True` interpreteert de shell `;`, `&&`, `$()` en backticks. Het tweede commando draait.

> [!GEVAAR] Het voorbeeld hierboven toont het kwaad; voer het niet uit. Het verwijdert bestanden zodra `naam` zo wordt aangeleverd.

## Oplossing 1: lijst en geen shell (voorkeur)

Geef het programma en elk argument als apart element. Er is geen shell, dus geen speciale tekens.

```python safe
import subprocess
naam = "alice; rm -rf /tmp/data"
r = subprocess.run(["id", naam], capture_output=True, text=True)
print(r.returncode, r.stderr.strip())
```

`id` krijgt een gebruikersnaam met spaties en puntkomma's als een enkel argument en antwoordt dat de gebruiker niet bestaat; er wordt niets uitgevoerd.

## Oplossing 2: shlex.quote als een shell onvermijdelijk is

Soms gaat het commando door een shell, bijvoorbeeld bij `ssh host "commando"`; de remote kant start een shell. Dan maak je elke losse waarde veilig:

```python safe
import shlex, subprocess
pad = "/var/log/my app/it's.log"
remote_cmd = f"tail -n 20 {shlex.quote(pad)}"
subprocess.run(["ssh", "web01", remote_cmd], check=False)
```

`shlex.quote` plaatst de waarde tussen aanhalingstekens zodat ze als een enkel woord wordt gelezen. Quote elke waarde, niet het hele commando.

## Oplossing 3: shlex.split voor een commandotekst

Heb je een commando als tekst (bijvoorbeeld uit een configbestand), splits het dan met dezelfde regels als de shell, maar zonder de shell aan te roepen:

```python safe
import shlex, subprocess
cmd = 'grep -c "error message" /var/log/syslog'
args = shlex.split(cmd)
print(args)       # ['grep', '-c', 'error message', '/var/log/syslog']
subprocess.run(args)
```

`shlex.split` is voor tekst die jij vertrouwt. Het maakt onbetrouwbare invoer niet veilig: het commando zelf kan nog steeds gevaarlijk zijn.

## Valideer ook de invoer (allowlist)

Een veilige aanroep lost niet alles op: een kwaadwillende waarde kan als optie worden gelezen (bijvoorbeeld een bestandsnaam `-rf`). Valideer met een patroon:

```python safe
import re
if not re.fullmatch(r"[a-z][a-z0-9_-]{0,31}", naam):
    raise ValueError(f"ongeldige gebruikersnaam: {naam!r}")
```

Gebruik bij bestandsnamen het scheidingsteken `--` als het programma dat ondersteunt: `["rm", "--", bestand]`.

## Veelvoorkomende fouten

- **`os.system(f"...")`**: zelfde risico als `shell=True`.
- **Pipes of omleidingen in een lijst**: `["ls", "|", "wc"]` werkt niet; gebruik twee `subprocess.run`-aanroepen of `stdout=PIPE` en `stdin=`.
- **`shlex.quote` op Windows**: de regels zijn voor POSIX-shells. Voor Windows gebruik je lijstargumenten.
- **Dubbel quoten**: waarde zowel met `shlex.quote` als in extra aanhalingstekens zetten geeft letterlijke quotes in de waarde.

## Controle achteraf

Test met opzettelijk lastige waarden zoals `a b`, `a;b`, `$(id)` en `'quote`. Het resultaat moet een nette foutmelding zijn, nooit een uitgevoerd tweede commando. Zie ook de reviewchecklist voor scripts (Related).
---
id: python-log-analyse-re-counter-auth-access
title: Logbestanden analyseren in Python met re en collections.Counter
category: automatisering
subcategory: Python voor Linux-beheer
description: Een Python-script dat een auth.log of access.log regel voor regel leest, met een regex velden eruit haalt en met Counter de top-IP's en statuscodes telt, geschikt voor grote bestanden.
kind: script
platform: Python 3, Linux
difficulty: gemiddeld
tech: [Python, re, collections]
tags: [python log analyse, collections.Counter, re.compile, regex groepen, most_common, grote bestanden streamen, gzip.open, auth.log python, access.log python, top ip, statuscodes tellen, named groups]
wp: [B1-K1-W2, P2-K1-W2]
related: [auth-log-sudo-en-succesvolle-logins-recepten, accesslog-statistiek-recepten-awk-nginx-apache, regex-powershell-bash-praktijk, python-systeembeheer]
status: official
source: Python documentatie, collections.Counter | https://docs.python.org/3/library/collections.html | official | niet live gecontroleerd
source: Python documentatie, re | https://docs.python.org/3/library/re.html | official | niet live gecontroleerd
---
## Doel

Waar awk volstaat voor een snelle telling, wordt Python handiger zodra je logica wilt hergebruiken, bestanden uit meerdere formaten wilt lezen of de uitkomst als JSON of CSV wilt doorgeven.

## Wanneer gebruik je dit?

- Je analyse bestaat uit meerdere stappen (parsen, filteren, groeperen, rapporteren).
- Je wilt dezelfde parser testen met pytest.
- Je leest geroteerde, gecomprimeerde logs.

## Script: access.log (combined-formaat)

```python safe
#!/usr/bin/env python3
import gzip, re, sys
from collections import Counter
from pathlib import Path

REGEL = re.compile(
    r'^(?P<ip>\S+) \S+ \S+ \[(?P<tijd>[^\]]+)\] '
    r'"(?P<methode>\S+) (?P<pad>\S+) [^"]*" (?P<status>\d{3}) (?P<bytes>\d+|-)'
)

def open_log(pad: Path):
    """Open gewone of .gz-logs als tekst, regel voor regel."""
    if pad.suffix == ".gz":
        return gzip.open(pad, "rt", encoding="utf-8", errors="replace")
    return open(pad, "rt", encoding="utf-8", errors="replace")

def analyseer(paden):
    ips, status, paden_telling, slecht = Counter(), Counter(), Counter(), 0
    for p in paden:
        with open_log(Path(p)) as f:
            for regel in f:                  # streamt: geen hele bestand in geheugen
                m = REGEL.match(regel)
                if not m:
                    slecht += 1
                    continue
                ips[m["ip"]] += 1
                status[m["status"]] += 1
                paden_telling[m["pad"]] += 1
    return ips, status, paden_telling, slecht

if __name__ == "__main__":
    ips, status, paden_t, slecht = analyseer(sys.argv[1:])
    print("Top 5 IP's:", ips.most_common(5))
    print("Statuscodes:", dict(status))
    print("Top 5 paden:", paden_t.most_common(5))
    print("Niet herkende regels:", slecht)
```

Aanroepen met een of meer bestanden:

```bash safe
python3 loganalyse.py /var/log/nginx/access.log /var/log/nginx/access.log.2.gz
```

Voorbeelduitvoer (waarden verzonnen):

```text output
Top 5 IP's: [('192.0.2.55', 412), ('198.51.100.7', 120)]
Statuscodes: {'200': 981, '404': 33, '500': 2}
Top 5 paden: [('/', 300), ('/login', 120)]
Niet herkende regels: 0
```

## Variant: auth.log

Een geslaagde of mislukte SSH-regel pak je met een benoemde groep:

```python safe
import re
SSH = re.compile(r"sshd\[\d+\]: (?P<resultaat>Accepted|Failed) (?P<methode>\S+) for (?:invalid user )?(?P<user>\S+) from (?P<ip>\S+)")
```

Controleer deze regex tegen jouw logformaat; berichten verschillen licht per OpenSSH-versie.

## Waarom Counter

`Counter` is een dict die ontbrekende sleutels als 0 telt. `most_common(n)` geeft de top-n als lijst van paren. Opgeteld uit meerdere bestanden werkt `a + b`.

## Veelvoorkomende fouten

- **Alle regels "niet herkend"**: het logformaat wijkt af. Print een niet-passende regel en pas de regex aan.
- **`UnicodeDecodeError`**: gebruik `errors="replace"` zoals hierboven, logs bevatten soms ongeldige bytes.
- **Geheugen vol**: lees nooit met `f.read()` of `readlines()` voor grote logs; itereer over `f`.
- **Dure regex per regel**: compileer eenmalig met `re.compile` buiten de lus.

## Controle achteraf

Controleer de som: `sum(status.values()) + slecht` moet gelijk zijn aan het aantal regels, te vergelijken met `wc -l` (of `zcat -f ... | wc -l` bij gz).

> [!INFO] IP-adressen zijn persoonsgegevens. Deel resultaten niet buiten het team zonder reden.
---
id: python-threadpoolexecutor-parallelle-checks-beheer
title: Parallelle checks in Python met ThreadPoolExecutor (poorten, URLs, hosts)
category: automatisering
subcategory: Python voor Linux-beheer
description: Veel I/O-gebonden controles tegelijk uitvoeren met concurrent.futures.ThreadPoolExecutor, met begrensde threads, time-outs per check en een nette verzameling van resultaten en fouten.
kind: reference
platform: Python 3, Linux
difficulty: gevorderd
tech: [Python, concurrent.futures, socket]
tags: [ThreadPoolExecutor, concurrent.futures, parallelle checks, as_completed, max_workers, poort controleren, socket connect, time-out, I/O-gebonden, monitoring script, threadpool, host check parallel, future.result]
wp: [B1-K1-W2, P2-K1-W2]
related: [bash-xargs-parallel-batchverwerking, python-http-retries-timeouts, powershell-parallel-throttlelimiet, python-systeembeheerscript-argparse-logging-psutil]
status: official
source: Python documentatie, concurrent.futures | https://docs.python.org/3/library/concurrent.futures.html | official | niet live gecontroleerd
source: Python documentatie, socket | https://docs.python.org/3/library/socket.html | official | niet live gecontroleerd
---
## Doel

Honderd hosts na elkaar controleren met een time-out van 3 seconden duurt bij een slechte dag vijf minuten. Parallel duurt het een paar seconden. Voor wachten op netwerk (I/O) werken threads prima in Python.

## Wanneer gebruik je dit?

- Je controleert een lijst servers, poorten of URL's.
- Elke controle bestaat vooral uit wachten op het netwerk.
- Je wilt het aantal gelijktijdige verbindingen begrenzen.

> [!INFO] Threads versnellen geen rekenwerk (de GIL in standaard CPython). Voor CPU-zwaar werk gebruik je `ProcessPoolExecutor`.

## Voorbeeld: TCP-poort op meerdere hosts

```python safe
#!/usr/bin/env python3
import socket
from concurrent.futures import ThreadPoolExecutor, as_completed

DOELEN = [("web01.example.test", 443), ("db01.example.test", 5432), ("mail.example.test", 25)]

def check(host: str, poort: int, timeout: float = 3.0) -> tuple[str, int, bool, str]:
    try:
        with socket.create_connection((host, poort), timeout=timeout):
            return host, poort, True, "open"
    except OSError as e:                       # time-out, geweigerd, DNS-fout
        return host, poort, False, f"{type(e).__name__}: {e}"

def main() -> int:
    mislukt = 0
    with ThreadPoolExecutor(max_workers=20) as pool:
        futures = [pool.submit(check, h, p) for h, p in DOELEN]
        for f in as_completed(futures):
            host, poort, ok, info = f.result()
            print(f"{'OK  ' if ok else 'FAIL'} {host}:{poort} {info}")
            mislukt += 0 if ok else 1
    return 1 if mislukt else 0

if __name__ == "__main__":
    raise SystemExit(main())
```

`socket.create_connection` doet DNS-opzoeking en verbinden in een stap en past de time-out toe op het verbinden. `as_completed` geeft resultaten zodra ze klaar zijn, niet in invoerreeks.

## Resultaten in de oorspronkelijke volgorde

`pool.map` behoudt de volgorde van de invoer:

```python safe
with ThreadPoolExecutor(max_workers=20) as pool:
    for (host, poort), res in zip(DOELEN, pool.map(lambda t: check(*t), DOELEN)):
        print(host, poort, res[2])
```

## Hoeveel threads?

| Situatie | Advies |
|---|---|
| Interne hosts, snelle antwoorden | 20 tot 50 |
| Externe API met rate limit | 2 tot 5, en respecteer de limiet |
| Beperkte firewall of IDS op de doelen | laag houden, en overleg eerst |

Er is geen magisch getal; meet. Te veel threads kan de doelserver of de eigen firewall belasten.

## Veelvoorkomende fouten

- **Uitzondering verdwijnt**: een fout in `check` verschijnt pas bij `f.result()`. Vang uitzonderingen in de functie op of roep `result()` aan en handel ze af.
- **Geen time-out**: zonder `timeout` blijft een check minuten hangen en de hele run mee.
- **Gedeelde lijst of teller zonder lock**: appenden aan een lijst is in CPython veilig, `teller += 1` niet. Verzamel resultaten via de return-waarde zoals hierboven.
- **Scannen van andermans netwerk**: poortcontrole op systemen die niet van jou zijn kan verboden of als aanval worden gezien.

## Controle achteraf

Vergelijk met een enkelvoudige controle: `nc -zv web01.example.test 443` (indien beschikbaar) moet hetzelfde antwoord geven. Meet de totale looptijd met `time python3 check.py`.
---
id: python-argparse-subcommandos-beheertool-exitcodes
title: Een beheertool met argparse-subcommando's, --dry-run en vaste exitcodes
category: automatisering
subcategory: Python voor Linux-beheer
description: Een Python-beheerscript structureren als tool met subcommando's (zoals check en report), een --dry-run en --verbose, en documenteerbare exitcodes die cron en monitoring kunnen lezen.
kind: reference
platform: Python 3, Linux
difficulty: gemiddeld
tech: [Python, argparse]
tags: [argparse, subparsers, subcommando, add_subparsers, dry-run, verbose, exitcode, sys.exit, set_defaults, main functie, beheertool, CLI ontwerpen, help tekst, mutually exclusive]
wp: [B1-K1-W2, P2-K1-W2]
related: [python-systeembeheerscript-argparse-logging-psutil, exitcodes-foutafhandeling, python-pytest-beheerscripts-testen, python-logging-rotatie-en-redactie]
status: official
source: Python documentatie, argparse | https://docs.python.org/3/library/argparse.html | official | niet live gecontroleerd
---
## Doel

Naarmate een script groeit, wil je meer acties (`check`, `report`, `cleanup`) met eigen opties. Subcommando's, zoals bij `git commit` en `git status`, houden dat overzichtelijk. Het bestaande artikel over argparse, logging en psutil behandelt de basis; dit artikel gaat over de structuur van een tool.

## Wanneer gebruik je dit?

- Eén script heeft meerdere taken.
- Anderen (collega's, cron) moeten het script betrouwbaar kunnen aanroepen.
- Je wilt `--dry-run` en vaste exitcodes.

## Voorbeeld

```python safe
#!/usr/bin/env python3
"""srvtool - kleine beheertool.
Exitcodes: 0 OK, 1 bevindingen, 2 gebruiksfout (argparse), 3 interne fout."""
import argparse, logging, sys

log = logging.getLogger("srvtool")

def cmd_check(args) -> int:
    log.info("controle van %s", ", ".join(args.hosts))
    problemen = [h for h in args.hosts if h.startswith("bad")]   # demo
    for h in problemen:
        print(f"PROBLEEM: {h}")
    return 1 if problemen else 0

def cmd_cleanup(args) -> int:
    actie = "zou verwijderen" if args.dry_run else "verwijder"
    print(f"{actie}: bestanden ouder dan {args.dagen} dagen in {args.pad}")
    # echte verwijdering hier, alleen als niet args.dry_run
    return 0

def bouw_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(prog="srvtool", description="Beheerhulpmiddel")
    p.add_argument("-v", "--verbose", action="store_true", help="meer logging")
    sub = p.add_subparsers(dest="commando", required=True)

    c = sub.add_parser("check", help="hosts controleren")
    c.add_argument("hosts", nargs="+", help="een of meer hostnamen")
    c.set_defaults(func=cmd_check)

    u = sub.add_parser("cleanup", help="oude bestanden opruimen")
    u.add_argument("pad")
    u.add_argument("--dagen", type=int, default=30)
    u.add_argument("--dry-run", action="store_true", help="alleen tonen, niets wijzigen")
    u.set_defaults(func=cmd_cleanup)
    return p

def main(argv=None) -> int:
    args = bouw_parser().parse_args(argv)
    logging.basicConfig(level=logging.DEBUG if args.verbose else logging.INFO,
                        format="%(asctime)s %(levelname)s %(message)s")
    try:
        return args.func(args)
    except Exception:
        log.exception("onverwachte fout")
        return 3

if __name__ == "__main__":
    sys.exit(main())
```

`required=True` op `add_subparsers` zorgt dat een aanroep zonder subcommando een gebruiksfout geeft (exitcode 2, standaard van argparse). `set_defaults(func=...)` koppelt het commando aan de functie.

## Aanroepen

```bash safe
python3 srvtool.py --help
python3 srvtool.py check web01 bad02
python3 srvtool.py cleanup /var/backups/app --dagen 14 --dry-run
echo "exit=$?"
```

Voorbeelduitvoer van de laatste regel (waarden verzonnen):

```text output
zou verwijderen: bestanden ouder dan 14 dagen in /var/backups/app
exit=0
```

## Ontwerpadvies

- **`--dry-run` is de standaard voor destructieve commando's**, of eis `--yes` voor uitvoeren. Een script dat standaard verwijdert is gevaarlijk.
- **Houd `main(argv)` testbaar**: geef `argv` als parameter zodat pytest `main(["check", "web01"])` kan aanroepen.
- **Stdout voor resultaat, logging naar stderr**: handig bij pipes en bij cron.
- **Documenteer de exitcodes** in de docstring of `--help`.

## Veelvoorkomende fouten

- **`sys.exit` in subfuncties**: moeilijk te testen; return een getal en laat `main` afsluiten.
- **Negatieve of grote exitcodes**: exitcodes zijn 0 tot 255; hogere waarden worden afgekapt.
- **`type=bool`** in argparse werkt niet zoals verwacht (elke niet-lege tekst is waar); gebruik `action="store_true"`.

## Controle achteraf

`python3 srvtool.py` zonder argumenten moet exitcode 2 geven met een gebruiksmelding; `echo $?` toont het.
---
id: python-tls-certificaat-vervaldatum-checker-ssl-socket
title: TLS-certificaat-vervaldatum controleren met Python (ssl en socket)
category: automatisering
subcategory: Python voor Linux-beheer
description: Een Python-script dat voor een lijst hostnamen het servercertificaat ophaalt en het aantal resterende dagen berekent, met drempels en exitcode, zonder externe pakketten.
kind: script
platform: Python 3, Linux
difficulty: gemiddeld
tech: [Python, ssl, socket]
tags: [certificaat vervaldatum, ssl.getpeercert, notAfter, cert_time_to_seconds, tls expiry checker, certificaat monitoring, dagen resterend, SNI server_hostname, ssl.create_default_context, certificaat verlopen, python ssl]
wp: [B1-K1-W2, P2-K1-W2]
related: [linux-openssl-certificaat-expiratie, tls-certificaatverlenging-levenscyclus, linux-ops-certificate-expiry-register, python-threadpoolexecutor-parallelle-checks-beheer]
status: official
source: Python documentatie, ssl (getpeercert, cert_time_to_seconds) | https://docs.python.org/3/library/ssl.html | official | niet live gecontroleerd
---
## Doel

Verlopen certificaten zijn een klassieke, vermijdbare storing. Met de standaardbibliotheek van Python haal je het certificaat op en bereken je hoeveel dagen het nog geldig is. Het openssl-artikel doet hetzelfde met een commandoregelhulpmiddel; dit script is handiger voor een lijst hosts en voor integratie in monitoring.

## Wanneer gebruik je dit?

- Je beheert meerdere sites of interne diensten met eigen certificaten.
- Je wilt een dagelijkse controle met een melding bij minder dan 30 dagen.

## Script

```python safe
#!/usr/bin/env python3
import socket, ssl, sys, time

def dagen_resterend(host: str, poort: int = 443, timeout: float = 5.0) -> int:
    ctx = ssl.create_default_context()           # valideert keten en hostnaam
    with socket.create_connection((host, poort), timeout=timeout) as sock:
        with ctx.wrap_socket(sock, server_hostname=host) as tls:   # SNI
            cert = tls.getpeercert()
    eind = ssl.cert_time_to_seconds(cert["notAfter"])
    return int((eind - time.time()) // 86400)

def main(hosts, waarschuw=30, kritiek=7) -> int:
    status = 0
    for h in hosts:
        try:
            d = dagen_resterend(h)
        except ssl.SSLCertVerificationError as e:
            print(f"KRITIEK {h}: certificaat ongeldig ({e.verify_message})")
            status = 2
            continue
        except OSError as e:
            print(f"FOUT    {h}: {e}")
            status = max(status, 1)
            continue
        niveau = "KRITIEK" if d <= kritiek else "WAARSCHUWING" if d <= waarschuw else "OK"
        print(f"{niveau:12} {h}: nog {d} dagen")
        status = max(status, 2 if niveau == "KRITIEK" else 1 if niveau == "WAARSCHUWING" else 0)
    return status

if __name__ == "__main__":
    sys.exit(main(sys.argv[1:] or ["www.example.test"]))
```

Het script leest alleen en wijzigt niets op de doelhost. Het opent per host een korte TLS-verbinding.

## Uitvoeren

```bash safe
python3 certcheck.py www.example.test mail.example.test
echo "exit=$?"
```

Voorbeelduitvoer (waarden verzonnen):

```text output
OK           www.example.test: nog 61 dagen
WAARSCHUWING mail.example.test: nog 12 dagen
exit=1
```

## Hoe het werkt

- `ssl.create_default_context()` controleert de keten en de hostnaam. Een verlopen of onbetrouwbaar certificaat leidt tot `SSLCertVerificationError` voor je een datum ziet; het script behandelt dat als kritiek.
- `getpeercert()` geeft een dict met onder meer `notAfter` als tekst zoals `Dec  2 10:00:00 2027 GMT`. `ssl.cert_time_to_seconds` zet die om naar epoch.
- `server_hostname` stuurt de SNI-naam mee; zonder dat krijg je bij gedeelde IP-adressen een ander certificaat.

## Zelfondertekende en interne certificaten

Een certificaat van een interne CA valideert niet tegen de standaardvertrouwensopslag. Geef dan het CA-bestand mee: `ssl.create_default_context(cafile="/etc/ssl/certs/intern-ca.pem")`. Zet **niet** `check_hostname=False` en `verify_mode=CERT_NONE` in een productiecontrole; dan lees je een certificaat dat je niet vertrouwt.

> [!LET OP] Wil je alleen de datum van een ongeldig certificaat lezen, dan is dat een bewuste uitzondering. Gebruik daarvoor `openssl s_client` of een aparte, duidelijk benoemde functie.

## Veelvoorkomende fouten

- **`socket.gaierror`**: de naam bestaat niet in DNS.
- **`TimeoutError` of `ConnectionRefusedError`**: poort dicht of firewall. Beide zijn `OSError`.
- **Andere poort dan 443**: SMTP (587) of LDAPS (636) vraagt een andere poort; STARTTLS vraagt extra stappen en werkt niet met dit script.
- **Hostnaam komt niet overeen**: je controleert op IP-adres; gebruik de naam in het certificaat.

## Controle achteraf

Vergelijk de uitkomst met `openssl s_client -connect www.example.test:443 -servername www.example.test </dev/null 2>/dev/null | openssl x509 -noout -enddate`; het verschil moet binnen een dag liggen.
---
id: python-dns-checker-records-vergelijken-met-verwachting
title: DNS-checker in Python: records vergelijken met een verwachte lijst
category: automatisering
subcategory: Python voor Linux-beheer
description: Een script dat met dig voor elke naam het antwoord opvraagt en vergelijkt met verwachte waarden, optioneel per resolver, handig na een DNS-wijziging of migratie.
kind: script
platform: Python 3.10+, Linux met dig (bind9-dnsutils of bind-utils)
difficulty: gemiddeld
tech: [Python, dig, subprocess]
tags: [dns checker, dig +short, dns verificatie, verwachte records, resolver vergelijken, dns migratie controle, A record, MX, TXT, propagatie, subprocess dig, dns script, split horizon]
wp: [B1-K1-W2, B1-K2-W1]
related: [linux-dig-dns-recordtypen, linux-dns-ttl-cache-propagatie, python-shlex-subprocess-commando-injectie-voorkomen]
status: practice
source: Python documentatie, subprocess | https://docs.python.org/3/library/subprocess.html | official | niet live gecontroleerd
source: BIND 9 documentatie, dig (hoofd-URL, niet live gecontroleerd) | https://bind9.readthedocs.io/ | official | niet live gecontroleerd
---
## Doel

Na een DNS-wijziging of migratie wil je zeker weten dat alle records het juiste antwoord geven, op de interne resolver en op een externe. Een script met een lijst "verwacht" maakt van een handmatige dig-reeks een herhaalbare controle.

## Wanneer gebruik je dit?

- Na het wijzigen van A-, CNAME- of MX-records.
- Je wilt controleren of interne en externe DNS hetzelfde antwoord geven (split-horizon).
- Je wilt dagelijks bewaken dat kritieke records niet onverwacht veranderen.

## Verwachtingenbestand

`verwacht.json`:

```json
[
  {"naam": "www.example.test", "type": "A",  "waarden": ["192.0.2.10"]},
  {"naam": "example.test",     "type": "MX", "waarden": ["10 mail.example.test."]},
  {"naam": "example.test",     "type": "TXT","waarden": ["\"v=spf1 mx -all\""]}
]
```

## Script

```python safe
#!/usr/bin/env python3
import json, subprocess, sys

def vraag(naam: str, rtype: str, resolver: str | None) -> list[str]:
    cmd = ["dig", "+short", "+time=3", "+tries=1"]
    if resolver:
        cmd.append(f"@{resolver}")
    cmd += [naam, rtype]
    r = subprocess.run(cmd, capture_output=True, text=True, timeout=15)
    if r.returncode != 0:
        raise RuntimeError(r.stderr.strip() or f"dig exit {r.returncode}")
    return sorted(line.strip() for line in r.stdout.splitlines() if line.strip())

def main(bestand: str, resolvers: list[str | None]) -> int:
    fouten = 0
    for regel in json.load(open(bestand, encoding="utf-8")):
        verwacht = sorted(regel["waarden"])
        for res in resolvers:
            try:
                gevonden = vraag(regel["naam"], regel["type"], res)
            except (RuntimeError, subprocess.TimeoutExpired) as e:
                print(f"FOUT  {regel['naam']} {regel['type']} via {res or 'standaard'}: {e}")
                fouten += 1
                continue
            ok = gevonden == verwacht
            print(f"{'OK   ' if ok else 'AFWIJKING'} {regel['naam']} {regel['type']} via {res or 'standaard'}: {gevonden}")
            fouten += 0 if ok else 1
    return 1 if fouten else 0

if __name__ == "__main__":
    sys.exit(main(sys.argv[1], [None, "9.9.9.9"]))
```

Het script leest alleen DNS-gegevens. Het gebruikt `9.9.9.9` (een publieke resolver) als voorbeeld van een externe vergelijking; vervang door een resolver die jouw beleid toestaat.

## Uitvoeren

```bash safe
python3 dnscheck.py verwacht.json
```

Voorbeelduitvoer (waarden verzonnen):

```text output
OK    www.example.test A via standaard: ['192.0.2.10']
AFWIJKING www.example.test A via 9.9.9.9: ['203.0.113.5']
```

Een afwijking bij de externe resolver direct na een wijziging kan nog caching zijn. Kijk naar de TTL (zie het artikel over DNS-TTL in Related) voor je alarm slaat.

## Veelvoorkomende fouten

- **`FileNotFoundError: dig`**: installeer `dnsutils` of `bind9-dnsutils` (Debian/Ubuntu) of `bind-utils` (RHEL).
- **Volgorde van meerdere waarden**: de sortering in het script maakt de vergelijking onafhankelijk van de volgorde.
- **Afsluitende punt**: `dig +short` geeft CNAME- en MX-doelen met een eindpunt. Neem die ook op in `waarden`.
- **TXT-quotes**: `dig` toont TXT-waarden tussen aanhalingstekens; bij lange records meerdere strings. Controleer eerst de echte uitvoer.
- **Naamserver niet bereikbaar**: de FOUT-regel meldt de reden, het script gaat door met de rest.

## Controle achteraf

Voer voor een afwijking handmatig uit: `dig +short www.example.test A @9.9.9.9` en vergelijk. Klopt dat met het script, dan is de afwijking echt.
---
id: python-ping-sweep-eigen-subnet-ipaddress
title: Ping-sweep van het eigen subnet met Python (ipaddress en ping)
category: automatisering
subcategory: Python voor Linux-beheer
description: Met de ipaddress-module een subnet doorlopen, per adres een enkele ping sturen en de reagerende hosts in een lijst verzamelen, parallel en begrensd, alleen voor het eigen netwerk.
kind: script
platform: Python 3, Linux (iputils-ping)
difficulty: gemiddeld
tech: [Python, ipaddress, ping, subprocess]
tags: [ping sweep, ipaddress, subnet scannen, hosts ontdekken, ping -c 1 -W 1, ThreadPoolExecutor, netwerkinventaris, actieve hosts, IP-bezetting, vrije IP's vinden, ICMP, subnet iteratie]
wp: [B1-K1-W2, B1-K2-W1]
related: [netwerkmonitoring-zabbix-prtg-pingsweep, python-threadpoolexecutor-parallelle-checks-beheer, bash-xargs-parallel-batchverwerking]
status: practice
source: Python documentatie, ipaddress | https://docs.python.org/3/library/ipaddress.html | official | niet live gecontroleerd
source: iputils ping manpage (hoofd-URL, niet live gecontroleerd) | https://man7.org/linux/man-pages/ | official | niet live gecontroleerd
---
## Doel

Welke adressen in `192.168.10.0/24` reageren? Een ping-sweep geeft het antwoord als lijst. Handig om vrije adressen te vinden of onbekende apparaten te ontdekken op het **eigen** netwerk.

## Wanneer gebruik je dit?

- Voor het kiezen van een vrij IP-adres.
- Voor een snelle inventarisatie van een nieuw VLAN.
- Voor een vergelijking tussen "wat reageert" en "wat in de IPAM-lijst staat".

> [!WAARSCHUWING] Scan alleen netwerken waarvoor je toestemming hebt. Een sweep kan door beveiligingssystemen als aanval worden gezien. Veel apparaten (firewalls, Windows-clients) beantwoorden geen ping; "geen antwoord" betekent niet "vrij".

## Script

```python safe
#!/usr/bin/env python3
import ipaddress, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

def ping(ip: str) -> tuple[str, bool]:
    # -c 1: een pakket, -W 1: wacht maximaal 1 seconde op antwoord (iputils)
    r = subprocess.run(["ping", "-c", "1", "-W", "1", ip],
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    return ip, r.returncode == 0

def sweep(cidr: str, threads: int = 64) -> list[str]:
    net = ipaddress.ip_network(cidr, strict=True)
    if net.num_addresses > 1024:
        raise SystemExit(f"{cidr} is te groot voor deze sweep ({net.num_addresses} adressen)")
    adressen = [str(h) for h in net.hosts()]       # sluit netwerk- en broadcastadres uit
    with ThreadPoolExecutor(max_workers=threads) as pool:
        return sorted((ip for ip, ok in pool.map(ping, adressen) if ok),
                      key=lambda s: ipaddress.ip_address(s))

if __name__ == "__main__":
    for ip in sweep(sys.argv[1]):
        print(ip)
```

`net.hosts()` levert de bruikbare hostadressen; bij `/24` zijn dat er 254. De beperking op 1024 adressen voorkomt dat je per ongeluk een `/16` scant.

## Uitvoeren

```bash safe
python3 sweep.py 192.168.10.0/24
```

Voorbeelduitvoer (waarden verzonnen):

```text output
192.168.10.1
192.168.10.20
192.168.10.54
```

## Bash-alternatief in een regel

```bash safe
seq 1 254 | xargs -P 64 -I{} sh -c 'ping -c 1 -W 1 192.168.10.{} >/dev/null && echo 192.168.10.{}'
```

De volgorde van de uitvoer is niet gesorteerd; voeg `| sort -V` toe.

## Aanvullen met ARP

Hosts op hetzelfde L2-segment die geen ping beantwoorden, staan na het ping-verkeer meestal wel in de ARP-tabel:

```bash safe
ip neigh show | grep -v FAILED
```

## Veelvoorkomende fouten

- **`ValueError: ... has host bits set`**: `strict=True` eist een netwerkadres (`192.168.10.0/24`, niet `192.168.10.5/24`). Gebruik `strict=False` als je een hostadres met masker mag aannemen.
- **Alles stil**: ICMP wordt geblokkeerd of de interface is niet het juiste VLAN.
- **`ping` ontbreekt**: installeer `iputils-ping` (Debian/Ubuntu).
- **`-W` verschilt per ping-variant**: de uitleg geldt voor iputils; BSD en BusyBox gebruiken andere opties.

## Controle achteraf

Controleer een bekend apparaat (de gateway) in de uitvoer. Ontbreekt die, dan is de sweep niet betrouwbaar.
---
id: python-http-checker-webhook-melding-statuscode-latency
title: HTTP-checker met webhookmelding in Python: statuscode, latency en alert bij verandering
category: automatisering
subcategory: Python voor Linux-beheer
description: Een kleine monitor die URL's controleert op statuscode en responstijd, de vorige status bijhoudt en alleen bij een statuswisseling een JSON-bericht naar een webhook stuurt.
kind: script
platform: Python 3, Linux
difficulty: gevorderd
tech: [Python, requests, JSON, webhook]
tags: [http checker, uptime monitor, webhook alert, statuswisseling, latency meten, requests, time-out, geen alert-storm, state bestand, json post, Slack webhook, Teams webhook, monitoring klein, response time]
wp: [B1-K1-W2, P2-K1-W2]
related: [api-health-check-monitoring-endpoint, webhooks-event-driven-automatisering, python-http-retries-timeouts, python-sqlite3-scriptdata-bijhouden]
status: practice
source: Requests documentatie (hoofd-URL, niet live gecontroleerd) | https://requests.readthedocs.io/ | official | niet live gecontroleerd
source: Python documentatie, json | https://docs.python.org/3/library/json.html | official | niet live gecontroleerd
---
## Doel

Een minimale uptimemonitor: elke minuut een lijst URL's controleren en **alleen bij een wisseling** (OK naar FOUT of terug) een bericht naar een chatkanaal sturen. Dat voorkomt een alertstorm van honderd berichten bij een uur storing.

## Wanneer gebruik je dit?

- Je hebt geen monitoringplatform maar wilt wel een melding bij een storing.
- Je wilt een webhook van Slack, Teams of een eigen dienst aanroepen vanuit een script.

## Voorbereiding

```bash change
python3 -m venv /opt/httpcheck/venv
/opt/httpcheck/venv/bin/pip install requests
```

Dit maakt een virtuele omgeving aan en installeert een pakket. De webhook-URL bevat vaak een geheim; bewaar hem in een omgevingsvariabele of een bestand met rechten 0600, niet in het script.

## Script

```python change
#!/usr/bin/env python3
import json, os, sys, time
from pathlib import Path
import requests

URLS = ["https://www.example.test/", "https://api.example.test/health"]
STATE = Path("/var/lib/httpcheck/state.json")
WEBHOOK = os.environ.get("ALERT_WEBHOOK_URL")       # niet in de code zetten

def check(url: str) -> dict:
    t0 = time.monotonic()
    try:
        r = requests.get(url, timeout=(3.05, 10), allow_redirects=True)   # (connect, read)
        ms = int((time.monotonic() - t0) * 1000)
        ok = r.status_code < 400 and ms < 3000
        return {"ok": ok, "status": r.status_code, "ms": ms}
    except requests.RequestException as e:
        return {"ok": False, "status": None, "ms": None, "fout": type(e).__name__}

def stuur(tekst: str) -> None:
    if not WEBHOOK:
        print("ALERT:", tekst)
        return
    try:
        requests.post(WEBHOOK, json={"text": tekst}, timeout=10).raise_for_status()
    except requests.RequestException as e:
        print("webhook mislukt:", e, file=sys.stderr)

def main() -> int:
    STATE.parent.mkdir(parents=True, exist_ok=True)
    vorig = json.loads(STATE.read_text()) if STATE.exists() else {}
    nieuw, probleem = {}, 0
    for url in URLS:
        res = check(url)
        nieuw[url] = res["ok"]
        probleem += 0 if res["ok"] else 1
        if url in vorig and vorig[url] != res["ok"]:
            stuur(f"{'HERSTELD' if res['ok'] else 'STORING'}: {url} {res}")
        elif url not in vorig and not res["ok"]:
            stuur(f"STORING: {url} {res}")
    STATE.write_text(json.dumps(nieuw))
    return 1 if probleem else 0

if __name__ == "__main__":
    sys.exit(main())
```

Het formaat van de JSON-body (`{"text": ...}`) is afhankelijk van de dienst. Veel chatdiensten accepteren een veld `text`, maar controleer de documentatie van jouw webhook; andere diensten eisen een andere structuur.

## Plannen

```bash change admin
echo '* * * * * root ALERT_WEBHOOK_URL=$(cat /etc/httpcheck/webhook) /opt/httpcheck/venv/bin/python /opt/httpcheck/httpcheck.py' > /etc/cron.d/httpcheck
chmod 0644 /etc/cron.d/httpcheck
```

Het webhookbestand bevat de geheime URL; geef het rechten `0600` en eigenaar root: `chmod 0600 /etc/httpcheck/webhook`. Met cron gaat dat via de shell-substitutie hierboven; een EnvironmentFile in een systemd-unit is netter.

## Veelvoorkomende fouten

- **Alert-storm**: zonder statusvergelijking krijg je elke minuut een bericht; het script slaat de vorige status op.
- **Webhook-URL in de code of in git**: behandel hem als wachtwoord.
- **Geen time-out**: `requests` heeft standaard geen time-out. Geef altijd `timeout=`.
- **Zelfde controleur is het probleem**: staat de monitor op dezelfde server als de site, dan meldt hij niets bij een volledige serverstoring. Draai hem elders.
- **Voor sommige storingen een enkele mislukking**: wil je ruis voorkomen, eis twee opeenvolgende mislukkingen voor een alert.

## Controle achteraf

Test met een URL die zeker faalt (`https://www.example.test:9/`): de eerste run moet een STORING melden, de tweede run niets. Herstel melden gebeurt pas als de URL weer werkt.
---
id: python-type-hints-basis-beheerscripts
title: Type hints in Python-beheerscripts: basis, nut en mypy
category: automatisering
subcategory: Python voor Linux-beheer
description: De basis van type annotaties (str, list, dict, Optional, return types) in kleine beheerscripts, wat ze wel en niet doen en hoe je ze controleert met mypy.
kind: concept
platform: Python 3.9+
difficulty: beginner
tech: [Python, typing, mypy]
tags: [type hints, type annotaties, typing, Optional, list[str], dict[str, int], return type, mypy, PEP 484, statische analyse, annotaties, leesbaarheid, None teruggeven, python 3.10 union]
wp: [B1-K1-W2, P2-K1-W2]
related: [python-code-stijl-pep8-ruff-flake8, python-systeembeheer, python-pytest-beheerscripts-testen]
status: official
source: PEP 484, Type Hints | https://peps.python.org/pep-0484/ | official | niet live gecontroleerd
source: Python documentatie, typing | https://docs.python.org/3/library/typing.html | official | niet live gecontroleerd
---
## Doel

Type hints zeggen wat een functie verwacht en teruggeeft. Python voert ze **niet** af tijdens het draaien; ze helpen lezers, editors en controletools zoals mypy fouten te vinden voor het script draait.

## Wanneer gebruik je dit?

- Een script wordt groter dan een paar functies.
- Meerdere beheerders werken aan dezelfde code.
- Je wilt dat een editor betere suggesties en waarschuwingen geeft.

## Basis

```python safe
def dagen_oud(pad: str, nu: float) -> int:
    ...

def lees_hosts(bestand: str) -> list[str]:
    ...

def tel_status(regels: list[str]) -> dict[str, int]:
    ...
```

`naam: type` voor een parameter, `-> type` voor het resultaat. De notatie `list[str]` en `dict[str, int]` werkt vanaf Python 3.9; in oudere versies gebruik je `List` en `Dict` uit `typing`.

## Waarden die ontbreken

Een functie die soms niets vindt, geeft `None` terug. Dat leg je vast als unie:

```python safe
from pathlib import Path

def zoek_config(naam: str) -> Path | None:     # Python 3.10+: X | Y
    for map_ in (Path.home() / ".config", Path("/etc")):
        kandidaat = map_ / naam
        if kandidaat.exists():
            return kandidaat
    return None
```

In Python 3.9 of ouder schrijf je `Optional[Path]` met `from typing import Optional`.

## Het nut: een fout die mypy ziet

```python safe
def aantal_fouten(regels: list[str]) -> int:
    return len([r for r in regels if "ERROR" in r])

aantal_fouten("een regel")        # een str, geen lijst van str
```

Python voert dit uit zonder klacht (en telt per teken), terwijl mypy meldt dat het argument het verkeerde type heeft. Zo zie je zulke fouten voor ze productie raken.

## mypy installeren en draaien

In een virtuele omgeving:

```bash change
python3 -m venv .venv
.venv/bin/pip install mypy
```

```bash safe
.venv/bin/mypy script.py
```

Een foutvrije run eindigt met `Success: no issues found in 1 source file`. Begin zonder strikte opties; voeg later `--strict` toe voor nieuwe code.

## Wat type hints niet doen

- Ze **valideren geen invoer** tijdens het draaien. Een CSV-waarde blijft een `str`, ook als je `int` annoteert. Zet om met `int(...)` en vang `ValueError` af.
- Ze maken het script niet sneller.
- Ze zijn optioneel en geleidelijk toe te voegen: annoteer eerst de functies die je het vaakst aanpast.

## Handige types voor beheerscripts

| Type | Gebruik |
|---|---|
| `Path` | bestandspad uit `pathlib` |
| `Iterable[str]` | alles waar je overheen kunt lopen (lijst, generator, bestand) |
| `Sequence[str]` | geordende lijst, niet aanpasbaar |
| `dict[str, str]` | eenvoudige mapping |
| `tuple[str, int]` | vaste combinatie, zoals (host, poort) |

`Iterable` en `Sequence` importeer je uit `collections.abc`.

## Veelvoorkomende fouten

- **`list` zonder inhoud** (`def f(x: list)`) zegt weinig; schrijf `list[str]`.
- **Veranderlijke standaardwaarde**: `def f(x: list[str] = [])` deelt de lijst tussen aanroepen. Gebruik `None` en maak de lijst in de functie.
- **Te veel `Any`**: dit schakelt de controle uit voor die waarde.

## Controle achteraf

Draai mypy en los de meldingen op. Een melding over `None` (`Item "None" of "Optional[...]" has no attribute`) wijst vaak op een echte fout waarbij een zoekfunctie niets teruggeeft.
---
id: python-code-stijl-pep8-ruff-flake8
title: Codestijl in Python: PEP 8-basis en controle met ruff of flake8
category: automatisering
subcategory: Python voor Linux-beheer
description: De belangrijkste PEP 8-afspraken voor beheerscripts (namen, inspringing, regellengte, imports) en hoe je ze automatisch controleert en formatteert met ruff, flake8 of black.
kind: reference
platform: Python 3
difficulty: beginner
tech: [Python, PEP 8, ruff, flake8, black]
tags: [pep8, codestijl, linter, ruff, flake8, black, formatter, snake_case, imports sorteren, regellengte, docstring, pycodestyle, code review, style guide, python stijl]
wp: [B1-K1-W2, P2-K1-W2]
related: [python-type-hints-basis-beheerscripts, python-pytest-beheerscripts-testen, veilig-scripten-checklist-idempotentie]
status: official
source: PEP 8, Style Guide for Python Code | https://peps.python.org/pep-0008/ | official | niet live gecontroleerd
source: Ruff documentatie (hoofd-URL, niet live gecontroleerd) | https://docs.astral.sh/ruff/ | official | niet live gecontroleerd
---
## Doel

Eenduidige stijl maakt scripts leesbaar voor collega's en voor jezelf over zes maanden. PEP 8 is de gangbare stijlgids; tools controleren hem voor je.

## Wanneer gebruik je dit?

- Je script wordt door meer mensen onderhouden.
- Je wilt code reviews niet laten gaan over spaties.
- Je zet een controle in een git-hook of CI-pijplijn.

## De afspraken die het meeste uitmaken

| Onderwerp | Afspraak |
|---|---|
| Inspringen | 4 spaties, geen tabs |
| Namen | `snake_case` voor functies en variabelen, `CamelCase` voor klassen, `HOOFDLETTERS` voor constanten |
| Regellengte | tot 79 tekens (PEP 8); veel teams kiezen bewust 88 of 100 |
| Imports | bovenaan; standaardbibliotheek, dan derde partij, dan eigen modules; een blok per groep |
| Lege regels | twee tussen functies op moduleniveau |
| Vergelijken met None | `is None`, niet `== None` |
| Uitzonderingen | geen kale `except:`; vang specifieke uitzonderingen |
| Docstrings | een korte beschrijving onder `def` in triple quotes |

## Voorbeeld voor en na

Voor:

```python safe
import os,sys
def Check( host ):
  if host==None: return False
  try:
    return os.system("ping -c1 "+host)==0
  except: return False
```

Na:

```python safe
import subprocess


def check(host: str | None) -> bool:
    """Geef True als de host op ping antwoordt."""
    if host is None:
        return False
    r = subprocess.run(["ping", "-c", "1", "-W", "1", host], capture_output=True)
    return r.returncode == 0
```

De tweede versie is niet alleen mooier: ze vermijdt `os.system` met geplakte tekst (zie het artikel over commando-injectie) en een kale `except`.

## Tools installeren en draaien

In een virtuele omgeving (dit wijzigt alleen de omgeving):

```bash change
python3 -m venv .venv
.venv/bin/pip install ruff flake8 black
```

Alleen controleren, niets wijzigen:

```bash safe
.venv/bin/ruff check script.py
.venv/bin/flake8 --max-line-length=100 script.py
.venv/bin/black --check --diff script.py
```

Black en `ruff format` herschrijven code. Met `--check` zie je wat zou veranderen zonder het bestand aan te raken.

Automatisch formatteren (wijzigt het bestand):

```bash change
.venv/bin/black script.py
```

`ruff check --fix` past ook een deel van de gevonden problemen automatisch aan. Bekijk het resultaat met `git diff` voor je het bewaart.

## Configuratie in pyproject.toml

Een gedeelde configuratie voorkomt discussie. Voorbeeld (de sleutelnamen kunnen per tool en versie verschillen; controleer de documentatie):

```toml
[tool.ruff]
line-length = 100
```

## Veelvoorkomende fouten

- **Verschillende tools, verschillende regels**: black en flake8 zijn het niet altijd eens over regellengte. Stel in beide dezelfde lengte in.
- **Stijl boven correctheid**: een linter vindt ook echte fouten (ongebruikte variabele, ongedefinieerde naam) maar vervangt geen tests.
- **Alles in een keer herformatteren** in een bestaand project maakt de gitgeschiedenis rommelig; doe het als een aparte commit.
- **Tabs en spaties door elkaar** geeft `TabError` of `IndentationError`.

## Controle achteraf

Na formatteren moet het script nog steeds hetzelfde doen. Draai je tests (zie het pytest-artikel) of een dry-run voor je commit.
---
id: python-beheertool-packagen-pyproject-pipx
title: Een beheerscript als installeerbare tool packagen met pyproject.toml en pipx
category: automatisering
subcategory: Python voor Linux-beheer
description: Een script omzetten naar een klein Python-pakket met een commandonaam (entry point) zodat collega's het met pipx of pip kunnen installeren, inclusief versie en afhankelijkheden.
kind: procedure
platform: Python 3.9+, Linux
difficulty: gevorderd
tech: [Python, pyproject.toml, pip, pipx]
tags: [packaging, pyproject.toml, entry point, console_scripts, project.scripts, pipx, pip install, setuptools, versie, afhankelijkheden, wheel, python build, tool installeren, script distribueren]
wp: [B1-K1-W2, P2-K1-W2]
related: [python-venv-pip-requests-json, python-pip-hash-pinned-dependencies, python-argparse-subcommandos-beheertool-exitcodes]
status: official
source: Python Packaging User Guide | https://packaging.python.org/ | official | niet live gecontroleerd
source: pipx documentatie (hoofd-URL, niet live gecontroleerd) | https://pipx.pypa.io/ | official | niet live gecontroleerd
---
## Doel

Een script dat je naar collega's kopieert raakt versies kwijt. Als pakket met een vaste commandonaam kun je het installeren, bijwerken en versienummeren. `pipx` installeert zo'n tool in een eigen virtuele omgeving, zodat afhankelijkheden niet botsen met het systeem.

## Wanneer gebruik je dit?

- Een script wordt door meerdere beheerders gebruikt.
- Het script heeft afhankelijkheden (requests, psutil).
- Je wilt `srvtool check web01` kunnen typen op elke beheermachine.

## Mapstructuur

```text
srvtool/
  pyproject.toml
  src/
    srvtool/
      __init__.py
      cli.py
```

`cli.py` bevat de `main()`-functie die een exitcode teruggeeft (zie het argparse-artikel in Related).

## pyproject.toml

```toml
[build-system]
requires = ["setuptools>=61"]
build-backend = "setuptools.build_meta"

[project]
name = "srvtool"
version = "0.1.0"
description = "Beheerhulpmiddel voor serverchecks"
requires-python = ">=3.9"
dependencies = ["requests>=2.28"]

[project.scripts]
srvtool = "srvtool.cli:main"

[tool.setuptools.packages.find]
where = ["src"]
```

`[project.scripts]` koppelt de opdracht `srvtool` aan de functie `main` in `srvtool/cli.py`. Bij installatie maakt pip een uitvoerbaar bestand aan.

> [!INFO] De hierboven gebruikte versienummers van `setuptools` en `requests` zijn voorbeelden. Controleer wat voor jouw omgeving past.

## Installeren

Voor ontwikkeling, in een virtuele omgeving, met bewerkbare installatie:

```bash change
python3 -m venv .venv
.venv/bin/pip install -e .
.venv/bin/srvtool --help
```

Voor gebruik door anderen met pipx. Installeer eerst pipx via je pakketbeheerder (`apt install pipx` op recente Debian/Ubuntu), dan:

```bash change
pipx install .
srvtool --help
```

Bijwerken na een codewijziging en versieverhoging:

```bash change
pipx install --force .
```

Verwijderen:

```bash change
pipx uninstall srvtool
```

## Pakket bouwen voor delen

```bash change
.venv/bin/pip install build
.venv/bin/python -m build
```

Dit maakt in `dist/` een `.tar.gz` en een `.whl`. Een collega installeert dat met `pipx install dist/srvtool-0.1.0-py3-none-any.whl`. Voor intern delen volstaat een interne bestandsshare of een privé-pakketserver; publiceer het niet op een openbare index zonder dat je dat bedoelt.

## Veelvoorkomende fouten

- **`command not found` na pipx**: zorg dat `~/.local/bin` in je `PATH` staat; `pipx ensurepath` doet dat.
- **Entry point verwijst naar niet-bestaande functie**: bij het starten volgt een `ImportError` of `AttributeError`. Controleer `srvtool.cli:main`.
- **Pakket niet gevonden na installatie**: de `src`-indeling vraagt de sectie `tool.setuptools.packages.find` met `where = ["src"]`.
- **`error: externally-managed-environment`**: moderne Debian/Ubuntu blokkeren `pip install` in de systeem-Python. Gebruik een venv of pipx.
- **Geheimen in het pakket**: zet nooit wachtwoorden of tokens in de bronbestanden.

## Controle achteraf

```bash safe
pipx list
srvtool --help
echo "exit=$?"
```

De tool moet zonder de bronmap bruikbaar zijn; start hem vanuit een andere directory om dat te testen.
---
id: python-foutafhandeling-patronen-beheerscripts
title: Foutafhandeling in Python-beheerscripts: specifieke excepties, finally en nette exitcodes
category: automatisering
subcategory: Python voor Linux-beheer
description: Praktische patronen om fouten in beheerscripts af te handelen: specifieke excepties vangen, bronnen opruimen met with en finally, eigen exceptie-klassen, een centrale main met exitcode en wanneer je juist niets moet afvangen.
kind: reference
platform: Python 3
difficulty: gemiddeld
tech: [Python, exceptions]
tags: [try except, foutafhandeling, finally, with, contextmanager, eigen exception, raise from, kale except, exitcode, sys.exit, EAFP, FileNotFoundError, PermissionError, logging.exception, traceback]
wp: [B1-K1-W2, P2-K1-W2]
related: [exitcodes-foutafhandeling, python-subprocess-timeout-exitstatus, python-argparse-subcommandos-beheertool-exitcodes, python-logging-rotatie-en-redactie]
status: official
source: Python documentatie, errors and exceptions | https://docs.python.org/3/tutorial/errors.html | official | niet live gecontroleerd
---
## Doel

Een beheerscript dat stilletjes faalt is erger dan een script dat hard stopt. Goede foutafhandeling zorgt dat je weet **dat** iets misging, **wat** er misging en dat opruimen en exitcode kloppen.

## Wanneer gebruik je dit?

- Je script verwerkt bestanden, netwerkaanroepen of commando's die kunnen falen.
- Je script draait onbewaakt via cron of een timer.

## Patroon 1: vang specifieke excepties

```python safe
from pathlib import Path

def lees_hostlijst(pad: str) -> list[str]:
    try:
        return Path(pad).read_text(encoding="utf-8").split()
    except FileNotFoundError:
        raise SystemExit(f"hostlijst ontbreekt: {pad}")
    except PermissionError:
        raise SystemExit(f"geen leesrechten op {pad}")
```

Een kale `except:` of `except Exception:` die alleen `pass` doet, verbergt fouten. Vang alleen wat je kunt afhandelen; laat de rest door naar de bovenste laag.

## Patroon 2: opruimen met with en finally

`with` sluit bestanden en verbindingen ook bij een fout. Voor eigen opruimwerk gebruik je `finally` of een contextmanager.

```python change
import os, tempfile
from contextlib import contextmanager

@contextmanager
def tijdelijke_map():
    pad = tempfile.mkdtemp(prefix="beheer-")
    try:
        yield pad
    finally:
        import shutil
        shutil.rmtree(pad, ignore_errors=True)

with tijdelijke_map() as t:
    print("werk in", t)          # map wordt hierna altijd verwijderd
```

## Patroon 3: eigen excepties met context

Maak een eigen klasse zodat de bovenste laag onderscheid kan maken tussen "invoerfout" en "systeemfout". `raise ... from e` bewaart de oorspronkelijke oorzaak.

```python safe
class ConfigFout(Exception):
    """Ongeldige of ontbrekende configuratie."""

def lees_poort(waarde: str) -> int:
    try:
        poort = int(waarde)
    except ValueError as e:
        raise ConfigFout(f"poort is geen getal: {waarde!r}") from e
    if not 1 <= poort <= 65535:
        raise ConfigFout(f"poort buiten bereik: {poort}")
    return poort
```

## Patroon 4: een centrale main met exitcode

Een script moet met een niet-nul exitcode eindigen als er iets mislukte; anders merkt cron of monitoring niets.

```python safe
import logging, sys

def main() -> int:
    try:
        # ... het eigenlijke werk
        return 0
    except ConfigFout as e:
        logging.error("configuratiefout: %s", e)
        return 2
    except Exception:
        logging.exception("onverwachte fout")     # logt ook de traceback
        return 3

if __name__ == "__main__":
    sys.exit(main())
```

## Wanneer je juist niets afvangt

Kun je niets zinnigs doen met een fout, laat hem dan optreden. Een traceback in de log is beter dan een mislukte actie die doorgaat alsof er niets aan de hand is. Controleer vooraf waar dat nuttig is (bestaat het pad?), maar neem het EAFP-principe (probeer het en vang de fout) over wanneer controle en actie anders niet atomair zijn, zoals bij bestandsbewerkingen.

## Veelvoorkomende fouten

- **`except Exception: pass`**: verbergt alle fouten, inclusief typefouten in je eigen code.
- **Exit 0 na een fout**: een `print` met "fout" en daarna gewoon doorgaan; de aanroeper ziet succes.
- **Te brede `try`**: zet alleen de regel(s) die kunnen falen in het `try`-blok.
- **Gevoelige waarden in foutmeldingen**: een traceback met een URL met token lekt dat in de log. Zie het artikel over redactie in logs.
- **`KeyboardInterrupt` en `SystemExit`** zijn geen `Exception`; een kale `except:` vangt ze wel en maakt afbreken lastig.

## Controle achteraf

Forceer elk foutpad één keer: een niet-bestaand bestand, een onleesbaar bestand en een ongeldige waarde. Controleer per geval de boodschap en `echo $?`.
---
id: systemd-run-eenmalige-taak-en-script-testen
title: systemd-run: een script als tijdelijke service of timer testen
category: automatisering
subcategory: Bash voor Linux-beheer
description: Met systemd-run een commando of script als tijdelijke transient unit starten, met resourcelimieten en logging in de journal, om een service- of timeromgeving te testen voor je een unitbestand schrijft.
kind: command
platform: Linux met systemd
difficulty: gevorderd
tech: [systemd, systemd-run, journalctl]
tags: [systemd-run, transient unit, tijdelijke service, --on-active, --unit, --property, --wait, --collect, resource limiet, MemoryMax, test unit omgeving, geen shell omgeving, run script als service, timer eenmalig]
wp: [B1-K1-W2, B1-K3-W1]
related: [linux-systemd-unit-aanmaken, linux-systemd-timers-naast-cron, linux-cron-omgeving-pad-diagnose, linux-journalctl-filters]
status: official
source: systemd-run manpage | https://www.freedesktop.org/software/systemd/man/systemd-run.html | official | niet live gecontroleerd
---
## Doel

`systemd-run` start een commando als **tijdelijke** systemd-eenheid zonder dat je een unitbestand schrijft. Je test zo hoe je script zich gedraagt onder systemd (schone omgeving, journal-logging, eigen cgroup) en kunt eenmalig een taak plannen.

## Wanneer gebruik je dit?

- Je script werkt in je shell maar niet als service, en je wilt het onder dezelfde omstandigheden testen.
- Je wilt een zware taak met een geheugen- of CPU-limiet draaien.
- Je wilt een eenmalige taak over 10 minuten uitvoeren zonder `at` of cron.

## Een script als tijdelijke service

```bash change admin
systemd-run --unit=mijn-test --collect /usr/local/sbin/healthcheck.sh
```

`--unit` geeft de eenheid een naam, `--collect` ruimt hem op na afloop (ook bij een fout). Het commando keert direct terug en het script draait op de achtergrond onder systemd.

Uitvoer bekijken:

```bash safe
journalctl -u mijn-test --no-pager
systemctl status mijn-test --no-pager
```

## Wachten op het einde en de exitcode krijgen

```bash change admin
systemd-run --wait --collect --pty /usr/local/sbin/healthcheck.sh
```

`--wait` wacht tot de eenheid klaar is en toont resultaat en CPU-tijd. `--pty` koppelt de terminal, zodat je de uitvoer ziet.

## Resourcelimieten

```bash change admin
systemd-run --wait --collect --property=MemoryMax=500M --property=CPUQuota=50% /usr/local/sbin/zware-taak.sh
```

`--property` zet eigenschappen zoals in een `[Service]`-sectie. Of een limiet werkt, hangt af van cgroup-ondersteuning op het systeem.

## Eenmalig plannen

```bash change admin
systemd-run --on-active=10m --unit=eenmalige-taak /usr/local/sbin/opruimen.sh
```

Er ontstaat een tijdelijke timer die de service over tien minuten start. Bekijk de geplande timers met:

```bash safe
systemctl list-timers --all | grep eenmalige
```

## Als gewone gebruiker

Met `--user` draait de eenheid onder de user-manager van de ingelogde gebruiker, zonder root:

```bash change
systemd-run --user --unit=mijn-user-test --collect sleep 30
```

## Wat je ermee ontdekt

Onder `systemd-run` heeft het commando **geen** interactieve shell-omgeving: geen `.bashrc`, een minimaal `PATH`, geen terminal. Dat is ook wat cron en units meemaken. Ontbrekende `PATH`-onderdelen of vergeten omgevingsvariabelen komen zo aan het licht. Zet in het script absolute paden of vul de omgeving met `--setenv=NAAM=waarde`.

## Veelvoorkomende fouten

- **`Failed to start transient service unit: Unit mijn-test.service already exists`**: de eenheid bestaat nog (vorige run niet opgeruimd). Gebruik `--collect` of `systemctl reset-failed mijn-test`.
- **`Access denied`** als gewone gebruiker voor de systeemmanager: gebruik `sudo` of `--user`.
- **Script start niet**: geen uitvoerrechten of ontbrekende shebang; kijk in `journalctl -u`.
- **Relatieve paden**: de werkmap is niet je huidige map, tenzij je `--working-directory=` opgeeft.

## Controle achteraf

```bash safe
systemctl list-units --all 'mijn-*'
journalctl -u mijn-test --since "10 minutes ago" --no-pager
```

Na `--collect` hoort de eenheid niet meer in de lijst te staan.
---
id: logrotate-of-eigen-script-keuzetabel-logbeheer
title: logrotate of eigen opschoonscript: wanneer kies je wat (keuzetabel)
category: automatisering
subcategory: Bash voor Linux-beheer
description: Vergelijkt logrotate met een eigen find- of Python-opschoonscript op gedrag bij open bestanden, compressie, rechten en monitoring, met een beslistabel en een voorbeeld van beide aanpakken.
kind: reference
platform: Linux
difficulty: gemiddeld
tech: [logrotate, find, Bash]
tags: [logrotate vs script, logbeheer keuze, copytruncate, open bestanden, find -mtime delete, compressie, bewaartermijn, postrotate, vergelijking, loggedrag, vol bestandssysteem, eigen logs opschonen, rotatie beslissen]
wp: [B1-K1-W2, P2-K1-W2]
related: [linux-logrotate-logbeheer, linux-rotatie-logrotate-debug, bash-datum-tijd-rekenen-retentie, linux-cron-crontab]
status: practice
source: logrotate manpage (hoofd-URL, niet live gecontroleerd) | https://man7.org/linux/man-pages/ | official | niet live gecontroleerd
---
## Doel

Bij een logbestand dat blijft groeien kies je tussen de standaardtool `logrotate` en een eigen script. Dit artikel helpt kiezen en laat een voorbeeld van beide zien. De uitleg over het configureren van logrotate staat in het bestaande artikel (zie Related).

## Wanneer gebruik je dit?

- Een nieuwe applicatie schrijft een eigen logbestand.
- Een bestaand eigen script voor opschonen faalt of verwijdert te veel.

## Beslistabel

| Vraag | logrotate | eigen script (find + cron) |
|---|---|---|
| Moet het bestand **roteren** (hernoemen en nieuw beginnen)? | ja, ingebouwd | zelf bouwen |
| Schrijft de applicatie het bestand open en blijft die schrijven? | `postrotate` (herlaad signaal) of `copytruncate` | handmatig regelen; verwijderen van een open bestand geeft geen vrije ruimte |
| Comprimeren van oude logs | `compress`, `delaycompress` | zelf `gzip` aanroepen |
| Bewaren op aantal | `rotate N` | `ls -t` met `tail` |
| Bewaren op leeftijd | `maxage` | `find -mtime +N` |
| Bewaren op grootte | `size`, `maxsize` | zelf `stat` gebruiken |
| Rechten en eigenaar nieuw bestand | `create mode user group` | zelf instellen |
| Status en fouten zichtbaar | `/var/lib/logrotate/status`, `logrotate -d` | zelf loggen |
| Past in de standaard van de distributie | ja (`/etc/logrotate.d/`) | nee |

## Standaard: logrotate

```text
# /etc/logrotate.d/mijnapp
/var/log/mijnapp/*.log {
    weekly
    rotate 8
    compress
    delaycompress
    missingok
    notifempty
    create 0640 mijnapp adm
    postrotate
        systemctl kill -s HUP mijnapp.service 2>/dev/null || true
    endscript
}
```

Test zonder iets te wijzigen:

```bash safe admin
logrotate -d /etc/logrotate.d/mijnapp
```

Het `-d` (debug) toont wat er zou gebeuren. Een echte rotatie forceer je met `logrotate -f`, wat bestanden wijzigt.

## Alternatief: eigen opschoning voor bestanden die niet roteren

Een map met losse exportbestanden (geen doorlopend logbestand) past beter bij `find`:

```bash safe
find /srv/export -type f -name '*.csv' -mtime +30 -print
```

```bash danger
find /srv/export -type f -name '*.csv' -mtime +30 -delete
```

Doe altijd eerst de `-print`-versie. Hier is geen bestand open: nieuwe bestanden komen erbij en oude gaan weg, dus roteren is niet nodig.

## Het open-bestand-probleem

Verwijder of hernoem je een logbestand terwijl een proces het open houdt, dan blijft het proces naar het oude (verwijderde) bestand schrijven en komt de ruimte niet vrij. Controleer met:

```bash safe admin
lsof +L1 | head
```

Dit toont geopende bestanden met een linkaantal van 0 (verwijderd maar nog open). Los het op met een herstart of herlaad van de dienst, of door te roteren met `postrotate` of `copytruncate`.

## Veelvoorkomende fouten

- **Alleen `find -delete` op een actief logbestand**: de dienst schrijft door in een verwijderd bestand.
- **`copytruncate`** kan enkele regels verliezen tussen kopie en afkappen; gebruik hem alleen als de applicatie niet herlaadt.
- **logrotate draait niet**: draait via een systemd-timer of cron; controleer `systemctl list-timers | grep logrotate`.
- **Rechten**: zonder `create` krijgt het nieuwe bestand verkeerde eigenaar en kan de applicatie niet meer schrijven.

## Controle achteraf

Na de eerste echte rotatie: `ls -l /var/log/mijnapp/` toont het nieuwe bestand met juiste eigenaar en de gecomprimeerde oudere kopieen, en de applicatie schrijft in het nieuwe bestand.
---
id: python-psutil-recepten-processen-poorten-schijf
title: psutil-recepten: top-geheugenverbruikers, luisterende poorten en schijven
category: automatisering
subcategory: Python voor Linux-beheer
description: Met psutil in een paar regels Python processen op geheugengebruik sorteren, luisterende poorten met hun proces tonen, schijfvulling en netwerkteller lezen, en alle drempeltests in een rapport samenbrengen.
kind: reference
platform: Python 3, Linux, pakket psutil
difficulty: gemiddeld
tech: [Python, psutil]
tags: [psutil, process_iter, memory_info, net_connections, disk_usage, virtual_memory, net_io_counters, luisterende poorten, top geheugen, proces zoeken, NoSuchProcess, AccessDenied, system monitoring python, cpu_percent]
wp: [B1-K1-W2, P2-K1-W2]
related: [python-systeembeheerscript-argparse-logging-psutil, bash-systeem-healthcheck-script-schijf-geheugen-load, python-venv-pip-requests-json]
status: official
source: psutil documentatie | https://psutil.readthedocs.io/ | official | niet live gecontroleerd
---
## Doel

`psutil` geeft toegang tot processen, geheugen, schijven en netwerk zonder commando-uitvoer te parsen. Dit artikel geeft recepten voor veelvoorkomende vragen; de basis van een psutil-script met argparse staat in het bestaande artikel.

## Wanneer gebruik je dit?

- Je wilt weten welk proces het geheugen opeet.
- Je wilt controleren welk proces op welke poort luistert.
- Je schrijft een monitoringscript dat niet afhankelijk is van `ps`, `ss` of `df` en hun uitvoerformaten.

## Installeren

```bash change
python3 -m venv .venv
.venv/bin/pip install psutil
```

## Top 5 geheugenverbruikers

```python safe
import psutil

def top_geheugen(n=5):
    lijst = []
    for p in psutil.process_iter(["pid", "name", "memory_info", "username"]):
        info = p.info
        if info["memory_info"] is None:
            continue                       # geen toegang
        lijst.append((info["memory_info"].rss, info["pid"], info["name"], info["username"]))
    for rss, pid, naam, user in sorted(lijst, reverse=True)[:n]:
        print(f"{rss/1048576:8.1f} MB  pid={pid:<7} {naam} ({user})")

top_geheugen()
```

`rss` is het fysiek gebruikte geheugen van het proces. `process_iter` met een lijst attributen is sneller dan elk attribuut los opvragen, en geeft `None` voor attributen zonder toegang.

## Luisterende poorten met proces

```python safe
import psutil

for c in psutil.net_connections(kind="inet"):
    if c.status == psutil.CONN_LISTEN:
        try:
            naam = psutil.Process(c.pid).name() if c.pid else "?"
        except psutil.NoSuchProcess:
            naam = "?"
        print(f"{c.laddr.ip}:{c.laddr.port}  pid={c.pid}  {naam}")
```

Voor het zien van processen van andere gebruikers heb je root nodig. Zonder root is `c.pid` vaak `None`. Dit komt overeen met `ss -ltnp`.

## Geheugen, swap en schijf

```python safe
import psutil

m = psutil.virtual_memory()
print(f"geheugen beschikbaar: {m.available/m.total:.0%}")
s = psutil.swap_memory()
print(f"swap in gebruik: {s.percent}%")

for deel in psutil.disk_partitions(all=False):
    try:
        u = psutil.disk_usage(deel.mountpoint)
    except PermissionError:
        continue
    print(f"{deel.mountpoint:<20} {u.percent:5.1f}% van {u.total/2**30:.1f} GiB")
```

## CPU-gebruik meten

`cpu_percent` heeft een meetinterval nodig; zonder interval geeft de eerste aanroep een betekenisloze waarde.

```python safe
import psutil
print(psutil.cpu_percent(interval=1))        # gemiddeld over 1 seconde
print(psutil.getloadavg())                   # (1, 5, 15 minuten), zoals /proc/loadavg
```

## Netwerkteller: verkeer per seconde

```python safe
import time, psutil
a = psutil.net_io_counters()
time.sleep(5)
b = psutil.net_io_counters()
print(f"in: {(b.bytes_recv-a.bytes_recv)/5/1024:.1f} KiB/s, uit: {(b.bytes_sent-a.bytes_sent)/5/1024:.1f} KiB/s")
```

## Een proces netjes stoppen (wijzigt iets)

```python danger
import psutil
for p in psutil.process_iter(["name"]):
    if p.info["name"] == "mijn-hangende-taak":
        p.terminate()                         # SIGTERM; wacht even
        p.wait(timeout=10)
```

Test eerst alleen het zoeken en afdrukken. Een naam kan op meerdere processen passen; controleer pid en gebruiker voor je iets beindigt.

## Veelvoorkomende fouten

- **`psutil.NoSuchProcess`**: het proces eindigde tussen opvragen en lezen. Vang deze uitzondering op in lussen.
- **`psutil.AccessDenied`**: onvoldoende rechten; sla het proces over.
- **`pip install` faalt met compilerfout**: ontbrekende `python3-dev` en compiler; installeer deze of gebruik een gebouwd pakket uit de distributie (`python3-psutil`).
- **Waarden verschillen van `top`**: psutil rapporteert resident memory; `top` toont meer kolommen (shared, virtueel). Vergelijk dezelfde kolom (`RES`).

## Controle achteraf

Vergelijk de uitkomst met `ps -eo pid,comm,rss --sort=-rss | head`; de top moet overeenkomen (rss in KiB).
