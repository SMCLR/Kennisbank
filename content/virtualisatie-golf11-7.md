---
id: virtualisatie-container-runtimes-oci-containerd-runc
title: Container-runtimes uitgelegd: OCI, containerd, CRI-O en runc
category: virtualisatie
subcategory: containers
description: Beschrijft de lagen onder Docker en Kubernetes die containers daadwerkelijk starten en hoe je ze herkent op een host.
kind: concept
platform: Linux
difficulty: gemiddeld
tech: [OCI, containerd, CRI-O, runc]
tags: [oci, containerd, cri-o, runc, runtime, crictl, ctr, kubernetes, docker]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Open Container Initiative | https://opencontainers.org/ | unverified | niet live gecontroleerd (2026-12)
source: containerd | https://containerd.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Onder `docker run` en een Kubernetes-pod zit een keten van programma's. Als je die lagen kent, weet je bij een storing of een migratie waar je moet kijken.

## De lagen

| Laag | Voorbeeld | Taak |
|---|---|---|
| Client | `docker`, `kubectl`, `nerdctl` | Opdracht van de gebruiker |
| Engine of orchestrator | dockerd, kubelet | Beheert containers en nodes |
| High-level runtime | containerd, CRI-O | Haalt images op, beheert opslag en netwerk, start de low-level runtime |
| Low-level runtime | runc, crun | Maakt de container aan met namespaces en cgroups |

De Open Container Initiative (OCI) legt vast hoe een image en een runtime eruitzien. Daardoor werkt een image dat je met Docker bouwt ook op containerd of CRI-O. runc is de referentie-implementatie van de OCI-runtimespecificatie. Kubernetes praat via de Container Runtime Interface (CRI) met containerd of CRI-O. Docker zelf gebruikt containerd, en dat gebruikt runc.

## Wat draait er op deze host?

```bash safe
docker info --format '{{.DefaultRuntime}}'
runc --version
containerd --version
sudo ctr --namespace moby containers ls
```

Op een Kubernetes-node gebruik je `crictl`, het CRI-gereedschap:

```bash safe
sudo crictl info
sudo crictl ps
kubectl get nodes -o wide
```

De kolom `CONTAINER-RUNTIME` in de laatste uitvoer toont per node de runtime en versie.

## Voorbeeld

```text output
NAME      STATUS   ROLES           VERSION   CONTAINER-RUNTIME
node1     Ready    control-plane   v1.30.2   containerd://1.7.18
node2     Ready    <none>          v1.30.2   containerd://1.7.18
```

## Veelvoorkomende fouten

- Aannemen dat `docker ps` ook Kubernetes-containers toont. Die staan in een andere containerd-namespace (meestal `k8s.io`) en zie je met `crictl ps`.
- Op een Kubernetes-node `docker` verwachten. Sinds Kubernetes 1.24 is dockershim verwijderd; de node gebruikt containerd of CRI-O rechtstreeks.
- `ctr` en `crictl` door elkaar halen. `ctr` is een laag gereedschap van containerd, `crictl` spreekt de CRI en hoort bij Kubernetes.
- `crictl` zonder rechten of zonder juiste socket draaien; stel de endpoint in `/etc/crictl.yaml` in als het niet vanzelf werkt.

## Controle achteraf

- `kubectl get nodes -o wide` toont op alle nodes dezelfde, ondersteunde runtime.
- `sudo crictl ps` toont de containers van je pods en geen foutmelding over de socket.
- Je kunt in je eigen woorden uitleggen welke laag de container aanmaakt (runc) en welke de image ophaalt (containerd of CRI-O).

---
id: virtualisatie-namespaces-cgroups-containers-onder-de-motorkap
title: Hoe containers werken: Linux-namespaces, cgroups en overlay-bestandssystemen
category: virtualisatie
subcategory: containers
description: Legt de kernelmechanismen uit die een container van de host scheiden en laat ze zien op een draaiende Docker-container.
kind: concept
platform: Linux
difficulty: gevorderd
tech: [Linux, Docker, cgroups, namespaces]
tags: [namespaces, cgroups, overlayfs, nsenter, unshare, lsns, isolatie, kernel]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Linux man-pages | https://man7.org/linux/man-pages/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een container is geen kleine virtuele machine maar een gewoon Linux-proces met drie kernelmechanismen eromheen. Als je die ziet, snap je waarom containers snel starten en waarom ze de kernel van de host delen.

## De drie bouwstenen

| Mechanisme | Wat het doet | Voorbeeld |
|---|---|---|
| Namespaces | Beperken wat een proces ziet | eigen proceslijst (pid), netwerk (net), mounts (mnt), hostnaam (uts) |
| cgroups | Beperken wat een proces mag gebruiken | geheugen, cpu, aantal processen |
| Overlay-bestandssysteem | Lagen van het image plus een schrijfbare laag | `overlay2` bij Docker |

## Zelf een namespace maken

```bash safe
ls -l /proc/self/ns
lsns
sudo unshare --pid --fork --mount-proc bash
ps aux
exit
```

In de nieuwe shell heeft `bash` procesnummer 1: het ziet alleen zijn eigen proceslijst.

## Een echte container bekijken

```bash change
docker run -d --name demo --memory 256m --cpus 0.5 nginx
PID=$(docker inspect -f '{{.State.Pid}}' demo)
sudo ls -l /proc/$PID/ns
sudo nsenter -t $PID -n ip addr
docker inspect -f '{{.GraphDriver.Data.MergedDir}}' demo
```

Bij cgroups v2 en de systemd-driver staat de geheugenlimiet in een bestand:

```bash safe
stat -fc %T /sys/fs/cgroup
FULL=$(docker inspect -f '{{.Id}}' demo)
cat /sys/fs/cgroup/system.slice/docker-$FULL.scope/memory.max
```

De waarde `268435456` is 256 MiB. Ruim daarna op met `docker rm -f demo`.

## Veelvoorkomende fouten

- Denken dat een container een eigen kernel heeft. Een kernelkwetsbaarheid raakt dus alle containers op de host.
- Het cgroups-pad van een oude cgroups v1-handleiding gebruiken. Controleer eerst met `stat` welke versie actief is (`cgroup2fs` betekent v2).
- `unshare` zonder `--fork` en `--mount-proc` draaien: `ps` toont dan nog de processen van de host.

## Controle achteraf

- `lsns` toont de namespaces van de host en `nsenter` laat het netwerk van de container zien.
- `memory.max` komt overeen met de `--memory`-waarde van het `docker run`-commando.
- De demo-container is verwijderd: `docker ps -a` toont hem niet meer.

---
id: virtualisatie-docker-desktop-windows-wsl2
title: Docker Desktop op Windows met de WSL 2-backend
category: virtualisatie
subcategory: containers
description: Stappenplan voor installatie, resource-instellingen via .wslconfig en veelvoorkomende problemen met Docker Desktop op Windows.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Docker Desktop, WSL 2, Windows]
tags: [docker-desktop, wsl2, wslconfig, windows, vmmem, containers, hyper-v]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: Docker Docs | https://docs.docker.com/desktop/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Docker Desktop draait op Windows de Linux-containers in een lichte WSL 2-omgeving. Je installeert eerst WSL 2, daarna Docker Desktop, en stelt dan in hoeveel geheugen en processoren containers mogen gebruiken.

## Stappen

1. Controleer in het BIOS of virtualisatie aan staat en in Windows of WSL werkt.
2. Installeer Docker Desktop met het installatieprogramma van docker.com en laat de optie voor WSL 2 aangevinkt.
3. Controleer onder Settings > General of Use the WSL 2 based engine aan staat.
4. Zet onder Settings > Resources > WSL integration de Linux-distributies aan waarin je `docker` wilt gebruiken.

```powershell safe
wsl --status
wsl --list --verbose
wsl --version
docker version
```

Test de installatie:

```powershell change
docker run --rm hello-world
```

## Resources beperken

Met de WSL 2-backend bepaalt WSL, niet Docker Desktop, hoeveel geheugen beschikbaar is. Maak het bestand `%UserProfile%\.wslconfig`:

```text
[wsl2]
memory=4GB
processors=2
swap=2GB
```

Laad de wijziging door WSL te herstarten. Alle WSL-distributies en containers stoppen dan.

```powershell change
wsl --shutdown
```

Start daarna Docker Desktop opnieuw.

## Veelvoorkomende fouten

- Het proces `vmmem` of `vmmemWSL` gebruikt veel geheugen: stel `memory` in `.wslconfig` in.
- Docker Desktop meldt dat WSL ontbreekt of verouderd is: werk bij met `wsl --update`.
- Docker start niet, terwijl virtualisatie in het BIOS uit staat: zet virtualisatie aan en start opnieuw.
- `docker: command not found` in een Linux-distributie: zet de integratie voor die distributie aan onder WSL integration.
- Bestanden uit `C:\` in een container gaat traag: werk met projecten in het Linux-bestandssysteem van de distributie.

## Controle achteraf

- `docker run --rm hello-world` toont de welkomsttekst.
- `wsl --list --verbose` toont de distributies met versie 2 en de status Running.
- Task Manager laat na `wsl --shutdown` en herstart een geheugengebruik zien binnen je ingestelde limiet.

---
id: virtualisatie-portainer-containerbeheer
title: Containers beheren via een webinterface met Portainer
category: virtualisatie
subcategory: containers
description: Laat zien hoe je Portainer installeert en containers, stacks en volumes beheert vanuit de browser.
kind: procedure
platform: Linux met Docker
difficulty: beginner
tech: [Portainer, Docker]
tags: [portainer, docker, webinterface, stacks, volumes, beheer, compose]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Portainer | https://www.portainer.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Portainer is zelf een container en geeft je een webinterface voor Docker. Handig voor beheerders die liever klikken dan typen, en om in één oogopslag te zien wat er draait.

## Installatie

Maak een volume voor de gegevens en start Portainer CE:

```bash change
docker volume create portainer_data
docker run -d --name portainer --restart=always \
  -p 9443:9443 \
  -v /var/run/docker.sock:/var/run/docker.sock \
  -v portainer_data:/data \
  portainer/portainer-ce:lts
```

Open daarna `https://<server-ip>:9443`. De eerste keer krijg je een certificaatwaarschuwing, omdat Portainer een zelfondertekend certificaat gebruikt. Maak binnen enkele minuten het beheerdersaccount aan; wacht je te lang, dan blokkeert Portainer de installatie en start je de container opnieuw.

## Dagelijks gebruik

| Onderdeel | Wat je ermee doet |
|---|---|
| Containers | starten, stoppen, logs, console, statistieken |
| Stacks | een Compose-bestand plakken of uploaden en uitrollen |
| Volumes | volumes bekijken, aanmaken en verwijderen |
| Images en Networks | ophalen, opruimen, netwerken inspecteren |

Voor een stack kies je Stacks, daarna Add stack en plak je een Compose-bestand:

```yaml
services:
  web:
    image: nginx:1.27
    ports:
      - "8080:80"
```

## Beveiliging

De Docker-socket in de container geeft Portainer volledige controle over de host. Behandel het beheerdersaccount als root: gebruik een sterk wachtwoord, publiceer poort 9443 niet naar internet en maak voor collega's accounts met beperkte rollen.

## Veelvoorkomende fouten

- Geen volume voor `/data`: na het opnieuw maken van de container zijn gebruikers en stacks weg.
- De setuppagina op tijd niet afgerond: voer `docker restart portainer` uit.
- Een stack beheren die je met `docker compose` op de opdrachtregel hebt gemaakt: Portainer kan die alleen beperkt aanpassen.

## Controle achteraf

- `docker ps` toont `portainer` met status Up.
- In de webinterface staat de lokale omgeving als Up en zie je je containers.
- De uitgerolde stack bereik je via `http://<server-ip>:8080`.

---
id: virtualisatie-podman-basis-pods-rootless
title: Podman-basis: daemonloos werken, pods en Docker-compatibiliteit
category: virtualisatie
subcategory: containers
description: Introduceert Podman en de verschillen met Docker in dagelijks gebruik, inclusief rootless containers en pods.
kind: concept
platform: Linux
difficulty: gemiddeld
tech: [Podman, Linux]
tags: [podman, rootless, pods, daemonloos, docker-compatibel, subuid, kube]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Podman | https://podman.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Podman draait containers zonder een permanente achtergronddaemon en standaard zonder root-rechten. De opdrachten lijken sterk op die van Docker, dus de overstap is klein.

## Verschillen met Docker

| Onderwerp | Docker | Podman |
|---|---|---|
| Daemon | dockerd draait permanent | geen daemon; elke container is een eigen proces |
| Rechten | standaard via root-daemon | standaard rootless mogelijk |
| Groepering | via Compose | pods, zoals in Kubernetes |
| Opdrachten | `docker ...` | `podman ...` met dezelfde opties |

## Basisgebruik

Gebruik bij het ophalen een volledige imagenaam, omdat Podman anders vraagt uit welke registry het image komt:

```bash change
podman run -d --name web -p 8080:80 docker.io/library/nginx
podman ps
podman logs web
alias docker=podman
```

Rootless containers gebruiken een reeks gebruikers-ID's uit `/etc/subuid` en `/etc/subgid`. Controleer of je gebruiker daar staat:

```bash safe
grep "$USER" /etc/subuid /etc/subgid
podman info --format '{{.Host.Security.Rootless}}'
```

## Pods

Een pod deelt netwerk tussen containers, net als in Kubernetes. Poorten publiceer je op de pod:

```bash change
podman pod create --name app -p 8080:80
podman run -d --pod app --name web docker.io/library/nginx
podman pod ps
podman generate kube app > app.yaml
```

Het bestand `app.yaml` kun je met `podman play kube app.yaml` opnieuw laten uitrollen, of als uitgangspunt voor Kubernetes gebruiken.

## Veelvoorkomende fouten

- Een rootless container die poort 80 wil gebruiken, krijgt `permission denied`. Gebruik een poort boven 1024 of verlaag `net.ipv4.ip_unprivileged_port_start`.
- Tools die de Docker-socket verwachten, vinden niets. Zet de gebruikerssocket aan met `systemctl --user enable --now podman.socket`.
- Containers stoppen bij uitloggen. Laat ze draaien met `loginctl enable-linger <gebruiker>`.

## Controle achteraf

- `podman ps` toont de container en `curl http://localhost:8080` geeft de nginx-pagina.
- `podman info` meldt rootless `true` voor je gewone gebruiker.
- `podman pod ps` toont de pod met zijn containers.

---
id: virtualisatie-incus-lxd-systeemcontainers
title: Systeemcontainers en VM's beheren met Incus (LXD)
category: virtualisatie
subcategory: containers
description: Beschrijft systeemcontainers die zich als volledige Linux-machines gedragen, en het beheer ervan met Incus.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [Incus, LXD, Linux]
tags: [incus, lxd, systeemcontainer, lxc, vm, images, snapshot, limits]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Incus | https://linuxcontainers.org/incus/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een systeemcontainer draait een volledig besturingssysteem met init en meerdere diensten, maar deelt de kernel van de host. Incus beheert zulke containers en ook gewone virtuele machines met dezelfde opdrachten. Incus is een voortzetting van LXD.

## Verschil met een applicatiecontainer

| Eigenschap | Docker-container | Incus-systeemcontainer |
|---|---|---|
| Inhoud | één proces of applicatie | volledige Linux-omgeving |
| Levensduur | vervangbaar, vaak kortlevend | langlopend, zoals een server |
| Beheer | image opnieuw bouwen | binnenin bijwerken met `apt` |

## Starten en beheren

Initialiseer Incus één keer en voeg je gebruiker toe aan de beheersgroep:

```bash change admin
sudo incus admin init
sudo usermod -aG incus-admin $USER
```

Log opnieuw in en maak een container en een VM:

```bash change
incus launch images:debian/12 web01
incus launch images:debian/12 vm01 --vm
incus list
incus exec web01 -- bash
```

Limieten en momentopnamen:

```bash change
incus config set web01 limits.cpu=2 limits.memory=1GiB
incus snapshot create web01 voor-update
incus snapshot list web01
```

Bestanden kopieer je met `incus file push` en `incus file pull`.

## Opruimen

Dit verwijdert de container en alle gegevens erin definitief:

```bash danger
incus delete web01 --force
```

## Veelvoorkomende fouten

- Een VM starten op een host zonder hardwarevirtualisatie: containers werken dan wel, VM's niet.
- Opdrachten van het oude LXD uitvoeren. Bij LXD heet het gereedschap `lxc`, bij Incus `incus`.
- Vergeten dat een container de kernel van de host deelt: een Windows-gast kan dus alleen als VM.

## Controle achteraf

- `incus list` toont `web01` en `vm01` met status RUNNING en een IP-adres.
- `incus config show web01` bevat de ingestelde limieten.
- `incus snapshot list web01` toont de snapshot `voor-update`.

---
id: virtualisatie-docker-swarm-basis
title: Docker Swarm: services en stacks over meerdere hosts
category: virtualisatie
subcategory: containers
description: Legt uit hoe je een Swarm-cluster opzet, services schaalt en stacks uitrolt.
kind: procedure
platform: Linux met Docker
difficulty: gemiddeld
tech: [Docker, Docker Swarm]
tags: [swarm, service, stack, replicas, overlay, node, drain, orkestratie]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Docker Docs | https://docs.docker.com/engine/swarm/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Docker Swarm koppelt meerdere Docker-hosts tot één cluster. Je beschrijft een service met een aantal replica's en Swarm verdeelt en bewaakt de containers.

## Poorten tussen de nodes

| Poort | Gebruik |
|---|---|
| 2377/tcp | clusterbeheer |
| 7946/tcp en udp | communicatie tussen nodes |
| 4789/udp | overlay-netwerkverkeer |

## Cluster opzetten

Op de eerste node (manager):

```bash change
docker swarm init --advertise-addr 192.168.10.11
docker swarm join-token worker
```

Plak het getoonde `docker swarm join`-commando met token op de andere nodes. Controleer:

```bash safe
docker node ls
```

## Services en stacks

```bash change
docker service create --name web --replicas 3 -p 8080:80 nginx:1.27
docker service ls
docker service ps web
docker service scale web=5
docker service update --image nginx:1.27.1 web
```

Een stack rolt meerdere services uit met een Compose-bestand:

```yaml
services:
  web:
    image: nginx:1.27
    ports:
      - "8080:80"
    deploy:
      replicas: 3
```

```bash change
docker stack deploy -c stack.yml demo
docker stack services demo
```

Haal een node leeg voor onderhoud met `docker node update --availability drain <node>`.

## Een node verlaten

Dit haalt de node uit het cluster en kan op de laatste manager het cluster vernietigen:

```bash danger
docker swarm leave --force
```

## Veelvoorkomende fouten

- Een enkele manager: valt die uit, dan kun je het cluster niet meer beheren. Gebruik drie managers.
- Poort 7946 of 4789 geblokkeerd: containers op verschillende nodes bereiken elkaar niet.
- `build:` in het stackbestand: Swarm bouwt niet, gebruik een image uit een registry.

## Controle achteraf

- `docker node ls` toont alle nodes met status Ready.
- `docker service ls` toont `3/3` of `5/5` replica's.
- Een bezoek aan elke node op poort 8080 geeft de nginx-pagina.

---
id: virtualisatie-docker-save-load-offline-images
title: Containerimages offline overzetten met docker save, load en export
category: virtualisatie
subcategory: containers
description: Laat zien hoe je images verplaatst naar systemen zonder internettoegang, en wat het verschil is met export en import.
kind: procedure
platform: Linux en Windows met Docker
difficulty: beginner
tech: [Docker]
tags: [docker-save, docker-load, docker-export, docker-import, offline, airgap, tar]
wp: [B1-K1-W2, B1-K2-W2]
status: general
source: Docker Docs | https://docs.docker.com/reference/cli/docker/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een server in een afgesloten netwerk kan geen image ophalen uit een registry. Met `docker save` maak je op een machine met internet een bestand, dat je via een USB-stick of beheerhost overzet en daar laadt.

## Image overzetten

Op de machine met internet:

```bash change
docker pull nginx:1.27
docker save -o nginx-1.27.tar nginx:1.27
sha256sum nginx-1.27.tar
```

Meerdere images in één bestand, of gecomprimeerd:

```bash change
docker save -o set.tar nginx:1.27 redis:7
docker save nginx:1.27 | gzip > nginx-1.27.tar.gz
```

Kopieer het bestand en noteer de checksum. Op de offline machine:

```bash change
sha256sum nginx-1.27.tar
docker load -i nginx-1.27.tar
docker image ls
```

`docker load` leest ook een `.tar.gz`-bestand.

## save of export?

| Opdracht | Bron | Bevat | Terug met |
|---|---|---|---|
| `docker save` | image | alle lagen, tags en metadata | `docker load` |
| `docker export` | container | alleen het bestandssysteem, geen volumes | `docker import` |

```bash change
docker export web > web-fs.tar
docker import web-fs.tar web:ingelezen
```

Een geïmporteerd image verliest zijn `CMD`, poorten en omgevingsvariabelen. Geef die zo nodig mee bij `docker run`.

## Veelvoorkomende fouten

- `docker export` gebruiken om een image te verplaatsen: tags en geschiedenis gaan verloren.
- Bij `docker save` de tag weglaten, waardoor het image bij het laden zonder naam binnenkomt.
- Een image voor een andere processorarchitectuur overzetten (bijvoorbeeld arm64 naar amd64): het start dan niet.
- Vergeten dat gegevens in volumes niet in het image of de export zitten.

## Controle achteraf

- `sha256sum` geeft op beide machines dezelfde waarde.
- `docker image ls` toont `nginx` met tag `1.27`.
- `docker run --rm nginx:1.27 nginx -v` werkt zonder internettoegang.

---
id: virtualisatie-kubernetes-namespaces-resourcequota-limitrange
title: Kubernetes-namespaces afbakenen met ResourceQuota en LimitRange
category: virtualisatie
subcategory: kubernetes
description: Beschrijft hoe je resourcegebruik per team of omgeving begrenst met een quota en standaardwaarden per container.
kind: procedure
platform: Kubernetes
difficulty: gemiddeld
tech: [Kubernetes, kubectl]
tags: [namespace, resourcequota, limitrange, requests, limits, multi-tenant, kubectl]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: Kubernetes Docs | https://kubernetes.io/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een namespace scheidt namen, maar begrenst niets. Met een ResourceQuota stel je een plafond voor de hele namespace in en met een LimitRange geef je containers standaardwaarden en grenzen. Zo kan één team het cluster niet leegtrekken.

## Namespace en quota

```bash change
kubectl create namespace team-a
```

```yaml
apiVersion: v1
kind: ResourceQuota
metadata:
  name: compute-quota
spec:
  hard:
    requests.cpu: "4"
    requests.memory: 8Gi
    limits.cpu: "8"
    limits.memory: 16Gi
    pods: "20"
```

## LimitRange

Zodra een quota op cpu of geheugen staat, moeten pods requests en limits opgeven. Een LimitRange vult die automatisch in:

```yaml
apiVersion: v1
kind: LimitRange
metadata:
  name: container-defaults
spec:
  limits:
    - type: Container
      defaultRequest:
        cpu: 100m
        memory: 128Mi
      default:
        cpu: 500m
        memory: 512Mi
      max:
        cpu: "1"
        memory: 1Gi
```

Pas beide toe en bekijk het verbruik:

```bash change
kubectl apply -f quota.yaml -n team-a
kubectl apply -f limitrange.yaml -n team-a
kubectl describe resourcequota compute-quota -n team-a
kubectl describe limitrange container-defaults -n team-a
```

## Veelvoorkomende fouten

- Een pod zonder requests en limits wordt geweigerd met een melding dat de limiet moet worden opgegeven. Maak eerst de LimitRange aan.
- De melding `exceeded quota` betekent dat het plafond bereikt is. Verhoog de quota of ruim pods op.
- De LimitRange geldt alleen voor nieuwe pods; bestaande pods behouden hun waarden.
- Quota's en LimitRange in de verkeerde namespace aanmaken: vergeet `-n team-a` niet.

## Controle achteraf

- `kubectl describe resourcequota -n team-a` toont de kolommen Used en Hard.
- Een pod zonder resource-opgave in `team-a` krijgt de standaardwaarden: controleer met `kubectl get pod <naam> -n team-a -o yaml`.
- Een pod met een limiet boven `max` wordt afgewezen.

---
id: virtualisatie-kubernetes-daemonset-job
title: Kubernetes DaemonSet en Job: workloads per node en eenmalige taken
category: virtualisatie
subcategory: kubernetes
description: Verklaart wanneer je een DaemonSet of Job gebruikt in plaats van een Deployment.
kind: concept
platform: Kubernetes
difficulty: gemiddeld
tech: [Kubernetes, kubectl]
tags: [daemonset, job, cronjob, deployment, node, backoffLimit, kubectl]
wp: [B1-K2-W1, B1-K3-W2]
status: general
source: Kubernetes Docs | https://kubernetes.io/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Deployment houdt een vast aantal pods draaiende. Soms wil je iets anders: op elke node precies één pod, of een taak die klaar is zodra hij gelukt is.

## Welke workload kies je?

| Behoefte | Object | Voorbeeld |
|---|---|---|
| Altijd draaiende app met replica's | Deployment | webserver |
| Eén pod per node | DaemonSet | logverzamelaar, monitoringagent |
| Taak die eindigt | Job | databaseback-up, migratie |
| Taak op een tijdschema | CronJob | nachtelijke back-up |

## DaemonSet

Een DaemonSet start automatisch een pod op nieuwe nodes. Control-plane-nodes hebben een taint, dus voor die nodes is een toleration nodig:

```yaml
apiVersion: apps/v1
kind: DaemonSet
metadata:
  name: node-info
spec:
  selector:
    matchLabels:
      app: node-info
  template:
    metadata:
      labels:
        app: node-info
    spec:
      tolerations:
        - key: node-role.kubernetes.io/control-plane
          operator: Exists
          effect: NoSchedule
      containers:
        - name: info
          image: busybox:1.36
          command: ["sh", "-c", "hostname; sleep 3600"]
```

## Job

```yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: backup
spec:
  backoffLimit: 3
  ttlSecondsAfterFinished: 600
  template:
    spec:
      restartPolicy: Never
      containers:
        - name: backup
          image: busybox:1.36
          command: ["sh", "-c", "echo back-up klaar"]
```

```bash change
kubectl apply -f daemonset.yaml -f job.yaml
kubectl get ds node-info
kubectl wait --for=condition=complete job/backup --timeout=120s
kubectl logs job/backup
```

## Veelvoorkomende fouten

- Bij een Job `restartPolicy: Always` gebruiken: dat is niet toegestaan, kies `Never` of `OnFailure`.
- Geen `backoffLimit` bedenken: een falende Job blijft zonder grens opnieuw proberen tot de standaardlimiet.
- Een DaemonSet missen op de control-plane-nodes door een ontbrekende toleration.
- Een eenmalige taak als Deployment draaien: de pod herstart na afronden steeds.

## Controle achteraf

- `kubectl get ds node-info` toont DESIRED gelijk aan READY (één pod per node).
- `kubectl get job backup` toont COMPLETIONS `1/1`.
- Na de `ttlSecondsAfterFinished` verdwijnt de Job en zijn pod vanzelf.
