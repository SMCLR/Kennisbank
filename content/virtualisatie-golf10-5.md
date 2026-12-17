---
id: virt-docker-rootless-mode-beveiliging
title: Docker Rootless Mode installeren en beheren
category: virtualisatie
subcategory: Containers
description: Installeer en beheer Docker Rootless Mode zodat zowel de Docker-daemon als containers zonder rootrechten op de Linux-host draaien.
kind: procedure
platform: Docker / Linux
difficulty: gevorderd
tech: [Docker, Linux, systemd]
tags: [docker, rootless, beveiliging, user-namespaces, rootlesskit, slirp4netns, daemon, containers]
wp: [B1-K2-W2, P2-K1-W2]
related: [virt-docker-user-namespaces-remap, virt-podman-pods-rootless-docker-verschil, virt-docker-seccomp-apparmor-profielen, containers-versus-vms]
status: practice
errorcodes: []
source: Docker Docs - Run the Docker daemon as a non-root user | https://docs.docker.com/engine/security/rootless/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een standaard Docker-installatie draait `dockerd` als `root`. Een kwetsbaarheid in de daemon of een container-escape geeft een aanvaller daardoor direct volledige controle over de host. Met Docker Rootless Mode draaien zowel `dockerd`, `containerd` als alle containers binnen een *user namespace* van een gewone Linux-gebruiker.

## Architectuur en kernbegrippen

Rootless Docker gebruikt een combinatie van kernel-namespaces en userspace-hulpmiddelen om rootrechten te emuleren binnen de eigen sessie van de gebruiker, zonder dat echte host-rootrechten nodig zijn.

| Component | Functie in Rootless Mode | Aandachtspunt |
| --- | --- | --- |
| `RootlessKit` | Zet de user- en mount-namespace op en mapt UID/GID | Gebruikt `newuidmap` en `newgidmap` via `/etc/subuid` en `/etc/subgid` |
| `slirp4netns` / `pasta` | Userspace-netwerkstack voor containerverkeer | Lagere doorvoer dan kernel-bridge; poorten `< 1024` standaard geblokkeerd |
| `systemd --user` | Beheert de levenscyclus van `docker.service` per gebruiker | Vereist `loginctl enable-linger` voor doordraaien na uitloggen |
| `XDG_RUNTIME_DIR` | Bevat de socket `$XDG_RUNTIME_DIR/docker.sock` | `DOCKER_HOST` of Docker context moet naar deze socket wijzen |
| `overlay2` | Storage driver in de home-map `~/.local/share/docker` | Werkt direct op moderne Linux-kernels (`>= 5.11`) zonder `fuse-overlayfs` |

## Configuratie en commando's

Controleer eerst of de gebruiker een bereik van minimaal 65536 sub-UID's en sub-GID's heeft en of de vereiste pakketten aanwezig zijn:

```bash safe
id -un
grep "^$(id -un):" /etc/subuid /etc/subgid
which newuidmap newgidmap slirp4netns
```

Installeer de vereiste pakketten als beheerder, schakel de systeemwijde Docker-daemon uit (als je volledig overstapt) en activeer *lingering* voor de servicegebruiker `appops`:

```bash change admin
apt-get update && apt-get install -y uidmap dbus-user-session slirp4netns
systemctl disable --now docker.service docker.socket
loginctl enable-linger appops
```

Log daarna in als de reguliere gebruiker (`appops`, niet via `su` zonder sessie, maar via `ssh` of `machinectl shell`) en voer het installatiescript uit:

```bash change
dockerd-rootless-setuptool.sh install
systemctl --user enable --now docker
docker context use rootless
```

Stel optioneel in dat rootless containers toch op geprivilegieerde poorten (zoals 80 en 443) mogen binden via een sysctl-regel op de host:

```bash change admin
echo "net.ipv4.ip_unprivileged_port_start=80" > /etc/sysctl.d/99-docker-rootless.conf
sysctl --system
```

## Voorbeeld

Verwachte uitvoer van `docker info` wanneer de CLI succesvol met de rootless daemon communiceert:

```text output
Client: Docker Engine - Community
 Context:    rootless

Server:
 Containers: 2
  Running: 2
 Storage Driver: overlay2
 Security Options:
  seccomp
   Profile: builtin
  rootless
  cgroupns
 Cgroup Driver: systemd
 Cgroup Version: 2
 Docker Root Dir: /home/appops/.local/share/docker
```

## Veelvoorkomende fouten

- **Installeren via `su - appops` zonder user-D-Bus**: `systemctl --user` faalt met `Failed to connect to bus`. Log rechtstreeks in via SSH of gebruik `machinectl shell appops@`.
- **Vergeten van `loginctl enable-linger`**: Alle containers stoppen zodra de gebruiker zijn SSH-sessie sluit, omdat `systemd --user` dan wordt afgesloten.
- **Poort 80 of 443 binden zonder sysctl-aanpassing**: Docker geeft `permission denied` bij `-p 80:80` omdat niet-rootprocessen standaard alleen poorten vanaf 1024 mogen openen.
- **Host-mappen mounten met verkeerde eigenaar**: Bestanden in de container van UID `1000` worden op de host gemapt naar een sub-UID (bijvoorbeeld `100999`). Pas eigenaarschap aan via `docker unshare chown` of gebruik named volumes.

## Controle achteraf

- Controleer met `docker info --format '{{.SecurityOptions}}'` dat `rootless` in de uitvoer voorkomt.
- Verifieer met `ps -ef | grep dockerd` dat het `dockerd`-proces onder de gewone gebruiker draait en niet onder `root`.
- Test of containers actief blijven na het sluiten en opnieuw openen van de SSH-sessie.

---
id: virt-docker-user-namespaces-remap
title: Docker userns-remap configureren voor gebruikersisolatie
category: virtualisatie
subcategory: Containers
description: Configureer userns-remap op de Docker-daemon zodat root (UID 0) in een container wordt gemapt naar een ongeprivilegieerde UID op de host.
kind: procedure
platform: Docker / Linux
difficulty: gevorderd
tech: [Docker, Linux]
tags: [docker, userns-remap, user-namespaces, subuid, subgid, beveiliging, container-isolatie, daemon-json]
wp: [B1-K2-W2, P2-K1-W2]
related: [virt-docker-rootless-mode-beveiliging, virt-docker-seccomp-apparmor-profielen, docker-netwerken-volumes-persistentie]
status: practice
errorcodes: []
source: Docker Docs - Isolate containers with a user namespace | https://docs.docker.com/engine/security/userns-remap/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer Docker Rootless Mode niet toepasbaar is (bijvoorbeeld vanwege legacy-integraties of netwerkvereisten), biedt `userns-remap` een belangrijke extra verdedigingslaag. De Docker-daemon zelf blijft als `root` draaien, maar processen met UID `0` binnen een container worden door de Linux-kernel gemapt naar een hoog, ongeprivilegieerd UID-bereik op de host.

## Architectuur en kernbegrippen

Bij het inschakelen van `userns-remap` maakt Docker een aparte submap aan onder `/var/lib/docker/<uid>.<gid>` voor images, containers en volumes. Bestaande containers en images uit de niet-geremapte root-map zijn daarna niet direct zichtbaar, omdat elke mapping zijn eigen opslagboom krijgt.

| Onderdeel | Waarde / Pad | Betekenis |
| --- | --- | --- |
| `userns-remap: "default"` | Gebruiker `dockremap` | Docker maakt automatisch gebruiker `dockremap` en sub-UID/GID-bereiken aan |
| `/etc/subuid` en `/etc/subgid` | `dockremap:165536:65536` | Container-UID `0` wordt host-UID `165536`; UID `1000` wordt `166536` |
| `/var/lib/docker/165536.165536/` | Geïsoleerde Docker Root Dir | Aparte opslag voor lagen en volumes van de geremapte namespace |
| `--userns=host` | Per-container uitzondering | Schakelt remapping voor één specifieke container uit wanneer strikt nodig |

## Configuratie en commando's

Inspecteer eerst de huidige `/etc/docker/daemon.json` en de bestaande sub-UID-toewijzingen:

```bash safe
cat /etc/docker/daemon.json
cat /etc/subuid
cat /etc/subgid
```

Voeg `"userns-remap": "default"` toe aan `/etc/docker/daemon.json` (of gebruik een eigen bestaande systeemgebruiker met geconfigureerde `/etc/subuid`-regels):

```json
{
  "userns-remap": "default",
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "10m",
    "max-file": "3"
  }
}
```

Herstart de Docker-daemon om de nieuwe namespace-mapping en opslagdirectory te initialiseren:

```bash change admin
systemctl restart docker
docker info --format '{{.DockerRootDir}} | {{.SecurityOptions}}'
```

Start een testcontainer als `root` (UID 0 binnen de container) en controleer op de host onder welke UID het proces daadwerkelijk draait:

```bash change
docker run -d --name ns-test alpine sleep 300
ps -eo uid,gid,pid,comm | grep sleep
```

## Voorbeeld

Uitvoer van de controle op `/etc/subuid` en het draaiende containerproces op de host:

```text output
dockremap:165536:65536
/var/lib/docker/165536.165536 | [name=apparmor name=seccomp,profile=builtin name=userns name=cgroupns]
165536 165536  18422 sleep
```

Binnen de container draait `sleep` als UID `0`, maar op de Linux-host heeft het proces UID `165536` zonder enige host-rootrechten.

## Veelvoorkomende fouten

- **Verdwenen images en containers na herstart**: Door de overstap naar `/var/lib/docker/165536.165536` lijken oude containers weg. Ze staan nog in `/var/lib/docker`, maar moeten opnieuw gepulld of gemigreerd worden.
- **Bind mounts geven `Permission denied`**: Een host-map met eigenaar `root:root` (`0:0`) en permissie `700` is niet leesbaar voor host-UID `165536`. Pas de rechten aan naar `165536:165536` (of de exacte geremapte applicatie-UID).
- **Combineren met `--net=host` of `--pid=host` faalt**: Docker weigert standaard een container te starten die host-namespaces deelt terwijl `userns-remap` actief is, tenzij je expliciet `--userns=host` meegeeft.
- **Verkeerde JSON-syntax in `daemon.json`**: Een ontbrekende komma zorgt dat `dockerd` niet opstart. Controleer de syntax vooraf met `jq . /etc/docker/daemon.json`.

## Controle achteraf

- `docker info` toont `name=userns` bij `Security Options` en een genummerde submap bij `Docker Root Dir`.
- Een containerproces dat intern als `root` draait, verschijnt in `ps -eo uid,comm` op de host onder het bereik uit `/etc/subuid`.
- Bind mounts voor productiecontainers zijn getest op lees- en schrijfrechten met de geremapte UID/GID.

---
id: virt-docker-overlay2-schijfruimte-diagnose
title: Volle /var/lib/docker en overlay2-lagen opsporen en opschonen
category: virtualisatie
subcategory: Containers
description: Diagnoseer een volle /var/lib/docker-partitie, achterhaal welke containers, lagen of build-caches ruimte innemen en ruim veilig op.
kind: troubleshooting
platform: Docker / Linux
difficulty: gemiddeld
tech: [Docker, Linux]
tags: [docker, overlay2, schijfruimte, troubleshooting, docker-system-df, prune, build-cache, opslag]
wp: [B1-K2-W2, P2-K2-W1]
related: [virtualisatie-docker-logging-drivers-json-file-rotatie, virtualisatie-docker-build-cache-multistage-kleine-images, docker-netwerken-volumes-persistentie]
status: practice
errorcodes: []
source: Docker Docs - Use the OverlayFS storage driver | https://docs.docker.com/engine/storage/drivers/overlayfs-driver/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een plotseling volle `/var/lib/docker`-partitie leidt tot `no space left on device`, vastlopende databases en mislukte deployments. Met een gestructureerde diagnose via `docker system df` en `overlay2`-inspectie vind je snel de echte boosdoener zonder blindelings productiedata of volumes te verwijderen.

## Architectuur en kernbegrippen

De `overlay2`-driver stapelt alleen-lezen image-lagen (`lowerdir`) onder een schrijfbare containerlaag (`upperdir`) en presenteert die samen als `merged`. Schrijft een container veel tijdelijke bestanden buiten een volume om, dan groeit zijn `upperdir` ongemerkt. Daarnaast groeien losse JSON-logbestanden, oude image-tags en BuildKit-caches vaak ongemerkt door.

| Submap onder `/var/lib/docker` | Inhoud | Veilige opschoonmethode |
| --- | --- | --- |
| `overlay2/` | Alleen-lezen image-lagen en schrijfbare containerlagen | `docker image prune`, container opnieuw aanmaken |
| `containers/<id>/` | Containerconfiguratie en `*-json.log` bestanden | Logrotatie instellen in `daemon.json`, niet blind verwijderen |
| `volumes/` | Persistente data van named en anonymous volumes | Alleen na controle via `docker volume ls -f dangling=true` |
| `buildkit/` | Gecachete build-lagen van `docker build` / `buildx` | `docker builder prune --keep-storage=5GB` |

## Diagnose en opschooncommando's

Begin altijd met read-only onderzoek om het verbruik op te splitsen in images, containers, volumes en build-cache:

```bash safe
df -h /var/lib/docker
docker system df -v
du -xhd 1 /var/lib/docker | sort -h
```

Koppel grote mappen in `overlay2` of grote logbestanden terug aan de bijbehorende draaiende of gestopte container:

```bash safe
docker ps -a --size --format "table {{.Names}}\t{{.Status}}\t{{.Size}}"
find /var/lib/docker/containers -name "*-json.log" -exec ls -lh {} + | sort -k5 -h | tail -n 10
docker inspect --format '{{.Name}} -> {{.GraphDriver.Data.UpperDir}}' $(docker ps -aq)
```

Ruim daarna gericht en zonder verlies van persistente volumes op. Gebruik bij voorkeur gerichte `prune`-commando's met een tijdfilter:

```bash change admin
docker container prune -f
docker image prune -a --filter "until=168h" -f
docker builder prune --keep-storage=5GB -f
```

## Voorbeeld

Uitvoer van `docker system df` en `docker ps -a --size` op een host waar build-cache en één uitdijende containerlaag de schijf vullen:

```text output
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          18        4         9.42GB    7.18GB (76%)
Containers      6         4         14.8GB    1.21GB (8%)
Local Volumes   9         5         3.60GB    412MB (11%)
Build Cache     74        0         18.3GB    18.3GB (100%)

NAMES           STATUS          SIZE
api-gateway     Up 12 days      13.4GB (virtual 13.7GB)
postgres-db     Up 12 days      42MB (virtual 456MB)
```

Hier blijkt direct dat `api-gateway` 13.4 GB in zijn eigen schrijfbare containerlaag schrijft (waarschijnlijk debug-logs of temp-bestanden binnen de container) en dat 18.3 GB aan Build Cache direct vrij te maken is.

## Veelvoorkomende fouten

- **Handmatig verwijderen onder `/var/lib/docker/overlay2/`**: Dit maakt de metadata-database van Docker corrupt en veroorzaakt kapotte images of een weigerende daemon. Gebruik altijd Docker CLI-commando's.
- **`docker system prune -a --volumes` uitvoeren in productie**: De vlag `--volumes` verwijdert alle volumes die niet aan een *actieve* container hangen. Gestopte databasecontainers verliezen hierdoor hun data.
- **Vergeten van `inode`-uitputting**: `df -h` kan vrije gigabytes tonen terwijl `df -i` 100% gebruikt meldt door miljoenen kleine cachebestanden in `overlay2`.
- **Verwijderen van een open logbestand met `rm`**: De schijfruimte komt niet vrij zolang `dockerd` de file descriptor vasthoudt; gebruik bij noodgevallen `truncate -s 0 <logfile>` en configureer daarna logrotatie.

## Controle achteraf

- Controleer met `df -h /var/lib/docker` en `df -i /var/lib/docker` dat zowel schijfruimte als inodes weer ruim onder de 80% liggen.
- Verifieer met `docker ps` dat alle productiecontainers draaien en gezond zijn.
- Stel preventief logrotatie en periodieke `docker builder prune` in zodat de schijf niet opnieuw volloopt.

---
id: virt-docker-macvlan-ipvlan-netwerken
title: Docker macvlan en ipvlan netwerken met eigen LAN-IP
category: virtualisatie
subcategory: Containers
description: Geef containers een rechtstreeks IP-adres op het fysieke LAN met Docker macvlan of ipvlan en los het host-communicatieprobleem op.
kind: procedure
platform: Docker / Linux
difficulty: gevorderd
tech: [Docker, Linux, Netwerken]
tags: [docker, macvlan, ipvlan, netwerk, vlan, lan-ip, l2, l3, host-communicatie]
wp: [B1-K2-W1, P2-K1-W1]
related: [docker-netwerken-volumes-persistentie, virt-docker-swarm-versus-kubernetes-klein, containers-versus-vms]
status: practice
errorcodes: []
source: Docker Docs - Macvlan and IPvlan network drivers | https://docs.docker.com/engine/network/drivers/macvlan/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard zitten Docker-containers achter NAT op een virtuele bridge. Voor netwerkdiensten zoals DNS-servers (Pi-hole/AdGuard), syslog-collectors, netwerkscanners of legacy-applicaties wil je containers soms een eigen, direct routeerbaar IP-adres in het fysieke bedrijfs-VLAN geven. Met `macvlan` en `ipvlan` koppel je containers rechtstreeks aan een fysieke NIC of VLAN-subinterface.

## Architectuur en kernbegrippen

Zowel `macvlan` als `ipvlan` omzeilen de Docker-bridge en NAT, maar ze gaan verschillend om met Layer 2-adressen (MAC-adressen).

| Eigenschap | `macvlan` | `ipvlan` (L2) | `ipvlan` (L3) |
| --- | --- | --- | --- |
| MAC-adres per container | Eigen uniek MAC-adres | Deelt MAC-adres van de parent-NIC | Deelt MAC-adres van de parent-NIC |
| Switch port-security / VMware | Vereist promiscuous mode / meerdere MAC's | Werkt zonder extra MAC-limieten | Werkt zonder extra MAC-limieten |
| Broadcast / DHCP | Ondersteund op L2 | Ondersteund op L2 | Geen broadcast; gerouteerd via parent |
| Directe host-naar-container | Geblokkeerd door kernel (vereist shim-interface) | Geblokkeerd door kernel (vereist shim) | Gerouteerd via statische route |

## Configuratie en commando's

Controleer eerst de naam van de netwerkinterface, het subnet en de default gateway op de Docker-host:

```bash safe
ip -br addr show
ip route show default
```

Maak een `macvlan`-netwerk aan op interface `eth0` (of VLAN-subinterface `eth0.20`). Reserveer met `--ip-range` een klein bereik buiten de DHCP-pool van het LAN en sluit met `--aux-address` één adres uit voor de host-shim:

```bash change admin
docker network create -d macvlan \
  --subnet=192.168.20.0/24 \
  --gateway=192.168.20.1 \
  --ip-range=192.168.20.224/28 \
  --aux-address="host_shim=192.168.20.239" \
  -o parent=eth0.20 \
  lan_vlan20
```

Om te zorgen dat de Docker-host zelf ook met de `macvlan`-containers kan communiceren, maak je op de host een lokale macvlan-shim-interface aan en voeg je een route naar het containerbereik toe:

```bash change admin
ip link add macvlan-shim link eth0.20 type macvlan mode bridge
ip addr add 192.168.20.239/32 dev macvlan-shim
ip link set macvlan-shim up
ip route add 192.168.20.224/28 dev macvlan-shim
```

Start vervolgens een container met een vast IP-adres in het netwerk (of gebruik `-d ipvlan -o ipvlan_mode=l2` als de hypervisor of switch geen meerdere MAC-adressen per poort toestaat):

```bash change
docker run -d --name dns-intern \
  --network lan_vlan20 \
  --ip 192.168.20.225 \
  nginx:alpine
```

## Voorbeeld

Verificatie van de routetabel en bereikbaarheid vanaf de host naar de container via de shim-interface:

```text output
192.168.20.224/28 dev macvlan-shim scope link
PING 192.168.20.225 (192.168.20.225) 56(84) bytes of data.
64 bytes from 192.168.20.225: icmp_seq=1 ttl=64 time=0.084 ms
```

## Veelvoorkomende fouten

- **IP-conflicten met de LAN-DHCP-server**: Docker heeft geen kennis van externe DHCP-leases. Gebruik altijd `--ip-range` buiten de DHCP-scope van de router of firewall.
- **Geen verkeer op ESXi of switches met Port Security**: `macvlan` genereert nieuwe MAC-adressen op één fysieke poort. Schakel over op `ipvlan` (L2) wanneer je geen *Promiscuous Mode* of *Forged Transmits* mag of wilt openzetten.
- **Host-shim verdwijnt na reboot**: Handmatige `ip link`-commando's zijn niet persistent. Leg de shim vast in Netplan, systemd-networkd of `/etc/network/interfaces`.
- **Meerdere macvlan-netwerken op dezelfde parent-interface**: Eén parent-interface kan maar aan één macvlan-netwerk gekoppeld worden; gebruik voor extra subnetten VLAN-subinterfaces zoals `eth0.30`.

## Controle achteraf

- Controleer met `docker network inspect lan_vlan20` of subnet, gateway en het toegewezen container-IP kloppen.
- Test bereikbaarheid zowel vanaf een andere machine in het LAN als vanaf de Docker-host zelf (via de shim).
- Verifieer na een herstart van de host dat de shim-interface en de route automatisch worden hersteld.

---
id: virt-docker-resource-limits-cpu-mem-pids
title: Docker resourcegrenzen instellen voor CPU, geheugen en PIDs
category: virtualisatie
subcategory: Containers
description: Beperk CPU, RAM, swap en het aantal processen per container met Docker-resourcegrenzen om noisy neighbors en fork bombs te voorkomen.
kind: reference
platform: Docker / Linux
difficulty: gemiddeld
tech: [Docker, Linux]
tags: [docker, cgroups, resource-limits, memory, cpus, pids-limit, oom-killer, noisy-neighbor]
wp: [B1-K2-W1, B1-K2-W2]
related: [virtualisatie-docker-healthcheck-restart-policies, virt-docker-seccomp-apparmor-profielen, virtualisatie-docker-compose-profielen-overrides-otap]
status: practice
errorcodes: []
source: Docker Docs - Resource constraints | https://docs.docker.com/engine/containers/resource_constraints/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zonder resourcegrenzen mag één enkele container alle CPU-kernen, al het RAM-geheugen en alle beschikbare proces-ID's van de Linux-host verbruiken. Een geheugenlek of fork bomb in één applicatie kan daardoor de hele host onbereikbaar maken. Met Linux cgroups via Docker-vlaggen of Docker Compose leg je harde grenzen vast.

## Architectuur en kernbegrippen

Docker vertaalt resourcevlaggen rechtstreeks naar cgroups v2-instellingen van de Linux-kernel (onder `/sys/fs/cgroup/system.slice/`). Overschrijdt een container zijn geheugenlimiet, dan beëindigt de kernel-OOM-killer het proces met exitcode `137` (`OOMKilled: true`). CPU-limieten leiden daarentegen tot *throttling*, niet tot beëindiging.

| Parameter (`docker run`) | Compose-equivalent (`deploy.resources`) | Werking |
| --- | --- | --- |
| `--memory=512m` | `limits.memory: 512M` | Harde RAM-limiet; overschrijding triggert OOM-kill (exit 137) |
| `--memory-reservation=256m` | `reservations.memory: 256M` | Zachte garantie bij geheugendruk op de host |
| `--memory-swap=512m` | n.v.t. (Compose: `memswap_limit`) | Totale RAM + swap; gelijk aan `--memory` schakelt swap uit |
| `--cpus="1.5"` | `limits.cpus: "1.5"` | Maximaal 1,5 CPU-kern aan rekentijd per periode |
| `--pids-limit=200` | `pids_limit: 200` | Maximaal aantal processen/threads; stopt fork bombs |

## Configuratie en commando's

Start een container met harde grenzen voor CPU, geheugen (zonder swap) en het aantal processen:

```bash change
docker run -d --name worker-app \
  --cpus="1.5" \
  --memory="512m" \
  --memory-swap="512m" \
  --memory-reservation="256m" \
  --pids-limit=200 \
  --restart=on-failure:5 \
  nginx:alpine
```

Dezelfde beveiliging in `compose.yaml` (Docker Compose v2 past `deploy.resources` ook buiten Swarm toe):

```yaml
services:
  worker-app:
    image: nginx:alpine
    pids_limit: 200
    memswap_limit: 512m
    deploy:
      resources:
        limits:
          cpus: "1.5"
          memory: 512M
        reservations:
          cpus: "0.25"
          memory: 256M
```

Monitor het actuele verbruik en controleer of een container door de OOM-killer is geraakt:

```bash safe
docker stats --no-stream --format "table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.MemPerc}}\t{{.PIDs}}"
docker inspect worker-app --format 'OOMKilled={{.State.OOMKilled}} ExitCode={{.State.ExitCode}} PidsLimit={{.HostConfig.PidsLimit}}'
```

## Voorbeeld

Uitvoer van `docker stats --no-stream` en `docker inspect` bij een begrensde container:

```text output
NAME         CPU %     MEM USAGE / LIMIT   MEM %     PIDS
worker-app   1.42%     18.4MiB / 512MiB    3.59%     5
OOMKilled=false ExitCode=0 PidsLimit=200
```

## Veelvoorkomende fouten

- **`--memory-swap` niet instellen naast `--memory`**: Standaard zet Docker `--memory-swap` op het dubbele van `--memory`. De container kan dan alsnog trage swap gebruiken in plaats van strak op 512 MB te begrenzen.
- **Geen `--pids-limit` configureren**: Een container met 256 MB RAM kan alsnog duizenden lichtgewicht threads starten en de host-processtabel uitputten.
- **Java/Node.js-heap groter instellen dan de containerlimiet**: De JVM of Node-runtime probeert meer geheugen te reserveren dan de cgroup toelaat, wat direct leidt tot herhaalde exitcode `137`-herstarts.
- **Te krappe CPU-limiet op applicaties met opstartpieken**: Extreme CPU-throttling veroorzaakt trage healthchecks en onterechte herstarts tijdens het booten van de applicatie.

## Controle achteraf

- Controleer via `docker stats --no-stream` dat de kolom `LIMIT` de ingestelde geheugenlimiet toont in plaats van het volledige hostgeheugen.
- Verifieer met `docker inspect` dat `NanoCpus`, `Memory` en `PidsLimit` niet op `0` staan.
- Test bij voorkeur in een testomgeving met een stress-tool (`stress-ng`) of de limieten en alerts correct aanslaan.

---
id: virt-docker-secrets-configs-compose
title: Docker Compose secrets en configs veilig injecteren
category: virtualisatie
subcategory: Containers
description: Injecteer wachtwoorden, certificaten en configuratiebestanden veilig in containers met Docker Compose secrets en configs zonder ze in omgevingsvariabelen te lekken.
kind: procedure
platform: Docker / Linux
difficulty: gemiddeld
tech: [Docker, Docker Compose, Linux]
tags: [docker-compose, secrets, configs, beveiliging, wachtwoorden, tmpfs, omgevingsvariabelen, configuratiebeheer]
wp: [B1-K2-W1, P2-K1-W2]
related: [virtualisatie-docker-compose-profielen-overrides-otap, virt-docker-swarm-versus-kubernetes-klein, docker-netwerken-volumes-persistentie]
status: practice
errorcodes: []
source: Docker Docs - How to use secrets in Docker Compose | https://docs.docker.com/compose/how-tos/use-secrets/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wachtwoorden en API-sleutels in platte `environment:`-regels van een `compose.yaml` zijn zichtbaar via `docker inspect`, crashdumps en procesomgevingen (`/proc/<pid>/environ`). Met `secrets` en `configs` in Docker Compose monteer je gevoelige gegevens en configuratiebestanden als alleen-lezen bestanden in de container.

## Architectuur en kernbegrippen

In standalone Docker Compose worden `secrets` als alleen-lezen bestanden onder `/run/secrets/<naam>` gemount. Veel officiële images (zoals PostgreSQL, MariaDB en WordPress) ondersteunen hiervoor speciale `_FILE`-variabelen (zoals `POSTGRES_PASSWORD_FILE`) die het wachtwoord uit dat bestand inlezen.

| Element | Standaard pad in container | Typisch gebruik | Aandachtspunt |
| --- | --- | --- | --- |
| `secrets` | `/run/secrets/<secret_naam>` | Wachtwoorden, TLS private keys, API-tokens | Beperk host-bestandsrechten tot `0400` of `0600`; zet nooit in Git |
| `configs` | `/<config_naam>` (aanpasbaar via `target`) | `nginx.conf`, `prometheus.yml`, app-instellingen | Alleen-lezen configuratie zonder gevoelige sleutels |
| `*_FILE` env-var | Verwijst naar `/run/secrets/...` | Koppelt applicatie aan het secret-bestand | Werkt alleen als het image-entrypoint `_FILE` ondersteunt |
| `uid` / `gid` / `mode` | Bestandspermissies in container | Niet-root containers toegang geven tot het secret | Voorkomt `Permission denied` bij non-root applicaties |

## Configuratie en commando's

Maak op de host een afgeschermde map aan voor het secret-bestand (buiten je Git-repository of uitgesloten via `.gitignore`) en zet strikte rechten:

```bash change
mkdir -p ./secrets ./config
chmod 700 ./secrets
printf '%s' 'voorbeeld-tijdelijk-db-wachtwoord' > ./secrets/db_password.txt
chmod 600 ./secrets/db_password.txt
```

Definieer de `secrets` en `configs` in `compose.yaml` en koppel ze aan de services:

```yaml
services:
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: appuser
      POSTGRES_DB: appdb
      POSTGRES_PASSWORD_FILE: /run/secrets/db_password
    secrets:
      - db_password

  proxy:
    image: nginx:alpine
    configs:
      - source: nginx_conf
        target: /etc/nginx/conf.d/default.conf
        mode: 0444

secrets:
  db_password:
    file: ./secrets/db_password.txt

configs:
  nginx_conf:
    file: ./config/default.conf
```

Start de stack en verifieer dat het wachtwoord niet in `docker inspect` (omgevingsvariabelen) voorkomt, maar wel op `/run/secrets/db_password` is gemount:

```bash change
docker compose up -d
```

```bash safe
docker compose exec db ls -la /run/secrets/db_password
docker inspect --format '{{range .Config.Env}}{{println .}}{{end}}' $(docker compose ps -q db)
```

## Voorbeeld

Verwachte uitvoer van de verificatie op de databasecontainer:

```text output
-rw-------    1 root     root            33 Dec 10 22:15 /run/secrets/db_password
POSTGRES_USER=appuser
POSTGRES_DB=appdb
POSTGRES_PASSWORD_FILE=/run/secrets/db_password
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
```

## Veelvoorkomende fouten

- **Trailing newline in secret-bestanden**: `echo "wachtwoord" > db_password.txt` voegt een onzichtbare `\n` toe, waardoor authenticatie faalt. Gebruik `printf '%s'` zonder newline.
- **Secret-bestanden per ongeluk committen in Git**: Voeg `secrets/` direct toe aan `.gitignore` en gebruik een pre-commit check of secret-scanner.
- **Vergeten dat standalone Compose bind mounts gebruikt**: Anders dan in Docker Swarm (waar secrets versleuteld in Raft en in-memory `tmpfs` staan), gebruikt standalone Compose een alleen-lezen mount vanaf schijf. Beveilig daarom de hostmap streng.
- **Applicatie ondersteunt geen `_FILE`**: Sommige custom applicaties lezen uitsluitend env-vars; laat het entrypoint-script het bestand uit `/run/secrets/` inlezen in plaats van het secret in `compose.yaml` te zetten.

## Controle achteraf

- Controleer met `docker inspect` dat geen enkel wachtwoord letterlijk in `Config.Env` zichtbaar is.
- Controleer met `ls -la ./secrets` op de host dat de bestanden uitsluitend leesbaar zijn voor de eigenaar (`600`).
- Verifieer dat de applicatie succesvol verbindt met de database via de geïnjecteerde configuratie.

---
id: virt-podman-pods-rootless-docker-verschil
title: Podman versus Docker: daemonless architectuur en rootless pods
category: virtualisatie
subcategory: Containers
description: Vergelijk Podman met Docker op architectuur, rootless beveiliging, Kubernetes-compatibele pods en het genereren van YAML met podman generate kube.
kind: concept
platform: Linux / Podman
difficulty: gemiddeld
tech: [Podman, Docker, Linux]
tags: [podman, docker, daemonless, rootless, pods, kube-yaml, oci, containers]
wp: [B1-K2-W1, P2-K1-W1]
related: [auto-lnx-podman-quadlet-systemd-containers, virt-docker-rootless-mode-beveiliging, containers-versus-vms]
status: practice
errorcodes: []
source: Podman Documentation | https://docs.podman.io/en/latest/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Podman is een OCI-compatibele container-engine die veel dezelfde CLI-commando's biedt als Docker, maar zonder centrale achtergronddaemon draait en standaard rootless werkt. Begrijpen hoe Podman verschilt van Docker en hoe Podman *pods* beheert helpt bij het kiezen van de juiste runtime op RHEL, Rocky Linux, AlmaLinux, Debian en Ubuntu.

## Architectuur en kernbegrippen

Waar Docker een client-serverarchitectuur gebruikt met een centrale `dockerd`-daemon, past Podman een *fork/exec*-model toe. Elke container wordt direct als kindproces onder de aanroepende gebruiker (via `conmon` en `crun`/`runc`) gestart. Bovendien ondersteunt Podman het concept van een **Pod**: een groep containers die dezelfde netwerk- en IPC-namespace delen (net als in Kubernetes) en via `localhost` met elkaar communiceren.

| Kenmerk | Docker Engine | Podman |
| --- | --- | --- |
| Architectuur | Client-server met centrale `dockerd`-daemon | Daemonless (`fork/exec` via `conmon`) |
| Standaard rechten | Root-daemon (Rootless is optionele modus) | Standaard rootless per gebruiker |
| Pods-ondersteuning | Alleen losse containers (of Compose-netwerken) | Native `podman pod` met gedeelde `infra`-container |
| Systemd-integratie | Via `dockerd` restart policies | Direct via systemd Quadlets (`~/.config/containers/systemd/`) |
| Kubernetes-export | Externe tools nodig (bijv. Kompose) | Ingebouwd via `podman generate kube` en `podman play kube` |

## Configuratie en commando's

Maak als gewone gebruiker (zonder `sudo`) een rootless pod aan met poortmapping `8080:80` en start twee containers in diezelfde pod:

```bash change
podman pod create --name webstack -p 8080:80
podman run -d --pod webstack --name web-proxy docker.io/library/nginx:alpine
podman run -d --pod webstack --name app-cache docker.io/library/redis:7-alpine
```

Inspecteer de pod en de draaiende containers (inclusief de automatisch aangemaakte `infra`-container die de namespaces vasthoudt):

```bash safe
podman pod ps
podman ps --pod
```

Exporteer de volledige pod naar een Kubernetes-compatibel YAML-manifest, zodat je deze direct kunt hergebruiken in Kubernetes of met `podman kube play`:

```bash safe
podman generate kube webstack > webstack-kube.yaml
```

## Voorbeeld

Uitvoer van `podman ps --pod` op een rootless Linux-host:

```text output
CONTAINER ID  IMAGE                           COMMAND               CREATED        STATUS        PORTS                 NAMES            POD ID        PODNAME
a91c2f4e10b2  localhost/podman-pause:4.9.3                          2 minutes ago  Up 2 minutes  0.0.0.0:8080->80/tcp  a91c2f4e-infra   e77b3d91c401  webstack
b42d81aa9f03  docker.io/library/nginx:alpine  nginx -g daemon o...  1 minute ago   Up 1 minute   0.0.0.0:8080->80/tcp  web-proxy        e77b3d91c401  webstack
c89e14bc72a1  docker.io/library/redis:7-alp.. redis-server          1 minute ago   Up 1 minute   0.0.0.0:8080->80/tcp  app-cache        e77b3d91c401  webstack
```

Binnen `web-proxy` is Redis direct bereikbaar op `127.0.0.1:6379` omdat beide containers de netwerk-namespace van `webstack` delen.

## Veelvoorkomende fouten

- **Poorten proberen te publiceren op een container in een pod**: Poortmappings (`-p`) moeten bij `podman pod create` worden opgegeven, niet bij `podman run --pod`.
- **Short-name image-fouten (`nginx:alpine`)**: Podman gebruikt `/etc/containers/registries.conf` en staat korte imagenamen niet altijd automatisch toe. Gebruik volledig gekwalificeerde namen zoals `docker.io/library/nginx:alpine`.
- **Bind mounts falen op SELinux-systemen (RHEL/Rocky/Fedora)**: Voeg `:Z` (privé) of `:z` (gedeeld) toe aan de volume-mount (`-v ./html:/usr/share/nginx/html:Z`) voor het juiste SELinux-label.
- **Verwachten dat containers automatisch starten na reboot**: Omdat er geen daemon is, regelt Podman autostart via systemd Quadlets in combinatie met `loginctl enable-linger`.

## Controle achteraf

- Verifieer met `podman info --format '{{.Host.Security.Rootless}}'` dat Podman in rootless modus draait (`true`).
- Test of `curl -I http://localhost:8080` antwoord krijgt van de `web-proxy` in de pod.
- Controleer het gegenereerde `webstack-kube.yaml` op geldige Kubernetes `Pod`-specificaties.

---
id: virt-containerd-nerdctl-crictl-beheer
title: Containerd beheren en troubleshooten met ctr, crictl en nerdctl
category: virtualisatie
subcategory: Containers
description: Inspecteer en troubleshoot containerd rechtstreeks op Linux-hosts en Kubernetes-nodes met de juiste tool: ctr, crictl of nerdctl.
kind: command
platform: Linux / Containerd
difficulty: gevorderd
tech: [containerd, Kubernetes, Linux]
tags: [containerd, ctr, crictl, nerdctl, cri, namespaces, troubleshooting, container-runtime]
wp: [B1-K2-W2, P2-K2-W1]
related: [virt-podman-pods-rootless-docker-verschil, virt-docker-overlay2-schijfruimte-diagnose, containers-versus-vms]
status: practice
errorcodes: []
source: containerd & Kubernetes CRI Documentation | https://kubernetes.io/docs/tasks/debug/debug-cluster/crictl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Sinds Kubernetes Docker-shim heeft uitgefaseerd en ook Docker Engine zelf onder de motorkap `containerd` gebruikt, is `containerd` de standaard low-level container runtime op moderne Linux- en Kubernetes-nodes. Wanneer de Kubernetes API-server of `kubelet` hapert, moet je containers, images en logs rechtstreeks via `crictl`, `ctr` of `nerdctl` kunnen inspecteren.

## Architectuur en kernbegrippen

`containerd` scheidt workloads strikt in **namespaces**. Zonder de juiste namespace lijkt `containerd` leeg, terwijl er wel degelijk productiecontainers draaien. Docker gebruikt de namespace `moby`, Kubernetes gebruikt `k8s.io`, en `ctr`/`nerdctl` gebruiken standaard `default`.

| CLI-tool | Doelgroep en protocol | Standaard namespace | Belangrijkste toepassing |
| --- | --- | --- | --- |
| `ctr` | Low-level debugtool van containerd zelf | `default` (gebruik `-n k8s.io` of `-n moby`) | Nooddiagnose, snapshots en namespaces inspecteren |
| `crictl` | Kubernetes CRI-client (praat via CRI-socket) | `k8s.io` (automatisch) | Troubleshooting op Kubernetes-nodes (`pods`, `logs`, `exec`) |
| `nerdctl` | Docker-compatibele CLI voor containerd | `default` (`--namespace k8s.io` mogelijk) | Dagelijks container- en Compose-beheer zonder `dockerd` |

## Configuratie en commando's

Configureer eerst `/etc/crictl.yaml` op een Kubernetes-node zodat `crictl` direct verbinding maakt met de `containerd`-socket zonder waarschuwingen:

```yaml
runtime-endpoint: unix:///run/containerd/containerd.sock
image-endpoint: unix:///run/containerd/containerd.sock
timeout: 10
debug: false
```

Inspecteer op een Kubernetes-node de draaiende pods, containers en logs rechtstreeks via `crictl` (zelfs als de control plane down is):

```bash safe
crictl pods
crictl ps -a
crictl images
crictl logs --tail=50 <container-id>
```

Gebruik `ctr` om alle `containerd`-namespaces te tonen en taken of images binnen een specifieke namespace (zoals `k8s.io` of `moby`) te bekijken:

```bash safe
ctr namespaces ls
ctr -n k8s.io tasks ls
ctr -n k8s.io images ls -q
```

Met `nerdctl` beheer je containers op een standalone `containerd`-host met vertrouwde Docker-syntaxis, inclusief het bekijken van Kubernetes-containers:

```bash safe
nerdctl --namespace k8s.io ps
nerdctl stats --no-stream
```

## Voorbeeld

Uitvoer van `ctr namespaces ls` en `crictl ps` op een Kubernetes worker-node:

```text output
NAME    LABELS
default
k8s.io

CONTAINER           IMAGE               CREATED             STATE               NAME                ATTEMPT             POD ID              POD
8f3a1c9d2b4e1       6e38f40d628db       3 hours ago         Running             coredns             0                   4a9b1e7c0d212       coredns-7db6d8ff4d-k9x2p
3c1d7e2a5f9b0       a4c3b19e81f20       3 hours ago         Running             kube-proxy          0                   9e2f4b1a6c830       kube-proxy-8m4qt
```

## Veelvoorkomende fouten

- **Lege uitvoer bij `ctr containers ls`**: `ctr` kijkt standaard in namespace `default`. Op een Kubernetes-node moet je `-n k8s.io` meegeven en op een Docker-host `-n moby`.
- **`crictl` waarschuwt over deprecated endpoints**: Zonder `/etc/crictl.yaml` probeert `crictl` meerdere sockets af te lopen. Leg altijd `runtime-endpoint: unix:///run/containerd/containerd.sock` vast.
- **Containers verwijderen met `ctr` op een Kubernetes-node**: `kubelet` start ontbrekende pod-containers direct opnieuw of raakt uit sync. Gebruik `ctr` en `crictl` op Kubernetes-nodes primair voor diagnose, niet als vervanger van `kubectl`.
- **`SystemdCgroup = false` in `/etc/containerd/config.toml`**: Op moderne Linux-distributies met systemd veroorzaakt een mismatch tussen kubelet (`systemd`) en containerd (`cgroupfs`) instabiele pods en herstartlussen.

## Controle achteraf

- Controleer met `systemctl status containerd` dat de runtime-service `active (running)` is zonder foutmeldingen.
- Verifieer met `crictl info` dat `containerd` bereikbaar is via de CRI-socket en dat `systemdCgroup` op `true` staat op Kubernetes-nodes.
- Controleer met `ctr -n k8s.io tasks ls` dat alle verwachte systeempods (`kube-proxy`, CNI, `coredns`) status `RUNNING` hebben.

---
id: virt-docker-seccomp-apparmor-profielen
title: Container-syscalls beperken met Seccomp- en AppArmor-profielen
category: virtualisatie
subcategory: Containers
description: Beperk de kernel-syscalls en bestandsrechten van containers door aangepaste Seccomp- en AppArmor-profielen toe te passen in Docker.
kind: procedure
platform: Docker / Linux
difficulty: gevorderd
tech: [Docker, Linux, AppArmor]
tags: [docker, seccomp, apparmor, syscalls, hardening, security-opt, linux-kernel, container-beveiliging]
wp: [B1-K2-W2, P2-K1-W2]
related: [virt-docker-rootless-mode-beveiliging, virt-docker-user-namespaces-remap, virt-docker-resource-limits-cpu-mem-pids]
status: practice
errorcodes: []
source: Docker Docs - Seccomp and AppArmor security profiles | https://docs.docker.com/engine/security/seccomp/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Containers delen dezelfde Linux-kernel met de host. Hoe minder systeemoproepen (*syscalls*) en bestandspaden een container mag aanroepen, hoe kleiner het aanvalsoppervlak bij een kernel-kwetsbaarheid of applicatie-inbraak. Met **Seccomp** filter je toegestane syscalls en met **AppArmor** beperk je toegang tot paden, netwerk en capabilities.

## Architectuur en kernbegrippen

Docker past standaard al een ingebouwd Seccomp-profiel (dat ruim 40 gevaarlijke syscalls zoals `reboot`, `mount` en `kexec_load` blokkeert) en het standaard AppArmor-profiel `docker-default` toe. Voor kritieke workloads kun je dit verder aanscherpen met eigen profielen via `--security-opt`.

| Mechanisme | Niveau van controle | Configuratieformaat | Docker-vlag |
| --- | --- | --- | --- |
| Seccomp | Filtert Linux-kernel syscalls (`SCMP_ACT_ALLOW` / `SCMP_ACT_ERRNO`) | JSON-profielbestand | `--security-opt seccomp=/pad/profiel.json` |
| AppArmor | Mandatory Access Control (MAC) op bestanden, netwerk en capabilities | Tekstprofiel geladen met `apparmor_parser` | `--security-opt apparmor=<profielnaam>` |
| `no-new-privileges` | Voorkomt escalatie via `setuid`/`setgid`-binaries in de container | Boolean vlag | `--security-opt no-new-privileges:true` |
| `--cap-drop=ALL` | Verwijdert alle Linux capabilities en voegt alleen benodigde toe | CLI / Compose `cap_drop` | `--cap-drop=ALL --cap-add=NET_BIND_SERVICE` |

## Configuratie en commando's

Controleer eerst of zowel Seccomp als AppArmor actief zijn op de Docker-host:

```bash safe
docker info --format '{{.SecurityOptions}}'
aa-status
```

Maak een restrictief AppArmor-profiel `/etc/apparmor.d/docker-nginx-hardened` dat schrijven naar kritieke paden blokkeert en laad dit in de kernel:

```text
#include <tunables/global>

profile docker-nginx-hardened flags=(attach_disconnected,mediate_deleted) {
  #include <abstractions/base>

  network inet tcp,
  network inet6 tcp,
  file,
  deny /etc/shadow r,
  deny /proc/sys/** w,
  deny /sys/** w,
  deny mount,
}
```

Laad het AppArmor-profiel in de Linux-kernel met `apparmor_parser`:

```bash change admin
apparmor_parser -r -W /etc/apparmor.d/docker-nginx-hardened
```

Start de container met het aangepaste AppArmor-profiel, een aangepast Seccomp-profiel (gebaseerd op het officiële Docker-basisprofiel), `no-new-privileges` en minimale capabilities:

```bash change
docker run -d --name web-hardened \
  --read-only \
  --tmpfs /var/cache/nginx \
  --tmpfs /var/run \
  --cap-drop=ALL \
  --cap-add=CHOWN --cap-add=SETGID --cap-add=SETUID --cap-add=NET_BIND_SERVICE \
  --security-opt no-new-privileges:true \
  --security-opt apparmor=docker-nginx-hardened \
  --security-opt seccomp=/etc/docker/seccomp-web.json \
  nginx:alpine
```

## Voorbeeld

Verificatie van de actieve beveiligingsprofielen op de draaiende container via `docker inspect` en `dmesg`:

```text output
AppArmorProfile: docker-nginx-hardened
SecurityOpt: [no-new-privileges:true apparmor=docker-nginx-hardened seccomp=/etc/docker/seccomp-web.json]
[14822.104912] audit: type=1400 audit(1733871200.112:84): apparmor="DENIED" operation="open" profile="docker-nginx-hardened" name="/etc/shadow" pid=21904 comm="cat" requested_mask="r" denied_mask="r"
```

## Veelvoorkomende fouten

- **Gebruik van `seccomp=unconfined` of `--privileged` als snelle fix**: Hiermee schakel je vrijwel alle kernelisolatie uit. Spoor in plaats daarvan de geblokkeerde syscall op met `strace` of audit-logs en voeg alleen die ene syscall toe.
- **AppArmor-profiel wel aanmaken maar niet laden**: Een bestand in `/etc/apparmor.d/` is pas actief na `apparmor_parser -r -W <pad>`. Anders weigert Docker de container te starten.
- **Vergeten van `tmpfs` bij `--read-only`**: Nginx en veel andere applicaties moeten tijdelijke PID- of cachebestanden kunnen schrijven; zonder `--tmpfs` crasht de container direct bij opstarten.
- **Seccomp-profiel van een andere CPU-architectuur overnemen**: Syscall-nummers en -namen verschillen tussen `x86_64` en `arm64`. Controleer altijd het veld `architectures` in het JSON-profiel.

## Controle achteraf

- Controleer met `docker inspect web-hardened --format 'AppArmor={{.AppArmorProfile}} SecOpt={{.HostConfig.SecurityOpt}}'` dat alle profielen actief zijn.
- Test binnen de container of een geblokkeerde actie (zoals lezen van `/etc/shadow` of schrijven in `/etc`) daadwerkelijk `Permission denied` geeft.
- Controleer de kernel-auditlog (`dmesg | grep -i apparmor`) om te verifiëren dat regulier applicatieverkeer geen onbedoelde `DENIED`-meldingen veroorzaakt.

---
id: virt-docker-swarm-versus-kubernetes-klein
title: Docker Swarm voor kleine multi-node clusters versus Kubernetes
category: virtualisatie
subcategory: Containers
description: Beoordeel wanneer Docker Swarm geschikt is voor kleine multi-node clusters, hoe services en overlay-netwerken werken en waar de grenzen liggen ten opzichte van Kubernetes.
kind: concept
platform: Docker / Linux
difficulty: gemiddeld
tech: [Docker, Docker Swarm, Kubernetes]
tags: [docker-swarm, kubernetes, orchestratie, overlay-netwerk, services, raft, cluster, high-availability]
wp: [B1-K2-W1, P2-K1-W1]
related: [virt-docker-secrets-configs-compose, virt-docker-macvlan-ipvlan-netwerken, virtualisatie-docker-healthcheck-restart-policies, containers-versus-vms]
status: practice
errorcodes: []
source: Docker Docs - Swarm mode overview | https://docs.docker.com/engine/swarm/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Niet elke organisatie met drie tot vijf Linux-servers heeft de complexiteit van een volledig Kubernetes-cluster nodig. Docker Swarm is standaard ingebouwd in Docker Engine en biedt binnen enkele minuten multi-node scheduling, rolling updates, secrets en versleutelde overlay-netwerken. Dit artikel legt uit hoe Swarm werkt en wanneer je beter kiest voor Kubernetes (of k3s).

## Architectuur en kernbegrippen

Een Docker Swarm-cluster bestaat uit **Manager-nodes** (die via het Raft-consensusalgoritme de clusterstatus bewaken; altijd een oneven aantal zoals 3 of 5) en **Worker-nodes** die containers (*tasks*) uitvoeren. Via de **Routing Mesh** bereikt verkeer op elke node-IP de juiste container over een ingebouwd VXLAN **overlay-netwerk**.

| Criterium | Docker Swarm | Kubernetes (bijv. k3s / kubeadm) |
| --- | --- | --- |
| Installatie en beheerlast | Minimaal (`docker swarm init`, ingebouwd in Docker) | Hoger (control plane, CNI, Ingress, RBAC, upgrades) |
| Configuratieformaat | Standaard `compose.yaml` met `deploy:`-sectie | Kubernetes YAML-manifesten, Helm charts, Kustomize |
| Autoscaling (HPA/VPA) | Niet standaard ingebouwd (alleen handmatig schalen) | Native Horizontal en Vertical Pod Autoscaler |
| Persistente clusteropslag | Beperkt (vaak NFS/GlusterFS of node-pinning nodig) | Rijke CSI-drivers (Longhorn, Ceph, SAN, Cloud) |
| Ecosysteem en toekomst | Stabiel maar beperkte doorontwikkeling | Industriestandaard met zeer groot ecosysteem |

## Configuratie en commando's

Initialiseer een nieuw Swarm-cluster op de eerste manager-node en vraag het join-token op voor extra managers of workers:

```bash change admin
docker swarm init --advertise-addr 10.10.50.11
docker swarm join-token worker
```

Maak een versleuteld overlay-netwerk aan (IPsec-encryptie op het VXLAN-datavlak) en rol een gerepliceerde stack uit vanaf een `compose.yaml`-bestand:

```bash change admin
docker network create --driver overlay --opt encrypted app_overlay
docker stack deploy -c compose.yaml webprod
```

Inspecteer de cluster-nodes, draaiende services en de verdeling van replica's over de nodes:

```bash safe
docker node ls
docker service ls
docker service ps webprod_web
```

## Voorbeeld

Uitvoer van `docker node ls` en `docker service ls` op een 3-node Docker Swarm-cluster:

```text output
ID                            HOSTNAME   STATUS    AVAILABILITY   MANAGER STATUS   ENGINE VERSION
7x9a1c2e4b8d *                swarm-01   Ready     Active         Leader           27.3.1
3m2f8b1d9a4c                  swarm-02   Ready     Active         Reachable        27.3.1
9k4e7a6c2f1b                  swarm-03   Ready     Active         Reachable        27.3.1

ID             NAME          MODE         REPLICAS   IMAGE          PORTS
p4q8r2s6t0u1   webprod_web   replicated   3/3        nginx:alpine   *:80->80/tcp
```

## Veelvoorkomende fouten

- **Cluster bouwen met 2 manager-nodes**: Bij uitval van 1 manager verliest een 2-node cluster zijn Raft-quorum (`(2/2)+1 = 2`) en kan de Swarm geen nieuwe scheduling meer uitvoeren. Gebruik altijd 1 (test) of 3/5 managers (productie).
- **Verplichte firewallpoorten vergeten**: Swarm vereist TCP `2377` (clusterbeheer), TCP/UDP `7946` (node-communicatie), UDP `4789` (VXLAN overlay) en protocol ESP (`50`) bij `--opt encrypted`.
- **Stateful databases zonder node-constraints draaien**: Verplaatst Swarm een databasecontainer naar een andere node met een lokaal volume, dan start de database met een lege datamap. Pin stateful workloads met `placement.constraints` of gebruik gedeelde opslag.
- **Swarm kiezen voor complexe microservices met autoscaling**: Zodra je fijne RBAC, Custom Resource Definitions (CRD's), GitOps of automatische schaling nodig hebt, loop je snel tegen de grenzen van Swarm aan en is k3s of Kubernetes een betere keuze.

## Controle achteraf

- Controleer met `docker node ls` dat alle nodes op `Ready` en `Active` staan en één manager de rol `Leader` heeft.
- Verifieer met `docker service ls` dat het aantal actieve replica's overeenkomt met het gewenste aantal (`3/3`).
- Test de Routing Mesh door de gepubliceerde poort te benaderen op een node waar geen directe replica draait.
