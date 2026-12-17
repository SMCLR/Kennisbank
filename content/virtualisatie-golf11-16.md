---
id: virt-openstack-instance-starten
title: Een instance starten in OpenStack: flavors, images, keypairs en security groups
category: virtualisatie
subcategory: cloud-iaas
description: De basisstappen om via Horizon of de openstack-CLI een VM te starten en bereikbaar te maken.
kind: procedure
platform: OpenStack
difficulty: gemiddeld
tech: [OpenStack, Nova, Neutron, Glance]
tags: [openstack, instance, flavor, image, keypair, security-group, floating-ip]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: OpenStack | https://www.openstack.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je start een eerste VM (in OpenStack heet dat een instance) en zorgt dat je er met SSH bij kunt. Dit werkt hetzelfde via het dashboard Horizon en via de `openstack`-opdrachtregel; hieronder staat de CLI.

## Wat je nodig hebt

| Onderdeel | Rol | Opdracht om te bekijken |
| --- | --- | --- |
| Flavor | Aantal vCPU's, RAM en rootschijf | `openstack flavor list` |
| Image | Besturingssysteem in Glance | `openstack image list` |
| Keypair | Publieke SSH-sleutel voor inloggen | `openstack keypair list` |
| Netwerk | Neutron-netwerk voor de NIC | `openstack network list` |
| Security group | Firewallregels rond de instance | `openstack security group list` |

## Stappen

1. Laad de inloggegevens van je project (bijvoorbeeld een `openrc`-bestand) in je shell.
2. Upload je publieke sleutel:

```bash
openstack keypair create --public-key ~/.ssh/id_ed25519.pub mijnsleutel
```

3. Maak een security group die SSH alleen vanaf je beheernetwerk toestaat:

```bash
openstack security group create ssh-beheer
openstack security group rule create --protocol tcp --dst-port 22 --remote-ip 203.0.113.0/24 ssh-beheer
```

4. Start de instance:

```bash
openstack server create --flavor m1.small --image <imagenaam> \
  --key-name mijnsleutel --network <netwerknaam> \
  --security-group ssh-beheer vm01
```

5. Volg de status tot `ACTIVE`:

```bash
openstack server show vm01 -c status -c addresses
```

6. Is het netwerk niet rechtstreeks bereikbaar, wijs dan een floating IP toe:

```bash
openstack floating ip create <extern-netwerk>
openstack server add floating ip vm01 <floating-ip>
```

Flavornamen zoals `m1.small` verschillen per omgeving; gebruik wat `flavor list` toont.

## Veelvoorkomende problemen

- Status `ERROR`: bekijk de oorzaak met `openstack server show vm01 -c fault`; vaak is een quota of de capaciteit op, of past de image niet op de flavor.
- Geen SSH-verbinding: controleer de security group, de floating IP en de standaardgebruiker van de image (verschilt per distributie).
- Bootproblemen: lees `openstack console log show vm01`.

## Controle achteraf

- `openstack server list` toont `vm01` met status `ACTIVE`.
- Je kunt inloggen met `ssh -i ~/.ssh/id_ed25519 <gebruiker>@<floating-ip>`.
- `openstack security group rule list ssh-beheer` toont alleen de bedoelde bron.
- Ruim testinstances op met `openstack server delete vm01`; dat verwijdert de VM definitief.

---
id: virt-cloud-instance-families
title: VM-groottes in de publieke cloud: instance-families van Azure en AWS begrijpen
category: virtualisatie
subcategory: cloud-iaas
description: Hoe namen als D4s_v5 en m7i.large zijn opgebouwd en welke family bij welke workload past.
kind: reference
platform: Microsoft Azure, AWS
difficulty: beginner
tech: [Azure, AWS, EC2]
tags: [instance-family, vm-size, azure, aws, vcpu, burstable, memory-optimized]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Microsoft Azure | https://azure.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Cloudproviders bieden honderden VM-groottes aan. De naam vertelt al veel: de letters aan het begin geven de family (het type workload), de cijfers de grootte en generatie. Wie de opbouw kent, kiest sneller een passende size.

## Namen ontleden

| Naam | Delen | Betekenis |
| --- | --- | --- |
| Azure `D4s_v5` | D, 4, s, v5 | Algemeen gebruik, 4 vCPU's, Premium-opslag mogelijk, versie 5 |
| Azure `D4ads_v5` | a, d, s | AMD-processor, lokale tijdelijke schijf, Premium-opslag |
| AWS `m7i.large` | m, 7, i, large | Algemeen gebruik, generatie 7, Intel, size large (2 vCPU, 8 GiB) |
| AWS `m7g.large` | g | Graviton (ARM)-processor |

Een `a` in de naam staat meestal voor AMD, een `g` bij AWS voor Graviton.

## Families en workloads

| Doel | Azure | AWS | Typische toepassing |
| --- | --- | --- | --- |
| Algemeen | D | m | Webservers, kleine databases, beheerservers |
| Burstable | B | t | Lage gemiddelde belasting met pieken, testomgevingen |
| Rekenkracht | F | c | Batchverwerking, applicatielogica |
| Geheugen | E | r | Databases, caches, analyse in het geheugen |
| Opslag | L | i, d | Zware lokale schijf-I/O |
| GPU | N | p, g | Rendering, machine learning |

## Maten opvragen

```bash
az vm list-sizes --location westeurope --output table
aws ec2 describe-instance-types --instance-types m7i.large
```

Controleer ook of de gekozen size in jouw regio en binnen je quota beschikbaar is.

## Keuzehulp

1. Meet eerst het werkelijke CPU- en geheugengebruik van de workload.
2. Kies de family die bij het knelpunt past (geheugen of rekenkracht).
3. Begin klein; vergroten kost een herstart, verkleinen vaak ook.
4. Een burstable VM met uitgeputte credits wordt traag, dus niet geschikt voor constante belasting.

## Controle achteraf

- De gekozen size heeft het verwachte aantal vCPU's en GB geheugen (zie de uitvoer hierboven).
- Je kunt uitleggen waarom deze family bij de workload past.
- Het kostenoverzicht van de provider toont de verwachte prijs per uur of maand.

---
id: virt-kubernetes-distributies-vergelijking
title: Kubernetes-distributies vergeleken: kubeadm, k3s, RKE2, OpenShift en managed diensten
category: virtualisatie
subcategory: kubernetes
description: Overzicht van verschillen in installatie, beheer en ondersteuning tussen veelgebruikte Kubernetes-varianten.
kind: reference
platform: Kubernetes
difficulty: gemiddeld
tech: [Kubernetes, kubeadm, k3s, RKE2, OpenShift]
tags: [kubernetes, distributie, k3s, rke2, openshift, kubeadm, aks, eks, gke]
wp: [B1-K1-W1, B1-K3-W1]
status: general
source: Kubernetes | https://kubernetes.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Kubernetes is open source, maar je gebruikt het meestal via een distributie of beheerde dienst. Deze vergelijking helpt bij de keuze op basis van installatie-inspanning, beheerlast en ondersteuning.

## Vergelijking

| Variant | Installatie | Kenmerken | Geschikt voor |
| --- | --- | --- | --- |
| kubeadm | Handmatig per node | Upstream-Kubernetes; jij kiest netwerkplugin, opslag en ingress | Leren, volledige controle |
| k3s | Eén binaire installatie | Lichtgewicht; bevat standaard onder meer Traefik; SQLite of etcd | Edge, lab, kleine clusters |
| RKE2 | Installatiescript en service | Gericht op beveiliging, containerd, etcd | Bedrijfsomgevingen met beveiligingseisen |
| OpenShift | Eigen installer | Sterk opiniërend: ingebouwde registry, routes, `oc` en eigen console, commerciële ondersteuning | Grote organisaties met support |
| Managed (AKS, EKS, GKE) | Via portal of CLI | Controlplane wordt door de provider beheerd | Weinig eigen beheercapaciteit |

## Installatievoorbeelden

```bash
# kubeadm: eerste controlplane-node
sudo kubeadm init

# k3s: server installeren
curl -sfL https://get.k3s.io | sh -

# RKE2: server installeren en starten
curl -sfL https://get.rke2.io | sh -
sudo systemctl enable --now rke2-server
```

De kubeconfig staat bij k3s in `/etc/rancher/k3s/k3s.yaml` en bij RKE2 in `/etc/rancher/rke2/rke2.yaml`. Bij kubeadm kopieer je `/etc/kubernetes/admin.conf`.

## Keuzehulp

1. Weinig tijd voor beheer van de controlplane: kies een managed dienst.
2. Eigen hardware of een klein lab: k3s is het snelst klaar.
3. Eisen rond hardening en audits: RKE2 of OpenShift.
4. Wil je begrijpen hoe de onderdelen samenwerken: bouw een kubeadm-cluster.

Let op: upgradepaden verschillen per variant. Lees voor elke upgrade de documentatie van de leverancier.

## Controle achteraf

- `kubectl get nodes` toont alle nodes met status `Ready`.
- `kubectl version` toont de verwachte versie.
- Je weet wie verantwoordelijk is voor updates van de controlplane: jij of de provider.

---
id: virt-citrix-cvad-architectuur
title: Citrix Virtual Apps and Desktops-architectuur: VDA, Delivery Controller en StoreFront
category: virtualisatie
subcategory: vdi
description: De hoofdonderdelen van een Citrix-omgeving en hoe een gebruiker via StoreFront bij een desktop komt.
kind: concept
platform: Citrix Virtual Apps and Desktops
difficulty: gemiddeld
tech: [Citrix, VDA, StoreFront, Active Directory]
tags: [citrix, cvad, vda, delivery-controller, storefront, hdx, registratie]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Citrix | https://www.citrix.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Dit artikel volgt het pad van een gebruiker door een Citrix-omgeving en laat zien welk onderdeel waarvoor zorgt. Zo kun je bij een storing snel bepalen waar je moet zoeken.

## Onderdelen

| Onderdeel | Taak |
| --- | --- |
| StoreFront | Webportaal en store; toont de apps en desktops van de gebruiker |
| Delivery Controller | Beslist welke VDA een sessie krijgt (brokering) |
| Sitedatabase | SQL Server-database met de configuratie van de site |
| VDA | Agent op de werkplek of server waar de sessie draait |
| Licentieserver | Controleert de licenties |
| Studio en Director | Beheer en monitoring |

## Van aanmelding tot sessie

1. De gebruiker opent StoreFront in de browser of in Citrix Workspace-app en meldt zich aan met Active Directory.
2. StoreFront vraagt de Delivery Controller welke resources de gebruiker mag zien.
3. De gebruiker start een desktop; de Delivery Controller kiest een geregistreerde VDA.
4. StoreFront geeft een startbestand (ICA) aan de client.
5. De client verbindt rechtstreeks met de VDA via HDX (standaard TCP 1494, sessiebetrouwbaarheid op 2598). Van buitenaf loopt dit vaak via een gateway.

## Registratie van de VDA

Een VDA moet zich bij een Delivery Controller registreren; anders blijft de machine onbruikbaar.

```powershell
Add-PSSnapin Citrix*
Get-BrokerMachine | Select-Object MachineName, RegistrationState, PowerState
```

Staat een VDA op `Unregistered`, controleer dan:

- of DNS de controllers goed oplost;
- of de firewall verkeer van de VDA naar de controller toestaat (registratie loopt standaard via poort 80);
- of de dienst Citrix Desktop Service op de VDA draait.

## Controle achteraf

- Alle VDA's tonen `Registered` in Studio of in de uitvoer hierboven.
- Een testgebruiker kan via StoreFront een desktop starten.
- Director toont de sessie met een normale aanmeldduur.

---
id: virt-vdi-displayprotocollen
title: Displayprotocollen voor VDI vergeleken: RDP, Blast Extreme en HDX
category: virtualisatie
subcategory: vdi
description: Hoe remote-displayprotocollen beeld, geluid en randapparatuur overbrengen en waar ze in verschillen.
kind: reference
platform: Windows, Omnissa Horizon, Citrix
difficulty: gemiddeld
tech: [RDP, Blast Extreme, HDX, VDI]
tags: [vdi, rdp, blast-extreme, hdx, displayprotocol, latency, bandbreedte]
wp: [B1-K1-W1, B1-K3-W1]
status: general
source: Microsoft | https://www.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een displayprotocol stuurt het beeld van de virtuele desktop naar de client en brengt toetsenbord, muis, geluid, printers en USB-apparaten de andere kant op. De keuze van het protocol bepaalt grotendeels hoe vlot een VDI-werkplek aanvoelt.

## Vergelijking

| Eigenschap | RDP | Blast Extreme | HDX |
| --- | --- | --- | --- |
| Leverancier | Microsoft | Omnissa (voorheen VMware) Horizon | Citrix |
| Gebruikt in | Windows Remote Desktop, Azure Virtual Desktop | Horizon | Citrix Virtual Apps and Desktops |
| Transport | TCP, met UDP-ondersteuning | TCP en UDP | TCP en UDP |
| Bekende poorten | 3389 | 22443 | 1494, 2598 |
| Sterk in | Beschikbaar in elke Windows-editie met RDP | Mobiele clients en wisselende netwerken | Brede functies en beheer van sessiekwaliteit |

Controleer de poorten altijd in de documentatie van de gebruikte versie, want gateways en beveiligingsproxy's gebruiken vaak andere poorten.

## Wat bepaalt de ervaring

- Latency: boven ongeveer 100 ms merk je vertraging bij typen en muis.
- Bandbreedte: video en veel bewegend beeld kosten het meest.
- Compressie: moderne protocollen gebruiken videocodecs zoals H.264, waarbij de CPU of GPU van host en client meewerkt.
- UDP: werkt beter bij pakketverlies dan TCP, maar wordt soms door firewalls geblokkeerd.

## Praktische aanpak bij klachten

1. Meet de latency van client naar de VDI-omgeving met `ping` of een sessiemonitor.
2. Controleer of UDP-verkeer doorgelaten wordt; zo niet, dan valt het protocol terug op TCP en wordt het trager.
3. Beperk onnodige effecten zoals animaties of achtergrondafbeeldingen in de desktopimage.
4. Test met een tweede client of een ander netwerk om thuisnetwerk of wifi uit te sluiten.

## Controle achteraf

- Gebruikers beoordelen de typ- en schuifervaring als acceptabel.
- De sessiemonitor toont het verwachte protocol (UDP waar bedoeld).
- De benodigde poorten staan in de firewallregels en zijn gedocumenteerd.

---
id: virt-vdi-thin-zero-clients
title: Thin clients en zero clients als werkplek voor VDI
category: virtualisatie
subcategory: vdi
description: Verschil tussen de clienttypen, beheer en voor- en nadelen ten opzichte van een gewone pc.
kind: concept
platform: VDI-clients
difficulty: beginner
tech: [VDI, Thin client, Zero client]
tags: [thin-client, zero-client, vdi, endpoint, beheer, firmware, werkplek]
wp: [B1-K1-W1, B1-K1-W3]
status: general
source: Omnissa | https://www.omnissa.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij VDI draait de werkelijke desktop in het datacenter. De apparaten op het bureau hoeven dus weinig te kunnen. Dit artikel legt uit welke typen er zijn en wanneer ze handig zijn.

## Typen vergeleken

| Type | Besturingssysteem op het apparaat | Beheer | Flexibiliteit |
| --- | --- | --- | --- |
| Gewone pc | Volledig (bijvoorbeeld Windows) | Patches, antivirus, software | Hoog |
| Thin client | Kleine of beperkte OS-installatie | Firmware- en configbeheer, vaak centraal | Gemiddeld |
| Zero client | Geen OS; alleen firmware voor één protocol | Vrijwel alleen firmware-updates | Laag |
| Oude pc met clientsoftware | Volledig, maar alleen als client gebruikt | Als gewone pc | Gemiddeld |

## Voordelen

- Weinig of geen gegevens op het apparaat; bij diefstal of verlies is er weinig risico.
- Laag energieverbruik en geen bewegende onderdelen (vaak zonder ventilator).
- Kleiner aanvalsoppervlak dan een volledige pc.
- Eenvoudig vervangen: een nieuw apparaat is snel gekoppeld aan de omgeving.

## Nadelen

- Zonder verbinding met het datacenter is er geen werkplek.
- Zero clients werken vaak met één leverancier of protocol, wat vastzet.
- Lokale randapparatuur (usb-headsets, scanners, specifieke printers) vraagt testwerk.
- Video, videobellen en grafisch werk kunnen extra voorzieningen nodig hebben.
- De totale besparing valt tegen als de serveromgeving en licenties zwaar meetellen.

## Beheer in de praktijk

1. Kies een apparaat dat het protocol van je VDI-oplossing ondersteunt.
2. Gebruik de beheerconsole van de fabrikant voor firmware en configuratie.
3. Test de benodigde randapparatuur voordat je groot uitrolt.
4. Leg vast hoe een kapot apparaat wordt vervangen.

## Controle achteraf

- Een testgebruiker kan op het nieuwe apparaat inloggen en zijn desktop gebruiken.
- Het apparaat staat in de beheerconsole en heeft de actuele firmware.
- Printen, geluid en usb werken zoals afgesproken.

---
id: virt-docker-data-root-verplaatsen
title: De Docker-opslaglocatie (data-root) verplaatsen naar een andere schijf
category: virtualisatie
subcategory: containers
description: Images, volumes en containers veilig naar een grotere schijf verhuizen via daemon.json.
kind: procedure
platform: Docker Engine op Linux
difficulty: gemiddeld
tech: [Docker, Linux, rsync]
tags: [docker, data-root, daemon.json, schijfruimte, verhuizen, volumes, images]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Docker | https://docs.docker.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Docker bewaart images, containers en volumes standaard in `/var/lib/docker`. Loopt die schijf vol, dan verplaats je de opslag naar een grotere schijf met de instelling `data-root`.

## Voorbereiding

Controleer de huidige locatie en de ruimte:

```bash
docker info --format '{{.DockerRootDir}}'
df -h /var/lib/docker /mnt/docker
```

Zorg voor een back-up van belangrijke volumes en zet de doelschijf klaar, bijvoorbeeld gemount op `/mnt/docker`.

## Stappen

1. Stop Docker, inclusief de socket, zodat er niets meer schrijft:

```bash
sudo systemctl stop docker docker.socket
```

2. Kopieer de gegevens met behoud van rechten, hardlinks en extended attributes:

```bash
sudo rsync -aHAX /var/lib/docker/ /mnt/docker/
```

3. Zet de nieuwe locatie in `/etc/docker/daemon.json` (voeg toe aan bestaande instellingen, overschrijf ze niet):

```json
{
  "data-root": "/mnt/docker"
}
```

4. Start Docker en controleer:

```bash
sudo systemctl start docker
docker info --format '{{.DockerRootDir}}'
docker ps -a
docker images
```

## Opruimen

Pas als alles werkt, en na enkele dagen zonder problemen, mag de oude map weg. Dit is niet terug te draaien.

```bash
# Waarschuwing: verwijdert de oude opslag definitief
sudo mv /var/lib/docker /var/lib/docker.oud
# later, na controle:
sudo rm -rf /var/lib/docker.oud
```

Hernoemen vóór verwijderen geeft je een terugvalmogelijkheid.

## Let op

- Staat de nieuwe schijf niet automatisch gemount bij het opstarten, dan start Docker met een lege opslag. Controleer `/etc/fstab`.
- Docker uit Snap gebruikt een andere locatie en configuratie.
- Met SELinux kunnen extra labels nodig zijn.

## Controle achteraf

- `docker info` toont `/mnt/docker` als Docker Root Dir.
- Alle verwachte containers, images en volumes zijn aanwezig.
- Containers starten zonder fouten en de oude map neemt geen ruimte meer in beslag.

---
id: virt-docker-default-address-pools
title: Docker-subnetconflicten met het bedrijfsnetwerk voorkomen met default-address-pools
category: virtualisatie
subcategory: containers
description: Waarom Docker-netwerken soms interne subnetten blokkeren en hoe je eigen adresbereiken instelt.
kind: troubleshooting
platform: Docker Engine
difficulty: gemiddeld
tech: [Docker, Linux, Netwerken]
tags: [docker, default-address-pools, subnet, conflict, bridge, daemon.json, routing]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Docker | https://docs.docker.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Docker maakt voor elke bridge of Compose-omgeving automatisch een subnet. Overlapt dat met een netwerk in je organisatie (bijvoorbeeld VPN of kantoor), dan is dat netwerk vanaf de Docker-host plotseling onbereikbaar. Je lost dit op door zelf te bepalen welke bereiken Docker mag gebruiken.

## Het probleem herkennen

Symptomen: een VPN of intern subnet is vanaf de host niet meer bereikbaar nadat een Compose-project is gestart. Vergelijk routes en Docker-netwerken:

```bash
ip route
docker network ls
docker network inspect bridge --format '{{range .IPAM.Config}}{{.Subnet}}{{end}}'
```

Docker gebruikt standaard onder meer `172.17.0.0/16` voor `docker0` en daarna volgende blokken uit de private bereiken. Staat jouw bedrijfsnetwerk daarin, dan heb je een conflict.

## Oplossing

Stel in `/etc/docker/daemon.json` een eigen pool in (voeg toe aan bestaande instellingen):

```json
{
  "bip": "10.200.0.1/24",
  "default-address-pools": [
    { "base": "10.201.0.0/16", "size": 24 }
  ]
}
```

| Instelling | Betekenis |
| --- | --- |
| `bip` | Adres en subnet van de standaardbridge `docker0` |
| `base` | Groot bereik waaruit Docker nieuwe netwerken knipt |
| `size` | Prefixlengte van elk afzonderlijk netwerk (24 geeft ruimte aan 254 containers) |

Kies bereiken die nergens anders in je organisatie voorkomen. Neem bij twijfel contact op met de netwerkbeheerder.

## Bestaande netwerken

De instelling geldt alleen voor nieuwe netwerken. Bestaande netwerken moeten opnieuw worden aangemaakt:

```bash
sudo systemctl restart docker
docker compose down
docker compose up -d
```

`docker compose down` stopt en verwijdert de containers en netwerken van het project; benoemde volumes blijven bestaan, tenzij je `-v` toevoegt. Doe dat niet als de gegevens bewaard moeten blijven.

## Controle achteraf

- `docker network inspect` toont subnetten binnen de ingestelde pool.
- Het eerder onbereikbare interne netwerk is weer bereikbaar (`ping` of `ip route get <adres>`).
- Nieuwe Compose-projecten krijgen subnetten uit het gekozen bereik.

---
id: virt-docker-context-remote-host
title: Docker-hosts op afstand beheren met docker context en SSH
category: virtualisatie
subcategory: containers
description: Contexts aanmaken om vanaf je werkstation veilig opdrachten op een externe Docker-host uit te voeren.
kind: procedure
platform: Docker CLI
difficulty: gemiddeld
tech: [Docker, SSH]
tags: [docker, context, ssh, remote, beheer, docker-host, compose]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: Docker | https://docs.docker.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met een Docker-context stuurt je lokale `docker`-opdracht zijn commando's naar een andere host, zonder dat je eerst met SSH inlogt of de Docker-poort op het netwerk opent. De verbinding loopt via SSH.

## Voorwaarden

- Op je werkstation staat de Docker CLI.
- Op de externe host draait Docker Engine en je SSH-gebruiker mag Docker gebruiken (lid van de groep `docker`).
- Inloggen met een SSH-sleutel werkt zonder wachtwoordvraag, bijvoorbeeld via `ssh-agent`.

Let op: lidmaatschap van de groep `docker` geeft feitelijk root-rechten op die host. Geef dit alleen aan beheerders.

## Context aanmaken en gebruiken

```bash
docker context create prod --docker "host=ssh://beheer@docker01.example.com"
docker context ls
docker context use prod
docker ps
```

Je kunt ook per opdracht een context kiezen zonder de standaard te wijzigen:

```bash
docker --context prod ps
docker --context prod compose up -d
```

Met de omgevingsvariabele `DOCKER_CONTEXT=prod` kies je de context voor één shellsessie.

## Terug naar lokaal en opruimen

```bash
docker context use default
docker context rm prod
```

## Veelvoorkomende problemen

| Melding of symptoom | Mogelijke oorzaak |
| --- | --- |
| Vraagt om wachtwoord | Sleutelauthenticatie niet ingesteld |
| Permission denied op de socket | Gebruiker zit niet in de groep `docker` |
| Host key-fout | Host nog niet bekend; maak eerst één keer handmatig een SSH-verbinding |
| Traag of time-outs | Netwerk of firewall op poort 22 |

## Veiligheid

Open nooit de onbeveiligde TCP-poort van de Docker-daemon (2375) naar het netwerk. Wie die poort bereikt, kan de host overnemen. Gebruik SSH, zoals hierboven.

## Controle achteraf

- `docker context ls` toont de context `prod` met het juiste SSH-adres.
- `docker --context prod info` toont de naam en versie van de externe host.
- Zonder context blijft `docker ps` de lokale containers tonen.

---
id: virt-container-exitcodes
title: Exitcodes van containers interpreteren: 0, 1, 125, 126, 127, 137 en 143
category: virtualisatie
subcategory: containers
description: Wat elke veelvoorkomende exitcode betekent en waar je de oorzaak zoekt.
kind: troubleshooting
platform: Docker, Podman
difficulty: gemiddeld
tech: [Docker, Podman, Linux]
tags: [exitcode, docker, container, oomkilled, sigkill, sigterm, troubleshooting]
wp: [B1-K2-W2, B1-K3-W2]
status: general
source: Docker | https://docs.docker.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gestopte container laat een exitcode achter. Die code vertelt vaak al waar je moet zoeken: bij de applicatie, bij de opdracht of bij de host.

## Codes in een overzicht

| Code | Betekenis | Waar zoeken |
| --- | --- | --- |
| 0 | Normaal afgesloten | Bij een service die hoort te blijven draaien: is het hoofdproces direct klaar? |
| 1 | Algemene applicatiefout | Logs van de applicatie |
| 125 | Docker zelf kon de container niet starten | Foute opties in `docker run`, daemonmelding |
| 126 | Opdracht gevonden, maar niet uitvoerbaar | Rechten van het script, verkeerd bestandstype |
| 127 | Opdracht niet gevonden | Typefout, ontbrekend programma in de image, verkeerd pad |
| 137 | Beëindigd met SIGKILL (128 + 9) | Geheugentekort (OOM) of `docker kill` |
| 143 | Beëindigd met SIGTERM (128 + 15) | Normale stop via `docker stop` |

Codes boven 128 betekenen dat een signaal het proces stopte: trek 128 af voor het signaalnummer.

## Onderzoeken

```bash
docker ps -a
docker inspect --format '{{.State.ExitCode}} {{.State.OOMKilled}} {{.State.Error}}' <container>
docker logs --tail 50 <container>
```

## Per code

- 125: lees de foutmelding direct na `docker run`. Vaak is een optie fout of bestaat een naam of poort al.
- 126 en 127: bekijk het startcommando met `docker inspect --format '{{.Config.Entrypoint}} {{.Config.Cmd}}' <container>`. Scripts missen soms de uitvoerrechten, of een script uit Windows heeft CRLF-regeleinden. In minimale images (zoals Alpine) ontbreekt bijvoorbeeld `bash`.
- 137: staat `OOMKilled` op `true`, dan werd de container door een geheugenlimiet gestopt. Verhoog de limiet met `--memory` of los de geheugenlek op. Is `OOMKilled` onwaar, dan stuurde iemand of iets een kill, of nam `docker stop` te lang en greep Docker na de wachttijd in.
- 143: meestal geen fout. Een proces dat SIGTERM zelf afhandelt kan ook met 0 afsluiten.

## Let op

Staat de container in een herstartbeleid (`--restart`), dan zie je de code mogelijk niet meer, omdat de container opnieuw start. Controleer dan `docker inspect` en de herstarttelling.

## Controle achteraf

- Je kunt de exitcode van de gestopte container uitlezen en koppelen aan een oorzaak.
- Bij code 137 heb je vastgesteld of `OOMKilled` waar was.
- Na de aanpassing blijft de container draaien zonder onverwachte herstarts.
