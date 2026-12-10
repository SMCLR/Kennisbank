---
id: auto-lnx-systemd-dropin-automatiseren
title: Systemd-service-overrides geautomatiseerd uitrollen via drop-in bestanden
category: automatisering
subcategory: Bash
description: Pas systemd-services idempotent aan met drop-in configuratiebestanden voor geheugenlimieten, herstartbeleid en omgevingsvariabelen zonder pakketbestanden te overschrijven.
kind: procedure
platform: Linux / Bash
difficulty: gemiddeld
tech: [Linux, systemd, Bash]
tags: [systemd, drop-in, override, MemoryMax, Restart, EnvironmentFile, daemon-reload, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [bash-systemd-service-wrapper-logging, auto-lnx-cgroups-systemd-run-limieten, auto-lnx-journalctl-json-alerting-script]
status: practice
errorcodes: []
source: systemd.unit manpage (freedesktop.org) | https://www.freedesktop.org/software/systemd/man/latest/systemd.unit.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer je een standaard systemd-unit onder `/usr/lib/systemd/system/` rechtstreeks bewerkt, overschrijft een volgende pakketupdate jouw wijzigingen. Met drop-in bestanden onder `/etc/systemd/system/<service>.d/*.conf` pas je alleen specifieke richtlijnen aan, zoals geheugenlimieten, automatische herstarts of een `EnvironmentFile`. Door deze drop-ins via een idempotent Bash-script uit te rollen, blijven servers uniform en veilig configureerbaar.

## Kernonderdelen en opties

| Onderdeel | Functie | Praktijkgebruik |
| --- | --- | --- |
| `/etc/systemd/system/<unit>.d/` | Drop-in map per service | Bevat één of meer `.conf`-bestanden die de basisunit aanvullen |
| `MemoryMax=` / `MemoryHigh=` | Begrenst RAM-verbruik via cgroups v2 | Voorkomt dat één lekkend proces de hele server laat vastlopen |
| `Restart=on-failure` | Herstart de dienst bij een niet-nul exitcode | Automatisch herstel zonder herstart bij bewust stoppen |
| `RestartSec=` | Wachttijd tussen herstartpogingen | Voorkomt snelle crash-loops en hoge CPU-belasting |
| `EnvironmentFile=` | Laadt sleutel-waardeparen uit een apart bestand | Scheidt configuratie en geheimen van de unitdefinitie |
| `systemctl daemon-reload` | Leest gewijzigde unit- en drop-in bestanden opnieuw in | Verplicht na elke wijziging onder `/etc/systemd/system/` |

## Stappenplan en voorbeeldscript

Het onderstaande script controleert eerst of de doelservice bestaat, schrijft atomisch een drop-in bestand via een tijdelijk bestand en herlaadt systemd alleen wanneer de inhoud daadwerkelijk is gewijzigd.

```bash change
#!/usr/bin/env bash
set -euo pipefail

SERVICE="${1:-nginx.service}"
DROPIN_DIR="/etc/systemd/system/${SERVICE}.d"
DROPIN_FILE="${DROPIN_DIR}/10-hardening.conf"
ENV_FILE="/etc/default/${SERVICE%.service}.env"

if ! systemctl list-unit-files "${SERVICE}" --no-legend | grep -q "^${SERVICE}"; then
  echo "Fout: unit ${SERVICE} niet gevonden." >&2
  exit 1
fi

install -d -m 0755 "${DROPIN_DIR}"

if [[ ! -f "${ENV_FILE}" ]]; then
  install -m 0600 /dev/null "${ENV_FILE}"
fi

TMP_FILE="$(mktemp)"
trap 'rm -f "${TMP_FILE}"' EXIT

cat <<EOF > "${TMP_FILE}"
[Service]
MemoryHigh=512M
MemoryMax=768M
Restart=on-failure
RestartSec=5s
EnvironmentFile=-${ENV_FILE}
EOF

if [[ ! -f "${DROPIN_FILE}" ]] || ! cmp -s "${TMP_FILE}" "${DROPIN_FILE}"; then
  install -m 0644 "${TMP_FILE}" "${DROPIN_FILE}"
  systemctl daemon-reload
  systemctl try-restart "${SERVICE}"
  echo "Drop-in bijgewerkt en ${SERVICE} herstart."
else
  echo "Geen wijzigingen voor ${SERVICE}; drop-in is al actueel."
fi
```

Met het minteken in `EnvironmentFile=-/etc/default/nginx.env` voorkom je dat de service faalt als het omgevingsbestand tijdelijk ontbreekt.

## Voorbeeld

```text output
Drop-in bijgewerkt en nginx.service herstart.
# /etc/systemd/system/nginx.service.d/10-hardening.conf
[Service]
MemoryHigh=512M
MemoryMax=768M
Restart=on-failure
RestartSec=5s
EnvironmentFile=-/etc/default/nginx.env
```

## Veelvoorkomende fouten

- **Vergeten van `systemctl daemon-reload`**: Zonder herladen negeert systemd het nieuwe drop-in bestand en blijft de oude configuratie actief met een waarschuwing in `systemctl status`.
- **Onjuiste sectienaam in het drop-in bestand**: Richtlijnen zoals `MemoryMax` en `Restart` horen strikt onder `[Service]`, niet onder `[Unit]`. Een verkeerde sectie wordt stilzwijgend genegeerd of geeft een parse-waarschuwing.
- **Lijstopties zoals `ExecStart=` niet eerst legen**: Wil je `ExecStart=` vervangen in plaats van toevoegen, dan moet je eerst een lege regel `ExecStart=` opnemen vóór de nieuwe waarde.
- **Te ruime rechten op `EnvironmentFile`**: Bestanden met gevoelige omgevingsvariabelen moeten eigendom zijn van `root` met rechten `0600`, anders kunnen lokale gebruikers geheimen uitlezen.

## Controle achteraf

Controleer de samengestelde unit-configuratie, de actieve cgroup-limieten en eventuele syntaxfouten met `systemd-analyze`:

```bash safe
systemctl cat nginx.service
systemctl show nginx.service -p MemoryHigh -p MemoryMax -p Restart -p DropInPaths
systemd-analyze verify nginx.service
```

---
id: auto-lnx-journalctl-json-alerting-script
title: Kritieke systemd-fouten uitlezen met journalctl -o json en melden zonder dubbele alerts
category: automatisering
subcategory: Bash
description: Lees kritieke logregels uit systemd-journald met cursors en JSON-uitvoer om gerichte meldingen te versturen zonder dubbele waarschuwingen.
kind: script
platform: Linux / Bash
difficulty: gemiddeld
tech: [Linux, systemd, Bash, jq]
tags: [journalctl, journald, json, cursor, alerting, jq, monitoring, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [syslog-journald-recepten-meldingen-per-programma-uur, auto-lnx-systemd-dropin-automatiseren, bash-curl-api-statuschecks-retries]
status: practice
errorcodes: []
source: journalctl manpage (freedesktop.org) | https://www.freedesktop.org/software/systemd/man/latest/journalctl.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Periodiek zoeken in systeemlogs met `grep` op tekstbestanden leidt vaak tot gemiste regels bij logrotatie of juist tot dubbele meldingen bij elke cron-run. Met `journalctl -o json` en een opgeslagen cursorbestand (`--cursor-file`) leest een beheerscript exact de nieuwe kritieke meldingen sinds de vorige controle uit en stuurt alleen relevante alerts door naar een webhook of ticketsysteem.

## Kernonderdelen en opties

| Optie / Onderdeel | Functie | Praktijkgebruik |
| --- | --- | --- |
| `-p err..emerg` | Filtert op ernstniveau 3 (error) t/m 0 (emergency) | Voorkomt ruis van `info`- en `warning`-meldingen |
| `-o json` | Schrijft elke logregel als één gestructureerd JSON-object | Veilig en exact te verwerken met `jq` |
| `--cursor-file=<pad>` | Leest en bewaart automatisch de laatste journal-positie | Garandeert verwerking zonder gaten of dubbele alerts |
| `--no-pager` | Schakelt interactieve paginering uit | Noodzakelijk in cronjobs en systemd-timers |
| `_SYSTEMD_UNIT` | JSON-veld met de exacte veroorzakende unit | Groepeer alerts per service voor overzichtelijke meldingen |
| `MESSAGE` | JSON-veld met de eigenlijke fouttekst | Direct op te nemen in de samenvatting van het alert |

## Stappenplan en voorbeeldscript

Het script houdt de positie bij in `/var/lib/journal-alert/cursor`, groepeert nieuwe fouten per service met `jq` en stuurt alleen een melding wanneer er daadwerkelijk kritieke regels zijn gevonden. De webhook-URL wordt via een omgevingsvariabele aangeleverd.

```bash change
#!/usr/bin/env bash
set -euo pipefail

STATE_DIR="/var/lib/journal-alert"
CURSOR_FILE="${STATE_DIR}/cursor"
WEBHOOK_URL="${ALERT_WEBHOOK_URL:?Stel ALERT_WEBHOOK_URL in via EnvironmentFile}"
HOSTNAME_SHORT="$(hostname -s)"

install -d -m 0750 "${STATE_DIR}"

# Eerste run: initialiseer cursor zonder historische storm te versturen
if [[ ! -f "${CURSOR_FILE}" ]]; then
  journalctl -n 0 --cursor-file="${CURSOR_FILE}" >/dev/null
  echo "Cursor geïnitialiseerd op ${CURSOR_FILE}."
  exit 0
fi

SUMMARY="$(
  journalctl --no-pager -p err..emerg -o json --cursor-file="${CURSOR_FILE}" |
  jq -rs '
    if length == 0 then "" else
      group_by(._SYSTEMD_UNIT // .SYSLOG_IDENTIFIER // "onbekend")
      | map({
          unit: (.[0]._SYSTEMD_UNIT // .[0].SYSLOG_IDENTIFIER // "onbekend"),
          aantal: length,
          laatste: (last.MESSAGE | tostring | .[0:160])
        })
      | map("\(.unit) (\(.aantal)x): \(.laatste)")
      | join("\n")
    end
  '
)"

if [[ -z "${SUMMARY}" ]]; then
  exit 0
fi

PAYLOAD="$(jq -n --arg host "${HOSTNAME_SHORT}" --arg text "${SUMMARY}" \
  '{text: ("[" + $host + "] Kritieke journald-fouten:\n" + $text)}')"

curl -fsS -X POST -H "Content-Type: application/json" \
  --max-time 10 -d "${PAYLOAD}" "${WEBHOOK_URL}" >/dev/null
echo "Alert verzonden voor ${HOSTNAME_SHORT}."
```

## Voorbeeld

```text output
Alert verzonden voor app-srv-02.
[app-srv-02] Kritieke journald-fouten:
postgresql@16-main.service (2x): FATAL: remaining connection slots are reserved for roles with the SUPERUSER attribute
nginx.service (1x): connect() failed (111: Connection refused) while connecting to upstream
```

## Veelvoorkomende fouten

- **Alertstorm bij de eerste uitvoering**: Zonder initialisatie met `journalctl -n 0 --cursor-file=...` leest het script bij de eerste run de volledige bewaarde journalgeschiedenis uit en verzendt honderden oude meldingen.
- **Ontbrekende rechten op het journal**: Een niet-root servicegebruiker ziet alleen eigen logs tenzij deze lid is van de groep `systemd-journal`.
- **Array-waarde in `MESSAGE`**: Wanneer een applicatie binaire tekens logt, exporteert `journalctl -o json` het veld `MESSAGE` als byte-array. Door `| tostring` in `jq` te gebruiken crasht het script daar niet op.
- **Cursor overschreven vóór mislukte verzending**: Als de webhook tijdelijk onbereikbaar is terwijl `--cursor-file` al is bijgewerkt, gaan meldingen verloren. Voor strikte levering kopieer je eerst het cursorbestand naar een tijdelijke locatie en verplaats je het pas na een geslaagde `curl`-aanroep.

## Controle achteraf

Test het script gecontroleerd door zelf een testfout in de journal te schrijven met `logger` en controleer daarna of het cursorbestand is bijgewerkt:

```bash safe
logger -p daemon.err -t alert-test "Synthetische testfout voor journald-alerting"
ALERT_WEBHOOK_URL="https://hooks.example.internal/<HOOK_PAD>" /usr/local/bin/journal-alert.sh
cat /var/lib/journal-alert/cursor
```

---
id: auto-lnx-apt-dnf-unattended-upgrades-beheer
title: Automatische beveiligingsupdates beheren op Debian/Ubuntu en RHEL
category: automatisering
subcategory: Linux
description: Richt gecontroleerde automatische beveiligingsupdates in met unattended-upgrades op Debian/Ubuntu en dnf-automatic op RHEL-gebaseerde distributies.
kind: procedure
platform: Linux / Bash
difficulty: gemiddeld
tech: [Linux, APT, DNF, systemd]
tags: [unattended-upgrades, dnf-automatic, security-updates, patching, Debian, Ubuntu, RHEL, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [apt-update-rapport-script-beveiligingsupdates-reboot, auto-lnx-systemd-dropin-automatiseren, auto-lnx-journalctl-json-alerting-script]
status: practice
errorcodes: []
source: Debian Wiki UnattendedUpgrades & DNF Automatic Docs | https://dnf.readthedocs.io/en/latest/automatic.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Handmatig patchen van tientallen Linux-servers kost veel tijd en leidt tot achterstallige beveiligingsupdates. Door op Debian/Ubuntu `unattended-upgrades` en op RHEL/Rocky/AlmaLinux `dnf-automatic` gestandaardiseerd te configureren, worden beveiligingspatches automatisch en voorspelbaar toegepast, terwijl herstarts en uitgesloten pakketten strikt onder controle blijven.

## Kernonderdelen en opties

| Platform | Pakket / Timer | Belangrijkste configuratiebestand | Kernoptie |
| --- | --- | --- | --- |
| Debian / Ubuntu | `unattended-upgrades` (`apt-daily-upgrade.timer`) | `/etc/apt/apt.conf.d/50unattended-upgrades` | `Allowed-Origins` beperkt updates tot security |
| Debian / Ubuntu | `apt` periodiek schema | `/etc/apt/apt.conf.d/20auto-upgrades` | `APT::Periodic::Unattended-Upgrade "1";` |
| RHEL / Rocky / Alma | `dnf-automatic` (`dnf-automatic.timer`) | `/etc/dnf/automatic.conf` | `upgrade_type = security` |
| RHEL / Rocky / Alma | `dnf-automatic` activering | `/etc/dnf/automatic.conf` | `apply_updates = yes` |
| Beide | Herstartbeheer | Configuratie of onderhoudsvenster | Alleen gecontroleerd herstarten buiten piekuren |

## Stappenplan en voorbeeldscript

Het onderstaande uitrolscript detecteert automatisch de pakketbeheerder (`apt-get` of `dnf`) en past een veilige standaardconfiguratie toe die alleen beveiligingsupdates installeert en niet onverwacht herstart.

```bash change
#!/usr/bin/env bash
set -euo pipefail

if command -v apt-get >/dev/null 2>&1; then
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -qq
  apt-get install -y -qq unattended-upgrades apt-listchanges

  cat <<'EOF' > /etc/apt/apt.conf.d/20auto-upgrades
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Download-Upgradeable-Packages "1";
APT::Periodic::AutocleanInterval "7";
APT::Periodic::Unattended-Upgrade "1";
EOF

  cat <<'EOF' > /etc/apt/apt.conf.d/52unattended-local
Unattended-Upgrade::Remove-Unused-Kernel-Packages "true";
Unattended-Upgrade::Remove-Unused-Dependencies "true";
Unattended-Upgrade::Automatic-Reboot "false";
Unattended-Upgrade::Package-Blacklist {
  "postgresql-.*";
};
EOF

  systemctl enable --now apt-daily.timer apt-daily-upgrade.timer
  echo "Debian/Ubuntu unattended-upgrades geconfigureerd."

elif command -v dnf >/dev/null 2>&1; then
  dnf install -y -q dnf-automatic

  cat <<'EOF' > /etc/dnf/automatic.conf
[commands]
upgrade_type = security
random_sleep = 300
download_updates = yes
apply_updates = yes

[emitters]
emit_via = stdio

[base]
debuglevel = 1
EOF

  systemctl enable --now dnf-automatic.timer
  echo "RHEL/DNF dnf-automatic geconfigureerd."
else
  echo "Fout: geen ondersteunde pakketbeheerder (apt-get/dnf) gevonden." >&2
  exit 1
fi
```

## Voorbeeld

```text output
Debian/Ubuntu unattended-upgrades geconfigureerd.
Checking if system is running on battery is skipped. Please install powermgmt-base package to check power status and skip installing updates when the system is running on battery.
Starting unattended upgrades script
Allowed origins are: o=Ubuntu,a=noble-security
No packages found that can be upgraded unattended and no pending auto-removals
```

## Veelvoorkomende fouten

- **Overschrijven van `50unattended-upgrades`**: Bewerk liever een los drop-in bestand zoals `52unattended-local` zodat pakketupdates geen configuratieconflicten veroorzaken tijdens `apt upgrade`.
- **Vergeten van `dnf-automatic.timer` inschakelen**: Alleen het pakket `dnf-automatic` installeren activeert de timer niet; zonder `systemctl enable --now dnf-automatic.timer` draait het proces nooit.
- **Ongewenste automatische reboot tijdens kantooruren**: Zet `Automatic-Reboot` op `false` op productieservers of definieer een strikte `Automatic-Reboot-Time` gecombineerd met cluster-drainlogica.
- **Ontbrekende security-metadata bij eigen repositories**: Op RHEL-klonen werkt `upgrade_type = security` alleen als de ingeschakelde repositories geldige `updateinfo`-metadata meeleveren.

## Controle achteraf

Simuleer een run op Debian/Ubuntu met `--dry-run --debug` of controleer de timerstatus en laatste uitvoer op RHEL:

```bash safe
# Debian / Ubuntu
unattended-upgrade --dry-run --debug
systemctl list-timers apt-daily* --no-pager

# RHEL / Rocky / AlmaLinux
systemctl list-timers dnf-automatic.timer --no-pager
journalctl -u dnf-automatic.service -n 20 --no-pager
```

---
id: auto-lnx-ssh-config-bastion-multiplexing
title: SSH-automatisering versnellen en vereenvoudigen met ControlMaster en ProxyJump
category: automatisering
subcategory: Netwerkautomatisering
description: Gebruik SSH-configuratie met ProxyJump, ControlMaster en ControlPersist om beheerscripts sneller en betrouwbaarder over een bastionhost te laten lopen.
kind: procedure
platform: Linux / Bash
difficulty: gemiddeld
tech: [Linux, OpenSSH, Bash]
tags: [ssh, ssh_config, ControlMaster, ControlPersist, ProxyJump, bastion, multiplexing, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [bash-ssh-batchmode-meerdere-hosts, auto-lnx-rsync-exclude-bwlimit-checksum, auto-lnx-systemd-dropin-automatiseren]
status: practice
errorcodes: []
source: OpenSSH ssh_config manpage | https://man.openbsd.org/ssh_config | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een beheerscript tientallen opeenvolgende `ssh`-, `scp`- of `rsync`-opdrachten uitvoert naar servers achter een jumpserver (bastion), gaat de meeste tijd verloren aan herhaalde TCP- en TLS/SSH-handshakes. Met `ProxyJump` routeer je verkeer veilig zonder privésleutels op de bastion te plaatsen, terwijl `ControlMaster` en `ControlPersist` één bestaande verbinding hergebruiken voor alle vervolgopdrachten.

## Kernonderdelen en opties

| Richtlijn in `~/.ssh/config` | Functie | Praktijkgebruik |
| --- | --- | --- |
| `ProxyJump` | Bouwt een versleutelde tunnel via een tussenliggende host | Bereikt interne servers zonder `AgentForwarding` op de bastion |
| `ControlMaster auto` | Maakt een gedeelde socket aan of hergebruikt een bestaande | Eerste verbinding opent de master, volgende liften mee |
| `ControlPath` | Pad naar het lokale Unix-socketbestand | Gebruik `%C` (hash van host/poort/user) om padlengte-fouten te voorkomen |
| `ControlPersist 5m` | Houdt de masterverbinding 5 minuten open na het laatste commando | Versnelt loops met losse `ssh`- en `rsync`-aanroepen drastisch |
| `BatchMode yes` | Faalt direct in plaats van interactief om wachtwoorden te vragen | Onmisbaar om hangende automatiseringsscripts te voorkomen |
| `ConnectTimeout 5` | Beperkt wachttijd bij onbereikbare hosts | Houdt bulkscripts responsief bij uitgevallen nodes |

## Stappenplan en voorbeeldscript

Maak eerst een map met strikte rechten (`0700`) voor de control-sockets aan en definieer een overzichtelijke `~/.ssh/config`. Daarna kan elk Bash-script de doelhosts rechtstreeks op korte naam aanspreken.

```bash change
install -d -m 0700 ~/.ssh ~/.ssh/sockets

cat <<'EOF' > ~/.ssh/config
Host bastion-prod
  HostName bastion.example.internal
  User deploy
  IdentityFile ~/.ssh/id_ed25519_prod
  IdentitiesOnly yes

Host app-*.prod
  User deploy
  ProxyJump bastion-prod
  IdentityFile ~/.ssh/id_ed25519_prod
  IdentitiesOnly yes
  ControlMaster auto
  ControlPath ~/.ssh/sockets/cm-%C
  ControlPersist 5m
  ServerAliveInterval 30
  ServerAliveCountMax 3
  ConnectTimeout 5
EOF

chmod 0600 ~/.ssh/config
```

Gebruik daarna een herbruikbare loop in een beheerscript en sluit eventueel de control-sockets netjes af na afloop:

```bash safe
#!/usr/bin/env bash
set -euo pipefail

HOSTS=(app-01.prod app-02.prod app-03.prod)

for host in "${HOSTS[@]}"; do
  printf '=== %s ===\n' "${host}"
  ssh -o BatchMode=yes "${host}" "uptime -p && df -h --output=pcent / | tail -n 1"
done
```

## Voorbeeld

```text output
=== app-01.prod ===
up 14 days, 3 hours, 22 minutes
  42%
=== app-02.prod ===
up 14 days, 3 hours, 20 minutes
  38%
=== app-03.prod ===
up 6 days, 11 hours, 5 minutes
  51%
```

## Veelvoorkomende fouten

- **Unix-socketpad langer dan 104 tekens**: Gebruik niet `%r@%h:%p` bij lange FQDN's; Linux beperkt Unix-socketpaden. Gebruik altijd `%C`, dat een vaste korte SHA-1-hash genereert.
- **Te ruime rechten op `~/.ssh/config` of `~/.ssh/sockets`**: OpenSSH weigert configuratiebestanden die schrijfbaar zijn voor anderen (`Bad owner or permissions`). Zet `~/.ssh` en `sockets` op `0700` en `config` op `0600`.
- **Onbedoelde `AgentForwarding yes` op een gedeelde bastion**: Geef voorkeur aan `ProxyJump`, omdat je lokale SSH-agent dan nooit beschikbaar wordt gesteld aan root-gebruikers op de bastionhost.
- **Blijvende open socket na netwerkonderbreking**: Als een verbinding abrupt wegvalt, kan een verouderde control-socket blijven hangen. Sluit deze geforceerd met `ssh -O exit <host>`.

## Controle achteraf

Controleer de effectieve SSH-configuratie voor een doelhost en verifieer of een actieve master-socket aanwezig is:

```bash safe
ssh -G app-01.prod | grep -E '^(hostname|user|proxyjump|controlmaster|controlpath|controlpersist) '
ssh -O check app-01.prod
ssh -O exit app-01.prod
```

---
id: auto-lnx-rsync-exclude-bwlimit-checksum
title: Veilige bestandssynchronisatie met rsync, bandbreedtelimiet en dry-run
category: automatisering
subcategory: Bash
description: Synchroniseer mappen veilig en herhaalbaar met rsync door dry-run, exclude-bestanden, bandbreedtebeperking en delete-after te combineren.
kind: script
platform: Linux / Bash
difficulty: gemiddeld
tech: [Linux, rsync, Bash, OpenSSH]
tags: [rsync, dry-run, bwlimit, delete-after, exclude-from, checksum, synchronisatie, backup]
wp: [P2-K1-W2, B1-K2-W2]
related: [bash-rsync-incrementele-rotatie-hardlinks, auto-lnx-ssh-config-bastion-multiplexing, auto-lnx-cgroups-systemd-run-limieten]
status: practice
errorcodes: []
source: rsync manpage (samba.org) | https://download.samba.org/pub/rsync/rsync.1 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een onzorgvuldig `rsync --delete`-commando kan bij een typefout in een pad of een niet-aangekoppelde bronmap direct complete doelmappen leegmaken. Door vooraf een `--dry-run` uit te voeren, een centraal uitsluitingsbestand (`--exclude-from`) te gebruiken, bandbreedte te begrenzen (`--bwlimit`) en pas na volledige overdracht te verwijderen (`--delete-after`), maak je synchronisaties voorspelbaar en veilig voor productie.

## Kernonderdelen en opties

| Optie | Functie | Praktijkgebruik |
| --- | --- | --- |
| `-a` (`--archive`) | Behoudt recursief rechten, symlinks, tijden en eigendom | Standaardbasis voor betrouwbare Linux-kopieën |
| `-n` (`--dry-run`) | Simuleert de overdracht zonder iets te wijzigen | Altijd eerst draaien vóór een wijziging met `--delete` |
| `--itemize-changes` (`-i`) | Toont per bestand exact waarom het wijzigt (inhoud, rechten, tijd) | Veel duidelijker voor auditing dan alleen `-v` |
| `--exclude-from=<pad>` | Leest uitsluitingspatronen uit een versiebeheerd bestand | Slaat caches, tijdelijke bestanden en sockets consequent over |
| `--bwlimit=<KB/s>` | Begrenst netwerk- of schijfdoorvoer (bijv. `20m` of `5000`) | Voorkomt verzadiging van WAN-verbindingen tijdens kantooruren |
| `--delete-after` | Verwijdert overbodige doelbestanden pas ná succesvolle overdracht | Voorkomt lege doelmappen als de verbinding halverwege breekt |
| `--checksum` (`-c`) | Vergelijkt op bestandsinhoud in plaats van grootte en tijdstempel | Nuttig als tijdstempels onbetrouwbaar zijn (hogere schijf-I/O) |

## Stappenplan en voorbeeldscript

Maak eerst een uitsluitingsbestand `/etc/backup/rsync-exclude.txt` aan en roep `rsync` daarna aan via een wrapper-script dat standaard in `--dry-run`-modus start tenzij `--apply` expliciet wordt meegegeven.

```bash change
install -d -m 0755 /etc/backup

cat <<'EOF' > /etc/backup/rsync-exclude.txt
*.tmp
*.swp
.cache/
node_modules/
lost+found/
EOF
```

```bash change
#!/usr/bin/env bash
set -euo pipefail

SRC="/srv/app-data/"
DST="backup-01.prod:/srv/mirror/app-data/"
EXCLUDE_FILE="/etc/backup/rsync-exclude.txt"
MODE="${1:---dry-run}"

if [[ ! -d "${SRC}" ]] || [[ -z "$(ls -A "${SRC}")" ]]; then
  echo "Fout: bronmap ${SRC} bestaat niet of is leeg; afgebroken ter bescherming." >&2
  exit 1
fi

RSYNC_OPTS=(
  -a
  --human-readable
  --itemize-changes
  --partial
  --bwlimit=20m
  --delete-after
  --max-delete=500
  --exclude-from="${EXCLUDE_FILE}"
)

if [[ "${MODE}" == "--apply" ]]; then
  echo "Uitvoeren in live-modus..."
else
  echo "Simulatie (dry-run); geef --apply mee om wijzigingen toe te passen."
  RSYNC_OPTS+=(--dry-run)
fi

rsync "${RSYNC_OPTS[@]}" "${SRC}" "${DST}"
```

## Voorbeeld

```text output
Simulatie (dry-run); geef --apply mee om wijzigingen toe te passen.
.d..t...... ./
>f+++++++++ reports/2026-12-summary.csv
>f.st...... config/settings.yaml
*deleting   reports/2025-11-old.csv
```

## Veelvoorkomende fouten

- **Vergeten van de afsluitende slash (`/`) op de bronmap**: `rsync -a /srv/data /dst/` maakt `/dst/data` aan, terwijl `/srv/data/` de inhoud direct in `/dst/` plaatst. Controleer dit altijd met `--dry-run`.
- **Lege of niet-gemounte bronmap bij `--delete`**: Als een NFS- of schijfmount is weggevallen en de bronmap leeg oogt, verwijdert `--delete` alle doelbestanden. De leegte-check en `--max-delete=500` in het script vangen dit af.
- **Onnodig gebruik van `--checksum` op grote datasets**: `-c` dwingt rsync om elk bestand aan beide zijden volledig van schijf te lezen. Gebruik het alleen bij gerichte integriteitscontroles of wanneer tijdstempels niet kloppen.
- **Relatieve paden in `--exclude-from`**: Patronen zijn relatief aan de synchronisatieroot (`SRC`), niet aan het volledige bestandssysteem. Gebruik `/cache/` om alleen de map op het hoogste niveau uit te sluiten.

## Controle achteraf

Voer na `--apply` een tweede dry-run uit; een volledig gesynchroniseerde map levert geen nieuwe bestandswijzigingen meer op:

```bash safe
/usr/local/bin/sync-app-data.sh --dry-run
rsync -an --checksum --itemize-changes --exclude-from=/etc/backup/rsync-exclude.txt /srv/app-data/ backup-01.prod:/srv/mirror/app-data/
```

---
id: auto-lnx-tar-zstd-split-encrypt-archief
title: Grote mappen comprimeren, versleutelen en verifiëren in één pipeline
category: automatisering
subcategory: Bash
description: Stream grote mappen rechtstreeks door tar, zstd, age-versleuteling en split zonder tussentijdse schijfruimte te verbruiken, inclusief SHA-256-verificatie.
kind: script
platform: Linux / Bash
difficulty: gevorderd
tech: [Linux, Bash, tar, zstd, age]
tags: [tar, zstd, age, gpg, split, sha256sum, encryptie, backup-pipeline]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-lnx-cgroups-systemd-run-limieten, auto-lnx-rsync-exclude-bwlimit-checksum, bash-rsync-incrementele-rotatie-hardlinks]
status: practice
errorcodes: []
source: GNU tar, zstd & age documentatie | https://github.com/FiloSottile/age | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij het archiveren van tientallen gigabytes aan data kost het lokaal eerst inpakken, daarna comprimeren en vervolgens versleutelen veel extra schijfruimte en I/O. Door `tar`, `zstd`, `age` (of `gpg`) en `split` in één Unix-pipeline aan elkaar te koppelen met `set -o pipefail`, verwerk je de datastroom in één doorgang en leg je direct SHA-256-controlesommen vast voor betrouwbare offsite-opslag.

## Kernonderdelen en opties

| Onderdeel | Optie | Functie in de pipeline |
| --- | --- | --- |
| `tar` | `-cf - --acls --xattrs` | Schrijft het archief met rechten en extended attributes naar `stdout` |
| `zstd` | `-T0 -6` | Multithreaded compressie met hoge snelheid en goede compressieratio |
| `age` | `-r "<PUBKEY>"` | Asymmetrische versleuteling met een publieke sleutel (geen wachtwoord op server nodig) |
| `gpg` | `--encrypt --recipient` | Alternatief wanneer OpenPGP-sleutelbeheer al verplicht is |
| `split` | `-b 2G -d -a 3` | Knipt het versleutelde archief in genummerde delen van 2 GiB voor objectstorage of FAT/S3-limieten |
| `sha256sum` | `-c` | Maakt en controleert cryptografische integriteit van alle archiefdelen |

## Stappenplan en voorbeeldscript

Genereer eerst eenmalig een `age`-sleutelpaar op een veilige beheerwerkplek (`age-keygen -o backup-key.txt`). Plaats alleen de publieke sleutel (`age1...`) op de server en gebruik onderstaand back-upscript:

```bash change
#!/usr/bin/env bash
set -euo pipefail

SRC_DIR="${1:-/srv/app-data}"
OUT_DIR="/var/backups/encrypted"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
PREFIX="${OUT_DIR}/app-data-${STAMP}.tar.zst.age.part-"
AGE_RECIPIENT="${BACKUP_AGE_RECIPIENT:?Stel BACKUP_AGE_RECIPIENT (publieke age-sleutel) in}"

install -d -m 0750 "${OUT_DIR}"

tar -C "$(dirname "${SRC_DIR}")" -cf - --acls --xattrs "$(basename "${SRC_DIR}")" \
  | zstd -T0 -6 --quiet \
  | age -r "${AGE_RECIPIENT}" \
  | split -b 2G -d -a 3 - "${PREFIX}"

(
  cd "${OUT_DIR}"
  sha256sum "app-data-${STAMP}.tar.zst.age.part-"* > "app-data-${STAMP}.sha256"
)

echo "Archief voltooid: ${OUT_DIR}/app-data-${STAMP}.sha256"
```

Wil je in plaats van `age` liever `gpg` gebruiken, vervang dan de `age`-regel door `gpg --batch --yes --trust-model always --encrypt --recipient backup@example.internal`.

## Voorbeeld

```text output
Archief voltooid: /var/backups/encrypted/app-data-20261209T201500Z.sha256
9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08  app-data-20261209T201500Z.tar.zst.age.part-000
4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a  app-data-20261209T201500Z.tar.zst.age.part-001
```

## Veelvoorkomende fouten

- **Vergeten van `set -o pipefail`**: Zonder `pipefail` ziet Bash alleen de exitcode van het laatste commando (`split`). Als `tar` of `age` faalt, lijkt de back-up toch geslaagd met een corrupt leeg bestand.
- **Privésleutel op dezelfde server opslaan**: Bewaar de `age`-privésleutel offline of in een aparte secrets-kluis. Op de bronserver hoort uitsluitend de publieke sleutel te staan.
- **Te hoog compressieniveau bij `zstd`**: Niveaus boven `-15` kosten onevenredig veel CPU en RAM voor marginale winst. `-3` tot `-6` met `-T0` is in productie meestal optimaal.
- **Herstelprocedure nooit getest**: Een versleuteld gesplitst archief heeft pas waarde als je periodiek een proefherstel uitvoert op een testomgeving.

## Controle achteraf

Verifieer eerst de SHA-256-checksums en test vervolgens het uitlezen van de inhoudsopgave (`tar -tf -`) zonder bestanden uit te pakken op een machine met toegang tot de privésleutel:

```bash safe
cd /var/backups/encrypted
sha256sum -c app-data-20261209T201500Z.sha256

# Proefverificatie van de archiefstructuur (met privésleutel op beheerhost)
cat app-data-20261209T201500Z.tar.zst.age.part-* \
  | age -d -i /secure/backup-key.txt \
  | zstd -dc \
  | tar -tf - | head -n 20
```

---
id: auto-lnx-cgroups-systemd-run-limieten
title: Zware beheer- en back-upscripts begrenzen met systemd-run en ionice
category: automatisering
subcategory: Linux
description: Voorkom dat back-ups, indexering of migratiescripts productiediensten vertragen door ze met systemd-run --scope, cgroups v2 en ionice te begrenzen.
kind: procedure
platform: Linux / Bash
difficulty: gemiddeld
tech: [Linux, systemd, cgroups, Bash]
tags: [systemd-run, cgroups, CPUQuota, MemoryMax, IOWeight, ionice, nice, performance]
wp: [P2-K1-W2, B1-K2-W2]
related: [systemd-run-eenmalige-taak-en-script-testen, auto-lnx-systemd-dropin-automatiseren, auto-lnx-tar-zstd-split-encrypt-archief]
status: practice
errorcodes: []
source: systemd-run & systemd.resource-control manpages | https://www.freedesktop.org/software/systemd/man/latest/systemd-run.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een zwaar back-up-, compressie- of rapportagescript kan op een gedeelde Linux-server alle CPU-kernen, schijf-I/O en werkgeheugen opeisen, waardoor webservers of databases traag worden of door de OOM-killer worden beëindigd. Met `systemd-run --scope` start je elk ad-hoc commando of cronjob direct binnen een tijdelijke cgroup v2-scope met harde limieten op CPU, RAM en I/O.

## Kernonderdelen en opties

| Optie / Tool | Voorbeeldwaarde | Effect op het proces |
| --- | --- | --- |
| `systemd-run --scope` | `--scope --unit=backup-job` | Draait het commando synchroon in de huidige shell, maar binnen een aparte cgroup |
| `-p CPUQuota=` | `CPUQuota=40%` | Beperkt het totale CPU-gebruik tot 40% van één kern (`200%` = 2 kernen) |
| `-p MemoryHigh=` | `MemoryHigh=1G` | Remt het proces af en dwingt geheugenvrijgave af boven 1 GiB |
| `-p MemoryMax=` | `MemoryMax=1536M` | Harde bovengrens; voorkomt dat het script ander geheugen uitput |
| `-p IOWeight=` | `IOWeight=20` | Geeft schijf-I/O een lage relatieve prioriteit (schaal 1-10000, standaard 100) |
| `nice -n 19` | `nice -n 19` | Laagste CPU-schedulingprioriteit bij concurrentie met andere processen |
| `ionice -c 3` | `ionice -c 3` | Idle I/O-klasse: krijgt alleen schijftijd als andere processen niets vragen |

## Stappenplan en voorbeeldscript

Verpak zware onderhoudstaken in een herbruikbare wrapper zodat zowel handmatige uitvoeringen als cronjobs automatisch binnen veilige resourcelimieten draaien:

```bash change
#!/usr/bin/env bash
set -euo pipefail

if [[ $# -eq 0 ]]; then
  echo "Gebruik: $0 <commando> [argumenten...]" >&2
  exit 1
fi

UNIT_NAME="throttled-job-$(date +%Y%m%d%H%M%S)"

exec systemd-run \
  --scope \
  --unit="${UNIT_NAME}" \
  --description="Begrensde beheertaak: $1" \
  -p CPUQuota=50% \
  -p MemoryHigh=1G \
  -p MemoryMax=1536M \
  -p IOWeight=20 \
  -p TasksMax=64 \
  -- nice -n 15 ionice -c 2 -n 7 "$@"
```

Voor niet-root gebruikers op systemen met gebruikers-cgroups voeg je `--user` toe aan `systemd-run` (mits `Delegate=yes` voor de gebruikersslice actief is).

## Voorbeeld

```text output
Running as unit: throttled-job-20261209203015.scope; invocation ID: 8a1f3c4e9b2d4a70a2f5b7e0c314d9f1
Archief voltooid: /var/backups/encrypted/app-data-20261209T203016Z.sha256
```

## Veelvoorkomende fouten

- **`ionice -c 3` (idle) zonder voortgang op drukke databaseservers**: Op een server met constante schijfactiviteit kan de idle-klasse een back-up urenlang volledig blokkeren. Gebruik op drukke systemen liever best-effort laag (`ionice -c 2 -n 7`) in combinatie met `IOWeight=20`.
- **Verwarring tussen `--scope` en standaard service-modus**: Zonder `--scope` start `systemd-run` het proces op de achtergrond als transient `.service`, waardoor een cronjob of script direct met exitcode 0 terugkeert terwijl de taak nog loopt.
- **I/O-limieten werken niet op elke scheduler**: `IOWeight` vereist cgroups v2 en een ondersteunde I/O-scheduler zoals `bfq` of `mq-deadline` op het blokapparaat.
- **`CPUQuota=50%` onderschat op multi-core systemen**: `100%` staat voor één volledige CPU-kern, niet voor 100% van alle kernen samen. Voor 2 volledige kernen op een 8-core server gebruik je `CPUQuota=200%`.

## Controle achteraf

Controleer tijdens het draaien van een begrensde taak het actuele resourceverbruik en de actieve cgroup-instellingen met `systemd-cgtop` en `systemctl show`:

```bash safe
# Controleer of het systeem cgroups v2 (unified) draait
stat -fc %T /sys/fs/cgroup

# Live overzicht van CPU, geheugen en I/O per cgroup-unit
systemd-cgtop -n 1 --batch

# Inspecteer de toegepaste limieten op een actieve scope
systemctl show 'throttled-job-*.scope' -p CPUQuotaPerSecUSec -p MemoryHigh -p MemoryMax -p IOWeight
```

---
id: auto-lnx-inotifywait-map-trigger-script
title: Bestanden direct na upload verwerken met inotifywait en lockfiles
category: automatisering
subcategory: Bash
description: Reageer direct op nieuw geüploade bestanden in een Linux-map met inotifywait op close_write en voorkom dubbele verwerking met flock.
kind: script
platform: Linux / Bash
difficulty: gemiddeld
tech: [Linux, inotify-tools, Bash, flock]
tags: [inotifywait, close_write, flock, lockfile, event-driven, upload, automatisering, systemd]
wp: [P2-K1-W2, B1-K2-W2]
related: [bash-lockfile-flock-dubbele-uitvoering, bash-systemd-service-wrapper-logging, auto-lnx-systemd-dropin-automatiseren]
status: practice
errorcodes: []
source: inotifywait manpage (inotify-tools) | https://github.com/inotify-tools/inotify-tools/wiki | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bestanden elke minuut pollen met een cronjob introduceert vertraging én het risico dat een script een bestand al begint te verwerken terwijl een SFTP- of HTTP-upload nog bezig is. Met `inotifywait` luister je rechtstreeks op kernel-events zoals `close_write` en `moved_to`, zodat een bestand pas direct na volledige afronding wordt opgepakt. Een lockfile met `flock` voorkomt bovendien dat twee instanties van de watcher tegelijk draaien.

## Kernonderdelen en opties

| Onderdeel | Optie | Functie |
| --- | --- | --- |
| `inotifywait` | `-m` (`--monitor`) | Blijft continu luisteren in plaats van na één event te stoppen |
| `inotifywait` | `-e close_write,moved_to` | Triggert alleen wanneer een schrijfproces het bestand sluit of erin verplaatst |
| `inotifywait` | `--format '%w%f'` | Levert exact het volledige pad van het nieuwe bestand op `stdout` |
| `flock` | `-n 9` | Probeert non-blocking een exclusieve lock te nemen op file descriptor 9 |
| Verwerkingsmap | `mv` binnen hetzelfde bestandssysteem | Atomische verplaatsing naar `processing/` voorkomt dubbele verwerking |

## Stappenplan en voorbeeldscript

Installeer `inotify-tools` (`apt install inotify-tools` of `dnf install inotify-tools`) en gebruik onderstaand watcher-script als systemd-service. Het script verwerkt uitsluitend `.csv`-bestanden, verplaatst ze atomisch naar een werkmap en sluit dubbele uitvoering uit via `flock`.

```bash change
#!/usr/bin/env bash
set -euo pipefail

WATCH_DIR="/srv/ingest/incoming"
WORK_DIR="/srv/ingest/processing"
DONE_DIR="/srv/ingest/archive"
LOCK_FILE="/run/ingest-watcher.lock"

install -d -m 0750 "${WATCH_DIR}" "${WORK_DIR}" "${DONE_DIR}"

exec 9>"${LOCK_FILE}"
if ! flock -n 9; then
  echo "Watcher draait al (lock actief op ${LOCK_FILE})." >&2
  exit 0
fi

process_file() {
  local src="$1"
  local base
  base="$(basename "${src}")"

  # Sla tijdelijke of verborgen uploadbestanden over
  [[ "${base}" == *.csv ]] || return 0
  [[ -f "${src}" ]] || return 0

  local work_path="${WORK_DIR}/${base}"
  mv "${src}" "${work_path}"
  echo "$(date -Iseconds) Verwerken van ${base}..."

  # Voorbeeldverwerking: tel regels en archiveer
  wc -l "${work_path}" >> /var/log/ingest-summary.log
  mv "${work_path}" "${DONE_DIR}/${base}"
}

# Verwerk eventuele achtergebleven bestanden bij opstarten
for existing in "${WATCH_DIR}"/*.csv; do
  [[ -e "${existing}" ]] && process_file "${existing}"
done

inotifywait -m -q -e close_write -e moved_to --format '%w%f' "${WATCH_DIR}" |
while IFS= read -r filepath; do
  process_file "${filepath}"
done
```

## Voorbeeld

```text output
2026-12-09T20:41:12+01:00 Verwerken van orders-20261209.csv...
2026-12-09T20:42:05+01:00 Verwerken van mutaties-20261209.csv...
```

## Veelvoorkomende fouten

- **Luisteren op `create` in plaats van `close_write`**: Bij `create` vuurt het event zodra het bestand met 0 bytes wordt aangemaakt, terwijl de SFTP-client nog data aan het schrijven is. Gebruik daarom altijd `close_write` én `moved_to` (voor clients die eerst naar `.part` schrijven en daarna hernoemen).
- **Gebruik op NFS- of SMB-netwerkshares**: Linux `inotify` werkt alleen op lokale kernel-events. Bestanden die door een andere host op een NFS-share worden geschreven genereren geen lokaal `inotify`-event.
- **Geen opstart-scan voor achtergebleven bestanden**: Als de service kort gestopt was tijdens een upload, mist `inotifywait` die events. De begin-loop over `${WATCH_DIR}/*.csv` vangt gemiste bestanden direct op.
- **Te lage `max_user_watches`-limiet bij `-r` (recursief)**: Bij het recursief monitoren van grote mappenbomen kan `fs.inotify.max_user_watches` vol raken. Verhoog deze zo nodig via `/etc/sysctl.d/`.

## Controle achteraf

Controleer of de lock actief is en test de volledige keten met zowel directe schrijfoperaties als een atomische `mv`:

```bash safe
sysctl fs.inotify.max_user_watches
printf 'id,status\n1,ok\n' > /srv/ingest/incoming/test-upload.csv
ls -la /srv/ingest/archive/test-upload.csv
tail -n 5 /var/log/ingest-summary.log
```

---
id: auto-lnx-curl-jq-healthcheck-dashboard
title: Lichtgewicht HTTP- en TLS-statusoverzicht genereren met curl -w en jq
category: automatisering
subcategory: Bash
description: Controleer periodiek HTTP-statuscodes, responstijden en TLS-certificaten met curl en jq en genereer een gestructureerd JSON- en Markdown-statusoverzicht.
kind: script
platform: Linux / Bash
difficulty: gemiddeld
tech: [Linux, Bash, curl, jq, OpenSSL]
tags: [curl, jq, healthcheck, monitoring, TLS, statusrapport, http, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [bash-curl-api-statuschecks-retries, auto-lnx-journalctl-json-alerting-script, auto-lnx-systemd-dropin-automatiseren]
status: practice
errorcodes: []
source: curl manpage & jq manual | https://curl.se/docs/manpage.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Niet elke interne test- of beheeromgeving heeft direct een volledige monitoringstack nodig om de beschikbaarheid en responstijd van een handvol webdiensten te volgen. Met `curl -w` (write-out) en `jq` bouw je in enkele tientallen regels Bash een lichtgewicht healthcheck-script dat per endpoint HTTP-status, totale laadtijd, TLS-verificatie en certificaatverloop vastlegt in een herbruikbaar JSON- en tekstoverzicht.

## Kernonderdelen en opties

| Onderdeel | Optie / Veld | Functie |
| --- | --- | --- |
| `curl -sS -o /dev/null` | Stille uitvoer zonder body | Onderdrukt voortgangsbalk en pagina-inhoud, toont alleen fouten |
| `curl -w '%{json}'` | Ingebouwde JSON-metriek (curl >= 7.70) | Levert `http_code`, `time_total`, `time_namelookup` en `ssl_verify_result` direct als JSON |
| `--connect-timeout` / `--max-time` | `5` / `10` seconden | Voorkomt dat één traag endpoint het hele statusrapport blokkeert |
| `openssl s_client` | `-servername` + `x509 -noout -enddate` | Leest de exacte vervaldatum van het TLS-certificaat met SNI |
| `jq -s` | Slurp-modus | Combineert losse endpoint-resultaten tot één valide JSON-rapport en tabel |

## Stappenplan en voorbeeldscript

Plaats de te controleren URL's in `/etc/healthcheck/endpoints.txt` (één URL per regel) en laat onderstaand script periodiek draaien via een systemd-timer. Het schrijft zowel `status.json` (voor dashboards of vervolgscripts) als een leesbaar `status.md`-overzicht atomisch weg.

```bash change
#!/usr/bin/env bash
set -euo pipefail

ENDPOINTS_FILE="${1:-/etc/healthcheck/endpoints.txt}"
OUT_DIR="/var/lib/healthcheck"
JSON_OUT="${OUT_DIR}/status.json"
REPORT_OUT="${OUT_DIR}/status.md"

install -d -m 0755 "${OUT_DIR}"
TMP_JSON="$(mktemp)"
TMP_MD="$(mktemp)"
trap 'rm -f "${TMP_JSON}" "${TMP_MD}"' EXIT

check_endpoint() {
  local url="$1"
  local host cert_end days_left metric

  host="$(printf '%s\n' "${url}" | sed -E 's#^https?://([^/:]+).*#\1#')"
  metric="$(curl -sS -L -o /dev/null --connect-timeout 5 --max-time 10 -w '%{json}' "${url}" || true)"

  days_left="null"
  if [[ "${url}" == https://* ]]; then
    cert_end="$(echo | openssl s_client -servername "${host}" -connect "${host}:443" 2>/dev/null \
      | openssl x509 -noout -enddate 2>/dev/null | cut -d= -f2 || true)"
    if [[ -n "${cert_end}" ]]; then
      local end_epoch now_epoch
      end_epoch="$(date -d "${cert_end}" +%s)"
      now_epoch="$(date +%s)"
      days_left="$(( (end_epoch - now_epoch) / 86400 ))"
    fi
  fi

  jq -n \
    --arg url "${url}" \
    --arg checked_at "$(date -u +%Y-%m-%dT%H:%M:%SZ)" \
    --argjson days_left "${days_left}" \
    --argjson curl_data "${metric:-"{}"}" '
    {
      url: $url,
      checked_at: $checked_at,
      http_code: ($curl_data.http_code // 0),
      time_ms: (((($curl_data.time_total // 0) * 1000) | round)),
      tls_days_left: $days_left,
      status: (
        if ($curl_data.http_code // 0) >= 200 and ($curl_data.http_code // 0) < 400
           and ($days_left == null or $days_left > 14)
        then "OK" else "ALERT" end
      )
    }
  '
}

while IFS= read -r url; do
  [[ -z "${url}" || "${url}" == \#* ]] && continue
  check_endpoint "${url}"
done < "${ENDPOINTS_FILE}" | jq -s '.' > "${TMP_JSON}"

{
  echo "# Service Statusoverzicht ($(date -u '+%Y-%m-%d %H:%M UTC'))"
  echo ""
  echo "| Endpoint | Status | HTTP | Tijd (ms) | TLS-dagen |"
  echo "| --- | --- | --- | --- | --- |"
  jq -r '.[] | "| \(.url) | \(.status) | \(.http_code) | \(.time_ms) | \(.tls_days_left // "-") |"' "${TMP_JSON}"
} > "${TMP_MD}"

install -m 0644 "${TMP_JSON}" "${JSON_OUT}"
install -m 0644 "${TMP_MD}" "${REPORT_OUT}"
cat "${REPORT_OUT}"
```

## Voorbeeld

```text output
# Service Statusoverzicht (2026-12-09 20:50 UTC)

| Endpoint | Status | HTTP | Tijd (ms) | TLS-dagen |
| --- | --- | --- | --- | --- |
| https://portal.example.internal/health | OK | 200 | 48 | 64 |
| https://api.example.internal/ready | OK | 200 | 31 | 52 |
| https://legacy.example.internal/ | ALERT | 502 | 12 | 9 |
```

## Veelvoorkomende fouten

- **Oudere `curl`-versie zonder `%{json}`**: Op oudere distributies (curl < 7.70) bestaat `%{json}` niet. Gebruik daar een expliciete formatstring zoals `-w '{"http_code":%{http_code},"time_total":%{time_total}}'`.
- **Vergeten van `-servername` bij `openssl s_client`**: Zonder SNI levert een reverse proxy vaak het standaard- of fallback-certificaat terug, waardoor je de verkeerde vervaldatum meet.
- **Geen atomische vervanging van het uitvoerbestand**: Rechtstreeks schrijven naar `status.json` zorgt ervoor dat een webserver of dashboard halverwege een onvolledig JSON-bestand leest. Schrijf daarom altijd eerst naar `mktemp` en plaats het resultaat daarna met `install` of `mv`.
- **Niet-gevolgde redirects (`301`/`302`)**: Zonder `-L` rapporteert `curl` de redirect zelf in plaats van de eindbestemming; controleer per endpoint of je de redirect of het einddoel wilt meten.

## Controle achteraf

Valideer dat het gegenereerde JSON-bestand geldig is en controleer of endpoints met status `ALERT` eenvoudig als exitcode voor monitoring zijn uit te lezen:

```bash safe
jq empty /var/lib/healthcheck/status.json
jq -e 'all(.[]; .status == "OK")' /var/lib/healthcheck/status.json && echo "Alle endpoints OK" || echo "Minstens één endpoint in ALERT"
```

---
id: auto-lnx-podman-quadlet-systemd-containers
title: Rootless containers declaratief beheren als systemd-services met Podman Quadlets
category: virtualisatie
subcategory: Containers
description: Beheer rootless Podman-containers declaratief met Quadlet .container-bestanden zodat systemd ze automatisch genereert, start, herstart en bijwerkt.
kind: procedure
platform: Linux / Podman / systemd
difficulty: gemiddeld
tech: [Linux, Podman, systemd, Quadlet]
tags: [podman, quadlet, rootless, systemd, containers, auto-update, declaratief, automatisering, daemonless, linger, loginctl, user-namespaces, subuid]
wp: [P2-K1-W2, B1-K2-W1, B1-K2-W2]
related: [containers-versus-vms, docker-basis-run-ps-logs, dockerfile-recepten-voor-beheerders, auto-lnx-systemd-dropin-automatiseren, auto-lnx-journalctl-json-alerting-script]
status: practice
errorcodes: []
source: Podman Quadlet documentatie (podman-systemd.unit) | https://docs.podman.io/en/latest/markdown/podman-systemd.unit.5.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het verouderde `podman generate systemd` leverde lange, lastig te onderhouden unitbestanden op. Met Podman Quadlets (vanaf Podman 4.4+) beschrijf je een rootless container kort en declaratief in een `.container`-bestand onder `~/.config/containers/systemd/`. De ingebouwde systemd-generator vertaalt dit bestand tijdens `daemon-reload` automatisch naar een volwaardige systemd-service met herstartbeleid, logging in `journald` en optionele automatische image-updates.

## Kernonderdelen en opties

| Onderdeel / Richtlijn | Locatie / Voorbeeld | Functie |
| --- | --- | --- |
| `~/.config/containers/systemd/` | Gebruikersmap voor rootless Quadlets | Systemd-usergenerator leest hier `.container`-, `.network`- en `.volume`-bestanden |
| `/etc/containers/systemd/` | Systeemmap voor rootful Quadlets | Voor systeemwijde containers onder `systemctl` (zonder `--user`) |
| `[Container]` | `Image=`, `PublishPort=`, `Volume=` | Declaratieve omschrijving van image, poortmapping en mounts |
| `AutoUpdate=registry` | Onder `[Container]` | Maakt automatische updates met rollback via `podman-auto-update.timer` mogelijk |
| `loginctl enable-linger <user>` | Eenmalige hostinstelling | Zorgt dat rootless user-services blijven draaien na uitloggen en starten bij boot |
| `Z`-label bij `Volume=` | `/pad:/doel:ro,Z` | Past SELinux-context automatisch aan op RHEL/Fedora-systemen |

Podman draait zonder centrale daemon. Een rootless container leeft in de Linux user namespace van een gewone gebruiker: via `/etc/subuid` en `/etc/subgid` krijgt die gebruiker een bereik van onderliggende UID's en GID's, zodat processen in de container geïsoleerd blijven van root op de host.

## Stappenplan en voorbeeldscript

Controleer eerst of Podman beschikbaar is en of de servicegebruiker een `subuid`- en `subgid`-bereik heeft (zonder bereik werkt rootless Podman niet):

```bash safe
podman --version
grep "^svc-web:" /etc/subuid /etc/subgid
```

Activeer daarna `linger` voor de servicegebruiker (als root) en maak daarna als rootless gebruiker een `.container`-Quadlet aan voor een statische Nginx-container met eigen configuratiemap en geheugenlimiet.

```bash change
# Eenmalig als root uitvoeren voor de doelgebruiker (bijv. svc-web)
loginctl enable-linger svc-web
```

```bash change
# Uitvoeren als rootless gebruiker (svc-web)
set -euo pipefail

QUADLET_DIR="${HOME}/.config/containers/systemd"
SITE_DIR="${HOME}/srv/status-site"
install -d -m 0755 "${QUADLET_DIR}" "${SITE_DIR}"

cat <<'EOF' > "${QUADLET_DIR}/status-web.container"
[Unit]
Description=Rootless Nginx status-site via Podman Quadlet
After=network-online.target

[Container]
Image=docker.io/library/nginx:1.27-alpine
ContainerName=status-web
PublishPort=127.0.0.1:8080:80
Volume=%h/srv/status-site:/usr/share/nginx/html:ro,Z
ReadOnly=true
Tmpfs=/var/cache/nginx:rw,noexec,nosuid
Tmpfs=/var/run:rw,noexec,nosuid
AutoUpdate=registry

[Service]
Restart=on-failure
RestartSec=5s
MemoryMax=256M

[Install]
WantedBy=default.target
EOF

systemctl --user daemon-reload
systemctl --user start status-web.service
systemctl --user enable --now podman-auto-update.timer
```

## Voorbeeld

```text output
● status-web.service - Rootless Nginx status-site via Podman Quadlet
     Loaded: loaded (/home/svc-web/.config/containers/systemd/status-web.container; generated)
     Active: active (running) since Wed 2026-12-09 21:05:14 CET; 12s ago
   Main PID: 4821 (conmon)
     Memory: 14.2M (max: 256.0M)
        CPU: 185ms
```

## Veelvoorkomende fouten

- **Vergeten van `loginctl enable-linger`**: Zonder linger stopt systemd alle rootless containers zodra de SSH-sessie van de gebruiker wordt gesloten, en starten ze niet automatisch na een reboot.
- **`systemctl --user enable status-web.service` uitvoeren**: Gegenereerde Quadlet-units kun je niet handmatig `enable`-en; de sectie `[Install]` met `WantedBy=default.target` in het `.container`-bestand zorgt automatisch voor de symlink bij `daemon-reload`.
- **Geen `XDG_RUNTIME_DIR` bij `su - svc-web`**: Gebruik liever een echte SSH-login of `machinectl shell svc-web@` zodat de gebruikers-D-Bus en `systemctl --user` zonder verbindingsfouten werken.
- **Permission denied op bind-mount (SELinux)**: Op RHEL-, Fedora- of Rocky Linux-hosts ontbreekt het `:Z`-label op de `Volume`-regel.
- **Unit wordt niet gevonden**: Een syntaxis- of sectiefout in het `.container`-bestand voorkomt dat de Quadlet-generator de `.service`-unit aanmaakt; inspecteer fouten met `/usr/libexec/podman/quadlet --user --dryrun`.
- **Privileged poort onder 1024 in rootless modus**: Rootless containers mogen standaard geen poort 80 of 443 binden. Bind naar `127.0.0.1:8080` achter een reverse proxy of verlaag `net.ipv4.ip_unprivileged_port_start` via `sysctl`.

## Controle achteraf

Controleer de gegenereerde systemd-unit, test de Quadlet-generator in dry-run-modus en verifieer of de container en logs correct draaien:

```bash safe
/usr/libexec/podman/quadlet --user --dryrun
systemctl --user status status-web.service --no-pager
podman ps --format 'table {{.Names}}\t{{.Status}}\t{{.Ports}}'
journalctl --user -u status-web.service -n 15 --no-pager
loginctl show-user svc-web -p Linger
```
