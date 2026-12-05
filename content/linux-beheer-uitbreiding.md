---
id: linux-systemd-unit-aanmaken
title: Eigen systemd-service (unit) aanmaken, overschrijven en beheren
category: linux
subcategory: Services en systemd
description: Een eigen systemd-servicebestand (.service) schrijven in /etc/systemd/system/, een bestaande pakketservice veilig aanpassen met drop-in overrides en de werking controleren met systemd-analyze en journalctl.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS; Debian 12; Rocky Linux / RHEL 9
version: systemd (standaard init-systeem op moderne Ubuntu-, Debian- en RHEL-distributies)
difficulty: gemiddeld
tech: [Linux, systemd, systemctl, journalctl, systemd-analyze]
tags: [systemd, unit, service aanmaken, custom service, .service, /etc/systemd/system, daemon-reload, drop-in, override, systemctl edit, systemctl cat, ExecStart, WorkingDirectory, Restart, WantedBy, multi-user.target, systemd-analyze, verify, dienst maken, achtergrondproces, daemon, EnvironmentFile]
wp: [B1-K2-W1, B1-K3-W1, P2-K1-W2]
related: [linux-systemctl-journalctl, linux-diagnosepad-service-start-niet, linux-cron-crontab, linux-gebruikers-groepen-sudo, bash-scriptbasis]
rights: sudo/root nodig voor wijzigingen in /etc/systemd/system/ en voor daemon-reload, enable en start
status: official
errorcodes: [status=203/EXEC, status=217/USER, status=200/CHDIR, Unit not found, start-limit-hit]
source: systemd.service(5) - freedesktop.org | https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html | official | niet live gecontroleerd (2026-12)
source: systemd.unit(5) - freedesktop.org | https://www.freedesktop.org/software/systemd/man/latest/systemd.unit.html | official | niet live gecontroleerd (2026-12)
---
## Doel

Met een eigen systemd-unit (`.service`-bestand) maak je van een eigen applicatie, Python-API of beheerscript een volwaardige Linux-dienst. Systemd start het proces automatisch bij het opstarten van de server, draait het onder een eigen beperkt serviceaccount, herstart het automatisch na een crash en stuurt alle uitvoer naar `journald`.

## Wanneer gebruik je dit?

- Je rolt een zelfgebouwde dienst of interne webapplicatie uit (bijvoorbeeld Python, Node.js of Go) die permanent op de achtergrond moet draaien.
- Je wilt af van losse `nohup`-commando's, `screen`/`tmux`-sessies of `@reboot`-regels in `cron` zonder fatsoenlijke logging of herstartlogica.
- Je moet een bestaande service uit een pakket (zoals `nginx` of `mariadb`) aanpassen — bijvoorbeeld een extra omgevingsvariabele, hogere bestandslimiet of herstartbeleid — zonder dat een pakketupdate jouw wijziging overschrijft.

## Locaties en prioriteit van unit-bestanden

Systemd laadt unit-bestanden uit drie hoofdlocaties. Een bestand met dezelfde naam in een hogere locatie overschrijft een lager bestand volledig.

| Prioriteit | Pad | Doel | Zelf bewerken? |
|---|---|---|---|
| 1 (hoogst) | `/etc/systemd/system/` | Lokale beheerconfiguratie, eigen units en drop-in overrides | Ja |
| 2 (midden) | `/run/systemd/system/` | Tijdelijke runtime-units (verdwijnen na herstart) | Nee (door systeem) |
| 3 (laagst) | `/usr/lib/systemd/system/` (of `/lib/systemd/system/`) | Standaard units geleverd door geïnstalleerde pakketten | Nee (wordt overschreven bij updates) |

> [!LET OP] Bewerk nooit rechtstreeks een `.service`-bestand onder `/usr/lib/systemd/system/` of `/lib/systemd/system/`. Bij de eerstvolgende `apt upgrade` of `dnf upgrade` kan het pakket dat bestand terugzetten naar de standaardversie.

## Opbouw van een .service-bestand

Een service-unit is opgebouwd uit drie INI-secties: `[Unit]`, `[Service]` en `[Install]`.

| Sectie | Belangrijke richtlijnen | Betekenis |
|---|---|---|
| `[Unit]` | `Description=` | Korte, herkenbare omschrijving voor `systemctl status` |
| `[Unit]` | `After=` / `Wants=` / `Requires=` | `After=` bepaalt alleen de startvolgorde; `Wants=` (zacht) en `Requires=` (hard) starten ook de afhankelijke unit |
| `[Service]` | `Type=` | Procesmodel: `simple` (blijft op voorgrond, standaard), `exec` (wacht tot `execve` slaagt), `forking` (daemon splitst kindproces af), `oneshot` (eenmalig script) |
| `[Service]` | `User=` en `Group=` | Serviceaccount waarmee het proces draait (nooit onnodig als `root`) |
| `[Service]` | `WorkingDirectory=` | Werkmap waar het proces in start |
| `[Service]` | `Environment=` / `EnvironmentFile=` | Omgevingsvariabelen of bestand met `SLEUTEL=WAARDE`-regels; een `-` voor het pad maakt het bestand optioneel |
| `[Service]` | `ExecStart=` | Volledig (absoluut) pad naar het uitvoerbare bestand plus argumenten |
| `[Service]` | `ExecReload=` | Commando bij `systemctl reload` (bijvoorbeeld `kill -HUP $MAINPID`) |
| `[Service]` | `Restart=` en `RestartSec=` | Herstartbeleid (`no`, `on-failure`, `always`) en wachttijd in seconden voor herstart |
| `[Install]` | `WantedBy=` | Target waaraan de symlink wordt gekoppeld bij `systemctl enable` (meestal `multi-user.target`) |

## Stappenplan: eigen service aanmaken

In dit voorbeeld zetten we een interne inventarisatie-API onder `/opt/inventaris` als systemd-service neer op een server `srv-app01.contoso.local`.

### Stap 1: serviceaccount en mappen voorbereiden

Maak een systeemaccount zonder interactieve login en stel strikte rechten in op het configuratie- en datapad:

```bash change admin
useradd --system --no-create-home --shell /usr/sbin/nologin svc-inventaris
mkdir -p /etc/inventaris /var/lib/inventaris
chown -R root:svc-inventaris /etc/inventaris
chmod 750 /etc/inventaris
chown -R svc-inventaris:svc-inventaris /var/lib/inventaris
chmod 750 /var/lib/inventaris
```

Plaats eventuele geheimen of configuratie in `/etc/inventaris/app.env` (met `chmod 640` en eigenaar `root:svc-inventaris`), niet rechtstreeks in het unit-bestand omdat unit-bestanden standaard voor elke lokale gebruiker leesbaar zijn.

> [!VERIFIEER] Op oudere Linux-distributies kan de nologin-shell op `/sbin/nologin` staan in plaats van `/usr/sbin/nologin`. Controleer het pad vooraf met `command -v nologin`.

### Stap 2: unit-bestand aanmaken

Maak `/etc/systemd/system/inventaris.service` aan met een editor zoals `sudo nano /etc/systemd/system/inventaris.service`:

```ini change admin
[Unit]
Description=Interne inventarisatie-API (contoso.local)
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=svc-inventaris
Group=svc-inventaris
WorkingDirectory=/opt/inventaris
EnvironmentFile=-/etc/inventaris/app.env
ExecStart=/opt/inventaris/venv/bin/python /opt/inventaris/app.py
Restart=on-failure
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ReadWritePaths=/var/lib/inventaris

[Install]
WantedBy=multi-user.target
```

De onderste vier regels onder `[Service]` zijn basis-hardening: `NoNewPrivileges=true` voorkomt rechtenscalatie, `PrivateTmp=true` geeft een eigen afgeschermde `/tmp`, en `ProtectSystem=strict` maakt het hele bestandssysteem alleen-lezen behalve de paden onder `ReadWritePaths=`.

> [!VERIFIEER] De precieze werking van zwaardere sandboxing-opties (zoals `ProtectSystem=strict`) kan afhankelijk zijn van je systemd-versie en eventuele SELinux- of AppArmor-regels. Controleer de compatibiliteit en beveiligingsscore met `systemd-analyze security inventaris.service`.

### Stap 3: valideren, inlezen en starten

Controleer eerst de syntaxis van het unit-bestand, laat systemd alle units opnieuw inlezen en schakel de dienst in:

```bash safe admin
systemd-analyze verify /etc/systemd/system/inventaris.service
```

```bash change admin
systemctl daemon-reload
systemctl enable --now inventaris.service
```

## Bestaande pakketservice aanpassen met drop-in overrides

Wil je een bestaande service (zoals `nginx.service` of `postgresql.service`) aanpassen zonder het pakketbestand te raken, gebruik dan `systemctl edit`. Dit maakt een map `/etc/systemd/system/<unit>.d/` aan met daarin `override.conf`.

```bash change admin
systemctl edit nginx.service
```

Vul in het editorvenster alleen de secties en regels in die je wilt toevoegen of overschrijven:

```ini change admin
[Service]
Restart=on-failure
RestartSec=5
LimitNOFILE=65536
```

Wil je een bestaande lijst-richtlijn zoals `ExecStart=` vervangen in een drop-in, zet dan eerst een lege `ExecStart=`-regel om de originele waarde te wissen, gevolgd door de nieuwe regel. Na opslaan voert `systemctl edit` automatisch een `daemon-reload` uit; herstart daarna de dienst om de nieuwe instelling actief te maken.

Overzicht van actieve overrides bekijken of een override weer volledig verwijderen:

```bash safe
systemctl cat nginx.service
systemd-delta --type=extended
```

```bash change admin
systemctl revert nginx.service
systemctl daemon-reload
```

> [!TIP] Voor een periodieke taak (als modern alternatief voor `cron`) maak je naast een `Type=oneshot`-service een bijbehorend `.timer`-bestand aan met bijvoorbeeld `OnCalendar=daily` en `Persistent=true`. Daarmee krijg je automatische journalctl-logging en nauwkeurige afhandeling van gemiste runs.

## Voorbeeld en voorbeelduitvoer

Na het activeren van `inventaris.service` op `srv-app01.contoso.local` toont `systemctl status inventaris.service --no-pager` de actieve status en de geladen configuratie:

```text output
● inventaris.service - Interne inventarisatie-API (contoso.local)
     Loaded: loaded (/etc/systemd/system/inventaris.service; enabled; preset: enabled)
     Active: active (running) since Tue 2026-12-01 09:15:12 CET; 2min 18s ago
   Main PID: 2841 (python)
      Tasks: 3 (limit: 4612)
     Memory: 42.6M
        CPU: 410ms
     CGroup: /system.slice/inventaris.service
             └─2841 /opt/inventaris/venv/bin/python /opt/inventaris/app.py

Dec 01 09:15:12 srv-app01 systemd[1]: Started inventaris.service - Interne inventarisatie-API (contoso.local).
Dec 01 09:15:13 srv-app01 python[2841]: Listening on 10.10.20.15:8080
```

## Veelvoorkomende fouten

- `status=203/EXEC`: het bestand in `ExecStart=` bestaat niet, is niet uitvoerbaar (`chmod +x`), gebruikt een relatief pad in plaats van een absoluut pad, heeft een ongeldige shebang of bevat Windows-regeleinden (`CRLF`, herstelbaar met `dos2unix`).
- `status=200/CHDIR`: de map in `WorkingDirectory=` bestaat niet of het account uit `User=` mist uitvoer- (`x`) rechten op een van de bovenliggende mappen.
- `status=217/USER`: de gebruiker of groep bij `User=` / `Group=` bestaat niet op het systeem.
- Waarschuwing `changed on disk`: je hebt het unit-bestand bewerkt maar `systemctl daemon-reload` vergeten. Systemd blijft de oude definitie gebruiken totdat je herlaadt.
- Verkeerde `Type=`: bij een proces dat zichzelf naar de achtergrond forkt terwijl `Type=simple` staat ingesteld, denkt systemd dat het hoofdproces is gestopt en sluit het de hele cgroup af. Kies `Type=forking` (met `PIDFile=`) of start de applicatie expliciet op de voorgrond (bijvoorbeeld met `--foreground` of `-D`).
- `start-limit-hit`: de service crashte meerdere keren achter elkaar binnen het startinterval en systemd stopt met herstartpogingen. Los eerst de oorzaak op en hef de blokkade op met `systemctl reset-failed inventaris.service`.

## Controle achteraf

Voer na het aanmaken of wijzigen altijd deze controles uit (en test bij voorkeur ook een geplande herstart in de testomgeving):

```bash safe admin
systemctl is-active inventaris.service
systemctl is-enabled inventaris.service
systemctl cat inventaris.service
journalctl -u inventaris.service -n 30 --no-pager
```

- `is-active` geeft `active` en `is-enabled` geeft `enabled`.
- `systemctl cat` toont exact het gewenste unit-bestand en eventuele drop-ins.
- `journalctl` toont een schone start zonder foutmeldingen of herstartlus.
- Het proces draait volgens `ps -o user,group,pid,cmd -p $(systemctl show -p MainPID --value inventaris.service)` daadwerkelijk onder het beoogde serviceaccount en niet als `root`.

---
id: linux-tar-gzip-rsync-archiveren
title: Bestanden archiveren, comprimeren en synchroniseren met tar, gzip en rsync
category: linux
subcategory: Bestandsbeheer
description: Mappen inpakken, inspecteren en uitpakken met tar en compressie (gzip, xz, zstd), en mappen lokaal of via SSH incrementeel synchroniseren met rsync inclusief --dry-run en --delete.
kind: command
platform: Ubuntu Server 22.04/24.04 LTS; Debian 12; Rocky Linux / RHEL 9
version: GNU tar, gzip, xz-utils, zstd en rsync 3.x
difficulty: gemiddeld
tech: [Linux, tar, gzip, rsync, SSH]
tags: [tar, gzip, gunzip, bzip2, xz, zstd, zcat, zgrep, rsync, archiveren, comprimeren, uitpakken, inpakken, extract, compress, archive, tar.gz, tgz, tar.xz, tar.zst, synchroniseren, sync, back-up, backup, dry-run, delete, exclude, trailing slash, ssh, kopiëren, migratie]
wp: [B1-K2-W2, B1-K3-W2, P2-K1-W2]
related: [bash-backup-cron, backup-herstelprocedure, linux-bash-navigatie-bestanden, linux-ssh-sleutels, robocopy-bestanden-kopieren, backup-testen-hersteltest-draaiboek]
rights: Standaard gebruiker voor eigen mappen; sudo/root nodig bij archiveren of synchroniseren van systeembestanden met behoud van eigenaar en rechten
status: official
errorcodes: [Removing leading '/' from member names, Cannot open: Permission denied, rsync error (code 23), rsync error (code 12), No space left on device]
source: GNU tar Manual | https://www.gnu.org/software/tar/manual/ | official | niet live gecontroleerd (2026-12)
source: rsync(1) man-pagina - samba.org | https://download.samba.org/pub/rsync/rsync.1 | official | niet live gecontroleerd (2026-12)
---
## Doel

In Linux-beheer maak je scherp onderscheid tussen **archiveren**, **comprimeren** en **synchroniseren**:

- `tar` (*tape archiver*) bundelt bestanden, mappen en metadata (rechten, eigenaar, tijdstempels, symlinks) in één archiefbestand, maar verkleint de omvang zelf niet.
- Compressietools zoals `gzip`, `bzip2`, `xz` en `zstd` verkleinen één bestand of een `tar`-archief.
- `rsync` synchroniseert mappen lokaal of over SSH en verstuurt alleen gewijzigde bestanden of bestandsblokken, ideaal voor grote datamappen en herhaaldelijke back-ups.

## Wanneer gebruik je dit?

| Situatie | Beste gereedschap | Waarom |
|---|---|---|
| Eenmalige momentopname van `/etc` of een configuratiemap vóór een wijziging | `tar -czf` | Eén compact, verplaatsbaar bestand met datumstempel |
| Gecomprimeerde logbestanden (`.log.gz`) bekijken zonder uitpakken | `zcat`, `zless`, `zgrep` | Kost geen extra schijfruimte en wijzigt niets |
| Dagelijks grote datamappen kopiëren naar een back-upserver | `rsync -avzh` via SSH | Incrementeel, hervatbaar en bespaart bandbreedte |
| Migratie van een fileserver met behoud van rechten, symlinks en ACL's | `rsync -aAXvh` | Behoudt volledige bestandsmetadata en werkt in meerdere rondes |

## Compressiemethoden bij tar vergeleken

| Extensie | tar-vlag | Snelheid | Compressiegraad | Opmerking |
|---|---|---|---|---|
| `.tar` | *(geen)* | Zeer snel | Geen | Handig voor al gecomprimeerde data (JPEG, MP4, ZIP) |
| `.tar.gz` / `.tgz` | `-z` (`--gzip`) | Snel | Gemiddeld | Meest universele standaard op alle Linux-systemen |
| `.tar.bz2` | `-j` (`--bzip2`) | Traag | Goed | Minder gebruikt sinds `xz` en `zstd` |
| `.tar.xz` | `-J` (`--xz`) | Zeer traag | Zeer hoog | Kost veel CPU en RAM; geschikt voor langetermijnarchief |
| `.tar.zst` | `--zstd` | Zeer snel | Hoog | Uitstekende balans tussen snelheid en grootte; vereist pakket `zstd` |

> [!VERIFIEER] De optie `--zstd` werkt in GNU tar vanaf versie 1.31 en vereist dat het pakket `zstd` geïnstalleerd is. Op oudere servers zonder `zstd` is `.tar.gz` (`-z`) de veiligste keuze.

## Commando's: tar en gzip

### Archief aanmaken en bestanden uitsluiten

Gebruik `-C` om eerst naar de bovenliggende map te wisselen, zodat het archief schone relatieve paden bevat in plaats van diepe absolute paden:

```bash change admin
tar -czvf /backup/etc-srv-app01-20261201.tar.gz -C / etc
tar -czvf /backup/webapp-20261201.tar.gz \
  --exclude='*.log' \
  --exclude='cache/*' \
  -C /srv webapp
```

### Inhoud inspecteren vóór het uitpakken

Bekijk altijd eerst de inhoud van een onbekend archief om te controleren of bestanden in een submap staan of los in de huidige map worden gedumpt:

```bash safe
tar -tzvf /backup/webapp-20261201.tar.gz | head -n 25
```

### Archief of enkel bestand uitpakken

GNU `tar` herkent moderne compressie bij het uitpakken automatisch, dus `-xvf` werkt voor `.tar.gz`, `.tar.xz` en `.tar.zst` (mits de compressietool aanwezig is). Gebruik `-C` om expliciet een doelmap op te geven en `-p` om oorspronkelijke permissies te behouden:

```bash change admin
mkdir -p /tmp/restore-test
tar -xzpvf /backup/etc-srv-app01-20261201.tar.gz -C /tmp/restore-test
```

Eén enkel bestand uit een groot archief halen (gebruik het exacte pad uit `tar -tf`):

```bash change admin
tar -xzvf /backup/etc-srv-app01-20261201.tar.gz -C /tmp/restore-test etc/hosts
```

### Losse bestanden comprimeren en `.gz`-logs lezen

```bash change
gzip -k /var/tmp/export.sql
gunzip /var/tmp/export.sql.gz
```

```bash safe
zless /var/log/syslog.2.gz
zgrep -i "error" /var/log/nginx/error.log.*.gz
```

## Commando's: rsync lokaal en via SSH

### De trailing slash (schuine streep op het einde)

Het meest kritieke detail van `rsync` is de afsluitende `/` achter het **bronpad**:

- `rsync -av /srv/data/ /backup/data/` -> kopieert de **inhoud** van `/srv/data` rechtstreeks in `/backup/data/`.
- `rsync -av /srv/data /backup/data/` -> kopieert de **map zelf**, waardoor `/backup/data/data/` ontstaat.

### Altijd eerst proefdraaien met `--dry-run`

Voeg `-n` (of `--dry-run`) en `-i` (`--itemize-changes`) toe om zonder wijzigingen exact te zien wat `rsync` gaat kopiëren of verwijderen:

```bash safe
rsync -avhin --delete /srv/data/ /mnt/backup/data/
```

### Lokaal en over SSH synchroniseren

Standaard incrementele synchronisatie naar een back-upserver via SSH (met compressie `-z`, voortgang `-P` en bandbreedtelimiet):

```bash change
rsync -avzhP --bwlimit=10000 \
  --exclude='*.tmp' \
  -e "ssh -p 22" \
  /srv/webapp/ beheer@srv-bck01.contoso.local:/backup/srv-app01/webapp/
```

> [!VERIFIEER] Bij `--bwlimit=10000` is de eenheid standaard KiB/s (circa 10 MiB/s). In recente rsync-versies (3.2+) werken ook suffixen zoals `--bwlimit=10M`, maar oudere versies accepteren alleen een getal in KiB/s.

Wil je een exacte spiegel maken waarbij bestanden die op de bron zijn verwijderd ook op het doel verdwijnen, gebruik dan `--delete`. Voer dit pas uit nadat een `--dry-run` is gecontroleerd:

```bash danger admin
rsync -aAXvh --delete /srv/projecten/ /mnt/backup/projecten/
```

## Belangrijkste opties en vlaggen

| Tool en optie | Betekenis |
|---|---|
| `tar -c` / `-x` / `-t` | Aanmaken (*create*), uitpakken (*extract*) of inhoud tonen (*list*) |
| `tar -f bestand` | Archiefbestand; moet als laatste korte vlag direct vóór de bestandsnaam staan |
| `tar -C /pad` | Wisselt van werkmap vóór in- of uitpakken |
| `tar -p` / `--acls` / `--xattrs` | Behoudt permissies, POSIX ACL's en extended attributes |
| `rsync -a` | Archiefmodus: gelijk aan `-rlptgoD` (recursief, symlinks, rechten, tijden, groep, eigenaar, devices) |
| `rsync -A` / `-X` | Behoudt ook POSIX ACL's (`-A`) en extended attributes/SELinux-labels (`-X`); valt niet onder `-a` |
| `rsync -n` (`--dry-run`) | Simuleert de actie zonder bestanden te wijzigen |
| `rsync -P` | Combineert `--partial` (hervatten na onderbreking) en `--progress` |
| `rsync --delete` | Verwijdert bestanden op het doel die niet meer op de bron staan |
| `rsync -i` (`--itemize-changes`) | Toont per bestand waarom het wordt gekopieerd of gewijzigd |

## Voorbeeld en voorbeelduitvoer

Proefrun van een SSH-synchronisatie van `srv-app01.contoso.local` naar `srv-bck01.contoso.local` (`192.0.2.20`):

```bash safe
rsync -avzhn --delete --stats /srv/webapp/ beheer@192.0.2.20:/backup/srv-app01/webapp/
```

```text output
sending incremental file list
deleting old-release.tar.gz
config/app.yml
public/index.html

Number of files: 418 (reg: 372, dir: 46)
Number of created files: 0
Number of deleted files: 1 (reg: 1)
Number of regular files transferred: 2
Total file size: 184.20M bytes
Total transferred file size: 48.12K bytes
sent 6.84K bytes  received 128 bytes  13.94K bytes/sec
total size is 184.20M  speedup is 26,435.13 (DRY RUN)
```

Onderaan staat `(DRY RUN)`: pas wanneer de lijst met te wijzigen en te verwijderen bestanden klopt, haal je `-n` weg.

## Veelvoorkomende fouten

- **Verkeerde volgorde van `-f` bij `tar`**: `tar -czfv backup.tar.gz /srv/data` maakt een archief met de naam `v` omdat `-f` direct de volgende tekst als bestandsnaam pakt. Zet `f` altijd als laatste: `-czvf`.
- **Tarbomb uitpakken**: een archief zonder bovenliggende map rechtstreeks uitpakken in `/etc` of `/home` overspoelt de map met losse bestanden. Inspecteer altijd eerst met `tar -tf` en gebruik `-C /doelmap`.
- **`Removing leading '/' from member names`**: normale veiligheidswaarschuwing van GNU `tar` wanneer je een absoluut pad opgeeft; `tar` stript de voorste `/` zodat uitpakken later niet per ongeluk je live root-systeem overschrijft. Gebruik liever `-C / etc`.
- **Verkeerde trailing slash bij `rsync`**: vergeten of juist extra `/` op het bronpad zorgt voor een dubbele map (`/backup/data/data`) of dat `--delete` de verkeerde bestanden in een bovenliggende map wist.
- **`rsync error (code 12)`**: `rsync` is niet geïnstalleerd op de doelserver (of SSH-login drukt tekst af vanuit `.bashrc` die het rsync-protocol verstoort).
- **`rsync error (code 23)`**: gedeeltelijke overdracht; vaak door leesrechten (`Permission denied`) op enkele bestanden of bestanden die tijdens het kopiëren verdwenen zijn. Draai als `root` of sluit vluchtige cache-/socketmappen uit.
- **Verlies van ACL's bij back-ups**: `rsync -a` en standaard `tar -czf` nemen POSIX ACL's niet automatisch mee. Gebruik `rsync -aAX` of `tar --acls --xattrs`.

## Controle achteraf

Controleer bij een `tar`-archief zowel de integriteit als een proefherstel, en bij `rsync` of bron en doel daadwerkelijk gelijk zijn:

```bash safe
tar -tzf /backup/webapp-20261201.tar.gz > /dev/null && echo "Archief OK"
sha256sum /backup/webapp-20261201.tar.gz
rsync -avhn --itemize-changes /srv/webapp/ beheer@192.0.2.20:/backup/srv-app01/webapp/
```

- `tar -tzf ... > /dev/null` eindigt met exitcode `0` zonder foutmeldingen.
- Een tweede `rsync -avhn --itemize-changes` toont geen te kopiëren bestanden meer.
- Controleer op het doel met `df -h` dat er voldoende vrije schijfruimte overblijft.

> [!WAARSCHUWING] Een `rsync --delete`-mirror is geen vervanging voor een versiebeheerde of offline back-up: ransomware of per ongeluk gewiste bestanden op de bron worden bij de volgende synchronisatie ook op het doel overschreven of verwijderd.

---
id: linux-acl-setfacl-getfacl
title: Uitgebreide bestandsrechten (POSIX ACL's) beheren met setfacl en getfacl
category: linux
subcategory: Gebruikers en rechten
description: Fijnmazige toegangsrechten op bestanden en mappen instellen voor meerdere gebruikers en groepen met POSIX ACL's (getfacl en setfacl), inclusief default ACL's, de mask-regel en back-up/herstel van rechten.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS; Debian 12; Rocky Linux / RHEL 9
version: acl-pakket (getfacl, setfacl) op ext4 en XFS
difficulty: gemiddeld
tech: [Linux, ACL, setfacl, getfacl, ext4]
tags: [acl, posix acl, setfacl, getfacl, rechten, permissies, permissions, mask, effective, default acl, overerving, inheritance, chmod, chown, gedeelde map, shared folder, least privilege, restore, rwX, bestandsrechten]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [linux-permissies-chmod-chown, linux-gebruikers-groepen-sudo, linux-samba-share-windows, linux-tar-gzip-rsync-archiveren, ntfs-rechten-icacls, cia-triad-least-privilege]
rights: Eigenaar van het bestand/de map of sudo/root; sudo/root voor installatie van het pakket acl
status: official
errorcodes: [Operation not supported, setfacl: command not found, Permission denied]
source: setfacl(1) man-pagina - Debian | https://manpages.debian.org/bookworm/acl/setfacl.1.en.html | official | niet live gecontroleerd (2026-12)
source: getfacl(1) man-pagina - Debian | https://manpages.debian.org/bookworm/acl/getfacl.1.en.html | official | niet live gecontroleerd (2026-12)
---
## Doel

Standaard Linux-rechten (`chmod` / `chown`) kennen per bestand of map slechts één eigenaar (`u`), één groep (`g`) en overigen (`o`). Met POSIX ACL's (*Access Control Lists*) wijs je via `setfacl` en `getfacl` rechten toe aan meerdere specifieke gebruikers en groepen tegelijk, met overerving op nieuw aangemaakte bestanden.

## Wanneer gebruik je dit?

- Een projectmap `/srv/projecten/klantx` moet lees- en schrijfrechten geven aan de groep `team-infra`, alleen-lezen rechten aan de groep `audit`, en schrijfrechten aan één externe medewerker `lisa` — zonder `other` rechten te geven.
- Een webserver- of back-upaccount (zoals `www-data` of `svc-backup`) heeft leestoegang nodig op een specifieke log- of applicatiemap zonder lid te worden van een brede beheergroep (principe van *least privilege*).
- Je ziet in `ls -l` een `+`-teken achter de permissies (bijvoorbeeld `drwxrwx---+`) en moet onderzoeken welke extra rechten actief zijn.

## Concept: access ACL, default ACL en de mask-regel

| Begrip | Geldt voor | Werking |
|---|---|---|
| **Access ACL** | Bestanden en mappen | Bepaalt wie toegang heeft tot het bestaande object zelf |
| **Default ACL (`d:`)** | Alleen mappen | Sjabloon dat automatisch wordt geërfd door *nieuw aangemaakte* bestanden en submappen in die map |
| **Mask (`mask::`)** | Bestanden en mappen met uitgebreide ACL | Bovengrens (plafond) voor de effectieve rechten van benoemde gebruikers (`user:naam`), de eigenaarsgroep (`group::`) en benoemde groepen (`group:naam`) |

De `mask` beperkt **niet** de eigenaar (`user::`) en **niet** `other::`. Zodra een benoemde gebruiker of groep meer rechten in de ACL heeft dan de `mask` toelaat, toont `getfacl` achter die regel `#effective:...` met het daadwerkelijk geldende recht.

> [!WAARSCHUWING] Op een bestand of map met een uitgebreide ACL past `chmod g=...` niet de eigenaarsgroep aan, maar de **`mask`**! Een ogenschijnlijk onschuldige `chmod 750` kan daardoor ongemerkt de schrijfrechten van alle benoemde ACL-gebruikers en -groepen terugschroeven naar alleen-lezen.

## Commando's

### Stap 1: controleren of het pakket `acl` beschikbaar is

```bash safe
command -v getfacl setfacl
```

Ontbreken de commando's, installeer dan het pakket (Ubuntu/Debian of Rocky/RHEL):

```bash change admin
apt update && apt install -y acl
```

```bash change admin
dnf install -y acl
```

### Stap 2: bestaande rechten en ACL's uitlezen

```bash safe
ls -ld /srv/projecten/klantx
getfacl /srv/projecten/klantx
```

### Stap 3: rechten toekennen op bestaande en nieuwe bestanden

Geef op `/srv/projecten/klantx` de gebruiker `lisa` lees- en schrijfrechten en de groep `audit` alleen-lezen rechten. Gebruik bij recursief werken altijd hoofdletter `X` (`rwX` / `r-X`): die zet het uitvoerbit alleen op mappen en op bestanden die al uitvoerbaar waren, niet op gewone documenten.

```bash change admin
setfacl -R -m u:lisa:rwX,g:audit:r-X /srv/projecten/klantx
```

Zet dezelfde rechten ook als **default ACL** (`-d`) op alle mappen zodat nieuw aangemaakte bestanden en submappen deze automatisch erven:

```bash change admin
find /srv/projecten/klantx -type d -exec setfacl -d -m u:lisa:rwX,g:audit:r-X {} +
```

Voor één enkele nieuwe map kun je beide regels compact na elkaar uitvoeren:

```bash change admin
mkdir -p /srv/projecten/klanty
chmod 2770 /srv/projecten/klanty
setfacl -m u:lisa:rwX,g:audit:r-X /srv/projecten/klanty
setfacl -d -m u:lisa:rwX,g:audit:r-X /srv/projecten/klanty
```

### Stap 4: ACL-regels verwijderen

Verwijder één gebruiker, verwijder alleen de default ACL's, of wis alle uitgebreide ACL's:

```bash change admin
setfacl -x u:lisa /srv/projecten/klantx
setfacl -k /srv/projecten/klantx
```

Alle uitgebreide ACL's recursief uit een hele mappenstructuur wissen (let op: hiermee vervallen alle extra toegangsregels):

```bash danger admin
setfacl -R -b /srv/projecten/klantx
```

### Stap 5: ACL's back-uppen en terugzetten

Vóór een grote rechtenwijziging of migratie sla je de volledige ACL-boom op in een tekstbestand:

```bash safe admin
getfacl -R /srv/projecten > /root/projecten-acl-20261201.bak
```

```bash change admin
setfacl --restore=/root/projecten-acl-20261201.bak
```

## Overzicht van opties en syntaxis

| Optie / syntaxis | Betekenis |
|---|---|
| `-m` (`--modify`) | Voegt een ACL-regel toe of wijzigt een bestaande regel (herberekent `mask` automatisch) |
| `-x` (`--remove`) | Verwijdert een specifieke gebruiker- of groepregel (zonder rechtenspecificatie, dus `u:lisa`) |
| `-d` (`--default`) | Past de actie toe op de default ACL (alleen op mappen) |
| `-k` (`--remove-default`) | Verwijdert alleen alle default ACL-regels van een map |
| `-b` (`--remove-all`) | Verwijdert alle uitgebreide ACL's; alleen standaard `u/g/o`-rechten blijven over |
| `-R` (`--recursive`) | Past de wijziging recursief toe op onderliggende bestanden en mappen |
| `-n` (`--no-mask`) | Herberekent de `mask` niet automatisch bij `-m` of `-x` |
| `u:naam:rwX` / `g:groep:r-X` | Rechten voor benoemde gebruiker of groep; `X` zet uitvoerbit voorwaardelijk |
| `m::r-x` | Stelt de maximale effectieve rechten (`mask`) expliciet in |

## Voorbeeld en voorbeelduitvoer

Na het instellen van de access- en default-ACL's op `srv-file01.contoso.local` toont `ls -ld` een `+` achter de permissies en toont `getfacl` de volledige lijst:

```text output
drwxrws---+ 4 root team-infra 4096 Dec  1 10:05 /srv/projecten/klantx
```

```text output
# file: srv/projecten/klantx
# owner: root
# group: team-infra
# flags: -s-
user::rwx
user:lisa:rwx
group::rwx
group:audit:r-x
mask::rwx
other::---
default:user::rwx
default:user:lisa:rwx
default:group::rwx
default:group:audit:r-x
default:mask::rwx
default:other::---
```

Wanneer iemand vervolgens `chmod 750 /srv/projecten/klantx` uitvoert, krimpt de `mask` naar `r-x` en raakt `lisa` ongemerkt haar schrijfrechten kwijt:

```text output
user:lisa:rwx			#effective:r-x
group::rwx			#effective:r-x
group:audit:r-x
mask::r-x
other::---
```

Herstel dit met `setfacl -m m::rwx /srv/projecten/klantx`.

## Veelvoorkomende fouten

- **`chmod` na `setfacl` beperkt rechten via `mask`**: controleer bij klachten altijd op `#effective:` in `getfacl`.
- **Vergeten default ACL (`-d`) in te stellen**: bestaande bestanden werken, maar nieuw aangemaakte bestanden in de map zijn niet leesbaar voor `audit` of schrijfbaar voor `lisa`.
- **Bestanden verplaatsen met `mv` neemt geen default ACL over**: `mv` binnen hetzelfde bestandssysteem behoudt de oorspronkelijke inode en dus de oude rechten. Kopieer met `cp` of pas na `mv` opnieuw `setfacl` toe.
- **Kleine `x` gebruikt bij `setfacl -R`**: met `u:lisa:rwx` krijgen ook alle gewone tekst-, CSV- en PDF-bestanden het uitvoerbit. Gebruik `rwX` (hoofdletter `X`).
- **`Operation not supported`**: het doelbestandssysteem ondersteunt geen POSIX ACL's (bijvoorbeeld FAT32/exFAT of een oudere mount zonder `acl`-optie). Op moderne ext4- en XFS-volumes staan POSIX ACL's standaard aan.
- **Verlies van ACL's bij kopiëren of back-uppen**: standaard `tar` en `rsync -a` laten ACL's weg. Gebruik `cp -a`, `rsync -aA` of `tar --acls`.

> [!VERIFIEER] NFSv4-shares gebruiken geen POSIX ACL's maar eigen NFSv4 ACL's (beheerd met `nfs4_getfacl` en `nfs4_setfacl`), en Samba kan Windows NTFS-ACL's opslaan in extended attributes (`vfs objects = acl_xattr`). Controleer bij netwerkshares altijd welk ACL-model actief is.

## Controle achteraf

Test de effectieve toegang altijd daadwerkelijk met de betrokken accounts (niet alleen op basis van je eigen root-sessie):

```bash safe
getfacl /srv/projecten/klantx
```

```bash change admin
sudo -u lisa touch /srv/projecten/klantx/test-lisa.txt
sudo -u lisa getfacl /srv/projecten/klantx/test-lisa.txt
rm /srv/projecten/klantx/test-lisa.txt
```

- `getfacl` op de map toont geen onverwachte `#effective:`-beperkingen.
- `test-lisa.txt` wordt aangemaakt en erft de default ACL's (waaronder leestoegang voor `audit`).
- Een testaccount uit de groep `audit` kan het bestand lezen (`cat`), maar krijgt `Permission denied` bij schrijven. Ruim het testbestand daarna weer op.

---
id: linux-dnf-rpm-pakketbeheer
title: Software en pakketten beheren met dnf en rpm (RHEL, Rocky Linux, AlmaLinux, Fedora)
category: linux
subcategory: Pakketbeheer
description: Pakketten, updates, repositories en transactiehistorie beheren met dnf en losse pakketten inspecteren of verifiëren met rpm op RHEL-gebaseerde Linux-distributies.
kind: command
platform: Rocky Linux 9; AlmaLinux 9; RHEL 9; Fedora
version: DNF 4 (RHEL/Rocky/AlmaLinux 8 en 9), DNF 5 (Fedora 41+) en RPM 4.x
difficulty: beginner
tech: [Linux, dnf, rpm, RHEL, Rocky Linux]
tags: [dnf, rpm, yum, pakketbeheer, package manager, rhel, rocky linux, almalinux, fedora, epel, repository, repo, update, upgrade, security update, history, undo, rollback, provides, whatprovides, rpm -qa, rpm -qf, rpm -V, verify, dnf5, software installeren, needs-restarting]
wp: [B1-K2-W1, B1-K2-W2, B1-K3-W1, B1-K3-W2]
related: [linux-apt-pakketbeheer, patchmanagement-procedure, linux-systemctl-journalctl, hardening-checklist-windows-linux, linux-diagnosepad-service-start-niet]
rights: Zoeken en inspecteren zonder root; sudo/root vereist voor installeren, bijwerken, verwijderen en repositories beheren
status: official
errorcodes: [Nothing to do, No match for argument, Failed to download metadata, Error: GPG check FAILED, Transaction test error]
source: DNF Command Reference | https://dnf.readthedocs.io/en/latest/command_ref.html | official | niet live gecontroleerd (2026-12)
source: RPM Reference Documentation | https://rpm.org/documentation.html | official | niet live gecontroleerd (2026-12)
---
## Doel

Op Red Hat Enterprise Linux (RHEL), Rocky Linux, AlmaLinux en Fedora beheer je software met twee lagen:

- `dnf` (*Dandified YUM*, opvolger van `yum`): de hogere pakketbeheerder die repositories raadpleegt, afhankelijkheden automatisch oplost, GPG-handtekeningen controleert en een transactiegeschiedenis bijhoudt.
- `rpm` (*RPM Package Manager*): het onderliggende gereedschap waarmee je losse `.rpm`-bestanden en de lokale pakketdatabase bevraagt en bestandsintegriteit verifieert, zonder zelf afhankelijkheden uit repositories op te halen.

## Wanneer gebruik je dit?

- Je beheert een Rocky Linux-, AlmaLinux-, RHEL- of Fedora-server in een bedrijfs- of stageomgeving.
- Je wilt software installeren, beveiligingsupdates uitrollen of uitzoeken welk pakket een bepaald configuratiebestand of commando levert.
- Je moet na een problematische update de transactiegeschiedenis nakijken of controleren of geïnstalleerde systeembestanden gewijzigd zijn.

## Vergelijking: dnf/rpm versus apt/dpkg

Wie gewend is aan Ubuntu of Debian (`apt`/`dpkg`) kan de meeste handelingen direct vertalen:

| Actie | RHEL / Rocky / Fedora (`dnf` / `rpm`) | Ubuntu / Debian (`apt` / `dpkg`) |
|---|---|---|
| Pakket zoeken | `dnf search nginx` | `apt search nginx` |
| Pakket installeren | `dnf install nginx` | `apt install nginx` |
| Alle updates installeren | `dnf upgrade` | `apt update && apt upgrade` |
| Pakket verwijderen | `dnf remove nginx` | `apt remove nginx` |
| Ongebruikte afhankelijkheden opruimen | `dnf autoremove` | `apt autoremove` |
| Welk pakket levert een bestand? | `dnf provides /usr/sbin/semanage` of `rpm -qf /pad` | `dpkg -S /pad` |
| Geïnstalleerde bestanden van pakket tonen | `rpm -ql nginx` | `dpkg -L nginx` |
| Actieve repositories tonen | `dnf repolist` | `apt policy` |

## Commando's: dnf (zoeken, installeren, updaten en historie)

### Zoeken, informatie opvragen en updates checken

```bash safe
dnf search htop
dnf info nginx
dnf list --installed | grep -i openssh
dnf repolist
dnf provides /usr/sbin/semanage
dnf check-update
```

`dnf check-update` geeft exitcode `0` als er geen updates zijn en exitcode `100` als er updates klaarstaan (handig in scripts en monitoring).

### Installeren, bijwerken en verwijderen

```bash change admin
dnf install -y nginx
dnf upgrade -y
dnf upgrade --security -y
dnf remove nginx
dnf autoremove
```

Heb je een los `.rpm`-bestand gedownload, installeer dit dan bij voorkeur met `dnf` in plaats van `rpm -ivh`, zodat `dnf` benodigde afhankelijkheden direct ophaalt:

```bash change admin
dnf install ./eigen-agent-1.4.2.x86_64.rpm
```

### Repositories beheren en cache vernieuwen

Op Rocky Linux, AlmaLinux en RHEL levert EPEL (*Extra Packages for Enterprise Linux*) veelgebruikte beheertools (zoals `htop` en `fail2ban`):

```bash change admin
dnf install -y epel-release
dnf clean all
dnf makecache
```

Repositories in- of uitschakelen via `config-manager` (DNF 4 met `dnf-plugins-core`):

```bash safe
dnf repolist --all
```

```bash change admin
dnf config-manager --enable crb
```

> [!VERIFIEER] Op Fedora 41 en nieuwer is `dnf` gekoppeld aan **DNF 5**, terwijl RHEL 9, Rocky Linux 9 en AlmaLinux 9 standaard **DNF 4** gebruiken. Enkele subcommando's (zoals `dnf config-manager setopt` en opties voor plugins zoals `needs-restarting`) verschillen in syntaxis tussen DNF 4 en DNF 5. Controleer je versie met `dnf --version`.

### Transactiegeschiedenis bekijken en terugdraaien

`dnf` logt elke installatie, update en verwijdering met een transactie-ID:

```bash safe admin
dnf history
dnf history info 14
```

Een recente pakketinstallatie ongedaan maken:

```bash change admin
dnf history undo 14
```

## Commando's: rpm (inspectie en integriteitscontrole)

Met `rpm` inspecteer je de lokale pakketdatabase zonder netwerkverkeer:

```bash safe
rpm -qa | grep -i openssl
rpm -qi openssh-server
rpm -ql openssh-server
rpm -qc openssh-server
rpm -qf /etc/ssh/sshd_config
```

Een nog niet geïnstalleerd `.rpm`-bestand vooraf inspecteren op bestanden en meegeleverde installatiescripts:

```bash safe
rpm -qpl ./eigen-agent-1.4.2.x86_64.rpm
rpm -qp --scripts ./eigen-agent-1.4.2.x86_64.rpm
```

Controleren of geïnstalleerde bestanden van een pakket afwijken van de originele hash, rechten of eigenaar (`rpm -V` / `--verify`):

```bash safe admin
rpm -V openssh-server
```

## Belangrijkste rpm-verificatiecodes

Bij `rpm -V` betekent geen uitvoer dat alle bestanden intact zijn. Verschijnt er wel een regel, dan geven de posities aan wat er gewijzigd is:

| Code | Betekenis |
|---|---|
| `S` | Bestandsgrootte (*Size*) wijkt af |
| `M` | Rechten of bestandstype (*Mode*) wijken af |
| `5` | Hash/checksum (*Digest*) wijkt af |
| `U` / `G` | Eigenaar (*User*) of groep (*Group*) wijkt af |
| `T` | Wijzigingstijd (*mTime*) wijkt af |
| `c` | Configuratiebestand (verwacht wanneer een beheerder instellingen aanpast) |
| `missing` | Bestand ontbreekt op schijf |

## Voorbeeld en voorbeelduitvoer

Voorbeeld van `dnf history` en `rpm -V openssh-server` op `srv-app01.contoso.local` (Rocky Linux 9):

```text output
ID     | Command line             | Date and time    | Action(s)      | Altered
-------------------------------------------------------------------------------
    14 | install -y nginx         | 2026-12-01 09:40 | Install        |    5
    13 | upgrade --security -y    | 2026-11-28 22:05 | Upgrade        |   12
    12 | install -y epel-release  | 2026-11-20 14:12 | Install        |    1
```

```text output
S.5....T.  c /etc/ssh/sshd_config
```

De uitvoer van `rpm -V` laat zien dat alleen het configuratiebestand (`c`) `/etc/ssh/sshd_config` qua grootte (`S`), checksum (`5`) en tijdstempel (`T`) is aangepast — dat is normaal na SSH-hardening. Als een uitvoerbaar bestand zoals `/usr/sbin/sshd` een `5` toont zonder geplande update, is dat een mogelijk beveiligingsincident.

## Veelvoorkomende fouten

- **`Failed to download metadata for repo`**: controleer netwerkverbinding, DNS, proxy-instellingen in `/etc/dnf/dnf.conf` en of de systeemklok klopt (een onjuiste datum breekt TLS-certificaatcontrole). Controleer bij oudere distributies ook of de versie niet End-of-Life is.
- **`Error: GPG check FAILED`**: de GPG-sleutel van een externe repository ontbreekt of is vernieuwd. Gebruik **nooit** routinematig `--nogpgcheck`, maar controleer en importeer de officiële GPG-sleutel van de leverancier (`rpm --import`).
- **`Failed dependencies` bij `rpm -ivh`**: `rpm` lost geen afhankelijkheden op. Gebruik `dnf install ./pakket.rpm`.
- **`dnf history undo` mislukt**: oudere pakketversies zijn soms niet meer beschikbaar in de repository, of kernpakketten zoals `glibc` en de kernel kunnen niet veilig worden teruggedraaid. Maak vóór grote upgrades altijd een VM-snapshot of back-up.
- **Vergeten services of de kernel te herstarten na updates**: een bijgewerkte bibliotheek of kernel wordt pas actief na herstart van de betreffende dienst of server. Gebruik `dnf needs-restarting -r` (herstart server nodig?) en `dnf needs-restarting -s` (welke services herstarten?, pakket `dnf-utils` / `dnf-plugins-core`).

> [!WAARSCHUWING] Gebruik nooit `rpm -e --nodeps` op een productieserver om een pakket geforceerd te verwijderen. Daarmee verbreek je afhankelijkheden en kun je systeemonderdelen of `dnf` zelf onbruikbaar maken.

## Controle achteraf

```bash safe admin
dnf check-update
dnf needs-restarting -r
systemctl --failed --no-pager
```

- `dnf check-update` toont geen resterende (beveiligings)updates.
- `dnf needs-restarting -r` meldt of een herstart van de server nodig is (exitcode `0` = niet nodig, `1` = wel nodig).
- `systemctl --failed` toont `0 loaded units listed` en bijgewerkte diensten draaien normaal.

---
id: linux-swap-geheugen-oom
title: Geheugen, swap en de OOM-killer beheren en analyseren op Linux
category: linux
subcategory: Prestaties en geheugen
description: RAM-gebruik (buff/cache versus available) goed lezen met free en vmstat, een swapbestand veilig aanmaken of uitbreiden, swappiness afstemmen en OOM-killer-incidenten herkennen en onderzoeken.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS; Debian 12; Rocky Linux / RHEL 9
version: Linux kernel 5.x/6.x (procps, util-linux, systemd)
difficulty: gemiddeld
tech: [Linux, swap, RAM, OOM-killer, sysctl]
tags: [swap, swapfile, swapbestand, mkswap, swapon, swapoff, geheugen, memory, ram, free -h, available, buff/cache, vmstat, swappiness, vm.swappiness, oom, oom-killer, out of memory, killed process, dmesg, cgroup, MemoryMax, geheugenlek, memory leak, thrashing, exit 137]
wp: [B1-K2-W1, B1-K2-W2, B1-K3-W2]
related: [linux-processen-ps-top-kill, linux-mount-fstab, linux-troubleshooting-logs, linux-systemd-unit-aanmaken, linux-diagnosepad-service-start-niet, trage-pc-diagnosepad]
rights: Basismetingen zonder root (dmesg vereist vaak sudo bij dmesg_restrict=1); sudo/root nodig voor swapbestand, /etc/fstab en sysctl
status: official
errorcodes: [Out of memory: Killed process, oom-kill, Cannot allocate memory, swapon failed: Invalid argument, exit-code=137]
source: swapon(8) man-pagina - Debian | https://manpages.debian.org/bookworm/mount/swapon.8.en.html | official | niet live gecontroleerd (2026-12)
source: Linux Kernel Documentation: Sysctl VM | https://docs.kernel.org/admin-guide/sysctl/vm.html | official | niet live gecontroleerd (2026-12)
---
## Doel

Goed geheugenbeheer op Linux draait om drie zaken: RAM-cijfers correct interpreteren, swap verstandig inrichten en OOM-killer-incidenten (*Out Of Memory*) herkennen en voorkomen. Zo voorkom je zowel valse paniek door volle page cache als plotseling uitvallende databases of applicaties.

## Wanneer gebruik je dit?

- Een monitoringtool of collega meldt "het RAM is bijna vol" omdat de kolom `free` laag staat, terwijl de server eigenlijk nog ruim geheugen vrij heeft in `available`.
- Een virtuele server zonder (of met te kleine) swap loopt vast tijdens piekbelasting of pakketupdates.
- Een proces zoals `java`, `mysqld`, `postgres` of een container stopt plotseling met `Killed`, `status=9/KILL` of exitcode `137` zonder eigen foutmelding in de applicatielog.

## Concept: RAM-kolommen, swap en de OOM-killer

### Kolommen van `free -h` goed lezen

| Kolom | Betekenis | Belangrijk voor beheerder? |
|---|---|---|
| `total` | Totaal fysiek werkgeheugen (RAM) | Referentiewaarde |
| `used` | Geheugen in gebruik door kernel en processen (exclusief vrijgeefbare cache) | Geeft daadwerkelijke druk aan |
| `free` | Volledig ongebruikt RAM; op Linux bewust laag omdat vrij RAM als schijfcache dient | **Niet** gebruiken als enige alarmwaarde |
| `buff/cache` | Buffers en *page cache* (versnelt schijftoegang; kernel geeft dit direct terug zodra apps RAM vragen) | Normaal dat dit hoog is |
| `available` | Schatting van hoeveel RAM direct beschikbaar is voor nieuwe of groeiende processen zonder te swappen | **Belangrijkste kolom** om vrije capaciteit te beoordelen |

### Wat doen swap, `vm.swappiness` en de OOM-killer?

- **Swap** is opslagruimte op schijf (een swappartitie of een swapbestand) waar de kernel minder actieve geheugenpagina's (*anonymous pages*) kan parkeren, zodat er meer RAM overblijft voor actieve processen en schijfcache. Swap is veel trager dan RAM, maar voorkomt directe crashes bij korte pieken.
- **`vm.swappiness`** (waarde `0` t/m `200`, standaard `60`) bepaalt hoe sterk de kernel voorkeur geeft aan het uitplaatsen van anoniem geheugen naar swap versus het loslaten van bestandscache. Op servers kiest men vaak een lagere waarde zoals `10` om actief swappen te beperken.
- **OOM-killer**: als zowel fysiek RAM als swap uitgeput zijn (of als een cgroup-limiet zoals `MemoryMax=` in systemd/Docker wordt overschreden), kiest de kernel een proces met de hoogste `oom_score` en beëindigt dit hard met `SIGKILL` (exitcode `137`).

## Commando's: geheugen en swap analyseren

Bekijk het geheugen, actieve swap, swap-activiteit (`si` = swap in, `so` = swap out per seconde) en de grootste geheugenverbruikers:

```bash safe
free -h
swapon --show
vmstat 1 5
ps aux --sort=-%mem | head -n 15
```

Blijven `si` en `so` in `vmstat` continu hoog terwijl de server traag reageert, dan is de server aan het *thrashen* (voortdurend geheugen heen en weer schrijven tussen RAM en schijf). Alleen extra swap lost dat niet op; je hebt meer RAM of een lagere geheugenbehoefte van applicaties nodig.

## Procedure: een swapbestand (swapfile) aanmaken

Controleer eerst of er voldoende vrije ruimte is op `/` (of een ander geschikt lokaal volume):

```bash safe
df -h /
```

Maak een swapbestand van 4 GiB aan met `dd`, stel strikte rechten in (`chmod 600`), formatteer als swap en activeer het:

```bash change admin
dd if=/dev/zero of=/swapfile bs=1M count=4096 status=progress
chmod 600 /swapfile
mkswap /swapfile
swapon /swapfile
```

> [!VERIFIEER] Gebruik liever `dd` dan `fallocate` op XFS en oudere kernels, omdat `fallocate` onderliggende gaten (*holes*) kan achterlaten waarop `swapon` weigert. Op een **Btrfs**-bestandssysteem gelden aparte eisen (Copy-on-Write uitschakelen of `btrfs filesystem mkswapfile` gebruiken op recente kernels); controleer de documentatie van je distributie bij Btrfs.

Maak het swapbestand permanent door onderstaande regel toe te voegen aan `/etc/fstab` (test of de syntax klopt voordat je herstart):

```text change admin
/swapfile none swap sw 0 0
```

Optioneel `vm.swappiness` blijvend instellen op `10` via `/etc/sysctl.d/99-swappiness.conf`:

```bash change admin
printf 'vm.swappiness = 10\n' > /etc/sysctl.d/99-swappiness.conf
sysctl --system
```

### Een swapbestand veilig verwijderen

Controleer eerst met `free -h` dat `available` RAM ruim groter is dan het gebruikte swap-geheugen! Zet daarna pas swap uit, verwijder de regel uit `/etc/fstab` en wis het bestand:

```bash danger admin
swapoff /swapfile
rm /swapfile
```

> [!GEVAAR] Voer `swapoff` nooit uit wanneer het gebruikte swap-geheugen groter is dan het beschikbare RAM. De kernel moet alle data uit swap teruglezen naar RAM; past dat niet, dan loopt de server vast of doodt de OOM-killer kritieke processen.

## OOM-killer onderzoeken en beperken

Doorzoek de kernellogs op OOM-meldingen:

```bash safe admin
dmesg -T | grep -iE 'out of memory|oom-killer|killed process'
journalctl -k --grep='Out of memory|Killed process' -n 30 --no-pager
```

Om te voorkomen dat één losgeslagen applicatie de hele server meesleurt, kun je een systemd-service begrenzen via `systemctl edit <service>` (drop-in override):

```ini change admin
[Service]
MemoryHigh=2G
MemoryMax=2500M
```

`MemoryHigh=` remt het proces af zodra het boven 2 GiB komt; `MemoryMax=` vormt een harde grens waarboven alleen de cgroup van die dienst door de OOM-killer wordt geraakt, terwijl de rest van de server (en SSH) bereikbaar blijft.

## Voorbeeld en voorbeelduitvoer

Gezonde geheugenstatus op `srv-app01.contoso.local` (8 GiB RAM, 4 GiB swapfile):

```text output
               total        used        free      shared  buff/cache   available
Mem:           7.7Gi       2.4Gi       512Mi        84Mi       4.8Gi       4.9Gi
Swap:          4.0Gi       128Mi       3.9Gi
```

Hier staat `free` op slechts `512Mi`, maar `available` is `4.9Gi`: er is dus geen geheugentekort.

Voorbeeld van een OOM-killer-melding in `dmesg -T` wanneer een Java-proces zonder heap-limiet op `srv-app01` al het geheugen opslokt:

```text output
[Tue Dec  1 03:14:22 2026] oom-kill:constraint=CONSTRAINT_NONE,nodemask=(null),cpuset=/,mems_allowed=0,global_oom,task_memcg=/system.slice/webapp.service,task=java,pid=4812,uid=997
[Tue Dec  1 03:14:22 2026] Out of memory: Killed process 4812 (java) total-vm:6148200kB, anon-rss:5892104kB, file-rss:0kB, shmem-rss:0kB, UID:997 pgtables:11824kB oom_score_adj:0
```

De melding toont exact welk proces is gedood (`java`, PID `4812`, bijna 5,9 GiB `anon-rss`) en vanuit welke cgroup (`/system.slice/webapp.service`).

## Veelvoorkomende fouten

- **Paniek bij lage `free`-waarde**: beoordeel altijd `available`, niet `free`. Linux gebruikt onbenut RAM expres voor schijfcache.
- **`chmod 600` vergeten op `/swapfile`**: `swapon` meldt `insecure permissions 0644, 0600 suggested`. Swap kan vertrouwelijke gegevens uit RAM (zoals wachtwoorden of sessiesleutels) bevatten en mag nooit door gewone gebruikers leesbaar zijn.
- **`swapon failed: Invalid argument`**: het swapbestand is aangemaakt met `fallocate` op een niet-ondersteund bestandssysteem of `mkswap` is vergeten. Maak het opnieuw aan met `dd` en voer `mkswap` uit.
- **Swap uitbreiden bij een geheugenlek**: een lekkende applicatie vult ook een groter swapbestand en maakt de server ondertussen onwerkbaar traag. Stel applicatielimieten in (zoals `-Xmx` voor Java of `MemoryMax=` in systemd) en onderzoek de oorzaak.
- **Verwachten dat `vm.swappiness = 0` swap volledig uitschakelt**: op moderne kernels vermijdt waarde `0` swappen zoveel mogelijk, maar de kernel gebruikt swap nog steeds om een OOM-crash te voorkomen.

## Controle achteraf

```bash safe admin
swapon --show
free -h
sysctl vm.swappiness
grep -i swap /etc/fstab
```

- `swapon --show` toont `/swapfile` met het type `file` en de verwachte grootte.
- `ls -l /swapfile` toont `-rw-------` (`600`) met eigenaar `root:root`.
- `sysctl vm.swappiness` toont de gewenste waarde (bijvoorbeeld `10`) en `/etc/fstab` bevat een geldige swap-regel.

---
id: linux-diagnosepad-service-start-niet
title: Linux diagnosepad: systemd-service start niet of crasht direct
category: linux
subcategory: Troubleshooting
description: Stapsgewijs diagnosepad met beslismomenten wanneer een Linux-dienst onder systemd faalt bij starten, in een herstartlus blijft hangen of onbereikbaar is, van systemctl en journalctl tot configuratie, rechten, poorten en schijfruimte.
kind: troubleshooting
platform: Ubuntu Server 22.04/24.04 LTS; Debian 12; Rocky Linux / RHEL 9
version: systemd (systemctl, journalctl, systemd-analyze, ss)
difficulty: gemiddeld
tech: [Linux, systemd, systemctl, journalctl, ss]
tags: [diagnosepad, troubleshooting, service start niet, dienst start niet, failed, activating, auto-restart, systemctl, journalctl, exit-code, status=203/EXEC, status=1/FAILURE, poort bezet, address already in use, permission denied, selinux, apparmor, oom, configtest, nginx, apache2, sshd, mariadb]
wp: [B1-K1-W1, B1-K2-W2, B1-K3-W2]
related: [linux-systemctl-journalctl, linux-troubleshooting-logs, linux-systemd-unit-aanmaken, linux-diagnosepad-disk-full, linux-swap-geheugen-oom, linux-apparmor-selinux-basis]
rights: sudo/root aanbevolen voor volledige journalctl-logs, proces-PID's bij ss, configtests en herstarten van diensten
status: practice
errorcodes: [status=1/FAILURE, status=203/EXEC, status=217/USER, Address already in use, Permission denied, start-limit-hit]
source: systemctl(1) - freedesktop.org | https://www.freedesktop.org/software/systemd/man/latest/systemctl.html | official | niet live gecontroleerd (2026-12)
source: systemd.exec(5) - freedesktop.org | https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html | official | niet live gecontroleerd (2026-12)
---
## Doel

Gestructureerd achterhalen waarom een Linux-dienst onder `systemd` niet start, meteen crasht of niet bereikbaar is. In plaats van blind te herstarten werk je in vaste volgorde van de exacte status en logmelding naar de onderliggende oorzaak: configuratie, unit-definitie, rechten/MAC, poortconflicten of volle resources.

## Wanneer gebruik je dit?

- `systemctl start <service>` geeft `Job for <service> failed because the control process exited with error code`.
- `systemctl --failed` toont een of meer diensten in status `failed` na een serverherstart, pakketupdate of configuratiewijziging.
- Een web-, database- of SSH-dienst blijft hangen in `activating (auto-restart)` of is direct na het starten weer gestopt.

## Overzicht: veelvoorkomende systemd-foutstatussen

| Melding in `systemctl status` / `journalctl` | Meest waarschijnlijke oorzaak | Eerste stap |
|---|---|---|
| `status=1/FAILURE` | Applicatie zelf meldt een fout (vaak foute config, bezette poort of ontbrekend bestand) | Lees `journalctl -xeu <service>` en draai configtest |
| `status=200/CHDIR` | `WorkingDirectory=` bestaat niet of servicegebruiker heeft geen `x`-recht op bovenliggende map | Controleer pad en rechten met `namei -l` |
| `status=203/EXEC` | `ExecStart=`-pad onjuist, geen `+x`-recht, verkeerde shebang of Windows `CRLF`-regeleinden | Controleer `systemctl cat` en `ls -l` op het script/binary |
| `status=217/USER` | Gebruiker of groep in `User=` / `Group=` bestaat niet | Controleer met `id <gebruiker>` |
| `code=killed, status=9/KILL` / `oom-kill` | Proces beëindigd door OOM-killer (RAM of `MemoryMax=` op) | Controleer `dmesg -T` en `free -h` |
| `start-limit-hit` | Service crashte te vaak achter elkaar; systemd pauzeert herstarts | Eerst oorzaak oplossen, daarna `systemctl reset-failed` |
| `Loaded: masked` | Unit is expliciet geblokkeerd (symlink naar `/dev/null`) | Onderzoek waarom, gebruik zonodig `systemctl unmask` |

## Diagnosepad

Werk de stappen in volgorde af en volg het beslismoment na elke controle. Vervang `<service>` steeds door de echte dienstnaam (bijvoorbeeld `nginx` of `mariadb`).

1. **Controleer de unit-naam en actuele status**: draai `systemctl status <service> --no-pager` en `systemctl --failed`.
   - Melding `Unit ... could not be found`? -> Controleer de juiste dienstnaam met `systemctl list-unit-files '*naam*'` (let op distributieverschillen zoals `apache2` op Ubuntu/Debian versus `httpd` op Rocky/RHEL, en `ssh` versus `sshd`).
   - Status `Loaded: masked`? -> De dienst is bewust geblokkeerd. Controleer waarom (conflict met een vervangende dienst of hardening) voordat je `systemctl unmask <service>` gebruikt.
   - Status `active (running)` terwijl gebruikers een storing melden? -> De dienst draait wel; ga direct naar **stap 6** (poort, luisteradres en firewall).
   - Status `failed` of `activating (auto-restart)`? -> Ga naar **stap 2**.
2. **Lees de directe foutmeldingen in het journaal**: draai `journalctl -u <service> -b -n 60 --no-pager` en `journalctl -xeu <service>`.
   - Zie je een syntax- of configuratiefout van de applicatie? -> Ga naar **stap 3**.
   - Zie je `status=203/EXEC`, `status=200/CHDIR`, `status=217/USER` of `changed on disk`? -> Ga naar **stap 4**.
   - Zie je `Permission denied` of `Operation not permitted`? -> Ga naar **stap 5**.
   - Zie je `Address already in use` of `Cannot assign requested address`? -> Ga naar **stap 6**.
   - Zie je `No space left on device`, `Read-only file system` of `oom-kill` / `status=9/KILL`? -> Ga naar **stap 7**.
   - Staat er niets bruikbaars in `journalctl`? -> Controleer applicatiespecifieke logs onder `/var/log/` (bijvoorbeeld `/var/log/nginx/error.log` of `/var/log/mariadb/`) en ga naar **stap 8**.
3. **Valideer de applicatieconfiguratie**: voer de ingebouwde configuratietest van de dienst uit (zie de tabel hieronder, bijvoorbeeld `nginx -t` of `sshd -t`).
   - Geeft de test een bestand en regelnummer met een fout? -> Herstel die fout (of zet de back-up van het configuratiebestand terug), draai de test opnieuw tot hij `OK` geeft, en herstart de dienst.
   - Geeft de configuratietest geen fouten? -> Ga naar **stap 4** (unit-definitie) of **stap 5** (rechten).
4. **Inspecteer het unit-bestand en eventuele drop-ins**: draai `systemctl cat <service>` en `systemd-analyze verify <service>`.
   - Meldt `systemctl status` dat het unit-bestand op schijf is gewijzigd (`changed on disk`)? -> Voer `systemctl daemon-reload` uit en probeer opnieuw te starten.
   - Klopt het pad in `ExecStart=`, de werkmap in `WorkingDirectory=` of het account in `User=` niet, of bevat een script Windows-regeleinden (`file /pad/naar/script`)? -> Corrigeer dit, doe `systemctl daemon-reload` en herstart.
   - Is de unit-definitie geldig? -> Ga naar **stap 5**.
5. **Controleer bestandsrechten, eigenaar en MAC (AppArmor / SELinux)**:
   - Controleer het volledige pad naar configuratie, TLS-sleutels, datamap, socket/PID-map (`/run/...`) en logmap met `namei -l /pad/naar/bestand` (elke bovenliggende map heeft voor het serviceaccount minstens `x` nodig).
   - Controleer of AppArmor (Ubuntu/Debian) of SELinux (Rocky/RHEL) toegang blokkeert: kijk naar `aa-status` en `dmesg -T | grep -i apparmor`, of `getenforce` en `ausearch -m avc -ts recent`.
   - Rechten- of MAC-blokkade gevonden? -> Herstel eigenaar/permissies/ACL of de juiste SELinux-context/poortlabel (zet nooit zomaar `chmod 777` en schakel SELinux/AppArmor niet blijvend uit).
   - Geen rechtenprobleem? -> Ga naar **stap 6**.
6. **Controleer poortconflicten en netwerkafhankelijkheden**:
   - Draai `ss -tulpen | grep :<poort>` om te zien welk proces al op de poort luistert.
   - Luistert een andere dienst op dezelfde poort (bijvoorbeeld `apache2` op poort `80` terwijl je `nginx` wilt starten)? -> Stop en disable de conflicterende dienst of kies een andere poort.
   - Meldt de dienst `Cannot assign requested address`? -> Controleer met `ip -br a` of het ingestelde bind-IP op de server bestaat en of de unit `After=network-online.target` en `Wants=network-online.target` bevat.
   - Geen poort- of netwerkprobleem? -> Ga naar **stap 7**.
7. **Controleer schijfruimte, inodes, read-only mounts en geheugen**:
   - Draai `df -h` en `df -i`. Is `/` of `/var` voor 100% vol (blokken of inodes), dan kunnen PID-bestanden, sockets en logs niet worden geschreven (ga naar het diagnosepad voor een volle schijf).
   - Draai `mount | grep -E '\(ro[,\)]'` om te checken of een bestandssysteem na een schijffout op alleen-lezen staat.
   - Draai `free -h` en `dmesg -T | grep -iE 'oom|killed process'` bij plotseling afgebroken processen (`status=9/KILL`).
8. **Start handmatig op de voorgrond en reset eventuele start-limit**:
   - Blijft de oorzaak onduidelijk doordat de dienst stil afbreekt, start dan het exacte commando uit `ExecStart=` handmatig als het serviceaccount (bijvoorbeeld `sudo -u www-data ...`) om directe foutuitvoer op `stderr` te zien.
   - Stond de dienst op `start-limit-hit` nadat je het probleem hebt opgelost? Voer dan `systemctl reset-failed <service>` uit en start daarna opnieuw met `systemctl start <service>`.

## Triage-commando's

Snelle eerste inspectie (alleen lezen):

```bash safe admin
systemctl --failed --no-pager
systemctl status nginx.service --no-pager
journalctl -xeu nginx.service -n 50 --no-pager
systemctl cat nginx.service
```

Aanvullende systeemcontroles op poorten, paden, opslag en geheugen (alleen lezen):

```bash safe admin
ss -tulpen | grep -E ':80\b|:443\b'
namei -l /etc/nginx/nginx.conf
df -h && df -i
free -h
dmesg -T | grep -iE 'oom|killed process|apparmor|avc:  denied' | tail -n 20
```

Herstelcommando's nadat de oorzaak is verholpen (wijzigt iets):

```bash change admin
systemctl daemon-reload
systemctl reset-failed nginx.service
systemctl start nginx.service
```

### Veelgebruikte configuratietests per dienst

| Dienst | Configuratietest (alleen lezen) | Let op |
|---|---|---|
| Nginx | `nginx -t` | Controleert ook ge-include virtual hosts en TLS-paden |
| Apache | `apache2ctl configtest` (Ubuntu/Debian) of `httpd -t` (Rocky/RHEL) | Waarschuwt ook bij ontbrekende `ServerName` |
| OpenSSH | `sshd -t` | Altijd draaien vóór `systemctl reload sshd` zodat je jezelf niet buitensluit |
| Samba | `testparm -s` | Controleert `/etc/samba/smb.conf` op ongeldige parameters |
| BIND9 (DNS) | `named-checkconf` | Combineer met `named-checkzone` voor zonebestanden |

> [!VERIFIEER] De exacte commando's voor SELinux-analyse (`ausearch`, `sealert`) vereisen dat pakketten zoals `audit` of `setroubleshoot-server` zijn geïnstalleerd. Op Ubuntu/Debian gebruik je in plaats daarvan de AppArmor-tools (`aa-status`, `dmesg`).

## Voorbeeld en voorbeelduitvoer

Op webserver `srv-web01.contoso.local` (`10.10.20.12`) mislukt het starten van `nginx.service` na een nieuwe installatie. Stap 1 en 2 tonen direct de fout:

```text output
× nginx.service - A high performance web server and a reverse proxy server
     Loaded: loaded (/usr/lib/systemd/system/nginx.service; enabled; preset: enabled)
     Active: failed (Result: exit-code) since Tue 2026-12-01 10:22:04 CET; 18s ago
    Process: 3412 ExecStartPre=/usr/sbin/nginx -t -q -g daemon on; master_process on; (code=exited, status=0/SUCCESS)
    Process: 3413 ExecStart=/usr/sbin/nginx -g daemon on; master_process on; (code=exited, status=1/FAILURE)

Dec 01 10:22:04 srv-web01 nginx[3413]: nginx: [emerg] bind() to 0.0.0.0:80 failed (98: Address already in use)
Dec 01 10:22:04 srv-web01 nginx[3413]: nginx: [emerg] still could not bind()
Dec 01 10:22:04 srv-web01 systemd[1]: nginx.service: Control process exited, code=exited, status=1/FAILURE
Dec 01 10:22:04 srv-web01 systemd[1]: Failed to start nginx.service.
```

`ExecStartPre` (`nginx -t`) slaagde (`status=0/SUCCESS`), dus de configuratie zelf klopt. De melding `(98: Address already in use)` leidt naar stap 6 (`ss -tulpen | grep :80`):

```text output
tcp   LISTEN 0      511          0.0.0.0:80        0.0.0.0:*    users:(("apache2",pid=1194,fd=4)) ino:24810 sk:1c
```

`apache2` (PID `1194`) houdt poort `80` al bezet. Na het stoppen en uitschakelen van `apache2` (`systemctl disable --now apache2`) start `nginx.service` zonder problemen.

## Veelvoorkomende fouten

- **Blind herstarten zonder eerst de log te lezen**: na vijf snelle mislukte pogingen blokkeert systemd de dienst met `start-limit-hit` en overspoel je het logboek met dubbele foutregels.
- **`systemctl restart` uitvoeren zonder vooraf een configtest te draaien**: bij een typfout in `sshd_config` of `nginx.conf` gaat een werkende productiedienst onderuit; test altijd eerst met `sshd -t` of `nginx -t`.
- **Alleen naar `systemctl status` kijken**: dat commando knipt de uitvoer na circa 10 regels af, terwijl de echte hoofdoorzaak vaak enkele regels eerder in `journalctl -u <service> -b` staat.
- **Handmatig testen als `root` in een interactieve shell**: het script werkt dan soms wel omdat `root` alle rechten en een volledig `$PATH` heeft, terwijl de systemd-unit als beperkte gebruiker met sandboxing (`ProtectSystem=`, `PrivateTmp=`) draait.
- **Onveilige "snelle fixes" laten staan**: `chmod 777` toepassen of SELinux/AppArmor uitschakelen maskeert het echte rechtenprobleem en introduceert een groot beveiligingsrisico.

## Controle achteraf

```bash safe admin
systemctl status nginx.service --no-pager
systemctl is-active nginx.service
systemctl is-enabled nginx.service
systemctl --failed --no-pager
ss -tulpen | grep -E ':80\b|:443\b'
```

- De dienst staat op `active (running)` en is indien gewenst `enabled` voor automatisch starten na een herstart.
- `systemctl --failed` toont geen mislukte units meer.
- Het juiste proces luistert op de verwachte poort en een functionele test (zoals een HTTP-request of databasetest) slaagt.
- Leg oorzaak, toegepaste wijziging en verificatie vast in het ticket of wijzigingslogboek.
