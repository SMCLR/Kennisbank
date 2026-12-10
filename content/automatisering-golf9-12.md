---
id: auto-bash-cert-expiry-ssl-check-script
title: TLS-certificaatvervaldata controleren voor meerdere domeinen met OpenSSL
category: automatisering
subcategory: Bash
description: Controleer automatisch de vervaldatum van TLS-certificaten voor tientallen domeinen met openssl s_client en signaleer verlopen of bijna verlopen certificaten.
kind: script
platform: Linux / Bash
difficulty: gemiddeld
tech: [Bash, OpenSSL, Linux, TLS]
tags: [Bash, OpenSSL, TLS, SSL, certificaat, vervaldatum, monitoring, SNI, cron, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [bash-scriptbasis, bash-systeem-healthcheck-script-schijf-geheugen-load, auto-bash-dns-propagatie-checker]
status: practice
errorcodes: []
source: OpenSSL Documentation | https://docs.openssl.org/master/man1/openssl-s_client/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een verlopen TLS-certificaat veroorzaakt direct uitval voor gebruikers, API-clients en gekoppelde diensten. Zelfs wanneer vernieuwing via ACME of Certbot is geautomatiseerd, kan een firewallwijziging of DNS-fout een verlenging ongemerkt blokkeren. Met een lichtgewicht Bash-script op basis van `openssl` controleer je periodiek een lijst met domeinen en ontvang je tijdig een waarschuwing ruim vóór de vervaldatum.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `timeout 5` | Begrenst de maximale wachttijd per verbinding | Voorkomt dat een onbereikbare host het script blokkeert |
| `openssl s_client -servername` | Stuurt de SNI-hostnaam mee in de TLS-handshake | Verplicht bij virtual hosting met meerdere certificaten op één IP |
| `openssl x509 -noout -enddate` | Extraheert uitsluitend de `notAfter`-datum | Basis voor het berekenen van de resterende dagen |
| `date -d "$enddate" +%s` | Zet de certificaatdatum om naar Unix-epochseconden | Nauwkeurige berekening van resterende geldigheidsduur |
| `WARN_DAYS` / `CRIT_DAYS` | Drempelwaarden voor waarschuwing en kritieke melding | Scheidt vroegtijdige aandachtspunten van urgente incidenten |
| Exitcode (`0`, `1`, `2`) | Rapporteert de hoogste ernst naar cron of monitoring | Direct bruikbaar in CI-pipelines of Nagios/Zabbix-checks |

## Stappenplan en voorbeeldscript

Maak eerst een inventarisbestand `/etc/ssl-check/domains.txt` aan met één domein per regel. Optioneel kun je een afwijkende poort opgeven met `domein:poort`.

```text
# Productiedomeinen voor TLS-controle
portal.voorbeeld.nl
api.voorbeeld.nl:443
mail.voorbeeld.nl:465
intern-beheer.voorbeeld.nl:8443
```

Sla het onderstaande script op als `/usr/local/bin/check-cert-expiry.sh` en maak het uitvoerbaar met `chmod 755`. Het script ondersteunt SNI, slaat commentaarregels over en rapporteert de status per host.

```bash safe
#!/usr/bin/env bash
set -euo pipefail

DOMAINS_FILE="${1:-/etc/ssl-check/domains.txt}"
WARN_DAYS="${WARN_DAYS:-30}"
CRIT_DAYS="${CRIT_DAYS:-14}"
TIMEOUT_SEC="${TIMEOUT_SEC:-5}"

if [[ ! -r "$DOMAINS_FILE" ]]; then
    echo "FOUT: Domeinlijst niet leesbaar: $DOMAINS_FILE" >&2
    exit 2
fi

now_epoch="$(date +%s)"
exit_code=0

printf '%-32s %-8s %-12s %s\n' "HOST:POORT" "STATUS" "DAGEN" "VERVALDATUM"

while IFS= read -r line || [[ -n "$line" ]]; do
    # Verwijder witruimte en sla lege regels of commentaar over
    entry="$(printf '%s' "$line" | sed 's/#.*//; s/^[[:space:]]*//; s/[[:space:]]*$//')"
    [[ -z "$entry" ]] && continue

    host="${entry%%:*}"
    port="${entry#*:}"
    [[ "$host" == "$port" ]] && port="443"

    cert_end="$(timeout "$TIMEOUT_SEC" openssl s_client \
        -servername "$host" \
        -connect "${host}:${port}" </dev/null 2>/dev/null \
        | openssl x509 -noout -enddate 2>/dev/null \
        | cut -d= -f2 || true)"

    if [[ -z "$cert_end" ]]; then
        printf '%-32s %-8s %-12s %s\n' "${host}:${port}" "ERROR" "-" "Geen TLS-certificaat ontvangen"
        exit_code=2
        continue
    fi

    end_epoch="$(date -d "$cert_end" +%s)"
    days_left=$(( (end_epoch - now_epoch) / 86400 ))

    if (( days_left <= CRIT_DAYS )); then
        status="CRIT"
        exit_code=2
    elif (( days_left <= WARN_DAYS )); then
        status="WARN"
        (( exit_code < 1 )) && exit_code=1
    else
        status="OK"
    fi

    printf '%-32s %-8s %-12s %s\n' "${host}:${port}" "$status" "$days_left" "$cert_end"
done < "$DOMAINS_FILE"

exit "$exit_code"
```

## Voorbeeld

```text output
HOST:POORT                       STATUS   DAGEN        VERVALDATUM
portal.voorbeeld.nl:443          OK       64           Feb 11 10:15:00 2027 GMT
api.voorbeeld.nl:443             WARN     21           Dec 30 08:00:00 2026 GMT
mail.voorbeeld.nl:465            CRIT     6            Dec 15 23:59:59 2026 GMT
intern-beheer.voorbeeld.nl:8443  ERROR    -            Geen TLS-certificaat ontvangen
```

## Veelvoorkomende fouten

- **`-servername` vergeten bij SNI**: Zonder `-servername "$host"` stuurt OpenSSL geen SNI-extensie mee en geeft een reverse proxy of webserver vaak het standaardcertificaat terug in plaats van het certificaat van het gevraagde domein.
- **OpenSSL blijft hangen op stdin**: Zonder `</dev/null` wacht `openssl s_client` op invoer na de handshake. Combineer altijd `</dev/null` met `timeout`.
- **STARTTLS-poorten controleren als directe TLS**: Poorten zoals SMTP `587` of IMAP `143` vereisen `-starttls smtp` of `-starttls imap`; zonder die vlag faalt de handshake.
- **Portabiliteit van `date -d`**: De optie `date -d` werkt op GNU/Linux, maar niet op BSD of macOS (daar is `date -j -f` nodig). Gebruik het script daarom op Linux-beheerhosts of test de `date`-variant expliciet.

## Controle achteraf

Test het script handmatig met een korte testlijst en controleer zowel de uitvoer als de exitcode (`$?`).

```bash safe
bash -n /usr/local/bin/check-cert-expiry.sh
WARN_DAYS=45 CRIT_DAYS=15 /usr/local/bin/check-cert-expiry.sh /etc/ssl-check/domains.txt
echo "Exitcode: $?"
```

---
id: auto-bash-disk-inode-alert-drempels
title: Schijfruimte en inodes bewaken met drempelwaarden in Bash
category: automatisering
subcategory: Bash
description: Bewaak zowel schijfgebruik (df -P) als inode-verbruik (df -Pi) op Linux-filesystems en genereer tijdige waarschuwingen voordat services vastlopen.
kind: script
platform: Linux / Bash
difficulty: beginner
tech: [Bash, Linux, coreutils, syslog]
tags: [Bash, df, inodes, schijfruimte, monitoring, syslog, alert, Linux, cron, opslag]
wp: [P2-K1-W2, B1-K2-W2]
related: [bash-systeem-healthcheck-script-schijf-geheugen-load, bash-scriptbasis, auto-bash-docker-prune-veilig-opschonen]
status: practice
errorcodes: []
source: GNU Coreutils df Documentation | https://www.gnu.org/software/coreutils/manual/html_node/df-invocation.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Linux-server kan de foutmelding `No space left on device` geven terwijl `df -h` nog tientallen gigabytes vrije ruimte toont. De oorzaak is dan vaak een uitgeputte inode-tabel door miljoenen kleine cache-, sessie- of mailbestanden. Door zowel blokgebruik als inode-gebruik in één Bash-script te controleren, voorkom je onverwachte database- of applicatie-uitval.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `df -P` | POSIX-uitvoer op exact één regel per mountpunt | Voorkomt regelafbreking bij lange LVM- of UUID-paden |
| `df -Pi` | Toont inode-aantallen en inode-percentage per mountpunt | Detecteert uitgeputte inodes op ext4- en xfs-volumes |
| `-x tmpfs -x devtmpfs -x squashfs` | Sluit virtuele en read-only filesystems uit | Voorkomt valse meldingen van snap-packages of geheugenschijven |
| `awk 'NR>1'` | Slaat de kopregel van `df` over en selecteert kolommen | Betrouwbare veldsplitsing voor percentages en mountpunten |
| `logger -t disk-inode-check` | Schrijft gestructureerde meldingen naar syslog/journald | Centrale logging en eenvoudige koppeling met log-alerting |

## Stappenplan en voorbeeldscript

Sla onderstaand script op als `/usr/local/bin/check-disk-inodes.sh`. Het controleert alle lokale schijven op zowel blokruimte als inodes, slaat filesystems zonder numeriek inode-percentage (zoals `vfat` of bepaalde netwerkshares) netjes over en logt overschrijdingen naar `journald`.

```bash safe
#!/usr/bin/env bash
set -euo pipefail

WARN_DISK="${WARN_DISK:-80}"
CRIT_DISK="${CRIT_DISK:-90}"
WARN_INODE="${WARN_INODE:-80}"
CRIT_INODE="${CRIT_INODE:-90}"
TAG="disk-inode-check"

EXCLUDES=(-x tmpfs -x devtmpfs -x squashfs -x overlay -x efivarfs)
exit_code=0

check_metric() {
    local metric="$1"
    local warn="$2"
    local crit="$3"
    local df_flag="$4"

    while read -r fs pct mountpoint; do
        # Sla filesystems zonder numeriek percentage over (bijv. '-')
        [[ "$pct" =~ ^[0-9]+%$ ]] || continue
        local value="${pct%\%}"

        if (( value >= crit )); then
            msg="CRIT [$metric] $mountpoint ($fs) op ${value}% (drempel ${crit}%)"
            echo "$msg"
            logger -t "$TAG" -p user.crit "$msg"
            exit_code=2
        elif (( value >= warn )); then
            msg="WARN [$metric] $mountpoint ($fs) op ${value}% (drempel ${warn}%)"
            echo "$msg"
            logger -t "$TAG" -p user.warning "$msg"
            (( exit_code < 1 )) && exit_code=1
        fi
    done < <(df "$df_flag" "${EXCLUDES[@]}" 2>/dev/null | awk 'NR>1 {print $1, $5, $6}')
}

check_metric "DISK" "$WARN_DISK" "$CRIT_DISK" "-P"
check_metric "INODE" "$WARN_INODE" "$CRIT_INODE" "-Pi"

if (( exit_code == 0 )); then
    echo "OK: Alle gecontroleerde filesystems onder de drempelwaarden (disk < ${WARN_DISK}%, inodes < ${WARN_INODE}%)."
fi

exit "$exit_code"
```

Plan het script bijvoorbeeld elk kwartier via cron in `/etc/cron.d/disk-inode-check`:

```text
*/15 * * * * root /usr/local/bin/check-disk-inodes.sh >/dev/null 2>&1
```

## Voorbeeld

```text output
WARN [DISK] /var/log (/dev/mapper/vg0-lv_var) op 84% (drempel 80%)
CRIT [INODE] /var/spool (/dev/mapper/vg0-lv_spool) op 96% (drempel 90%)
```

## Veelvoorkomende fouten

- **`df -h` parsen zonder `-P`**: Lange device-paden zoals `/dev/mapper/vg_system-lv_root` worden door `df -h` over twee regels verdeeld, waardoor `awk '{print $5}'` het verkeerde veld leest. Gebruik altijd `-P`.
- **Snap-mounts (`squashfs`) meenemen**: Squashfs-mounts staan altijd op 100% gebruik. Zonder `-x squashfs` genereert het script op Ubuntu-servers continu kritieke meldingen.
- **Inodes vergeten bij `overlay` of `vfat`**: Filesystems zoals `/boot/efi` (`vfat`) tonen `-` in de kolom `IUse%`. Zonder regex-controle (`^[0-9]+%$`) geeft een numerieke vergelijking in Bash een syntaxisfout.
- **Geen actie na inode-melding**: Als `/var` vol zit met inodes, gebruik dan `find /var -xdev -printf '%h\n' | sort | uniq -c | sort -rn | head -n 10` om snel de map met de meeste bestanden op te sporen.

## Controle achteraf

Verifieer het script met tijdelijk verlaagde drempelwaarden en controleer of de meldingen in `journald` verschijnen.

```bash safe
bash -n /usr/local/bin/check-disk-inodes.sh
WARN_DISK=10 CRIT_DISK=95 WARN_INODE=5 /usr/local/bin/check-disk-inodes.sh
journalctl -t disk-inode-check -n 5 --no-pager
```

---
id: auto-bash-mysql-pg-dump-retentie-encrypt
title: Versleutelde database-dumps met compressie en GFS-retentie in Bash
category: automatisering
subcategory: Bash
description: Automatiseer PostgreSQL- of MariaDB-dumps met gzip-compressie, age-versleuteling, flock-vergrendeling en Grandfather-Father-Son retentiebeheer.
kind: procedure
platform: Linux / Bash
difficulty: gevorderd
tech: [Bash, PostgreSQL, age, Linux]
tags: [Bash, backup, pg_dump, mysqldump, encryptie, age, GFS, retentie, flock, database]
wp: [P2-K1-W2, P2-K2-W1]
related: [bash-backup-cron, bash-flock-lockbestand-enkele-instantie, bash-script-signalen-opruimen-trap, auto-bash-borgbackup-restic-script]
status: practice
errorcodes: []
source: PostgreSQL pg_dump Documentation | https://www.postgresql.org/docs/current/app-pgdump.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Onversleutelde SQL-dumps op een back-upserver vormen een groot datalekrisico, en een eenvoudige bewaartermijn van bijvoorbeeld zeven dagen beschermt niet tegen fouten die pas weken later worden ontdekt. Met een Bash-script dat `pg_dump` (of `mysqldump`) direct door `gzip` en `age` streamt, maak je compacte, versleutelde dumps met gestructureerde GFS-retentie (dagelijks, wekelijks, maandelijks) zonder onversleutelde tussenbestanden op schijf.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `umask 077` | Beperkt bestandsrechten direct bij aanmaak | Voorkomt dat andere gebruikers dumps of logs lezen |
| `flock -n 9` | Zorgt voor maximaal één gelijktijdige uitvoering | Voorkomt overlappende dumps bij grote databases |
| `pg_dump` / `mysqldump --single-transaction` | Maakt een consistente logische dump | Consistente momentopname zonder tabellen langdurig te blokkeren |
| `age -r <publieke-sleutel>` | Versleutelt met een publieke sleutel (asymmetrisch) | De productieserver heeft geen privésleutel nodig om te back-uppen |
| GFS-retentie (`daily`/`weekly`/`monthly`) | Bewaart meerdere tijdshorizonten | Balans tussen herstelopties en opslagverbruik |
| `trap` op `EXIT` | Verwijdert onvolledige tijdelijke bestanden bij fout | Voorkomt halve, onbruikbare dumps in de back-upmap |

## Stappenplan en voorbeeldscript

Genereer eerst een `age`-sleutelpaar op een veilige beheerhost (`age-keygen -o backup-key.txt`). Bewaar de privésleutel offline in een wachtwoordkluis en plaats alleen de publieke sleutel (`age1...`) op de databaseserver. Voor database-authenticatie gebruik je `~/.pgpass` (rechten `0600`) of voor MariaDB `~/.my.cnf` (`0600`), nooit wachtwoorden op de commandoregel.

```bash change
#!/usr/bin/env bash
set -euo pipefail
umask 077

DB_NAME="${DB_NAME:-app_prod}"
DB_USER="${DB_USER:-backup_reader}"
BACKUP_ROOT="/var/backups/postgres"
LOCK_FILE="/run/lock/db-backup-${DB_NAME}.lock"
AGE_RECIPIENT_FILE="/etc/backup/age-recipient.pub"

DAILY_KEEP_DAYS=7
WEEKLY_KEEP_DAYS=28
MONTHLY_KEEP_DAYS=180

exec 9>"$LOCK_FILE"
if ! flock -n 9; then
    echo "FOUT: Back-up voor ${DB_NAME} draait al." >&2
    exit 1
fi

if [[ ! -r "$AGE_RECIPIENT_FILE" ]]; then
    echo "FOUT: Publieke age-sleutel niet gevonden: $AGE_RECIPIENT_FILE" >&2
    exit 1
fi
AGE_RECIPIENT="$(tr -d '[:space:]' < "$AGE_RECIPIENT_FILE")"

# Bepaal GFS-categorie: 1e van de maand = monthly, zondag = weekly, anders daily
day_of_month="$(date +%d)"
day_of_week="$(date +%u)"
if [[ "$day_of_month" == "01" ]]; then
    tier="monthly"
elif [[ "$day_of_week" == "7" ]]; then
    tier="weekly"
else
    tier="daily"
fi

target_dir="${BACKUP_ROOT}/${tier}"
mkdir -p "$target_dir"

timestamp="$(date +%Y%m%d-%H%M%S)"
final_file="${target_dir}/${DB_NAME}-${timestamp}.sql.gz.age"
tmp_file="${final_file}.part"

cleanup() {
    rm -f "$tmp_file"
}
trap cleanup EXIT

# Stream dump -> gzip -> age zonder onversleutelde data op schijf
pg_dump -U "$DB_USER" --no-owner --no-privileges "$DB_NAME" \
    | gzip -6 \
    | age -r "$AGE_RECIPIENT" -o "$tmp_file"

mv "$tmp_file" "$final_file"
sha256sum "$final_file" > "${final_file}.sha256"

# GFS-retentie toepassen per map
find "${BACKUP_ROOT}/daily" -type f -mtime "+${DAILY_KEEP_DAYS}" -delete 2>/dev/null || true
find "${BACKUP_ROOT}/weekly" -type f -mtime "+${WEEKLY_KEEP_DAYS}" -delete 2>/dev/null || true
find "${BACKUP_ROOT}/monthly" -type f -mtime "+${MONTHLY_KEEP_DAYS}" -delete 2>/dev/null || true

echo "OK: Versleutelde ${tier}-dump opgeslagen als ${final_file}"
```

Gebruik je MariaDB of MySQL in plaats van PostgreSQL, vervang dan de `pg_dump`-regel door `mysqldump --single-transaction --quick --routines --triggers "$DB_NAME"`.

## Voorbeeld

```text output
OK: Versleutelde daily-dump opgeslagen als /var/backups/postgres/daily/app_prod-20261209-020004.sql.gz.age
```

## Veelvoorkomende fouten

- **Privésleutel op de productieserver laten staan**: Als een aanvaller de server overneemt, kan deze zowel de database als de back-ups ontsleutelen. Gebruik asymmetrische versleuteling (`age -r`) zodat alleen de publieke sleutel op de server staat.
- **Pipe-fouten negeren zonder `pipefail`**: Zonder `set -o pipefail` slaagt de pijplijn `pg_dump | gzip | age` zelfs wanneer `pg_dump` faalt, wat leidt tot een geldig versleuteld maar leeg bestand.
- **Wachtwoorden in CLI-argumenten (`-p` of `PGPASSWORD=...`)**: Commandoregelargumenten zijn zichtbaar via `ps aux`. Gebruik altijd `~/.pgpass` of `~/.my.cnf` met rechten `0600`.
- **Nooit een hersteltest uitvoeren**: Een dump is pas betrouwbaar als ontsleuteling en import periodiek worden getest op een staging-database.

## Controle achteraf

Controleer integriteit, bestandsrechten en de ontsleutelbaarheid van het archief op een beheerhost met de privésleutel.

```bash safe
ls -la /var/backups/postgres/daily/
sha256sum -c /var/backups/postgres/daily/app_prod-*.sha256
# Op een veilige herstelhost met privésleutel:
age -d -i /pad/naar/backup-key.txt app_prod-20261209-020004.sql.gz.age | gzip -t && echo "Archief geldig"
```

---
id: auto-bash-borgbackup-restic-script
title: Gededupliceerde off-site back-ups automatiseren met Restic
category: automatisering
subcategory: Bash
description: Automatiseer gededupliceerde, versleutelde off-site back-ups naar SFTP of S3 met Restic, inclusief retentiebeleid, pruning en steekproefsgewijze integriteitscontrole.
kind: procedure
platform: Linux / Bash
difficulty: gemiddeld
tech: [Bash, Restic, BorgBackup, Linux]
tags: [Bash, Restic, BorgBackup, backup, deduplicatie, encryptie, off-site, SFTP, S3, retentie]
wp: [P2-K1-W2, P2-K2-W1]
related: [bash-backup-cron, bash-flock-lockbestand-enkele-instantie, auto-bash-mysql-pg-dump-retentie-encrypt, auto-bash-lvm-snapshot-backup-wrapper]
status: practice
errorcodes: []
source: Restic Official Documentation | https://restic.readthedocs.io/en/stable/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Traditionele `tar`- of `rsync`-back-ups bieden zonder extra lagen geen client-side encryptie en zijn inefficiënt bij veel grote, licht gewijzigde bestanden. Met Restic (of BorgBackup) worden databestanden op blokniveau gededupliceerd, gecomprimeerd en vóór verzending versleuteld opgeslagen op een off-site doel zoals SFTP of S3-compatibele objectopslag.

## Kernonderdelen en opties

| Onderdeel | Functie | Restic / Borg equivalent |
| --- | --- | --- |
| `RESTIC_REPOSITORY` | Doelpad van de repository (`sftp:`, `s3:`, lokaal) | `BORG_REPO` bij BorgBackup |
| `RESTIC_PASSWORD_FILE` | Bestand (`0600`) met het repository-wachtwoord | `BORG_PASSCOMMAND` of `BORG_PASSPHRASE` |
| `restic backup --one-file-system` | Maakt snapshot zonder andere mounts te doorkruisen | `borg create --one-file-system` |
| `restic forget --prune` | Past retentie toe en geeft ongebruikte blokken vrij | `borg prune` gevolgd door `borg compact` |
| `restic check --read-data-subset=5%` | Controleert metadata én een steekproef van datablokken | `borg check --verify-data` |
| `--exclude-file` | Sluit tijdelijke mappen en caches uit | `--exclude-from` bij BorgBackup |

## Stappenplan en voorbeeldscript

Initialiseer de repository eenmalig met `restic init` nadat je `/etc/restic/env` (`chmod 600`) en `/etc/restic/password` (`chmod 600`) hebt aangemaakt. Gebruik voor S3 of SFTP omgevingsvariabelen uit het root-only env-bestand.

```text
# /etc/restic/env (chmod 600, eigenaar root:root)
RESTIC_REPOSITORY="sftp:backupuser@backup.voorbeeld.nl:/srv/restic/web01"
RESTIC_PASSWORD_FILE="/etc/restic/password"
RESTIC_CACHE_DIR="/var/cache/restic"
```

Maak `/etc/restic/excludes.txt` aan voor paden die niet in de back-up horen (`/var/cache`, `/tmp`, `*.sock`). Sla daarna het back-upscript op als `/usr/local/bin/restic-backup.sh`:

```bash change
#!/usr/bin/env bash
set -euo pipefail

ENV_FILE="/etc/restic/env"
EXCLUDE_FILE="/etc/restic/excludes.txt"
LOCK_FILE="/run/lock/restic-backup.lock"
BACKUP_PATHS=("/etc" "/srv/www" "/var/backups/postgres")

exec 9>"$LOCK_FILE"
if ! flock -n 9; then
    echo "FOUT: Er draait al een Restic-back-up." >&2
    exit 1
fi

set -a
# shellcheck source=/dev/null
source "$ENV_FILE"
set +a

echo "[$(date -Is)] Start Restic-back-up naar $RESTIC_REPOSITORY"
restic backup "${BACKUP_PATHS[@]}" \
    --one-file-system \
    --exclude-caches \
    --exclude-file="$EXCLUDE_FILE" \
    --tag automated

echo "[$(date -Is)] Retentiebeleid en pruning toepassen"
restic forget \
    --tag automated \
    --keep-daily 7 \
    --keep-weekly 4 \
    --keep-monthly 6 \
    --prune

# Voer op zondag een steekproefsgewijze dataverificatie uit
if [[ "$(date +%u)" == "7" ]]; then
    echo "[$(date -Is)] Wekelijkse integriteitscontrole (5% datablokken)"
    restic check --read-data-subset=5%
fi

echo "[$(date -Is)] Restic-back-up succesvol afgerond"
```

## Voorbeeld

```text output
[2026-12-09T03:00:01+01:00] Start Restic-back-up naar sftp:backupuser@backup.voorbeeld.nl:/srv/restic/web01
Files:          12 new,    48 changed, 18420 unmodified
Dirs:            1 new,    14 changed,  2105 unmodified
Added to the repository: 14.820 MiB (5.210 MiB stored)
snapshot 9f3a1c2b saved
[2026-12-09T03:00:18+01:00] Retentiebeleid en pruning toepassen
[2026-12-09T03:00:25+01:00] Restic-back-up succesvol afgerond
```

## Veelvoorkomende fouten

- **Verouderde lock na een afgebroken sessie**: Als een server tijdens een back-up herstart, blijft er soms een lock in de repository achter. Los dit na verificatie op met `restic unlock`.
- **Wachtwoord vergeten buiten de server**: Zonder het wachtwoord uit `/etc/restic/password` is de off-site repository permanent onleesbaar. Sla het wachtwoord altijd los op in een kluis of documentatiebunker.
- **Volle `/root/.cache`**: Restic bewaart lokale metadata in de cache. Stel `RESTIC_CACHE_DIR` expliciet in op een partitie met voldoende vrije ruimte.
- **`--prune` bij elke korte run op grote S3-buckets**: Pruning verplaatst datablokken en genereert extra API-aanroepen. Bij zeer grote repositories kun je `forget` dagelijks draaien en `restic prune` wekelijks in een aparte job plannen.

## Controle achteraf

Controleer de opgeslagen snapshots en test of bestanden zonder fouten kunnen worden opgevraagd.

```bash safe
set -a && source /etc/restic/env && set +a
restic snapshots --latest 5
restic stats --mode restore-size latest
```

---
id: auto-bash-iptables-nftables-backup-restore
title: Firewall-regelsets met nftables veilig testen met rollback-timer
category: automatisering
subcategory: Bash
description: Pas een nieuwe nftables-regelset atomair toe met voorafgaande syntaxcontrole en een automatische rollback-timer die SSH-lockout voorkomt.
kind: procedure
platform: Linux / Bash
difficulty: gevorderd
tech: [Bash, nftables, Linux, Netwerk]
tags: [Bash, nftables, firewall, rollback, lockout, SSH, beveiliging, atomair, Linux, netwerk]
wp: [P2-K1-W2, B1-K3-W2]
related: [bash-ufw-regelset-uit-bestand-toepassen, bash-script-signalen-opruimen-trap, bash-scriptbasis]
status: practice
errorcodes: []
source: nftables Wiki Documentation | https://wiki.nftables.org/wiki-nftables/index.php/Scripting | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een kleine typfout in een firewallregel of default-drop policy op een remote Linux-server kan je eigen SSH-sessie direct afsluiten. Waar `iptables` regels vaak één voor één verwerkt, laadt `nftables` een compleet bestand atomair in de kernel. Door dit te combineren met een syntaxcheck (`nft -c -f`) en een automatische rollback-timer herstelt het script de oude werkende regelset vanzelf als je de wijziging niet tijdig bevestigt.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `nft list ruleset` | Exporteert de volledige actieve firewallconfiguratie | Back-up maken vóór elke wijziging |
| `nft -c -f <bestand>` | Controleert syntax en verwijzingen zonder toe te passen | Voorkomt mislukte herlaadacties door typfouten |
| `flush ruleset` bovenaan `.nft` | Wist oude tabellen atomair binnen dezelfde transactie | Voorkomt dubbele regels bij herladen |
| Achtergrond-rollback (`sleep` + `nft -f`) | Zet de back-up automatisch terug na de timer | Beschermt tegen permanente SSH-lockout |
| `read -r -t 45` | Wacht op handmatige bevestiging van de beheerder | Bevestigt dat SSH-verkeer nog werkt vóór definitieve opslag |

## Stappenplan en voorbeeldscript

Zorg dat het nieuwe configuratiebestand (`/etc/nftables.conf.new`) altijd begint met `flush ruleset`, zodat `nft -f` de gehele configuratie atomair vervangt. Het onderstaande script `/usr/local/sbin/nft-safe-apply.sh` maakt eerst een back-up, valideert het nieuwe bestand, activeert een rollback-timer van 60 seconden en past de nieuwe regels toe.

```bash change
#!/usr/bin/env bash
set -euo pipefail

NEW_RULES="${1:-/etc/nftables.conf.new}"
LIVE_CONF="/etc/nftables.conf"
BACKUP_DIR="/var/backups/nftables"
ROLLBACK_SECONDS=60

if [[ "$EUID" -ne 0 ]]; then
    echo "FOUT: Voer dit script uit als root." >&2
    exit 1
fi

if [[ ! -r "$NEW_RULES" ]]; then
    echo "FOUT: Regelbestand niet gevonden: $NEW_RULES" >&2
    exit 1
fi

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"
backup_file="${BACKUP_DIR}/ruleset-$(date +%Y%m%d-%H%M%S).nft"

# Sla huidige werkende regelset op inclusief flush ruleset
{
    echo "flush ruleset"
    nft list ruleset
} > "$backup_file"

echo "1. Syntaxcontrole uitvoeren op $NEW_RULES..."
nft -c -f "$NEW_RULES"

echo "2. Rollback-timer starten (${ROLLBACK_SECONDS}s)..."
(
    sleep "$ROLLBACK_SECONDS"
    nft -f "$backup_file"
    logger -t nft-safe-apply -p user.warning "Rollback uitgevoerd: $backup_file hersteld"
) &
rollback_pid=$!

echo "3. Nieuwe regelset atomair toepassen..."
nft -f "$NEW_RULES"

echo "Test nu in een TWEEDE terminal of een nieuwe SSH-verbinding slaagt."
if read -r -t 45 -p "Typ 'JA' binnen 45 seconden om te bevestigen: " answer && [[ "$answer" == "JA" ]]; then
    kill "$rollback_pid" 2>/dev/null || true
    wait "$rollback_pid" 2>/dev/null || true
    cp "$NEW_RULES" "$LIVE_CONF"
    echo "Bevestigd: rollback geannuleerd en $LIVE_CONF bijgewerkt."
else
    echo ""
    echo "Geen geldige bevestiging ontvangen; rollback wordt nu direct uitgevoerd."
    kill "$rollback_pid" 2>/dev/null || true
    nft -f "$backup_file"
    echo "Oude regelset uit $backup_file is hersteld."
    exit 1
fi
```

## Voorbeeld

```text output
1. Syntaxcontrole uitvoeren op /etc/nftables.conf.new...
2. Rollback-timer starten (60s)...
3. Nieuwe regelset atomair toepassen...
Test nu in een TWEEDE terminal of een nieuwe SSH-verbinding slaagt.
Typ 'JA' binnen 45 seconden om te bevestigen: JA
Bevestigd: rollback geannuleerd en /etc/nftables.conf bijgewerkt.
```

## Veelvoorkomende fouten

- **Geen `flush ruleset` in het back-up- of nieuwe bestand**: Zonder `flush ruleset` voegt `nft -f` regels toe aan de bestaande tabellen, wat leidt tot dubbele regels of conflicterende ketens.
- **Alleen de bestaande SSH-sessie vertrouwen**: Een regel die `ct state established,related accept` toelaat houdt je huidige sessie open, terwijl nieuwe SSH-verbindingen mogelijk al geblokkeerd zijn. Test altijd met een nieuwe sessie in een tweede venster.
- **Verbreken van de SSH-sessie doodt het achtergrondproces**: Als de terminal een `SIGHUP` stuurt bij verbroken verbinding, kan een simpel achtergrondproces stoppen. Start het script daarom in `tmux`/`screen`, of gebruik `nohup` voor de rollback-subshell.
- **Vergeten `nftables.service` in te schakelen**: Na een herstart laadt Linux alleen `/etc/nftables.conf` als `systemctl enable nftables` actief is.

## Controle achteraf

Controleer de actieve regelset, de status van de systemd-dienst en de opgeslagen back-ups.

```bash safe
sudo nft list ruleset | head -n 30
sudo systemctl is-enabled nftables
ls -lh /var/backups/nftables/
```

---
id: auto-bash-docker-prune-veilig-opschonen
title: Ongebruikte Docker-images en build-caches veilig opschonen in Bash
category: automatisering
subcategory: Bash
description: Schoon oude Docker-containers, ongebruikte images en build-caches periodiek op met tijdsfilters zonder actieve of stateful volumes te verwijderen.
kind: script
platform: Linux / Bash
difficulty: beginner
tech: [Bash, Docker, Linux]
tags: [Bash, Docker, prune, opschonen, build-cache, images, volumes, schijfruimte, cron, containers]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-bash-disk-inode-alert-drempels, bash-flock-lockbestand-enkele-instantie, bash-scriptbasis]
status: practice
errorcodes: []
source: Docker CLI Prune Documentation | https://docs.docker.com/engine/manage-resources/pruning/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op build-servers en containerhosts groeit `/var/lib/docker` snel door oude image-lagen, gestopte containers en BuildKit-caches. Het commando `docker system prune -a --volumes` is echter gevaarlijk in productie: een tijdelijk gestopte databasecontainer kan daarbij zijn anonieme of ongebruikte volume verliezen. Met een gericht Bash-script schoon je alleen oude, ongebruikte artefacten op en laat je volumes volledig ongemoeid.

## Kernonderdelen en opties

| Commando / Optie | Functie | Veiligheidseffect |
| --- | --- | --- |
| `docker system df` | Toont schijfverbruik per categorie vóór en na opschonen | Maakt vrijgemaakte ruimte direct meetbaar |
| `docker container prune --filter "until=168h"` | Verwijdert alleen gestopte containers ouder dan 7 dagen | Behoudt recent gestopte containers voor foutanalyse |
| `docker image prune -a --filter "until=168h"` | Verwijdert ongebruikte images ouder dan 7 dagen | Laat actieve en recent gebouwde images intact |
| `--filter "label!=keep=true"` | Sluit expliciet gemarkeerde images uit | Beschermt basis- of rollback-images |
| `docker builder prune --filter "until=168h"` | Verwijdert verouderde BuildKit-cachelagen | Houdt recente build-cache warm voor snelle builds |
| Géén `volume prune` | Volumes worden bewust overgeslagen | Voorkomt onbedoeld dataverlies bij tijdelijke downtime |

## Stappenplan en voorbeeldscript

Sla onderstaand script op als `/usr/local/bin/docker-safe-prune.sh`. Via `KEEP_HOURS` bepaal je hoe lang gestopte containers, images en build-cache minimaal behouden blijven (standaard 168 uur, oftewel 7 dagen).

```bash change
#!/usr/bin/env bash
set -euo pipefail

KEEP_HOURS="${KEEP_HOURS:-168}"
LOCK_FILE="/run/lock/docker-safe-prune.lock"
LOG_TAG="docker-safe-prune"

exec 9>"$LOCK_FILE"
if ! flock -n 9; then
    echo "Opschoontaak draait al; deze run wordt overgeslagen." >&2
    exit 0
fi

if ! docker info >/dev/null 2>&1; then
    echo "FOUT: Docker-daemon is niet bereikbaar." >&2
    exit 1
fi

echo "=== Schijfverbruik vooraf ==="
docker system df

echo "=== Gestopte containers ouder dan ${KEEP_HOURS}h opruimen ==="
docker container prune -f --filter "until=${KEEP_HOURS}h"

echo "=== Ongebruikte images ouder dan ${KEEP_HOURS}h opruimen (behalve label keep=true) ==="
docker image prune -a -f \
    --filter "until=${KEEP_HOURS}h" \
    --filter "label!=keep=true"

echo "=== BuildKit-cache ouder dan ${KEEP_HOURS}h opruimen ==="
docker builder prune -f --filter "until=${KEEP_HOURS}h"

echo "=== Ongebruikte netwerken opruimen ==="
docker network prune -f --filter "until=${KEEP_HOURS}h"

echo "=== Schijfverbruik achteraf ==="
docker system df

logger -t "$LOG_TAG" "Veilige Docker-opschoning voltooid (retentie ${KEEP_HOURS}h, volumes ongemoeid)."
```

## Voorbeeld

```text output
=== Schijfverbruik vooraf ===
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          28        6         9.42GB    7.15GB (75%)
Containers      14        6         412MB     298MB (72%)
Local Volumes   5         5         4.10GB    0B (0%)
Build Cache     92        0         6.80GB    6.80GB
=== Gestopte containers ouder dan 168h opruimen ===
Total reclaimed space: 245.1MB
=== Ongebruikte images ouder dan 168h opruimen (behalve label keep=true) ===
Total reclaimed space: 5.84GB
=== BuildKit-cache ouder dan 168h opruimen ===
Total reclaimed space: 5.12GB
=== Ongebruikte netwerken opruimen ===
=== Schijfverbruik achteraf ===
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          9         6         3.58GB    1.31GB (36%)
Containers      8         6         167MB     52.9MB (31%)
Local Volumes   5         5         4.10GB    0B (0%)
Build Cache     18        0         1.68GB    1.68GB
```

## Veelvoorkomende fouten

- **`--volumes` gebruiken in een geautomatiseerde cronjob**: Zodra een container tijdens onderhoud kort is gestopt, ziet Docker het volume als ongebruikt en wist het permanent. Ruim volumes altijd handmatig op na verificatie met `docker volume ls -f dangling=true`.
- **`until`-filter verwachten op aanmaaktijd van laatste gebruik**: Bij `docker image prune` kijkt `until` naar de aanmaakdatum van het image, niet naar wanneer het laatst is gestart. Actieve images worden sowieso nooit verwijderd, maar een ouder basisimage zonder draaiende container verdwijnt wel.
- **Vergeten van container-logbestanden**: `docker prune` schoont geen groeiende JSON-logs van draaiende containers op. Configureer daarom altijd logrotatie (`max-size` en `max-file`) in `/etc/docker/daemon.json`.

## Controle achteraf

Controleer dat alle verwachte containers en volumes nog actief zijn en bekijk de logregel in `journald`.

```bash safe
docker ps --format 'table {{.Names}}\t{{.Status}}'
docker volume ls
journalctl -t docker-safe-prune -n 5 --no-pager
```

---
id: auto-bash-dns-propagatie-checker
title: DNS-propagatie automatisch controleren tegen meerdere resolvers
category: automatisering
subcategory: Bash
description: Test DNS-wijzigingen automatisch tegen meerdere publieke en eigen resolvers met dig +short tot alle servers het verwachte record teruggeven.
kind: script
platform: Linux / Bash
difficulty: beginner
tech: [Bash, BIND dig, DNS, Linux]
tags: [Bash, DNS, dig, propagatie, resolver, TXT, A-record, ACME, CI/CD, netwerk]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-bash-cert-expiry-ssl-check-script, bash-scriptbasis, bash-systeem-healthcheck-script-schijf-geheugen-load]
status: practice
errorcodes: []
source: ISC BIND dig Manpage | https://bind9.readthedocs.io/en/latest/manpages.html#dig-dns-lookup-utility | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na het aanpassen van een `A`-, `CNAME`- of `TXT`-record (bijvoorbeeld voor een migratie of een Let's Encrypt DNS-01-validatie) duurt het even voordat alle resolvers de wijziging zien. Handmatig herhalen van `dig` kost tijd en in pipelines wil je pas doorgaan zodra de DNS-propagatie daadwerkelijk compleet is. Met een Bash-script op basis van `dig +short` peil je meerdere resolvers in een lus tot het verwachte antwoord overal overeenkomt.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `dig +short` | Geeft uitsluitend de recordwaarden terug zonder header | Schoon en direct vergelijkbaar in scripts |
| `+time=3 +tries=1` | Korte timeout en geen lange herhaalpogingen | Voorkomt trage vastlopers bij een onbereikbare resolver |
| `@1.1.1.1` / `@8.8.8.8` / `@9.9.9.9` | Bevraagt specifieke resolvers direct | Vergelijkt Cloudflare, Google en Quad9 naast elkaar |
| `tr -d '"'` en `sort` | Verwijdert aanhalingstekens bij `TXT` en sorteert uitvoer | Betrouwbare vergelijking bij meerdere records |
| `MAX_ATTEMPTS` + `SLEEP_SEC` | Polling-lus met maximale wachttijd | Voorkomt eindeloze lussen in CI/CD-stappen |

## Stappenplan en voorbeeldscript

Zorg dat `dig` is geïnstalleerd (`dnsutils` op Debian/Ubuntu of `bind-utils` op RHEL/Rocky). Sla het script op als `/usr/local/bin/check-dns-propagation.sh`.

```bash safe
#!/usr/bin/env bash
set -euo pipefail

if [[ $# -lt 3 ]]; then
    echo "Gebruik: $0 <domein> <recordtype> <verwachte_waarde> [max_pogingen] [interval_sec]" >&2
    echo "Voorbeeld: $0 app.voorbeeld.nl A 203.0.113.25 20 15" >&2
    exit 2
fi

DOMAIN="$1"
RECORD_TYPE="${2^^}"
EXPECTED="$3"
MAX_ATTEMPTS="${4:-20}"
SLEEP_SEC="${5:-15}"

RESOLVERS=("1.1.1.1" "8.8.8.8" "9.9.9.9" "208.67.222.222")

for (( attempt=1; attempt<=MAX_ATTEMPTS; attempt++ )); do
    all_match=true
    echo "=== Poging ${attempt}/${MAX_ATTEMPTS} ($(date +%H:%M:%S)) voor ${DOMAIN} (${RECORD_TYPE}) ==="

    for resolver in "${RESOLVERS[@]}"; do
        result="$(dig +short +time=3 +tries=1 "@${resolver}" "$RECORD_TYPE" "$DOMAIN" 2>/dev/null \
            | tr -d '"' | sort | paste -sd ',' - || true)"

        if [[ "$result" == *"$EXPECTED"* ]]; then
            printf '  %-16s OK   -> %s\n' "$resolver" "$result"
        else
            printf '  %-16s WAIT -> %s\n' "$resolver" "${result:-<leeg>}"
            all_match=false
        fi
    done

    if [[ "$all_match" == true ]]; then
        echo "SUCCES: Alle resolvers geven het verwachte ${RECORD_TYPE}-record terug."
        exit 0
    fi

    if (( attempt < MAX_ATTEMPTS )); then
        sleep "$SLEEP_SEC"
    fi
done

echo "TIMEOUT: DNS-propagatie niet voltooid binnen ${MAX_ATTEMPTS} pogingen." >&2
exit 1
```

## Voorbeeld

```text output
=== Poging 1/10 (14:10:02) voor app.voorbeeld.nl (A) ===
  1.1.1.1          OK   -> 203.0.113.25
  8.8.8.8          WAIT -> 198.51.100.10
  9.9.9.9          OK   -> 203.0.113.25
  208.67.222.222   WAIT -> 198.51.100.10
=== Poging 2/10 (14:10:17) voor app.voorbeeld.nl (A) ===
  1.1.1.1          OK   -> 203.0.113.25
  8.8.8.8          OK   -> 203.0.113.25
  9.9.9.9          OK   -> 203.0.113.25
  208.67.222.222   OK   -> 203.0.113.25
SUCCES: Alle resolvers geven het verwachte A-record terug.
```

## Veelvoorkomende fouten

- **Hoge TTL vooraf niet verlaagd**: Als de oude TTL op 86400 seconden stond, blijven resolvers het oude record mogelijk urenlang cachen. Verlaag de TTL idealiter 24 uur vóór een migratie naar 300 seconden.
- **Punt achter CNAME- of MX-doelen vergeten**: `dig +short` retourneert bij `CNAME`- en `MX`-records een afsluitende punt (FQDN), zoals `target.voorbeeld.nl.`. Houd daar rekening mee in `<verwachte_waarde>`.
- **Negatieve caching door te vroeg bevragen**: Een resolver die een nieuw record bevraagt vóórdat het bestaat, cachet soms het `NXDOMAIN`-antwoord voor de duur van de SOA-minimum TTL.
- **Alleen publieke resolvers testen**: Bij split-horizon DNS kan intern verkeer een eigen DNS-server gebruiken. Voeg in dat geval het IP-adres van je interne resolver toe aan `RESOLVERS`.

## Controle achteraf

Test het script tegen een bestaand domein met een bekend record en verifieer dat een onjuiste waarde netjes met exitcode `1` eindigt.

```bash safe
bash -n /usr/local/bin/check-dns-propagation.sh
/usr/local/bin/check-dns-propagation.sh example.com NS a.iana-servers.net. 1 1
```

---
id: auto-bash-git-deploy-hook-post-receive
title: Zero-dependency deployments met een Git post-receive hook en systemd
category: automatisering
subcategory: Bash
description: Automatiseer applicatie-deployments naar een Linux-server met een bare Git-repository, een post-receive hook met atomaire symlink-wissel en een veilige systemd-herstart.
kind: procedure
platform: Linux / Bash
difficulty: gemiddeld
tech: [Bash, Git, systemd, Linux]
tags: [Bash, Git, post-receive, hook, deployment, systemd, symlink, sudoers, bare-repo, automatisering]
wp: [P2-K1-W2, P2-K1-W1]
related: [bash-scriptbasis, bash-script-signalen-opruimen-trap, auto-bash-dns-propagatie-checker]
status: practice
errorcodes: []
source: Git Hooks Documentation | https://git-scm.com/docs/githooks#_post_receive | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor kleinere applicaties of interne tools is een complete CI/CD-stack soms zwaarder dan nodig. Met een bare Git-repository op de doelserver en een `post-receive` hook zet je via een simpele `git push prod main` een nieuwe versie live. Door elke release in een eigen map met tijdstempel uit te pakken en atomair via een symlink om te schakelen, blijft downtime minimaal en is terugrollen naar de vorige versie binnen enkele seconden mogelijk.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `git init --bare` | Maakt een repository zonder werkmap | Ontvangt pushes zonder conflicten met lokale bestanden |
| `hooks/post-receive` | Wordt uitgevoerd nadat een push volledig is ontvangen | Verwerkt `oldrev newrev refname` via stdin |
| `git archive` | Exporteert een schone snapshot van een commit | Geen `.git`-map in de publieke web- of applicatiemap |
| `ln -sfn` | Vervangt de `current`-symlink in één bewerking | Voorkomt half-bijgewerkte mappen tijdens live verkeer |
| Beperkte `sudoers`-regel | Staat alleen herstart van één specifieke service toe | Geen volledige root-rechten voor het deploy-account |

## Stappenplan en voorbeeldscript

Maak op de server als gebruiker `deploy` de bare repository en releasestructuur aan:

```bash change
sudo mkdir -p /srv/git/webapp.git /srv/apps/webapp/releases
sudo chown -R deploy:deploy /srv/git/webapp.git /srv/apps/webapp
sudo -u deploy git init --bare /srv/git/webapp.git
```

Geef gebruiker `deploy` in `/etc/sudoers.d/deploy-webapp` (altijd controleren met `visudo -cf`) uitsluitend recht om de applicatieservice te herstarten:

```text
deploy ALL=(root) NOPASSWD: /bin/systemctl reload-or-restart webapp.service, /bin/systemctl is-active --quiet webapp.service
```

Plaats onderstaand script in `/srv/git/webapp.git/hooks/post-receive` en maak het uitvoerbaar (`chmod 750`).

```bash change
#!/usr/bin/env bash
set -euo pipefail

APP_NAME="webapp"
DEPLOY_BRANCH="refs/heads/main"
APP_ROOT="/srv/apps/${APP_NAME}"
RELEASES_DIR="${APP_ROOT}/releases"
CURRENT_LINK="${APP_ROOT}/current"
KEEP_RELEASES=5

while read -r oldrev newrev refname; do
    if [[ "$refname" != "$DEPLOY_BRANCH" ]]; then
        echo "Branch ${refname} overgeslagen (alleen ${DEPLOY_BRANCH} wordt gedeployed)."
        continue
    fi

    short_sha="${newrev:0:8}"
    release_dir="${RELEASES_DIR}/$(date +%Y%m%d-%H%M%S)-${short_sha}"
    mkdir -p "$release_dir"

    echo "==> Exporteren van commit ${short_sha} naar ${release_dir}"
    git archive "$newrev" | tar -x -C "$release_dir"

    # Kopieer gedeelde configuratie buiten Git (bijv. .env) indien aanwezig
    if [[ -f "${APP_ROOT}/shared/.env" ]]; then
        ln -sfn "${APP_ROOT}/shared/.env" "${release_dir}/.env"
    fi

    echo "==> Symlink bijwerken naar nieuwe release"
    ln -sfn "$release_dir" "$CURRENT_LINK"

    echo "==> Service ${APP_NAME}.service herstarten"
    sudo /bin/systemctl reload-or-restart "${APP_NAME}.service"

    if ! sudo /bin/systemctl is-active --quiet "${APP_NAME}.service"; then
        echo "FOUT: ${APP_NAME}.service is niet actief na deployment!" >&2
        exit 1
    fi

    echo "==> Oude releases opschonen (behoud laatste ${KEEP_RELEASES})"
    mapfile -t old_releases < <(ls -1dt "${RELEASES_DIR}"/* | tail -n +$((KEEP_RELEASES + 1)))
    if (( ${#old_releases[@]} > 0 )); then
        rm -rf "${old_releases[@]}"
    fi

    echo "SUCCES: Release ${short_sha} staat live."
done
```

## Voorbeeld

```text output
remote: ==> Exporteren van commit 4b8e21a9 naar /srv/apps/webapp/releases/20261209-152210-4b8e21a9
remote: ==> Symlink bijwerken naar nieuwe release
remote: ==> Service webapp.service herstarten
remote: ==> Oude releases opschonen (behoud laatste 5)
remote: SUCCES: Release 4b8e21a9 staat live.
To prod.voorbeeld.nl:/srv/git/webapp.git
   1a9c004..4b8e21a  main -> main
```

## Veelvoorkomende fouten

- **Hook niet uitvoerbaar gemaakt**: Git negeert `hooks/post-receive` stilzwijgend als het execute-bit ontbreekt. Controleer altijd met `chmod +x`.
- **`GIT_DIR` laten lekken bij subcommando's**: Binnen een Git-hook staat `GIT_DIR=.` gezet. Als je in de hook andere `git`-commando's in een andere map aanroept, moet je eerst `unset GIT_DIR` gebruiken. Met `git archive "$newrev"` is dat niet nodig.
- **Gevoelige `.env`-bestanden in Git zetten**: Bewaar geheimen en productiewachtwoorden in `/srv/apps/webapp/shared/.env` (`chmod 600`) en link die per release in plaats van ze te committen.
- **Pad van `systemctl` wijkt af in `sudoers`**: Op sommige distributies staat `systemctl` in `/usr/bin/systemctl` en op andere in `/bin/systemctl`. Controleer het exacte pad met `command -v systemctl`.

## Controle achteraf

Verifieer de symlink, de service-status en test de `sudoers`-configuratie zonder wachtwoordprompt.

```bash safe
sudo visudo -cf /etc/sudoers.d/deploy-webapp
readlink -f /srv/apps/webapp/current
systemctl status webapp.service --no-pager
```

---
id: auto-bash-lvm-snapshot-backup-wrapper
title: Consistente LVM-snapshot aanmaken, back-uppen en opruimen met trap
category: automatisering
subcategory: Bash
description: Maak een consistente LVM-snapshot voor live back-ups, mount deze read-only en garandeer automatische opruiming met trap zodat snapshots nooit vollopen.
kind: procedure
platform: Linux / Bash
difficulty: gevorderd
tech: [Bash, LVM2, rsync, Linux]
tags: [Bash, LVM, snapshot, backup, trap, mount, XFS, ext4, lvcreate, lvremove]
wp: [P2-K1-W2, P2-K2-W1]
related: [bash-script-signalen-opruimen-trap, bash-rsync-incrementele-rotatie-hardlinks, auto-bash-borgbackup-restic-script]
status: practice
errorcodes: []
source: Red Hat / LVM2 lvcreate Manpage | https://man7.org/linux/man-pages/man8/lvcreate.8.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een back-up maken van een drukbezocht bestandssysteem met actieve schrijfoperaties levert vaak inconsistente bestanden op. Met een LVM-snapshot bevries je op blokniveau een momentopname van een logical volume, waarna je de snapshot read-only mount en rustig kunt back-uppen. Omdat een vergeten LVM-snapshot de hele volume group kan vertragen of bij 100% vulling ongeldig wordt, is een waterdichte `trap`-opruimfunctie essentieel.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `lvcreate --snapshot --size` | Maakt een copy-on-write snapshot aan | Moet groot genoeg zijn voor alle wijzigingen tijdens de back-up |
| `mount -o ro,nouuid` | Mount een XFS-snapshot read-only naast het origineel | `nouuid` is verplicht bij XFS omdat de UUID identiek is |
| `mount -o ro` | Mount een ext4-snapshot read-only | Voorkomt onbedoelde schrijfacties op de snapshot |
| `trap cleanup EXIT INT TERM` | Voert `umount` en `lvremove -f` altijd uit bij einde of fout | Voorkomt achtergebleven snapshots na een crash of Ctrl+C |
| `lvs --noheadings -o snap_percent` | Toont het vullingspercentage van de snapshot | Direct inzicht of de gekozen snapshotgrootte ruim genoeg was |

## Stappenplan en voorbeeldscript

Controleer vóór gebruik met `vgs` of er voldoende vrije ruimte (`VFree`) in de volume group beschikbaar is voor de snapshot. Sla onderstaand script op als `/usr/local/sbin/lvm-snapshot-backup.sh`.

```bash change
#!/usr/bin/env bash
set -euo pipefail

VG_NAME="${VG_NAME:-vg0}"
LV_NAME="${LV_NAME:-lv_data}"
SNAP_NAME="${LV_NAME}_snap_bkp"
SNAP_SIZE="${SNAP_SIZE:-5G}"
FS_TYPE="${FS_TYPE:-xfs}"
MOUNT_DIR="/mnt/lvm-backup-${LV_NAME}"
BACKUP_DEST="/var/backups/lvm/${LV_NAME}"
LOCK_FILE="/run/lock/lvm-snap-${LV_NAME}.lock"

if [[ "$EUID" -ne 0 ]]; then
    echo "FOUT: Root-rechten vereist voor LVM-beheer." >&2
    exit 1
fi

exec 9>"$LOCK_FILE"
if ! flock -n 9; then
    echo "FOUT: Er draait al een LVM-snapshot back-up voor ${LV_NAME}." >&2
    exit 1
fi

snap_dev="/dev/${VG_NAME}/${SNAP_NAME}"
snap_created=false
snap_mounted=false

cleanup() {
    local rc=$?
    if [[ "$snap_mounted" == true ]]; then
        umount "$MOUNT_DIR" || echo "WAARSCHUWING: Kon $MOUNT_DIR niet unmounten." >&2
    fi
    if [[ "$snap_created" == true ]]; then
        local used_pct
        used_pct="$(lvs --noheadings -o snap_percent "$snap_dev" 2>/dev/null | tr -d ' ' || echo "onbekend")"
        echo "Snapshot-vulling vóór opruimen: ${used_pct}%"
        lvremove -f "$snap_dev" >/dev/null
    fi
    rmdir "$MOUNT_DIR" 2>/dev/null || true
    exit "$rc"
}
trap cleanup EXIT INT TERM

mkdir -p "$MOUNT_DIR" "$BACKUP_DEST"

echo "1. Snapshot ${SNAP_NAME} (${SNAP_SIZE}) aanmaken van /dev/${VG_NAME}/${LV_NAME}"
lvcreate --snapshot --name "$SNAP_NAME" --size "$SNAP_SIZE" "/dev/${VG_NAME}/${LV_NAME}"
snap_created=true

echo "2. Snapshot read-only mounten op ${MOUNT_DIR}"
if [[ "$FS_TYPE" == "xfs" ]]; then
    mount -o ro,nouuid "$snap_dev" "$MOUNT_DIR"
else
    mount -o ro "$snap_dev" "$MOUNT_DIR"
fi
snap_mounted=true

echo "3. Back-up synchroniseren naar ${BACKUP_DEST}"
rsync -aHAX --numeric-ids --delete "${MOUNT_DIR}/" "${BACKUP_DEST}/"

echo "4. Back-up voltooid; cleanup wordt automatisch via trap uitgevoerd."
```

## Voorbeeld

```text output
1. Snapshot lv_data_snap_bkp (5G) aanmaken van /dev/vg0/lv_data
  Logical volume "lv_data_snap_bkp" created.
2. Snapshot read-only mounten op /mnt/lvm-backup-lv_data
3. Back-up synchroniseren naar /var/backups/lvm/lv_data
4. Back-up voltooid; cleanup wordt automatisch via trap uitgevoerd.
Snapshot-vulling vóór opruimen: 12.40%
```

## Veelvoorkomende fouten

- **`nouuid` vergeten bij XFS**: XFS weigert standaard een tweede filesystem met dezelfde UUID te mounten (`Filesystem has duplicate UUID`). Gebruik altijd `-o ro,nouuid` voor XFS-snapshots.
- **Te kleine `SNAP_SIZE`**: Als tijdens een lange back-up meer data op het bronvolume wijzigt dan `SNAP_SIZE`, raakt de snapshot 100% vol en wordt deze door LVM als `Invalid` gemarkeerd. Monitor `snap_percent` en vergroot `SNAP_SIZE` als die boven 70% komt.
- **`umount` faalt door open werkmap**: Als een proces of subshell nog in `$MOUNT_DIR` staat, mislukt `umount` en daarna ook `lvremove`. Zorg dat het script nooit `cd "$MOUNT_DIR"` uitvoert.
- **Database niet geflusht**: Een LVM-snapshot is crash-consistent (vergelijkbaar met stroomuitval), maar voor maximale consistentie bij databases combineer je dit bij voorkeur met logische dumps of database-checkpointing.

## Controle achteraf

Verifieer na afloop dat er geen tijdelijke snapshots of mounts zijn achtergebleven.

```bash safe
sudo lvs -o vg_name,lv_name,lv_attr,snap_percent
mount | grep lvm-backup || echo "Geen actieve snapshot-mounts gevonden"
```

---
id: auto-bash-parallel-ssh-pssh-inventory
title: Gezondheidschecks parallel uitvoeren op Linux-hosts met xargs en pssh
category: automatisering
subcategory: Bash
description: Voer read-only systeemcontroles parallel uit op tientallen Linux-servers vanuit een inventory-bestand met xargs -P of parallel-ssh en verzamel overzichtelijke uitvoer.
kind: script
platform: Linux / Bash
difficulty: gemiddeld
tech: [Bash, OpenSSH, xargs, pssh]
tags: [Bash, SSH, xargs, parallel, pssh, inventory, healthcheck, Linux, vlootbeheer, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [bash-ssh-batchmode-meerdere-hosts, bash-xargs-parallel-batchverwerking, bash-systeem-healthcheck-script-schijf-geheugen-load]
status: practice
errorcodes: []
source: OpenSSH ssh Manpage | https://man.openbsd.org/ssh | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gezondheidscheck sequentieel uitvoeren over 50 Linux-servers in een `for`-lus duurt al snel minuten, zeker als een paar hosts traag reageren of onbereikbaar zijn. Met `xargs -P` (beschikbaar op elke Linux-host) of `parallel-ssh` (`pssh`) voer je controles gelijktijdig uit op meerdere servers, terwijl strakke SSH-opties zoals `BatchMode=yes` en `ConnectTimeout=5` voorkomen dat het script blijft hangen op wachtwoordprompts.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `xargs -P 10 -n 1` | Start maximaal 10 parallelle worker-processen | Snelle uitvoering zonder het netwerk of de jumpbox te overbelasten |
| `ssh -n -o BatchMode=yes` | Sluit stdin en schakelt wachtwoordprompts uit | Voorkomt dat één host zonder SSH-sleutel de hele run blokkeert |
| `-o ConnectTimeout=5` | Stopt de verbindingspoging na 5 seconden | Snelle foutrapportage bij uitgevallen hosts |
| `-o StrictHostKeyChecking=accept-new` | Accepteert nieuwe hostkeys maar blokkeert gewijzigde keys | Veiliger dan `no` tegen man-in-the-middle-aanvallen |
| `parallel-ssh` (`pssh -h -P -t 10`) | Dedicated alternatief met ingebouwde per-host logmappen | Handig als `pssh` al op de beheerhost is geïnstalleerd |

## Stappenplan en voorbeeldscript

Maak een inventory-bestand `/etc/ops/hosts.txt` met één hostnaam of `gebruiker@host` per regel:

```text
# Productie web- en applicatieservers
beheer@web01.voorbeeld.nl
beheer@web02.voorbeeld.nl
beheer@app01.voorbeeld.nl
beheer@db01.voorbeeld.nl
```

Sla het onderstaande script op als `/usr/local/bin/fleet-healthcheck.sh`. Het filtert commentaar uit de inventory, draait per host een read-only check via `xargs -P` en schrijft per host één samenvattende statusregel.

```bash safe
#!/usr/bin/env bash
set -euo pipefail

INVENTORY="${1:-/etc/ops/hosts.txt}"
PARALLELISM="${PARALLELISM:-10}"
SSH_TIMEOUT="${SSH_TIMEOUT:-5}"

if [[ ! -r "$INVENTORY" ]]; then
    echo "FOUT: Inventory niet leesbaar: $INVENTORY" >&2
    exit 1
fi

check_host() {
    local target="$1"
    local remote_cmd='
        load=$(awk "{print \$1}" /proc/loadavg)
        disk=$(df -P / | awk "NR==2 {print \$5}")
        failed=$(systemctl --failed --no-legend --no-pager 2>/dev/null | wc -l)
        printf "load=%s root_disk=%s failed_units=%s" "$load" "$disk" "$failed"
    '

    local out
    if out="$(ssh -n \
        -o BatchMode=yes \
        -o ConnectTimeout="$SSH_TIMEOUT" \
        -o StrictHostKeyChecking=accept-new \
        "$target" "$remote_cmd" 2>/dev/null)"; then
        printf '%-28s OK    %s\n' "$target" "$out"
    else
        printf '%-28s FAIL  SSH-verbinding of check mislukt\n' "$target"
    fi
}

export -f check_host
export SSH_TIMEOUT

printf '%-28s %-5s %s\n' "HOST" "STATE" "DETAILS"
grep -Ev '^[[:space:]]*(#|$)' "$INVENTORY" \
    | xargs -P "$PARALLELISM" -I {} bash -c 'check_host "$1"' _ {}
```

Als `pssh` (pakket `pssh` op Debian/Ubuntu of RHEL) op je beheerhost aanwezig is, kun je dezelfde controle ook direct met één commando en automatische uitvoerbestanden per host uitvoeren:

```bash safe
parallel-ssh -h /etc/ops/hosts.txt -p 10 -t 10 -O BatchMode=yes -o /tmp/pssh-out -e /tmp/pssh-err \
    'uptime && df -Ph / | tail -n 1'
```

## Voorbeeld

```text output
HOST                         STATE DETAILS
beheer@web01.voorbeeld.nl    OK    load=0.42 root_disk=48% failed_units=0
beheer@web02.voorbeeld.nl    OK    load=0.37 root_disk=51% failed_units=0
beheer@app01.voorbeeld.nl    OK    load=1.18 root_disk=79% failed_units=1
beheer@db01.voorbeeld.nl     FAIL  SSH-verbinding of check mislukt
```

## Veelvoorkomende fouten

- **Uitvoer door elkaar heen bij meerregelige output**: Wanneer meerdere parallelle processen tegelijk meerdere regels naar `stdout` schrijven, kunnen regels door elkaar raken. Schrijf daarom per host één enkele `printf`-regel of log naar afzonderlijke bestanden per host (`-o /tmp/pssh-out`).
- **Te hoge parallelliteit (`-P 100`)**: Te veel gelijktijdige SSH-handshakes kunnen de CPU van de beheerhost, de `MaxStartups`-limiet op een bastion-host of DNS-resolvers overbelasten. Begin met `-P 10` tot `-P 20`.
- **`StrictHostKeyChecking=no` gebruiken**: Dit schakelt elke controle op gewijzigde hostkeys uit. Gebruik `accept-new` of beheer `known_hosts` centraal.
- **Ontbrekende SSH-agent bij sleutels met passphrase**: Met `BatchMode=yes` kan SSH niet om een passphrase vragen. Laad je sleutel vooraf met `ssh-add` of gebruik een dedicated, beperkte automatiseringssleutel.

## Controle achteraf

Test het script eerst tegen een kleine testlijst van twee hosts en controleer de syntax.

```bash safe
bash -n /usr/local/bin/fleet-healthcheck.sh
PARALLELISM=4 /usr/local/bin/fleet-healthcheck.sh /etc/ops/hosts.txt
```
