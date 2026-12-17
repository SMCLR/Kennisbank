---
id: virtualisatie-hugepages-vm-geheugen
title: Hugepages voor VM-geheugen op KVM en Proxmox
category: virtualisatie
subcategory: geheugen
description: Laat zien wanneer en hoe je hugepages inzet om geheugenprestaties van VM's te verbeteren.
kind: concept
platform: KVM/libvirt en Proxmox VE
difficulty: gevorderd
tech: [KVM, libvirt, Proxmox VE, Linux]
tags: [hugepages, geheugen, tlb, kvm, proxmox, performance]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Proxmox VE documentatie | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard werkt Linux met pagina's van 4 KiB. Een VM met 64 GiB geheugen heeft dan miljoenen pagina-vermeldingen, en de processor moet veel adressen opzoeken (TLB-misses). Met hugepages van 2 MiB (of 1 GiB) zijn dat er veel minder. Dat geeft voorspelbaardere prestaties voor geheugenintensieve VM's zoals databases.

## Wanneer gebruik je dit?

| Situatie | Hugepages? |
|---|---|
| Grote database- of in-memory-VM | Ja |
| Veel kleine VM's, geheugen overboeken | Nee |
| VM met ballooning nodig | Nee, ballooning werkt niet met hugepages |

Hugepages zijn gereserveerd geheugen: andere processen op de host kunnen het niet gebruiken, ook niet als de VM uit staat.

## Stappen op de host

Bekijk de huidige situatie:

```bash safe
grep -i huge /proc/meminfo
cat /sys/kernel/mm/transparent_hugepage/enabled
```

Reserveer 2048 pagina's van 2 MiB (4 GiB) tijdelijk en maak dit blijvend:

```bash change
sysctl vm.nr_hugepages=2048
echo "vm.nr_hugepages = 2048" > /etc/sysctl.d/90-hugepages.conf
```

## Inschakelen per VM

Op Proxmox VE:

```bash change
qm set 101 --hugepages 2
```

Geldige waarden zijn `2`, `1024` (1 GiB) en `any`. Op KVM met libvirt zet je in de domein-XML (`virsh edit web01`):

```text
<memoryBacking>
  <hugepages/>
</memoryBacking>
```

Start de VM daarna opnieuw op; een herstart van het gastbesturingssysteem is niet genoeg.

## Controle achteraf

- `grep -i huge /proc/meminfo`: `HugePages_Free` daalt zodra de VM draait en `HugePages_Rsvd` is niet onverwacht hoog.
- Start de VM: lukt dat niet door te weinig vrije hugepages, dan is de reservering te klein.
- Meet vooraf en achteraf met dezelfde belasting, zodat je de winst echt ziet.

---
id: virtualisatie-unmap-discard-ruimte-terugwinnen-thin
title: Ruimte terugwinnen op thin-provisioned VM-schijven met discard en UNMAP
category: virtualisatie
subcategory: opslag
description: Beschrijft hoe verwijderde data in de gast weer vrije ruimte op de datastore oplevert.
kind: procedure
platform: Linux-gast, Windows-gast, KVM, Proxmox VE en ESXi
difficulty: gemiddeld
tech: [KVM, Proxmox VE, VMware ESXi, fstrim]
tags: [discard, unmap, trim, thin provisioning, fstrim, opslag]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Proxmox VE documentatie | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een thin-provisioned schijf groeit mee met de data, maar krimpt niet vanzelf als je bestanden verwijdert. Het gastbesturingssysteem moet de vrijgekomen blokken doorgeven (TRIM/UNMAP) en de hypervisor moet dat doorgeven aan de opslag. Zo komt de ruimte weer vrij op de datastore.

## Voorwaarden

| Laag | Wat moet aan staan |
|---|---|
| Proxmox VE | `discard=on` op de schijf, bij voorkeur controller VirtIO SCSI |
| KVM met libvirt | `discard='unmap'` in het driver-element |
| ESXi | Thin-schijf; VMFS6 doet automatische UNMAP |
| Opslag eronder | Moet UNMAP/TRIM ondersteunen (thin LVM, Ceph, SAN) |

## Stappen

Zet discard aan op Proxmox (pas de volumenaam aan op je eigen schijf):

```bash change
qm set 101 --scsi0 local-lvm:vm-101-disk-0,discard=on
```

Bij libvirt pas je het driver-element aan via `virsh edit web01`:

```text
<driver name='qemu' type='qcow2' discard='unmap'/>
```

Controleer in een Linux-gast of de schijf discard ondersteunt (`DISC-GRAN` en `DISC-MAX` ongelijk aan 0) en trim het bestandssysteem:

```bash safe
lsblk -D
```

```bash change
sudo fstrim -av
sudo systemctl enable --now fstrim.timer
```

In een Windows-gast:

```powershell change admin
Optimize-Volume -DriveLetter C -ReTrim -Verbose
fsutil behavior query DisableDeleteNotify
```

De waarde `DisableDeleteNotify = 0` betekent dat Windows delete-meldingen doorgeeft. Op ESXi bekijk je de instelling per datastore:

```bash safe
esxcli storage vmfs reclaim config get --volume-label=datastore1
```

## Controle achteraf

- `fstrim -av` meldt hoeveel bytes zijn getrimd.
- Vergelijk het gebruikte datastore-volume voor en na: het hoort te dalen.
- Meldt `lsblk -D` nullen, dan staat discard nog niet aan in een van de lagen.
- Plan trimmen buiten piekuren; het kan op trage opslag merkbaar belasten.

---
id: virtualisatie-kvm-disk-cache-modes-iothreads
title: KVM-schijfcachemodi (none, writeback, writethrough) en IO threads afstemmen
category: virtualisatie
subcategory: kvm-libvirt
description: Verklaart de cachemodi en IO threads met hun gevolgen voor prestaties en dataveiligheid.
kind: reference
platform: KVM/libvirt en Proxmox VE
difficulty: gevorderd
tech: [KVM, QEMU, libvirt, Proxmox VE]
tags: [cache, writeback, writethrough, iothread, virtio, schijf]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: libvirt | https://libvirt.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De cachemodus bepaalt of schrijfacties via de paginacache van de host lopen en wanneer de gast een bevestiging krijgt. IO threads verplaatsen schijf-I/O naar een eigen thread, zodat de VM-processen niet op elkaar wachten.

## Cachemodi

| Modus | Hostcache | Gevolg |
|---|---|---|
| `none` | Omzeild (direct I/O) | Goede balans, aanbevolen bij live-migratie |
| `writethrough` | Lezen via cache | Schrijven pas bevestigd na schijf; veilig maar traag |
| `writeback` | Lezen en schrijven via cache | Snel; flushes van de gast worden nog gehonoreerd |
| `directsync` | Omzeild, elke write gesynchroniseerd | Veilig, vaak langzaam |
| `unsafe` | Flushes genegeerd | Alleen voor wegwerp-testen |

Bij een stroomstoring zonder noodstroom is het risico met `writeback` groter dan met `none`, omdat meer data in het geheugen van de host staat.

## Instellen op libvirt

Pas het schijf-element aan via `virsh edit web01`. Zet daarnaast een IO thread in het domein:

```text
<iothreads>1</iothreads>
...
<driver name='qemu' type='raw' cache='none' io='native' iothread='1'/>
```

## Instellen op Proxmox VE

IO threads werken met de controller VirtIO SCSI single of met VirtIO Block:

```bash change
qm set 101 --scsihw virtio-scsi-single
qm set 101 --scsi0 local-lvm:vm-101-disk-0,cache=none,iothread=1
```

## Controle achteraf

- `virsh dumpxml web01` toont de gekozen `cache`- en `iothread`-waarden.
- `qm config 101` toont ze voor Proxmox.
- Meet met dezelfde test (bijvoorbeeld `fio` in de gast) voor en na de wijziging.
- Start de VM volledig opnieuw op; sommige wijzigingen gelden pas bij een nieuwe start.

---
id: virtualisatie-esxi-software-iscsi-port-binding
title: Software-iSCSI-adapter op ESXi configureren met port binding
category: virtualisatie
subcategory: vmware vsphere
description: Stappenplan voor het koppelen van iSCSI-storage aan ESXi met redundante VMkernel-poorten.
kind: procedure
platform: VMware ESXi / vSphere
difficulty: gevorderd
tech: [VMware ESXi, iSCSI, esxcli]
tags: [iscsi, port binding, vmkernel, esxcli, storage]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: VMware vSphere documentatie | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met de software-iSCSI-adapter verbindt ESXi via gewone netwerkkaarten met een iSCSI-target. Port binding koppelt meerdere VMkernel-poorten aan die ene adapter, zodat je meerdere paden naar de opslag krijgt en een uitgevallen netwerkkaart niet het contact met de opslag kost.

## Voorbereiding

- Maak twee VMkernel-adapters (bijvoorbeeld `vmk1` en `vmk2`) in hetzelfde IP-subnet als de iSCSI-targetportalen.
- Geef elke VMkernel-poort in de portgroep precies een actieve uplink; zet de andere uplink op ongebruikt (unused).
- Gebruik geen port binding als de targets in een ander subnet staan dan de VMkernel-poorten.

## Stappen

```bash change
esxcli iscsi software set --enabled=true
esxcli iscsi adapter list
esxcli iscsi networkportal add --adapter=vmhba65 --nic=vmk1
esxcli iscsi networkportal add --adapter=vmhba65 --nic=vmk2
esxcli iscsi adapter discovery sendtarget add --adapter=vmhba65 --address=192.168.50.10:3260
esxcli storage core adapter rescan --adapter=vmhba65
```

De naam `vmhba65` verschilt per host; lees hem af uit de uitvoer van `esxcli iscsi adapter list`. Het IP-adres is een voorbeeld.

## Controle achteraf

```bash safe
esxcli iscsi software get
esxcli iscsi networkportal list --adapter=vmhba65
esxcli storage core path list
```

- `software get` meldt `true`.
- Beide VMkernel-poorten staan in de lijst van de netwerkportalen.
- Elk LUN heeft minstens twee paden in `path list`.
- Test redundantie door een uplink te verbreken tijdens een bestandskopie; de VM mag niet bevriezen.

---
id: virtualisatie-esxi-multipathing-psp-round-robin
title: ESXi-multipathingbeleid: Fixed, MRU en Round Robin (PSP en SATP)
category: virtualisatie
subcategory: vmware vsphere
description: Legt de path selection policies uit en hoe je ze bekijkt en wijzigt.
kind: reference
platform: VMware ESXi / vSphere
difficulty: gevorderd
tech: [VMware ESXi, NMP, esxcli]
tags: [multipathing, psp, satp, round robin, mru, fixed, esxcli]
wp: [B1-K2-W1, B1-K3-W2]
status: general
source: VMware vSphere documentatie | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

ESXi gebruikt de Native Multipathing Plugin (NMP). Die heeft twee onderdelen: de Storage Array Type Plugin (SATP) herkent het type array en regelt failover; de Path Selection Policy (PSP) kiest welk pad voor I/O wordt gebruikt.

## Beleidsregels

| PSP | Naam in esxcli | Werking |
|---|---|---|
| Fixed | `VMW_PSP_FIXED` | Gebruikt een voorkeurspad; valt terug bij uitval en gaat terug zodra het pad herstelt |
| Most Recently Used | `VMW_PSP_MRU` | Blijft op het laatst werkende pad, zonder terugkeer |
| Round Robin | `VMW_PSP_RR` | Wisselt tussen actieve paden, standaard na 1000 IO's |

De juiste keuze hangt af van de array. Volg de aanbeveling van de opslagleverancier en gebruik Round Robin niet blindelings op arrays die dat niet ondersteunen.

## Bekijken

```bash safe
esxcli storage nmp satp list
esxcli storage nmp device list
esxcli storage nmp path list
```

## Wijzigen

Per apparaat (de `naa`-identifier is een voorbeeld):

```bash change
esxcli storage nmp device set --device=naa.600000000000000000000000000001 --psp=VMW_PSP_RR
```

Als standaard voor een SATP, zodat nieuwe LUN's het beleid overnemen:

```bash change
esxcli storage nmp satp set --satp=VMW_SATP_ALUA --default-psp=VMW_PSP_RR
```

Pas de wisselfrequentie van Round Robin aan, alleen als je leverancier dat adviseert:

```bash change
esxcli storage nmp psp roundrobin deviceconfig set --device=naa.600000000000000000000000000001 --type=iops --iops=1
```

## Controle achteraf

- `esxcli storage nmp device list` toont bij het apparaat de nieuwe `Path Selection Policy`.
- In de vSphere Client zie je bij het apparaat meerdere paden met de status Actief (I/O).
- Een bestaand apparaat neemt een nieuwe SATP-standaard pas over na een herstart van de claimregels of van de host; controleer dit per apparaat.

---
id: virtualisatie-vsphere-datastore-cluster-storage-drs
title: Datastore clusters en Storage DRS in vSphere
category: virtualisatie
subcategory: vmware vsphere
description: Beschrijft hoe Storage DRS plaatsing en balans over datastores automatiseert.
kind: concept
platform: VMware vSphere
difficulty: gevorderd
tech: [VMware vSphere, Storage DRS, PowerCLI]
tags: [datastore cluster, storage drs, sdrs, plaatsing, balans, powercli]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: VMware vSphere documentatie | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een datastore cluster bundelt meerdere datastores tot een beheerde pool. Storage DRS (SDRS) kiest bij het aanmaken van een VM de beste datastore en verplaatst VM's later via Storage vMotion als een datastore te vol raakt of te veel latentie heeft.

## Onderdelen

| Onderdeel | Uitleg |
|---|---|
| Initiele plaatsing | Advies voor de datastore bij nieuwe VM's, schijven en klonen |
| Balans op ruimte | Drempel voor gebruikte ruimte; standaard 80 procent |
| Balans op I/O-latentie | Drempel in milliseconden; standaard 15 ms |
| Automatiseringsniveau | Handmatig (alleen advies) of volledig automatisch |
| Affiniteitsregels | Houd schijven van een VM samen, of juist gescheiden |

Gebruik in een cluster datastores met vergelijkbare eigenschappen. Meng geen snelle flash met trage schijven, en let op arrays die zelf al tiering of deduplicatie doen: SDRS ziet daar niet alles van.

## Aanmaken met PowerCLI

```powershell change
New-DatastoreCluster -Name "DSC-Productie" -Location (Get-Datacenter -Name "DC01")
Get-Datastore -Name "ds-prod-01","ds-prod-02" | Move-Datastore -Destination (Get-DatastoreCluster -Name "DSC-Productie")
Set-DatastoreCluster -DatastoreCluster "DSC-Productie" -SdrsAutomationLevel Manual
```

Begin met niveau Handmatig: je ziet adviezen zonder dat VM's ongevraagd verhuizen. Schakel pas over op volledig automatisch als de adviezen kloppen.

## Beperkingen

- Alle hosts moeten alle datastores in het cluster kunnen zien.
- Storage vMotion heeft een tijdelijke I/O-belasting; plan de automatisering niet midden in de pieken.
- Datastores met RDM's of gedeelde multi-writer-schijven vragen extra aandacht.

## Controle achteraf

```powershell safe
Get-DatastoreCluster | Select-Object Name, SdrsAutomationLevel, CapacityGB, FreeSpaceGB
```

- De juiste datastores staan in het cluster.
- In de vSphere Client zie je onder Storage DRS de adviezen en de ruimte per datastore.

---
id: virtualisatie-vsphere-vvols-concept
title: vSphere Virtual Volumes (vVols): concept en verschil met VMFS
category: virtualisatie
subcategory: vmware vsphere
description: Legt uit hoe vVols opslag per VM-schijf via de storage-array regelt.
kind: concept
platform: VMware vSphere
difficulty: gevorderd
tech: [VMware vSphere, vVols, VASA, SPBM]
tags: [vvols, vasa, vmfs, storage policy, protocol endpoint, spbm]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: VMware vSphere documentatie | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij VMFS geef je de array een LUN en maakt vSphere daarin een bestandssysteem met VMDK-bestanden. Bij vVols kent de array elke VM-schijf als eigen object. Opslagfuncties zoals snapshots, klonen en beleid gelden dan per VM-schijf in plaats van per LUN.

## Verschil met VMFS

| Eigenschap | VMFS-datastore | vVols |
|---|---|---|
| Eenheid van opslag | LUN met bestandssysteem | Object per VM-onderdeel |
| Beleid | Per datastore | Per VM of schijf via storage policy |
| Snapshots | Door vSphere | Kunnen door de array worden uitgevoerd |
| Beheer op de array | Handmatig LUN's maken | Array regelt de objecten |

## Onderdelen

- VASA-provider: de softwarelaag van de array waarmee vCenter en ESXi praten over mogelijkheden en objecten.
- Storage container: de pool op de array waar vVols in worden gemaakt; in vSphere verschijnt die als vVol-datastore.
- Protocol endpoint (PE): het logische I/O-toegangspunt voor ESXi naar de vVols.
- Storage policy (SPBM): de eisen die je aan een VM stelt, bijvoorbeeld hoe snel of hoe beschermd.

Een VM bestaat uit meerdere vVols: configuratie, data, swap en eventueel geheugen bij snapshots.

## Controle achteraf

Op een ESXi-host controleer je de onderdelen:

```bash safe
esxcli storage vvol vasaprovider list
esxcli storage vvol protocolendpoint list
esxcli storage vvol storagecontainer list
```

- De VASA-provider heeft status online.
- Er is minimaal een protocol endpoint zichtbaar.
- De vVol-datastore is in vCenter aangekoppeld op alle hosts.
- Een test-VM met een storage policy krijgt daadwerkelijk de verwachte eigenschappen. Controleer vooraf bij de arrayleverancier welke functies hij als vVols ondersteunt.

---
id: virtualisatie-vsphere-rdm-raw-device-mapping
title: Raw Device Mapping (RDM) in vSphere: fysieke en virtuele compatibiliteitsmodus
category: virtualisatie
subcategory: vmware vsphere
description: Beschrijft wanneer je een LUN rechtstreeks aan een VM geeft en welke beperkingen dat heeft.
kind: reference
platform: VMware ESXi / vSphere
difficulty: gevorderd
tech: [VMware ESXi, RDM, vmkfstools]
tags: [rdm, raw device mapping, lun, vmkfstools, compatibiliteit, mscs]
wp: [B1-K2-W1, B1-K3-W2]
status: general
source: VMware vSphere documentatie | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een RDM is een mapping-bestand (`.vmdk`) op een VMFS-datastore dat verwijst naar een ruwe LUN. De VM schrijft dan direct naar die LUN. Je gebruikt dit alleen als de toepassing het eist, bijvoorbeeld voor SAN-gebaseerde back-uptools of voor bepaalde clusterconfiguraties in de gast.

## Twee modi

| Eigenschap | Virtuele compatibiliteit | Fysieke compatibiliteit |
|---|---|---|
| SCSI-commando's | Gevirtualiseerd | Bijna allemaal doorgegeven aan de LUN |
| Snapshots | Mogelijk | Niet mogelijk |
| Array-eigen tools in de gast | Nee | Ja |
| Typisch gebruik | LUN met VMDK-voordelen | Clusters, SAN-software |

## Aanmaken

Zoek de apparaatnaam en maak de mapping (voorbeeldnamen):

```bash safe
ls /vmfs/devices/disks/
```

```bash change
vmkfstools -z /vmfs/devices/disks/naa.600000000000000000000000000002 /vmfs/volumes/ds1/web01/web01-rdmp.vmdk
vmkfstools -r /vmfs/devices/disks/naa.600000000000000000000000000003 /vmfs/volumes/ds1/web01/web01-rdm.vmdk
```

De optie `-z` maakt een fysieke RDM en `-r` een virtuele RDM. Voeg het bestand daarna toe als bestaande schijf aan de VM. Het toevoegen via de vSphere Client werkt ook; het is de voorkeursroute.

## Beperkingen

- Een RDM is zelden sneller dan een VMDK op VMFS; kies hem alleen op een duidelijke eis.
- Een RDM-LUN moet voor alle hosts zichtbaar zijn waarop de VM mag draaien.
- Fysieke RDM's en snapshots sluiten elkaar uit; back-ups op imageniveau slaan zulke schijven over.

## Controle achteraf

```bash safe
vmkfstools -q /vmfs/volumes/ds1/web01/web01-rdmp.vmdk
```

- De uitvoer noemt de compatibiliteitsmodus en het onderliggende apparaat.
- De gast ziet de schijf, en op alle beoogde hosts is dezelfde LUN-ID zichtbaar.

---
id: virtualisatie-independent-persistent-nonpersistent-disks
title: Independent persistent en nonpersistent schijven en hun effect op snapshots
category: virtualisatie
subcategory: opslag
description: Verklaart schijfmodi die buiten snapshots vallen en wat dat betekent voor back-ups.
kind: concept
platform: VMware vSphere en Proxmox VE
difficulty: gemiddeld
tech: [VMware vSphere, Proxmox VE]
tags: [independent, persistent, nonpersistent, snapshot, backup, schijfmodus]
wp: [B1-K2-W1, B1-K1-W3]
status: general
source: VMware vSphere documentatie | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In vSphere kies je per virtuele schijf een modus. Daarmee bepaal je of de schijf meedoet aan snapshots en of wijzigingen blijven bestaan. Een verkeerde keuze geeft bij een terugdraaiactie of back-up een verrassing: de data is dan niet teruggezet of niet meegenomen.

## De modi

| Modus | Snapshots | Wijzigingen na uitzetten |
|---|---|---|
| Dependent (standaard) | Doet mee | Blijven, tenzij je een snapshot terugdraait |
| Independent persistent | Doet niet mee | Blijven altijd |
| Independent nonpersistent | Doet niet mee | Worden bij uitschakelen weggegooid |

Bij independent persistent schrijf je direct naar de schijf. Een snapshot-terugdraaiactie laat die schijf dus ongemoeid; data erop is niet te herstellen via een snapshot. Bij nonpersistent landen wijzigingen in een tijdelijk logbestand, dat verdwijnt als je de VM uitzet. Dat past bij testlabs of kiosk-VM's die altijd schoon moeten starten.

## Instellen

In de vSphere Client: Instellingen bewerken, uitklappen van de schijf, veld Disk Mode. In het `.vmx`-bestand ziet dat er zo uit:

```text
scsi0:1.mode = "independent-persistent"
```

Bij Proxmox VE sluit je een schijf uit van back-ups met `backup=0`:

```bash change
qm set 101 --scsi1 local-lvm:vm-101-disk-1,backup=0
```

## Gevolgen voor back-ups

- Back-ups op imageniveau via snapshots slaan independent-schijven over.
- Zulke schijven moet je op een andere manier beschermen, bijvoorbeeld met een agent in de gast.
- Een snapshot nemen met een independent-schijf lukt wel; de schijf zelf wordt alleen niet vastgelegd.

## Controle achteraf

- De schijfmodus staat zoals bedoeld in de instellingen van de VM.
- Test eenmalig: maak een bestand, neem een snapshot, draai die terug en kijk of het bestand er nog is.
- Controleer dat het back-uprapport de independent-schijven expliciet noemt of overslaat.

---
id: virtualisatie-gedeelde-schijven-gastcluster-multiwriter-shared-vhdx
title: Gedeelde schijven voor gastclusters: multi-writer in vSphere en Shared VHDX in Hyper-V
category: virtualisatie
subcategory: opslag
description: Laat zien hoe meerdere VM's een schijf delen voor een clusterconfiguratie in de gast.
kind: procedure
platform: VMware vSphere en Hyper-V (Windows Server 2016 en nieuwer)
difficulty: gevorderd
tech: [VMware vSphere, Hyper-V, PowerShell, Failover Clustering]
tags: [multi-writer, shared vhdx, vhd set, gastcluster, failover clustering, gedeelde schijf]
wp: [B1-K2-W1, B1-K3-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Soms moeten twee VM's dezelfde schijf gebruiken, bijvoorbeeld voor een Windows-failovercluster of een cluster-aware database in de gast. Normaal blokkeert de hypervisor dat. Met de juiste instelling mag het wel, maar de gast moet zelf de toegang regelen.

## Hyper-V: Shared VHDX en VHD Set

Het gedeelde bestand moet op een Cluster Shared Volume of op een SMB 3-share van een Scale-Out File Server staan. Een VHD Set (`.vhds`) ondersteunt ook gedeelde back-up en online vergroten.

```powershell change admin
New-VHD -Path C:\ClusterStorage\Volume1\data.vhds -SizeBytes 100GB -Dynamic
Add-VMHardDiskDrive -VMName node1 -ControllerType SCSI -Path C:\ClusterStorage\Volume1\data.vhds -SupportPersistentReservations
Add-VMHardDiskDrive -VMName node2 -ControllerType SCSI -Path C:\ClusterStorage\Volume1\data.vhds -SupportPersistentReservations
```

De schijf is de datadrager voor de cluster-schijfbron in de gast. Zonder `-SupportPersistentReservations` kan de gast de schijf niet als clusterschijf gebruiken.

## vSphere: multi-writer

De schijf moet eager zeroed thick zijn. In de VM-instellingen zet je bij de schijf het delen op multi-writer, of in het `.vmx`-bestand:

```text
scsi1:0.sharing = "multi-writer"
```

Multi-writer zelf zorgt niet voor coordinatie: alleen een cluster-aware bestandssysteem of toepassing in de gast mag zo'n schijf delen. Een gewoon NTFS of ext4 op twee VM's leidt tot corruptie. Voor Windows-failoverclusters gelden aparte ondersteuningsregels van VMware en Microsoft; raadpleeg die voor je start.

## Beperkingen

| Onderwerp | Let op |
|---|---|
| Snapshots | Vaak niet beschikbaar of beperkt voor gedeelde schijven |
| Back-ups | Gebruik gast-agent of VHD Set-ondersteuning |
| Live-migratie | Controleer ondersteuning per platform |

## Controle achteraf

```powershell safe
Get-VMHardDiskDrive -VMName node1 | Select-Object Path, SupportPersistentReservations
```

- Beide knopen tonen dezelfde schijf als beschikbare clusterbron in Failover Cluster Manager.
- Verplaats de rol van knoop 1 naar 2 en controleer dat de data intact blijft.
- Op vSphere: het `.vmx`-bestand van beide VM's noemt `multi-writer` voor dezelfde schijf.
