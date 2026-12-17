---
id: virt-truenas-scale
title: Virtualisatie en apps op TrueNAS SCALE
category: virtualisatie
subcategory: Platformen
description: Beschrijft hoe TrueNAS SCALE VM's en containerapps draait naast zijn opslagfuncties.
kind: concept
platform: TrueNAS SCALE, KVM, Linux
difficulty: gemiddeld
tech: [TrueNAS SCALE, KVM, ZFS, Docker]
tags: [truenas, scale, zfs, zvol, vm, apps, kvm]
wp: [B1-K2-W1]
status: general
source: TrueNAS | https://www.truenas.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

TrueNAS SCALE is een op Linux gebouwde opslagserver met ZFS. Naast bestandsdeling kan het ook VM's en apps draaien. Je leert wanneer dat verstandig is en hoe de onderdelen samenhangen.

## Twee manieren om werk te draaien

| Onderdeel | Techniek | Opslag | Geschikt voor |
| --- | --- | --- | --- |
| Virtuele machines | KVM met QEMU | Zvol of bestand op een dataset | Volledige besturingssystemen, bijvoorbeeld Windows of een Linux-server |
| Apps | Containers (in nieuwere versies Docker, in oudere versies Kubernetes via k3s) | Datasets die je aan de app koppelt | Losse diensten zoals een mediaserver of een back-uptool |

De exacte appmotor hangt af van de SCALE-versie. Controleer in de documentatie van jouw versie welke motor wordt gebruikt.

## Ontwerpkeuzes

1. Maak een eigen dataset of pool voor VM-schijven. Een zvol geeft de VM een blokapparaat, wat goed past bij ZFS.
2. Geef VM's niet meer geheugen dan je kunt missen. ZFS gebruikt veel RAM als cache, en de VM concurreert daarmee.
3. De VM kan de host niet bereiken via de fysieke netwerkpoort waar de host zelf op zit. Maak daarom een bridge aan en hang de VM daaraan.
4. Gebruik de VM-functie voor lichte labs. Een productiecluster met live-migratie hoort bij een echt virtualisatieplatform.

## Bekijken vanaf de shell

```bash safe
zfs list -t volume
zfs list -o name,used,avail,mountpoint
```

Het eerste commando toont de zvols, dus de schijven van je VM's. Het tweede laat zien hoeveel ruimte datasets gebruiken.

Op versies met Docker toont dit de draaiende app-containers:

```bash safe
docker ps
```

## Veelgemaakte fouten

- **Alles op één pool zonder reservering.** Een volle pool maakt ZFS traag en kan VM's laten vastlopen. Houd ruim vrije ruimte over.
- **Apps en VM's direct aanpassen via de shell.** Het beheerplatform kan wijzigingen overschrijven. Gebruik de webinterface.

## Controle achteraf

1. Je weet het verschil tussen een VM en een app op TrueNAS SCALE.
2. `zfs list -t volume` toont de zvol van je test-VM.
3. De VM bereikt het netwerk via een bridge en de host blijft bereikbaar.

---
id: virt-ovirt-olvm
title: oVirt en Oracle Linux Virtualization Manager: centraal KVM-beheer
category: virtualisatie
subcategory: Platformen
description: Verklaart de opbouw met engine, hosts en storage domains en waar het platform nog wordt gebruikt.
kind: concept
platform: oVirt, Oracle Linux Virtualization Manager, KVM
difficulty: gevorderd
tech: [oVirt, OLVM, KVM, libvirt, VDSM]
tags: [ovirt, olvm, engine, vdsm, storage domain, hosted engine, kvm]
wp: [B1-K2-W1]
status: general
source: oVirt | https://www.ovirt.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

oVirt beheert veel KVM-hosts vanuit één webinterface. Oracle Linux Virtualization Manager (OLVM) is op oVirt gebaseerd. Je leert de onderdelen kennen, zodat je een bestaande omgeving kunt lezen en onderhouden.

## Opbouw

| Onderdeel | Rol |
| --- | --- |
| Engine | Beheerserver met webportaal en database. Hier beheer je alles. |
| Host | Linux-server met KVM en libvirt waar de VM's draaien |
| VDSM | Dienst op elke host die opdrachten van de engine uitvoert |
| Data center | Hoogste logische groep, bevat clusters en storage |
| Cluster | Groep hosts met dezelfde CPU-familie, waarbinnen VM's kunnen migreren |
| Storage domain | Gedeelde opslag voor schijven, via NFS, iSCSI, Fibre Channel of GlusterFS |

De engine kan als zelfstandige VM of als hosted engine draaien. Bij een hosted engine draait de engine zelf als VM op de hosts en start een andere host hem opnieuw als zijn host uitvalt.

## Waar zie je het nog

OLVM wordt gebruikt door organisaties die al op Oracle Linux en Oracle-software draaien. Het oVirt-project zelf is een communityproject. Controleer vóór een nieuwe uitrol de supportstatus van de versie die je wilt gebruiken.

## Controles op de omgeving

Op de engine-server:

```bash safe
systemctl status ovirt-engine
```

Op een host van een hosted-engine-opstelling:

```bash safe
hosted-engine --vm-status
systemctl status vdsmd
```

## Veelgemaakte fouten

- **Een host direct met virsh aanpassen.** VDSM beheert libvirt. Wijzigingen buiten de engine om worden teruggedraaid of veroorzaken verschillen.
- **Hosts met verschillende CPU-families in één cluster.** Live-migratie werkt dan niet of de cluster-CPU-instelling moet omlaag.
- **Storage domain zonder back-up.** De back-up van de engine-database en een exportroutine regel je zelf.

## Controle achteraf

1. Je kunt engine, host, cluster en storage domain uitleggen.
2. De status van `ovirt-engine` en `vdsmd` is actief.
3. Je weet waar de supportstatus van jouw versie staat.

---
id: virt-drbd-linstor
title: DRBD en LINSTOR: gerepliceerde blokopslag voor VM's
category: virtualisatie
subcategory: Opslag
description: Beschrijft hoe DRBD schijven synchroon tussen nodes spiegelt en hoe LINSTOR dit beheert voor Proxmox of Kubernetes.
kind: concept
platform: Linux, Proxmox VE, Kubernetes
difficulty: gevorderd
tech: [DRBD, LINSTOR, Proxmox VE, Kubernetes]
tags: [drbd, linstor, replicatie, blokopslag, quorum, split-brain, proxmox]
wp: [B1-K2-W1]
status: general
source: LINBIT | https://linbit.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

DRBD spiegelt een blokapparaat via het netwerk naar een of meer andere servers, zonder gedeelde SAN. LINSTOR beheert veel DRBD-resources automatisch. Zo krijg je opslag waarvan elke VM-schijf op meerdere nodes staat.

## Hoe DRBD werkt

Elke schrijfactie op de primaire node wordt ook naar de secundaire node gestuurd. Het replicatieprotocol bepaalt wanneer een schrijfactie als klaar geldt.

| Protocol | Gedrag | Gebruik |
| --- | --- | --- |
| A | Klaar zodra lokaal geschreven en verstuurd | Asynchroon, over grote afstand |
| B | Klaar zodra de andere node het ontvangen heeft | Zelden gebruikt |
| C | Klaar zodra beide nodes hebben weggeschreven | Standaard voor synchrone replicatie |

Protocol C voorkomt gegevensverlies bij uitval van een node, maar elke schrijfactie wacht op het netwerk. Zorg daarom voor een snelle en lage-latentieverbinding.

## Wat LINSTOR toevoegt

- Een **controller** bewaart de configuratie en een **satellite** draait op elke storage-node.
- Je definieert een storage pool (bijvoorbeeld op LVM of ZFS) en een resource group met het aantal replica's. LINSTOR maakt daarna volumes aan en plaatst de replica's.
- Voor Proxmox VE bestaat een aparte storage-plugin. Voor Kubernetes gebruik je een CSI-driver, zodat een volume op meerdere nodes staat.

## Status bekijken

```bash safe
drbdadm status
linstor node list
linstor storage-pool list
linstor resource list
```

## Veelgemaakte fouten

- **Twee nodes zonder derde stem.** Zonder quorum kunnen beide nodes zichzelf primair maken (split-brain). Gebruik een tiebreaker of derde node.
- **Replicatie over het gewone netwerk.** Gebruik een apart netwerk, anders concurreert het met VM-verkeer.
- **DRBD zien als back-up.** Een verwijderd bestand is op alle replica's weg.

## Controle achteraf

1. `drbdadm status` toont de resources als UpToDate op alle nodes.
2. Je kunt uitleggen waarom protocol C veilig is, maar trager.
3. Je weet waarom een derde node of tiebreaker nodig is.

---
id: virt-virtio-rng
title: Entropie in VM's: virtio-rng en trage opstart door gebrek aan randomness
category: virtualisatie
subcategory: Algemeen beheer
description: Verklaart waarom gasten soms wachten op entropie en hoe een virtueel RNG-apparaat dat oplost.
kind: troubleshooting
platform: KVM, QEMU, Proxmox VE, Linux
difficulty: gemiddeld
tech: [virtio-rng, KVM, libvirt, Proxmox VE]
tags: [entropie, virtio-rng, random, opstart, ssh, libvirt]
wp: [B1-K2-W2]
status: general
source: Linux KVM | https://www.linux-kvm.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een VM heeft weinig hardware-gebeurtenissen om willekeurigheid uit te halen. Sommige diensten blijven dan wachten bij het opstarten. Je herkent het probleem en geeft de VM een virtueel RNG-apparaat.

## Symptomen

- Een Linux-VM doet er lang over bij het genereren van SSH-hostsleutels of bij het starten van een dienst die sleutels maakt.
- Oudere kernels tonen een lage waarde in `entropy_avail`.
- Nieuwere kernels vullen de pool snel, dus het probleem komt vooral voor bij oudere gasten.

## Diagnose in de gast

```bash safe
cat /proc/sys/kernel/random/entropy_avail
cat /sys/devices/virtual/misc/hw_random/rng_current
lsmod | grep virtio_rng
```

Staat bij `rng_current` het woord virtio_rng, dan gebruikt de gast al het virtuele apparaat.

## Apparaat toevoegen

| Platform | Instelling |
| --- | --- |
| libvirt | In de domein-XML bij devices: een rng-element met model virtio en backend /dev/urandom |
| Proxmox VE | Hardwareoptie VirtIO RNG, of op de opdrachtregel `qm set <vmid> --rng0 source=/dev/urandom` |

Voorbeeld voor libvirt:

```xml
<rng model='virtio'>
  <backend model='random'>/dev/urandom</backend>
</rng>
```

Start de VM daarna volledig opnieuw, zodat het apparaat verschijnt. De gast heeft de kernelmodule `virtio_rng` nodig; standaard Linux-kernels hebben die.

## Alternatief in de gast

Installeer een entropiedienst zoals `haveged` of `rng-tools`. Dat is een noodoplossing: het virtuele apparaat is netter, omdat de host de bron levert.

## Veelgemaakte fouten

- **Bron /dev/random op de host kiezen.** Dat kan de host leegtrekken als veel VM's tegelijk lezen. `/dev/urandom` is voor dit doel voldoende.
- **Alleen herstarten binnen de gast.** Een nieuw apparaat verschijnt pas na een stop en start van de VM.

## Controle achteraf

1. `rng_current` noemt `virtio_rng`.
2. De VM start zonder lange pauze bij het genereren van sleutels.
3. De hostbron is `/dev/urandom` en niet `/dev/random`.

---
id: virt-vm-watchdog
title: Een virtuele watchdog (i6300esb) gebruiken om vastgelopen VM's te herstarten
category: virtualisatie
subcategory: KVM en QEMU
description: Laat zien hoe je een watchdog-apparaat toevoegt en in de gast activeert zodat een hang automatisch wordt hersteld.
kind: procedure
platform: KVM, QEMU, libvirt, Proxmox VE, Linux
difficulty: gevorderd
tech: [KVM, libvirt, i6300esb, watchdog]
tags: [watchdog, i6300esb, hang, herstart, libvirt, proxmox]
wp: [B1-K2-W2]
status: general
source: Linux KVM | https://www.linux-kvm.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een watchdog is een timer die de gast steeds moet resetten. Stopt de gast daarmee omdat hij vastloopt, dan voert de hypervisor een actie uit, bijvoorbeeld een reset. Zo herstelt een VM zonder dat iemand ingrijpt.

## Stap 1: apparaat toevoegen aan de VM

| Platform | Instelling |
| --- | --- |
| libvirt | Element watchdog met model i6300esb en action reset in de domein-XML |
| Proxmox VE | `qm set <vmid> --watchdog model=i6300esb,action=reset` |

Voorbeeld voor libvirt:

```xml
<watchdog model='i6300esb' action='reset'/>
```

Andere acties in libvirt zijn onder meer poweroff, shutdown, pause en none. Stop en start de VM volledig.

## Stap 2: activeren in de gast

De gast heeft een driver en een programma nodig dat de timer steeds bijwerkt.

```bash change
sudo modprobe i6300esb
ls -l /dev/watchdog
sudo apt install watchdog
```

Het pakket `watchdog` (op Debian en Ubuntu) leest `/etc/watchdog.conf`. Zet daar de regel `watchdog-device = /dev/watchdog` aan en start de dienst:

```bash change
sudo systemctl enable --now watchdog
```

Een alternatief zonder extra pakket is `RuntimeWatchdogSec=` in `/etc/systemd/system.conf`, waarna systemd de timer bijwerkt.

## Testen

Waarschuwing: de test herstart de VM abrupt. Doe dit niet op een productie-VM zonder afspraak en sla eerst je werk op.

```bash danger
sudo systemctl stop watchdog
sudo sh -c 'echo x > /dev/watchdog'
```

Na de time-out van de timer (met de standaardinstelling van de driver ongeveer een halve minuut) reset de hypervisor de VM.

## Veelgemaakte fouten

- **Alleen het apparaat toevoegen.** Zonder driver of programma in de gast gebeurt er niets.
- **Te korte time-out op een drukke VM.** Een zware belasting kan een nuttige VM onterecht resetten.

## Controle achteraf

1. `/dev/watchdog` bestaat in de gast.
2. De dienst `watchdog` draait.
3. Een bewuste test laat de VM resetten en weer opstarten.

---
id: virt-vmcli-workstation
title: vmcli in VMware Workstation: VM's beheren vanaf de opdrachtregel
category: virtualisatie
subcategory: Desktopvirtualisatie
description: Beschrijft de nieuwere vmcli-tool en hoe die zich verhoudt tot vmrun voor het scripten van labs.
kind: reference
platform: VMware Workstation, Windows, Linux
difficulty: gemiddeld
tech: [VMware Workstation, vmcli, vmrun]
tags: [vmcli, vmrun, workstation, scripting, lab, opdrachtregel]
wp: [B1-K2-W1]
status: general
source: VMware | https://www.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met VMware Workstation kun je VM's niet alleen met de grafische interface beheren. Je leert twee opdrachtregeltools kennen, `vmrun` en het nieuwere `vmcli`, en kiest de juiste voor een script.

## Vergelijking

| Eigenschap | vmrun | vmcli |
| --- | --- | --- |
| Beschikbaarheid | Al jaren onderdeel van Workstation en Fusion | Nieuwer, alleen in recente versies |
| Sterk in | Starten, stoppen, snapshots en opdrachten in de gast | Beheer van VM's en hun instellingen via onderwerpen en subopdrachten |
| Aanpak | Eén vaste syntaxis met het type host (`-T ws`) | Gegroepeerde opdrachten met eigen hulptekst |
| Documentatie | Uitgebreid en breed bekend | Lees de ingebouwde hulp van jouw versie |

De beschikbare opdrachten van `vmcli` verschillen per versie. Verzin dus geen subopdrachten, maar lees de hulp.

```text
vmcli --help
```

## Voorbeelden met vmrun

```powershell safe
vmrun -T ws list
vmrun -T ws listSnapshots "D:\VMs\lab01\lab01.vmx"
```

Deze twee tonen de draaiende VM's en de snapshots van een VM. Ze veranderen niets.

```powershell change
vmrun -T ws start "D:\VMs\lab01\lab01.vmx" nogui
vmrun -T ws snapshot "D:\VMs\lab01\lab01.vmx" "voor-test"
vmrun -T ws stop "D:\VMs\lab01\lab01.vmx" soft
```

Dit start de VM zonder venster, maakt een snapshot en sluit de VM netjes af. Het pad naar `vmrun.exe` staat in de installatiemap van Workstation, die je eventueel aan `PATH` toevoegt.

## Advies voor scripts

1. Gebruik `vmrun` voor het levenscyclusbeheer van een lab: starten, snapshot, terugzetten, stoppen.
2. Probeer `vmcli` voor beheer en inrichting als je versie het heeft.
3. Zet het pad naar het vmx-bestand tussen aanhalingstekens en schrijf de logica zo dat een mislukte stap het script stopt.

## Controle achteraf

1. `vmrun -T ws list` toont je draaiende VM's.
2. `vmcli --help` bestaat op jouw installatie en je hebt de uitvoer gelezen.
3. Je script maakt een snapshot voordat het iets aanpast.

---
id: virt-kvm-usb-passthrough
title: USB-apparaten doorgeven aan KVM- en Proxmox-VM's
category: virtualisatie
subcategory: KVM en QEMU
description: Vergelijkt doorgeven per vendor/product-ID, per poort en via een complete USB-controller.
kind: procedure
platform: KVM, libvirt, Proxmox VE, Linux
difficulty: gemiddeld
tech: [KVM, libvirt, Proxmox VE, USB, IOMMU]
tags: [usb, passthrough, libvirt, proxmox, lsusb, vendor id, controller]
wp: [B1-K2-W1]
status: general
source: Proxmox | https://www.proxmox.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je geeft een fysiek USB-apparaat van de host door aan een VM, bijvoorbeeld een dongle of een stick. Je kiest de methode die past bij je situatie.

## Drie methoden

| Methode | Werking | Voordeel | Nadeel |
| --- | --- | --- | --- |
| Vendor- en product-ID | Het apparaat wordt herkend aan zijn ID, op welke poort het ook zit | Eenvoudig, poort wisselen kan | Twee gelijke apparaten zijn niet te onderscheiden |
| Bus en poort | Alles wat op die poort zit, wordt doorgegeven | Gelijke apparaten uit elkaar te houden | Verplaatsen naar een andere poort breekt de koppeling |
| Hele USB-controller | De controller zelf gaat via PCI-passthrough naar de VM | Beste compatibiliteit en snelheid | Alle poorten van die controller zijn voor de host weg |

## Eerst het apparaat vinden

```bash safe
lsusb
lsusb -t
```

`lsusb` toont per apparaat het ID in de vorm `vendor:product`. `lsusb -t` laat de bus en poort zien.

## Proxmox VE

```bash change
qm set 100 --usb0 host=1234:abcd
qm set 100 --usb1 host=1-4
```

De eerste regel gebruikt vendor:product, de tweede bus-poort. Vervang 100 door het eigen VM-nummer en gebruik de waarden uit `lsusb`. Voeg `usb3=1` toe als het apparaat USB 3 nodig heeft. Een controller geef je door met `--hostpci0` en vereist een werkende IOMMU.

## libvirt

Maak een bestand `usb.xml` aan met het apparaat:

```xml
<hostdev mode='subsystem' type='usb' managed='yes'>
  <source>
    <vendor id='0x1234'/>
    <product id='0xabcd'/>
  </source>
</hostdev>
```

```bash change
virsh attach-device mijnvm usb.xml --live --config
```

## Veelgemaakte fouten

- **Een apparaat dat ook de host gebruikt.** Een toetsenbord of opslagapparaat van de host kun je beter niet doorgeven.
- **VM-migratie vergeten.** Een VM met een doorgegeven apparaat kan niet live naar een andere host.

## Controle achteraf

1. Het apparaat verschijnt in de VM, bijvoorbeeld in `lsusb` in een Linux-gast.
2. Je weet welke methode je koos en waarom.
3. Na een herstart van de VM is het apparaat nog gekoppeld.

---
id: virt-virtuele-schijf-verkleinen
title: Een virtuele schijf verkleinen: waarom het lastig is en veilige methoden
category: virtualisatie
subcategory: Opslag
description: Legt uit waarom verkleinen risicovoller is dan vergroten en welke stappen per platform veilig zijn.
kind: procedure
platform: KVM, VMware, Hyper-V, Linux, Windows
difficulty: gevorderd
tech: [qemu-img, Hyper-V, VMDK, VHDX, ext4]
tags: [verkleinen, shrink, vhdx, qcow2, vmdk, partitie, back-up]
wp: [B1-K2-W2]
status: general
source: Linux KVM | https://www.linux-kvm.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een virtuele schijf vergroten is gemakkelijk, verkleinen niet. Je leert waarom en volgt de veilige volgorde, zodat je geen gegevens verliest.

## Waarom het risicovol is

Het bestand van de virtuele schijf weet niet welke blokken het bestandssysteem in de gast gebruikt. Verklein je de schijf zonder eerst partitie en bestandssysteem kleiner te maken, dan snijd je gegevens af. Daarom geldt altijd dezelfde volgorde:

1. Maak een back-up of snapshot-kopie die je kunt terugzetten.
2. Verklein het bestandssysteem in de gast.
3. Verklein de partitie.
4. Verklein pas daarna de virtuele schijf.

## Per platform

| Platform | Aandachtspunt |
| --- | --- |
| Hyper-V (VHDX) | Verklein de partitie in de gast; `Resize-VHD` met `-ToMinimumSize` bepaalt daarna de kleinste veilige grootte |
| KVM (qcow2 of raw) | `qemu-img resize --shrink` doet alleen wat je vraagt, het controleert niets |
| VMware (VMDK) | Het bestand krimpt via de tool van het product, nadat de gast vrije ruimte heeft vrijgegeven |
| Proxmox VE | De webinterface en `qm resize` kunnen alleen vergroten; verkleinen doe je buiten Proxmox om |

Bestandssystemen verschillen: ext4 kun je verkleinen, XFS niet. Bij XFS maak je een nieuwe kleinere schijf en kopieer je de gegevens.

## Voorbeeld op Hyper-V

```powershell safe
Get-VHD -Path "D:\VMs\app01.vhdx"
```

Dit toont de huidige en minimale grootte. Verklein eerst de partitie in de gast en zet de VM uit.

```powershell danger
Resize-VHD -Path "D:\VMs\app01.vhdx" -ToMinimumSize
```

Waarschuwing: dit verkleint de schijf definitief. Maak vooraf een back-up.

## Veiliger alternatief

Maak een nieuwe, kleinere schijf, koppel die aan de VM en kopieer de gegevens of gebruik een kloon. Dat kost meer tijd, maar je oude schijf blijft intact tot je zeker weet dat alles werkt.

## Controle achteraf

1. De VM start en alle gegevens zijn aanwezig.
2. Een controle van het bestandssysteem in de gast meldt geen fouten.
3. Je hebt de back-up pas verwijderd nadat je de VM enkele dagen gebruikte.

---
id: virt-vmware-hcx
title: VMware HCX: workloads migreren tussen datacenters en de cloud
category: virtualisatie
subcategory: VMware vSphere
description: Beschrijft de migratietypen en netwerkextensie van HCX in het kort.
kind: concept
platform: VMware vSphere, VMware HCX
difficulty: gevorderd
tech: [VMware HCX, vSphere, vMotion, NSX]
tags: [hcx, migratie, netwerkextensie, vmotion, bulk, service mesh]
wp: [B1-K2-W1]
status: general
source: VMware | https://www.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

VMware HCX verplaatst VM's tussen twee omgevingen, bijvoorbeeld van een oud datacenter naar een nieuw, of naar een cloudplatform op basis van VMware. Je leert de onderdelen en migratietypen kennen.

## Onderdelen

| Onderdeel | Taak |
| --- | --- |
| HCX Manager | Beheert de koppeling en staat aan beide kanten |
| Service Mesh | Verbindt een bron- en doelomgeving met de nodige appliances |
| Interconnect | Verzorgt het versleutelde migratieverkeer tussen de sites |
| Netwerkextensie | Rekt een VLAN uit, zodat een VM na verplaatsing hetzelfde IP-adres behoudt |

## Migratietypen

| Type | Werking | Uitval |
| --- | --- | --- |
| Bulk | Repliceert de VM en doet daarna een herstart op het doel | Korte uitval bij overschakeling |
| vMotion | Live verplaatsing van één VM | Geen merkbare uitval |
| Cold | Verplaatst een uitgeschakelde VM | De VM staat uit |
| Replication Assisted vMotion | Combineert replicatie met vMotion voor meerdere VM's | Geen of zeer korte uitval |

HCX kent ook migratie voor gasten op niet-VMware-platforms. Welke typen beschikbaar zijn, hangt af van de versie en de licentie.

## Opzet in grote lijnen

1. Plaats een HCX Manager bij de bron en bij het doel.
2. Koppel beide sites (site pairing).
3. Maak profielen voor netwerk en compute en richt een service mesh in.
4. Rek bij behoefte een netwerk uit met de netwerkextensie.
5. Plan een migratie per groep VM's en kies per groep het type.

## Veelgemaakte fouten

- **Te weinig bandbreedte tussen de sites.** Bulkmigraties en replicatie duren dan erg lang.
- **Netwerkextensie als blijvende oplossing.** Verkeer loopt via beide sites. Gebruik het tijdelijk en verplaats ook de gateway.
- **Niet-compatibele hardwareversie of vSphere-versie.** Controleer de compatibiliteit vóór je begint.

## Controle achteraf

1. De VM draait op het doel met de verwachte IP-instellingen.
2. De netwerkextensie wordt verwijderd zodra alle VM's zijn verplaatst.
3. De bron-VM is pas na een afgesproken periode opgeruimd.

---
id: virt-veeam-architectuur
title: Veeam Backup & Replication: architectuur met back-upserver, proxy en repository
category: virtualisatie
subcategory: Back-up
description: Verklaart de rollen binnen Veeam en hoe je een eerste back-upjob voor VM's opzet.
kind: concept
platform: Veeam Backup & Replication, VMware vSphere, Hyper-V
difficulty: gemiddeld
tech: [Veeam, vSphere, Hyper-V, PowerShell]
tags: [veeam, back-up, proxy, repository, backup server, job, 3-2-1]
wp: [B1-K2-W1]
status: general
source: Veeam | https://www.veeam.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veeam maakt back-ups van VM's op een hypervisor. Je leert de rollen kennen en zet een eerste back-upjob op in de juiste volgorde.

## De rollen

| Rol | Taak |
| --- | --- |
| Back-upserver | Beheert jobs, schema's en de configuratiedatabase. Hier staat de console. |
| Proxy | Leest de VM-gegevens van de hypervisor, comprimeert ze en stuurt ze naar de repository |
| Repository | Bewaart de back-upbestanden, bijvoorbeeld op een Windows- of Linux-server, een netwerkshare of objectopslag |
| Beheerde server | De hypervisor of vCenter die je aan Veeam toevoegt |

Bij kleine omgevingen draaien alle rollen op één server. Bij groei verplaats je de proxy en repository naar aparte machines, zodat de belasting verdeeld wordt.

## Eerste back-upjob in stappen

1. Voeg de vCenter of Hyper-V-host toe als beheerde server.
2. Voeg een repository toe op een schijf met voldoende ruimte, niet op de schijf van de back-upserver zelf.
3. Laat de proxy op automatisch staan of wijs er een aan.
4. Maak een back-upjob voor virtuele machines, kies de VM's, de repository en de bewaartermijn.
5. Stel een schema in en laat de job één keer handmatig draaien.

## Controleren met PowerShell

Op de back-upserver is een PowerShell-module beschikbaar.

```powershell safe
Get-VBRJob
Get-VBRBackupRepository
Get-VBRViProxy
```

De opdrachten tonen de jobs, de repositories en de VMware-proxy's. Ze veranderen niets.

## Veelgemaakte fouten

- **Alle back-ups op dezelfde opslag als de productie.** Bij een storing verlies je beide. Houd je aan de 3-2-1-regel: drie kopieën, twee media, één elders.
- **Nooit een herstel testen.** Een back-up is pas goed als een herstel werkt.
- **Back-upserver als enige kopie van de configuratie.** Exporteer ook de configuratiebackup van Veeam.

## Controle achteraf

1. De eerste job eindigt met de status geslaagd.
2. `Get-VBRBackupRepository` toont de repository met vrije ruimte.
3. Je hebt één VM als test teruggezet.
