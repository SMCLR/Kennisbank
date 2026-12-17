---
id: virt-nvidia-container-toolkit
title: GPU's gebruiken in containers met de NVIDIA Container Toolkit
category: virtualisatie
subcategory: Containers
description: Laat zien hoe je een NVIDIA-GPU beschikbaar maakt in Docker- of Podman-containers en dit controleert.
kind: procedure
platform: Linux, Docker, Podman
difficulty: gemiddeld
tech: [NVIDIA, Docker, Podman, CDI]
tags: [nvidia, gpu, container, docker, podman, cuda]
wp: [B1-K1-W2]
status: general
source: NVIDIA | https://www.nvidia.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een container ziet standaard geen GPU. Met de NVIDIA Container Toolkit geef je een container toegang tot de GPU van de host, bijvoorbeeld voor machine learning of transcodering. Je installeert de toolkit, koppelt hem aan de runtime en test het resultaat.

## Voorwaarden

- Een Linux-host met een NVIDIA-GPU.
- Het NVIDIA-stuurprogramma staat op de host. Het CUDA-pakket zelf hoeft niet op de host, dat zit in het containerimage.
- Docker of Podman is al geïnstalleerd.

## Stappen voor Docker

1. Controleer eerst het stuurprogramma op de host.

```bash safe
nvidia-smi
```

2. Installeer het pakket `nvidia-container-toolkit` uit de pakketbron die NVIDIA beschrijft voor jouw distributie.
3. Registreer de runtime in Docker en herstart de daemon.

```bash
sudo nvidia-ctk runtime configure --runtime=docker
sudo systemctl restart docker
```

4. Start een testcontainer met alle GPU's.

```bash safe
docker run --rm --gpus all ubuntu nvidia-smi
```

## Stappen voor Podman

Podman gebruikt CDI (Container Device Interface). Je genereert eerst een specificatie en vraagt het apparaat daarna op naam aan.

```bash
sudo nvidia-ctk cdi generate --output=/etc/cdi/nvidia.yaml
podman run --rm --device nvidia.com/gpu=all ubuntu nvidia-smi
```

## Een deel van de GPU's gebruiken

| Doel | Voorbeeld |
| --- | --- |
| Alle GPU's | `--gpus all` |
| Twee GPU's | `--gpus 2` |
| Een specifieke GPU | `--gpus device=0` |

## Veelgemaakte fouten

- **Stuurprogramma ontbreekt op de host.** Dan werkt `nvidia-smi` ook niet in de container.
- **Daemon niet herstart.** Zonder herstart kent Docker de runtime niet.
- **Image zonder CUDA-bibliotheken.** Een kaal `ubuntu`-image toont wel `nvidia-smi`, maar een CUDA-programma heeft een passend CUDA-image nodig.

## Controle achteraf

1. `nvidia-smi` in de container toont dezelfde GPU's als op de host.
2. `docker info` laat de `nvidia`-runtime zien onder Runtimes.
3. Een container zonder `--gpus` ziet geen GPU, zodat je zeker weet dat de toegang bewust is aangevraagd.

---
id: virt-dockerfile-entrypoint-cmd
title: ENTRYPOINT en CMD in een Dockerfile: verschil, shell- en exec-vorm
category: virtualisatie
subcategory: Containers
description: Verklaart hoe ENTRYPOINT en CMD samenwerken en waarom de exec-vorm belangrijk is voor signalen.
kind: concept
platform: Docker, Podman
difficulty: gemiddeld
tech: [Dockerfile, ENTRYPOINT, CMD]
tags: [dockerfile, entrypoint, cmd, exec-vorm, shell-vorm, signalen]
wp: [B1-K1-W2]
status: general
source: Docker | https://www.docker.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

`ENTRYPOINT` en `CMD` bepalen welk proces een container start. Je leert hoe ze samenwerken, wat het verschil tussen de twee schrijfwijzen is en waarom dat bij stoppen van een container telt.

## Rolverdeling

| Instructie | Betekenis | Overschrijven bij `docker run` |
| --- | --- | --- |
| `ENTRYPOINT` | Het vaste programma van het image | Alleen met `--entrypoint` |
| `CMD` | Standaardargumenten, of het standaardcommando als er geen ENTRYPOINT is | Alles wat je na de imagenaam typt |

Samen vormen ze de commandoregel: eerst ENTRYPOINT, daarachter CMD.

```dockerfile
FROM alpine
ENTRYPOINT ["ping"]
CMD ["-c", "3", "localhost"]
```

`docker run img` voert `ping -c 3 localhost` uit. `docker run img -c 1 example.org` vervangt alleen het CMD-deel.

## Shell-vorm en exec-vorm

| Vorm | Voorbeeld | Gevolg |
| --- | --- | --- |
| Exec (JSON-lijst) | `ENTRYPOINT ["nginx", "-g", "daemon off;"]` | Je programma is proces 1 en krijgt signalen direct |
| Shell | `ENTRYPOINT nginx -g "daemon off;"` | Docker start `/bin/sh -c`; de shell is proces 1 |

Bij `docker stop` stuurt Docker SIGTERM naar proces 1. Staat daar een shell die het signaal niet doorgeeft, dan wacht Docker de time-out af en stuurt SIGKILL. Je programma kan dan niet netjes afsluiten.

In de exec-vorm vindt geen variabelevervanging door een shell plaats. Wil je `$HOME` gebruiken, start dan zelf een shell: `["sh", "-c", "echo $HOME"]`.

## Controleren

```bash safe
docker inspect --format '{{.Config.Entrypoint}} {{.Config.Cmd}}' img
```

## Controle achteraf

1. Je kunt voorspellen welke commandoregel `docker run img extra` uitvoert.
2. `docker stop` duurt bij je eigen image minder dan de standaardtijd van 10 seconden.
3. Je gebruikt de exec-vorm tenzij je bewust een shell nodig hebt.

---
id: virt-container-basisimages
title: Basisimages kiezen: Alpine, Debian-slim, distroless en scratch
category: virtualisatie
subcategory: Containers
description: Vergelijkt veelgebruikte basisimages op grootte, compatibiliteit (musl versus glibc) en debugbaarheid.
kind: reference
platform: Docker, Podman
difficulty: gemiddeld
tech: [Alpine, Debian, distroless, scratch, musl, glibc]
tags: [basisimage, alpine, debian-slim, distroless, scratch, musl]
wp: [B1-K1-W2]
status: general
source: Docker | https://www.docker.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De keuze van het basisimage bepaalt grootte, aanvalsoppervlak en hoe makkelijk je later fouten vindt. Dit overzicht helpt je kiezen op grond van wat je applicatie nodig heeft.

## Vergelijking

| Image | Standaardbibliotheek | Shell en pakketbeheer | Grootte | Foutzoeken |
| --- | --- | --- | --- | --- |
| `debian:bookworm-slim` | glibc | Ja, `apt` | Gemiddeld | Makkelijk |
| `alpine` | musl | Ja, `apk` en BusyBox | Zeer klein | Makkelijk |
| distroless | Afhankelijk van variant | Geen shell, geen pakketbeheer | Klein | Lastig |
| `scratch` | Geen | Niets | Alleen jouw bestanden | Zeer lastig |

## Waar het misgaat

- **musl versus glibc.** Voorgecompileerde binaries, zoals sommige Python-wheels of Node-modules, verwachten glibc. Op Alpine kunnen ze falen of moeten ze opnieuw gebouwd worden.
- **scratch** past bij een statisch gelinkte binary, bijvoorbeeld een Go-programma met `CGO_ENABLED=0`. Je moet CA-certificaten en tijdzonedata zelf meekopiëren als je ze nodig hebt.
- **distroless** heeft geen shell, dus `docker exec -it ... sh` werkt niet.

## Werkwijze

1. Begin met `debian-slim` als je niet zeker weet wat de applicatie nodig heeft.
2. Gebruik een multi-stage build: bouw in een groot image en kopieer het resultaat naar een klein image.

```dockerfile
FROM golang:1.22 AS build
WORKDIR /src
COPY . .
RUN CGO_ENABLED=0 go build -o /app .

FROM scratch
COPY --from=build /app /app
ENTRYPOINT ["/app"]
```

3. Vergelijk de groottes.

```bash safe
docker image ls
```

## Debuggen zonder shell

Start een tijdelijke container die het proces en netwerk van de draaiende container deelt:

```bash
docker run --rm -it --pid=container:mijncontainer --network=container:mijncontainer alpine sh
```

## Controle achteraf

1. De applicatie start en werkt op het gekozen image.
2. Je kunt uitleggen waarom een Python-wheel op Alpine kan falen.
3. Het eindimage bevat geen buildgereedschap meer.

---
id: virt-docker-desktop-alternatieven
title: Alternatieven voor Docker Desktop: Rancher Desktop, Colima en Podman Desktop
category: virtualisatie
subcategory: Containers
description: Zet lokale containeromgevingen voor Windows en macOS naast elkaar op functies en licentie.
kind: reference
platform: Windows, macOS, Linux
difficulty: beginner
tech: [Rancher Desktop, Colima, Podman Desktop, Docker Desktop]
tags: [docker desktop, rancher desktop, colima, podman desktop, licentie, lokaal]
wp: [B1-K1-W2]
status: general
source: Docker | https://www.docker.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op Windows en macOS draaien containers in een lichte Linux-VM. Docker Desktop is daar de bekende oplossing, maar niet de enige. Dit overzicht helpt je een alternatief te kiezen.

## Vergelijking

| Product | Platform | Runtime | Opmerkingen |
| --- | --- | --- | --- |
| Docker Desktop | Windows, macOS, Linux | Docker Engine | Grafisch, uitgebreid; betaalde abonnementen voor grotere organisaties |
| Rancher Desktop | Windows, macOS, Linux | containerd of dockerd (moby), keuze in instellingen | Heeft een ingebouwd Kubernetes (k3s) |
| Colima | macOS en Linux | Docker of containerd, via Lima-VM | Alleen opdrachtregel |
| Podman Desktop | Windows, macOS, Linux | Podman | Grafisch, daemonloos, ook pods |

Controleer de actuele licentievoorwaarden van Docker Desktop zelf; die bepalen of een gratis gebruik in jouw organisatie is toegestaan.

## Kiezen

1. Wil je een grafisch scherm met Kubernetes erbij: Rancher Desktop.
2. Wil je een minimale opdrachtregelomgeving op macOS: Colima.
3. Wil je Podman en geen centrale daemon: Podman Desktop.

## Voorbeeld met Colima

```bash
colima start --cpu 2 --memory 4
docker ps
```

Colima levert een Docker-compatibele socket, dus de gewone `docker`-client werkt.

## Voorbeeld met Podman

```bash safe
podman run --rm docker.io/library/alpine echo hallo
```

## Let op

- Verplaats je een bestaand project, controleer dan of volumes en bind mounts hetzelfde werken.
- Op Windows draaien deze producten meestal via WSL 2.
- Images en containers van het ene product zijn niet automatisch zichtbaar in het andere.

## Controle achteraf

1. `docker version` of `podman version` toont client en server.
2. Een testcontainer start en kan een image ophalen.
3. Je weet welke licentie voor jouw organisatie geldt.

---
id: virt-docker-ipv6
title: IPv6 inschakelen voor Docker-netwerken en containers
category: virtualisatie
subcategory: Containers
description: Laat zien hoe je IPv6 in de daemon en in user-defined netwerken activeert en de bereikbaarheid test.
kind: procedure
platform: Linux, Docker
difficulty: gevorderd
tech: [Docker, IPv6, daemon.json]
tags: [docker, ipv6, netwerk, daemon.json, bridge, subnet]
wp: [B1-K1-W2]
status: general
source: Docker | https://www.docker.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Containers krijgen standaard alleen een IPv4-adres. Je schakelt IPv6 in zodat containers over IPv6 communiceren en bereikbaar zijn.

## Stap 1: daemon instellen

Pas `/etc/docker/daemon.json` aan. Gebruik een eigen subnet; `2001:db8::/32` is gereserveerd voor documentatie, dus vervang het door je eigen prefix.

```json
{
  "ipv6": true,
  "fixed-cidr-v6": "2001:db8:1::/64"
}
```

Herstart daarna de daemon.

```bash
sudo systemctl restart docker
```

## Stap 2: eigen netwerk met IPv6

Op een user-defined netwerk zet je IPv6 per netwerk aan.

```bash
docker network create --ipv6 --subnet 2001:db8:2::/64 netv6
```

## Stap 3: testen

```bash safe
docker run --rm --network netv6 alpine ip -6 addr
docker network inspect netv6 --format '{{.EnableIPv6}}'
```

De eerste regel toont het IPv6-adres van de container. De tweede moet `true` geven.

## Bereikbaarheid van buiten

| Situatie | Wat je nodig hebt |
| --- | --- |
| Container naar internet | Een routeerbaar subnet of NAT66 op de host |
| Internet naar container | Een route naar het containersubnet, of gepubliceerde poorten |
| Alleen host en containers onderling | Een privé-prefix volstaat |

Met een privé-prefix (ULA, `fd00::/8`) gaat verkeer naar het internet niet vanzelf. De ondersteuning voor NAT en gepubliceerde poorten over IPv6 verschilt per Docker-versie; lees daarvoor de documentatie bij jouw versie.

## Firewall

Controleer dat de hostfirewall IPv6 niet blokkeert, bijvoorbeeld met `ip6tables -S` of `nft list ruleset`.

## Controle achteraf

1. De container heeft een IPv6-adres dat in het ingestelde subnet valt.
2. Containers op hetzelfde netwerk bereiken elkaar via IPv6.
3. `ping -6` vanuit de container naar een extern adres werkt, of je weet bewust waarom dat niet kan.

---
id: virt-apptainer-hpc
title: Apptainer (Singularity): containers op HPC- en rekenclusters
category: virtualisatie
subcategory: Containers
description: Beschrijft waarom HPC-omgevingen Apptainer gebruiken en hoe je een SIF-image bouwt en draait.
kind: procedure
platform: Linux, HPC
difficulty: gevorderd
tech: [Apptainer, Singularity, SIF]
tags: [apptainer, singularity, hpc, sif, rootless, cluster]
wp: [B1-K1-W2]
status: general
source: Apptainer | https://apptainer.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op gedeelde rekenclusters mogen gebruikers meestal geen root-daemon starten. Apptainer (voorheen Singularity) draait containers zonder daemon, met dezelfde gebruiker binnen en buiten de container. Je bouwt en draait hier een eigen image.

## Verschil met Docker

| Eigenschap | Docker | Apptainer |
| --- | --- | --- |
| Daemon | Ja | Nee |
| Gebruiker in de container | Vaak root | Dezelfde als buiten |
| Imageformaat | Lagen | Eén bestand (`.sif`) |
| Thuismap en werkmappen | Niet standaard gekoppeld | Standaard beschikbaar |
| Schedulers (zoals Slurm) | Lastig | Past goed |

## Een image ophalen en draaien

```bash
apptainer pull python.sif docker://python:3.12
apptainer exec python.sif python3 --version
apptainer shell python.sif
```

`docker://` laat Apptainer een bestaand Docker-image omzetten naar SIF.

## Een eigen image bouwen

Maak een definitiebestand `mijn.def`.

```text
Bootstrap: docker
From: ubuntu:24.04

%post
    apt-get update && apt-get install -y python3

%runscript
    exec python3 "$@"
```

Bouw en start het.

```bash
apptainer build mijn.sif mijn.def
apptainer run mijn.sif --version
```

## Mappen en GPU's

```bash
apptainer exec --bind /data:/data mijn.sif ls /data
apptainer exec --nv mijn.sif nvidia-smi
```

`--bind` koppelt een hostmap, `--nv` maakt NVIDIA-GPU's beschikbaar.

## Opmerking

Een SIF-bestand is onveranderlijk. Wijzigingen maak je door opnieuw te bouwen, niet door in de container te schrijven.

## Controle achteraf

1. `apptainer exec mijn.sif id` toont jouw eigen gebruikersnaam.
2. Het image start ook zonder root-rechten.
3. Je kunt het `.sif`-bestand naar een ander cluster kopiëren en daar draaien.

---
id: virt-distrobox-toolbx
title: Distrobox en Toolbx: andere Linux-distributies in containers op je werkstation
category: virtualisatie
subcategory: Containers
description: Laat zien hoe je tools uit een andere distributie geïntegreerd gebruikt zonder je host aan te passen.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [Distrobox, Toolbx, Podman, Docker]
tags: [distrobox, toolbx, podman, werkstation, container, distributie]
wp: [B1-K1-W2]
status: general
source: Distrobox | https://distrobox.it/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Distrobox of Toolbx draai je een andere Linux-distributie als container die nauw met je host is verbonden. Je installeert er pakketten in zonder het hostsysteem te veranderen, handig op onveranderlijke systemen zoals Fedora Silverblue.

## Vergelijking

| Eigenschap | Distrobox | Toolbx |
| --- | --- | --- |
| Runtime | Podman, Docker of Lilipod | Podman |
| Distributies | Veel (Ubuntu, Arch, Alpine, Fedora, enzovoort) | Vooral Fedora en verwanten |
| Thuismap gedeeld | Ja | Ja |

De container deelt je thuismap, gebruiker, netwerk en gedeelde onderdelen zoals het display. Het is dus geen veilige afscherming, maar een gemaksomgeving.

## Distrobox gebruiken

```bash
distrobox create --name ubuntu-box --image ubuntu:24.04
distrobox enter ubuntu-box
```

Binnen de box werk je met de pakketbeheerder van die distributie.

```bash
sudo apt update && sudo apt install -y htop
```

Overzicht en opruimen:

```bash safe
distrobox list
```

## Toolbx gebruiken

```bash
toolbox create
toolbox enter
```

## Programma's naar de host exporteren

Vanuit de box maak je een programma beschikbaar in het menu van de host.

```bash
distrobox-export --app firefox
```

## Verwijderen

Waarschuwing: dit verwijdert de container en alles wat je erin buiten je thuismap hebt geïnstalleerd.

```bash
distrobox rm ubuntu-box
```

## Controle achteraf

1. `cat /etc/os-release` binnen de box toont de gekozen distributie, op de host je eigen.
2. Pakketten die je in de box installeert, staan niet in de pakketlijst van de host.
3. Bestanden in je thuismap zijn in beide omgevingen zichtbaar.

---
id: virt-k8s-longhorn
title: Longhorn: gedistribueerde blokopslag voor Kubernetes
category: virtualisatie
subcategory: Kubernetes
description: Verklaart hoe Longhorn volumes over nodes repliceert en hoe je het installeert als StorageClass.
kind: procedure
platform: Kubernetes, Linux
difficulty: gevorderd
tech: [Longhorn, Kubernetes, Helm, iSCSI]
tags: [longhorn, storageclass, pvc, replicatie, helm, blokopslag]
wp: [B1-K1-W3]
status: general
source: Longhorn | https://longhorn.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Longhorn maakt van de lokale schijven van je Kubernetes-nodes gerepliceerde blokopslag. Je leert hoe het werkt, hoe je het installeert en hoe je er een volume van aanvraagt.

## Werking

Voor elk volume draait een eigen controller. Die schrijft naar meerdere replica's op verschillende nodes. Valt één node uit, dan blijft het volume bereikbaar via de overige replica's en bouwt Longhorn de ontbrekende replica elders opnieuw op.

| Begrip | Betekenis |
| --- | --- |
| Volume | Een PVC wordt een Longhorn-volume |
| Replica | Een kopie van de data op een node; standaard drie |
| Snapshot en back-up | Momentopnamen, en kopieën naar externe opslag zoals S3 of NFS |

## Voorwaarden op elke node

- `open-iscsi` is geïnstalleerd en actief.
- Er is vrije schijfruimte; standaard gebruikt Longhorn `/var/lib/longhorn`.
- Het aantal nodes is minstens gelijk aan het aantal replica's.

## Installeren met Helm

```bash
helm repo add longhorn https://charts.longhorn.io
helm repo update
helm install longhorn longhorn/longhorn --namespace longhorn-system --create-namespace
```

## StorageClass en PVC

Na installatie bestaat de StorageClass `longhorn`. Vraag er een volume van aan.

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: data
spec:
  accessModes: [ReadWriteOnce]
  storageClassName: longhorn
  resources:
    requests:
      storage: 5Gi
```

## Controleren

```bash safe
kubectl -n longhorn-system get pods
kubectl get storageclass
kubectl get pvc data
```

## Let op

Een volume met drie replica's gebruikt driemaal de ruimte. Een back-up naar externe opslag blijft nodig, want replicatie beschermt niet tegen het per ongeluk verwijderen van data.

## Controle achteraf

1. Alle pods in `longhorn-system` staan op Running.
2. De PVC heeft de status Bound.
3. Na het uitzetten van een node blijft een pod met het volume bruikbaar op een andere node.

---
id: virt-rancher-multicluster
title: Rancher: meerdere Kubernetes-clusters centraal beheren
category: virtualisatie
subcategory: Kubernetes
description: Beschrijft de functies van Rancher voor clusterbeheer, gebruikers en applicatie-uitrol.
kind: concept
platform: Kubernetes, Rancher
difficulty: gemiddeld
tech: [Rancher, Kubernetes, RKE2, k3s]
tags: [rancher, multicluster, rbac, fleet, clusterbeheer, kubernetes]
wp: [B1-K1-W3]
status: general
source: Rancher | https://www.rancher.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Heb je meerdere Kubernetes-clusters, dan wil je gebruikers, beleid en uitrol op één plek regelen. Rancher is een beheerplatform dat die rol vervult. Je leert wat het doet en hoe je het begint te gebruiken.

## Functies

| Functie | Wat het doet |
| --- | --- |
| Clusters aanmaken | Bouwt clusters met RKE2 of k3s op eigen servers of via een cloudprovider |
| Clusters importeren | Neemt bestaande clusters op, ook van andere distributies |
| Gebruikers en rechten | Koppelt aan een inlogbron zoals Active Directory of LDAP en wijst rollen per cluster of project toe |
| Projecten | Groepeert namespaces met eigen rechten en quota |
| Applicaties | Installeert Helm-charts uit een catalogus |
| Fleet | GitOps-uitrol van configuratie naar veel clusters |
| Monitoring | Optionele installatie van een monitoringstack |

## Architectuur

Rancher draait zelf op een Kubernetes-cluster, het beheercluster. Op elk beheerd cluster draait een agent die verbinding legt met Rancher. Valt Rancher weg, dan blijven de beheerde clusters en hun workloads gewoon draaien; alleen het centrale beheer is dan even weg.

## Een cluster importeren

1. Kies in de webinterface Cluster Management en dan Import Existing.
2. Rancher toont een `kubectl apply`-commando.
3. Voer dat uit op het te importeren cluster.

```bash
kubectl apply -f <url-uit-de-rancher-interface>
```

## Praktische advies

- Draai het beheercluster hoogbeschikbaar en maak back-ups van de Rancher-gegevens.
- Wijs rechten toe aan groepen uit de inlogbron, niet aan losse gebruikers.
- Zet verbindingen met TLS-certificaten die je clients vertrouwen.

## Controleren

```bash safe
kubectl -n cattle-system get pods
```

## Controle achteraf

1. Het geïmporteerde cluster heeft in Rancher de status Active.
2. Een gebruiker uit de inlogbron ziet alleen de clusters waarvoor hij een rol heeft.
3. Je weet wat er gebeurt met de clusters als Rancher tijdelijk niet beschikbaar is.

---
id: virt-k8s-crictl
title: Containers op een Kubernetes-node inspecteren met crictl
category: virtualisatie
subcategory: Kubernetes
description: Laat zien hoe je met crictl pods, containers en images direct op de containerruntime bekijkt.
kind: command
platform: Kubernetes, Linux
difficulty: gemiddeld
tech: [crictl, containerd, CRI-O, CRI]
tags: [crictl, cri, containerd, node, troubleshooting, kubelet]
wp: [B1-K1-W3]
status: general
source: Kubernetes | https://kubernetes.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Soms werkt `kubectl` niet of is het kubelet de oorzaak van een probleem. Met `crictl` praat je op de node rechtstreeks met de containerruntime en zie je welke pods en containers daar echt draaien.

## Voorbereiding

`crictl` gebruikt de CRI-socket van de runtime. Meestal staat die in `/etc/crictl.yaml`.

```yaml
runtime-endpoint: unix:///run/containerd/containerd.sock
image-endpoint: unix:///run/containerd/containerd.sock
```

Bij andere runtimes, zoals CRI-O, is het pad anders. Voer de commando's uit als root.

## Veelgebruikte commando's

| Doel | Commando |
| --- | --- |
| Pods tonen | `crictl pods` |
| Containers tonen | `crictl ps` (met `-a` ook gestopte) |
| Images tonen | `crictl images` |
| Logs lezen | `crictl logs <container-id>` |
| In een container uitvoeren | `crictl exec -it <container-id> sh` |
| Details bekijken | `crictl inspect <container-id>` |
| Resourcegebruik | `crictl stats` |

```bash safe
sudo crictl pods
sudo crictl ps -a
sudo crictl logs <container-id>
```

## Een pod zoeken op naam

```bash safe
sudo crictl pods --name coredns
```

## Image ophalen

```bash
sudo crictl pull registry.k8s.io/pause:3.9
```

## Verschil met docker en nerdctl

`crictl` is bedoeld voor foutzoeken en kent maar een deel van de opties van `docker`. Het toont ook de systeemcontainers die Kubernetes in de namespace `k8s.io` beheert. Pods die je met `crictl runp` handmatig maakt, beheert het kubelet niet en kunnen verstoren; gebruik dat dus niet op een productienode.

## Controle achteraf

1. `crictl ps` toont de containers die ook `kubectl get pods -o wide` voor die node noemt.
2. Je kunt met `crictl logs` het log van een container lezen terwijl `kubectl logs` niet werkt.
3. `crictl images` toont de images die op de node staan.
