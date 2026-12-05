---
id: virtualisatie-proxmox-pbs-deduplicatie-prune-retentie
title: "Proxmox Backup Server: deduplicatie, prune en retentie"
category: virtualisatie
subcategory: Proxmox VE
description: Uitleg en configuratie van chunk-deduplicatie, retentiebeleid (prune) en garbage collection in Proxmox Backup Server.
kind: procedure
platform: Proxmox VE / Proxmox Backup Server
difficulty: gemiddeld
tech: [Proxmox Backup Server, Proxmox VE, ZFS, Linux]
tags: [proxmox, pbs, backup, deduplicatie, deduplication, prune, retentie, retention, garbage-collection, datastore, chunks, verify]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W2]
related: [proxmox-ve-basis-qm-pct, proxmox-storage-netwerk-cluster, virtualisatie-proxmox-lxc-unprivileged-vs-privileged, raid-niveaus-0-1-5-6-10-vergelijking]
status: practice
errorcodes: []
source: Proxmox Backup Server Documentation | https://pbs.proxmox.com/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer je VM- en containerback-ups opslaat op een Proxmox Backup Server (PBS) en opslagruimte wilt besparen via deduplicatie terwijl oude herstelpunten automatisch worden opgeschoond via prune en garbage collection.

## Werking van deduplicatie, prune en garbage collection

Proxmox Backup Server splitst back-updata op in vaste of dynamische blokken (chunks van maximaal 4 MiB) met een SHA-256-hash. Identieke chunks worden maar eenmaal opgeslagen in de datastore, zelfs over verschillende VM's en snapshots heen. Omdat chunks gedeeld worden, maakt een **prune**-taak alleen indexverwijzingen naar oude snapshots los; de daadwerkelijke schijfruimte komt pas vrij na **Garbage Collection (GC)**.

| Mechanisme | Functie | Maakt schijfruimte vrij? | Aanbevolen frequentie |
| --- | --- | --- | --- |
| Deduplicatie | Slaat identieke chunks slechts eenmaal op per datastore | Voorkomt groei direct bij back-up | Automatisch bij elke back-up |
| Prune | Verwijdert oude back-upsnapshots volgens retentieregels | Nee, verwijdert alleen metadata/index | Dagelijks (na back-upvenster) |
| Garbage Collection | Markeert gebruikte chunks en verwijdert ongebruikte chunks ouder dan 24 uur | Ja, na verstrijken van de 24-uurs wachttijd | Dagelijks of wekelijks |
| Verify | Controleert SHA-256-checksums van opgeslagen chunks tegen bitrot | Nee, waarborgt herstelbaarheid | Wekelijks of maandelijks |

### Retentiebeleid en GC-planning configureren

Met `proxmox-backup-manager` stel je een prune-job en garbage-collection-schema in op een datastore, bijvoorbeeld `ds-contoso`. Gebruik de opties `keep-daily`, `keep-weekly` en `keep-monthly` volgens het GFS-principe (Grandfather-Father-Son).

```bash change admin
proxmox-backup-manager prune-job create prune-ds-contoso \
  --store ds-contoso \
  --schedule "03:00" \
  --keep-last 3 \
  --keep-daily 7 \
  --keep-weekly 4 \
  --keep-monthly 6

proxmox-backup-manager datastore update ds-contoso \
  --gc-schedule "sun 04:30"
```

Wil je een prune-regel eerst veilig simuleren zonder snapshots te verwijderen, voeg dan `--dry-run true` toe bij een handmatige test op een specifieke back-upgroep zoals `vm/101`.

```bash safe admin
proxmox-backup-client prune vm/101 \
  --repository backup@pbs@10.20.10.25:ds-contoso \
  --keep-daily 7 \
  --keep-weekly 4 \
  --dry-run true
```

> [!VERIFIEER] In Proxmox Backup Server 3.x kan het exacte subcommando voor `prune-job` en ondersteunde namespace-opties (`--ns`, `--max-depth`) per minor-versie verschillen; controleer lokaal met `proxmox-backup-manager prune-job --help`.

## Voorbeeld

Op server `PBS-01.contoso.local` (`10.20.10.25`) wordt handmatig een garbage collection gestart op datastore `ds-contoso` nadat de nachtelijke prune-job oude snapshots van `SRV-01` heeft opgeruimd.

```bash change admin
proxmox-backup-manager garbage-collection start ds-contoso
```

```text output
starting garbage collection on store ds-contoso
Start GC phase1 (mark used chunks)
marked 100% (18420 of 18420 index files)
Start GC phase2 (sweep unused chunks)
processed 100% (65536 chunks)
Removed garbage: 48.32 GiB
Removed chunks: 19842
Pending removals: 1.15 GiB (in 490 chunks, waiting for 24h cutoff)
Original data usage: 1.42 TiB
On-Disk usage: 312.60 GiB (21.50%)
On-Disk chunks: 128410
Deduplication factor: 4.65
TASK OK
```

## Veelvoorkomende fouten

- **Alleen prune instellen zonder Garbage Collection:** snapshots verdwijnen uit het overzicht, maar de datastore loopt toch vol omdat ongebruikte chunks nooit worden opgeruimd.
- **Verwachten dat GC direct ruimte vrijmaakt na een verse prune:** PBS houdt een veiligheidsmarge van 24 uur en 5 minuten aan op de `atime` van chunks om lopende back-ups niet te beschadigen; `Pending removals` worden pas bij een volgende GC-run verwijderd.
- **ZFS-deduplicatie aanzetten onder PBS:** dubbele deduplicatie kost extreem veel RAM en biedt nauwelijks extra besparing omdat PBS zelf al chunk-deduplicatie uitvoert.
- **Verify-jobs overslaan:** zonder periodieke verificatie blijft een corrupte gedeelde chunk onopgemerkt en kan deze meerdere herstelpunten tegelijk onbruikbaar maken.

## Controle achteraf

Controleer de status van de datastore, de deduplicatiefactor en de actieve prune-jobs.

```bash safe admin
proxmox-backup-manager datastore list
proxmox-backup-manager prune-job list
proxmox-backup-manager garbage-collection status ds-contoso
```
---
id: virtualisatie-proxmox-lxc-unprivileged-vs-privileged
title: "Proxmox LXC: unprivileged versus privileged containers"
category: virtualisatie
subcategory: Proxmox VE
description: Vergelijking tussen unprivileged en privileged LXC-containers in Proxmox VE, inclusief UID/GID-mapping, bind mounts en veiligheidsrisico's.
kind: concept
platform: Proxmox VE (Linux)
difficulty: gemiddeld
tech: [Proxmox VE, LXC, Linux Namespaces, AppArmor]
tags: [proxmox, lxc, unprivileged, privileged, container, uid-mapping, gid-mapping, subuid, bind-mount, pct, nesting, security]
wp: [B1-K1-W2, B1-K3-W1, P2-K1-W1]
related: [proxmox-ve-basis-qm-pct, proxmox-storage-netwerk-cluster, virtualisatie-proxmox-pbs-deduplicatie-prune-retentie, docker-netwerken-volumes-persistentie]
status: general
errorcodes: []
source: Proxmox VE Administration Guide - Linux Container | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit referentieoverzicht wanneer je een nieuwe LXC-container uitrolt in Proxmox VE en moet kiezen tussen een unprivileged en een privileged container, of wanneer bestandsrechten bij bind mounts niet overeenkomen.

## Verschil tussen unprivileged en privileged LXC

LXC-containers delen de Linux-kernel van de Proxmox-host. Het cruciale beveiligingsverschil zit in **user namespaces**. In een **unprivileged** container wordt `root` binnen de container (UID `0`) gemapt naar een gewone, niet-bevoorrechte gebruiker op de host (standaard UID `100000`). Breekt een aanvaller uit de container, dan heeft het proces op de host geen root-rechten. In een **privileged** container is UID `0` binnen de container gelijk aan UID `0` op de host.

| Eigenschap | Unprivileged container (standaard) | Privileged container |
| --- | --- | --- |
| UID-mapping op host | Container UID `0..65535` -> Host UID `100000..165535` | Container UID `0` = Host UID `0` (`root`) |
| Beveiligingsniveau | Hoog (aanbevolen voor bijna alle workloads) | Laag (container-escape geeft host-root) |
| CIFS/NFS mount in container | Geblokkeerd door kernel (mount via host + bind mount) | Direct mogelijk (mits `features: mount=nfs;cifs`) |
| Docker/nesting ondersteuning | Mogelijk met `features: nesting=1` (beperkingen bij sommige storage drivers) | Mogelijk, maar VM blijft veiliger voor Docker |
| GPU/device passthrough | Extra `chown` of `lxc.idmap` configuratie nodig | Eenvoudiger door directe rechten op `/dev` |

### Container aanmaken en UID-mapping controleren

Maak nieuwe containers standaard altijd aan met `--unprivileged 1`. Controleer daarnaast `/etc/subuid` op de Proxmox-host om te zien welk UID-bereik is gereserveerd.

```bash change admin
pct create 201 local:vztmpl/debian-12-standard_12.7-1_amd64.tar.zst \
  --hostname web-01.contoso.local \
  --cores 2 \
  --memory 2048 \
  --net0 name=eth0,bridge=vmbr0,ip=10.20.10.41/24,gw=10.20.10.1 \
  --storage local-lvm \
  --unprivileged 1 \
  --features nesting=1
```

Wil je een hostmap zoals `/srv/shared/media` delen met een unprivileged container via een bind mount (`mp0`), dan moeten de eigendomsrechten op de host aansluiten op de verschoven UID/GID (bijvoorbeeld container-UID `1000` wordt host-UID `101000`).

```bash change admin
chown -R 101000:101000 /srv/shared/media
pct set 201 -mp0 /srv/shared/media,mp=/mnt/media
```

> [!VERIFIEER] Een bestaande privileged container omzetten naar unprivileged kan niet door enkel `unprivileged: 1` in `/etc/pve/lxc/201.conf` te wijzigen; je moet een back-up maken en deze herstellen met de optie `--unprivileged 1` zodat `pct restore` de bestandsrechten omzet.

## Voorbeeld

Op Proxmox-node `PVE-01.contoso.local` (`10.20.10.5`) wordt gecontroleerd of container `201` echt unprivileged draait en welke UID het proces op de host heeft.

```bash safe admin
pct config 201 | grep -E "hostname|unprivileged|features|mp0"
ps -eo uid,gid,pid,cmd | grep -E "systemd|nginx" | head -n 5
```

```text output
features: nesting=1
hostname: web-01.contoso.local
mp0: /srv/shared/media,mp=/mnt/media
unprivileged: 1

     0      0     1 /sbin/init
100000 100000 14822 /sbin/init
100033 100033 15104 nginx: worker process
```

De host-init draait als UID `0`, terwijl het `init`-proces van de container als UID `100000` en de `www-data` nginx-worker (UID `33` in container) als UID `100033` op de host draait.

## Veelvoorkomende fouten

- **Privileged kiezen alleen om een NFS- of SMB-share te mounten:** mount de share in plaats daarvan op de Proxmox-host (bijvoorbeeld in `/mnt/pve/nas-share`) en geef die als bind mount door aan een unprivileged container.
- **Rechten op bind mounts met `chown 1000:1000` op de host instellen:** de container ziet de bestanden dan als `nobody:nogroup` (`65534`) en kan niet schrijven omdat de offset `+100000` ontbreekt.
- **Productie-Docker draaien in een privileged LXC-container:** een Linux-VM met een eigen kernel biedt veel betere isolatie en minder updateproblemen bij Proxmox-kernelupgrades.
- **Aangepaste `lxc.idmap` instellen zonder `/etc/subuid` en `/etc/subgid` aan te passen:** de container start dan niet op met een foutmelding over een ongeldige UID-mapping.

## Controle achteraf

Verifieer de containerconfiguratie en test binnen de container of schrijfrechten op de gemounte map kloppen.

```bash safe admin
pct config 201
pct exec 201 -- id
pct exec 201 -- ls -ld /mnt/media
```
---
id: virtualisatie-hyperv-dynamic-memory-startup-minimum
title: "Hyper-V Dynamic Memory: Startup, Minimum en Maximum RAM"
category: virtualisatie
subcategory: Hyper-V
description: Werking en configuratie van Hyper-V Dynamic Memory met Startup RAM, Minimum RAM, Maximum RAM, Memory Buffer en Weight via PowerShell.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Hyper-V, PowerShell, Windows Server]
tags: [hyper-v, dynamic-memory, startup-ram, minimum-ram, maximum-ram, memory-buffer, memory-weight, powershell, set-vmmemory, ballooning, smart-paging]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W1]
related: [hyperv-vm-aanmaken-powershell, hyperv-virtual-switches, vsphere-concepten-esxi-vcenter, proxmox-ve-basis-qm-pct]
status: practice
errorcodes: []
source: Microsoft Learn - Hyper-V Dynamic Memory Overview | https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer je geheugen op een Hyper-V-host efficiënter wilt verdelen over meerdere VM's zonder dat opstartende VM's vastlopen of kritieke servers geheugen tekortkomen.

## Parameters van Hyper-V Dynamic Memory

Met Dynamic Memory past Hyper-V het toegewezen geheugen van een draaiende VM automatisch aan op basis van de daadwerkelijke geheugenvraag (via de Dynamic Memory Integration Service / balloon driver). Hiervoor gebruik je vijf kerninstellingen:

| Instelling | Betekenis | Praktische richtlijn |
| --- | --- | --- |
| Startup RAM | Geheugen dat de VM krijgt bij het opstarten | Genoeg om het OS en kernservices vlot te starten (bijv. 2–4 GB voor Windows Server) |
| Minimum RAM | Ondergrens waarnaar Hyper-V geheugen mag terugvorderen na het opstarten | Lager dan of gelijk aan Startup RAM (bijv. 1–2 GB voor idle VM's) |
| Maximum RAM | Bovengrens waartoe de VM dynamisch mag groeien | Realistische piekbehoefte (voorkomt onbeperkte groei tot 1 TB) |
| Memory Buffer | Percentage extra geheugen bovenop de actuele vraag als reserve voor pieken | Standaard `20` (20%); hoger (`25–30`) bij wisselende piekbelasting |
| Memory Weight | Prioriteit (0–100) bij geheugenschaarste op de host | Standaard `50`; hoger (`70–90`) voor domeincontrollers of databases |

### Dynamic Memory instellen met PowerShell

Schakel Dynamic Memory in en stel alle grenswaarden expliciet in met `Set-VMMemory`. Een VM hoeft niet per se uit te staan om Minimum, Maximum, Buffer of Weight te wijzigen, maar voor het aan- of uitzetten van Dynamic Memory en het aanpassen van Startup RAM moet de VM doorgaans uitstaan.

```powershell change admin
Set-VMMemory -VMName "SRV-APP01" `
  -DynamicMemoryEnabled $true `
  -StartupBytes 4GB `
  -MinimumBytes 2GB `
  -MaximumBytes 8GB `
  -Buffer 20 `
  -Priority 60
```

Voor kritieke servers die zelf geheugen beheren (zoals SQL Server met vaste buffer pools of Exchange) schakel je Dynamic Memory beter uit en gebruik je vast toegewezen geheugen.

```powershell change admin
Set-VMMemory -VMName "SRV-SQL01" `
  -DynamicMemoryEnabled $false `
  -StartupBytes 16GB
```

> [!VERIFIEER] Op Linux-gasten in Hyper-V is ondersteuning voor Dynamic Memory afhankelijk van de Linux-kernel en de geladen `hv_balloon`-driver; controleer in de gast-VM met `lsmod | grep hv_balloon` of ballooning actief is.

## Voorbeeld

Op Hyper-V-host `HV-HOST01.contoso.local` (`10.20.10.5`) wordt het geheugengebruik en de geheugenstatus van draaiende VM's opgevraagd.

```powershell safe admin
Get-VM | Select-Object Name, State,
  @{N="AssignedMB";E={[math]::Round($_.MemoryAssigned/1MB)}},
  @{N="DemandMB";E={[math]::Round($_.MemoryDemand/1MB)}},
  MemoryStatus
```

```text output
Name      State   AssignedMB DemandMB MemoryStatus
----      -----   ---------- -------- ------------
SRV-DC01  Running       2048     1612 OK
SRV-APP01 Running       3280     2710 OK
SRV-SQL01 Running      16384    15940 OK
SRV-WEB01 Running       1536     1248 OK
```

`SRV-APP01` had `4096 MB` Startup RAM, maar Hyper-V heeft ongebruikt geheugen teruggevorderd naar `3280 MB` (huidige vraag `2710 MB` plus circa 20% buffer).

## Veelvoorkomende fouten

- **Maximum RAM op de standaardwaarde van 1 TB (1048576 MB) laten staan:** een VM met een geheugenlek kan al het beschikbare hostgeheugen opeisen en andere VM's in problemen brengen.
- **Startup RAM te laag instellen:** Windows of een applicatie start traag of mislukt tijdens booten, nog voordat Dynamic Memory extra RAM kan bijplaatsen.
- **Te agressief overcommitten waardoor Smart Paging actief wordt:** als een VM herstart en de host onvoldoende fysiek RAM heeft voor Startup RAM, gebruikt Hyper-V tijdelijk schijfruimte (Smart Paging), wat ernstige prestatievertraging veroorzaakt.
- **Dynamic Memory aanzetten op databaseservers zonder maximumlimiet in de database-engine:** de database claimt alle groeiende RAM, waardoor Hyper-V geheugen nauwelijks nog kan terugvorderen.

## Controle achteraf

Controleer de exacte geheugenconfiguratie en verifieer dat `MemoryStatus` op `OK` staat.

```powershell safe admin
Get-VMMemory -VMName "SRV-APP01" | Format-List VMName, DynamicMemoryEnabled, Startup, Minimum, Maximum, Buffer, Priority
Get-VM -Name "SRV-APP01" | Select-Object Name, MemoryAssigned, MemoryDemand, MemoryStatus
```
---
id: virtualisatie-docker-image-lagen-cache-optimaliseren
title: "Docker image-lagen en build-cache optimaliseren"
category: virtualisatie
subcategory: Docker & Containers
description: Hoe Docker image-lagen en laag-caching werken en hoe je Dockerfiles optimaliseert met juiste instructievolgorde, multi-stage builds en .dockerignore.
kind: reference
platform: Linux / Docker
difficulty: gemiddeld
tech: [Docker, BuildKit, Dockerfile, Linux]
tags: [docker, dockerfile, image-lagen, layers, build-cache, buildkit, multi-stage, dockerignore, optimaliseren, overlay2, container-image]
wp: [B1-K1-W2, P2-K1-W1, P2-K2-W1]
related: [docker-netwerken-volumes-persistentie, virtualisatie-docker-logging-drivers-json-file-rotatie, kubernetes-basisbegrippen-pods-services, virtualisatie-proxmox-lxc-unprivileged-vs-privileged]
status: practice
errorcodes: []
source: Docker Docs - Optimize cache usage in builds | https://docs.docker.com/build/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit referentieartikel wanneer Docker-builds traag zijn of te grote images opleveren, en je door slimme laagopbouw, cachehergebruik en multi-stage builds snellere en kleinere images wilt maken.

## Hoe Docker-lagen en build-cache werken

Een Docker-image bestaat uit een stapel alleen-lezen lagen (meestal via de `overlay2` storage driver). Instructies zoals `FROM`, `RUN`, `COPY` en `ADD` maken elk een nieuwe laag aan. Tijdens `docker build` controleert BuildKit per stap of de instructie en gekopieerde bestanden identiek zijn aan een eerdere build. Zodra een laag verandert, wordt de cache voor die laag **en alle daaropvolgende lagen** ongeldig (cache invalidation).

| Optimalisatietechniek | Effect op buildtijd | Effect op imagegrootte | Kernprincipe |
| --- | --- | --- | --- |
| Minst veranderlijke stappen eerst | Sterk sneller | Geen | Kopieer eerst `package.json` / `requirements.txt`, pas daarna broncode |
| Multi-stage builds | Sneller of gelijk | Sterk kleiner | Compileer in een builder-stage en kopieer alleen het eindresultaat naar de runtime-stage |
| `.dockerignore` gebruiken | Sneller | Kleiner | Sluit `.git`, `node_modules`, logs en lokale dumps uit van de build-context |
| `RUN`-commando's en opschonen combineren | Gelijk | Kleiner | Verwijder `apt`-cache in dezelfde `RUN`-laag waarin pakketten worden geinstalleerd |

### Geoptimaliseerd Dockerfile-sjabloon en `.dockerignore`

Plaats het installeren van afhankelijkheden vóór `COPY . .`, zodat een wijziging in applicatiecode niet elke keer `npm ci` opnieuw uitvoert. Met een multi-stage build blijven bouwtools buiten het productie-image.

```dockerfile change
# Stage 1: bouwen
FROM node:22-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: schone runtime
FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/package.json /app/package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=builder /app/dist ./dist
USER node
EXPOSE 3000
CMD ["node", "dist/server.js"]
```

Voeg naast het Dockerfile een `.dockerignore` toe zodat lokale bestanden de cache niet onnodig verbreken:

```text change
.git
node_modules
dist
*.log
.env
```

> [!VERIFIEER] Bij nieuwere Docker Engine-versies (23.0+) is BuildKit standaard ingeschakeld en zijn extra cache-mounts mogelijk (`RUN --mount=type=cache,target=/root/.npm npm ci`); controleer je lokale build-engine met `docker buildx version`.

## Voorbeeld

Op buildserver `SRV-01.contoso.local` (`10.20.10.5`) wordt een image gebouwd met BuildKit nadat alleen een bronbestand in `src/` is aangepast. De lagen tot en met `npm ci` komen direct uit de cache.

```bash safe
docker build -t contoso/portal:1.4.2 .
```

```text output
[+] Building 4.2s (14/14) FINISHED
 => [internal] load build definition from Dockerfile                0.0s
 => [builder 1/6] FROM docker.io/library/node:22-alpine             0.0s
 => CACHED [builder 2/6] WORKDIR /app                               0.0s
 => CACHED [builder 3/6] COPY package.json package-lock.json ./     0.0s
 => CACHED [builder 4/6] RUN npm ci                                 0.0s
 => [builder 5/6] COPY . .                                          0.2s
 => [builder 6/6] RUN npm run build                                 2.1s
 => CACHED [runtime 3/5] RUN npm ci --omit=dev && npm cache clean   0.0s
 => [runtime 5/5] COPY --from=builder /app/dist ./dist              0.1s
 => exporting to image                                              0.4s
 => => naming to docker.io/contoso/portal:1.4.2                     0.0s
```

## Veelvoorkomende fouten

- **`COPY . .` bovenaan het Dockerfile plaatsen:** elke kleine aanpassing in een tekst- of codebestand maakt de cache ongeldig voor het volledige installatieproces van afhankelijkheden.
- **Tijdelijke bestanden pas in een aparte `RUN`-stap verwijderen:** bestanden die in laag 3 zijn aangemaakt en in laag 4 worden gewist met `rm -rf`, blijven opgeslagen in laag 3 en verkleinen het image niet.
- **`apt-get update` en `apt-get install` splitsen over twee `RUN`-instructies:** Docker kan een verouderde `apt-get update`-laag uit de cache halen waardoor pakketinstallaties falen op ontbrekende versies.
- **Geen `.dockerignore` aanmaken:** de volledige `.git`-map en lokale `node_modules` worden bij elke build meegestuurd naar de Docker-daemon.

## Controle achteraf

Inspecteer de opbouw en grootte van alle afzonderlijke lagen en controleer het schijfgebruik van de build-cache.

```bash safe
docker history contoso/portal:1.4.2
docker images contoso/portal:1.4.2
docker system df
```
---
id: virtualisatie-docker-logging-drivers-json-file-rotatie
title: "Docker logging drivers en json-file logrotatie instellen"
category: virtualisatie
subcategory: Docker & Containers
description: Overzicht van Docker logging drivers en het configureren van logrotatie voor json-file en local via daemon.json en Docker Compose om volle schijven te voorkomen.
kind: procedure
platform: Linux / Docker
difficulty: gemiddeld
tech: [Docker, Docker Compose, systemd-journald, Linux]
tags: [docker, logging, logging-driver, json-file, logrotatie, log-rotation, max-size, max-file, daemon-json, journald, disk-full, docker-compose]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W2]
related: [docker-netwerken-volumes-persistentie, virtualisatie-docker-image-lagen-cache-optimaliseren, kubernetes-basisbegrippen-pods-services, proxmox-storage-netwerk-cluster]
status: practice
errorcodes: []
source: Docker Docs - Configure logging drivers | https://docs.docker.com/engine/logging/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer je Docker-containerlogs wilt begrenzen met automatische logrotatie zodat `/var/lib/docker/containers` de schijf van de host niet laat vollopen, of wanneer je een passende logging driver kiest voor centrale logverzameling.

## Overzicht van veelgebruikte Docker logging drivers

Standaard gebruikt Docker de `json-file` logging driver **zonder** bestandsgroottelimiet. Een praatgrage applicatie kan daardoor gigabytes aan JSON-logs wegschrijven tot de rootpartitie vol is.

| Logging driver | Opslaglocatie | Standaard rotatie | `docker logs` werkt? | Typisch gebruik |
| --- | --- | --- | --- | --- |
| `json-file` (standaard) | `/var/lib/docker/containers/...` | Nee (handmatig instellen!) | Ja | Standaard lokaal beheer, brede compatibiliteit |
| `local` | `/var/lib/docker/containers/...` (gecomprimeerd) | Ja (standaard 5x 20 MB) | Ja | Efficiënte lokale opslag op moderne Docker-hosts |
| `journald` | Linux systemd journal | Via `journald.conf` | Ja | Integratie met bestaande Linux-logstructuur (`journalctl`) |
| `syslog` | Externe syslog-server | Extern geregeld | Nee (standaard niet) | Centrale SIEM/syslog-verzameling |
| `none` | Nergens | N.v.t. | Nee | Containers zonder logbehoefte of eigen logagent |

### Globale logrotatie instellen in `daemon.json`

Configureer de standaard logging-instellingen voor alle **nieuwe** containers in `/etc/docker/daemon.json` en herstart de Docker-service. In dit voorbeeld mag elke container maximaal 3 logbestanden van 10 MB aanhouden (30 MB per container).

```json change
{
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "10m",
    "max-file": "3"
  }
}
```

Pas de wijziging toe en herstart Docker (let op: draaiende containers stoppen kort tenzij `live-restore` actief is).

```bash change admin
systemctl restart docker
```

### Logrotatie per service in Docker Compose

Wil je voor een specifieke service afwijkende limieten instellen, voeg dan het `logging`-blok toe in `compose.yaml`:

```yaml change
services:
  api-portal:
    image: contoso/portal:1.4.2
    restart: unless-stopped
    logging:
      driver: json-file
      options:
        max-size: "20m"
        max-file: "5"
```

> [!VERIFIEER] Een wijziging in `/etc/docker/daemon.json` geldt niet met terugwerkende kracht voor reeds bestaande containers; die behouden hun oorspronkelijke `HostConfig.LogConfig` totdat je ze opnieuw aanmaakt (`docker compose up -d --force-recreate`).

## Voorbeeld

Op Docker-host `SRV-01.contoso.local` (`10.20.10.5`) wordt gecontroleerd welke containerlogs de meeste ruimte innemen en of de nieuwe rotatie-instelling actief is op container `api-portal`.

```bash safe admin
du -sh /var/lib/docker/containers/*/*-json.log | sort -hr | head -n 3
docker inspect --format '{{json .HostConfig.LogConfig}}' api-portal
```

```text output
18M     /var/lib/docker/containers/9f4c2a1b.../9f4c2a1b...-json.log
4.2M    /var/lib/docker/containers/3a8e110d.../3a8e110d...-json.log
512K    /var/lib/docker/containers/7b12c9f0.../7b12c9f0...-json.log
{"Type":"json-file","Config":{"max-file":"5","max-size":"20m"}}
```

## Veelvoorkomende fouten

- **Verwachten dat `systemctl restart docker` bestaande containers direct omzet:** oude containers houden hun oude `LogConfig`; recreate de containers nadat `daemon.json` is aangepast.
- **Een syntaxfout in `/etc/docker/daemon.json` (zoals een extra komma):** de Docker-daemon start dan niet meer op; test het bestand vooraf met `python3 -m json.tool /etc/docker/daemon.json` of `jq . /etc/docker/daemon.json`.
- **Een actief `*-json.log`-bestand verwijderen met `rm` terwijl de container draait:** de schijfruimte komt niet vrij zolang de daemon de file descriptor openhoudt; gebruik bij noodgevallen `truncate -s 0 /pad/naar/bestand-json.log`.
- **Overschakelen op `syslog` zonder rekening te houden met `docker logs`:** beheerders kunnen dan lokaal geen `docker logs` meer uitlezen tenzij `dual logging` wordt ondersteund en ingeschakeld.

## Controle achteraf

Controleer de actieve standaard logging driver van de daemon en verifieer de toegepaste opties op draaiende containers.

```bash safe admin
docker info --format '{{.LoggingDriver}}'
docker inspect --format '{{.Name}}: {{json .HostConfig.LogConfig}}' $(docker ps -q)
```
