---
id: bash-curl-api-statuschecks-retries
title: API-statuschecks en retries met curl in Bash
category: automatisering
subcategory: Bash
description: Controleer HTTP-endpoints geautomatiseerd met curl, timeouts, herhaalpogingen en heldere exitcodes voor monitoring en beheer.
kind: script
platform: Linux (Bash)
difficulty: gemiddeld
tech: [Bash, Linux]
tags: [curl, api, http, statuscode, retry, healthcheck, monitoring, timeout, rest, automatisering, bash]
wp: [P2-K1-W2, B1-K2-W2]
related: [bash-scriptbasis, exitcodes-foutafhandeling, bash-systemd-service-wrapper-logging, bash-mktemp-veilige-tijdelijke-bestanden]
status: practice
errorcodes: []
source: GNU Bash Reference Manual & Linux man-pages | https://www.gnu.org/software/bash/manual/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Bash-script maken dat één of meer HTTP- of REST-endpoints betrouwbaar controleert op beschikbaarheid en statuscode, met timeouts en automatische retries bij tijdelijke netwerk- of serverstoringen.

## Belangrijkste curl-opties voor statuschecks

Zonder timeouts kan `curl` minutenlang blijven hangen en een geautomatiseerde taak blokkeren. Combineer daarom altijd verbindings- en totaaltijdslimieten met gerichte retry-opties.

| Optie | Functie | Aanbevolen gebruik |
| --- | --- | --- |
| `-sS` | Verbergt voortgangsbalk, toont wel foutmeldingen | Standaard in scripts |
| `--connect-timeout 5` | Max. 5 sec wachten op TCP/TLS-verbinding | Voorkomt vastlopers |
| `--max-time 15` | Max. totale duur van één poging | Houdt script voorspelbaar |
| `--retry 3` | Herhaalt tijdelijke fouten (o.a. 5xx, timeouts) | Vangt korte hikken op |
| `--retry-delay 2` | Wacht 2 sec tussen herhaalpogingen | Voorkomt overbelasting |
| `-o /dev/null` | Negeert de response-body | Alleen statuscode nodig |
| `-w '%{http_code}'` | Schrijft alleen de HTTP-statuscode naar stdout | Makkelijk te testen in `if` |

## Script voor geautomatiseerde healthchecks

Het onderstaande script controleert een lijst met endpoints, voert retries uit bij tijdelijke fouten en geeft exitcode `0` terug als alle endpoints met een `2xx`-status reageren, of `1` zodra er één faalt.

```bash safe
#!/usr/bin/env bash
set -euo pipefail

ENDPOINTS=(
  "https://status.example.internal/health"
  "https://api.example.internal/v1/ping"
)
CONNECT_TIMEOUT=5
MAX_TIME=12
RETRIES=3
RETRY_DELAY=2
FOUTEN=0
ERR_BESTAND="$(mktemp)"
trap 'rm -f -- "$ERR_BESTAND"' EXIT

check_endpoint() {
  local url="$1"
  local code
  code="$(curl -sS -o /dev/null -w '%{http_code}' \
    --connect-timeout "$CONNECT_TIMEOUT" \
    --max-time "$MAX_TIME" \
    --retry "$RETRIES" \
    --retry-delay "$RETRY_DELAY" \
    --retry-all-errors \
    "$url" 2>"$ERR_BESTAND" || printf '000')"

  if [[ "$code" =~ ^2[0-9]{2}$ ]]; then
    printf '[OK]   %s -> HTTP %s\n' "$url" "$code"
  else
    local err
    err="$(tr '\n' ' ' < "$ERR_BESTAND" 2>/dev/null || true)"
    printf '[FOUT] %s -> HTTP %s (%s)\n' "$url" "$code" "${err:-geen detail}" >&2
    FOUTEN=$((FOUTEN + 1))
  fi
}

for url in "${ENDPOINTS[@]}"; do
  check_endpoint "$url"
done

exit $(( FOUTEN > 0 ? 1 : 0 ))
```

### Snelle eenmalige check vanaf de terminal

```bash safe
curl -fsS --connect-timeout 5 --max-time 10 -o /dev/null -w 'HTTP %{http_code} in %{time_total}s\n' https://api.example.internal/v1/ping
```

## Voorbeeld

Uitvoer wanneer één endpoint gezond is en een tweede na drie herhaalpogingen een `503`-fout blijft geven:

```text output
[OK]   https://status.example.internal/health -> HTTP 200
[FOUT] https://api.example.internal/v1/ping -> HTTP 503 (curl: (22) The requested URL returned error: 503)
```

## Veelvoorkomende fouten

- **`-f` (`--fail`) en `-w '%{http_code}'` door elkaar halen:** met `-f` geeft `curl` bij `4xx`/`5xx` een non-zero exitcode; vang dat op met `|| true` of laat `-f` weg en controleer de statuscode zelf.
- **`--retry-all-errors` op oudere curl-versies:** deze vlag werkt vanaf `curl` 7.71; op oudere Linux-distributies gebruik je `--retry-connrefused` of een eigen `for`-lus met `sleep`.
- **SSL-certificaatfouten negeren met `-k`:** gebruik `-k` (`--insecure`) nooit in productie; voeg liever de eigen CA toe met `--cacert /pad/naar/ca.crt`.
- **Geen `--max-time` instellen:** als een server wel verbindt maar geen antwoord stuurt, blijft `curl` zonder `--max-time` oneindig wachten.

## Controle achteraf

Voer het script handmatig uit en controleer direct de exitcode met `echo $?`:

```bash safe
bash -n /usr/local/bin/check-apis.sh
/usr/local/bin/check-apis.sh
echo "Exitcode: $?"
```

Bij gezonde endpoints is de exitcode `0`. Test ook bewust een onbereikbare URL of een `503`-endpoint om te verifiëren dat de retry-vertraging werkt en de exitcode `1` wordt.
---
id: bash-rsync-incrementele-rotatie-hardlinks
title: Incrementele back-ups met rsync, hardlinks en rotatie
category: automatisering
subcategory: Bash
description: Maak ruimtebesparende dagelijkse snapshot-back-ups met rsync --link-dest, hardlinks en automatische opschoning van oude versies.
kind: script
platform: Linux (Bash)
difficulty: gemiddeld
tech: [Bash, Linux]
tags: [rsync, backup, hardlink, link-dest, incrementeel, snapshot, rotatie, retentie, opslag, automatisering, bash]
wp: [P2-K1-W2, B1-K2-W2]
related: [linux-tar-gzip-rsync-archiveren, bash-backup-cron, exitcodes-foutafhandeling, bash-mktemp-veilige-tijdelijke-bestanden]
status: practice
errorcodes: []
source: GNU Bash Reference Manual & Linux man-pages | https://www.gnu.org/software/bash/manual/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Dagelijks een volledige herstelbare snapshot-map maken van een bronmap, waarbij ongewijzigde bestanden via hardlinks (`--link-dest`) geen extra schijfruimte innemen en oude snapshots automatisch worden geroteerd.

## Hoe hardlink-snapshots werken

Elke back-up komt in een map met datumstempel (bijvoorbeeld `2026-12-06_0200`). Met `--link-dest` vergelijkt `rsync` elk bestand met de vorige back-up (`latest`). Is een bestand identiek, dan maakt `rsync` een hardlink naar dezelfde inode; is het gewijzigd, dan wordt een nieuwe kopie geschreven.

| Onderdeel | Werking | Let op |
| --- | --- | --- |
| `-aH` | Behoudt rechten, tijdstempels, symlinks en bestaande hardlinks | Vereist POSIX-bestandssysteem (ext4, XFS, Btrfs) |
| `--delete` | Zorgt dat verwijderde bronbestanden niet in de nieuwe snapshot staan | Oude snapshots blijven ongewijzigd |
| `--link-dest="$LATEST"` | Koppelt ongewijzigde bestanden aan vorige snapshot | Pad moet absoluut zijn (of relatief aan doelmap) |
| `ln -sfn` | Verplaatst de `latest`-symlink pas na succesvolle back-up | Voorkomt dat een half gelukte run als basis dient |
| Rotatie (`find` / `tail`) | Verwijdert snapshots ouder dan de retentiegrens | Schijfruimte komt pas vrij als de laatste hardlink weg is |

## Back-upscript met rotatie

```bash change admin
#!/usr/bin/env bash
set -euo pipefail

BRON="/srv/data/"
DOEL_BASIS="/mnt/backup/data"
RETENTIE=7
STEMPEL="$(date '+%Y-%m-%d_%H%M%S')"
NIEUW="${DOEL_BASIS}/${STEMPEL}"
IN_BEWERKING="${DOEL_BASIS}/.${STEMPEL}.partial"
LATEST="${DOEL_BASIS}/latest"

mkdir -p "$DOEL_BASIS"

RSYNC_OPTS=(-aH --delete --numeric-ids --stats)
if [[ -d "$LATEST" ]]; then
  RSYNC_OPTS+=(--link-dest="$(readlink -f "$LATEST")")
fi

# Schrijf eerst naar een tijdelijke map; hernoem pas bij volledige slaagkans
rsync "${RSYNC_OPTS[@]}" "$BRON" "$IN_BEWERKING/"
mv "$IN_BEWERKING" "$NIEUW"
ln -sfn "$NIEUW" "$LATEST"

# Bewaar alleen de nieuwste $RETENTIE snapshots (mapnamen met YYYY-MM-DD_*)
mapfile -t OUD < <(find "$DOEL_BASIS" -maxdepth 1 -mindepth 1 -type d -name '20??-??-??_*' | sort | head -n -"$RETENTIE")
for map in "${OUD[@]}"; do
  rm -rf -- "$map"
done
```

### Dry-run uitvoeren vóór ingebruikname

Voeg tijdelijk `--dry-run` (`-n`) en `--itemize-changes` (`-i`) toe om te controleren welke bestanden gekopieerd of gelinkt worden:

```bash safe
rsync -aHn -i --delete --link-dest="$(readlink -f /mnt/backup/data/latest)" /srv/data/ /tmp/test-snapshot/
```

## Voorbeeld

Uitvoer van `du -sh` over drie opeenvolgende snapshots laat zien dat snapshot 2 en 3 alleen het verschil in schijfruimte gebruiken:

```text output
4.2G    /mnt/backup/data/2026-12-04_020001
18M     /mnt/backup/data/2026-12-05_020001
24M     /mnt/backup/data/2026-12-06_020001
```

## Veelvoorkomende fouten

- **Schuine streep (`/`) vergeten achter `BRON`:** `/srv/data/` kopieert de inhoud van `data`, terwijl `/srv/data` een extra submap `data` aanmaakt in de snapshot.
- **Relatief pad bij `--link-dest`:** `rsync` interpreteert relatieve `--link-dest`-paden vanaf de doelmap, niet vanaf de huidige werkmap. Gebruik daarom `readlink -f` voor een absoluut pad.
- **Doel op FAT32 of NTFS/SMB zonder hardlink-ondersteuning:** hardlinks werken niet op FAT32 en vaak niet over SMB; gebruik ext4/XFS of draai `rsync` over SSH op een Linux-back-upserver.
- **Onvolledige back-up als `latest` instellen:** door eerst naar `.partial` te schrijven en pas na succes te hernoemen, blijft `latest` altijd naar een consistente snapshot wijzen.

## Controle achteraf

Controleer of de symlink correct staat, of bestanden daadwerkelijk gedeelde inodes hebben (`stat`) en wat het echte schijfverbruik is:

```bash safe
ls -ld /mnt/backup/data/latest
du -sh /mnt/backup/data/20*
stat -c '%i %h %n' /mnt/backup/data/latest/voorbeeld.conf
```

Een link-count (`%h`) groter dan `1` bevestigt dat het bestand als hardlink wordt gedeeld tussen meerdere snapshots.
---
id: bash-systemd-service-wrapper-logging
title: Bash-wrapper voor systemd-services met gestructureerde logging
category: automatisering
subcategory: Bash
description: Schrijf een robuuste Bash-wrapper met flock-vergrendeling, journald-logging en schone exitcodes voor systemd-services en timers.
kind: procedure
platform: Linux (Bash)
difficulty: gemiddeld
tech: [Bash, Linux]
tags: [systemd, service, timer, wrapper, logging, logger, journald, journalctl, flock, daemon, bash]
wp: [P2-K1-W2, B1-K2-W2]
related: [bash-scriptbasis, exitcodes-foutafhandeling, bash-curl-api-statuschecks-retries, bash-mktemp-veilige-tijdelijke-bestanden]
status: practice
errorcodes: []
source: GNU Bash Reference Manual & Linux man-pages | https://www.gnu.org/software/bash/manual/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een bestaand beheerscript netjes verpakken in een Bash-wrapper voor `systemd`, met gestructureerde logregels in `journald`, bescherming tegen dubbele gelijktijdige uitvoering (`flock`) en voorspelbare exitcodes.

## Waarom een wrapper voor systemd

Wanneer een script via een `systemd`-service of timer draait, is er geen interactieve terminal. Een wrapper zorgt voor een schoon pad (`PATH`), eenduidige logtags, een lockfile tegen overlappende runs en een `trap` die altijd vastlegt hoe en waarom het script eindigde.

| Component | Rol in de wrapper | Voordeel bij beheer |
| --- | --- | --- |
| `flock -n` | Voorkomt dat twee instanties tegelijk lopen | Geen corrupte data bij trage runs |
| `logger -t` of `stdout` | Stuurt meldingen met tag en ernst naar `journald` | Filterbaar met `journalctl -u` en `-p` |
| `trap on_exit EXIT` | Logt eindstatus en looptijd bij elke uitgang | Direct zichtbaar bij fout of timeout |
| `EnvironmentFile` | Laadt configuratie buiten het script om | Geen wachtwoorden in Git of code |
| `Type=oneshot` | Wacht tot taak klaar is (ideaal bij timers) | Juiste status (`active`/`failed`) in systemd |

## Stappenplan en wrapper-script

### 1. Wrapper plaatsen in `/usr/local/libexec/`

```bash change admin
#!/usr/bin/env bash
set -euo pipefail

readonly SERVICE_NAAM="inventaris-sync"
readonly LOCK_BESTAND="/run/lock/${SERVICE_NAAM}.lock"
START_TIJD="$(date +%s)"

log_info() { printf '<6>[%s] %s\n' "$SERVICE_NAAM" "$*"; }
log_err()  { printf '<3>[%s] FOUT: %s\n' "$SERVICE_NAAM" "$*" >&2; }

on_exit() {
  local rc=$?
  local duur=$(( $(date +%s) - START_TIJD ))
  if [[ "$rc" -eq 0 ]]; then
    log_info "Voltooid in ${duur}s (exitcode 0)"
  else
    log_err "Afgebroken na ${duur}s met exitcode ${rc}"
  fi
}
trap on_exit EXIT

exec 9>"$LOCK_BESTAND"
if ! flock -n 9; then
  log_err "Vorige uitvoering is nog actief; deze run wordt overgeslagen"
  exit 0
fi

log_info "Start taak als gebruiker $(id -un)"
/usr/local/bin/sync-inventaris.sh
```

De prefixen `<6>` (info) en `<3>` (error) zijn syslog-prioriteiten die `systemd` automatisch herkent wanneer `SyslogLevelPrefix=true` (standaard) actief is.

### 2. Bijbehorende systemd-unit aanmaken

Sla dit bestand op als `/etc/systemd/system/inventaris-sync.service` en herlaad `systemd` met `sudo systemctl daemon-reload`:

```bash change admin
cat <<'EOF' | sudo tee /etc/systemd/system/inventaris-sync.service >/dev/null
[Unit]
Description=Periodieke inventaris-synchronisatie
After=network-online.target
Wants=network-online.target

[Service]
Type=oneshot
User=svc-sync
Group=svc-sync
EnvironmentFile=-/etc/default/inventaris-sync
ExecStart=/usr/local/libexec/inventaris-sync-wrapper.sh
StandardOutput=journal
StandardError=journal
TimeoutStartSec=300
EOF
sudo chmod 0755 /usr/local/libexec/inventaris-sync-wrapper.sh
sudo systemctl daemon-reload
```

## Voorbeeld

Loguitvoer na een geslaagde handmatige start via `sudo systemctl start inventaris-sync.service`:

```text output
dec 06 14:10:01 srv-beheer systemd[1]: Starting Periodieke inventaris-synchronisatie...
dec 06 14:10:01 srv-beheer inventaris-sync-wrapper.sh[4821]: [inventaris-sync] Start taak als gebruiker svc-sync
dec 06 14:10:05 srv-beheer inventaris-sync-wrapper.sh[4821]: [inventaris-sync] Voltooid in 4s (exitcode 0)
dec 06 14:10:05 srv-beheer systemd[1]: inventaris-sync.service: Deactivated successfully.
dec 06 14:10:05 srv-beheer systemd[1]: Finished Periodieke inventaris-synchronisatie.
```

## Veelvoorkomende fouten

- **Lockbestand in `/run/lock` zonder schrijfrechten voor de service-gebruiker:** gebruik `RuntimeDirectory=inventaris-sync` in de unit en zet het lockbestand in `/run/inventaris-sync/sync.lock`.
- **Vergeten dat `systemd` een minimaal `PATH` heeft:** gebruik volledige paden (`/usr/local/bin/...`) of zet `Environment="PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin"`.
- **Eigen logfile openen zonder logrotate:** schrijf liever naar `stdout`/`stderr`, zodat `journald` automatisch roteert en met `journalctl` doorzoekbaar is.
- **Na wijziging `daemon-reload` vergeten:** zonder `systemctl daemon-reload` blijft `systemd` de oude unit-definitie gebruiken.

## Controle achteraf

Valideer de unit-syntaxis, draai de service eenmaal en bekijk de logs op prioriteit:

```bash safe
systemd-analyze verify /etc/systemd/system/inventaris-sync.service
systemctl status inventaris-sync.service --no-pager
journalctl -u inventaris-sync.service -n 20 --no-pager
```

Controleer of zowel de startmelding als de eindmelding met looptijd in `journalctl` verschijnen en of de status `inactive (dead)` zonder fouten toont.
---
id: bash-ssh-batchmode-meerdere-hosts
title: Meerdere Linux-hosts beheren met SSH BatchMode in Bash
category: automatisering
subcategory: Bash
description: Voer opdrachten gecontroleerd uit op meerdere Linux-servers via SSH BatchMode met timeouts, sleutelauthenticatie en samenvatting per host.
kind: script
platform: Linux (Bash)
difficulty: gemiddeld
tech: [Bash, Linux]
tags: [ssh, batchmode, hosts, remote, sleutelauthenticatie, known_hosts, inventory, beheer, automatisering, linux, bash]
wp: [P2-K1-W2, B1-K2-W2]
related: [bash-functies-arrays-getopts, exitcodes-foutafhandeling, bash-curl-api-statuschecks-retries, bash-mktemp-veilige-tijdelijke-bestanden]
status: practice
errorcodes: []
source: GNU Bash Reference Manual & Linux man-pages | https://www.gnu.org/software/bash/manual/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een opdracht of controle geautomatiseerd uitvoeren op een lijst van Linux-servers via SSH, zonder dat het script blijft hangen op wachtwoordprompts, hostkey-vragen of onbereikbare hosts.

## Essentiële SSH-opties voor scripts

Standaard is `ssh` bedoeld voor interactief gebruik. In een Bash-lus moet je prompts uitschakelen en voorkomen dat `ssh` de standaardinvoer (`stdin`) van je `while read`-lus leegleest.

| Optie | Effect in script | Waarom nodig |
| --- | --- | --- |
| `-n` (of `< /dev/null`) | Koppelt `stdin` van `ssh` los | Anders breekt `while read` na de eerste host af |
| `-o BatchMode=yes` | Schakelt wachtwoord- en passphrase-prompts uit | Script faalt direct als SSH-key ontbreekt |
| `-o ConnectTimeout=5` | Max. 5 sec wachten op verbinding | Onbereikbare server vertraagt hele run niet |
| `-o StrictHostKeyChecking=yes` | Accepteert alleen bekende hosts uit `known_hosts` | Voorkomt MITM-risico en interactieve `yes/no`-vraag |
| `-o ServerAliveInterval=10` | Stuurt keepalive tijdens langere commando's | Detecteert weggevallen netwerkverbinding sneller |

## Script voor gecontroleerde uitvoering over meerdere hosts

Maak eerst een inventarisbestand `hosts.txt` met één host per regel (commentaar met `#` en lege regels worden overgeslagen). Het script draait een read-only controle per host en telt geslaagde en mislukte servers.

```bash safe
#!/usr/bin/env bash
set -euo pipefail

HOSTS_BESTAND="${1:-hosts.txt}"
SSH_GEBRUIKER="${SSH_USER:-beheer}"
OPDRACHT='printf "%s | kernel=%s | load=%s\n" "$(hostname -s)" "$(uname -r)" "$(cut -d" " -f1 /proc/loadavg)"'

if [[ ! -r "$HOSTS_BESTAND" ]]; then
  printf 'Hostbestand niet leesbaar: %s\n' "$HOSTS_BESTAND" >&2
  exit 2
fi

OK=0
FOUT=0

while IFS= read -r host || [[ -n "$host" ]]; do
  [[ -z "$host" || "$host" =~ ^[[:space:]]*# ]] && continue

  if uitvoer="$(ssh -n \
    -o BatchMode=yes \
    -o ConnectTimeout=5 \
    -o StrictHostKeyChecking=yes \
    "${SSH_GEBRUIKER}@${host}" "$OPDRACHT" 2>&1)"; then
    printf '[OK]   %-18s %s\n' "$host" "$uitvoer"
    OK=$((OK + 1))
  else
    rc=$?
    printf '[FOUT] %-18s (exit %d) %s\n' "$host" "$rc" "$(tr '\n' ' ' <<<"$uitvoer")" >&2
    FOUT=$((FOUT + 1))
  fi
done < "$HOSTS_BESTAND"

printf '\nSamenvatting: %d geslaagd, %d mislukt\n' "$OK" "$FOUT"
exit $(( FOUT > 0 ? 1 : 0 ))
```

### Vooraf `known_hosts` vullen voor bekende nieuwe servers

```bash change
ssh-keyscan -t ed25519 srv-web01.example.internal srv-db01.example.internal >> ~/.ssh/known_hosts
```

## Voorbeeld

Uitvoer wanneer twee servers bereikbaar zijn en een derde offline is:

```text output
[OK]   srv-web01          srv-web01 | kernel=6.8.0-49-generic | load=0.14
[OK]   srv-db01           srv-db01 | kernel=6.8.0-49-generic | load=0.42
[FOUT] srv-app02          (exit 255) ssh: connect to host srv-app02 port 22: Connection timed out

Samenvatting: 2 geslaagd, 1 mislukt
```

## Veelvoorkomende fouten

- **`-n` vergeten in een `while read`-lus:** zonder `-n` slokt de eerste `ssh`-aanroep de resterende regels van `hosts.txt` op, waardoor het script na één server stopt.
- **Aanhalingstekens verkeerd om bij de externe opdracht:** dubbele aanhalingstekens (`"$(hostname)"`) worden lokaal uitgebreid vóór verzending; gebruik enkele aanhalingstekens (`'...'`) zodat de doelhost de opdracht uitvoert.
- **`StrictHostKeyChecking=no` in productie:** daarmee schakel je hostverificatie uit. Vul liever vooraf `~/.ssh/known_hosts` of gebruik een SSH-CA.
- **Exitcode `255` verwarren met opdrachtfout:** `ssh` geeft `255` terug bij verbindings- of authenticatiefouten; andere waarden komen van de opdracht op de externe host.

## Controle achteraf

Test de SSH-sleutelauthenticatie eerst op één host en draai daarna het volledige script:

```bash safe
ssh -o BatchMode=yes -o ConnectTimeout=5 beheer@srv-web01 'hostname && id -un'
bash -n ./check-hosts.sh
./check-hosts.sh hosts.txt
```

Controleer of elke regel uit `hosts.txt` in de uitvoer voorkomt en of de samenvatting overeenkomt met het aantal actieve servers.
---
id: bash-mktemp-veilige-tijdelijke-bestanden
title: Veilige tijdelijke bestanden en mappen met mktemp en trap
category: automatisering
subcategory: Bash
description: Maak unieke, afgeschermde tijdelijke bestanden en mappen met mktemp en ruim ze gegarandeerd op via een trap-handler.
kind: procedure
platform: Linux (Bash)
difficulty: gemiddeld
tech: [Bash, Linux]
tags: [mktemp, trap, tmp, tijdelijk, cleanup, race-condition, symlink, rechten, veiligheid, atomair, bash]
wp: [P2-K1-W2, B1-K2-W2]
related: [bash-scriptbasis, exitcodes-foutafhandeling, bash-curl-api-statuschecks-retries, bash-rsync-incrementele-rotatie-hardlinks]
status: practice
errorcodes: []
source: GNU Bash Reference Manual & Linux man-pages | https://www.gnu.org/software/bash/manual/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat Bash-scripts tijdelijke bestanden met voorspelbare namen in `/tmp` aanmaken, bestanden achterlaten na een fout, of kwetsbaar zijn voor symlink-aanvallen en conflicten tussen gelijktijdige runs.

## Waarom vaste paden in `/tmp` onveilig zijn

Een vast pad zoals `/tmp/rapport.txt` of `/tmp/run.$$` is voorspelbaar. Op een multi-user Linux-systeem kunnen twee gelijktijdige scripts elkaars bestand overschrijven, of kan een andere gebruiker een symlink met die naam plaatsen. `mktemp` maakt atomair een uniek bestand met strikte rechten (`0600` voor bestanden, `0700` voor mappen).

| Patroon | Rechten | Voordeel |
| --- | --- | --- |
| `mktemp` | `0600` (alleen eigenaar lezen/schrijven) | Unieke naam in `$TMPDIR` of `/tmp` |
| `mktemp -d` | `0700` (alleen eigenaar toegang) | Meerdere tijdelijke bestanden in één op te ruimen map |
| `mktemp /etc/app.conf.XXXXXX` | `0600` in dezelfde map/filesystem | Nodig voor atomaire vervanging met `mv` |
| `trap cleanup EXIT` | Draait bij normale exit, fout (`set -e`) en `SIGINT`/`SIGTERM` | Geen achterblijvende restbestanden |

## Aanbevolen patroon met tijdelijke werkmap

Gebruik bij voorkeur één tijdelijke werkmap met `mktemp -d` en registreer direct daarna de `trap`-functie. Dan hoef je maar één variabele op te ruimen, zelfs als je script meerdere tussenbestanden gebruikt.

```bash safe
#!/usr/bin/env bash
set -euo pipefail

TMP_DIR="$(mktemp -d "${TMPDIR:-/tmp}/rapport.XXXXXX")"

cleanup() {
  local rc=$?
  rm -rf -- "$TMP_DIR"
  exit "$rc"
}
trap cleanup EXIT INT TERM

RAW_DATA="${TMP_DIR}/raw.txt"
SAMENVATTING="${TMP_DIR}/samenvatting.txt"

printf 'host01 ok\nhost02 fout\nhost03 ok\n' > "$RAW_DATA"
grep -c 'ok' "$RAW_DATA" > "$SAMENVATTING"

printf 'Werkmap tijdens run: %s\n' "$TMP_DIR"
printf 'Aantal gezonde hosts: %s\n' "$(cat "$SAMENVATTING")"
```

### Atomair configuratiebestand bijwerken

Wil je een bestaand doelbestand pas vervangen als het schrijven volledig is gelukt, maak het tijdelijke bestand dan in **dezelfde map** aan zodat `mv` op hetzelfde bestandssysteem blijft:

```bash change
DOEL="/var/lib/rapport/status.conf"
TMP_BESTAND="$(mktemp "${DOEL}.XXXXXX")"
trap 'rm -f -- "$TMP_BESTAND"' EXIT

printf 'updated=%s\nstatus=ok\n' "$(date -Iseconds)" > "$TMP_BESTAND"
chmod 0644 "$TMP_BESTAND"
mv -f -- "$TMP_BESTAND" "$DOEL"
```

## Voorbeeld

Uitvoer van het eerste script gevolgd door een controle dat de tijdelijke map direct is verwijderd:

```text output
Werkmap tijdens run: /tmp/rapport.K8p2Qx
Aantal gezonde hosts: 2
ls: cannot access '/tmp/rapport.K8p2Qx': No such file or directory
```

## Veelvoorkomende fouten

- **`rm -rf "$TMP_DIR"` uitvoeren als `TMP_DIR` leeg is:** initialiseer `TMP_DIR` eerst met `mktemp -d` en zet de `trap` pas daarna, of controleer `[[ -n "${TMP_DIR:-}" ]]`.
- **Exitcode overschrijven in `cleanup`:** sla `local rc=$?` als eerste regel in `cleanup()` op, zodat het script bij een fout niet per ongeluk met exitcode `0` eindigt.
- **Tijdelijk bestand in `/tmp` en `mv` naar `/etc` of `/var`:** als `/tmp` een eigen mount (`tmpfs`) is, is `mv` geen atomaire rename maar een kopie; maak het tijdelijke bestand daarom naast het doelbestand aan.
- **Te weinig `X`-tekens in het sjabloon:** gebruik minimaal zes hoofdletters (`XXXXXX`) aan het einde van het sjabloon; minder dan drie geeft een foutmelding bij GNU `mktemp`.

## Controle achteraf

Controleer de bestandsrechten tijdens uitvoering (bijvoorbeeld met `stat -c '%a %n'`) en controleer na afloop of er geen restbestanden zijn achtergebleven:

```bash safe
./maak-rapport.sh
ls -la /tmp/rapport.* 2>/dev/null || printf 'Geen achtergebleven tijdelijke mappen gevonden\n'
```

Simuleer ook een afbreking (bijvoorbeeld `false` halverwege het script) en verifieer dat zowel de tijdelijke map verdwenen is als de oorspronkelijke fout-exitcode behouden blijft.
