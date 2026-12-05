---
id: bash-xargs-parallel-batchverwerking
title: Batchverwerking en parallellisatie met xargs en GNU Parallel
category: automatisering
subcategory: bash
description: Voer commando's veilig en parallel uit over grote aantallen bestanden of servers met xargs en GNU Parallel op Linux.
kind: command
platform: Linux
difficulty: gemiddeld
tech: [Bash, GNU findutils, xargs, GNU Parallel]
tags: [bash, xargs, gnu parallel, batchverwerking, parallellisatie, null-byte, find, stdin, linux, multiprocessing, cli, automatisering]
wp: [B1-K2-W1, P2-K1-W2]
related: [bash-scriptbasis, bash-tekstverwerking-awk-sed-cut, bash-lockfile-flock-dubbele-uitvoering, bash-shellcheck-testen-kwaliteit]
status: general
errorcodes: []
source: GNU Findutils Manual | https://www.gnu.org/software/findutils/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik `xargs` of GNU `parallel` wanneer je standaard-invoer (`stdin`), zoals een lijst met paden uit `find` of servernamen uit een inventarisbestand, wilt doorgeven als argumenten aan een ander commando. Hiermee voorkom je `Argument list too long`-fouten en kun je taken over meerdere CPU-cores of netwerkverbindingen tegelijk uitvoeren.

## Kernopties en werking

Standaard splitst `xargs` invoer op witruimte en nieuwe regels, wat fout gaat bij bestandsnamen met spaties. Combineer daarom bij bestandspaden altijd `find ... -print0` met `xargs -0`.

| Optie (`xargs`) | Betekenis | Praktijkgebruik |
| :--- | :--- | :--- |
| `-0` / `--null` | Verwacht null-byte (`\0`) als scheidingsteken | Veilig verwerken van paden met spaties of vreemde tekens |
| `-r` / `--no-run-if-empty` | Voer commando niet uit als `stdin` leeg is | Voorkomt onbedoelde uitvoering zonder argumenten (GNU-extensie) |
| `-n 1` | Geef maximaal 1 argument per aanroep mee | Handig als het doelcommando slechts één item per keer accepteert |
| `-I {}` | Vervang placeholder `{}` door het invoeritem | Nodig als het argument midden in het commando moet staan |
| `-P 4` | Draai maximaal 4 processen tegelijk | Eenvoudige parallellisatie voor I/O- of netwerktaken |
| `-t` | Print elk commando naar `stderr` vóór uitvoering | Controle en debugging tijdens een batchrun |

> [!VERIFIEER] De vlag `-r` (`--no-run-if-empty`) en `-P` zijn standaard aanwezig in GNU `xargs` op Debian, Ubuntu en RHEL, maar ontbreken of werken afwijkend op sommige BSD- en BusyBox-varianten. GNU `parallel` is op de meeste distributies niet standaard geïnstalleerd en vereist het pakket `parallel`.

### Veilig bestanden opruimen of comprimeren

```bash safe
# Zoek logbestanden ouder dan 14 dagen en toon eerst welk commando uitgevoerd zou worden (dry-run met echo)
find /var/log/applicatie -type f -name "*.log" -mtime +14 -print0 | xargs -0 -r echo gzip
```

```bash change admin
# Comprimeer daadwerkelijk met maximaal 4 gelijktijdige gzip-processen
find /var/log/applicatie -type f -name "*.log" -mtime +14 -print0 | xargs -0 -r -n 1 -P 4 gzip
```

### Parallelle controles met xargs versus GNU Parallel

Bij parallelle netwerktaken kan de uitvoer van meerdere `xargs -P`-processen door elkaar lopen. GNU `parallel` buffert de uitvoer per taak zodat regels netjes bij elkaar blijven en biedt placeholders zoals `{}` (volledige waarde) en `{.}` (zonder extensie).

```bash safe
# Controleer bereikbaarheid van meerdere hosts tegelijk met xargs (4 workers)
xargs -a /etc/ansible/hosts_lijst.txt -r -I {} -P 4 ping -c 1 -W 2 {}
```

```bash safe
# Zelfde taak met GNU Parallel inclusief geordende uitvoer en voortgangsindicatie
parallel -j 4 --tag "ssh -o BatchMode=yes -o ConnectTimeout=3 beheer@{} 'uptime'" :::: /etc/ansible/hosts_lijst.txt
```

## Voorbeeld

Op beheerserver `SRV-MGMT-01.contoso.local` wil je op vier Linux-applicatieservers tegelijk de vrije schijfruimte van `/var` opvragen vanuit een tekstbestand `servers.txt`.

```bash safe
cat << 'EOF' > /tmp/servers.txt
srv-web-01.contoso.local
srv-web-02.contoso.local
srv-db-01.contoso.local
srv-app-01.contoso.local
EOF

xargs -a /tmp/servers.txt -r -I {} -P 4 sh -c '
  res=$(ssh -o BatchMode=yes -o ConnectTimeout=3 admin@{} "df -h /var | tail -n 1" 2>/dev/null)
  if [ -n "$res" ]; then
    printf "%-26s OK   %s\n" "{}" "$res"
  else
    printf "%-26s FOUT Geen SSH-verbinding\n" "{}"
  fi
'
```

 Verwachte uitvoer:

```text output
srv-web-02.contoso.local   OK   /dev/mapper/vg0-var   20G  6.4G   13G  34% /var
srv-web-01.contoso.local   OK   /dev/mapper/vg0-var   20G  8.1G   11G  43% /var
srv-db-01.contoso.local    OK   /dev/mapper/vg0-var   50G   31G   17G  65% /var
srv-app-01.contoso.local   FOUT Geen SSH-verbinding
```

Let op dat de volgorde van regels bij `-P 4` afhangt van welke server het snelst antwoordt.

## Veelvoorkomende fouten

- **`find` zonder `-print0` koppelen aan `xargs` zonder `-0`**: zodra een map of bestand een spatie bevat (bijvoorbeeld `Backup 2026.tar`), splitst `xargs` dit in twee losse paden en faalt of verwijdert het verkeerde doelwit.
- **Vergeten van `-r` bij destructieve acties**: een commando zoals `find ... | xargs rm -f` of `xargs chmod` zonder `-r` kan bij lege invoer één keer zonder paden worden aangeroepen, wat bij sommige tools foutmeldingen of ongewenst standaardgedrag oplevert.
- **Shell-variabelen vroeg expanderen in `sh -c`**: als je dubbele aanhalingstekens gebruikt rond `sh -c "..."`, expandeert je huidige shell variabelen zoals `$res` al vóórdat `xargs` start; gebruik daarom enkele aanhalingstekens rond het subshell-script.
- **Te hoge `-P`-waarde instellen**: `-P 50` tegen een database, opslagcluster of SSH-bastion veroorzaakt onnodige load of rate-limiting (`MaxStartups` in `sshd_config`). Begin conservatief met `-P 4` of `-P 8`.

## Controle achteraf

Controleer de gecombineerde exitcode van `xargs`: een exitcode van `123` betekent dat minstens één aangeroepen commando een foutcode (`1-125`) teruggaf.

```bash safe
# Controleer de exitstatus direct na een xargs-batch en tel verwerkte bestanden
echo "Exitcode vorige xargs-run: $?"
find /var/log/applicatie -type f -name "*.log.gz" -mtime +14 | wc -l
```

---
id: bash-jq-json-verwerken-cli
title: JSON-data filteren en transformeren op de CLI met jq
category: automatisering
subcategory: bash
description: Lees, filter en bouw JSON-uitvoer van REST API's, Docker en cloud-CLI's veilig op in Bash-scripts met jq.
kind: command
platform: Linux
difficulty: gemiddeld
tech: [Bash, jq, JSON, curl]
tags: [bash, jq, json, cli, api, curl, parsing, filteren, raw-output, arg, automatisering, linux]
wp: [B1-K2-W1, P2-K1-W2]
related: [bash-scriptbasis, bash-tekstverwerking-awk-sed-cut, powershell-rest-json, python-venv-pip-requests-json]
status: general
errorcodes: []
source: jqlang jq Manual | https://jqlang.org/manual/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik `jq` wanneer je gestructureerde JSON-data uit API-responses (`curl`), container-inspecties (`docker inspect`), Kubernetes of cloudtools in Bash wilt uitlezen, filteren of veilig opbouwen. In tegenstelling tot `grep`, `sed` of `awk` begrijpt `jq` geneste objecten, arrays, datatypen en escaping, waardoor scripts niet breken als JSON over één of meerdere regels is geformatteerd.

## Belangrijkste vlaggen en filters

Standaard geeft `jq` geldige JSON terug inclusief dubbele aanhalingstekens rond strings. Voor gebruik in Bash-variabelen of loops gebruik je vrijwel altijd `-r` (`--raw-output`).

| Optie / Filter | Functie | Voorbeeld |
| :--- | :--- | :--- |
| `-r` | Schrijf strings zonder omliggende JSON-quotes | `jq -r '.hostname'` |
| `-e` | Zet exitcode op niet-nul als resultaat `false` of `null` is | `jq -e '.healthy == true'` |
| `-n` | Lees geen `stdin`, maar bouw nieuwe JSON vanaf nul op | `jq -n '{host: "SRV-01"}'` |
| `--arg k v` | Geef een Bash-variabele veilig als JSON-string `$k` mee | `jq --arg ip "$IP" '.ip = $ip'` |
| `.items[]` | Itereer over alle elementen in de array `items` | `jq -r '.items[].name'` |
| `select(...)` | Houd alleen objecten over die aan een voorwaarde voldoen | `jq '.[] \| select(.ram_gb >= 8)'` |
| `@tsv` | Formatteer een array als tab-gescheiden regel voor Bash `read` | `jq -r '[.naam, .ip] \| @tsv'` |

> [!VERIFIEER] Opties zoals `--argjson` en bepaalde stringfuncties vereisen `jq` versie 1.5 of nieuwer (`jq --version`). Installeer op minimale serverimages eerst het pakket `jq` via `apt`, `dnf` of `apk`.

### JSON uitlezen en filteren uit API's

```bash safe
# Haal alleen actieve nodes op en toon naam en IP-adres als tab-gescheiden kolommen
curl -fsS https://cmdb.contoso.local/api/v1/nodes | \
  jq -r '.nodes[] | select(.status == "online") | [.hostname, .ip, .role] | @tsv'
```

### Veilig JSON-payloads opbouwen vanuit Bash-variabelen

Plak nooit Bash-variabelen rechtstreeks in een JSON-string met dubbele quotes: aanhalingstekens of backslashes in een foutmelding maken de JSON ongeldig. Gebruik altijd `-n` in combinatie met `--arg` (voor strings) of `--argjson` (voor getallen en booleans).

```bash safe
HOST="SRV-APP-01.contoso.local"
MELDING='Service "nginx" herstart na config-wijziging'
POORT=443

jq -n \
  --arg host "$HOST" \
  --arg msg "$MELDING" \
  --argjson port "$POORT" \
  '{server: $host, port: $port, message: $msg, active: true}'
```

## Voorbeeld

Een monitorscript verwerkt een lokale inventaris-export `/tmp/nodes.json` en waarschuwt voor servers waarvan het schijfgebruik boven 80 procent ligt.

```bash safe
cat << 'EOF' > /tmp/nodes.json
{
  "cluster": "prod-eu-01",
  "nodes": [
    {"name": "SRV-WEB-01", "ip": "10.20.10.11", "disk_pct": 42, "maintenance": false},
    {"name": "SRV-DB-01",  "ip": "10.20.10.21", "disk_pct": 88, "maintenance": false},
    {"name": "SRV-BAK-01", "ip": "10.20.10.31", "disk_pct": 93, "maintenance": true}
  ]
}
EOF

while IFS=$'\t' read -r naam ip pct; do
  printf "WAARSCHUWING: %-12s (%s) zit op %s%% schijfgebruik\n" "$naam" "$ip" "$pct"
done < <(
  jq -r '.nodes[]
    | select(.maintenance == false and .disk_pct > 80)
    | [.name, .ip, (.disk_pct | tostring)]
    | @tsv' /tmp/nodes.json
)
```

Verwachte uitvoer:

```text output
WAARSCHUWING: SRV-DB-01    (10.20.10.21) zit op 88% schijfgebruik
```

`SRV-BAK-01` wordt overgeslagen omdat `maintenance` op `true` staat, en `SRV-WEB-01` blijft onder de drempelwaarde.

## Veelvoorkomende fouten

- **Vergeten van `-r` bij variabele-toewijzing**: `HOST=$(jq '.name' bestand.json)` zet letterlijk `"SRV-01"` inclusief aanhalingstekens in `$HOST`, waardoor `ssh "$HOST"` of `ping "$HOST"` mislukt.
- **Ontbrekende foutcontrole op lege waarden (`null`)**: als een veld niet bestaat, print `jq -r '.veld'` standaard het woord `null` met exitcode `0`. Gebruik `jq -er '.veld // empty'` of `-e` zodat het script merkt dat het veld ontbreekt.
- **Dubbele quotes rond het `jq`-filter gebruiken**: in `jq ".nodes[] | select(.ip == \"$IP\")"` botsen Bash-expansie en `jq`-variabelen snel met elkaar. Houd het `jq`-filter tussen enkele quotes en geef variabelen door via `--arg`.
- **Onveilige `for`-loop over `jq`-uitvoer**: `for x in $(jq -r '.items[].title' ...)` breekt zodra een titel spaties bevat. Lees regels in met `while IFS= read -r` of `@tsv`.

## Controle achteraf

Valideer zowel de syntaxis van een gegenereerd JSON-bestand als de aanwezigheid van verplichte velden met `jq -e`.

```bash safe
# Geeft exitcode 0 als de JSON geldig is én de array nodes minstens 1 item bevat
jq -e '.nodes | length > 0' /tmp/nodes.json >/dev/null && echo "JSON-validatie geslaagd"
```

---
id: bash-shellcheck-testen-kwaliteit
title: Bash-scripts statisch analyseren en testen met ShellCheck
category: automatisering
subcategory: bash
description: Spoor quote-fouten, onveilige variabelen en portabiliteitsproblemen vroegtijdig op in shellscripts met ShellCheck en bash -n.
kind: procedure
platform: Linux
difficulty: beginner
tech: [Bash, ShellCheck, POSIX sh, Git]
tags: [bash, shellcheck, linting, statische analyse, testen, kwaliteit, debugging, set -euo pipefail, ci-cd, sc2086, linux]
wp: [B1-K2-W1, P2-K1-W2, P2-K2-W1]
related: [bash-scriptbasis, bash-functies-arrays-getopts, git-basis-versiebeheer-scripts, ci-cd-github-actions-basis]
status: general
errorcodes: []
source: ShellCheck Wiki and Documentation | https://www.shellcheck.net/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik `shellcheck` en de ingebouwde controleopties van `bash` voordat je een beheerscript in productie neemt of commit naar Git. Shell-scripts falen pas tijdens uitvoering op het exacte pad dat wordt geraakt; statische analyse vangt niet-gequote variabelen, tikfouten in variabelenamen en kapotte condities vooraf af zonder het script daadwerkelijk uit te voeren.

## Controlelagen voor shellscripts

Combineer syntaxiscontrole, statische analyse en strikte foutafhandeling voor betrouwbare automatisering:

| Hulpmiddel / Commando | Wat het controleert | Uitvoeren tijdens |
| :--- | :--- | :--- |
| `bash -n script.sh` | Alleen pure syntaxisfouten (bijv. ontbrekende `fi` of `done`) | Snelle eerste check op elke server |
| `shellcheck script.sh` | Quoting, ongebruikte variabelen, subshell-valkuilen, POSIX-regels | Lokaal ontwikkelen, pre-commit en CI/CD |
| `shellcheck -x script.sh` | Volgt ook ingeladen hulpbestanden via `source` of `.` | Scripts met gedeelde configuratiebestanden |
| `shellcheck -S warning` | Toont alleen `warning` en `error` (negeert `info`/`style`) | Gefaseerde opschoning van oudere scripts |
| `bash -x script.sh` | Print elke geëxpandeerde opdrachtregel tijdens uitvoering | Gericht debuggen in een testomgeving |

> [!VERIFIEER] Het pakket heet op Debian/Ubuntu en Fedora `shellcheck`, maar op RHEL/Rocky/AlmaLinux komt dit pakket doorgaans uit de EPEL-repository (`dnf install epel-release && dnf install ShellCheck`). Let op het hoofdlettergebruik van de pakketnaam op RHEL-derivaten.

### Veelvoorkomende ShellCheck-codes begrijpen

- **`SC2086`**: variabele zonder dubbele quotes, waardoor word-splitting en wildcard-expansie (`*`) optreden.
- **`SC2155`**: `local var=$(cmd)` maskeert de exitcode van `cmd` omdat `local` zelf bijna altijd exitcode `0` geeft; splits declaratie en toewijzing.
- **`SC2164`**: `cd /pad` zonder foutafhandeling (`|| exit 1`), waardoor het script bij een ontbrekende map in de verkeerde directory verder draait.
- **`SC2034`**: variabele krijgt een waarde maar wordt nergens gelezen (vaak een tikfout in de naam).

### Praktische werkstroom en gerichte uitzonderingen

```bash safe
# Controleer syntaxis en voer daarna volledige ShellCheck-analyse uit op alle scripts
bash -n /opt/scripts/backup-db.sh
shellcheck -x /opt/scripts/*.sh
```

Moet je in een zeldzaam geval bewust een regel negeren (bijvoorbeeld expres splitten op spaties voor extra vlaggen), documenteer dat dan direct boven de betreffende regel met een `# shellcheck disable=...`-directive en een korte reden, nooit blind boven het hele bestand.

```bash safe
#!/usr/bin/env bash
set -euo pipefail

EXTRA_OPTS="-v --numeric-ids"
# shellcheck disable=SC2086 # Bewuste splitsing van losse rsync-opties
rsync $EXTRA_OPTS /srv/data/ backup@10.20.10.50:/srv/backup/
```

## Voorbeeld

Hieronder zie je een foutief onderhoudsscript `/tmp/cleanup-oud.sh` voor server `SRV-FILE-01.contoso.local` en wat `shellcheck` rapporteert.

```bash safe
cat << 'EOF' > /tmp/cleanup-oud.sh
#!/bin/bash
DOELMAP=/srv/shares/afdeling verkoop/temp
cd $DOELMAP
local_count=$(ls *.tmp 2>/dev/null | wc -l)
rm -f $DOELMAP/*.tmp
EOF

shellcheck /tmp/cleanup-oud.sh || true
```

Verwachte uitvoer:

```text output
In /tmp/cleanup-oud.sh line 2:
DOELMAP=/srv/shares/afdeling verkoop/temp
                             ^-----^ SC2223 (warning): This default assignment may cause DoS... / syntax: quote spaces!

In /tmp/cleanup-oud.sh line 3:
cd $DOELMAP
^---------^ SC2164 (warning): Use 'cd ... || exit' or 'cd ... || return' in case cd fails.
   ^------^ SC2086 (info): Double quote to prevent globbing and word splitting.

In /tmp/cleanup-oud.sh line 4:
local_count=$(ls *.tmp 2>/dev/null | wc -l)
^---------^ SC2034 (warning): local_count appears unused. Verify use (or export if used externally).
```

Na het plaatsen van quotes rond `"$DOELMAP"`, het toevoegen van `cd "$DOELMAP" || exit 1` en het verwijderen of gebruiken van `local_count` geeft `shellcheck` geen meldingen meer en exitcode `0`.

## Veelvoorkomende fouten

- **Ontbrekende shebang bovenin het bestand**: zonder `#!/usr/bin/env bash` of `#!/bin/sh` weet ShellCheck niet voor welke shell-dialect het moet toetsen (`SC2148`) en mist het Bash-specifieke controles.
- **Alleen op `bash -n` vertrouwen**: `bash -n` keurt `rm -rf $ONBEKEND_PAD/*` volledig goed omdat het syntactisch geldig is, terwijl ShellCheck en `set -u` dit risico wel aanwijzen.
- **Globale `# shellcheck disable=all` of lange disable-lijsten kopiëren**: hiermee schakel je de vangrail uit voor nieuwe wijzigingen verderop in het script.
- **`bash -x` draaien met wachtwoorden of tokens in variabelen**: trace-uitvoer schrijft geëxpandeerde geheimen rechtstreeks naar het scherm of CI-logboek.

## Controle achteraf

Neem onderstaande controle op als vaste kwaliteitspoort lokaal of in je CI-pipeline; een exitcode `0` bevestigt dat geen enkel script openstaande bevindingen bevat.

```bash safe
# Valideer gecorrigeerd script op zowel syntaxis als ShellCheck-regels
bash -n /tmp/cleanup-oud.sh && shellcheck -x /tmp/cleanup-oud.sh && echo "Kwaliteitscheck OK"
```

---
id: bash-here-doc-herestring-redirection
title: Here-documents, here-strings en bestandsredirection in Bash
category: automatisering
subcategory: bash
description: Genereer meerregelige configuratiebestanden en stuur standaard-invoer, -uitvoer en foutstromen nauwkeurig aan in Bash.
kind: concept
platform: Linux
difficulty: beginner
tech: [Bash, Linux, tee, OpenSSH]
tags: [bash, heredoc, here-document, here-string, redirection, eof, tee, stdin, stdout, stderr, configuratiebeheer, linux]
wp: [B1-K2-W1, B1-K3-W1]
related: [bash-scriptbasis, bash-jq-json-verwerken-cli, bash-shellcheck-testen-kwaliteit, ansible-concept-playbook]
status: general
errorcodes: []
source: GNU Bash Reference Manual - Redirections | https://www.gnu.org/software/bash/manual/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik here-documents (`<<`), here-strings (`<<<`) en bestandsdescriptoren (`1>`, `2>`, `&>`) om vanuit een Bash-script nette meerregelige configuratiebestanden te schrijven, blokken commando's via SSH uit te voeren of reguliere uitvoer en foutmeldingen gescheiden naar logbestanden te sturen.

## Overzicht van redirection- en invoervormen

Elke Linux-taak opent standaard drie stromen: `0` (`stdin`), `1` (`stdout`) en `2` (`stderr`). De volgorde van omleidingen op een regel bepaalt waar elke stroom terechtkomt.

| Constructie | Werking | Wanneer gebruiken |
| :--- | :--- | :--- |
| `<< EOF ... EOF` | Meerregelige invoer mét variabele- en commando-expansie | Dynamische templates met bijv. `$HOSTNAME` of `$IP_ADRES` |
| `<< 'EOF' ... EOF` | Meerregelige invoer zónder expansie (letterlijke tekst) | Scripts, systemd-units of Nginx-configs met eigen `$`-tekens |
| `<<- EOF ... EOF` | Negeert voorloop-tabs (geen spaties!) in het blok en bij `EOF` | Leesbaar inspringen binnen `if`-blokken of functies |
| `<<< "$VAR"` | Here-string: geeft één string plus newline op `stdin` | Vermijdt een subshell-pipe zoals `echo "$VAR" \| cmd` |
| `> bestand 2>&1` | Stuurt `stdout` naar bestand en koppelt `stderr` aan dezelfde bestemming | Volledige cron- of scriptlogging vastleggen (POSIX-compatibel) |
| `\| tee /pad` | Schrijft naar scherm én bestand tegelijk (met `sudo tee` als root) | Configuraties wegschrijven naar `/etc` zonder root-subshell |

> [!VERIFIEER] De verkorte schrijfwijze `&> bestand` en here-strings (`<<<`) werken in `bash` en `zsh`, maar zijn geen onderdeel van strikte POSIX `/bin/sh` (zoals `dash` op Debian/Ubuntu). Gebruik in `/bin/sh`-scripts altijd `> bestand 2>&1`.

### Verschil tussen wel en geen quotes rond de delimiter

Dit is het belangrijkste aandachtspunt bij configuratiegeneratie: zonder aanhalingstekens rond `EOF` vervangt je huidige Bash-sessie elke `$variabele` en `$(commando)` direct. Met `'EOF'` blijft alles letterlijk behouden.

```bash change admin
# Schrijf als beheerder een Nginx-snippet weg waarin $host en $remote_addr letterlijk moeten blijven staan
sudo tee /etc/nginx/conf.d/proxy-headers.conf >/dev/null << 'EOF'
proxy_set_header Host $host;
proxy_set_header X-Real-IP $remote_addr;
EOF
```

Waarom `sudo tee` in plaats van `sudo cat > /etc/...`? Bij `sudo cat > /etc/bestand` opent je eigen (niet-root) shell eerst het uitvoerbestand via `>`, wat mislukt met `Permission denied` voordat `sudo` überhaupt start.

### Here-string gebruiken zonder extra proces

```bash safe
# Lees IP en poort rechtstreeks in variabelen vanuit een string in dezelfde shell
ADRES="10.20.10.5:8443"
IFS=':' read -r SERVER_IP SERVER_PORT <<< "$ADRES"
printf "Host=%s Poort=%s\n" "$SERVER_IP" "$SERVER_PORT"
```

## Voorbeeld

Een provisioningscript genereert op `SRV-APP-02.contoso.local` (`10.20.10.15`) een lokaal statusbestand waarin twee variabelen uit het script worden ingevuld, terwijl een dollarteken voor een prijs of shellvariabele geëscaped kan worden of via een tweede blok letterlijk blijft.

```bash safe
NODE_NAAM="SRV-APP-02.contoso.local"
BEHEER_IP="10.20.10.15"

cat << EOF > /tmp/motd-preview.txt
==================================================
 Systeem  : ${NODE_NAAM}
 Beheer-IP: ${BEHEER_IP}
 Omgeving : Productie Contoso
 Let op   : Controleer \$HOME/onderhoud.log voor wijzigingen
==================================================
EOF

cat /tmp/motd-preview.txt
```

Verwachte uitvoer:

```text output
==================================================
 Systeem  : SRV-APP-02.contoso.local
 Beheer-IP: 10.20.10.15
 Omgeving : Productie Contoso
 Let op   : Controleer $HOME/onderhoud.log voor wijzigingen
==================================================
```

## Veelvoorkomende fouten

- **Ongequote `<< EOF` gebruiken voor externe scripts of Nginx/PHP-bestanden**: variabelen zoals `$uri`, `$1` of `$(date)` worden op het moment van aanmaken al leeggetrokken of uitgevoerd door je lokale shell. Gebruik standaard `<< 'EOF'` tenzij je expliciet template-variabelen wilt invullen.
- **Spaties vóór of achter het sluitende `EOF`**: de sluitregel moet exact `EOF` zijn vanaf kolom 1 zonder spaties erachter; anders loopt Bash door tot het einde van je script met `warning: here-document delimited by end-of-file`.
- **Verkeerde volgorde bij foutomleiding (`2>&1 > log.txt`)**: hiermee gaat `stderr` naar waar `stdout` op dát moment heen wees (het scherm) en gaat daarna pas `stdout` naar `log.txt`. Zet altijd eerst `> log.txt` en daarna `2>&1`.
- **Spaties gebruiken bij `<<- EOF`**: de `-`-variant verwijdert uitsluitend echte tab-tekens (`\t`), geen spaties die een code-editor automatisch heeft ingevoegd.

## Controle achteraf

Controleer na het genereren van een configuratiebestand altijd of geen variabelen per ongeluk zijn leeggevallen (zoals lege `Host ;`-regels) en valideer de dienstconfiguratie.

```bash safe
# Controleer de gegenereerde inhoud en verifieer dat er geen onbedoeld lege toewijzingen staan
cat -n /tmp/motd-preview.txt
grep -E '\$HOME|10\.20\.10\.15' /tmp/motd-preview.txt
```

---
id: bash-lockfile-flock-dubbele-uitvoering
title: Dubbele scriptuitvoering voorkomen met flock en lockfiles
category: automatisering
subcategory: bash
description: Gebruik kernel-gebaseerde bestandslocks met flock zodat cronjobs en onderhoudsscripts elkaar nooit overlappen bij vertraging.
kind: script
platform: Linux
difficulty: gemiddeld
tech: [Bash, util-linux, flock, cron, systemd]
tags: [bash, flock, lockfile, mutex, cron, dubbele uitvoering, concurrency, race condition, file descriptor, trap, linux]
wp: [B1-K2-W1, B1-K3-W2, P2-K1-W2]
related: [bash-scriptbasis, bash-xargs-parallel-batchverwerking, bash-shellcheck-testen-kwaliteit, python-systeembeheer]
status: general
errorcodes: []
source: util-linux flock(1) Manual Page | https://man7.org/linux/man-pages/man1/flock.1.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik `flock` om te garanderen dat van een periodiek script (zoals een back-up-, rsync- of importtaak in `cron`) altijd hooguit één instantie tegelijk draait. Als een eerdere run door trage opslag of netwerkvertraging langer duurt dan het cron-interval, voorkomt een kernel-lock dat een tweede proces dezelfde bestanden of tabellen tegelijk muteert.

## Waarom flock in plaats van een handmatig PID-bestand?

Een klassiek `if [ -f /tmp/run.lock ]; then ... touch /tmp/run.lock`-patroon heeft twee bekende gebreken: tussen het testen en aanmaken zit een race condition, en na een crash of `kill -9` blijft een wees-lockbestand achter waardoor volgende runs blijvend blokkeren. `flock` koppelt de lock aan een open file descriptor in de Linux-kernel: zodra het proces stopt of crasht, geeft de kernel de lock direct en automatisch vrij.

| Optie (`flock`) | Gedrag | Toepassing |
| :--- | :--- | :--- |
| `-n` / `--nonblock` | Faal direct als de lock al bezet is (wacht niet) | Cronjobs die een drukke ronde veilig mogen overslaan |
| `-w 30` / `--wait 30` | Wacht maximaal 30 seconden tot de lock vrijkomt | Taken die kort op elkaar mogen wachten in een wachtrij |
| `-E 75` | Geef specifieke exitcode (bijv. `75` `EX_TEMPFAIL`) bij bezette lock | Onderscheid maken tussen "al bezig" en een echte scriptfout |
| `-s` / `--shared` | Gedeelde leeslock (meerdere lezers, geen exclusieve schrijver) | Rapportagescripts die niet tijdens een schrijftaak mogen starten |
| `-x` / `--exclusive` | Exclusieve schrijflock (standaardgedrag) | Back-ups, synchronisaties en migraties |

> [!VERIFIEER] De vlag `-E` (`--conflict-exit-code`) maakt deel uit van `util-linux` op moderne Linux-systemen. Plaats lockbestanden bij systeemscripts bij voorkeur in `/run/lock/` (tmpfs, verdwijnt bij reboot) en alleen voor niet-root gebruikers in `/tmp` of `$XDG_RUNTIME_DIR`. Voor netwerkshares (NFS/SMB) kan advisory locking afhankelijk van mount-opties onbetrouwbaar zijn; plaats het lockbestand daarom altijd op een lokaal bestandssysteem.

### Patroon 1: Direct als wrapper in crontab

Voor bestaande commando's of scripts kun je `flock` zonder codewijziging voor het commando in `crontab` plaatsen:

```bash change admin
# Elke 5 minuten synchroniseren; sla over (exitcode 0 via wrapper of meld 75) als vorige run nog loopt
*/5 * * * * /usr/bin/flock -n -E 0 /run/lock/rsync-mirror.lock /usr/local/sbin/sync-mirror.sh >> /var/log/sync-mirror.log 2>&1
```

### Patroon 2: Zelf-lockend Bash-script via een file descriptor

Wil je dat het script ook bij handmatige uitvoering door een beheerder zichzelf beschermt, open dan binnen het script een vaste file descriptor (bijvoorbeeld `200`) op het lockbestand:

```bash safe
#!/usr/bin/env bash
set -euo pipefail

LOCKFILE="/tmp/contoso-export.lock"
exec 200>"$LOCKFILE"

if ! flock -n 200; then
  echo "[$(date -Is)] OVERSLAGEN: Er draait al een instantie van $0." >&2
  exit 75
fi

echo "[$(date -Is)] START: Export gestart op $(hostname) (PID $$)"
# Plaats hier de eigenlijke verwerking
```

## Voorbeeld

Op `SRV-BAK-01.contoso.local` testen we gelijktijdige uitvoering door een eerste proces op de achtergrond 3 seconden de lock te laten vasthouden en direct daarna een tweede aanroep te doen.

```bash safe
cat << 'EOF' > /tmp/test-sync.sh
#!/usr/bin/env bash
set -euo pipefail

exec 200>"/tmp/srv-bak-01-sync.lock"
if ! flock -n 200; then
  echo "SRV-BAK-01: Taak overgeslagen, lock is al in gebruik."
  exit 75
fi

echo "SRV-BAK-01: Lock verkregen door proces, start synchronisatie naar 10.20.10.50..."
sleep 2
echo "SRV-BAK-01: Synchronisatie voltooid, lock wordt vrijgegeven."
EOF
chmod +x /tmp/test-sync.sh

/tmp/test-sync.sh &
PID1=$!
sleep 0.3
/tmp/test-sync.sh || echo "Tweede start netjes geweigerd met exitcode $?"
wait "$PID1"
```

Verwachte uitvoer:

```text output
SRV-BAK-01: Lock verkregen door proces, start synchronisatie naar 10.20.10.50...
SRV-BAK-01: Taak overgeslagen, lock is al in gebruik.
Tweede start netjes geweigerd met exitcode 75
SRV-BAK-01: Synchronisatie voltooid, lock wordt vrijgegeven.
```

## Veelvoorkomende fouten

- **Het lockbestand aan het einde van het script verwijderen (`rm -f "$LOCKFILE"`)**: dit veroorzaakt juist een race condition! Terwijl proces A het pad verwijdert, kan proces B een nieuw bestand met dezelfde naam maar een andere *inode* aanmaken en locken, waarna proces C óók kan starten. Laat het lege lockbestand gewoon staan.
- **Lockbestand op een NFS- of CIFS-mount zetten**: zet het lockbestand altijd lokaal in `/run/lock` of `/tmp`, zelfs als het script zelf bestanden op een netwerkshare bewerkt.
- **Achtergrondprocessen starten die file descriptor `200` erven**: start je binnen een gelockt script een langlevende daemon op de achtergrond, dan erft dat kindproces fd `200` en blijft de lock bezet nadat je script klaar is. Sluit de fd voor dat kindproces af met `daemon-cmd 200>&- &`.
- **Geen `-n` of `-w` opgeven bij een 1-minuut-cronjob**: zonder timeout wacht elke nieuwe cron-instantie oneindig in de rij, waardoor bij een hangende netwerkverbinding tientallen wachtende processen zich opstapelen.

## Controle achteraf

Met `lslocks` (onderdeel van `util-linux`) controleer je live welke processen op dit moment een actieve `flock`-vergrendeling vasthouden op het systeem.

```bash safe
# Toon actieve bestandslocks en test of het lockbestand nu weer vrij verkrijgbaar is
lslocks | grep -E 'COMMAND|sync\.lock' || true
flock -n /tmp/srv-bak-01-sync.lock true && echo "Lock is vrij"
```
