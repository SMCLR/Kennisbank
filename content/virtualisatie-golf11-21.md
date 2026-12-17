---
id: virt-hyperv-vm-load-balancing
title: VM Load Balancing in een Hyper-V-failovercluster
category: virtualisatie
subcategory: Hyper-V
description: Verklaart hoe Windows Server VM's automatisch over clusternodes verdeelt en welke instellingen je hebt.
kind: concept
platform: Windows Server, Hyper-V, Failover Clustering
difficulty: gevorderd
tech: [Hyper-V, Failover Clustering, Live Migration]
tags: [load balancing, cluster, live migration, autobalancer, node fairness]
wp: [B1-K2-W1]
status: general
source: Microsoft | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een Hyper-V-cluster kan één node vol raken terwijl een andere bijna leeg is. VM Load Balancing (ook node fairness genoemd) meet de belasting en verplaatst VM's met live migration naar een rustiger node. Je leert hoe het werkt en hoe je het instelt.

## Hoe het werkt

Het cluster kijkt naar geheugengebruik en processorbelasting per node. Overschrijdt een node de drempel, dan worden VM's één voor één live gemigreerd naar een node met ruimte. De VM's blijven draaien.

Twee clustereigenschappen sturen dit aan:

| Eigenschap | Waarde | Betekenis |
| --- | --- | --- |
| AutoBalancerMode | 0 | Uit |
| AutoBalancerMode | 1 | Balanceren zodra een node toetreedt |
| AutoBalancerMode | 2 | Bij toetreden en daarna elke 30 minuten |
| AutoBalancerLevel | 1 | Laag: verplaatsen bij meer dan 80% belasting |
| AutoBalancerLevel | 2 | Gemiddeld: bij meer dan 70% |
| AutoBalancerLevel | 3 | Hoog: bij ongeveer 5% boven het gemiddelde van de nodes |

## Instellingen bekijken en wijzigen

```powershell safe
Get-Cluster | Format-List AutoBalancerMode, AutoBalancerLevel
```

```powershell change
(Get-Cluster).AutoBalancerMode = 2
(Get-Cluster).AutoBalancerLevel = 2
```

## Let op

- Beheer je het cluster met System Center Virtual Machine Manager, dan neemt Dynamic Optimization de taak over en staat de ingebouwde functie uit.
- Live migration moet werken tussen alle nodes (zelfde processorfamilie of processorcompatibiliteit aan).
- Een te agressief niveau veroorzaakt veel verplaatsingen en netwerkverkeer op het migratienetwerk.

## Controle achteraf

1. `Get-Cluster` toont de gewenste waarden voor AutoBalancerMode en AutoBalancerLevel.
2. Na een node-herstart zie je in Failover Cluster Manager dat VM's terugverdeeld worden.
3. Er zijn geen mislukte live migrations in het clusterlogboek.

---
id: virt-hyperv-eventlogs
title: Hyper-V-gebeurtenislogboeken lezen: VMMS, Worker en Hypervisor
category: virtualisatie
subcategory: Hyper-V
description: Wijst de belangrijkste Hyper-V-logboeken aan en laat zien welke events bij typische storingen horen.
kind: troubleshooting
platform: Windows Server, Hyper-V
difficulty: gemiddeld
tech: [Hyper-V, Event Viewer, PowerShell]
tags: [eventlog, vmms, worker, hypervisor, get-winevent, storing]
wp: [B1-K3-W1]
status: general
source: Microsoft | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een VM die niet start of een mislukte migratie staat de oorzaak bijna altijd in een Hyper-V-logboek. Je leert welk logboek bij welk probleem hoort en hoe je het snel doorzoekt met PowerShell.

## Welk logboek waarvoor

| Logboek | Bevat |
| --- | --- |
| Hyper-V-VMMS | Beheerservice: aanmaken, starten, checkpoints, migraties, configuratiefouten |
| Hyper-V-Worker | Per VM-proces: fouten bij opstarten, geheugen, opslag en netwerk van die VM |
| Hyper-V-Hypervisor | De hypervisor zelf: opstarten, schedulertype, hardware-ondersteuning |
| Hyper-V-Compute | Hostcompute-laag, onder meer de levenscyclus van VM's en containers |
| Hyper-V-VID | Virtualization Infrastructure Driver: geheugen en partities |

Elk logboek heeft een Admin- en vaak een Operational-kanaal. Kijk eerst naar Admin.

## Zoeken met PowerShell

Toon alle beschikbare Hyper-V-logboeken met het aantal events:

```powershell safe
Get-WinEvent -ListLog *Hyper-V* | Where-Object RecordCount | Format-Table LogName, RecordCount
```

Haal de laatste fouten en waarschuwingen uit de VMMS-beheerservice (niveau 2 is fout, 3 waarschuwing):

```powershell safe
Get-WinEvent -FilterHashtable @{ LogName='Microsoft-Windows-Hyper-V-VMMS-Admin'; Level=2,3 } -MaxEvents 20 |
  Format-Table TimeCreated, Id, Message -Wrap
```

Zoek events van de afgelopen dag in het Worker-logboek:

```powershell safe
Get-WinEvent -FilterHashtable @{ LogName='Microsoft-Windows-Hyper-V-Worker-Admin'; StartTime=(Get-Date).AddDays(-1) }
```

## Werkwijze bij een storing

1. Noteer het tijdstip van de fout en de naam van de VM.
2. Lees eerst VMMS (wat vroeg de beheerservice?), dan Worker (wat deed het VM-proces?).
3. Zoek in de tekst naar de naam van het VHDX-bestand, de switch of de GUID van de VM.
4. Gebruik het event-ID en de tekst om de oorzaak op te zoeken in de documentatie van Microsoft; leg de ID's niet uit het hoofd vast.

## Controle achteraf

1. Je kunt de lijst met Hyper-V-logboeken op je host tonen.
2. Je vindt de laatste fouten van VMMS binnen een minuut.
3. Je weet wanneer je VMMS en wanneer je Worker leest.

---
id: virt-hyperv-scheduler-types
title: Hyper-V-schedulertypen: classic, core en root scheduler
category: virtualisatie
subcategory: Hyper-V
description: Beschrijft hoe Hyper-V virtuele processors inplant en hoe je het schedulertype controleert en wijzigt.
kind: concept
platform: Windows Server, Hyper-V
difficulty: gevorderd
tech: [Hyper-V, SMT, bcdedit]
tags: [scheduler, core scheduler, root scheduler, smt, hyperthreading, bcdedit]
wp: [B1-K1-W2]
status: general
source: Microsoft | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De hypervisor-scheduler bepaalt op welke fysieke processorthread een virtuele processor draait. Het type bepaalt prestaties en de bescherming tegen aanvallen via simultaneous multithreading (SMT). Je leert de drie typen en hoe je het actieve type controleert.

## De drie typen

| Type | Gedrag |
| --- | --- |
| Classic | Verdeelt virtuele processors eerlijk over alle logische processors. Threads van verschillende VM's kunnen samen op één core draaien. |
| Core | Plant op niveau van een fysieke core. Een core wordt nooit gedeeld door threads van verschillende VM's, wat zijkanaalaanvallen beperkt. Vereist SMT op de host. |
| Root | Plant virtuele processors via de rootpartitie van Windows. Is de standaard op Windows 10 en 11, voor Windows Server is core de aanbevolen keuze. |

Sinds Windows Server 2019 is core de standaard, in Windows Server 2016 is dat classic.

## Het type controleren

Kijk in het Hypervisor-logboek naar het opstartevent (event-ID 2) dat het type meldt:

```powershell safe
Get-WinEvent -FilterHashtable @{ LogName='Microsoft-Windows-Hyper-V-Hypervisor-Admin'; Id=2 } -MaxEvents 1 |
  Format-List TimeCreated, Message
```

Controleer wat in de bootconfiguratie is vastgelegd:

```powershell safe
bcdedit /enum "{current}" | Select-String hypervisorschedulertype
```

Geen resultaat betekent dat de standaard van de Windows-versie geldt.

## Het type wijzigen

Wijzigen gebeurt in de bootconfiguratie en werkt pas na een herstart van de host. Plan dit dus in een onderhoudsvenster en verplaats VM's eerst.

```powershell change
bcdedit /set hypervisorschedulertype core
Restart-Computer
```

Geldige waarden zijn `classic`, `core` en `root`. Bij de core scheduler kun je per VM instellen hoeveel threads per core de gast ziet:

```powershell change
Set-VMProcessor -VMName "VM01" -HwThreadCountPerCore 2
```

De VM moet hiervoor uitgeschakeld zijn.

## Controle achteraf

1. Het Hypervisor-logboek meldt na de herstart het gewenste schedulertype.
2. VM's starten en draaien zonder foutmeldingen in Hyper-V-Worker.
3. Je kunt uitleggen waarom core veiliger is dan classic.

---
id: virt-qemu-monitor-qmp
title: QEMU Monitor en QMP: een draaiende VM inspecteren en bijsturen
category: virtualisatie
subcategory: KVM en QEMU
description: Laat zien hoe je via de monitor of virsh qemu-monitor-command apparaten, blokdevices en status opvraagt.
kind: command
platform: Linux, QEMU, KVM, libvirt
difficulty: gevorderd
tech: [QEMU, QMP, libvirt, virsh]
tags: [qemu, monitor, qmp, hmp, virsh, blockdevices]
wp: [B1-K3-W1]
status: general
source: QEMU | https://www.qemu.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

QEMU heeft een ingebouwde beheerinterface voor een draaiende VM. Er zijn twee varianten: de menselijke monitor (HMP) voor interactief gebruik en QMP, een JSON-protocol voor scripts. Je leert beide gebruiken, ook via libvirt.

## Via libvirt (HMP)

Met `--hmp` geef je gewone monitorcommando's mee:

```bash safe
virsh qemu-monitor-command vm01 --hmp "info status"
virsh qemu-monitor-command vm01 --hmp "info block"
virsh qemu-monitor-command vm01 --hmp "info network"
```

## Via libvirt (QMP)

Zonder `--hmp` verwacht het commando JSON:

```bash safe
virsh qemu-monitor-command vm01 '{"execute":"query-status"}'
```

Libvirt regelt zelf de verbinding met QMP, dus `qmp_capabilities` hoef je hier niet mee te sturen.

## Direct met QEMU

Start je QEMU zelf, dan geef je een monitor of QMP-socket mee:

```bash change
qemu-system-x86_64 -m 2048 -enable-kvm -drive file=disk.qcow2,if=virtio \
  -monitor stdio -qmp unix:/tmp/qmp.sock,server,nowait
```

Verbind in een tweede terminal met de QMP-socket:

```bash safe
socat - UNIX-CONNECT:/tmp/qmp.sock
```

Typ daarna eerst `qmp_capabilities` om de commandomodus te openen en dan het gewenste commando:

```text output
{"execute":"qmp_capabilities"}
{"execute":"query-status"}
```

De tweede opdracht levert onder meer `"status": "running"` terug.

## Veelgebruikte HMP-commando's

| Commando | Doel |
| --- | --- |
| info status | Staat van de VM (running, paused) |
| info block | Schijven en gekoppelde images |
| info qtree | Apparaten in de VM |
| info blockstats | Lees- en schrijftellers per schijf |
| system_powerdown | Vraagt de gast netjes af te sluiten |

## Waarschuwing

Libvirt beheert QEMU zelf. Wijzig je via de monitor de configuratie, dan weet libvirt dat niet en wordt de VM als tainted gemarkeerd. Gebruik de monitor daarom vooral om te lezen, niet om structureel te veranderen.

## Controle achteraf

1. `info status` meldt `running` voor een draaiende VM.
2. `info block` toont dezelfde schijfbestanden als `virsh domblklist vm01`.
3. Je hebt geen configuratie via de monitor gewijzigd die je in de XML had moeten doen.

---
id: virt-qemu-user-networking
title: QEMU user-mode networking (SLIRP en passt) en poortdoorsturing met hostfwd
category: virtualisatie
subcategory: KVM en QEMU
description: Verklaart het netwerk zonder bridge of root-rechten en hoe je een gastpoort bereikbaar maakt vanaf de host.
kind: concept
platform: Linux, QEMU, libvirt
difficulty: gemiddeld
tech: [QEMU, SLIRP, passt, hostfwd]
tags: [user networking, slirp, passt, hostfwd, nat, poortdoorsturing]
wp: [B1-K1-W2]
status: general
source: QEMU | https://www.qemu.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met user-mode networking krijgt een VM internet zonder bridge, root-rechten of firewallregels op de host. Je leert hoe dit netwerk is opgebouwd en hoe je met `hostfwd` een poort van de gast bereikbaar maakt.

## Hoe het werkt

QEMU draait zelf een klein NAT-netwerk in het proces. De gast ziet standaard dit netwerk:

| Onderdeel | Adres |
| --- | --- |
| Netwerk | 10.0.2.0/24 |
| Gateway | 10.0.2.2 |
| DNS-server | 10.0.2.3 |
| Eerste DHCP-adres voor de gast | 10.0.2.15 |

De gast bereikt de buitenwereld, maar de host en andere machines bereiken de gast niet, tenzij je poorten doorstuurt. Ping (ICMP) werkt vaak niet. Het is geschikt voor een snel lab, niet voor productie.

## Poort doorsturen

SSH op host-poort 2222 naar poort 22 in de gast:

```bash change
qemu-system-x86_64 -m 2048 -enable-kvm -drive file=disk.qcow2,if=virtio \
  -netdev user,id=net0,hostfwd=tcp::2222-:22 \
  -device virtio-net-pci,netdev=net0
```

```bash safe
ssh -p 2222 gebruiker@localhost
```

Tijdens het draaien voeg je in de QEMU-monitor een regel toe en controleer je de tabel:

```text output
hostfwd_add net0 tcp::8080-:80
info usernet
```

## SLIRP en passt

SLIRP is de oorspronkelijke implementatie en draait in het QEMU-proces. Het is relatief traag en beperkt in functies. Passt is een nieuwer, apart programma dat sneller is en ook IPv6 en meer protocollen ondersteunt. Libvirt kan passt als backend gebruiken voor een gebruikers-VM:

```xml
<interface type='user'>
  <backend type='passt'/>
  <portForward proto='tcp'>
    <range start='2222' to='22'/>
  </portForward>
</interface>
```

Controleer of jouw versie van libvirt en QEMU dit ondersteunt voordat je het inzet.

## Veelgemaakte fouten

- Verwachten dat je de gast vanaf een andere computer ziet: een doorgestuurde poort luistert standaard op alle adressen van de host, tenzij je een adres opgeeft (`hostfwd=tcp:127.0.0.1:2222-:22`). Beperk de poort daarom tot localhost als alleen jij erbij hoeft.
- Poorten onder 1024 kiezen zonder root-rechten.

## Controle achteraf

1. De gast krijgt een adres in 10.0.2.0/24 en bereikt internet.
2. `ssh -p 2222 gebruiker@localhost` brengt je in de gast.
3. `info usernet` toont de doorgestuurde poort.

---
id: virt-libvirt-nwfilter
title: IP- en MAC-spoofing door VM's blokkeren met libvirt nwfilter
category: virtualisatie
subcategory: KVM en QEMU
description: Beschrijft de ingebouwde netwerkfilters van libvirt zoals clean-traffic en hoe je ze aan een VM koppelt.
kind: procedure
platform: Linux, libvirt, KVM
difficulty: gevorderd
tech: [libvirt, nwfilter, KVM]
tags: [nwfilter, clean-traffic, spoofing, mac, ip, arp]
wp: [B1-K2-W2]
status: general
source: libvirt | https://libvirt.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gehackte VM kan de MAC- of IP-adressen van andere machines nabootsen. Libvirt heeft netwerkfilters (nwfilter) die dit op de host tegenhouden, voordat het verkeer het netwerk bereikt. Je koppelt het filter clean-traffic aan een VM.

## Beschikbare filters

```bash safe
virsh nwfilter-list
```

| Filter | Doel |
| --- | --- |
| no-mac-spoofing | Gast mag alleen zijn eigen MAC-adres gebruiken |
| no-ip-spoofing | Gast mag alleen zijn eigen IP-adres als bronadres gebruiken |
| no-arp-spoofing | Blokkeert valse ARP-berichten |
| allow-dhcp | Staat DHCP toe |
| clean-traffic | Combineert de bovenstaande beveiligingen |

Bekijk de inhoud van een filter:

```bash safe
virsh nwfilter-dumpxml clean-traffic
```

## Filter koppelen

1. Open de VM-definitie.

```bash change
virsh edit vm01
```

2. Zet in het `<interface>`-blok een verwijzing naar het filter. Met de parameter IP leg je het adres vast:

```xml
<interface type='bridge'>
  <source bridge='br0'/>
  <filterref filter='clean-traffic'>
    <parameter name='IP' value='192.168.10.50'/>
  </filterref>
</interface>
```

Laat je de parameter weg, dan leert libvirt het adres uit DHCP-verkeer. Bij een vast IP-adres geeft de parameter meer zekerheid.

3. Zet de VM uit en weer aan, zodat de regels worden opgebouwd.

## Testen

Stel in de gast een ander IP-adres in en probeer een andere machine te pingen. Zonder filter lukt het, met clean-traffic wordt het verkeer weggegooid. Zet daarna het correcte adres terug.

## Let op

- Het filter geldt voor interfaces van het type bridge of network, niet voor user-mode networking.
- Een VM met meerdere IP-adressen heeft een extra parameter IP nodig per adres.
- Een foute waarde in de parameter sluit de VM zelf buiten het netwerk.

## Controle achteraf

1. `virsh dumpxml vm01` toont de regel `filterref` bij de interface.
2. Verkeer met een niet-toegewezen IP- of MAC-adres komt niet buiten de host.
3. De VM met het juiste adres bereikt het netwerk nog normaal.

---
id: virt-kvm-swtpm-vtpm
title: Virtuele TPM in KVM en Proxmox met swtpm voor Windows 11-gasten
category: virtualisatie
subcategory: KVM en QEMU
description: Laat zien hoe swtpm een TPM 2.0 emuleert en hoe je die toevoegt zodat Windows 11 installeert.
kind: procedure
platform: Linux, KVM, libvirt, Proxmox VE
difficulty: gemiddeld
tech: [swtpm, TPM 2.0, OVMF, Proxmox VE]
tags: [tpm, swtpm, windows 11, uefi, secure boot, proxmox]
wp: [B1-K2-W1]
status: general
source: swtpm | https://github.com/stefanberger/swtpm | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows 11 eist een TPM 2.0, UEFI en bij voorkeur Secure Boot. Een VM heeft geen fysieke TPM, dus emuleert `swtpm` er een. Je voegt een virtuele TPM toe aan een KVM- of Proxmox-VM.

## Voorwaarden

| Onderdeel | Instelling |
| --- | --- |
| Firmware | UEFI (OVMF), niet BIOS |
| Machinetype | q35 |
| TPM | versie 2.0 |
| Pakketten | `swtpm` en `swtpm-tools` |

Installeer de pakketten op een Debian- of Ubuntu-host (Proxmox heeft ze al aan boord):

```bash change
apt install swtpm swtpm-tools ovmf
```

## KVM met libvirt

Met virt-install voeg je de TPM direct toe:

```bash change
virt-install --name win11 --memory 8192 --vcpus 4 \
  --cdrom /iso/win11.iso --disk size=80 --osinfo win11 \
  --boot uefi --tpm backend.type=emulator,backend.version=2.0,model=tpm-crb
```

Voor een bestaande VM zet je dit in de XML (`virsh edit win11`):

```xml
<tpm model='tpm-crb'>
  <backend type='emulator' version='2.0'/>
</tpm>
```

De TPM-status staat per VM onder `/var/lib/libvirt/swtpm/`.

## Proxmox VE

Eerst UEFI en een EFI-schijf, dan een TPM-statusschijf:

```bash change
qm set 100 --bios ovmf --machine q35
qm set 100 --efidisk0 local-lvm:1,efitype=4m,pre-enrolled-keys=1
qm set 100 --tpmstate0 local-lvm:1,version=v2.0
```

## Waarschuwing over de TPM-status

De TPM bevat sleutels, bijvoorbeeld voor BitLocker. Verwijder je de VM of de TPM-statusschijf, dan raakt die status weg en is een versleutelde schijf niet meer te openen. Maak back-ups van de VM inclusief TPM-status en bewaar de BitLocker-herstelsleutel buiten de VM.

## Controle achteraf

1. In de gast toont `tpm.msc` een TPM met specificatieversie 2.0.
2. De Windows 11-installatie meldt geen TPM- of Secure Boot-fout.
3. De TPM-statusschijf of map staat in je back-up.

---
id: virt-kvm-incrementele-backup
title: Incrementele back-ups van KVM-VM's met virsh backup-begin en dirty bitmaps
category: virtualisatie
subcategory: KVM en QEMU
description: Verklaart hoe libvirt gewijzigde blokken bijhoudt en zo snelle incrementele back-ups maakt.
kind: procedure
platform: Linux, libvirt, QEMU
difficulty: gevorderd
tech: [libvirt, QEMU, qcow2, dirty bitmap]
tags: [backup, incrementeel, dirty bitmap, checkpoint, backup-begin, qcow2]
wp: [B1-K2-W2]
status: general
source: libvirt | https://libvirt.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een volledige back-up van een grote VM kost veel tijd en ruimte. Met dirty bitmaps houdt QEMU bij welke blokken na een bepaald moment zijn gewijzigd. Libvirt gebruikt dat voor incrementele back-ups van een draaiende VM, zonder die te stoppen.

## Hoe het werkt

- Een checkpoint is een markering in de tijd. Bij elk checkpoint hoort een dirty bitmap in de qcow2-schijf.
- De eerste back-up is volledig en maakt het eerste checkpoint.
- Elke volgende back-up bevat alleen de blokken die sinds het genoemde checkpoint zijn veranderd.

Vereisten: schijven in qcow2-formaat (raw ondersteunt geen bitmaps) en een recente libvirt en QEMU.

## Volledige back-up met checkpoint

Bestand `cp1.xml`:

```xml
<domaincheckpoint>
  <name>cp1</name>
</domaincheckpoint>
```

Bestand `full.xml` met de bestemming van de schijf `vda`:

```xml
<domainbackup>
  <disks>
    <disk name='vda' type='file'>
      <target file='/backup/vda.full.qcow2'/>
      <driver type='qcow2'/>
    </disk>
  </disks>
</domainbackup>
```

```bash change
virsh backup-begin vm01 --backupxml full.xml --checkpointxml cp1.xml
```

## Incrementele back-up

Maak een bestand `cp2.xml` voor het nieuwe checkpoint (zelfde opbouw als `cp1.xml`, met de naam `cp2`). De backup-XML verwijst naar het vorige checkpoint:

```xml
<domainbackup>
  <incremental>cp1</incremental>
  <disks>
    <disk name='vda' type='file'>
      <target file='/backup/vda.inc1.qcow2'/>
      <driver type='qcow2'/>
    </disk>
  </disks>
</domainbackup>
```

```bash change
virsh backup-begin vm01 --backupxml inc1.xml --checkpointxml cp2.xml
```

## Volgen en opruimen

```bash safe
virsh checkpoint-list vm01
virsh domjobinfo vm01
```

Verwijder oude checkpoints pas als je ze niet meer als basis nodig hebt:

```bash change
virsh checkpoint-delete vm01 cp1
```

## Let op

Een incrementeel bestand is alleen bruikbaar samen met de volledige back-up en alle tussenliggende bestanden. Bewaar ze als keten. Test het herstel regelmatig.

## Controle achteraf

1. `virsh checkpoint-list vm01` toont de verwachte checkpoints.
2. De incrementele bestanden zijn veel kleiner dan de volledige back-up.
3. Je hebt de keten minstens één keer op een testmachine teruggezet.

---
id: virt-cockpit-machines
title: KVM-VM's beheren via de webconsole met Cockpit Machines
category: virtualisatie
subcategory: KVM en QEMU
description: Laat zien hoe je met de cockpit-machines-module VM's aanmaakt, start, bekijkt en van opslag en netwerk voorziet.
kind: procedure
platform: Linux, KVM, libvirt, Cockpit
difficulty: beginner
tech: [Cockpit, libvirt, KVM]
tags: [cockpit, cockpit-machines, webconsole, kvm, libvirt, beheer]
wp: [B1-K2-W1]
status: general
source: Cockpit | https://cockpit-project.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Cockpit is een webconsole voor Linux-servers. Met de module `cockpit-machines` beheer je libvirt-VM's in de browser, zonder alle `virsh`-opdrachten te onthouden. Je installeert de module en voert de gewone beheertaken uit.

## Installeren

Op RHEL, Fedora en afgeleiden:

```bash change
sudo dnf install cockpit cockpit-machines libvirt qemu-kvm
sudo systemctl enable --now cockpit.socket
sudo firewall-cmd --permanent --add-service=cockpit
sudo firewall-cmd --reload
```

Op Debian en Ubuntu:

```bash change
sudo apt install cockpit cockpit-machines libvirt-daemon-system qemu-system-x86
sudo systemctl enable --now cockpit.socket
```

Open daarna `https://servernaam:9090` en log in met een gebruiker op de server. Kies links de pagina Virtual machines. Voor volledige rechten activeer je Administrative access.

## Taken in de interface

| Taak | Waar |
| --- | --- |
| VM maken | Create VM: naam, installatiebron (URL of lokaal ISO), besturingssysteem, opslaggrootte, geheugen |
| Starten, stoppen, pauzeren | Knoppen en menu bij de VM |
| Console | Tabblad Console (grafisch of serieel) |
| Schijf toevoegen | Sectie Disks van de VM |
| Netwerk koppelen | Sectie Network interfaces |
| Opslagpools beheren | Storage pools |
| Virtuele netwerken | Networks |

## Systeem- of gebruikerssessie

Cockpit kan de VM's van de systeemverbinding (`qemu:///system`) tonen en ook die van de sessie van de gebruiker. VM's van de ene verbinding zie je niet bij de andere. Controleer in de interface welke verbinding actief is.

## Veelgemaakte fouten

- Poort 9090 niet open in de firewall, waardoor de pagina niet laadt.
- Het zelfondertekende certificaat blijven negeren. Plaats een eigen certificaat of een reverse proxy ervoor.
- Inloggen met een gebruiker zonder libvirt-rechten: de VM-lijst blijft leeg.

## Controle achteraf

1. De pagina Virtual machines toont de bestaande VM's.
2. Een nieuwe test-VM start en je ziet de console.
3. `virsh list --all` toont dezelfde VM's.

---
id: virt-libvirt-hooks
title: libvirt-hooks: scripts automatisch uitvoeren bij starten en stoppen van VM's
category: virtualisatie
subcategory: KVM en QEMU
description: Beschrijft de hookscripts van libvirt en praktische toepassingen zoals firewallregels of meldingen.
kind: script
platform: Linux, libvirt, KVM
difficulty: gevorderd
tech: [libvirt, Bash, hooks]
tags: [hooks, libvirt, qemu hook, automatisering, firewall, melding]
wp: [B1-K2-W2]
status: general
source: libvirt | https://libvirt.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met hooks voert libvirt automatisch een script uit bij een gebeurtenis, zoals het starten of stoppen van een VM. Handig voor firewallregels, meldingen of het voorbereiden van hulpmiddelen.

## Locaties en argumenten

| Hook | Bestand |
| --- | --- |
| VM's | `/etc/libvirt/hooks/qemu` |
| Virtuele netwerken | `/etc/libvirt/hooks/network` |
| Daemon | `/etc/libvirt/hooks/daemon` |

Het script heeft precies die bestandsnaam, geen extensie, en moet uitvoerbaar zijn. Libvirt geeft deze argumenten mee:

| Argument | Voorbeelden |
| --- | --- |
| 1: naam van de VM | web01 |
| 2: handeling | prepare, start, started, stopped, release, migrate |
| 3: onderdeel | begin, end |

De XML van de VM komt op standaardinvoer. Eindigt het script bij `prepare` of `start` met een foutcode, dan wordt de start geannuleerd.

## Voorbeeld: logregel bij starten en stoppen

Maak het bestand `/etc/libvirt/hooks/qemu` aan (als root) met deze inhoud:

```bash change
#!/bin/bash
GUEST="$1"
OPERATION="$2"
if [ "$OPERATION" = "started" ]; then
  logger -t libvirt-hook "VM $GUEST is gestart"
fi
if [ "$OPERATION" = "stopped" ]; then
  logger -t libvirt-hook "VM $GUEST is gestopt"
fi
exit 0
```

Maak het uitvoerbaar en herstart de daemon:

```bash change
chmod +x /etc/libvirt/hooks/qemu
systemctl restart libvirtd
```

Bij de eerste keer dat je een hook maakt, leest libvirt het script pas na een herstart van de daemon. Op distributies met modulaire daemons herstart je de betreffende service (bijvoorbeeld `virtqemud`). Een herstart van de daemon laat draaiende VM's doorlopen, maar plan het toch buiten drukke uren.

## Toepassingen

- Een firewallregel openen zodra een VM start en weer verwijderen bij `release`.
- Een melding sturen naar monitoring of chat.
- Een bestand of apparaat voorbereiden bij `prepare`.

## Veelgemaakte fouten

- Script niet uitvoerbaar of verkeerde naam: er gebeurt dan niets.
- Een traag script in `prepare` of `start`, waardoor de VM veel later opstart.
- Een foutcode terugsturen die de start per ongeluk blokkeert. Eindig altijd met `exit 0` waar dat bedoeld is.

## Controle achteraf

1. Na het starten van een test-VM verschijnt de regel in `journalctl -t libvirt-hook`.
2. Het stoppen van de VM geeft een tweede regel.
3. De VM start ook normaal als je het script tijdelijk hernoemt.
