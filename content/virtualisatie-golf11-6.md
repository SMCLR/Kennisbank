---
id: virtualisatie-proxmox-esxi-import-wizard
title: VMware-VM's importeren in Proxmox VE met de ESXi-importwizard
category: virtualisatie
subcategory: Proxmox VE
description: Stappenplan om VM's direct vanaf een ESXi-host naar Proxmox VE over te zetten met de ingebouwde importwizard.
kind: procedure
platform: Proxmox VE 8
difficulty: gemiddeld
tech: [Proxmox VE, VMware ESXi]
tags: [proxmox, esxi, import, migratie, wizard, v2v]
wp: [B1-K2-W1, P2-K1-W1]
status: general
source: Proxmox VE documentatie | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een VM van een losse ESXi-host in Proxmox VE zetten zonder eerst een OVA of VMDK te exporteren. Proxmox voegt de ESXi-host toe als opslagtype en laat je de VM's daarop rechtstreeks importeren.

## Voorbereiding

- Gebruik een recente Proxmox VE 8-versie; de ESXi-opslag is er pas sinds de 8.x-reeks.
- Zet de bron-VM bij voorkeur uit en verwijder snapshots; snapshots maken het importeren traag of onbetrouwbaar.
- Zorg dat de Proxmox-node de ESXi-host kan bereiken en dat je een account met leesrechten op de VM's hebt.
- Windows-VM's: houd de VirtIO-stuurprogramma's klaar (ISO), want de schijfcontroller verandert.

## Stappen

1. Ga naar Datacenter > Storage > Add > ESXi.
2. Vul een ID, het adres van de ESXi-host, de gebruikersnaam en het wachtwoord in. Bij een zelfondertekend certificaat zet je de optie voor het overslaan van certificaatcontrole aan.
3. Open de nieuwe opslag in de zijbalk. De VM's van de ESXi-host staan onder Virtual Guests.
4. Selecteer de VM en kies Import.
5. Controleer in de wizard CPU, geheugen, doelopslag en netwerkbridge. Kies bij schijven een passende controller.
6. Start de import. Je kunt hem ook zonder uitzetten van de VM laten lopen, maar dan klopt de data alleen tot het moment van importeren.

Dezelfde opslag voeg je op de shell toe:

```bash change
pvesm add esxi esxi-bron --server 192.0.2.10 --username root --password <wachtwoord> --skip-cert-verification 1
pvesm status
```

## Na de import

- Verwijder VMware Tools in de gast en installeer de QEMU Guest Agent.
- Controleer het netwerk: de netwerkkaart heeft een nieuw MAC-adres en mogelijk een nieuwe interfacenaam.
- Windows: installeer de VirtIO-stuurprogramma's als je van een VirtIO-controller wilt gebruikmaken.
- Verwijder de ESXi-opslag als de migratie klaar is, zodat de inloggegevens niet blijven staan.

## Veelvoorkomende fouten

| Melding of gedrag | Oorzaak |
| --- | --- |
| Verbinding mislukt | Certificaat niet vertrouwd of host niet bereikbaar |
| VM start niet na import | Verkeerde schijfcontroller of ontbrekende stuurprogramma's |
| Import erg traag | Snapshots op de bronschijf |

## Controle achteraf

```bash safe
qm list
qm config <vmid>
```

Start de VM, log in en controleer of de schijven, het netwerk en de applicatie werken. Bewaar de bron-VM nog enige tijd, uitgeschakeld, als terugvaloptie.

---
id: virtualisatie-proxmox-major-upgrade-pve8to9
title: Proxmox VE naar een nieuwe hoofdversie upgraden met de pve8to9-controle
category: virtualisatie
subcategory: Proxmox VE
description: Beschrijft voorbereiding, controlescript en upgradevolgorde bij de overstap van Proxmox VE 8 naar 9 in een cluster.
kind: procedure
platform: Proxmox VE 8 naar 9
difficulty: gevorderd
tech: [Proxmox VE, Debian, apt]
tags: [proxmox, upgrade, pve8to9, cluster, apt, debian]
wp: [B1-K3-W1, P2-K2-W1]
status: general
source: Proxmox VE documentatie | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Proxmox VE-node of -cluster van versie 8 naar 9 brengen. Versie 9 is gebaseerd op een nieuwe Debian-release, dus naast pakketten verandert ook het besturingssysteem. Het controlescript `pve8to9` laat vooraf zien wat de upgrade kan blokkeren.

## Voorbereiding

- Maak een back-up van alle VM's en containers en van `/etc/pve`.
- Breng de node eerst bij naar de nieuwste 8.x-versie.
- Zorg dat je fysieke of out-of-band toegang hebt; SSH kan tijdens de upgrade wegvallen.
- Is Ceph in gebruik, lees dan de aparte Ceph-upgradestappen; die horen niet bij deze procedure.

```bash safe
pveversion
apt update
apt dist-upgrade
pve8to9 --full
```

Los elke melding met FAIL of WARN op voordat je verdergaat. Het script wordt op elke node apart gedraaid.

## Upgradevolgorde in een cluster

1. Upgrade één node tegelijk; laat de rest draaien.
2. Verplaats de VM's van die node naar een andere node (migratie of HA-maintenance).
3. Draai `pve8to9 --full` op de node.
4. Wijs de apt-bronnen naar de nieuwe Debian-release en werk daarna bij.
5. Herstart de node en controleer of hij weer in het cluster zit.
6. Ga naar de volgende node.

```bash change
grep -r bookworm /etc/apt/
apt update
apt dist-upgrade
```

Pas eerst alle bestanden uit het `grep`-resultaat aan van `bookworm` naar `trixie`, zoals in de officiële upgradehandleiding staat. Gebruik de repositoryregels uit die handleiding, niet uit oude voorbeelden.

## Veelvoorkomende fouten

- Gemengde repositories: een bestand dat nog naar de oude release wijst, geeft afhankelijkheidsfouten.
- Een node upgraden terwijl VM's er nog op draaien.
- Alle nodes tegelijk upgraden; de clustermeerderheid (quorum) kan verloren gaan.

## Controle achteraf

```bash safe
pveversion
pvecm status
pve8to9 --full
```

`pvecm status` moet quorum tonen en alle nodes tonen. Start een testVM en migreer die tussen een geupgrade en een nog niet geupgrade node om te zien dat het cluster werkt.

---
id: virtualisatie-proxmox-metric-server-grafana
title: Proxmox VE-metrics naar InfluxDB en Grafana sturen met de metric server
category: virtualisatie
subcategory: Proxmox VE
description: Laat zien hoe je host- en VM-statistieken van Proxmox VE extern opslaat in InfluxDB en visualiseert in Grafana.
kind: procedure
platform: Proxmox VE 8
difficulty: gemiddeld
tech: [Proxmox VE, InfluxDB, Grafana]
tags: [proxmox, metrics, influxdb, grafana, monitoring, dashboard]
wp: [B1-K3-W2, P2-K2-W2]
status: general
source: Proxmox VE documentatie | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De grafieken in de Proxmox-webinterface bewaren maar beperkte tijd. Met de ingebouwde metric server stuurt Proxmox statistieken van hosts, VM's, containers en opslag door naar een externe database, zodat je langere historie en eigen dashboards hebt.

## Voorbereiding

- Een InfluxDB 2-server met een organisatie, een bucket (bijvoorbeeld `proxmox`) en een API-token met schrijfrechten op die bucket.
- Een Grafana-server die de InfluxDB kan bereiken.
- Netwerktoegang van elke Proxmox-node naar de poort van InfluxDB (standaard 8086).

## Stappen in Proxmox

1. Ga naar Datacenter > Metric Server > Add > InfluxDB.
2. Vul naam, server, poort, protocol (HTTP of HTTPS), organisatie, bucket en token in.
3. Laat de optie Enabled aan staan en bevestig.

De instelling geldt voor het hele cluster en wordt bewaard in `/etc/pve/status.cfg`. Alle nodes sturen dus zelf hun gegevens door.

```bash safe
pvesh get /cluster/metrics/server
```

## Stappen in Grafana

1. Voeg een data source van het type InfluxDB toe met de querytaal Flux.
2. Vul URL, organisatie, token en standaardbucket in.
3. Klik op Save & test.
4. Maak een dashboard of importeer een bestaand Proxmox-dashboard uit de Grafana-community.

Controleer in InfluxDB welke gegevens binnenkomen:

```text output
import "influxdata/influxdb/schema"
schema.measurements(bucket: "proxmox")
```

## Veelvoorkomende fouten

| Symptoom | Oorzaak |
| --- | --- |
| Geen data in de bucket | Verkeerd token, organisatie of bucketnaam |
| Alleen een deel van de nodes | Firewall blokkeert poort 8086 vanaf sommige nodes |
| Certificaatfout | HTTPS met een zelfondertekend certificaat |

Gebruik een token met alleen schrijfrechten op die ene bucket, niet het beheerderstoken. Zet het token nooit in een dashboard of script.

## Controle achteraf

- Na enkele minuten staan er measurements in de bucket.
- In Grafana toont een paneel het CPU-gebruik van een node dat overeenkomt met de Proxmox-interface.
- Een VM die je start of stopt, verschijnt of verdwijnt in de grafieken.

---
id: virtualisatie-xcp-ng-xen-orchestra
title: XCP-ng en Xen Orchestra: open-source Xen-virtualisatie in de basis
category: virtualisatie
subcategory: Alternatieve Hypervisors
description: Introduceert de Xen-hypervisor via XCP-ng en het beheer met de xe-opdrachtregel en Xen Orchestra.
kind: concept
platform: XCP-ng
difficulty: beginner
tech: [XCP-ng, Xen, Xen Orchestra]
tags: [xcp-ng, xen, xen orchestra, xe, hypervisor, open source]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: XCP-ng | https://xcp-ng.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe een Xen-omgeving is opgebouwd en hoe je haar beheert. XCP-ng is een open-source virtualisatieplatform op basis van de Xen-hypervisor en een alternatief voor commerciele platformen.

## Opbouw

| Onderdeel | Rol |
| --- | --- |
| Xen-hypervisor | Draait direct op de hardware en verdeelt CPU en geheugen |
| Dom0 | Bijzondere beheer-VM met stuurprogramma's en de beheerlaag (XAPI) |
| DomU | Gast-VM's |
| Storage Repository (SR) | Opslagpool voor virtuele schijven, bijvoorbeeld lokaal of NFS |
| Pool | Groep hosts met gedeelde opslag voor live migratie |

Je installeert XCP-ng vanaf een ISO op de host. De beheeromgeving is Xen Orchestra (XO), een webinterface. Je koppelt een host of pool in XO via de serverinstellingen, met adres en inloggegevens van de host. Xen Orchestra is er als kant-en-klare appliance of als installatie vanuit de broncode.

## Beheer op de opdrachtregel

Op de host (dom0) gebruik je `xe`:

```bash safe
xe host-list
xe pool-list
xe sr-list
xe vm-list params=name-label,power-state
```

Een VM starten of netjes afsluiten:

```bash change
xe vm-start uuid=<uuid>
xe vm-shutdown uuid=<uuid>
```

## Praktische punten

- Installeer in elke gast de Xen-gasttools voor beter geheugen- en netwerkgedrag.
- Houd de hosts in een pool op dezelfde versie.
- Maak een back-up van de pool-metadata en van VM's, bijvoorbeeld via de back-upfuncties van XO.

## Veelvoorkomende fouten

- VM's met lokale opslag kunnen niet live tussen hosts verplaatst worden.
- Hosts met verschillende cpu-generaties in een pool kunnen problemen geven; gebruik een gelijke of compatibele set.

## Controle achteraf

- `xe host-list` toont de host met de juiste naam.
- In XO staat de host op verbonden en zie je de VM's en SR's.
- Een testVM start en is in XO bereikbaar via de console.

---
id: virtualisatie-nutanix-ahv-prism-concept
title: Nutanix AHV en Prism: hyperconverged virtualisatie in het kort
category: virtualisatie
subcategory: Alternatieve Hypervisors
description: Beschrijft de opbouw van een Nutanix-cluster met AHV, controller-VM's en Prism-beheer.
kind: concept
platform: Nutanix AHV
difficulty: gemiddeld
tech: [Nutanix, AHV, Prism]
tags: [nutanix, ahv, prism, hci, cvm, hyperconverged]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Nutanix | https://www.nutanix.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het idee achter hyperconvergentie en de onderdelen van een Nutanix-cluster begrijpen. Rekenkracht en opslag zitten in dezelfde servers; een apart SAN is niet nodig.

## Opbouw

| Onderdeel | Rol |
| --- | --- |
| AHV | Hypervisor op basis van KVM, op elke node |
| CVM | Controller-VM op elke node; levert de opslaglaag en beheerdiensten |
| Distributed Storage Fabric | De lokale schijven van alle nodes samengevoegd tot een pool |
| Prism Element | Webbeheer van een enkel cluster |
| Prism Central | Beheer van meerdere clusters en extra functies |

Gegevens worden over nodes gekopieerd. Met replicatiefactor 2 staat elk blok op twee nodes en overleeft het cluster het uitvallen van een node; factor 3 is zwaarder, maar veiliger. Een VM leest zo veel mogelijk van de lokale schijven van zijn eigen node.

## Beheer

Voor dagelijks werk gebruik je Prism. Op de opdrachtregel log je via SSH in op een CVM:

```bash safe
cluster status
ncli cluster info
acli vm.list
```

Alleen lezen dus; wijzigingen aan het cluster doe je liever via Prism of gedocumenteerde procedures.

## Praktische punten

- Plan capaciteit met een node extra, zodat een uitval en onderhoud de VM's niet in gevaar brengen.
- Een CVM nooit zomaar uitzetten; stop de diensten volgens de procedure van de leverancier.
- Updates (AOS en AHV) verlopen per node als rolling upgrade, met live migratie van de VM's.

## Veelvoorkomende fouten

- Een node als zelfstandige server behandelen en de CVM uitzetten.
- Te weinig vrije ruimte laten, waardoor herstel na een uitval niet meer past.

## Controle achteraf

- `cluster status` meldt dat de diensten op alle CVM's draaien.
- Prism toont geen kritieke waarschuwingen en de gegevensweerbaarheid staat op OK.
- Een testVM kan naar een andere node worden gemigreerd.

---
id: virtualisatie-kubevirt-vms-op-kubernetes
title: KubeVirt: virtuele machines draaien naast containers op Kubernetes
category: virtualisatie
subcategory: Kubernetes
description: Legt uit hoe KubeVirt virtuele machines als Kubernetes-resources beheert, met een voorbeeldmanifest.
kind: concept
platform: Kubernetes
difficulty: gevorderd
tech: [KubeVirt, Kubernetes, QEMU]
tags: [kubevirt, kubernetes, vm, virtctl, crd, operator]
wp: [B1-K2-W1, P2-K1-W1]
status: general
source: KubeVirt | https://kubevirt.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een VM beheren met dezelfde hulpmiddelen als containers. KubeVirt breidt Kubernetes uit met resourcetypen voor VM's. Elke VM draait in een pod, met QEMU/KVM in de pod.

## Onderdelen

| Onderdeel | Rol |
| --- | --- |
| virt-operator | Installeert en beheert KubeVirt zelf |
| virt-controller | Zet VM-definities om in pods |
| virt-handler | Draait op elke node en beheert de VM's daar |
| virt-launcher | De pod waarin de VM draait |
| VirtualMachine | De gewenste VM, blijft bestaan |
| VirtualMachineInstance | De draaiende instantie |

## Installatie

De nodes hebben hardwarevirtualisatie nodig. Controleer dat eerst op een node:

```bash safe
ls -l /dev/kvm
kubectl get kubevirt -n kubevirt
```

Installeer de operator en de bijbehorende resource volgens de officiele handleiding van KubeVirt (`kubevirt-operator.yaml` en `kubevirt-cr.yaml` van de gewenste release). Wacht tot de status Deployed is.

## Een VM aanmaken

```yaml
apiVersion: kubevirt.io/v1
kind: VirtualMachine
metadata:
  name: testvm
spec:
  runStrategy: Halted
  template:
    spec:
      domain:
        devices:
          disks:
            - name: containerdisk
              disk:
                bus: virtio
        resources:
          requests:
            memory: 128Mi
      volumes:
        - name: containerdisk
          containerDisk:
            image: quay.io/kubevirt/cirros-container-disk-demo
```

```bash change
kubectl apply -f testvm.yaml
virtctl start testvm
virtctl console testvm
```

Voor eigen schijven gebruik je persistente volumes; het hulpproject CDI importeert daarvoor schijfimages.

## Veelvoorkomende fouten

- Nested virtualisatie ontbreekt in een VM-gebaseerde testomgeving; de VM start dan niet.
- Een VM zonder persistente opslag verliest zijn gegevens bij een herstart van de containerdisk.

## Controle achteraf

```bash safe
kubectl get vm
kubectl get vmi
```

De VMI heeft status Running en een IP-adres. Controleer dat `virtctl stop testvm` de VMI weer verwijdert terwijl de VM-resource blijft.

---
id: virtualisatie-microvms-firecracker-kata
title: MicroVM's en sandboxed containers: Firecracker en Kata Containers
category: virtualisatie
subcategory: Containers
description: Beschrijft lichte VM's die containerisolatie versterken doordat elke workload een eigen kernel krijgt.
kind: concept
platform: Linux / Kubernetes
difficulty: gevorderd
tech: [Firecracker, Kata Containers, KVM, Kubernetes]
tags: [microvm, firecracker, kata, isolatie, kvm, runtimeclass]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Firecracker | https://firecracker-microvm.github.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Containers delen de kernel van de host. Een kernelfout kan dus meerdere workloads raken. MicroVM's geven elke workload een eigen kernel met beperkt extra opstartverlies.

## Vergelijking

| Eigenschap | Gewone container | MicroVM / sandboxed container |
| --- | --- | --- |
| Kernel | Gedeeld met de host | Eigen gastkernel |
| Isolatie | Namespaces en cgroups | Hardwarevirtualisatie (KVM) |
| Opstarttijd | Zeer kort | Kort, iets langer |
| Overhead | Minimaal | Extra geheugen per VM |

## Firecracker

Firecracker is een minimale virtual machine monitor op basis van KVM met een klein aantal apparaten. Het wordt bediend via een REST-API op een Unix-socket. Het vereist `/dev/kvm`.

```bash safe
ls -l /dev/kvm
```

```bash change
firecracker --api-sock /tmp/firecracker.socket
curl --unix-socket /tmp/firecracker.socket -X PUT http://localhost/actions -d '{"action_type":"InstanceStart"}'
```

Voor de start moet je eerst via dezelfde API een kernel (`/boot-source`) en een rootschijf (`/drives/rootfs`) instellen.

## Kata Containers

Kata is een container-runtime die elke pod in een lichte VM draait. In Kubernetes kies je hem per pod met een RuntimeClass:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: kata-test
spec:
  runtimeClassName: kata
  containers:
    - name: app
      image: busybox
      command: ["sleep", "3600"]
```

De naam van de RuntimeClass hangt af van hoe Kata is geinstalleerd; kijk met `kubectl get runtimeclass`.

## Veelvoorkomende fouten

- Geen KVM beschikbaar in een cloud-VM zonder geneste virtualisatie.
- Een RuntimeClass die niet op alle nodes bestaat; de pod blijft Pending.
- Aannemen dat een microVM alle risico's wegneemt; de hypervisor blijft kwetsbaar.

## Controle achteraf

```bash safe
kubectl get runtimeclass
kubectl exec kata-test -- uname -r
uname -r
```

De kernelversie in de pod verschilt van die van de node als de pod echt in een eigen VM draait.

---
id: virtualisatie-virtualbox-netwerkmodi
title: VirtualBox-netwerkmodi: NAT, NAT Network, Bridged, Host-only en Internal
category: virtualisatie
subcategory: Desktopvirtualisatie
description: Vergelijkt de netwerkopties van VirtualBox en wanneer je welke gebruikt.
kind: reference
platform: Oracle VirtualBox
difficulty: beginner
tech: [VirtualBox, VBoxManage]
tags: [virtualbox, netwerk, nat, bridged, host-only, internal]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Oracle VirtualBox | https://www.virtualbox.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De juiste netwerkmodus kiezen voor een VM in VirtualBox. De keuze bepaalt wie de VM kan bereiken en of de VM het internet op kan.

## Overzicht

| Modus | VM naar internet | Host naar VM | VM naar VM | Typisch gebruik |
| --- | --- | --- | --- | --- |
| NAT | Ja | Alleen via port forwarding | Nee | Standaard, internet voor een enkele VM |
| NAT Network | Ja | Alleen via port forwarding | Ja | Meerdere VM's met internet |
| Bridged | Ja | Ja | Ja | VM als gewoon apparaat op je lan |
| Host-only | Nee | Ja | Ja | Afgesloten lab met toegang vanaf de host |
| Internal | Nee | Nee | Ja, binnen dezelfde netwerknaam | Volledig geisoleerd lab |

## Instellen met VBoxManage

De VM moet uitgeschakeld zijn.

```bash change
VBoxManage modifyvm "lab1" --nic1 nat
VBoxManage modifyvm "lab1" --nic1 natnetwork --nat-network1 labnat
VBoxManage modifyvm "lab1" --nic1 bridged --bridgeadapter1 "Ethernet"
VBoxManage modifyvm "lab1" --nic1 hostonly --hostonlyadapter1 vboxnet0
VBoxManage modifyvm "lab1" --nic1 intnet --intnet1 labnet
```

Een NAT Network maak je eerst aan:

```bash change
VBoxManage natnetwork add --netname labnat --network "192.168.50.0/24" --enable --dhcp on
```

Port forwarding voor SSH op een NAT-adapter (host-poort 2222 naar gastpoort 22):

```bash change
VBoxManage modifyvm "lab1" --natpf1 "ssh,tcp,,2222,,22"
```

## Keuzehulp

- Alleen internet nodig: NAT.
- Meerdere VM's die elkaar moeten bereiken en internet nodig hebben: NAT Network.
- De VM moet voor anderen op het lan bereikbaar zijn: Bridged (let op beleid op bedrijfsnetwerken en wifi).
- Beheer vanaf de host zonder internet: Host-only.
- Test met aanvalsverkeer of een eigen router-VM: Internal.

## Veelvoorkomende fouten

- Bridged op wifi werkt niet altijd; sommige toegangspunten staan maar een MAC-adres per client toe.
- Twee VM's op NAT zien elkaar niet; gebruik NAT Network.
- Internal-VM's krijgen geen DHCP; zet er zelf een DHCP-server in of gebruik vaste IP-adressen.

## Controle achteraf

```bash safe
VBoxManage showvminfo "lab1" --machinereadable | grep -i nic
```

Controleer in de gast met `ip a` (Linux) of `ipconfig` (Windows) of het juiste adres is toegekend en test het gewenste verkeer met `ping`.

---
id: virtualisatie-virtualbox-guest-additions
title: VirtualBox Guest Additions installeren in Windows- en Linux-gasten
category: virtualisatie
subcategory: Desktopvirtualisatie
description: Stappenplan voor installatie en controle van Guest Additions en veelvoorkomende fouten.
kind: procedure
platform: Oracle VirtualBox
difficulty: beginner
tech: [VirtualBox, Windows, Linux]
tags: [virtualbox, guest additions, stuurprogramma, dkms, schermresolutie]
wp: [B1-K1-W3, B1-K2-W2]
status: general
source: Oracle VirtualBox | https://www.virtualbox.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Guest Additions zijn stuurprogramma's en hulpdiensten in de gast. Ze geven een beter beeld (schermgrootte past zich aan), gedeeld klembord, gedeelde mappen en betere muisintegratie.

## Windows-gast

1. Start de VM en log in.
2. Kies in het VM-venster Devices > Insert Guest Additions CD Image.
3. Open de cd-schijf in Verkenner en start `VBoxWindowsAdditions.exe`.
4. Volg de wizard en herstart de VM.

## Linux-gast

Installeer eerst de bouwhulpmiddelen en kernel-headers, anders mislukt de module-build. Op Debian of Ubuntu:

```bash change
sudo apt update
sudo apt install build-essential dkms linux-headers-$(uname -r)
```

Koppel daarna de Guest Additions-cd (Devices > Insert Guest Additions CD Image) en voer het script uit:

```bash change
sudo mount /dev/cdrom /mnt
sudo sh /mnt/VBoxLinuxAdditions.run
sudo reboot
```

Veel distributies leveren ook een eigen pakket (zoals `virtualbox-guest-utils` op Debian/Ubuntu). Gebruik dan niet beide methoden door elkaar.

## Veelvoorkomende fouten

| Melding of gedrag | Oplossing |
| --- | --- |
| Kernel headers niet gevonden | Installeer de headers voor de draaiende kernel en voer het script opnieuw uit |
| Module laadt niet bij Secure Boot | De module is niet ondertekend; onderteken hem of zet Secure Boot uit in de VM |
| Cd-schijf niet zichtbaar | Controleer of er een optisch station aan de VM hangt |
| Versie wijkt af van de host | Voer de Guest Additions opnieuw uit na een VirtualBox-update |

Bij problemen met de installatie vind je meer informatie in `/var/log/vboxadd-setup.log`.

## Controle achteraf

Linux:

```bash safe
lsmod | grep vbox
VBoxControl --version
```

Windows (PowerShell):

```powershell safe
Get-Service VBoxService
```

De module of dienst moet draaien. Verander de grootte van het VM-venster: de gastresolutie moet meeschalen. Test het klembord door tekst tussen host en gast te plakken.

---
id: virtualisatie-apple-silicon-arm-vms
title: Virtualisatie op Apple Silicon-Macs: ARM-gasten met UTM, Parallels en VMware Fusion
category: virtualisatie
subcategory: Desktopvirtualisatie
description: Legt uit waarom op ARM-Macs ARM-gasten nodig zijn en welke tools er zijn.
kind: concept
platform: macOS op Apple Silicon
difficulty: beginner
tech: [macOS, UTM, Parallels, VMware Fusion]
tags: [apple silicon, arm, utm, parallels, fusion, mac]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: UTM | https://mac.getutm.app/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Weten welke gasten en hulpmiddelen werken op een Mac met een Apple Silicon-chip (M-serie). Deze chips gebruiken de ARM-architectuur, geen x86.

## Het belangrijkste verschil

Een hypervisor deelt de processor van de host met de gast. Daarom draait op een ARM-Mac met volle snelheid alleen een gast voor ARM. Een x86-gast (bijvoorbeeld een standaard Windows 11 x64 of een amd64-Linux) vereist emulatie en is merkbaar trager.

```bash safe
uname -m
```

Op de Mac geeft dit `arm64`. In een Linux-ARM-gast zie je `aarch64`.

## Beschikbare tools

| Tool | Kenmerken |
| --- | --- |
| UTM | Grafische toepassing op basis van QEMU en de Apple-virtualisatielaag; kan ook x86 emuleren, maar langzaam |
| Parallels Desktop | Commercieel, uitgebreide integratie met macOS |
| VMware Fusion | Beschikbaar voor ARM-Macs; de licentievoorwaarden hangen van de leverancier af, dus controleer ze |
| VirtualBox | Bruikbaar op ARM-Macs in recente versies, met minder mogelijkheden; controleer de ondersteunde gasten |

## Wat kun je draaien?

- Linux voor ARM: kies een arm64-ISO (bij Ubuntu Server bijvoorbeeld de arm64-variant).
- Windows voor ARM: een ARM-versie van Windows 11 met de licentie van jezelf.
- macOS-gasten: mogelijk via de virtualisatielaag van Apple, met beperkingen.

Gebruik je containers, houd dan rekening met het platform van de image. Een amd64-image draait op een ARM-Mac in emulatie.

## Veelvoorkomende fouten

- Een x86-ISO downloaden en zich afvragen waarom de installatie niet start of erg traag is.
- Te weinig geheugen toewijzen; de Mac deelt zijn geheugen met de gast.
- Vertrouwen op oude handleidingen voor Intel-Macs.

## Controle achteraf

- In de gast geeft `uname -m` (Linux) of Systeeminformatie (Windows) een ARM-architectuur aan.
- Het scherm schaalt mee met het venster en het netwerk werkt.
- Ga na of de VM binnen redelijke tijd opstart; zo niet, dan is het vaak een x86-image.
