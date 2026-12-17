---
id: lnx12-systemd-sandboxing-protectsystem
title: Systemd-services harden met ProtectSystem, PrivateTmp en NoNewPrivileges
category: linux
subcategory: Systemd & Services
description: Beperk de rechten en bestandssysteemtoegang van systemd-services met ingebouwde sandboxing-opties en controleer de score met systemd-analyze security.
kind: procedure
platform: Linux (Debian/Ubuntu/RHEL)
difficulty: gevorderd
tech: [Linux, systemd, Security]
tags: [systemd, hardening, sandboxing, protectsystem, privatetmp, nonewprivileges]
wp: [B1-K2-W2, P2-K1-W2]
related: [lnx12-systemd-dropin-override-edit, lnx12-systemd-slice-cpu-memory-limieten, lnx12-systemd-watchdog-automatisch-herstarten]
status: unverified
---

## Doel

Een gecompromitteerde service mag zo min mogelijk schade kunnen aanrichten op het onderliggende Linux-systeem. Met de sandboxing-opties van `systemd` beperk je per service welke mappen schrijfbaar zijn, welke kernel-interfaces zichtbaar zijn en of het proces nieuwe privileges kan verkrijgen.

## Huidige blootstelling meten

Voordat je wijzigingen aanbrengt, kun je per service de huidige security-exposure opvragen met `systemd-analyze security`. Een lagere score (richting `0.0 SAFE`) betekent een strenger afgeschermde service.

```bash safe
systemd-analyze security nginx.service
```

Voorbeelduitvoer (ingekort):

```output
NAME                                 DESCRIPTION                                                      EXPOSURE
✓ PrivateNetwork=                    Service has no access to the host's network
✗ PrivateTmp=                        Service has access to other software's temporary files                0.2
✗ ProtectHome=                       Service has full access to home directories                           0.2
✗ ProtectSystem=                     Service has full access to the OS file hierarchy                      0.5
✗ NoNewPrivileges=                   Service processes may acquire new privileges                          0.2

→ Overall exposure level for nginx.service: 9.2 UNSAFE 😨
```

## Belangrijkste hardening-opties

| Optie | Waarde | Effect |
|---|---|---|
| `NoNewPrivileges=` | `true` | Voorkomt dat het proces of kindprocessen extra rechten krijgen via `setuid`, `setgid` of file capabilities. |
| `PrivateTmp=` | `true` | Geeft de service een eigen, afgeschermde `/tmp` en `/var/tmp` in een aparte mount namespace. |
| `ProtectSystem=` | `strict` | Mount het hele bestandssysteem alleen-lezen, behalve `/dev`, `/proc` en `/sys`. Schrijftoegang geef je expliciet met `ReadWritePaths=`. |
| `ProtectHome=` | `true` | Maakt `/home`, `/root` en `/run/user` ontoegankelijk (leeg en onleesbaar) voor de service. |
| `PrivateDevices=` | `true` | Verbergt fysieke apparaten onder `/dev` en biedt alleen pseudo-devices zoals `/dev/null` en `/dev/urandom`. |
| `ProtectKernelTunables=` | `true` | Maakt kernelparameters onder `/proc/sys` en `/sys` alleen-lezen. |
| `ProtectKernelModules=` | `true` | Blokkeert het laden en ontladen van kernelmodules. |
| `ProtectControlGroups=` | `true` | Maakt de cgroup-hiërarchie onder `/sys/fs/cgroup` alleen-lezen. |
| `CapabilityBoundingSet=` | leeg of specifieke caps | Beperkt Linux capabilities tot alleen het strikt noodzakelijke (bijv. `CAP_NET_BIND_SERVICE`). |
| `RestrictAddressFamilies=` | `AF_INET AF_INET6 AF_UNIX` | Staat alleen opgegeven socket-families toe. |

## Hardening toepassen via een drop-in

Pas nooit het originele unit-bestand in `/usr/lib/systemd/system/` aan, maar gebruik een drop-in via `systemctl edit`.

```bash change admin
sudo systemctl edit mijn-webapp.service
```

Voeg het volgende blok toe in de editor en sla op:

```ini
[Service]
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
PrivateDevices=true
ProtectKernelTunables=true
ProtectKernelModules=true
ProtectControlGroups=true
RestrictSUIDSGID=true
LockPersonality=true
RestrictAddressFamilies=AF_INET AF_INET6 AF_UNIX
CapabilityBoundingSet=
ReadWritePaths=/var/lib/mijn-webapp /var/log/mijn-webapp
```

> [!LET OP] Als je `ProtectSystem=strict` gebruikt, faalt elke schrijfactie buiten `/dev`, `/proc` en `/sys` tenzij het pad expliciet in `ReadWritePaths=` staat of via `StateDirectory=` / `LogsDirectory=` door systemd wordt beheerd.

Herstart de service nadat je de drop-in hebt opgeslagen:

```bash change admin
sudo systemctl restart mijn-webapp.service
```

## Controleren en testen

Controleer eerst of de service foutloos draait en bekijk daarna de nieuwe exposure-score:

```bash safe
systemctl status mijn-webapp.service --no-pager
systemd-analyze security mijn-webapp.service | tail -n 5
```

Controleer bij problemen de logs om te zien welk pad of welke capability werd geweigerd:

```bash safe
journalctl -u mijn-webapp.service -n 50 --no-pager
```

## Veelgemaakte fouten

- **`ReadWritePaths=` vergeten bij `ProtectSystem=strict`**: De service crasht direct met `Read-only file system` wanneer deze een PID-bestand, socket, cache of logbestand probeert te schrijven.
- **PID-bestand of socket onder `/run`**: Gebruik `RuntimeDirectory=mijn-webapp` in plaats van handmatig `/run` schrijfbaar te maken. Systemd maakt `/run/mijn-webapp` dan automatisch aan met de juiste eigenaar.
- **Poort onder 1024 binden zonder capability**: Als een niet-root service op poort 80 of 443 moet luisteren, laat `CapabilityBoundingSet=` dan niet volledig leeg, maar geef `AmbientCapabilities=CAP_NET_BIND_SERVICE` en `CapabilityBoundingSet=CAP_NET_BIND_SERVICE` mee.
- **Hardening zonder testomgeving aanzetten**: Test nieuwe opties altijd eerst op een acceptatieserver of voer ze stapsgewijs in.

---
id: lnx12-systemd-socket-activation-config
title: Systemd socket activation configureren voor on-demand services
category: linux
subcategory: Systemd & Services
description: Laat systemd zelf op een TCP-poort of Unix-socket luisteren en start de achterliggende service pas zodra de eerste verbinding binnenkomt.
kind: procedure
platform: Linux (Debian/Ubuntu/RHEL)
difficulty: gevorderd
tech: [Linux, systemd, Netwerk]
tags: [systemd, socket-activation, socket, on-demand, services]
wp: [B1-K1-W2, B1-K2-W1]
related: [lnx12-systemd-path-units-bestandswatch, lnx12-systemd-dropin-override-edit, lnx12-systemd-analyze-blame-critical-chain]
status: unverified
---

## Doel

Met *socket activation* opent `systemd` bij het opstarten alleen de luisterende TCP-poort of Unix-socket, terwijl de eigenlijke applicatie nog niet draait. Pas bij de eerste binnenkomende verbinding start `systemd` de bijbehorende service en geeft de open socket direct door. Dit bespaart geheugen en verkort de opstarttijd van de server.

## Hoe socket activation werkt

Een socket-activated configuratie bestaat uit twee gekoppelde unit-bestanden met dezelfde basisnaam:

1. **`naam.socket`**: definieert waarop `systemd` luistert (`ListenStream`, `ListenDatagram`, enz.).
2. **`naam.service`** (of **`naam@.service`** bij `Accept=yes`): de service die gestart wordt zodra verkeer binnenkomt.

Er zijn twee modi:
- **`Accept=no` (standaard)**: één service-instantie neemt de luisterende socket over en handelt alle verbindingen af. De applicatie moet systemd socket activation ondersteunen (`sd_listen_fds`).
- **`Accept=yes`**: `systemd` accepteert elke verbinding en start per verbinding een aparte instantie van `naam@.service` met `StandardInput=socket` (vergelijkbaar met het oude `inetd`). Dit werkt ook met simpele scripts zonder systemd-integratie.

## Praktijkvoorbeeld: on-demand service met Accept=yes

Maak eerst het socket-unitbestand `/etc/systemd/system/status-echo.socket` aan:

```ini
[Unit]
Description=On-demand status socket op poort 9090

[Socket]
ListenStream=127.0.0.1:9090
Accept=yes
MaxConnections=16

[Install]
WantedBy=sockets.target
```

Maak vervolgens de bijbehorende template-service `/etc/systemd/system/status-echo@.service` aan:

```ini
[Unit]
Description=Status echo verbinding (%i)

[Service]
Type=simple
ExecStart=/usr/bin/env bash -c 'echo "Host: $(hostname) | Tijd: $(date -Is)"'
StandardInput=socket
StandardOutput=socket
StandardError=journal
DynamicUser=yes
```

> [!INFO] Bij `Accept=no` heet de service `status-echo.service` (zonder `@`) en staat `StandardInput=socket` er doorgaans niet in, omdat de daemon de file descriptors rechtstreeks via de systemd-API ontvangt.

## Activeren en testen

Herlaad `systemd` en schakel alleen de `.socket`-unit in (niet de `.service`-unit):

```bash change admin
sudo systemctl daemon-reload
sudo systemctl enable --now status-echo.socket
```

Controleer of `systemd` luistert op poort 9090:

```bash safe
systemctl list-sockets status-echo.socket
ss -tlnp | grep 9090
```

Voorbeelduitvoer van `systemctl list-sockets`:

```output
LISTEN         UNIT               ACTIVATES
127.0.0.1:9090 status-echo.socket status-echo@.service

1 sockets listed.
```

Test de socket met `nc` (netcat) of `curl`:

```bash safe
nc 127.0.0.1 9090
```

Verwachte uitvoer:

```output
Host: web01 | Tijd: 2026-03-10T14:22:05+01:00
```

Controleer daarna de logs van de geactiveerde instanties:

```bash safe
journalctl -u 'status-echo@*' -n 20 --no-pager
```

## Veelgemaakte fouten

- **De `.service`-unit ook inschakelen met `systemctl enable`**: Dan start de service alsnog direct bij boot en is het on-demand voordeel verdwenen, of ontstaat er een poortconflict (`Address already in use`).
- **`Accept=yes` combineren met `naam.service` zonder `@`**: Bij `Accept=yes` verwacht `systemd` verplicht een template-unit (`naam@.service`).
- **Vergeten de firewall te openen bij externe binding**: Als je `ListenStream=0.0.0.0:9090` gebruikt in plaats van `127.0.0.1:9090`, moet de poort ook in `ufw` of `firewalld` worden toegestaan.

---
id: lnx12-systemd-path-units-bestandswatch
title: Automatisch taken starten bij bestandswijzigingen met systemd path units
category: linux
subcategory: Systemd & Services
description: Gebruik systemd .path-units om op basis van inotify automatisch een service of script te starten zodra een bestand of map wijzigt.
kind: procedure
platform: Linux (Debian/Ubuntu/RHEL)
difficulty: gemiddeld
tech: [Linux, systemd, Automatisering]
tags: [systemd, path-unit, inotify, bestandswatch, automatisering]
wp: [B1-K2-W1, P2-K1-W1]
related: [lnx12-systemd-socket-activation-config, lnx12-systemd-tmpfiles-d-opruimen, lnx12-systemd-user-services-linger]
status: unverified
---

## Doel

Met een `systemd.path`-unit bewaakt `systemd` (via de Linux-kernel `inotify`-interface) een bestand of map. Zodra een voorwaarde wordt geraakt — bijvoorbeeld een nieuw bestand in een drop-map of een gewijzigde configuratie — start `systemd` automatisch een gekoppelde `.service`-unit. Zo hoef je geen polling-cronjob te draaien.

## Beschikbare path-condities

| Optie | Wanneer triggert de unit? |
|---|---|
| `PathExists=` | Zodra het opgegeven bestand of de map bestaat. |
| `PathExistsGlob=` | Zodra minstens één bestand overeenkomt met een glob-patroon (bijv. `/var/spool/invoer/*.csv`). |
| `PathChanged=` | Zodra het bestand of de map is gewijzigd en gesloten (na `close()` van een schrijfactie). |
| `PathModified=` | Bij elke schrijfactie op het bestand (ook nog tijdens het schrijven). |
| `DirectoryNotEmpty=` | Zodra de opgegeven map niet meer leeg is. |

> [!TIP] Gebruik `PathChanged=` in plaats van `PathModified=` als een proces een groot bestand wegschrijft. `PathChanged=` wacht tot de file descriptor wordt gesloten, zodat je script geen half geschreven bestand verwerkt.

## Praktijkvoorbeeld: nieuwe bestanden automatisch verwerken

In dit voorbeeld verwerkt een script elk nieuw `.csv`-bestand dat in `/var/spool/invoer` belandt en verplaatst het daarna naar `/var/spool/verwerkt`.

Maak eerst de mappen en het verwerkingsscript `/usr/local/bin/verwerk-invoer.sh` aan:

```bash change admin
sudo mkdir -p /var/spool/invoer /var/spool/verwerkt
```

Inhoud van `/usr/local/bin/verwerk-invoer.sh`:

```bash
#!/usr/bin/env bash
set -euo pipefail

shopt -s nullglob
for bestand in /var/spool/invoer/*.csv; do
  echo "Verwerken van: $bestand"
  mv -- "$bestand" /var/spool/verwerkt/
done
```

Maak het script uitvoerbaar:

```bash change admin
sudo chmod 0750 /usr/local/bin/verwerk-invoer.sh
```

Maak nu de path-unit `/etc/systemd/system/invoer-verwerker.path` aan:

```ini
[Unit]
Description=Bewaak /var/spool/invoer op nieuwe CSV-bestanden

[Path]
PathExistsGlob=/var/spool/invoer/*.csv
MakeDirectory=yes
DirectoryMode=0755

[Install]
WantedBy=multi-user.target
```

Maak de gekoppelde service `/etc/systemd/system/invoer-verwerker.service` aan (dezelfde basisnaam, of expliciet gekoppeld via `Unit=` in `[Path]`):

```ini
[Unit]
Description=Verwerk binnengekomen CSV-bestanden

[Service]
Type=oneshot
ExecStart=/usr/local/bin/verwerk-invoer.sh
```

## Activeren en testen

Herlaad `systemd` en activeer de `.path`-unit:

```bash change admin
sudo systemctl daemon-reload
sudo systemctl enable --now invoer-verwerker.path
```

Controleer of de path-unit actief luistert:

```bash safe
systemctl list-units --type=path
```

Test de werking door een bestand aan te maken en direct de logs te bekijken:

```bash change admin
sudo touch /var/spool/invoer/test.csv
journalctl -u invoer-verwerker.service -n 10 --no-pager
ls -la /var/spool/invoer /var/spool/verwerkt
```

## Veelgemaakte fouten

- **Oneindige lus bij `DirectoryNotEmpty=` of `PathExistsGlob=`**: Als de service het triggerende bestand niet verwijdert of verplaatst, blijft de conditie waar en blijft `systemd` de service herhaaldelijk starten tot de startlimiet is bereikt.
- **Netwerkshares (NFS/SMB) bewaken**: `inotify` werkt alleen betrouwbaar op lokale bestandssystemen. Wijzigingen die op een andere host op een NFS- of CIFS-mount plaatsvinden worden door de lokale kernel niet als `inotify`-events gezien.
- **Vergeten `Type=oneshot` te zetten**: Voor een kortlopend script is `Type=oneshot` het duidelijkst, zodat `systemd` pas weer triggert nadat de huidige run is afgerond.

---
id: lnx12-systemd-slice-cpu-memory-limieten
title: CPU- en geheugenlimieten afdwingen per service met systemd slices
category: linux
subcategory: Systemd & Services
description: Beperk CPU-tijd, RAM-gebruik en maximaal aantal processen van services of applicatiegroepen met cgroups v2 via systemd slices en resource controls.
kind: procedure
platform: Linux (Debian/Ubuntu/RHEL)
difficulty: gevorderd
tech: [Linux, systemd, cgroups]
tags: [systemd, slice, cgroups, cpuquota, memorymax, performance]
wp: [B1-K2-W1, B1-K2-W2]
related: [lnx12-systemd-sandboxing-protectsystem, lnx12-systemd-dropin-override-edit, lnx12-systemd-watchdog-automatisch-herstarten]
status: unverified
---

## Doel

Een enkele ontspoorde applicatie kan op een gedeelde Linux-server al het geheugen of alle CPU-cores opeisen en daarmee kritieke systeemservices platleggen. Met `systemd` resource control (onder water gebaseerd op Linux `cgroups`) leg je per service of per groep services (`.slice`) harde en zachte limieten op.

## Belangrijkste resource-opties

| Optie | Werking | Voorbeeld |
|---|---|---|
| `CPUQuota=` | Maximaal CPU-percentage. `100%` staat gelijk aan één volledige CPU-core; `200%` aan twee cores. | `CPUQuota=150%` |
| `CPUWeight=` | Relatief aandeel CPU bij drukte (1 t/m 10000, standaard `100`). | `CPUWeight=50` |
| `MemoryHigh=` | Zachte geheugenlimiet. Boven deze grens remt de kernel het proces af en probeert geheugen vrij te maken. | `MemoryHigh=1G` |
| `MemoryMax=` | Harde geheugenlimiet. Bij overschrijding grijpt de OOM-killer in binnen deze cgroup. | `MemoryMax=1536M` |
| `TasksMax=` | Maximaal aantal processen en threads binnen de unit of slice. | `TasksMax=256` |

## Methode 1: limieten op één service zetten

Met `systemctl set-property` pas je limieten direct toe zonder de service te hoeven herstarten. De instelling wordt automatisch opgeslagen als drop-in onder `/etc/systemd/system/<service>.d/`.

```bash change admin
sudo systemctl set-property rapportage.service CPUQuota=100% MemoryHigh=512M MemoryMax=768M TasksMax=128
```

> [!TIP] Wil je een limiet alleen tijdelijk testen tot de volgende herstart? Voeg dan `--runtime` toe: `sudo systemctl set-property --runtime rapportage.service CPUQuota=50%`.

## Methode 2: meerdere services groeperen in een custom slice

Als je een gezamenlijk budget wilt afdwingen voor bijvoorbeeld drie worker-services samen, maak je een eigen `.slice`-unit aan, zoals `/etc/systemd/system/app-workers.slice`:

```ini
[Unit]
Description=Gezamenlijke resource-limieten voor applicatieworkers
Before=slices.target

[Slice]
CPUQuota=200%
MemoryHigh=2G
MemoryMax=2560M
TasksMax=512
```

Koppel elke worker-service aan deze slice via een drop-in (`sudo systemctl edit worker1.service`):

```ini
[Service]
Slice=app-workers.slice
```

Herlaad `systemd` en herstart de gekoppelde services:

```bash change admin
sudo systemctl daemon-reload
sudo systemctl restart worker1.service
```

## Controleren en monitoren

Bekijk de actieve cgroup-hiërarchie en het actuele verbruik:

```bash safe
systemd-cgls
systemd-cgtop -n 1 --batch
```

Controleer de exact toegepaste limieten en het huidige geheugengebruik van een service of slice:

```bash safe
systemctl show app-workers.slice -p CPUQuotaPerSecUSec -p MemoryHigh -p MemoryMax -p MemoryCurrent
```

Voorbeelduitvoer:

```output
CPUQuotaPerSecUSec=2s
MemoryCurrent=314572800
MemoryHigh=2147483648
MemoryMax=2684354560
```

## Veelgemaakte fouten

- **Alleen `MemoryMax=` instellen zonder `MemoryHigh=`**: Zonder `MemoryHigh=` wordt de applicatie niet eerst afgeremd en schiet de OOM-killer het proces abrupt dood zodra `MemoryMax=` wordt geraakt.
- **`CPUQuota=50%` verkeerd interpreteren op een 8-core server**: `50%` betekent een halve CPU-core, niet 50% van alle 8 cores (dat zou `400%` zijn).
- **Koppelteken `-` in de slicenaam**: In `systemd` staat een `-` in een slicenaam voor een sub-slice (zoals `app-workers.slice` onder `app.slice`). Dat is geldig, maar wees je bewust van de hiërarchie die daardoor ontstaat.

---
id: lnx12-systemd-dropin-override-edit
title: Systemd unit-bestanden veilig aanpassen met systemctl edit drop-ins
category: linux
subcategory: Systemd & Services
description: Pas systemd-services aan met drop-in configuraties in /etc/systemd/system/ zodat pakketupdates je wijzigingen nooit overschrijven.
kind: procedure
platform: Linux (Debian/Ubuntu/RHEL)
difficulty: beginner
tech: [Linux, systemd]
tags: [systemd, drop-in, override, systemctl-edit, configuratie]
wp: [B1-K1-W2, B1-K2-W1]
related: [lnx12-systemd-sandboxing-protectsystem, lnx12-systemd-slice-cpu-memory-limieten, lnx12-systemd-watchdog-automatisch-herstarten]
status: unverified
---

## Doel

Pakketbeheerders (`apt`, `dnf`) plaatsen standaard unit-bestanden in `/usr/lib/systemd/system/` (of `/lib/systemd/system/`). Als je die bestanden direct bewerkt, worden je aanpassingen bij de eerstvolgende pakketupdate zonder waarschuwing overschreven. Met drop-in overrides via `systemctl edit` bewaar je alleen je eigen wijzigingen op een update-veilige plek.

## Prioriteitsvolgorde van unit-locaties

`systemd` laadt unit-bestanden in vaste volgorde van hoog naar laag:

1. `/etc/systemd/system/` — lokale beheerdersconfiguratie (hoogste prioriteit, overleeft updates).
2. `/run/systemd/system/` — runtime-units (verdwijnen na een reboot).
3. `/usr/lib/systemd/system/` — standaardpakketten van de distributie (laagste prioriteit).

Drop-ins staan in een submap met `.d`, bijvoorbeeld `/etc/systemd/system/nginx.service.d/override.conf`, en worden bovenop het originele unit-bestand samengevoegd.

## Een drop-in aanmaken met systemctl edit

Open een drop-in voor een bestaande service:

```bash change admin
sudo systemctl edit nginx.service
```

`systemctl edit` opent de editor (standaard `nano` of `vi`), maakt de map `/etc/systemd/system/nginx.service.d/` automatisch aan en voert na het opslaan zelf een `systemctl daemon-reload` uit.

Voorbeeld van een drop-in om het aantal open bestanden en de herstartoptie aan te passen:

```ini
[Service]
LimitNOFILE=65536
Restart=on-failure
RestartSec=5s
```

## Lijst-opties zoals ExecStart veilig vervangen

Sommige opties (zoals `ExecStart=`, `ExecStartPre=` of `EnvironmentFile=`) zijn accumulatief: als je alleen een nieuwe `ExecStart=` toevoegt, probeert `systemd` beide commando's te gebruiken en weigert een `Type=simple`-service te laden. Maak de optie daarom eerst expliciet leeg:

```ini
[Service]
ExecStart=
ExecStart=/usr/sbin/nginx -g "daemon off;" -c /etc/nginx/custom.conf
```

> [!LET OP] De lege regel `ExecStart=` is geen typefout. Zonder die regel meldt `systemd` de fout `Service has more than one ExecStart= setting, which is only allowed for Type=oneshot services`.

## Wijzigingen controleren en toepassen

Herstart de service zodat de nieuwe instellingen actief worden:

```bash change admin
sudo systemctl restart nginx.service
```

Controleer de volledig samengevoegde configuratie (inclusief het origineel en alle drop-ins):

```bash safe
systemctl cat nginx.service
```

Bekijk in één overzicht alle aangepaste en uitgebreide units op de hele server:

```bash safe
systemd-delta --type=extended,overridden
```

## Terugdraaien naar standaard

Wil je alle lokale overrides en drop-ins voor een service volledig verwijderen en terugkeren naar de pakketstandaard?

```bash change admin
sudo systemctl revert nginx.service
sudo systemctl restart nginx.service
```

## Veelgemaakte fouten

- **Vergeten de service te herstarten na `systemctl edit`**: `systemctl edit` voert wel `daemon-reload` uit, maar herstart de draaiende service niet automatisch.
- **Gebruik van `systemctl edit --full` waar een drop-in volstaat**: `--full` kopieert het volledige unit-bestand naar `/etc/systemd/system/`. Daardoor krijg je toekomstige security- of bugfixes uit het pakketbestand niet meer automatisch mee.
- **Handmatig een `.conf`-bestand aanmaken zonder `daemon-reload`**: Als je een drop-in handmatig met `vim` of `nano` aanmaakt in `/etc/systemd/system/<unit>.d/`, moet je altijd zelf `sudo systemctl daemon-reload` draaien.

---
id: lnx12-systemd-tmpfiles-d-opruimen
title: Tijdelijke bestanden en mappen automatisch beheren met systemd-tmpfiles
category: linux
subcategory: Systemd & Services
description: Maak runtime-mappen automatisch aan bij boot en ruim oude cache- of tijdelijke bestanden periodiek op met /etc/tmpfiles.d/.
kind: procedure
platform: Linux (Debian/Ubuntu/RHEL)
difficulty: gemiddeld
tech: [Linux, systemd, Onderhoud]
tags: [systemd, tmpfiles, opschonen, tmp, var-cache]
wp: [B1-K2-W1, P2-K1-W1]
related: [lnx12-systemd-path-units-bestandswatch, lnx12-systemd-journald-persistent-retentie, lnx12-systemd-sandboxing-protectsystem]
status: unverified
---

## Doel

Mappen onder `/run` staan op een vluchtig `tmpfs`-bestandssysteem en verdwijnen bij elke herstart. Daarnaast groeien tijdelijke mappen zoals `/tmp` of applicatiecaches onbeperkt als ze niet periodiek worden opgeschoond. Met `systemd-tmpfiles` regel je zowel het aanmaken van mappen met vaste rechten als het automatisch verwijderen van verouderde bestanden op basis van leeftijd.

## Configuratieformaat van tmpfiles.d

Eigen regels plaats je in `/etc/tmpfiles.d/<naam>.conf` (deze overschrijven eventuele gelijknamige bestanden in `/usr/lib/tmpfiles.d/`). Elke regel heeft vaste kolommen:

```text
Type  Pad                  Rechten  Eigenaar  Groep     Leeftijd  Argument
```

Veelgebruikte types:

| Type | Betekenis |
|---|---|
| `d` | Maakt een map aan als deze niet bestaat en past rechten/eigenaar toe. Ruimt oude bestanden op als `Leeftijd` is ingevuld. |
| `D` | Zelfde als `d`, maar **wist de volledige inhoud** van de map wanneer `systemd-tmpfiles --remove` draait (o.a. bij boot). |
| `e` | Past rechten/leeftijd toe op een bestaande map zonder deze zelf aan te maken. |
| `f` | Maakt een bestand aan als het niet bestaat (optioneel met inhoud uit `Argument`). |
| `L` | Maakt een symbolische link aan naar `Argument`. |
| `r` / `R` | Verwijdert een bestand of lege map (`r`) of recursief een hele map (`R`) bij `--remove`. |

> [!WAARSCHUWING] Wees voorzichtig met hoofdletter `D` en `R`. Een verkeerd pad met `D` wist bij de eerstvolgende boot de volledige inhoud van die map. Gebruik kleine letter `d` voor normale opschoning op basis van leeftijd.

## Praktijkvoorbeeld

Maak `/etc/tmpfiles.d/mijnapp.conf` aan om:
1. `/run/mijnapp` bij elke boot aan te maken voor gebruiker `mijnapp`.
2. Bestanden in `/var/cache/mijnapp` ouder dan 14 dagen automatisch op te ruimen.

```conf
#Type Path                Mode User    Group   Age Argument
d     /run/mijnapp        0750 mijnapp mijnapp -   -
d     /var/cache/mijnapp  0750 mijnapp mijnapp 14d -
```

## Handmatig toepassen en controleren

Pas de aanmaakregels direct toe (zonder te hoeven herstarten):

```bash change admin
sudo systemd-tmpfiles --create /etc/tmpfiles.d/mijnapp.conf
```

Voer direct een opschoonronde uit op basis van de ingestelde leeftijd:

```bash change admin
sudo systemd-tmpfiles --clean /etc/tmpfiles.d/mijnapp.conf
```

Controleer of de dagelijkse opschoon-timer van `systemd` actief is:

```bash safe
systemctl status systemd-tmpfiles-clean.timer --no-pager
systemctl list-timers systemd-tmpfiles-clean.timer
```

Controleer de aangemaakte mappen en rechten:

```bash safe
ls -ld /run/mijnapp /var/cache/mijnapp
```

## Veelgemaakte fouten

- **Niet-bestaande gebruiker of groep opgeven**: Als gebruiker `mijnapp` niet bestaat, geeft `systemd-tmpfiles --create` een foutmelding en wordt de regel overgeslagen.
- **Verwachten dat `14d` direct na aanmaken bestanden wist**: `systemd-tmpfiles --clean` kijkt naar de combinatie van `atime`, `mtime` en `ctime` (de meest recente van die drie moet ouder zijn dan de opgegeven leeftijd).
- **Vergeten dat de timer maar eens per dag draait**: `systemd-tmpfiles-clean.timer` draait standaard 15 minuten na boot en daarna elke 24 uur. Voor directe controle gebruik je `systemd-tmpfiles --clean`.

---
id: lnx12-systemd-analyze-blame-critical-chain
title: Opstarttijd van Linux analyseren met systemd-analyze blame en critical-chain
category: linux
subcategory: Systemd & Services
description: Opsporen waarom een Linux-server traag opstart met systemd-analyze time, blame, critical-chain en een visuele SVG-tijdlijn.
kind: troubleshooting
platform: Linux (Debian/Ubuntu/RHEL)
difficulty: gemiddeld
tech: [Linux, systemd, Troubleshooting]
tags: [systemd, systemd-analyze, boot, performance, troubleshooting]
wp: [B1-K2-W1, B1-K2-W2]
related: [lnx12-systemd-socket-activation-config, lnx12-systemd-journald-persistent-retentie, lnx12-systemd-dropin-override-edit]
status: unverified
---

## Doel

Wanneer een Linux-server of VM onverwacht lang nodig heeft om op te starten, geeft `systemd-analyze` direct inzicht in welke fase (kernel, initrd of userspace) en welke specifieke service de vertraging veroorzaakt.

## Stap 1: totale opstarttijd opdelen

Vraag eerst het totaaloverzicht op met `systemd-analyze time`:

```bash safe
systemd-analyze time
```

Voorbeelduitvoer:

```output
Startup finished in 2.418s (kernel) + 4.102s (initrd) + 34.890s (userspace) = 41.410s
graphical.target reached after 34.865s in userspace.
```

In dit voorbeeld zit de vertraging duidelijk in `userspace` (34,8 seconden).

## Stap 2: traagste units bekijken met blame

Toon de services gesorteerd van langzaam naar snel:

```bash safe
systemd-analyze blame | head -n 15
```

Voorbeelduitvoer:

```output
28.412s systemd-networkd-wait-online.service
 3.120s cloud-init.service
 1.485s snapd.service
 0.842s mariadb.service
```

> [!INFO] De tijden in `systemd-analyze blame` mogen **niet** bij elkaar worden opgeteld. Systemd start veel services parallel; een trage service die op de achtergrond start hoeft het opstarten niet per se te blokkeren.

## Stap 3: het echte kritieke pad bepalen met critical-chain

Gebruik `critical-chain` om te zien welke keten van afhankelijke units de uiteindelijke boottijd echt heeft vertraagd. De rode waarde met `+` geeft de tijd aan die een unit zelf nodig had; de waarde achter `@` is het tijdstip waarop de unit startte.

```bash safe
systemd-analyze critical-chain
```

Voorbeelduitvoer:

```output
multi-user.target @34.865s
└─mariadb.service @34.010s +842ms
  └─network-online.target @33.998s
    └─systemd-networkd-wait-online.service @5.586s +28.412s
      └─systemd-networkd.service @5.210s +370ms
```

Je kunt ook de keten voor één specifieke service opvragen:

```bash safe
systemd-analyze critical-chain mariadb.service
```

## Stap 4: visuele tijdlijn genereren

Voor complexe opstartproblemen kun je een SVG-grafiek exporteren waarin parallelle en blokkerende services naast elkaar zichtbaar zijn:

```bash change
systemd-analyze plot > /tmp/boot-tijdlijn.svg
```

## Veelvoorkomende oorzaken en oplossingen

- **`systemd-networkd-wait-online.service` of `NetworkManager-wait-online.service`**: Wacht op een ongebruikte netwerkinterface zonder kabel of DHCP. Markeer ongebruikte interfaces in Netplan met `optional: true`, of geef `--any` mee via een drop-in zodat de service doorgaat zodra één interface online is.
- **Trage of onbereikbare mounts in `/etc/fstab`**: Een NFS- of SMB-share die niet bereikbaar is kan 90 seconden blokkeren. Voeg `_netdev,nofail,x-systemd.automount` toe aan de mount-opties in `/etc/fstab`.
- **Verkeerde UUID voor swap of partitie**: Veroorzaakt vaak een pauze van 90 seconden (`a start job is running for dev-disk-by...`). Controleer met `blkid` of alle UUID's in `/etc/fstab` nog kloppen.

## Veelgemaakte fouten

- **Blindelings de bovenste regel uit `blame` uitschakelen**: Controleer eerst met `critical-chain` of die unit echt op het kritieke pad ligt en of andere services ervan afhankelijk zijn.
- **`systemd-analyze` draaien terwijl de boot nog bezig is**: Dan geeft het commando de melding `Bootup is not yet finished`. Wacht tot het systeem volledig is opgestart of bekijk `systemctl list-jobs` om te zien welke job nog hangt.

---
id: lnx12-systemd-journald-persistent-retentie
title: Journald persistent opslaan, grootte beperken en opschonen
category: linux
subcategory: Systemd & Services
description: Configureer systemd-journald voor persistente opslag over reboots heen, stel maximale schijfruimte en retentie in en ruim oude logs veilig op.
kind: procedure
platform: Linux (Debian/Ubuntu/RHEL)
difficulty: gemiddeld
tech: [Linux, systemd, Logging]
tags: [systemd, journald, journalctl, logging, retentie, schijfruimte]
wp: [B1-K2-W1, B1-K2-W2]
related: [lnx12-systemd-tmpfiles-d-opruimen, lnx12-systemd-analyze-blame-critical-chain, lnx12-systemd-watchdog-automatisch-herstarten]
status: unverified
---

## Doel

Op sommige Linux-installaties bewaart `systemd-journald` logs standaard alleen in het werkgeheugen (`/run/log/journal`), waardoor logregels na een herstart verloren gaan. Omgekeerd kan een persistente journal op een drukke server ongemerkt gigabytes aan schijfruimte innemen. Met een drop-in configuratie leg je zowel persistentie als harde limieten vast.

## Huidige opslag en schijfgebruik controleren

Controleer eerst hoeveel ruimte de journal nu inneemt en of er al persistente opslag actief is:

```bash safe
journalctl --disk-usage
ls -ld /var/log/journal /run/log/journal 2>/dev/null
```

Voorbeelduitvoer:

```output
Archived and active journals take up 1.4G in the file system.
```

## Persistentie en retentie configureren via drop-in

Bewerk bij voorkeur niet `/etc/systemd/journald.conf` direct, maar maak een drop-in bestand aan in `/etc/systemd/journald.conf.d/`:

```bash change admin
sudo mkdir -p /etc/systemd/journald.conf.d
```

Maak `/etc/systemd/journald.conf.d/10-retentie.conf` aan:

```ini
[Journal]
Storage=persistent
Compress=yes
SystemMaxUse=1G
SystemKeepFree=2G
SystemMaxFileSize=128M
MaxRetentionSec=30day
```

Betekenis van de belangrijkste opties:
- **`Storage=persistent`**: Slaat logs op in `/var/log/journal` en maakt die map automatisch aan als deze nog niet bestaat.
- **`SystemMaxUse=1G`**: Maximale totale schijfruimte voor alle journalbestanden samen.
- **`SystemKeepFree=2G`**: Zorgt dat er altijd minstens 2 GB vrije ruimte op het bestandssysteem overblijft.
- **`SystemMaxFileSize=128M`**: Maximale grootte per individueel journalbestand voor snellere rotatie.
- **`MaxRetentionSec=30day`**: Verwijdert gearchiveerde logs ouder dan 30 dagen.

Herstart `systemd-journald` en schrijf eventuele logs uit `/run/log/journal` direct weg naar schijf:

```bash change admin
sudo systemctl restart systemd-journald
sudo journalctl --flush
```

## Direct handmatig opschonen (vacuum)

Wanneer `/var` bijna vol is, kun je direct ruimte vrijmaken. Roteer eerst het actieve journalbestand zodat ook recente gearchiveerde data kan worden opgeschoond:

```bash change admin
sudo journalctl --rotate
sudo journalctl --vacuum-size=500M
```

Je kunt ook opschonen op basis van leeftijd:

```bash change admin
sudo journalctl --vacuum-time=14d
```

## Controleren van boots en integriteit

Controleer of meerdere boots zichtbaar blijven en of de journalbestanden niet beschadigd zijn:

```bash safe
journalctl --list-boots
journalctl --disk-usage
sudo journalctl --verify
```

## Veelgemaakte fouten

- **Bestanden in `/var/log/journal/` handmatig verwijderen met `rm`**: Verwijder journalbestanden altijd via `journalctl --vacuum-*`, anders raken indexen of open file descriptors in de war.
- **`--vacuum-size` draaien zonder `--rotate`**: `journalctl` verwijdert alleen gearchiveerde bestanden, nooit het momenteel actieve journalbestand.
- **Alleen `Storage=auto` laten staan zonder `/var/log/journal` aan te maken**: Bij `Storage=auto` schrijft `journald` alleen persistent als `/var/log/journal` al bestaat. Met `Storage=persistent` wordt de map gegarandeerd aangemaakt.

---
id: lnx12-systemd-user-services-linger
title: Gebruikersservices draaien en actief houden na uitloggen met loginctl enable-linger
category: linux
subcategory: Systemd & Services
description: Beheer eigen systemd-services zonder rootrechten via systemctl --user en zorg met loginctl enable-linger dat ze bij boot starten en na uitloggen blijven draaien.
kind: procedure
platform: Linux (Debian/Ubuntu/RHEL)
difficulty: gemiddeld
tech: [Linux, systemd, Gebruikersbeheer]
tags: [systemd, user-service, linger, loginctl, rootless]
wp: [B1-K1-W2, B1-K2-W1]
related: [lnx12-systemd-path-units-bestandswatch, lnx12-systemd-dropin-override-edit, lnx12-systemd-watchdog-automatisch-herstarten]
status: unverified
---

## Doel

Niet elke applicatie heeft rootrechten of een systeemwijde unit in `/etc/systemd/system/` nodig. Elke reguliere Linux-gebruiker heeft een eigen `systemd --user`-instantie waarmee applicaties, rootless containers of achtergrondscripts zelfstandig kunnen worden beheerd. Standaard stopt deze gebruikersinstantie zodra de gebruiker uitlogt; met `loginctl enable-linger` blijft de service actief en start deze ook automatisch na een reboot.

## Stap 1: gebruikersservice aanmaken

Log in als de gewenste gebruiker (bij voorkeur via een echte SSH-sessie) en maak de map voor gebruikersunits aan:

```bash change
mkdir -p ~/.config/systemd/user
```

Maak het unit-bestand `~/.config/systemd/user/mijn-worker.service` aan:

```ini
[Unit]
Description=Gebruikersworker op de achtergrond
After=network-online.target

[Service]
Type=simple
ExecStart=/usr/bin/python3 -m http.server 8080 --directory %h/public
Restart=on-failure
RestartSec=5s

[Install]
WantedBy=default.target
```

> [!LET OP] Gebruik in een gebruikersunit altijd `WantedBy=default.target` in plaats van `multi-user.target`. Het target `multi-user.target` bestaat alleen in de systeem-instance van `systemd`.

## Stap 2: service activeren als gebruiker

Herlaad de gebruikers-daemon en start de service met `--user`:

```bash change
systemctl --user daemon-reload
systemctl --user enable --now mijn-worker.service
```

Controleer de status en de logs:

```bash safe
systemctl --user status mijn-worker.service --no-pager
journalctl --user -u mijn-worker.service -n 20 --no-pager
```

## Stap 3: linger inschakelen zodat de service blijft draaien

Zonder *linger* worden alle gebruikersservices gestopt zodra de laatste login-sessie van die gebruiker sluit. Schakel linger in (als beheerder of voor jezelf, afhankelijk van Polkit-beleid):

```bash change admin
sudo loginctl enable-linger appgebruiker
```

Controleer of linger actief is:

```bash safe
loginctl show-user appgebruiker -p Linger
ls -la /var/lib/systemd/linger/
```

Verwachte uitvoer:

```output
Linger=yes
```

Om linger later weer uit te schakelen gebruik je `sudo loginctl disable-linger appgebruiker`.

## Veelgemaakte fouten

- **`Failed to connect to bus: No such file or directory` na `sudo su - gebruiker`**: `su` start geen volledige `systemd-logind`-sessie, waardoor `XDG_RUNTIME_DIR` en `DBUS_SESSION_BUS_ADDRESS` ontbreken. Log in via SSH of gebruik `sudo machinectl shell appgebruiker@` (uit het pakket `systemd-container`) of stel `XDG_RUNTIME_DIR=/run/user/$(id -u)` in als de user-manager al draait.
- **`WantedBy=multi-user.target` kopiëren uit een systeemunit**: `systemctl --user enable` lijkt dan te slagen, maar de service start nooit automatisch bij boot.
- **Linger vergeten na het testen**: De service werkt prima zolang je SSH-sessie open staat, maar stopt zodra je uitlogt.

---
id: lnx12-systemd-watchdog-automatisch-herstarten
title: Vastgelopen services automatisch herstarten met systemd Watchdog en RestartSec
category: linux
subcategory: Systemd & Services
description: Configureer automatisch herstel bij crashes met Restart en StartLimitBurst, en detecteer vastgelopen processen met de systemd Watchdog.
kind: procedure
platform: Linux (Debian/Ubuntu/RHEL)
difficulty: gevorderd
tech: [Linux, systemd, Beschikbaarheid]
tags: [systemd, watchdog, restart, sd-notify, high-availability]
wp: [B1-K2-W1, B1-K2-W2]
related: [lnx12-systemd-dropin-override-edit, lnx12-systemd-sandboxing-protectsystem, lnx12-systemd-slice-cpu-memory-limieten]
status: unverified
---

## Doel

Een gecrashte service herstarten met `Restart=on-failure` is eenvoudig, maar lost niets op als een proces wel blijft leven in een deadlock of oneindige lus. Met de `systemd` Watchdog moet een service periodiek een levensteken (*heartbeat*) sturen. Blijft dat teken uit, dan beëindigt `systemd` het vastgelopen proces en start het automatisch opnieuw.

## Automatisch herstarten met veilige startlimieten

Voeg via een drop-in (`sudo systemctl edit mijn-app.service`) altijd herstartregels én een startlimiet toe, zodat een kapotte configuratie geen eindeloze crash-loop veroorzaakt:

```ini
[Unit]
StartLimitIntervalSec=300
StartLimitBurst=5

[Service]
Restart=on-failure
RestartSec=5s
```

Met deze instelling herstart `systemd` de service na een fout telkens na 5 seconden, maar stopt het na 5 mislukte pogingen binnen 300 seconden.

> [!LET OP] Zet `StartLimitIntervalSec=` en `StartLimitBurst=` in de sectie `[Unit]`, niet in `[Service]`. In recente systemd-versies wordt plaatsing in `[Service]` genegeerd of geeft dit een waarschuwing in de journal.

## De systemd Watchdog configureren

De Watchdog werkt met `Type=notify` (of `notify-reload`) en `WatchdogSec=`. De applicatie moet `sd_notify` ondersteunen en binnen het opgegeven interval een `WATCHDOG=1`-melding sturen (gebruikelijk is elke helft van `WatchdogSec=`).

Voorbeeld van een service `/etc/systemd/system/watchdog-demo.service`:

```ini
[Unit]
Description=Demo-service met systemd Watchdog
StartLimitIntervalSec=120
StartLimitBurst=3

[Service]
Type=notify
ExecStart=/usr/local/bin/watchdog-worker.sh
WatchdogSec=20s
Restart=on-watchdog
RestartSec=3s
NotifyAccess=all

[Install]
WantedBy=multi-user.target
```

> [!INFO] Gebruik `Restart=on-failure` (of `Restart=always`) als de service zowel bij gewone crashes als bij een watchdog-timeout moet herstarten. `on-failure` dekt namelijk ook `watchdog`-timeouts af.

Voorbeeldscript `/usr/local/bin/watchdog-worker.sh` dat `systemd-notify` gebruikt om zijn status en periodieke heartbeat door te geven:

```bash
#!/usr/bin/env bash
set -euo pipefail

# Meld aan systemd dat de service klaar is met opstarten
systemd-notify --ready --status="Actief en wacht op werk"

while true; do
  # Voer hier een echte healthcheck of werklus uit
  systemd-notify WATCHDOG=1
  sleep 8
done
```

Maak het script uitvoerbaar en activeer de service:

```bash change admin
sudo chmod 0750 /usr/local/bin/watchdog-worker.sh
sudo systemctl daemon-reload
sudo systemctl enable --now watchdog-demo.service
```

## Controleren en watchdog-timeout testen

Controleer de status, het aantal herstarts en de ingestelde watchdog-tijd:

```bash safe
systemctl status watchdog-demo.service --no-pager
systemctl show watchdog-demo.service -p WatchdogUSec -p NRestarts -p Result
```

Om te testen of de watchdog echt ingrijpt, kun je het proces tijdelijk bevriezen met `SIGSTOP` zodat het geen heartbeats meer stuurt:

```bash change admin
PID=$(systemctl show -p MainPID --value watchdog-demo.service)
sudo kill -STOP "$PID"
```

Na 20 seconden beëindigt `systemd` het bevroren proces (met `SIGABRT`) en start een nieuw proces op. Controleer dit in de logs:

```bash safe
journalctl -u watchdog-demo.service -n 20 --no-pager
```

Verwachte melding in de journal:

```output
watchdog-demo.service: Watchdog timeout (limit 20s)!
watchdog-demo.service: Killing process 1842 (watchdog-worker) with signal SIGABRT.
watchdog-demo.service: Scheduled restart job, restart counter is at 1.
```

## Veelgemaakte fouten

- **`WatchdogSec=` aanzetten voor een applicatie zonder `sd_notify`-ondersteuning**: Als een daemon geen `WATCHDOG=1` verstuurt, denkt `systemd` na het verstrijken van `WatchdogSec=` dat de service vastzit en schiet een volledig gezonde service herhaaldelijk dood.
- **`NotifyAccess=main` laten staan bij shellscripts**: In een bash-script is `systemd-notify` een kindproces. Zonder `NotifyAccess=all` negeert `systemd` het `WATCHDOG=1`-signaal van het kindproces.
- **Heartbeat-interval gelijk zetten aan `WatchdogSec=`**: Door lichte vertraging of CPU-belasting komt de melding dan soms net te laat. Stuur de heartbeat altijd rond de helft van `WatchdogSec=`.
