---
id: virtualisatie-vmware-vswitch-promiscuous-mac-forged-transmits
title: "VMware vSwitch beveiligingsbeleid: Promiscuous Mode, MAC Address Changes en Forged Transmits"
category: virtualisatie
subcategory: VMware vSphere
description: "Uitleg en configuratie van de drie standaard vSwitch-beveiligingsinstellingen in VMware ESXi voor veilige laag-2-netwerksegmentatie."
kind: concept
platform: VMware ESXi
difficulty: gemiddeld
tech: [VMware, ESXi, vSphere]
tags: [vmware, esxi, vswitch, portgroup, security policy, promiscuous mode, mac address changes, forged transmits, netwerkbeveiliging, nested virtualization, layer 2, ids]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [vsphere-netwerk-vswitch-portgroup, esxi-cli-esxcli-vim-cmd, virtualisatie-vmware-esxi-ntp-tijdsynchronisatie-beheer]
status: practice
errorcodes: []
source: "Broadcom VMware vSphere Networking | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)"
---

## Doel

Op een VMware ESXi Standard vSwitch (en op individuele portgroups) bepalen drie laag-2-beveiligingsinstellingen welk netwerkverkeer een virtuele netwerkkaart (vNIC) mag ontvangen of verzenden. Met een strikt beleid voorkom je dat een gecompromitteerde VM verkeer van buren afluistert of zich met een vervalst MAC-adres voordoet als een andere server.

## De drie beveiligingsinstellingen van een vSwitch

Elke standaard vSwitch heeft een default security policy. Portgroups nemen dit beleid standaard over, maar kunnen een afwijkende waarde instellen (override) voor specifieke workloads zoals een IDS-sensor of nested ESXi-host.

| Instelling | Standaardwaarde (ESXi) | Wat gebeurt er bij Reject? | Wanneer uitzondering (Accept) nodig? | Belangrijkste risico bij Accept |
| --- | --- | --- | --- | --- |
| Promiscuous Mode | Reject | vNIC ontvangt alleen frames voor eigen MAC, broadcast en multicast | Netwerkmonitoring, IDS/IPS, packet capture-VM | VM kan al het verkeer binnen dezelfde portgroup of VLAN meelezen |
| MAC Address Changes | Reject | Als het gast-OS het MAC-adres wijzigt t.o.v. het `.vmx`-adres, stopt inkomend verkeer | Clusters met virtuele MAC (bijv. Microsoft NLB, bepaalde HA-firewalls) | Gast-OS kan inkomend verkeer omleiden door MAC aan te passen |
| Forged Transmits | Reject | Uitgaande frames waarvan het bron-MAC afwijkt van het `.vmx`-adres worden gedropt | Nested hypervisors (ESXi/KVM in een VM), software bridges, LB-clusters | ARP/MAC-spoofing vanaf een gecompromitteerde VM |

***

## Beleid controleren en aanpassen via ESXCLI

Pas uitzonderingen bij voorkeur nooit op de hele vSwitch toe, maar uitsluitend op een aparte portgroup met een eigen VLAN. Controleer eerst de huidige instellingen op zowel vSwitch- als portgroup-niveau.

```bash safe
# Huidig beveiligingsbeleid van vSwitch0 bekijken
esxcli network vswitch standard policy security get --vswitch-name=vSwitch0

# Beveiligingsbeleid van een specifieke portgroup bekijken
esxcli network vswitch standard portgroup policy security get --portgroup-name="PG-Nested-Lab"
```

Moet een geïsoleerde lab-portgroup (bijvoorbeeld voor nested virtualisatie) uitgaande frames van onderliggende VM's doorlaten, schakel dan gericht alleen de benodigde opties op die ene portgroup in.

```bash change admin
# Alleen op de lab-portgroup Forged Transmits en MAC Changes toestaan
esxcli network vswitch standard portgroup policy security set \
  --portgroup-name="PG-Nested-Lab" \
  --allow-promiscuous=false \
  --allow-mac-change=true \
  --allow-forged-transmits=true
```

## Voorbeeld

Na het instellen van de override op `PG-Nested-Lab` controleer je met `get` of `Allow Promiscuous` uit blijft staan en de overige vlaggen actief zijn:

```text output
[root@esxi01:~] esxcli network vswitch standard portgroup policy security get --portgroup-name="PG-Nested-Lab"
   Allow Promiscuous: false
   Allow MAC Address Change: true
   Allow Forged Transmits: true
   Override Allow Promiscuous: true
   Override Allow MAC Address Change: true
   Override Allow Forged Transmits: true
```

## Veelvoorkomende fouten

- **Beleid op vSwitch-niveau op Accept zetten**: Alle portgroups zonder expliciete override erven direct het onveilige beleid, inclusief productie- en management-VLAN's.
- **Alleen Forged Transmits aanpassen bij nested ESXi**: Zonder `Promiscuous Mode` (of `MAC Learning` op een Distributed Switch) bereiken retourframes de geneste VM's soms niet, waardoor pings wel vertrekken maar antwoorden nooit aankomen.
- **MAC-adres in Windows/Linux aanpassen zonder uitzondering**: Bij `MAC Address Changes: Reject` verliest de VM direct al het inkomende verkeer zodra het gast-OS het MAC overschrijft.
- **Vergeten van een eigen VLAN voor monitoring-VM's**: Een portgroup met `Promiscuous Mode: Accept` hoort strikt gescheiden te blijven van reguliere gebruikers-VM's.

## Controle achteraf

- Controleer dat de standaard vSwitch alle drie de opties op `false` (`Reject`) heeft staan.
- Verifieer met `esxcli network vswitch standard portgroup list` dat alleen geautoriseerde VM's aan de uitzonderings-portgroup zijn gekoppeld.
- Test de netwerkverbinding van de doel-VM (bijvoorbeeld `ping` en ARP-resolutie) en documenteer waarom de uitzondering in het wijzigingsbeheer nodig is.
---
id: virtualisatie-vmware-esxi-ntp-tijdsynchronisatie-beheer
title: "Tijdsynchronisatie en NTP configureren en beheren op VMware ESXi"
category: virtualisatie
subcategory: VMware vSphere
description: "Configureer en controleer NTP-tijdsynchronisatie op ESXi-hosts om Kerberos-, Active Directory- en logproblemen te voorkomen."
kind: procedure
platform: VMware ESXi
difficulty: gemiddeld
tech: [VMware, ESXi, NTP]
tags: [vmware, esxi, ntp, ntpd, tijdsynchronisatie, time sync, kerberos, active directory, esxcli, firewall, logging, stratum]
wp: [B1-K2-W1, B1-K2-W2]
related: [esxi-cli-esxcli-vim-cmd, vsphere-netwerk-vswitch-portgroup, virtualisatie-vmware-vswitch-promiscuous-mac-forged-transmits]
status: practice
errorcodes: []
source: "Broadcom VMware ESXi Time Configuration | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)"
---

## Doel

Een afwijkende systeemklok op een VMware ESXi-host veroorzaakt lastig te herleiden storingen: Kerberos-authenticatie mislukt bij meer dan 5 minuten afwijking, TLS-certificaten lijken ongeldig en logregels tussen hosts en vCenter sluiten niet meer op elkaar aan. Met deze procedure stel je betrouwbare NTP-synchronisatie in en verifieer je de actieve tijdbron.

## Belangrijke onderdelen van ESXi-tijdsynchronisatie

ESXi gebruikt standaard de `ntpd`-daemon met UDP-poort 123. Gebruik bij voorkeur minimaal twee interne tijdservers (zoals je domeincontrollers of een centrale interne NTP-appliance) zodat de klok stabiel blijft bij uitval van één bron.

| Onderdeel | Functie op ESXi | Aandachtspunt voor beheer |
| --- | --- | --- |
| Systeemklok (UTC) | ESXi draait intern altijd op UTC | Tijdzoneconversie gebeurt alleen in de client of het gast-OS |
| `ntpd`-service | Synchroniseert de hostklok continu in kleine stapjes | Startbeleid altijd op `on` (Start and stop with host) zetten |
| Firewallregel `ntpClient` | Laat uitgaand UDP/123-verkeer vanaf ESXi toe | Moet expliciet ingeschakeld zijn op de ESXi-firewall |
| VMware Tools tijdopties | Kan gast-VM's gelijkzetten bij boot/resume | Voorkom dubbele sync bij AD-domeinleden; laat Windows via domein-NTP lopen |

***

## NTP controleren en configureren via ESXCLI

Controleer eerst de huidige hosttijd, de ingestelde NTP-servers en de firewallstatus.

```bash safe
# Huidige UTC-tijd en NTP-configuratie bekijken
esxcli system time get
esxcli system ntp get

# Controleren of de ntpClient-firewallregel actief is
esxcli network firewall ruleset list --ruleset-id=ntpClient
```

Voeg vervolgens de betrouwbare interne NTP-servers toe, open de firewallregel, activeer het automatische opstartbeleid en herstart de NTP-service.

```bash change admin
# Interne NTP-servers instellen en NTP inschakelen
esxcli system ntp set --server=10.10.0.10 --server=10.10.0.11 --enabled=true

# Firewallregel voor uitgaande NTP-verzoeken activeren
esxcli network firewall ruleset set --ruleset-id=ntpClient --enabled=true

# Service automatisch laten starten met host en direct herstarten
chkconfig ntpd on
/etc/init.d/ntpd restart
```

Beheer je meerdere hosts, dan kun je dezelfde instellingen met PowerCLI controleren en uitrollen (of in de vSphere Client onder de tijdconfiguratie van de host):

```powershell safe
Get-VMHost | Select-Object Name, @{N="NTP";E={(Get-VMHostNtpServer -VMHost $_) -join ", "}}
```

```powershell change
Add-VMHostNtpServer -VMHost "esxi01.contoso.local" -NtpServer "10.10.0.10","10.10.0.11"
Get-VMHostService -VMHost "esxi01.contoso.local" | Where-Object { $_.Key -eq "ntpd" } | Set-VMHostService -Policy On
Get-VMHostService -VMHost "esxi01.contoso.local" | Where-Object { $_.Key -eq "ntpd" } | Start-VMHostService
```

Gebruik op alle hosts en op vCenter dezelfde tijdbronnen, bij voorkeur twee of drie. Zet de tijd van een draaiende host niet handmatig ver terug of vooruit; dat kan HA, taken en certificaten verstoren.

## Voorbeeld

Na ongeveer 1 tot 2 minuten controleer je met `ntpq -p` of ESXi daadwerkelijk synchroniseert. Het sterretje (`*`) voor het IP-adres geeft de actief gekozen tijdbron aan:

```text output
[root@esxi01:~] ntpq -p
     remote           refid      st t when poll reach   delay   offset  jitter
==============================================================================
*10.10.0.10      193.79.237.14    2 u   24   64  377    0.412   -0.184   0.095
+10.10.0.11      193.79.237.14    2 u   19   64  377    0.498   -0.221   0.110
```

De waarde `reach 377` (octaal) betekent dat de laatste acht polls achter elkaar zijn geslaagd; `offset` staat in milliseconden.

## Veelvoorkomende fouten

- **Grote initiele klokafwijking (> 1000 seconden)**: `ntpd` weigert de tijd in één grote sprong te corrigeren en stopt. Zet de tijd in dat geval eerst grofweg goed met `esxcli system time set` voordat je `ntpd` start.
- **Startbeleid op Manual laten staan**: Na een herstart of update van de ESXi-host start `ntpd` niet automatisch op, waardoor de klok langzaam wegloopt.
- **UDP-poort 123 geblokkeerd door netwerkfirewall**: In `ntpq -p` blijft `reach` op `0` staan en verschijnt er geen `*` voor een server.
- **Host-tijd synchroniseren met een virtuele DC op dezelfde host**: Bij een koude herstart van het hele cluster ontstaat een kip-ei-probleem als ESXi wacht op een VM die nog moet opstarten; voeg daarom een fysieke of externe backup-tijdbron toe.

## Controle achteraf

- Controleer met `esxcli system ntp get` dat `Enabled: true` staat en alle verwachte NTP-servers vermeld zijn.
- Controleer met `ntpq -p` dat minstens één peer het `*`-teken heeft en `reach` oploopt richting `377`.
- Verifieer met `/etc/init.d/ntpd status` en `chkconfig --list ntpd` dat de daemon draait en bij herstart automatisch meekomt.
---
id: virtualisatie-kvm-qcow2-snapshots-backing-files-uitleg
title: "KVM QCOW2-snapshots en backing files: werking en beheer met qemu-img"
category: virtualisatie
subcategory: KVM
description: "Begrijp hoe QCOW2 copy-on-write overlays, backing files en snapshots in Linux KVM werken en hoe je ze veilig beheert."
kind: concept
platform: Linux KVM
difficulty: gevorderd
tech: [KVM, QEMU, Linux]
tags: [kvm, qemu, qcow2, snapshot, backing file, overlay, copy-on-write, virsh, qemu-img, storage, blockcommit, linux]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [kvm-libvirt-virsh-basis, virtualisatie-vmware-vswitch-promiscuous-mac-forged-transmits, virtualisatie-docker-build-cache-multistage-kleine-images]
status: practice
errorcodes: []
source: "QEMU Disk Images Documentation | https://www.qemu.org/docs/master/tools/qemu-img.html | unverified | niet live gecontroleerd (2026-12)"
---

## Doel

In Linux KVM/QEMU is `qcow2` (QEMU Copy-On-Write v2) het standaard schijfformaat voor virtuele machines. Dankzij thin provisioning, backing files en snapshots kun je snel kloon-VM's uitrollen of wijzigingen testen zonder de volledige schijf te dupliceren. Dit artikel legt uit hoe een backing chain werkt en hoe je schijfbestanden veilig inspecteert en samenvoegt.

## Werking van copy-on-write en backing chains

Bij copy-on-write (CoW) blijft de oorspronkelijke basisschijf (de **backing file**) strikt alleen-lezen. Nieuwe of gewijzigde blokken worden weggeschreven naar een nieuw **overlay-bestand**. Wanneer de VM een blok leest dat nog niet in de overlay staat, haalt QEMU dat blok transparant uit de onderliggende backing file.

| Concept | Opslaglocatie | Gedrag | Typisch gebruik |
| --- | --- | --- | --- |
| Basisschijf (backing file) | Apart `.qcow2`-bestand | Alleen-lezen zodra overlays ernaar verwijzen | Golden image voor snelle uitrol van meerdere test-VM's |
| Overlay (external snapshot) | Nieuw `.qcow2`-bestand | Bevat alleen delta's t.o.v. de backing file | Live backups, kortdurende testmomenten voor updates |
| Internal snapshot | Binnen hetzelfde `.qcow2`-bestand | Slaat schijfstatus (en optioneel RAM) intern op | Eenvoudige lab-snapshots bij uitgeschakelde VM |
| Blockcommit (`virsh`) | Voegt overlay samen in basis | Schrijft delta's terug naar backing file en verkort keten | Opruimen van externe snapshots zonder downtime |

***

## Backing chain inspecteren en overlays beheren

Controleer altijd eerst de volledige keten van schijfbestanden voordat je bestanden verplaatst, hernoemt of verwijdert.

```bash safe
# Volledige backing chain en werkelijke schijfgrootte inspecteren
qemu-img info --backing-chain /var/lib/libvirt/images/web01-snap1.qcow2

# Actieve schijfpaden van een draaiende VM via libvirt bekijken
virsh domblklist web01 --details
```

Wil je vanaf een uitgeschakelde golden image (`ubuntu24-base.qcow2`) snel een gekloonde VM-schijf maken, dan maak je een overlay aan met `-b` (backing file) en `-F` (backing format). Een tijdelijke externe snapshot van een draaiende VM voeg je daarna weer netjes samen met `virsh blockcommit`.

```bash change admin
# Nieuwe overlay maken op basis van een read-only golden image
qemu-img create -f qcow2 -F qcow2 \
  -b /var/lib/libvirt/images/ubuntu24-base.qcow2 \
  /var/lib/libvirt/images/app02.qcow2

# Externe snapshot live terugschrijven naar de basis en direct actief schakelen
virsh blockcommit web01 vda --active --verbose --pivot
```

## Voorbeeld

De uitvoer van `qemu-img info --backing-chain` laat direct zien welk bestand actief is, hoeveel echte schijfruimte de overlay inneemt en naar welke backing file wordt verwezen:

```text output
image: /var/lib/libvirt/images/web01-snap1.qcow2
file format: qcow2
virtual size: 40 GiB (42949672960 bytes)
disk size: 312 MiB
backing file: /var/lib/libvirt/images/web01.qcow2
backing file format: qcow2

image: /var/lib/libvirt/images/web01.qcow2
file format: qcow2
virtual size: 40 GiB (42949672960 bytes)
disk size: 6.42 GiB
```

## Veelvoorkomende fouten

- **Een backing file aanpassen of opstarten terwijl er overlays bestaan**: Elke schrijfactie op de basisschijf maakt alle afhankelijke overlays direct corrupt en onherstelbaar.
- **Snapshots wekenlang laten openstaan**: Een lange keten overlays vertraagt leesoperaties en kan de fysieke opslag vullen doordat oude blokken niet vrijkomen.
- **Backing file verplaatsen zonder pad bij te werken**: De overlay bevat vaak een absoluut pad; na verplaatsen start de VM niet meer totdat het pad met `qemu-img rebase -u` is hersteld.
- **Snapshots verwarren met backups**: Als de onderliggende fysieke schijf of de backing file verloren gaat, is de hele keten onbruikbaar.

## Controle achteraf

- Controleer met `virsh domblklist web01` dat de VM na een `blockcommit --pivot` weer direct op het basisbestand (`web01.qcow2`) draait.
- Verwijder pas na een geslaagde pivot het overbodige overlay-bestand en verifieer de schijfintegriteit met `qemu-img check` (op een niet-actieve schijf).
- Controleer op de host met `df -h /var/lib/libvirt/images` of er voldoende vrije opslagruimte overblijft voor toekomstige groei.
---
id: virtualisatie-docker-build-cache-multistage-kleine-images
title: "Docker build cache en multi-stage builds voor kleine, veilige images"
category: virtualisatie
subcategory: Containers
description: "Optimaliseer Dockerfiles met laagvolgorde, build cache en multi-stage builds voor snellere builds en minimale runtime-images."
kind: procedure
platform: Docker / Kubernetes
difficulty: gemiddeld
tech: [Docker, BuildKit, Linux]
tags: [docker, dockerfile, build cache, multi-stage build, layers, alpine, image optimalisatie, containers, buildkit, dockerignore, security, ci-cd]
wp: [B1-K2-W1, P2-K2-W1]
related: [docker-dockerfile-image-bouwen, kubernetes-basisbegrippen-pods-services, virtualisatie-kubernetes-configmap-secret-basisgebruik]
status: practice
errorcodes: []
source: "Docker Docs Multi-stage Builds | https://docs.docker.com/ | unverified | niet live gecontroleerd (2026-12)"
---

## Doel

Een standaard container-image waarin compilers, SDK's en broncode achterblijven is onnodig groot, traag om te verspreiden en bevat extra pakketten met mogelijke kwetsbaarheden. Door slim gebruik te maken van de Docker build cache en een **multi-stage build** verkort je de bouwtijd en lever je een klein, schoon runtime-image op.

## Laagvolgorde, build cache en multi-stage builds

Elke instructie (`FROM`, `COPY`, `RUN`) in een `Dockerfile` vormt een nieuwe laag. Zodra één laag verandert, moet Docker die laag en alle daaropvolgende lagen opnieuw uitvoeren. Zet daarom stabiele stappen (zoals `package.json` kopiëren en dependencies installeren) altijd vóór het kopiëren van snel wijzigende broncode.

| Aspect | Single-stage build | Multi-stage build |
| --- | --- | --- |
| Build-tools in eindimage | Aanwezig (compiler, SDK, dev-packages) | Verwijderd; alleen runtime en build-artefact blijven over |
| Gemiddelde imagegrootte | Groot (vaak 400 MB - 1,2 GB) | Klein (vaak 15 MB - 120 MB) |
| Aanvalsoppervlak | Groter door extra binaries en shells | Kleiner; minder CVE's bij image-scans |
| Pull- en starttijd | Trager bij uitrol op nodes | Sneller op zowel Docker als Kubernetes |

***

## Voorbeeld van een cache-vriendelijke multi-stage Dockerfile

In fase 1 (`builder`) installeert Docker de afhankelijkheden en bouwt de applicatie. In fase 2 wordt uitsluitend het gecompileerde resultaat overgenomen naar een schone runtime-omgeving met een niet-root gebruiker.

```dockerfile safe
# Fase 1: bouwomgeving met alle build-tools
FROM node:22-alpine AS builder
WORKDIR /app

# Eerst alleen dependency-bestanden voor optimale cache-hit
COPY package.json package-lock.json ./
RUN npm ci

# Daarna pas de broncode kopiëren en bouwen
COPY src ./src
RUN npm run build

# Fase 2: minimale runtime zonder build-tools of devDependencies
FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY --from=builder /app/dist ./dist

USER node
EXPOSE 3000
CMD ["node", "dist/server.js"]
```

Bouw het image met BuildKit en vergelijk daarna de uiteindelijke grootte en lagen. Vergeet niet om een `.dockerignore` naast de `Dockerfile` te plaatsen (met o.a. `node_modules`, `.git` en `*.log`) zodat overbodige bestanden de build-context en cache niet vervuilen.

```bash change
# Image bouwen met expliciete tag
docker build -t intern-api:1.0 .
```

```bash safe
# Imagegrootte en opbouw van de lagen controleren
docker images intern-api
docker history intern-api:1.0
```

## Voorbeeld

Bij een tweede build na alleen een kleine wijziging in `src/` hergebruikt BuildKit de dependency-lagen direct uit de cache (`CACHED`), en blijft het eindimage compact:

```text output
#8 [builder 3/5] COPY package.json package-lock.json ./
#8 CACHED
#9 [builder 4/5] RUN npm ci
#9 CACHED
#10 [builder 5/5] COPY src ./src
#10 DONE 0.1s

REPOSITORY    TAG        IMAGE ID       CREATED          SIZE
intern-api    1.0-old    8a2f1c4b9e10   10 minutes ago   482MB
intern-api    1.0        3c7e9a10d5b2   12 seconds ago   138MB
```

## Veelvoorkomende fouten

- **`COPY . .` boven `npm ci` of `pip install` plaatsen**: Elke wijziging in een bronbestand of README maakt de cache van de pakketinstallatie direct ongeldig.
- **Geen `.dockerignore` aanmaken**: Lokale `node_modules` of `.git`-mappen worden naar de Docker-daemon gestuurd, wat builds vertraagt en geheimen of tijdelijke bestanden kan meenemen.
- **Container als `root` laten draaien**: Zonder `USER` draait het proces in de runtime-stage als UID 0, wat het risico bij container-breakout vergroot.
- **Tijdelijke bestanden pas in een latere `RUN`-laag verwijderen**: Een bestand dat in een eerdere laag is aangemaakt blijft in de laaggeschiedenis ruimte innemen; combineer installatie en opschoning in één `RUN`-stap.

## Controle achteraf

- Verifieer met `docker images` en `docker history intern-api:1.0` dat geen onnodige build-lagen of grote bronmappen in het eindimage staan.
- Start een testcontainer en controleer met `docker exec <container> id` dat de applicatie onder de verwachte niet-root gebruiker (`node`) draait.
- Voer een kleine wijziging in `src/` door en bouw opnieuw om te bevestigen dat de dependency-laag als `CACHED` wordt hergebruikt.
---
id: virtualisatie-kubernetes-configmap-secret-basisgebruik
title: "Kubernetes ConfigMap en Secret: configuratie en geheimen scheiden van images"
category: virtualisatie
subcategory: Containers
description: "Gebruik ConfigMaps en Secrets in Kubernetes om applicatieconfiguratie en gevoelige waarden los te koppelen van container-images."
kind: reference
platform: Docker / Kubernetes
difficulty: gemiddeld
tech: [Kubernetes, kubectl, Docker]
tags: [kubernetes, k8s, configmap, secret, pod, envfrom, volume mount, base64, kubectl, configuratiebeheer, rbac, containers]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [kubernetes-basisbegrippen-pods-services, docker-dockerfile-image-bouwen, virtualisatie-docker-build-cache-multistage-kleine-images]
status: practice
errorcodes: []
source: "Kubernetes Documentation ConfigMaps and Secrets | https://kubernetes.io/docs/ | unverified | niet live gecontroleerd (2026-12)"
---

## Doel

Een goed container-image is onveranderlijk en draait zonder aanpassingen in test-, acceptatie- en productieomgevingen. In Kubernetes houd je omgevingsspecifieke instellingen en inloggegevens buiten het image met **ConfigMaps** en **Secrets**, die je als omgevingsvariabelen of alleen-lezen bestanden in een Pod injecteert.

## Verschil tussen ConfigMap en Secret

Hoewel ConfigMaps en Secrets op elkaar lijken in gebruik, zijn ze bedoeld voor verschillende soorten gegevens en gelden er andere beveiligingsmaatregelen.

| Kenmerk | ConfigMap | Secret |
| --- | --- | --- |
| Bedoeld voor | Niet-gevoelige instellingen (URL's, loglevel, configbestanden) | Gevoelige waarden (wachtwoorden, API-tokens, TLS-sleutels) |
| Opslagweergave in YAML | Platte tekst (`data`) | Base64-gecodeerd (`data`) of platte invoer via `stringData` |
| Beveiligingsniveau | Leesbaar voor gebruikers met basisrechten in de namespace | Aparte RBAC-rechten beperken; encryptie at rest in `etcd` inschakelen |
| Injectie in Pod | `env`, `envFrom` of `volumeMounts` | `env`, `envFrom` of `volumeMounts` (in-memory `tmpfs`) |
| Versiebeheer (Git) | Vaak veilig in Git te beheren | Nooit ongecodeerd in Git opslaan; gebruik een vault of sealed secrets |

***

## ConfigMap en Secret definiëren en koppelen aan een Pod

Maak een `ConfigMap` declaratief aan via YAML en maak gevoelige `Secret`-waarden bij voorkeur via de CLI of een secrets-manager aan, zodat wachtwoorden niet in Git belanden. Koppel beide daarna aan een Pod via `envFrom` en een alleen-lezen `volumeMount`.

```yaml change
# configmap.yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: web-config
  namespace: demo
data:
  APP_ENV: "productie"
  LOG_LEVEL: "info"
  app.conf: |
    listen=8080
    timeout=30
```

```yaml change
# pod-web-app.yaml
apiVersion: v1
kind: Pod
metadata:
  name: web-app
  namespace: demo
spec:
  containers:
    - name: app
      image: nginx:1.27-alpine
      envFrom:
        - configMapRef:
            name: web-config
      volumeMounts:
        - name: secret-vol
          mountPath: /etc/secrets
          readOnly: true
  volumes:
    - name: secret-vol
      secret:
        secretName: db-credentials
```

Rol de namespace, Secret, ConfigMap en Pod uit met `kubectl` en inspecteer daarna de status.

```bash change
# Namespace, Secret, ConfigMap en Pod aanmaken
kubectl create namespace demo --dry-run=client -o yaml | kubectl apply -f -
kubectl create secret generic db-credentials -n demo \
  --from-literal=DB_USER=appuser \
  --from-literal=DB_PASS='VervangDoorSterkWachtwoord!'
kubectl apply -f configmap.yaml -f pod-web-app.yaml
```

```bash safe
# ConfigMaps, Secrets en gekoppelde Pod-details controleren
kubectl get configmap,secret,pod -n demo
kubectl describe pod web-app -n demo
```

## Voorbeeld

Bij controle zie je dat de ConfigMap drie sleutels bevat, de Secret twee sleutels van type `Opaque` heeft en de Pod zonder fouten draait:

```text output
NAME                   DATA   AGE
configmap/web-config   3      18s

NAME                     TYPE     DATA   AGE
secret/db-credentials    Opaque   2      18s

NAME          READY   STATUS    RESTARTS   AGE
pod/web-app   1/1     Running   0          18s
```

## Veelvoorkomende fouten

- **Denken dat Base64 versleuteling is**: Base64 is slechts codering en in één commando terug te lezen (`base64 -d`). Beperk RBAC-toegang op Secrets en schakel `etcd`-encryptie in op het cluster.
- **ConfigMap of Secret in een andere namespace aanmaken**: Een Pod kan alleen ConfigMaps en Secrets uit dezelfde namespace refereren; anders blijft de Pod hangen in `CreateContainerConfigError`.
- **Verwachten dat env-variabelen live meeveranderen**: Wanneer je een ConfigMap of Secret bijwerkt, worden gemounte bestanden na korte tijd bijgewerkt (behalve bij `subPath`), maar omgevingsvariabelen pas na herstart van de Pod.
- **Gevoelige Secrets loggen via omgevingsvariabelen**: Crashdumps of debug-endpoints lekken soms `env`-variabelen; geef daarom bij gevoelige sleutels vaak de voorkeur aan gemounte bestanden met strikte bestandsrechten.

## Controle achteraf

- Controleer met `kubectl get pod web-app -n demo` dat de status `Running` is en niet `CreateContainerConfigError`.
- Verifieer binnen de container met `kubectl exec -n demo web-app -- printenv APP_ENV` dat de ConfigMap-waarde geladen is.
- Controleer met `kubectl exec -n demo web-app -- ls -l /etc/secrets` dat de Secret-sleutels als bestanden aanwezig zijn en alleen leesbaar zijn.
