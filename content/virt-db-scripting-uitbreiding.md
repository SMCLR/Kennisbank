---
id: vsphere-concepten-esxi-vcenter
title: VMware vSphere: ESXi, vCenter, datastore, vMotion, HA en DRS
category: virtualisatie
subcategory: VMware vSphere
description: Uitleg van de bouwstenen van een vSphere-omgeving (ESXi-host, vCenter, datastore, cluster) en wat vMotion, HA en DRS doen.
kind: concept
platform: VMware vSphere / ESXi
version: Concepten gelden voor vSphere 6.x t/m 8.x; licentie-eisen en producttitels zijn per versie en per uitgave verschillend
difficulty: gemiddeld
tech: [VMware, vSphere, ESXi, vCenter]
tags: [esxi, vcenter, vsphere, datastore, vmfs, nfs, vmotion, ha, drs, cluster, hypervisor, host, vmware, high availability, resource pool, live migration, vcsa]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [vsphere-netwerk-vswitch-portgroup, esxi-cli-esxcli-vim-cmd, ha-dr-p2v-v2v-concept, iscsi-nas-san-concepten]
status: unverified
source: VMware vSphere documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---
## Doel

Dit artikel legt de begrippen uit die je tegenkomt in een VMware vSphere-omgeving, zodat je weet wat een host, vCenter, datastore en cluster is voordat je met de CLI of de client aan de slag gaat. Het is een conceptartikel: er worden geen wijzigingen gemaakt.

> [!VERIFIEER] Licenties, producttitels en welke functies in welke uitgave zitten zijn bij VMware/Broadcom meerdere keren gewijzigd. Controleer dit in de documentatie of bij je leverancier voor de versie die je beheert.

## Wanneer gebruik je dit?

- Je krijgt een bestaande vSphere-omgeving te beheren en moet de onderdelen kunnen plaatsen.
- Je bereidt een ontwerp of een migratie voor (zie ook de artikelen over HA/DR en P2V).
- Je moet uitleggen waarom een VM bij uitval van een host automatisch opnieuw start.

## De bouwstenen

| Begrip | Betekenis |
|---|---|
| ESXi | De hypervisor die direct op de hardware draait; een fysieke server met ESXi heet een host |
| vCenter Server | Beheerlaag voor meerdere ESXi-hosts; draait vaak als appliance (VCSA) |
| Datacenter / cluster | Logische indeling in vCenter; een cluster groepeert hosts die samen resources delen |
| Datastore | Opslaglocatie voor VM-bestanden; type VMFS (blok, bijvoorbeeld iSCSI of FC), NFS of vSAN |
| vSwitch / port group | Virtueel netwerk op een host (zie het artikel over vSphere-netwerk) |
| VMkernel-adapter | Virtuele NIC van de host zelf, voor beheer, vMotion, opslagverkeer |
| Resource pool | Groep VM's waarvoor je CPU- en geheugenverdeling kunt instellen |

## Functies voor beschikbaarheid en verdeling

- **vMotion**: een draaiende VM verhuist naar een andere host zonder downtime. Vereist gedeelde opslag (of een variant zonder) en een gemeenschappelijk vMotion-netwerk; CPU-families moeten compatibel zijn.
- **HA (High Availability)**: valt een host uit, dan worden de VM's van die host automatisch opnieuw gestart op een andere host in het cluster. Er is dus een korte onderbreking: een herstart, geen live migratie.
- **DRS (Distributed Resource Scheduler)**: verdeelt VM's over de hosts van een cluster op basis van belasting, en kan via vMotion VM's verplaatsen.
- **Maintenance mode**: een host leeg laten lopen voor onderhoud; bij DRS worden de VM's automatisch verplaatst.

## Voorbeeld

Een cluster heeft drie hosts en een gedeelde datastore. Host 2 krijgt een hardwarestoring. HA start de VM's van host 2 opnieuw op host 1 en 3. Applicaties zijn enkele minuten weg, daarna draaien ze weer. Plan je een firmware-update op host 1, dan zet je die in maintenance mode: DRS verplaatst de VM's met vMotion zonder dat gebruikers het merken.

## Verwachte uitvoer

Er is geen commando-uitvoer. In de vSphere Client zie je per cluster de status van HA en DRS en per host of die verbonden is, in maintenance mode staat of niet reageert.

## Veelvoorkomende fouten

- **vMotion mislukt**: geen gedeelde of bereikbare datastore, verschillende CPU-generaties zonder compatibiliteitsmodus, of een VM met een lokaal gekoppeld apparaat (zoals een ISO op een lokale schijf).
- **HA heeft geen capaciteit**: als alle hosts vol zitten kan HA niet herstarten; er hoort admission control of reservecapaciteit te zijn.
- **vCenter is uitgevallen**: draaiende VM's blijven werken, maar vMotion, DRS en centraal beheer vallen weg. Plan back-ups van vCenter.
- **Verwarring HA en vMotion**: HA is herstarten na een storing; vMotion is geplande live migratie.

## Controle achteraf

Controleer in de client dat alle hosts verbonden zijn, de datastores toegankelijk zijn en dat er geen alarmen openstaan. Test HA en vMotion in een testomgeving voordat je erop vertrouwt.

## Waarschuwingen

> [!LET OP] Een enkele ESXi-host zonder vCenter heeft geen vMotion, HA of DRS. Dat zijn clusterfuncties die vCenter en meerdere hosts nodig hebben.

> [!TIP] Schrijf in de beheerdocumentatie op welke versie van ESXi en vCenter draait; ondersteuning, bugs en functies hangen daar sterk van af.
---
id: vsphere-netwerk-vswitch-portgroup
title: vSphere-netwerk: standaard vSwitch, port group en VMkernel
category: virtualisatie
subcategory: VMware vSphere
description: Hoe virtuele netwerken op ESXi zijn opgebouwd: vSwitch, uplink, port group, VLAN-id en VMkernel-adapter.
kind: concept
platform: VMware ESXi
version: Standaard vSwitch; distributed switch (vDS) werkt met dezelfde ideeen maar wordt via vCenter beheerd
difficulty: gemiddeld
tech: [VMware, ESXi, vSphere, netwerk]
tags: [vswitch, port group, portgroup, vmkernel, vmnic, uplink, vlan, trunk, distributed switch, vds, vmotion netwerk, esxi netwerk, nic teaming, vmxnet3]
wp: [B1-K2-W1, B1-K2-W2]
related: [vsphere-concepten-esxi-vcenter, esxi-cli-esxcli-vim-cmd, vlan-trunking-cisco-ios, vmware-workstation-netwerkmodi]
status: unverified
source: VMware vSphere documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---
## Doel

Uitleg hoe netwerken in vSphere zijn opgebouwd, zodat je VM's op het juiste VLAN en de juiste uplink aansluit.

## Wanneer gebruik je dit?

- Een nieuwe VM moet in een bepaald VLAN komen.
- Je moet vMotion-, beheer- of opslagverkeer scheiden.
- Een VM heeft geen netwerk en je zoekt de oorzaak in de virtuele laag.

## Opbouw

- **Fysieke NIC (vmnic0, vmnic1, ...)**: de netwerkpoort van de host; dient als uplink van een vSwitch.
- **vSwitch**: een virtuele switch in de host. Meerdere uplinks geven redundantie (teaming).
- **Port group**: een groep poorten op een vSwitch met eigen instellingen, vooral het **VLAN-id**. Een VM-netwerkadapter koppel je aan een port group, niet aan de vSwitch zelf.
- **VMkernel-adapter (vmk0, ...)**: een IP-interface van de host voor beheer, vMotion, opslag (iSCSI/NFS) of fault tolerance.
- **Trunk**: de fysieke switchpoort waar de uplink op zit moet de gebruikte VLAN's als trunk doorgeven; de port group zet het VLAN-id.

## Controle op de host

Zie voor `esxcli`-voorbeelden het artikel over ESXi-CLI. De onderstaande commando's zijn alleen lezen.

```bash safe
esxcli network vswitch standard list
esxcli network vswitch standard portgroup list
esxcli network ip interface list
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| VLAN-id 0 | Geen tagging op de port group |
| VLAN-id 1-4094 | Tagging van dat VLAN; de fysieke poort moet het doorgeven |
| VLAN-id 4095 | Op een standaard vSwitch: alle VLAN's doorgeven aan de VM (VGT); gebruik alleen bewust |
| MTU | Moet op vSwitch, VMkernel en fysieke switch overeenkomen (bijvoorbeeld 9000 voor jumbo frames) |

## Voorbeeld

Een webserver-VM moet in VLAN 20. Je maakt een port group `PG-VLAN20` met VLAN-id 20 op de vSwitch waarvan de uplink aan een trunkpoort hangt die VLAN 20 doorlaat. In de VM-instellingen kies je `PG-VLAN20` als netwerk van de adapter.

## Verwachte uitvoer

De lijst van `esxcli network vswitch standard portgroup list` toont per port group de naam, de vSwitch, het VLAN-id en het aantal actieve clients. Waarden zijn per omgeving verschillend.

## Veelvoorkomende fouten

- **VM heeft geen verbinding**: VLAN-id van de port group komt niet overeen met de fysieke trunk, of de VM-adapter staat niet op verbonden.
- **Alleen beheer werkt niet meer na wijziging**: je hebt de uplink of het VLAN van de beheer-VMkernel aangepast; wijzig dat nooit zonder toegang via de console.
- **Verkeer valt weg bij jumbo frames**: een tussenstuk heeft MTU 1500.
- **Verkeerde adapter in de gast**: gebruik vmxnet3 met VMware Tools, e1000 alleen als er geen driver is.

## Controle achteraf

Test vanuit de VM: `ping` naar de gateway en een host in hetzelfde VLAN. Controleer op de fysieke switch of het VLAN op de trunk staat.

## Waarschuwingen

> [!WAARSCHUWING] Pas netwerkinstellingen van de beheer-VMkernel alleen aan als je een tweede toegangsroute hebt (console of iDRAC/iLO). Een fout sluit je buiten de host.

> [!INFO] Een distributed switch (vDS) beheer je in vCenter en deelt de configuratie over hosts. Het concept van port groups en uplinks blijft gelijk.
---
id: esxi-cli-esxcli-vim-cmd
title: ESXi-CLI: esxcli en vim-cmd voor basisbeheer
category: virtualisatie
subcategory: VMware vSphere
description: Veelgebruikte alleen-lezen en beperkte wijzigcommando's op een ESXi-host via SSH of de console, met kanttekeningen per versie.
kind: command
platform: VMware ESXi (ESXi Shell/SSH)
version: Namespaces van esxcli zijn in de loop der versies uitgebreid; controleer met esxcli --help op jouw build
difficulty: gevorderd
tech: [VMware, ESXi, esxcli, vim-cmd]
tags: [esxcli, vim-cmd, esxi shell, ssh esxi, getallvms, maintenance mode, vmkping, esxtop, vib, esxi commandos, host beheren, vm starten, vm id]
wp: [B1-K2-W2, B1-K2-W1]
related: [vsphere-concepten-esxi-vcenter, vsphere-netwerk-vswitch-portgroup, vmware-vmrun-commando]
rights: Root op de ESXi-host; SSH moet bewust ingeschakeld zijn
status: unverified
source: ESXCLI-referentie VMware (hoofdpagina, niet live gecontroleerd) | https://developer.broadcom.com/ | unverified | niet live gecontroleerd
---
## Doel

Op een ESXi-host kun je zonder vCenter basisinformatie opvragen en VM's aansturen met `esxcli` (host, netwerk, opslag) en `vim-cmd` (VM's). Dit artikel noemt alleen commando's die algemeen bekend zijn; verifieer ze op jouw versie.

> [!VERIFIEER] Argumenten en uitvoer kunnen per ESXi-versie verschillen. Gebruik `esxcli <namespace> --help` op de host zelf voordat je een wijzigend commando uitvoert.

## Wanneer gebruik je dit?

- vCenter is niet bereikbaar en je moet toch een VM-status zien of een VM herstarten.
- Je wilt snel netwerk- en opslaginformatie van de host verzamelen voor een melding.
- Je automatiseert controles op een enkele host.

## Commando's

Alleen lezen:

```bash safe
esxcli system version get
esxcli system hostname get
esxcli network nic list
esxcli network ip interface ipv4 get
esxcli storage filesystem list
esxcli storage core device list
esxcli software vib list
esxcli vm process list
vim-cmd vmsvc/getallvms
vim-cmd vmsvc/power.getstate 12
vmkping 192.168.10.1
```

VM's aansturen (het nummer is het Vmid uit `getallvms`):

```bash change
vim-cmd vmsvc/power.on 12
vim-cmd vmsvc/power.shutdown 12
```

Stroom hard uitzetten, vergelijkbaar met de stekker eruit trekken:

```bash danger
vim-cmd vmsvc/power.off 12
```

Maintenance mode (let op: VM's moeten eerst weg of uit):

```bash change
esxcli system maintenanceMode get
esxcli system maintenanceMode set --enable true
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `esxcli <namespace> <cmd>` | Opbouw: namespace (system, network, storage, software, vm) en commando |
| Vmid | Nummer van een VM uit `vim-cmd vmsvc/getallvms`; verandert niet bij herstart maar wel als je de VM opnieuw registreert |
| `power.shutdown` | Vraagt de gast netjes af te sluiten; werkt alleen met draaiende VMware Tools |
| `power.off` | Harde uitschakeling zonder gast-shutdown |

## Voorbeeld

Je zoekt de VM `web01` en start die op.

```bash safe
vim-cmd vmsvc/getallvms | grep web01
```

## Verwachte uitvoer

`vim-cmd vmsvc/getallvms` geeft een tabel met kolommen zoals Vmid, Name, File, Guest OS en Version. `power.getstate` geeft de regel `Retrieved runtime info` gevolgd door `Powered on` of `Powered off`.

## Veelvoorkomende fouten

- **`power.shutdown` doet niets**: VMware Tools draait niet in de gast; gebruik eerst een shutdown vanuit de gast of `power.off` als laatste redmiddel.
- **Verkeerd Vmid gebruikt**: controleer eerst met `getallvms` en `power.getstate`.
- **Maintenance mode lukt niet**: er draaien nog VM's op de host.
- **SSH werkt niet**: de SSH-service staat standaard uit en moet via de client of console zijn ingeschakeld.

## Controle achteraf

Vraag de status opnieuw op met `vim-cmd vmsvc/power.getstate <Vmid>` en controleer in de VM-console of het besturingssysteem draait.

## Waarschuwingen

> [!WAARSCHUWING] `power.off` kan bestandssysteemschade in de gast veroorzaken. Gebruik eerst `power.shutdown`.

> [!LET OP] Zet SSH op productiehosts alleen aan tijdens het werk en weer uit daarna; het is een extra aanvalsoppervlak.
---
id: vmware-workstation-tools-shared-folders
title: VMware Workstation: VMware Tools en gedeelde mappen
category: virtualisatie
subcategory: VMware Workstation
description: VMware Tools of open-vm-tools installeren en een gedeelde map (shared folder) tussen host en VM instellen en controleren.
kind: procedure
platform: VMware Workstation Pro/Player, Windows en Linux gasten
version: Workstation 16/17; menunamen kunnen per versie licht afwijken
difficulty: beginner
tech: [VMware Workstation, VMware Tools, open-vm-tools, HGFS]
tags: [vmware tools, open-vm-tools, shared folders, gedeelde map, hgfs, vmhgfs-fuse, copy paste, drag drop, clipboard, workstation, gast, /mnt/hgfs, vmware-hgfsclient]
wp: [B1-K1-W3, B1-K2-W1]
related: [vmware-workstation-netwerkmodi, vmware-vmrun-commando, vmware-snapshots-clones-ovftool, vm-troubleshooting]
rights: Beheerder in de gast voor het installeren; gebruiker voor het gebruik van de map
status: unverified
source: VMware Workstation Pro documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---
## Doel

VMware Tools (in Linux meestal het pakket `open-vm-tools`) zorgt voor betere stuurprogramma's, schermresolutie, kopieren en plakken en gedeelde mappen. Met een shared folder wissel je bestanden uit tussen de hostcomputer en een VM.

## Wanneer gebruik je dit?

- De VM heeft geen schermschaling of de muis hapert.
- Je wilt bestanden snel tussen host en VM delen zonder netwerkshare.
- Een VM toont `VMware Tools is not installed` of vraagt om een update.

## Stappen

1. Zet de VM aan en log in.
2. Windows-gast: kies in Workstation het menu VM, dan *Install VMware Tools*, en start het installatieprogramma in de gast. Volg de wizard en herstart.
3. Linux-gast: gebruik het pakketbeheer (zie hieronder). Op Ubuntu/Debian is `open-vm-tools` de aanbevolen route.
4. Schakel via VM Settings, tab Options, *Shared Folders* in en voeg een hostmap toe. Kies bewust alleen-lezen als de VM niets hoeft te schrijven.

Linux-gast, Tools installeren:

```bash change admin
sudo apt update
sudo apt install open-vm-tools open-vm-tools-desktop
```

Linux-gast, gedeelde mappen controleren en indien nodig koppelen:

```bash safe
vmware-hgfsclient
ls /mnt/hgfs
```

```bash change admin
sudo mkdir -p /mnt/hgfs
sudo vmhgfs-fuse .host:/ /mnt/hgfs -o allow_other
```

> [!VERIFIEER] Of `/mnt/hgfs` automatisch gekoppeld wordt hangt af van de distributie en de versie van open-vm-tools; de `vmhgfs-fuse`-regel hierboven is de handmatige variant en kan per versie verschillen.

## Parameters

| Onderdeel | Betekenis |
|---|---|
| Shared Folders: Always enabled | Mappen blijven beschikbaar tot de VM uit gaat of je ze uitschakelt |
| Read-only | De gast kan niets schrijven; veiliger bij onbekende software |
| `.host:/` | Bronnaam voor de gedeelde mappen in `vmhgfs-fuse` |

## Voorbeeld

In een Windows-gast verschijnen de gedeelde mappen als netwerklocatie `\\vmware-host\Shared Folders`. Open die in de Verkenner.

## Verwachte uitvoer

`vmware-hgfsclient` toont de namen van de gedeelde mappen, een per regel. Is de lijst leeg, dan is de functie niet ingeschakeld of niet actief.

## Veelvoorkomende fouten

- **Map is leeg of ontbreekt**: Shared Folders staat uit, of Tools draait niet in de gast.
- **Permission denied in Linux**: koppelen zonder `-o allow_other` of onjuiste uid/gid; probeer opnieuw als gebruiker met toegang.
- **Tools-installatie zonder effect**: Secure Boot of een te oude kernel; werk de gast bij en installeer opnieuw.
- **Kopieren/plakken werkt niet**: in de VM-instellingen staat Guest Isolation uit, of de Tools draaien niet.

## Controle achteraf

Maak in de gast een testbestand in de gedeelde map en controleer dat het op de host verschijnt (en andersom). Controleer in Workstation of de Tools-status op *running* staat.

## Waarschuwingen

> [!WAARSCHUWING] Een schrijfbare gedeelde map geeft de VM toegang tot hostbestanden. Gebruik dit nooit met niet-vertrouwde of besmette VM's; kies alleen-lezen of een aparte map.

> [!INFO] Heb je al een Linux-VM met cloud-init of een template, installeer dan `open-vm-tools` in de template zodat elke kloon het direct heeft.
---
id: vmware-snapshots-clones-ovftool
title: VMware: snapshot, kloon, linked clone en ovftool
category: virtualisatie
subcategory: VMware Workstation
description: Verschil tussen een snapshot, volledige kloon en linked clone, en een inleiding op ovftool voor het exporteren van VM's naar OVF/OVA.
kind: concept
platform: VMware Workstation, ESXi
version: Workstation 16/17; ovftool-opties zijn per versie verschillend
difficulty: gemiddeld
tech: [VMware, Workstation, ovftool, OVA, OVF]
tags: [snapshot, clone, kloon, linked clone, full clone, ovftool, ovf, ova, export, back-up, template, vmx, vmdk, momentopname]
wp: [B1-K2-W1, B1-K2-W2]
related: [vmware-vmrun-commando, hyperv-checkpoints, vm-template-sysprep-cloud-init, vmware-workstation-tools-shared-folders]
rights: Eigenaar van de VM-bestanden
status: unverified
source: VMware Workstation Pro documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---
## Doel

Een snapshot, een kloon en een export lijken op elkaar maar lossen verschillende problemen op. Dit artikel zet ze naast elkaar.

## Vergelijking

| Soort | Wat het is | Opslag | Geschikt voor |
|---|---|---|---|
| Snapshot | Bevriest de toestand van een VM; wijzigingen gaan naar een deltabestand | Klein bij start, groeit | Korte tests, terugdraaien na een update |
| Volledige kloon | Onafhankelijke kopie van de VM | Volledige grootte | Een nieuwe VM, back-up, uitrollen |
| Linked clone | Kloon die de schijf van een snapshot van de bron deelt | Klein | Snel meerdere labs-VM's; afhankelijk van de bron |
| OVF/OVA-export | Draagbaar pakket met VM-definitie en schijven | Volledige grootte | Verhuizen tussen hypervisors en hosts |

## Wanneer gebruik je dit?

- Je test een update en wilt kunnen terugdraaien (snapshot).
- Je bouwt een lab met tien identieke VM's (linked clone of full clone).
- Je verhuist een VM naar een andere host of omgeving (OVA).

## Commando's

Met `vmrun` (zie het artikel over vmrun) kun je snapshots beheren:

```text safe
vmrun -T ws listSnapshots "C:\VMs\web01\web01.vmx"
```

```text change
vmrun -T ws snapshot "C:\VMs\web01\web01.vmx" voor-update
vmrun -T ws clone "C:\VMs\web01\web01.vmx" "C:\VMs\web02\web02.vmx" full -cloneName=web02
```

Export met ovftool (basisvorm: bron en doel):

```text change
ovftool "C:\VMs\web01\web01.vmx" "D:\Export\web01.ova"
```

> [!VERIFIEER] Controleer de vmrun- en ovftool-syntaxis op de geinstalleerde versie met `vmrun` en `ovftool --help`; extra opties voor netwerk, schijfformaat en authenticatie verschillen.

## Voorbeeld

Je wilt Windows-updates op `web01` testen. Maak een snapshot `voor-update`, voer de updates uit en blijkt de applicatie stuk, dan zet je de snapshot terug. Is alles goed, dan verwijder je de snapshot zodat het deltabestand wordt samengevoegd.

## Verwachte uitvoer

`vmrun listSnapshots` geeft een regel `Total snapshots: N` gevolgd door de namen. `ovftool` toont voortgang en eindigt met een melding dat het exporteren is voltooid; de bestandsgrootte is vergelijkbaar met de schijf in gebruik.

## Veelvoorkomende fouten

- **Snapshots als back-up gebruiken**: een snapshot staat op dezelfde opslag en is geen back-up.
- **Lange snapshotketens**: trage VM en veel schijfruimte; verwijder snapshots als je ze niet meer nodig hebt.
- **Linked clone werkt niet meer**: de bronsnapshot of -schijf is verplaatst of verwijderd.
- **Dubbele identiteit**: een kloon heeft dezelfde computernaam en SID/machine-id; zie het artikel over templates en sysprep.
- **Te weinig schijfruimte bij export**: reken op minstens de gebruikte schijfgrootte plus ruimte voor tijdelijke bestanden.

## Controle achteraf

Start de kloon, controleer naam, IP, en of services draaien. Importeer een OVA in een testomgeving om te controleren dat de export bruikbaar is.

## Waarschuwingen

> [!WAARSCHUWING] Een snapshot terugzetten verliest alles wat daarna in de VM is gewijzigd.

> [!LET OP] Maak een snapshot niet van een draaiende database zonder te weten of de toestand consistent is; geheugen-snapshots bevatten ook de open transacties.

---
id: hyperv-generation-1-vs-2
title: Hyper-V Generation 1 versus Generation 2 VM's
category: virtualisatie
subcategory: Hyper-V
description: Verschillen tussen Generation 1 (BIOS) en Generation 2 (UEFI) VM's in Hyper-V, hoe je de generatie controleert en wat je bij de keuze moet weten.
kind: concept
platform: Windows Server / Windows 10/11 met Hyper-V
version: Generation 2 bestaat vanaf Windows Server 2012 R2; ondersteunde gast-OS's verschillen per versie
difficulty: gemiddeld
tech: [Hyper-V, PowerShell, UEFI]
tags: [hyper-v, generation 1, generation 2, gen2, uefi, bios, secure boot, scsi, ide, legacy network adapter, vm generatie, pxe]
wp: [B1-K2-W1, P2-K1-W1]
related: [hyperv-vm-aanmaken-powershell, hyperv-vhdx-beheer-powershell, hyperv-nested-virtualization-inschakelen]
status: general
source: Microsoft Learn, Hyper-V documentatie (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/virtualization/ | unverified | niet live gecontroleerd
---
## Doel

Bij het aanmaken van een Hyper-V VM kies je Generation 1 of Generation 2. Die keuze is achteraf niet te wijzigen. Dit artikel helpt je de juiste generatie te kiezen en te controleren welke een bestaande VM heeft.

## Wanneer gebruik je dit?

- Je maakt een nieuwe VM en moet kiezen tussen Gen 1 en Gen 2.
- Een VM start niet van een ISO of schijf en je vermoedt een firmware-verschil (BIOS tegenover UEFI).
- Je moet een oude VM naar nieuwe hardwaremogelijkheden (Secure Boot, vTPM) brengen.

## De verschillen

| Eigenschap | Generation 1 | Generation 2 |
|---|---|---|
| Firmware | BIOS | UEFI |
| Opstarten van | IDE-schijf (virtuele IDE-controller) | SCSI-schijf |
| Secure Boot | Niet beschikbaar | Beschikbaar |
| Legacy-hardware (legacy NIC, floppy, COM) | Aanwezig of mogelijk | Niet aanwezig |
| PXE-boot | Alleen via legacy network adapter | Via de gewone synthetische netwerkadapter |
| Gast-OS | Ook 32-bit en oudere systemen | Alleen 64-bit en systemen met UEFI-ondersteuning |

> [!VERIFIEER] Welke gast-OS's als Gen 2 ondersteund zijn hangt af van de Hyper-V-versie. Controleer de lijst met ondersteunde gastbesturingssystemen voor jouw host.

## Generatie controleren

```powershell safe
Get-VM | Select-Object Name, Generation, State
```

```text output
Name        Generation State
----        ---------- -----
SRV-APP01            2 Running
OUDE-VM01            1 Off
```

De uitvoer hierboven is een voorbeeld; namen en waarden verschillen per omgeving.

## Nieuwe VM met een gekozen generatie

```powershell change admin
New-VM -Name "SRV-TEST01" -Generation 2 -MemoryStartupBytes 4GB -NewVHDPath "D:\VMs\SRV-TEST01\disk.vhdx" -NewVHDSizeBytes 60GB -SwitchName "LAN"
```

Pas naam, pad en switchnaam aan je eigen omgeving aan. Gen 2 is hier expliciet gekozen met `-Generation 2`.

## Secure Boot bekijken en aanpassen

Een Gen 2 VM heeft standaard Secure Boot aan met een sjabloon voor Windows. Veel Linux-distributies starten dan niet.

```powershell safe
Get-VMFirmware -VMName "SRV-TEST01" | Select-Object SecureBoot, SecureBootTemplate
```

```powershell change admin
Set-VMFirmware -VMName "SRV-TEST01" -EnableSecureBoot Off
```

Alternatief voor Linux: Secure Boot aan laten staan met het sjabloon voor de Microsoft UEFI Certificate Authority:

```powershell change admin
Set-VMFirmware -VMName "SRV-TEST01" -SecureBootTemplate MicrosoftUEFICertificateAuthority
```

> [!LET OP] Wijzig firmware-instellingen alleen als de VM uit staat en noteer de oude waarde.

## Veelvoorkomende fouten

- **VM start niet van ISO bij Gen 2**: het opstartmedium moet UEFI-bootable zijn, en Secure Boot moet het image vertrouwen. Zet Secure Boot tijdelijk uit om dit te testen.
- **Verkeerde generatie gekozen**: er is geen schakelaar om te converteren. Je moet een nieuwe VM maken en de data migreren (of het besturingssysteem opnieuw installeren).
- **Legacy network adapter toevoegen aan Gen 2** kan niet; Gen 2 gebruikt de synthetische adapter, ook voor PXE.
- **Oude 32-bit gast**: kies Gen 1.

## Controle achteraf

Controleer met `Get-VM | Select Name, Generation` of de generatie klopt, start de VM en kijk of de installatie start. In de gast kun je met `msinfo32` bij "BIOS-modus" zien of de gast in UEFI draait.

## Waarschuwingen

> [!TIP] Kies bij nieuwe Windows- en moderne Linux-VM's tenzij er een reden is voor Gen 1 liever Gen 2: SCSI-opstarten, Secure Boot en snellere opstart.

> [!LET OP] De generatie van een VM staat vast. Neem de keuze op in je VM-sjabloon en documentatie.

---
id: hyperv-nested-virtualization-inschakelen
title: Hyper-V nested virtualization inschakelen
category: virtualisatie
subcategory: Hyper-V
description: Hoe je virtualisatie-extensies aan een Hyper-V VM doorgeeft zodat je daarin zelf Hyper-V of een andere hypervisor kunt draaien, inclusief netwerkvoorwaarden.
kind: procedure
platform: Windows Server / Windows 10/11 met Hyper-V
version: Eisen aan CPU en Hyper-V-versie verschillen; controleer de documentatie voor jouw host
difficulty: gevorderd
tech: [Hyper-V, PowerShell, nested virtualization]
tags: [nested virtualization, geneste virtualisatie, ExposeVirtualizationExtensions, hyper-v, lab, mac spoofing, vm in vm, set-vmprocessor]
wp: [B1-K2-W1]
related: [hyperv-generation-1-vs-2, hyperv-dynamic-memory-capaciteit, hyperv-virtual-switches]
status: unverified
source: Microsoft Learn, Hyper-V documentatie (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/virtualization/ | unverified | niet live gecontroleerd
---
## Doel

Met nested virtualization draai je een hypervisor (bijvoorbeeld Hyper-V) in een VM. Dat is handig voor labs, trainingen en het testen van Hyper-V-rollen zonder extra fysieke hardware. Niet bedoeld voor zware productie.

> [!VERIFIEER] Ondersteunde CPU's, Hyper-V-versies en beperkingen (zoals live migration, checkpoints of Dynamic Memory met nested) staan in de documentatie en veranderen per versie. Controleer die voor je het in een omgeving gebruikt.

## Wanneer gebruik je dit?

- Je wilt een Hyper-V-host of Windows Server met Hyper-V in een testlab bouwen binnen een andere Hyper-V-host.
- Je wilt Docker Desktop, WSL 2 of een emulator draaien in een Windows-VM.
- Je ziet in een gast de melding dat virtualisatie niet beschikbaar is.

## Stappen

1. Zet de VM uit.
2. Zet de virtualisatie-extensies aan voor de VM-processor.
3. Zet bij gebruik van nested netwerken MAC-adres spoofing aan op de netwerkadapter van de buitenste VM.
4. Geef de VM voldoende vast geheugen en start hem.

```powershell safe
Get-VMProcessor -VMName "LAB-HV01" | Select-Object VMName, ExposeVirtualizationExtensions
```

```powershell change admin
Stop-VM -Name "LAB-HV01"
Set-VMProcessor -VMName "LAB-HV01" -ExposeVirtualizationExtensions $true
```

```powershell change admin
Get-VMNetworkAdapter -VMName "LAB-HV01" | Set-VMNetworkAdapter -MacAddressSpoofing On
```

Zonder MAC-spoofing kunnen de binnenste VM's via een externe switch geen verkeer sturen, omdat hun MAC-adressen niet bij de buitenste VM horen.

## Verwachte uitvoer

```text output
VMName   ExposeVirtualizationExtensions
------   -----------------------------
LAB-HV01                            True
```

In de gast kun je de rol installeren met `Install-WindowsFeature Hyper-V -IncludeManagementTools` (Windows Server) en daarna herstarten.

## Veelvoorkomende fouten

- **Instelling wordt geweigerd**: de VM draait nog; zet hem eerst uit.
- **De rol Hyper-V wil niet installeren in de gast**: extensies niet doorgegeven of de host-CPU ondersteunt het niet (controleer de CPU-vereisten in de documentatie).
- **Binnenste VM's hebben geen netwerk**: MAC-spoofing staat uit of de binnenste VM's gebruiken een NAT-switch zonder correcte configuratie.
- **Te weinig geheugen**: de buitenste VM heeft ruim geheugen nodig; geef statisch geheugen en vermijd Dynamic Memory op de buitenste VM.

## Controle achteraf

Controleer in de gast dat de Hyper-V-rol aanwezig is en dat je een binnenste VM kunt starten. Test netwerkverkeer vanuit de binnenste VM naar buiten.

## Waarschuwingen

> [!LET OP] MAC-spoofing laat verkeer met andere MAC-adressen door op de switchpoort. Zet dit alleen aan in een lab of op de specifieke VM, niet breed op productie.

> [!TIP] Documenteer welke VM's nested virtualization aan hebben staan; ze gedragen zich anders bij verplaatsen en beheer.

---
id: hyperv-export-import-vm
title: Hyper-V VM exporteren en importeren
category: virtualisatie
subcategory: Hyper-V
description: Een Hyper-V VM met Export-VM exporteren en met Import-VM terugzetten of kopieren, en waar je op moet letten.
kind: procedure
platform: Windows Server / Windows 10/11 met Hyper-V
difficulty: gemiddeld
tech: [Hyper-V, PowerShell]
tags: [export-vm, import-vm, hyper-v, vm verplaatsen, vm kopieren, vmcx, generatenewid, migratie, compare-vm]
wp: [B1-K2-W1, B1-K2-W2]
related: [hyperv-checkpoints, hyperv-vhdx-beheer-powershell, hyperv-backup-herstel-windows-server-backup]
status: unverified
source: Microsoft Learn, Hyper-V module (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/powershell/module/hyper-v/ | unverified | niet live gecontroleerd
---
## Doel

Exporteren legt een VM, de configuratie en de schijven vast in een map. Importeren zet die export terug op dezelfde of een andere host. Het is een eenvoudige manier om een VM te verplaatsen of te dupliceren, maar het is geen vervanging voor een back-up.

> [!VERIFIEER] Controleer in de documentatie van Import-VM voor jouw versie welke schakelaars er zijn en wat ze precies doen (registreren in plaats, herstellen, kopieren). Gebruik `Compare-VM` vooraf om incompatibiliteiten te zien.

## Wanneer gebruik je dit?

- Je verhuist een VM naar een andere Hyper-V-host zonder cluster.
- Je maakt een kopie van een VM voor tests.
- Je bewaart een VM tijdelijk voor een grote wijziging.

## Exporteren

```powershell safe
Get-VM -Name "SRV-APP01" | Select-Object Name, State, Path
```

```powershell change admin
Export-VM -Name "SRV-APP01" -Path "D:\Export"
```

Er ontstaat een submap `D:\Export\SRV-APP01` met onder meer de mappen `Virtual Machines` en `Virtual Hard Disks`.

## Importeren

De import wijst naar het `.vmcx`-bestand (Windows Server 2016 en nieuwer) in de map `Virtual Machines`.

```powershell safe
Get-ChildItem "D:\Export\SRV-APP01\Virtual Machines" -Filter *.vmcx
```

Wil je een kopie maken terwijl het origineel naast de kopie blijft bestaan, gebruik dan een nieuw ID:

```powershell change admin
Import-VM -Path "D:\Export\SRV-APP01\Virtual Machines\<GUID>.vmcx" -Copy -GenerateNewId
```

Vervang `<GUID>` door de echte bestandsnaam.

## Verwachte uitvoer

Na de import verschijnt de VM in `Get-VM` met status `Off`. Bij een kopie is de naam gelijk aan de bron; hernoem de kopie en controleer eerst welke VM je hernoemt:

```powershell safe
Get-VM | Select-Object Name, VMId, State
```

```powershell change admin
Rename-VM -Name "SRV-APP01" -NewName "SRV-APP01-KOPIE"
```

Als de bron en kopie dezelfde naam dragen, hernoem dan op basis van het VMId (zie `Get-VM -Id <id>`).

## Veelvoorkomende fouten

- **Switch bestaat niet op de doelhost**: de netwerkadapter staat los; koppel hem aan een bestaande switch.
- **Dubbele VM-id of -naam**: gebruik `-Copy -GenerateNewId` en hernoem.
- **Dubbel IP-adres of computernaam**: een kopie met dezelfde naam en hetzelfde IP veroorzaakt conflicten (en bij een domeinlid een kapotte vertrouwensrelatie). Zet de kopie in een geisoleerd netwerk en pas naam en IP aan.
- **Schijfpad bestaat niet**: geef het doelpad aan met de juiste parameters of kopieer de schijven eerst.
- **VM met een gekoppelde fysieke schijf (pass-through)** is niet volledig te exporteren.

## Controle achteraf

Start de geimporteerde VM in een geisoleerd netwerk, controleer de gast (naam, IP, services) en verwijder daarna de export als die niet meer nodig is.

## Waarschuwingen

> [!WAARSCHUWING] Twee VM's met dezelfde computernaam en SID in hetzelfde domein veroorzaken problemen. Gebruik voor een domeinlid-kopie een nieuwe naam (en sysprep waar nodig).

> [!LET OP] Een export van een draaiende VM garandeert niet dat applicaties zoals databases consistent zijn. Zet voor zekerheid de VM uit.

---
id: hyperv-integration-services
title: Hyper-V Integration Services controleren en inschakelen
category: virtualisatie
subcategory: Hyper-V
description: Wat Hyper-V Integration Services doen (tijdsynchronisatie, heartbeat, afsluiten, VSS, bestandskopie) en hoe je ze met PowerShell bekijkt en beheert.
kind: command
platform: Windows Server / Windows 10/11 met Hyper-V
difficulty: gemiddeld
tech: [Hyper-V, PowerShell]
tags: [integration services, integratieservices, heartbeat, time synchronization, guest service interface, vss, shutdown, hv_utils, linux integration, get-vmintegrationservice]
wp: [B1-K2-W1, B1-K2-W2]
related: [hyperv-vm-aanmaken-powershell, hyperv-checkpoints, vm-troubleshooting]
status: unverified
source: Microsoft Learn, Hyper-V module (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/powershell/module/hyper-v/ | unverified | niet live gecontroleerd
---
## Doel

Integration Services zijn de koppeling tussen de Hyper-V-host en de gast. Ze regelen onder meer netjes afsluiten, tijdsynchronisatie, heartbeat en consistente back-ups. Ontbreken ze of staan ze uit, dan krijg je gedrag zoals "VM sluit niet af vanuit Hyper-V" of vreemde tijden.

## Wanneer gebruik je dit?

- De VM reageert niet op afsluiten vanuit Hyper-V Manager.
- De klok in de gast loopt mis of springt na een herstart.
- Back-ups van de VM zijn niet applicatie-consistent.
- Je wilt bestanden kopieren naar een gast via `Copy-VMFile`.

## Overzicht van de services

| Naam | Functie |
|---|---|
| Heartbeat | Laat de host zien dat de gast leeft |
| Shutdown | Laat de host de gast netjes afsluiten |
| Time Synchronization | Synchroniseert de gastklok met de host |
| Key-Value Pair Exchange | Uitwisseling van gegevens tussen host en gast |
| VSS | Maakt consistente back-ups van de gast mogelijk |
| Guest Service Interface | Bestanden naar de gast kopieren met Copy-VMFile |

## Status bekijken

```powershell safe
Get-VMIntegrationService -VMName "SRV-APP01"
```

```text output
VMName    Name                    Enabled PrimaryStatusDescription
------    ----                    ------- ------------------------
SRV-APP01 Guest Service Interface False
SRV-APP01 Heartbeat               True    OK
SRV-APP01 Shutdown                True    OK
SRV-APP01 Time Synchronization    True    OK
SRV-APP01 VSS                     True    OK
```

Dit is een voorbeeld; de exacte kolommen en waarden verschillen per versie.

## Een service inschakelen

```powershell change admin
Enable-VMIntegrationService -VMName "SRV-APP01" -Name "Guest Service Interface"
```

Uitzetten kan met `Disable-VMIntegrationService` en dezelfde parameters.

## Tijdsynchronisatie en domeinleden

Een domeinlid haalt zijn tijd via de domeinhierarchie (w32time). Kies voor een domeincontroller in een VM bewust of de Time Synchronization-service aan of uit staat en leg het vast.

> [!VERIFIEER] De aanbevolen instelling voor tijdsynchronisatie op domeincontrollers in VM's staat in de documentatie van Microsoft voor jouw versie. Controleer die voor je het wijzigt.

## Linux-gasten

Moderne Linux-kernels bevatten de Hyper-V-stuurprogramma's. Je kunt controleren of de modules geladen zijn:

```bash safe
lsmod | grep hv_
```

Modules zoals `hv_vmbus` en `hv_utils` in de lijst tonen dat de integratie actief is. Welke modules en pakketten voor jouw distributie nodig zijn staat in de distributiedocumentatie.

## Veelvoorkomende fouten

- **Heartbeat is "No Contact"**: de gast is vastgelopen, uit, of heeft geen integratie. Kijk in de VM-console.
- **Shutdown werkt niet**: service uitgeschakeld in de VM-instellingen of in de gast niet actief.
- **VSS-back-up mislukt**: de VSS-service in de gast is gestopt of de gast heeft te weinig schijfruimte.
- **Copy-VMFile faalt**: Guest Service Interface staat uit.

## Controle achteraf

Voer `Get-VMIntegrationService` opnieuw uit en test het gedrag (bijvoorbeeld afsluiten met `Stop-VM` zonder `-Force`).

## Waarschuwingen

> [!TIP] Houd gastcomponenten bij als de host een nieuwe versie krijgt; verouderde integratie kan problemen geven.

---
id: virtualbox-vboxmanage-basis
title: VirtualBox beheren met VBoxManage
category: virtualisatie
subcategory: VirtualBox
description: De belangrijkste VBoxManage-commando's: VM's tonen, starten en stoppen, snapshots, klonen, export en import, en poortdoorsturing.
kind: command
platform: Oracle VirtualBox (Windows, Linux, macOS)
version: Opties kunnen per VirtualBox-versie verschillen; controleer met VBoxManage --help of de handleiding
difficulty: gemiddeld
tech: [VirtualBox, VBoxManage]
tags: [virtualbox, vboxmanage, vbox, startvm, headless, clonevm, snapshot, ova, natpf, port forwarding, modifyvm, controlvm]
wp: [B1-K2-W1, P2-K1-W2]
related: [vmware-workstation-netwerkmodi, containers-versus-vms, vm-troubleshooting]
status: unverified
source: Oracle VirtualBox User Manual, VBoxManage (hoofdpagina, niet live gecontroleerd) | https://www.virtualbox.org/manual/ | unverified | niet live gecontroleerd
---
## Doel

`VBoxManage` is de opdrachtregel van VirtualBox. Het is handig om VM's te scripten, op een server zonder GUI te draaien of snel een omgeving op te bouwen.

> [!VERIFIEER] Controleer parameters in de handleiding van jouw versie; sommige opties zijn tussen hoofdversies hernoemd.

## Locatie op Windows

VBoxManage staat standaard niet in het pad. Roep het aan met het volledige pad of voeg de map toe aan PATH.

```powershell safe
& "C:\Program Files\Oracle\VirtualBox\VBoxManage.exe" --version
```

## VM's tonen

```bash safe
VBoxManage list vms
VBoxManage list runningvms
VBoxManage showvminfo "Ubuntu-Test"
```

```text output
"Ubuntu-Test" {a1b2c3d4-0000-0000-0000-000000000000}
```

## Starten en stoppen

```bash change
VBoxManage startvm "Ubuntu-Test" --type headless
VBoxManage controlvm "Ubuntu-Test" acpipowerbutton
```

`acpipowerbutton` vraagt het gastbesturingssysteem netjes af te sluiten. `savestate` bewaart de toestand. `poweroff` zet de stroom er direct af, vergelijkbaar met de stekker eruit trekken:

```bash danger
VBoxManage controlvm "Ubuntu-Test" poweroff
```

## Instellingen aanpassen

De VM moet uit staan. Voorbeeld voor geheugen, processoren en netwerk.

```bash change
VBoxManage modifyvm "Ubuntu-Test" --memory 4096 --cpus 2
VBoxManage modifyvm "Ubuntu-Test" --nic1 nat
```

## Poortdoorsturing (NAT)

SSH naar de gast via poort 2222 op de host:

```bash change
VBoxManage modifyvm "Ubuntu-Test" --natpf1 "ssh,tcp,,2222,,22"
```

## Snapshots en klonen

```bash change
VBoxManage snapshot "Ubuntu-Test" take "voor-update"
VBoxManage snapshot "Ubuntu-Test" list
VBoxManage clonevm "Ubuntu-Test" --name "Ubuntu-Kloon" --register
```

Een snapshot terugzetten verliest alle wijzigingen sinds die snapshot:

```bash danger
VBoxManage snapshot "Ubuntu-Test" restore "voor-update"
```

## Export en import

```bash change
VBoxManage export "Ubuntu-Test" -o ubuntu-test.ova
VBoxManage import ubuntu-test.ova
```

## VM verwijderen

```bash danger
VBoxManage unregistervm "Ubuntu-Kloon" --delete
```

Met `--delete` worden ook de bestanden van de VM verwijderd. Zonder `--delete` verdwijnt alleen de registratie.

## Veelvoorkomende fouten

- **VBoxManage wordt niet herkend**: PATH ontbreekt (Windows); gebruik het volledige pad.
- **modifyvm weigert**: de VM draait of is vergrendeld; stop hem eerst.
- **Poort 2222 al in gebruik**: kies een andere hostpoort.
- **Naam met spaties**: zet de naam tussen aanhalingstekens.
- **Conflict met Hyper-V op Windows**: VirtualBox en Hyper-V kunnen elkaar hinderen; controleer de handleiding voor de werking naast Hyper-V.

## Controle achteraf

Gebruik `VBoxManage list vms` en `showvminfo` om de instellingen te controleren, en test de poort met `ssh -p 2222 gebruiker@127.0.0.1`.

## Waarschuwingen

> [!WAARSCHUWING] `unregistervm --delete` en `snapshot restore` zijn niet terug te draaien. Maak vooraf een export of een kopie.

---
id: mysql-mariadb-gebruikers-grants-mysqlcheck
title: MySQL/MariaDB: databases, gebruikers, SHOW GRANTS en mysqlcheck
category: applicaties-databases
subcategory: MySQL/MariaDB
description: Beheeropdrachten voor MySQL en MariaDB: databases en tabellen bekijken, gebruikers en rechten beheren met SHOW GRANTS en GRANT, en tabellen controleren met mysqlcheck.
kind: command
platform: MySQL / MariaDB
version: Syntax van CREATE USER en authenticatie verschilt licht tussen MySQL en MariaDB en per versie
difficulty: gemiddeld
tech: [MySQL, MariaDB, SQL]
tags: [mysql, mariadb, show databases, show tables, show grants, grant, revoke, create user, mysqlcheck, check table, analyze, optimize, privileges, rechten]
wp: [P2-K1-W3, B1-K3-W2]
related: [mysql-mariadb-installatie-beheer-cli, sql-gebruikers-rollen-rechten, sql-backup-restore, mysql-mariadb-slow-query-log-my-cnf]
status: general
source: MySQL Reference Manual (hoofdpagina, niet live gecontroleerd) | https://dev.mysql.com/doc/ | unverified | niet live gecontroleerd
---
## Doel

Dit artikel bundelt de dagelijkse beheeropdrachten in de mysql-client: wat staat er op de server, wie mag wat, en hoe controleer je tabellen op fouten.

## Wanneer gebruik je dit?

- Je neemt een bestaande server over en wilt weten welke databases en gebruikers er zijn.
- Een applicatie meldt "Access denied" of "command denied" en je moet de rechten nalopen.
- Je wilt na een crash of twijfel tabellen controleren.

## Databases en tabellen bekijken

```sql safe
SHOW DATABASES;
USE webshop;
SHOW TABLES;
DESCRIBE klanten;
SHOW CREATE TABLE klanten;
```

```text output
+--------------------+
| Database           |
+--------------------+
| information_schema |
| mysql              |
| performance_schema |
| webshop            |
+--------------------+
```

De lijst hangt af van je rechten en de installatie; dit is een voorbeeld.

## Gebruikers en rechten bekijken

```sql safe
SELECT user, host FROM mysql.user;
SHOW GRANTS FOR 'app'@'localhost';
SHOW GRANTS;
```

`SHOW GRANTS` zonder `FOR` toont de rechten van de huidige gebruiker. Een gebruiker is in MySQL de combinatie van naam en host: `'app'@'localhost'` en `'app'@'%'` zijn verschillende accounts.

## Gebruiker aanmaken en rechten geven

Geef minimale rechten, per database, en niet `ALL PRIVILEGES ON *.*` aan een applicatie.

```sql change
CREATE USER 'app'@'localhost' IDENTIFIED BY 'VervangDitWachtwoord';
GRANT SELECT, INSERT, UPDATE, DELETE ON webshop.* TO 'app'@'localhost';
SHOW GRANTS FOR 'app'@'localhost';
```

Een `FLUSH PRIVILEGES` is niet nodig na `GRANT` of `CREATE USER`; alleen als je de grant-tabellen rechtstreeks met `UPDATE` of `INSERT` wijzigt.

Rechten intrekken en verwijderen:

```sql danger
REVOKE INSERT, UPDATE, DELETE ON webshop.* FROM 'app'@'localhost';
DROP USER 'app'@'localhost';
```

> [!LET OP] Zet geen echt wachtwoord in scripts of in de geschiedenis van je shell. Gebruik een secretsbeheer of een beveiligd configuratiebestand.

## Tabellen controleren met mysqlcheck

`mysqlcheck` is een apart commando-regelprogramma dat SQL-opdrachten (`CHECK TABLE`, `ANALYZE TABLE`, `OPTIMIZE TABLE`, `REPAIR TABLE`) namens jou uitvoert tegen een draaiende server.

```bash safe
mysqlcheck -u root -p --check webshop
```

Alle databases controleren:

```bash safe
mysqlcheck -u root -p --check --all-databases
```

Statistieken verversen of tabellen herbouwen:

```bash change
mysqlcheck -u root -p --analyze webshop
mysqlcheck -u root -p --optimize webshop
```

```text output
webshop.klanten                                    OK
webshop.orders                                     OK
```

> [!VERIFIEER] Wat `--optimize` en `--repair` precies doen hangt af van de opslag-engine (InnoDB tegenover MyISAM) en versie. Lees de handleiding van jouw versie voor je ze op een productieserver draait.

## Veelvoorkomende fouten

- **ERROR 1045 (28000): Access denied for user**: verkeerd wachtwoord, of de gebruiker bestaat niet voor deze host (let op `localhost` tegenover `%`).
- **ERROR 1044 / 1142**: de gebruiker mist rechten op de database of de tabel; bekijk `SHOW GRANTS`.
- **mysqlcheck vraagt om wachtwoord of faalt**: geef `-u` en `-p` mee, of gebruik een optiebestand.
- **Grant lijkt niet te werken**: een bestaande verbinding houdt soms oude rechten tot opnieuw verbinden, of er is een tweede account met dezelfde naam en een andere host.

## Controle achteraf

Voer `SHOW GRANTS FOR ...` uit, en test als de applicatiegebruiker met de `mysql`-client dat de verwachte opdracht werkt en een niet-toegestane opdracht wordt geweigerd.

## Waarschuwingen

> [!WAARSCHUWING] `DROP USER`, `REVOKE` en `--repair` kunnen een applicatie onbereikbaar maken of data wijzigen. Maak vooraf een back-up en voer eerst uit op een testsysteem.

---
id: mysql-mariadb-slow-query-log-my-cnf
title: MySQL/MariaDB slow query log en my.cnf
category: applicaties-databases
subcategory: MySQL/MariaDB
description: Het slow query log inschakelen, een drempel instellen, de log lezen met mysqldumpslow en de instellingen in my.cnf vastleggen.
kind: procedure
platform: MySQL / MariaDB op Linux en Windows
version: Bestandslocatie van het configuratiebestand en standaardwaarden verschillen per distributie en versie
difficulty: gemiddeld
tech: [MySQL, MariaDB]
tags: [slow query log, slow_query_log, long_query_time, mysqldumpslow, my.cnf, my.ini, mysqld, trage queries, performance, log_queries_not_using_indexes]
wp: [P2-K1-W3, B1-K3-W2]
related: [sql-explain-query-performance, mysql-mariadb-installatie-beheer-cli, sql-transacties-indexen]
status: general
source: MySQL Reference Manual, slow query log (hoofdpagina, niet live gecontroleerd) | https://dev.mysql.com/doc/ | unverified | niet live gecontroleerd
---
## Doel

Het slow query log schrijft queries weg die langer duren dan een ingestelde drempel. Zo vind je de queries die een applicatie traag maken, om daarna met `EXPLAIN` en indexen te verbeteren.

## Wanneer gebruik je dit?

- Een applicatie is traag en je vermoedt de database.
- Je wilt na een release zien welke queries nieuw traag zijn.
- Je zoekt queries die geen index gebruiken.

## Huidige instellingen bekijken

```sql safe
SHOW VARIABLES LIKE 'slow_query%';
SHOW VARIABLES LIKE 'long_query_time';
```

```text output
+---------------------+--------------------------------+
| Variable_name       | Value                          |
+---------------------+--------------------------------+
| slow_query_log      | OFF                            |
| slow_query_log_file | /var/lib/mysql/server-slow.log |
+---------------------+--------------------------------+
```

Waarden zijn een voorbeeld; de standaard verschilt per installatie.

## Tijdelijk inschakelen (zonder herstart)

Met `SET GLOBAL` geldt de wijziging tot de volgende herstart van de server.

```sql change
SET GLOBAL slow_query_log = 'ON';
SET GLOBAL long_query_time = 1;
```

`long_query_time` is in seconden. Nieuwe verbindingen gebruiken de nieuwe drempel; bestaande verbindingen houden soms hun oude waarde.

## Permanent in het configuratiebestand

Plaats de regels onder `[mysqld]` in het configuratiebestand van je server (op Linux bijvoorbeeld `/etc/mysql/my.cnf` of een bestand in een `conf.d`-map, op Windows `my.ini`). De locatie verschilt; controleer welke bestanden jouw server leest.

```ini change
[mysqld]
slow_query_log = 1
slow_query_log_file = /var/log/mysql/mysql-slow.log
long_query_time = 1
log_queries_not_using_indexes = 0
```

Herstart daarna de service en controleer de variabelen opnieuw.

> [!LET OP] Zet `log_queries_not_using_indexes` alleen tijdelijk aan; op een drukke server met veel kleine tabellen vult het de log snel.

## De log lezen

`mysqldumpslow` vat de log samen per querypatroon.

```bash safe
mysqldumpslow -s t -t 10 /var/log/mysql/mysql-slow.log
```

Hier sorteert `-s t` op totale tijd en `-t 10` toont de top tien. Pak een gevonden query en voer `EXPLAIN` uit om te zien of er een index ontbreekt.

## Veelvoorkomende fouten

- **Log blijft leeg**: de drempel staat te hoog, `slow_query_log` staat uit, of het logbestand is niet schrijfbaar voor de databasegebruiker.
- **Configuratie wordt genegeerd**: verkeerd bestand of de regels staan onder een verkeerde sectie.
- **Schijf loopt vol**: log staat aan met een lage drempel; roteer de logbestanden (bijvoorbeeld met logrotate) en zet de drempel hoger.
- **Wijziging verdwijnt na herstart**: alleen met `SET GLOBAL` gewijzigd, niet in het bestand.

## Controle achteraf

Voer een bewust trage query uit (bijvoorbeeld met `SELECT SLEEP(2);` bij een drempel van 1 seconde) en controleer dat die in het logbestand verschijnt.

## Waarschuwingen

> [!TIP] Zet na het onderzoek de drempel terug naar een praktische waarde, zodat de log bruikbaar en klein blijft.

---
id: mysql-stored-procedures-functies
title: MySQL/MariaDB stored procedures en functies
category: applicaties-databases
subcategory: MySQL/MariaDB
description: Stored procedures en functies in MySQL/MariaDB aanmaken, aanroepen en beheren, inclusief DELIMITER en IN/OUT-parameters.
kind: procedure
platform: MySQL / MariaDB
difficulty: gemiddeld
tech: [MySQL, MariaDB, SQL]
tags: [stored procedure, functie, function, delimiter, call, in out parameter, deterministic, show create procedure, mysql, mariadb, routine]
wp: [P2-K1-W3, P2-K1-W2]
related: [sql-views-stored-procedures-triggers, tsql-stored-procedures-functies, sql-triggers-mysql-tsql-postgresql]
status: general
source: MySQL Reference Manual, stored routines (hoofdpagina, niet live gecontroleerd) | https://dev.mysql.com/doc/ | unverified | niet live gecontroleerd
---
## Doel

Een stored procedure of functie bewaart SQL-logica op de server. Een procedure voer je uit met `CALL`; een functie geeft een waarde terug en gebruik je in een query. Dit artikel laat de MySQL/MariaDB-vorm zien. Voor SQL Server staat een apart artikel (T-SQL).

## Wanneer gebruik je dit?

- Je wilt een veelgebruikte handeling op een plek vastleggen.
- Je wilt een applicatie alleen laten werken via procedures in plaats van rechtstreekse tabeltoegang.
- Je moet een bestaande routine lezen of aanpassen.

## DELIMITER in de mysql-client

De client eindigt een opdracht normaal bij `;`. In een procedure staan ook `;` tussen de instructies. Met `DELIMITER` zet je tijdelijk een ander eindteken. Dit is een client-opdracht en geen SQL.

## Een procedure aanmaken en aanroepen

```sql change
DELIMITER //
CREATE PROCEDURE sp_orders_van_klant(IN p_klant_id INT)
BEGIN
  SELECT order_id, besteld_op, totaal
  FROM orders
  WHERE klant_id = p_klant_id
  ORDER BY besteld_op DESC;
END //
DELIMITER ;
```

```sql safe
CALL sp_orders_van_klant(5);
```

## OUT-parameter

```sql change
DELIMITER //
CREATE PROCEDURE sp_aantal_orders(IN p_klant_id INT, OUT p_aantal INT)
BEGIN
  SELECT COUNT(*) INTO p_aantal FROM orders WHERE klant_id = p_klant_id;
END //
DELIMITER ;
```

```sql safe
CALL sp_aantal_orders(5, @aantal);
SELECT @aantal;
```

## Een functie

```sql change
DELIMITER //
CREATE FUNCTION fn_btw(bedrag DECIMAL(10,2)) RETURNS DECIMAL(10,2)
DETERMINISTIC
BEGIN
  RETURN bedrag * 0.21;
END //
DELIMITER ;
```

```sql safe
SELECT order_id, totaal, fn_btw(totaal) AS btw FROM orders;
```

Het btw-percentage is hier een voorbeeld; gebruik in een echte omgeving een tabel of parameter, omdat tarieven wijzigen.

## Routines bekijken en verwijderen

```sql safe
SHOW PROCEDURE STATUS WHERE Db = 'webshop';
SHOW CREATE PROCEDURE sp_orders_van_klant;
SHOW FUNCTION STATUS WHERE Db = 'webshop';
```

```sql danger
DROP PROCEDURE IF EXISTS sp_orders_van_klant;
```

## Veelvoorkomende fouten

- **Syntaxfout op het eerste `;` in de procedure**: `DELIMITER` niet gebruikt in de client.
- **ERROR 1418 (HY000)** bij het maken van een functie als binaire logging aan staat: de functie mist `DETERMINISTIC`, `NO SQL` of `READS SQL DATA`, en de server vereist dat. Geef de juiste eigenschap op.
- **Procedure bestaat al**: gebruik `DROP PROCEDURE IF EXISTS` voor het opnieuw aanmaken, of pas aan met een nieuw script.
- **Geen rechten**: voor het aanmaken en uitvoeren zijn aparte rechten nodig (CREATE ROUTINE en EXECUTE).

## Controle achteraf

Voer de procedure uit met testwaarden en vergelijk het resultaat met de losse query. Controleer met `SHOW PROCEDURE STATUS` dat de procedure in de juiste database staat.

## Waarschuwingen

> [!LET OP] Een functie die in een `SELECT` over veel rijen wordt aangeroepen kan traag zijn. Test met realistische aantallen.

> [!TIP] Bewaar de `CREATE`-scripts in versiebeheer; de server is niet je bron van waarheid.

---
id: tsql-stored-procedures-functies
title: SQL Server (T-SQL) stored procedures en functies
category: applicaties-databases
subcategory: SQL Server
description: Stored procedures en functies in T-SQL maken, aanroepen en beheren, inclusief parameters, OUTPUT, scalar en inline table-valued functions en foutafhandeling.
kind: procedure
platform: Microsoft SQL Server
version: CREATE OR ALTER vereist SQL Server 2016 SP1 of nieuwer
difficulty: gemiddeld
tech: [SQL Server, T-SQL]
tags: [t-sql, stored procedure, exec, usp, function, scalar, table-valued, output parameter, create or alter, set nocount, throw, try catch, sql server]
wp: [P2-K1-W3, P2-K1-W2]
related: [sql-views-stored-procedures-triggers, mysql-stored-procedures-functies, sqlcmd-sql-server-beheer]
status: general
source: Microsoft Learn, T-SQL documentatie (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/sql/ | unverified | niet live gecontroleerd
---
## Doel

Procedures en functies in T-SQL hebben een andere syntax dan in MySQL: parameters beginnen met `@`, er is geen `DELIMITER`, en tools als SSMS en sqlcmd gebruiken `GO` als batchscheiding (geen T-SQL maar een clientopdracht).

## Wanneer gebruik je dit?

- Je beheert een SQL Server-database met bestaande procedures.
- Je wilt logica in de database vastleggen of rechten alleen via procedures verlenen.
- Je moet een foutmelding uit een procedure oplossen.

## Een procedure

```tsql change
CREATE OR ALTER PROCEDURE dbo.usp_OrdersVanKlant
    @KlantId INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT OrderId, BesteldOp, Totaal
    FROM dbo.Orders
    WHERE KlantId = @KlantId
    ORDER BY BesteldOp DESC;
END
GO
```

```tsql safe
EXEC dbo.usp_OrdersVanKlant @KlantId = 5;
```

`SET NOCOUNT ON` onderdrukt de melding "n rows affected" per instructie, wat verkeer scheelt en sommige applicaties stoort.

## OUTPUT-parameter

```tsql change
CREATE OR ALTER PROCEDURE dbo.usp_AantalOrders
    @KlantId INT,
    @Aantal INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT @Aantal = COUNT(*) FROM dbo.Orders WHERE KlantId = @KlantId;
END
GO
```

```tsql safe
DECLARE @n INT;
EXEC dbo.usp_AantalOrders @KlantId = 5, @Aantal = @n OUTPUT;
SELECT @n AS Aantal;
```

## Functies

Een scalar function geeft een waarde terug; een inline table-valued function geeft een tabel terug en gedraagt zich vaak als een view met parameters.

```tsql change
CREATE OR ALTER FUNCTION dbo.fn_Btw (@Bedrag DECIMAL(10,2))
RETURNS DECIMAL(10,2)
AS
BEGIN
    RETURN @Bedrag * 0.21;
END
GO

CREATE OR ALTER FUNCTION dbo.fn_OrdersVanKlant (@KlantId INT)
RETURNS TABLE
AS
RETURN (SELECT OrderId, Totaal FROM dbo.Orders WHERE KlantId = @KlantId);
GO
```

```tsql safe
SELECT OrderId, Totaal, dbo.fn_Btw(Totaal) AS Btw FROM dbo.Orders;
SELECT * FROM dbo.fn_OrdersVanKlant(5);
```

## Foutafhandeling

```tsql change
CREATE OR ALTER PROCEDURE dbo.usp_OrderAnnuleren
    @OrderId INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;
        UPDATE dbo.Orders SET Status = 'Geannuleerd' WHERE OrderId = @OrderId;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH
END
GO
```

`THROW` zonder parameters gooit de oorspronkelijke fout opnieuw op binnen een `CATCH`-blok.

## Bekijken en verwijderen

```tsql safe
SELECT name, create_date, modify_date FROM sys.procedures;
SELECT OBJECT_DEFINITION(OBJECT_ID('dbo.usp_OrdersVanKlant'));
```

```tsql danger
DROP PROCEDURE IF EXISTS dbo.usp_OrdersVanKlant;
```

## Veelvoorkomende fouten

- **"Could not find stored procedure"**: verkeerd schema of verkeerde database; gebruik het schema (`dbo.`) en controleer de huidige database.
- **"Procedure expects parameter ..."**: parameter niet meegegeven; geef de naam mee bij de aanroep.
- **`CREATE OR ALTER` wordt niet herkend**: de SQL Server-versie is te oud; gebruik `ALTER PROCEDURE` of eerst `DROP`.
- **Scalar function is traag over veel rijen**: de functie draait mogelijk per rij; herschrijf als inline table-valued function of in de query zelf.
- **GO in een script voor applicatiecode**: `GO` bestaat alleen in clienttools; je stuurt het niet mee in een database-aanroep.

## Controle achteraf

Voer de procedure uit met testdata en vergelijk met de losse query. Controleer rechten met een testgebruiker (`EXECUTE AS` of een eigen login) dat alleen `EXECUTE` op de procedure nodig is.

## Waarschuwingen

> [!LET OP] Een procedure die data wijzigt hoort in een transactie met foutafhandeling, anders blijft een halve wijziging staan.

---
id: sql-triggers-mysql-tsql-postgresql
title: Triggers in MySQL, SQL Server en PostgreSQL vergeleken
category: applicaties-databases
subcategory: SQL
description: Hoe triggers werken en hoe de syntax verschilt in MySQL/MariaDB, T-SQL (SQL Server) en PostgreSQL, met een auditvoorbeeld per systeem.
kind: reference
platform: MySQL / MariaDB, SQL Server, PostgreSQL
difficulty: gevorderd
tech: [SQL, MySQL, SQL Server, PostgreSQL]
tags: [trigger, before insert, after update, instead of, inserted, deleted, new, old, plpgsql, audit, for each row, execute function, show triggers]
wp: [P2-K1-W3]
related: [sql-views-stored-procedures-triggers, mysql-stored-procedures-functies, tsql-stored-procedures-functies]
status: general
source: PostgreSQL documentatie (hoofdpagina, niet live gecontroleerd) | https://www.postgresql.org/docs/ | unverified | niet live gecontroleerd
---
## Doel

Een trigger voert automatisch code uit bij een INSERT, UPDATE of DELETE. Typische toepassingen zijn auditlogging en afgeleide waarden. De syntax verschilt sterk per systeem, en triggers zijn onzichtbare logica: houd ze beperkt en gedocumenteerd.

## Wanneer gebruik je dit?

- Je moet wijzigingen automatisch vastleggen in een auditlog.
- Je analyseert een bestaande database waar "zomaar" data verandert.
- Je moet een trigger porteren naar een ander databasesysteem.

## Verschillen in een tabel

| Onderwerp | MySQL/MariaDB | SQL Server | PostgreSQL |
|---|---|---|---|
| Per rij of per statement | Per rij (`FOR EACH ROW`) | Per statement | Per rij of per statement |
| Oude en nieuwe waarden | `OLD.kolom`, `NEW.kolom` | Pseudo-tabellen `deleted` en `inserted` | `OLD` en `NEW` in de triggerfunctie |
| Code zit in | De trigger zelf | De trigger zelf | Een aparte triggerfunctie |
| Voor/na | `BEFORE` en `AFTER` | `AFTER` en `INSTEAD OF` | `BEFORE`, `AFTER` en `INSTEAD OF` (op views) |

## MySQL/MariaDB

```sql change
CREATE TRIGGER trg_orders_ai
AFTER INSERT ON orders
FOR EACH ROW
INSERT INTO auditlog (tabel, rij_id, actie, tijdstip)
VALUES ('orders', NEW.order_id, 'INSERT', NOW());
```

```sql safe
SHOW TRIGGERS;
```

## SQL Server (T-SQL)

Een trigger draait per statement en kan meerdere rijen tegelijk krijgen. Schrijf daarom setgebaseerd, niet voor een enkele rij.

```tsql change
CREATE OR ALTER TRIGGER dbo.trg_Orders_AI
ON dbo.Orders
AFTER INSERT
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO dbo.AuditLog (Tabel, RijId, Actie, Tijdstip)
    SELECT 'Orders', i.OrderId, 'INSERT', SYSDATETIME()
    FROM inserted AS i;
END
GO
```

## PostgreSQL

```sql change
CREATE FUNCTION fn_orders_audit() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO auditlog (tabel, rij_id, actie, tijdstip)
  VALUES ('orders', NEW.order_id, 'INSERT', now());
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_orders_ai
AFTER INSERT ON orders
FOR EACH ROW EXECUTE FUNCTION fn_orders_audit();
```

> [!VERIFIEER] `EXECUTE FUNCTION` geldt voor nieuwere PostgreSQL-versies; oudere versies gebruiken `EXECUTE PROCEDURE`. Controleer de syntax voor jouw versie.

## Triggers verwijderen

```sql danger
DROP TRIGGER trg_orders_ai;
```

In SQL Server gebruik je `DROP TRIGGER dbo.trg_Orders_AI;`, in PostgreSQL `DROP TRIGGER trg_orders_ai ON orders;`.

## Veelvoorkomende fouten

- **T-SQL trigger gaat uit van een rij**: bij een UPDATE van duizend rijen krijgt de trigger duizend rijen in `inserted`; schrijf een set-query.
- **Recursie of ketting**: een trigger die zelf de tabel wijzigt kan nieuwe triggers starten; plan de volgorde.
- **Prestatieverlies**: een trigger op een grote bulkimport maakt die traag; test de impact.
- **Verwarring bij foutzoeken**: wijzigingen die "niet in de code staan" komen uit een trigger. Controleer de triggers van een tabel bij onverwacht gedrag.

## Controle achteraf

Voer een INSERT uit op een testsysteem en controleer dat de auditregel verschijnt. Test ook een bulk-INSERT van meerdere rijen.

## Waarschuwingen

> [!LET OP] Een fout in een trigger laat de oorspronkelijke wijziging mislukken. Test grondig voor productie.

---
id: sql-window-functions-row-number-per-dbms
title: Window functions en ROW_NUMBER per DBMS: top-N per groep en ontdubbelen
category: applicaties-databases
subcategory: SQL
description: Praktische recepten met ROW_NUMBER, RANK, LAG en lopende totalen in MySQL, PostgreSQL, SQL Server en SQLite, inclusief ontdubbelen en top-N per groep.
kind: reference
platform: MySQL 8 / MariaDB, PostgreSQL, SQL Server, SQLite
version: Window functions vereisen MySQL 8.0, MariaDB 10.2, SQLite 3.25 of nieuwer; PostgreSQL en SQL Server ondersteunen ze al langer
difficulty: gevorderd
tech: [SQL]
tags: [window function, row_number, rank, dense_rank, lag, lead, partition by, over, top n per groep, ontdubbelen, dedupe, lopend totaal, cte]
wp: [P2-K1-W3]
related: [sql-subqueries-cte-window-functions, sql-join-group-by-having, sql-select-basis]
status: general
source: PostgreSQL documentatie, window functions (hoofdpagina, niet live gecontroleerd) | https://www.postgresql.org/docs/ | unverified | niet live gecontroleerd
---
## Doel

Een window function rekent over een set rijen zonder die samen te voegen zoals `GROUP BY` doet. Met `ROW_NUMBER()` nummer je rijen binnen een groep. Zo haal je bijvoorbeeld de nieuwste order per klant op of verwijder je dubbele records. Het grootste deel van de syntax is gelijk in alle systemen; de verschillen zitten in `LIMIT` tegenover `TOP`, in het verwijderen via een CTE en in versie-eisen.

> [!VERIFIEER] Controleer de ondersteunde versies voor jouw systeem; oude MySQL- en SQLite-versies kennen geen window functions.

## Wanneer gebruik je dit?

- Je wilt per klant de laatste order, of de top 3 producten per categorie.
- Je moet dubbele regels (zelfde e-mailadres) vinden of verwijderen.
- Je wilt een lopend totaal of het verschil met de vorige rij.

## Nieuwste order per klant (alle systemen)

```sql safe
SELECT klant_id, order_id, besteld_op, totaal
FROM (
  SELECT klant_id, order_id, besteld_op, totaal,
         ROW_NUMBER() OVER (PARTITION BY klant_id ORDER BY besteld_op DESC) AS rn
  FROM orders
) AS t
WHERE rn = 1;
```

`PARTITION BY` maakt een aparte groep per klant, `ORDER BY` bepaalt de nummering binnen die groep. Je kunt `rn` niet in dezelfde `SELECT` filteren: een window function mag niet in `WHERE`, daarom de subquery (of een CTE).

## Hetzelfde met een CTE

```sql safe
WITH genummerd AS (
  SELECT klant_id, order_id, totaal,
         ROW_NUMBER() OVER (PARTITION BY klant_id ORDER BY besteld_op DESC) AS rn
  FROM orders
)
SELECT * FROM genummerd WHERE rn <= 3;
```

Dit geeft de drie nieuwste orders per klant.

## ROW_NUMBER, RANK en DENSE_RANK

| Functie | Bij gelijke waarden |
|---|---|
| `ROW_NUMBER()` | Geeft toch een unieke volgorde (1, 2, 3) |
| `RANK()` | Gelijke waarden krijgen hetzelfde nummer, daarna een gat (1, 1, 3) |
| `DENSE_RANK()` | Gelijke waarden hetzelfde nummer, geen gat (1, 1, 2) |

## Lopend totaal en vorige rij

```sql safe
SELECT besteld_op, totaal,
       SUM(totaal) OVER (ORDER BY besteld_op) AS lopend_totaal,
       LAG(totaal) OVER (ORDER BY besteld_op) AS vorige
FROM orders;
```

`LAG` geeft de waarde van de vorige rij, `LEAD` die van de volgende. De eerste rij krijgt bij `LAG` een `NULL`.

## Dubbele records verwijderen: verschil per systeem

Bepaal eerst welke rijen de duplicaten zijn.

```sql safe
SELECT id, email,
       ROW_NUMBER() OVER (PARTITION BY email ORDER BY id) AS rn
FROM klanten;
```

SQL Server laat je rechtstreeks via een CTE verwijderen:

```tsql danger
WITH d AS (
  SELECT ROW_NUMBER() OVER (PARTITION BY email ORDER BY id) AS rn
  FROM dbo.Klanten
)
DELETE FROM d WHERE rn > 1;
```

PostgreSQL (en vergelijkbaar in andere systemen) gebruikt een subquery op de sleutel:

```sql danger
DELETE FROM klanten
WHERE id IN (
  SELECT id FROM (
    SELECT id, ROW_NUMBER() OVER (PARTITION BY email ORDER BY id) AS rn
    FROM klanten
  ) AS t
  WHERE rn > 1
);
```

> [!VERIFIEER] In MySQL gelden beperkingen bij een DELETE die dezelfde tabel in een subquery leest. Test dit op een kopie en lees de handleiding voor jouw versie voordat je het op echte data draait.

## Top-N zonder window function

| Systeem | Eerste 10 rijen |
|---|---|
| MySQL, MariaDB, PostgreSQL, SQLite | `SELECT ... ORDER BY x LIMIT 10` |
| SQL Server | `SELECT TOP 10 ... ORDER BY x` of `OFFSET 0 ROWS FETCH NEXT 10 ROWS ONLY` |
| Standaard SQL | `FETCH FIRST 10 ROWS ONLY` (niet overal ondersteund) |

## Veelvoorkomende fouten

- **Window function in WHERE**: niet toegestaan; gebruik een subquery of CTE.
- **ORDER BY ontbreekt in OVER**: de volgorde van `ROW_NUMBER` is dan willekeurig en niet reproduceerbaar.
- **Per ongeluk alle duplicaten verwijderd**: `rn > 1` laat per groep de rij met nummer 1 staan; controleer met de `SELECT` hierboven.
- **Fout "syntax error near OVER"**: oude serverversie zonder window functions.

## Controle achteraf

Tel de rijen voor en na een ontdubbeling, en controleer met `SELECT email, COUNT(*) FROM klanten GROUP BY email HAVING COUNT(*) > 1;` dat er geen duplicaten meer zijn.

## Waarschuwingen

> [!WAARSCHUWING] Een DELETE op basis van `ROW_NUMBER` is niet terug te draaien zonder back-up. Maak een back-up, draai de bijbehorende `SELECT` eerst, en gebruik een transactie waar mogelijk.

---
id: sql-datatypes-vergelijking-dbms
title: Datatypes vergeleken: MySQL, PostgreSQL, SQL Server en SQLite
category: applicaties-databases
subcategory: SQL
description: Overzicht van gelijkwaardige datatypes (getallen, tekst, datum, boolean, uuid, auto-nummering) per DBMS, voor het ontwerpen en migreren van schema's.
kind: reference
platform: MySQL / MariaDB, PostgreSQL, SQL Server, SQLite
difficulty: gemiddeld
tech: [SQL]
tags: [datatypes, int, bigint, varchar, nvarchar, text, decimal, numeric, datetime2, timestamp, timestamptz, boolean, bit, uuid, uniqueidentifier, auto_increment, identity, serial, migratie, schema]
wp: [P2-K1-W3, P2-K1-W1]
related: [sql-create-alter-drop, database-normalisatie, sql-null-gedrag-per-dbms]
status: general
source: Documentatie van de systemen (hoofdpagina's, niet live gecontroleerd) | https://dev.mysql.com/doc/ | unverified | niet live gecontroleerd
---
## Doel

Bij het ontwerpen of migreren van een schema is de keuze van datatypes belangrijk, en de namen verschillen per systeem. Dit is een vergelijkend overzicht. Voor precieze grenzen en nieuwste typen raadpleeg je de documentatie van je versie.

## Wanneer gebruik je dit?

- Je moet een tabel van het ene systeem naar het andere overzetten.
- Je kiest een type voor geld, tijd, tekst of unieke id.
- Een import geeft afgekapte of verkeerd geinterpreteerde waarden.

## Overzicht

| Doel | MySQL / MariaDB | PostgreSQL | SQL Server | SQLite |
|---|---|---|---|---|
| Geheel getal | `INT`, `BIGINT`, `SMALLINT`, `TINYINT` | `INTEGER`, `BIGINT`, `SMALLINT` | `INT`, `BIGINT`, `SMALLINT`, `TINYINT` | `INTEGER` |
| Exact decimaal | `DECIMAL(p,s)` | `NUMERIC(p,s)` | `DECIMAL(p,s)` | `NUMERIC` (zacht getypeerd) |
| Tekst met limiet | `VARCHAR(n)` | `VARCHAR(n)` | `VARCHAR(n)`, `NVARCHAR(n)` voor Unicode | `TEXT` |
| Lange tekst | `TEXT` | `TEXT` | `VARCHAR(MAX)`, `NVARCHAR(MAX)` | `TEXT` |
| Waar/onwaar | `BOOLEAN` (alias voor `TINYINT(1)`) | `BOOLEAN` | `BIT` | geen eigen type; vaak 0 en 1 |
| Datum | `DATE` | `DATE` | `DATE` | tekst, getal of ISO-tekst |
| Datum en tijd | `DATETIME`, `TIMESTAMP` | `TIMESTAMP`, `TIMESTAMPTZ` | `DATETIME2`, `DATETIMEOFFSET` | tekst in ISO-formaat |
| Unieke id | `CHAR(36)` of `BINARY(16)` | `UUID` | `UNIQUEIDENTIFIER` | tekst |
| Automatisch nummer | `AUTO_INCREMENT` | `GENERATED ... AS IDENTITY` (of ouder `SERIAL`) | `IDENTITY(1,1)` | `INTEGER PRIMARY KEY` |
| Binair | `BLOB`, `VARBINARY` | `BYTEA` | `VARBINARY(MAX)` | `BLOB` |
| JSON | `JSON` | `JSON`, `JSONB` | tekstkolom met JSON-functies | tekst met JSON-functies |

> [!VERIFIEER] Nieuwe versies voegen typen toe (zo heeft SQL Server in recente versies een eigen JSON-type). Controleer de documentatie voor jouw versie.

## Voorbeeld: dezelfde tabel in drie systemen

```sql change
-- MySQL / MariaDB
CREATE TABLE klanten (
  id INT AUTO_INCREMENT PRIMARY KEY,
  naam VARCHAR(100) NOT NULL,
  actief BOOLEAN NOT NULL DEFAULT TRUE,
  aangemaakt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

```sql change
-- PostgreSQL
CREATE TABLE klanten (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  naam VARCHAR(100) NOT NULL,
  actief BOOLEAN NOT NULL DEFAULT TRUE,
  aangemaakt TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

```tsql change
-- SQL Server
CREATE TABLE dbo.Klanten (
  Id INT IDENTITY(1,1) PRIMARY KEY,
  Naam NVARCHAR(100) NOT NULL,
  Actief BIT NOT NULL DEFAULT 1,
  Aangemaakt DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);
```

## Keuzes met gevolgen

- **Geld**: gebruik `DECIMAL`/`NUMERIC`, geen `FLOAT`; drijvende komma geeft afrondingsfouten.
- **Tekst met speciale tekens**: in MySQL gebruik je de tekenset `utf8mb4`; in SQL Server `NVARCHAR` voor Unicode.
- **Tijdzones**: bewaar tijdstippen in PostgreSQL als `TIMESTAMPTZ` of in UTC; in SQL Server kan `DATETIMEOFFSET` een offset bewaren. Leg de afspraak vast.
- **Datumtype in SQL Server**: kies `DATETIME2` voor nieuwe tabellen in plaats van het oudere `DATETIME`.

## Veelvoorkomende fouten

- **Waarde afgekapt of "Data too long"**: kolom te klein; in MySQL kan dit afhankelijk van de SQL-mode stil afkappen.
- **Vreemde tekens (?)**: verkeerde tekenset of `VARCHAR` waar `NVARCHAR` nodig is.
- **Afrondingsverschillen in bedragen**: `FLOAT` gebruikt voor geld.
- **Boolean werkt niet bij migratie**: SQL Server `BIT` en MySQL `TINYINT(1)` hebben geen echte `TRUE/FALSE`-vergelijking zoals PostgreSQL; controleer de waarden bij een import.

## Controle achteraf

Vergelijk na een migratie rijaantallen, minimum en maximum van getal- en datumkolommen, en controleer steekproefsgewijs tekst met speciale tekens.

## Waarschuwingen

> [!TIP] Leg in je ontwerpdocument per kolom het logische type en de reden vast, zodat een latere migratie niet hoeft te raden.

---
id: sql-null-gedrag-per-dbms
title: NULL in SQL: gedrag, valkuilen en verschillen per DBMS
category: applicaties-databases
subcategory: SQL
description: Hoe NULL zich gedraagt bij vergelijken, aggregeren, tekst plakken, sorteren en unieke waarden, en welke functies je per DBMS gebruikt (COALESCE, ISNULL, IFNULL).
kind: reference
platform: MySQL / MariaDB, PostgreSQL, SQL Server, SQLite
difficulty: gemiddeld
tech: [SQL]
tags: [null, is null, coalesce, isnull, ifnull, nullif, not in, three-valued logic, count, aggregatie, concat, sorteren, unique, drie-waardige logica]
wp: [P2-K1-W3]
related: [sql-select-basis, sql-join-group-by-having, sql-datatypes-vergelijking-dbms]
status: general
source: PostgreSQL documentatie (hoofdpagina, niet live gecontroleerd) | https://www.postgresql.org/docs/ | unverified | niet live gecontroleerd
---
## Doel

`NULL` betekent "onbekend of niet aanwezig" en is geen waarde zoals 0 of een lege tekst. Daardoor gedraagt het zich anders dan je verwacht, en niet overal hetzelfde. Dit artikel somt de valkuilen op.

## Wanneer gebruik je dit?

- Een query geeft minder rijen dan verwacht.
- Een `NOT IN` geeft ineens geen resultaten.
- Samengestelde tekst (voornaam + achternaam) is leeg.
- Je migreert tussen systemen en sortering of unieke index gedraagt zich anders.

## Vergelijken

`NULL = NULL` is niet waar maar onbekend. Gebruik `IS NULL` en `IS NOT NULL`.

```sql safe
SELECT * FROM klanten WHERE telefoon IS NULL;
SELECT * FROM klanten WHERE telefoon = NULL;
```

De tweede query geeft nooit rijen terug. Een voorwaarde met een onbekend resultaat telt niet als waar.

## Aggregeren

- `COUNT(*)` telt alle rijen, `COUNT(kolom)` slaat `NULL`-waarden over.
- `SUM`, `AVG`, `MIN` en `MAX` negeren `NULL`. Het gemiddelde van 10, 20 en `NULL` is 15, niet 10.
- Een `SUM` over alleen `NULL`-waarden geeft `NULL`, geen 0.

## NOT IN met NULL

```sql safe
SELECT * FROM klanten
WHERE id NOT IN (SELECT klant_id FROM orders);
```

Staat er een `NULL` in `orders.klant_id`, dan geeft `NOT IN` geen enkele rij. Gebruik `NOT EXISTS` of filter de `NULL` weg:

```sql safe
SELECT k.* FROM klanten AS k
WHERE NOT EXISTS (SELECT 1 FROM orders AS o WHERE o.klant_id = k.id);
```

## Waarde vervangen

| Systeem | Functie |
|---|---|
| Alle genoemde systemen | `COALESCE(a, b, c)` geeft de eerste niet-NULL waarde |
| SQL Server | `ISNULL(a, b)` met twee argumenten |
| MySQL / MariaDB | `IFNULL(a, b)` |
| SQLite | `IFNULL(a, b)` of `COALESCE` |
| Alle | `NULLIF(a, b)` geeft `NULL` als a gelijk is aan b (handig tegen delen door 0) |

```sql safe
SELECT naam, COALESCE(telefoon, 'onbekend') AS telefoon FROM klanten;
SELECT totaal / NULLIF(aantal, 0) AS per_stuk FROM orders;
```

Gebruik bij voorkeur `COALESCE`; het is standaard SQL en werkt overal.

## Tekst plakken met NULL

| Systeem | Gedrag |
|---|---|
| MySQL `CONCAT(a, b)` | Geeft `NULL` als een argument `NULL` is; `CONCAT_WS` slaat `NULL` over |
| PostgreSQL `a \|\| b` | Geeft `NULL` als een kant `NULL` is; `concat(a, b)` behandelt `NULL` als leeg |
| SQL Server `a + b` | Geeft standaard `NULL`; `CONCAT(a, b)` behandelt `NULL` als lege tekst |

## Sorteren en unieke waarden

- **Sorteren**: in MySQL en SQL Server komen `NULL`-waarden bij oplopend sorteren eerst; in PostgreSQL komen ze standaard laatst (`NULLS FIRST` en `NULLS LAST` zijn instelbaar in PostgreSQL).
- **Unieke index**: PostgreSQL en MySQL staan meerdere `NULL`-waarden toe in een unieke kolom; een gewone unieke index in SQL Server staat er maar een toe.

> [!VERIFIEER] Controleer gedrag bij sorteren en unieke indexen voor jouw versie en instellingen met een test op een lege tabel voor je erop bouwt.

## Veelvoorkomende fouten

- **`WHERE kolom <> 'x'` mist rijen met NULL**: rijen met `NULL` voldoen niet aan de voorwaarde. Voeg `OR kolom IS NULL` toe als je ze wilt.
- **`COUNT(kolom)` tegenover `COUNT(*)` gelijk verondersteld**: verschil bij `NULL`.
- **Lege tekst en NULL verward**: bij `''` en `NULL` kloppen vergelijkingen niet met elkaar (Oracle behandelt ze overigens als gelijk; andere systemen niet).

## Controle achteraf

Test een query met een rij waarin de relevante kolommen `NULL` zijn. Controleer dat het resultaat klopt met wat de gebruiker verwacht.

## Waarschuwingen

> [!TIP] Maak kolommen `NOT NULL` met een `DEFAULT` waar "onbekend" geen zinvolle waarde is. Dat voorkomt een hele klasse fouten.

---
id: sql-string-datumfuncties-per-dbms
title: String- en datumfuncties per DBMS vergeleken
category: applicaties-databases
subcategory: SQL
description: Vergelijking van veelgebruikte tekst- en datumfuncties in MySQL, PostgreSQL, SQL Server en SQLite: huidige tijd, optellen, verschil, opmaak, lengte, zoeken en samenvoegen.
kind: reference
platform: MySQL / MariaDB, PostgreSQL, SQL Server, SQLite
difficulty: gemiddeld
tech: [SQL]
tags: [datumfuncties, stringfuncties, now, getdate, dateadd, datediff, date_format, to_char, format, convert, substring, charindex, string_agg, group_concat, length, len, left, right, trim]
wp: [P2-K1-W3]
related: [sql-select-basis, sql-null-gedrag-per-dbms, sql-datatypes-vergelijking-dbms]
status: general
source: Documentatie van de systemen (hoofdpagina's, niet live gecontroleerd) | https://dev.mysql.com/doc/ | unverified | niet live gecontroleerd
---
## Doel

Tekst- en datumfuncties verschillen sterk per systeem. Dit overzicht laat per taak de veelgebruikte variant zien, zodat je queries tussen systemen kunt vertalen.

## Wanneer gebruik je dit?

- Je vertaalt een query van MySQL naar SQL Server of PostgreSQL.
- Je zoekt de goede functie voor "huidige datum", "7 dagen later" of "tekst opmaken".

## Datum en tijd

| Taak | MySQL / MariaDB | PostgreSQL | SQL Server | SQLite |
|---|---|---|---|---|
| Nu | `NOW()` | `now()` | `GETDATE()` of `SYSDATETIME()` | `datetime('now')` |
| Alleen de datum van nu | `CURDATE()` | `CURRENT_DATE` | `CAST(GETDATE() AS DATE)` | `date('now')` |
| 7 dagen erbij | `DATE_ADD(d, INTERVAL 7 DAY)` | `d + INTERVAL '7 days'` | `DATEADD(day, 7, d)` | `date(d, '+7 days')` |
| Verschil in dagen | `DATEDIFF(a, b)` | `a - b` bij datums | `DATEDIFF(day, b, a)` | `julianday(a) - julianday(b)` |
| Opmaken | `DATE_FORMAT(d, '%Y-%m-%d')` | `to_char(d, 'YYYY-MM-DD')` | `FORMAT(d, 'yyyy-MM-dd')` of `CONVERT(varchar(10), d, 23)` | `strftime('%Y-%m-%d', d)` |
| Jaar uit datum | `YEAR(d)` | `EXTRACT(YEAR FROM d)` | `YEAR(d)` | `strftime('%Y', d)` |

Let op de volgorde bij `DATEDIFF`: in MySQL staat de latere datum eerst, in SQL Server geef je de eenheid, dan de begin- en dan de einddatum.

## Tekst

| Taak | MySQL / MariaDB | PostgreSQL | SQL Server | SQLite |
|---|---|---|---|---|
| Lengte | `CHAR_LENGTH(s)` (`LENGTH` telt bytes) | `length(s)` | `LEN(s)` (negeert spaties aan het eind) | `length(s)` |
| Deel van tekst | `SUBSTRING(s, 1, 3)` | `substring(s, 1, 3)` | `SUBSTRING(s, 1, 3)` | `substr(s, 1, 3)` |
| Positie zoeken | `LOCATE('x', s)` of `INSTR(s, 'x')` | `position('x' in s)` of `strpos(s, 'x')` | `CHARINDEX('x', s)` | `instr(s, 'x')` |
| Links of rechts | `LEFT(s, n)`, `RIGHT(s, n)` | `left(s, n)`, `right(s, n)` | `LEFT(s, n)`, `RIGHT(s, n)` | `substr(s, 1, n)` |
| Samenvoegen | `CONCAT(a, b)` | `a \|\| b` of `concat(a, b)` | `CONCAT(a, b)` of `a + b` | `a \|\| b` |
| Trim | `TRIM(s)` | `trim(s)` | `TRIM(s)` (nieuwere versies) of `LTRIM(RTRIM(s))` | `trim(s)` |
| Vervangen | `REPLACE(s, 'a', 'b')` | `replace(s, 'a', 'b')` | `REPLACE(s, 'a', 'b')` | `replace(s, 'a', 'b')` |
| Waarden aan elkaar plakken per groep | `GROUP_CONCAT(x)` | `string_agg(x, ',')` | `STRING_AGG(x, ',')` | `group_concat(x)` |

> [!VERIFIEER] `TRIM` en `STRING_AGG` in SQL Server vereisen nieuwere versies (2017 of later). Controleer voor oudere servers.

## Voorbeeld: orders van de laatste 7 dagen

```sql safe
-- MySQL / MariaDB
SELECT * FROM orders WHERE besteld_op >= NOW() - INTERVAL 7 DAY;
```

```sql safe
-- PostgreSQL
SELECT * FROM orders WHERE besteld_op >= now() - INTERVAL '7 days';
```

```tsql safe
-- SQL Server
SELECT * FROM dbo.Orders WHERE BesteldOp >= DATEADD(day, -7, SYSDATETIME());
```

## Veelvoorkomende fouten

- **Datumnotatie van tekst**: vergelijk datums als echte datumtypes, niet als tekst in een eigen notatie. Gebruik het ISO-formaat `YYYY-MM-DD`.
- **`LEN` telt spaties niet**: in SQL Server geeft `LEN('ab  ')` twee.
- **`FORMAT` is traag in SQL Server** op grote sets; gebruik `CONVERT` met een stijlcode voor bulkwerk.
- **MySQL `LENGTH` telt bytes**: bij tekens als e met accent is het resultaat groter dan het aantal tekens.
- **Tijdzone**: `NOW()` en `GETDATE()` geven de servertijd, niet automatisch de tijd van de gebruiker.

## Controle achteraf

Test de vertaalde query op een kleine set met bekende waarden, met aandacht voor randdatums (eind van de maand, schrikkeldag).

## Waarschuwingen

> [!TIP] Filter op datums met een bereik (`>= begin AND < einde`) in plaats van een functie op de kolom (`YEAR(kolom) = 2026`); dat kan een index gebruiken.

---
id: sql-server-recovery-models-backupstrategie
title: SQL Server recovery models en back-upstrategie (full, differential, log)
category: applicaties-databases
subcategory: SQL Server
description: Het verschil tussen SIMPLE, FULL en BULK_LOGGED recovery, de back-ups full, differential en log, en een voorbeeldstrategie met controle en restore-test.
kind: procedure
platform: Microsoft SQL Server
version: Opties zoals back-upcompressie hangen af van versie en uitgave
difficulty: gevorderd
tech: [SQL Server, T-SQL]
tags: [recovery model, simple, full, bulk-logged, backup database, backup log, differential, restore verifyonly, msdb backupset, rpo, rto, point-in-time, back-upstrategie]
wp: [P2-K1-W3, B1-K2-W2]
related: [sql-server-transactielog-backup-pitr, sqlcmd-sql-server-beheer, sql-backup-restore, sql-server-agent-jobs-foutdiagnose]
status: general
source: Microsoft Learn, SQL Server back-up en herstel (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/sql/ | unverified | niet live gecontroleerd
---
## Doel

Het recovery model bepaalt hoe de transactielog werkt en dus hoe ver je kunt terugzetten. Samen met de back-upsoorten vormt het je back-upstrategie. Dit artikel legt de keuzes uit en geeft een voorbeeld. Voor herstel naar een tijdstip en logketens, zie het artikel over transactielogback-ups.

## Wanneer gebruik je dit?

- Je stelt back-ups in voor een nieuwe database.
- De transactielog groeit onverklaarbaar.
- Je moet bepalen hoeveel data je mag verliezen (RPO) en hoe snel je terug moet zijn (RTO).

## De drie recovery models

| Model | Gedrag | Terugzetten |
|---|---|---|
| `SIMPLE` | Log wordt automatisch hergebruikt; geen logback-ups | Alleen naar het moment van een full of differential back-up |
| `FULL` | Log blijft bewaard tot een logback-up | Naar elk tijdstip (point-in-time) met logback-ups |
| `BULK_LOGGED` | Zoals FULL, maar bulkoperaties worden minimaal gelogd | Beperkt point-in-time rond bulkoperaties |

## Recovery model bekijken en wijzigen

```tsql safe
SELECT name, recovery_model_desc, state_desc FROM sys.databases;
```

```tsql change admin
ALTER DATABASE [Webshop] SET RECOVERY FULL;
```

Neem na de overschakeling naar `FULL` direct een volledige back-up. Pas daarna begint de logketen en werken logback-ups.

## Back-upsoorten

```tsql change admin
BACKUP DATABASE [Webshop]
TO DISK = N'D:\Backup\Webshop_full.bak'
WITH CHECKSUM, INIT;
```

```tsql change admin
BACKUP DATABASE [Webshop]
TO DISK = N'D:\Backup\Webshop_diff.bak'
WITH DIFFERENTIAL, CHECKSUM, INIT;
```

```tsql change admin
BACKUP LOG [Webshop]
TO DISK = N'D:\Backup\Webshop_log.trn'
WITH CHECKSUM;
```

- **Full**: alles. Basis voor alle andere.
- **Differential**: alle wijzigingen sinds de laatste full. Kleiner en sneller dan een full.
- **Log**: de transacties sinds de vorige logback-up. Maakt het hergebruik van de log mogelijk en geeft point-in-time herstel.

Back-upcompressie met `WITH COMPRESSION` is niet in elke uitgave beschikbaar.

> [!VERIFIEER] Controleer welke back-upopties jouw uitgave en versie ondersteunt.

## Voorbeeld van een strategie

| Wanneer | Wat |
|---|---|
| Zondag nacht | Full |
| Elke nacht (ma-za) | Differential |
| Elke 15 minuten | Log |

Het logrhythm bepaalt de maximale gegevensverlies (RPO): elke 15 minuten betekent maximaal ongeveer 15 minuten verlies. De RTO hangt af van de hoeveelheid back-ups die je moet terugzetten: full, de laatste differential en alle logs erna.

## Controleren of back-ups draaien

```tsql safe
SELECT database_name, type, MAX(backup_finish_date) AS laatste
FROM msdb.dbo.backupset
GROUP BY database_name, type
ORDER BY database_name, type;
```

De kolom `type` staat voor het soort back-up (bijvoorbeeld `D` voor database, `I` voor differential en `L` voor log).

```tsql safe
RESTORE VERIFYONLY FROM DISK = N'D:\Backup\Webshop_full.bak' WITH CHECKSUM;
```

`RESTORE VERIFYONLY` controleert dat het bestand leesbaar is, maar bewijst niet dat de database consistent is. Een echte restore-test blijft nodig.

## Veelvoorkomende fouten

- **Logbestand groeit zonder einde**: `FULL` zonder logback-ups. Plan logback-ups of kies `SIMPLE` als point-in-time niet nodig is.
- **BACKUP LOG geeft een foutmelding dat er geen volledige back-up is**: de logketen is nog niet gestart; maak eerst een full.
- **Back-up op dezelfde schijf als de data**: valt de schijf uit, dan zijn beide weg. Bewaar back-ups elders.
- **Differential zonder basis**: de differentiele back-up hoort bij een specifieke full; bewaar de keten bij elkaar.
- **Niemand heeft ooit teruggezet**: een back-up is pas goed als een restore-test slaagt.

## Controle achteraf

Zet een back-up periodiek terug op een testserver, draai `DBCC CHECKDB` op de herstelde database en controleer de data.

## Waarschuwingen

> [!WAARSCHUWING] Het overschakelen van `FULL` naar `SIMPLE` breekt de logketen en je verliest point-in-time herstel tot een nieuwe full is gemaakt in `FULL`.

> [!LET OP] Back-ups bevatten alle gegevens. Versleutel of beveilig de opslaglocatie en beheer wie erbij kan.

---
id: sql-server-alter-database-opties
title: SQL Server ALTER DATABASE: vaak gebruikte opties
category: applicaties-databases
subcategory: SQL Server
description: De belangrijkste ALTER DATABASE-opdrachten: single-user, offline, hernoemen, recovery model, bestandsgrootte en compatibiliteit, met controle via sys.databases.
kind: command
platform: Microsoft SQL Server
difficulty: gevorderd
tech: [SQL Server, T-SQL]
tags: [alter database, single_user, multi_user, offline, online, rollback immediate, modify name, modify file, filegrowth, compatibility_level, page_verify, read_only, sys.databases, auto_shrink]
wp: [P2-K1-W3, B1-K3-W2]
related: [sqlcmd-sql-server-beheer, sql-server-dbcc-checkdb-integriteitscontrole, sql-server-recovery-models-backupstrategie]
status: unverified
source: Microsoft Learn, ALTER DATABASE (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/sql/ | unverified | niet live gecontroleerd
---
## Doel

`ALTER DATABASE` wijzigt instellingen van een database. Sommige opdrachten verbreken verbindingen of maken de database onbereikbaar. Dit artikel noemt de meest gebruikte opties en de risico's.

> [!VERIFIEER] Syntax en beschikbare opties verschillen per versie en per product (SQL Server, Azure SQL). Controleer de documentatie van jouw versie voor je wijzigt.

## Wanneer gebruik je dit?

- Je moet een database hernoemen, offline halen of in single-user zetten voor onderhoud.
- Het logbestand moet groter of de groeistap aangepast.
- Je wilt het recovery model of compatibiliteitsniveau wijzigen.

## Huidige instellingen bekijken

```tsql safe
SELECT name, state_desc, user_access_desc, recovery_model_desc,
       compatibility_level, page_verify_option_desc, is_read_only
FROM sys.databases;
```

```tsql safe
SELECT DB_NAME(database_id) AS db, name AS bestand, type_desc, size * 8 / 1024 AS grootte_mb, physical_name
FROM sys.master_files;
```

`size` staat in pagina's van 8 KB, vandaar de omrekening.

## Single-user en terug

```tsql danger admin
ALTER DATABASE [Webshop] SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
-- onderhoud hier
ALTER DATABASE [Webshop] SET MULTI_USER;
```

`WITH ROLLBACK IMMEDIATE` verbreekt alle andere verbindingen direct en draait hun openstaande transacties terug. Gebruik het alleen in een onderhoudsvenster.

## Offline en online

```tsql danger admin
ALTER DATABASE [Webshop] SET OFFLINE WITH ROLLBACK IMMEDIATE;
ALTER DATABASE [Webshop] SET ONLINE;
```

## Alleen-lezen

```tsql change admin
ALTER DATABASE [Archief2022] SET READ_ONLY;
```

## Hernoemen

```tsql change admin
ALTER DATABASE [Webshop] MODIFY NAME = [Webshop_oud];
```

Applicaties en back-upjobs die de oude naam gebruiken falen daarna. Het hernoemen wijzigt de bestandsnamen op schijf niet.

## Bestandsgrootte en groei

```tsql change admin
ALTER DATABASE [Webshop]
MODIFY FILE (NAME = N'Webshop_log', SIZE = 8192MB, FILEGROWTH = 512MB);
```

`NAME` is de logische bestandsnaam uit `sys.master_files`. Stel een vaste groeistap in (liever dan een percentage) en maak bestanden vooraf groot genoeg, zodat er niet voortdurend automatisch gegroeid wordt.

## Overige instellingen

```tsql change admin
ALTER DATABASE [Webshop] SET RECOVERY FULL;
ALTER DATABASE [Webshop] SET PAGE_VERIFY CHECKSUM;
ALTER DATABASE [Webshop] SET AUTO_SHRINK OFF;
ALTER DATABASE [Webshop] SET COMPATIBILITY_LEVEL = 150;
```

Het compatibiliteitsniveau bepaalt gedrag van de queryverwerking. Wijzig het alleen na testen met de applicatie, en kies een niveau dat voor jouw versie bestaat.

## Veelvoorkomende fouten

- **"Database is in use" of "cannot be exclusively locked"**: er zijn nog verbindingen; gebruik `ROLLBACK IMMEDIATE` bewust of sluit de applicatie eerst.
- **De database blijft in `SINGLE_USER` staan**: een script is halverwege gestopt; zet hem terug met `SET MULTI_USER` (gebruik evt. een andere sessie).
- **`MODIFY FILE` met verkeerde naam**: de logische naam wijkt af van de fysieke bestandsnaam. Haal hem uit `sys.master_files`.
- **Hernoemen en de applicatie valt om**: connectiestrings wijzen nog naar de oude naam.

## Controle achteraf

Voer de `sys.databases`-query opnieuw uit en test de applicatie. Noteer elke wijziging in je beheerlog.

## Waarschuwingen

> [!GEVAAR] `SET OFFLINE` en `SINGLE_USER WITH ROLLBACK IMMEDIATE` onderbreken gebruikers en draaien hun transacties terug. Doe het niet midden op de dag zonder afspraak.

> [!LET OP] `AUTO_SHRINK` fragmenteert bestanden en geeft prestatieverlies. Laat het uit staan.

---
id: database-locking-deadlocks-concept
title: Locking, blocking en deadlocks in databases
category: applicaties-databases
subcategory: Prestaties
description: Het verschil tussen een lock, blocking en een deadlock, hoe je ze per DBMS herkent (MySQL, PostgreSQL, SQL Server) en hoe je ze voorkomt.
kind: concept
platform: MySQL / MariaDB (InnoDB), PostgreSQL, SQL Server
version: Standaard isolatieniveau en diagnoseviews verschillen per versie
difficulty: gevorderd
tech: [SQL, MySQL, PostgreSQL, SQL Server]
tags: [deadlock, locking, blocking, isolation level, read committed, repeatable read, 1205, 1213, 40P01, show engine innodb status, pg_locks, pg_blocking_pids, sys.dm_exec_requests, transactie, lock wait timeout]
wp: [P2-K1-W3, B1-K2-W2]
related: [postgresql-blokkerende-sessies-diagnose, sql-transacties-indexen, database-connection-pool-uitputting-diagnose, sql-explain-query-performance]
status: general
source: PostgreSQL documentatie, explicit locking (hoofdpagina, niet live gecontroleerd) | https://www.postgresql.org/docs/ | unverified | niet live gecontroleerd
---
## Doel

Meerdere sessies wijzigen tegelijk dezelfde data. Een database gebruikt locks om dat veilig te laten verlopen. Dit artikel legt uit wat een lock, blocking en deadlock is, hoe je ze herkent en hoe je ze voorkomt.

## Wanneer gebruik je dit?

- Een applicatie hangt of geeft timeouts, terwijl de server niet zwaar belast is.
- Je ziet in de logs de melding "deadlock" of "lock wait timeout".
- Een lange transactie houdt anderen op.

## Begrippen

| Begrip | Betekenis |
|---|---|
| Lock | Een slot op een rij, tabel of pagina zodat anderen niet tegelijk wijzigen |
| Blocking | Sessie B wacht tot sessie A klaar is; tijdelijk en meestal normaal |
| Deadlock | A wacht op B en B wacht op A; geen van beide kan verder |
| Isolatieniveau | Hoe streng transacties van elkaar gescheiden zijn |

Bij een deadlock kiest de database zelf een "slachtoffer" en draait de transactie van dat slachtoffer terug. De andere gaat door.

## Voorbeeld van een deadlock

1. Transactie A werkt rij 1 bij en wil daarna rij 2 bijwerken.
2. Transactie B werkt rij 2 bij en wil daarna rij 1 bijwerken.
3. A wacht op B, B wacht op A. De database grijpt in.

## Herkennen per systeem

| Systeem | Foutmelding of bron |
|---|---|
| MySQL/MariaDB (InnoDB) | Foutcode 1213 "Deadlock found when trying to get lock; try restarting transaction"; timeout geeft 1205 "Lock wait timeout exceeded" |
| PostgreSQL | SQLSTATE 40P01 "deadlock detected" |
| SQL Server | Foutnummer 1205 "Transaction was deadlocked on lock resources ... chosen as the deadlock victim" |

Let op: dezelfde nummers 1205 en 1213 betekenen in MySQL en SQL Server iets anders.

## Wie blokkeert wie

```sql safe
SHOW ENGINE INNODB STATUS;
```

In de uitvoer zie je bij MySQL/MariaDB (InnoDB) een sectie met de laatst gevonden deadlock en lopende transacties.

```sql safe
SELECT pid, state, wait_event_type, query
FROM pg_stat_activity
WHERE cardinality(pg_blocking_pids(pid)) > 0;
```

Deze PostgreSQL-query toont sessies die op een andere sessie wachten. `pg_blocking_pids(pid)` geeft de blokkerende pid's.

```tsql safe
SELECT session_id, blocking_session_id, wait_type, wait_time, status
FROM sys.dm_exec_requests
WHERE blocking_session_id <> 0;
```

In SQL Server toont `blocking_session_id` welke sessie de blokkeerder is. Het deadlock-rapport (XML) staat vaak in de extended events-sessie `system_health`.

> [!VERIFIEER] Controleer de beschikbaarheid van deze views en het gedrag van `system_health` voor jouw versie.

## Een blokkerende sessie beeindigen

Doe dit pas nadat je weet wat de sessie doet. Beeindigen draait de open transactie terug.

```sql danger
SELECT pg_terminate_backend(12345);
```

```tsql danger
KILL 57;
```

Vervang het nummer door de echte pid of session_id. In MySQL gebruik je `KILL <id>;` met een id uit `SHOW PROCESSLIST`.

## Voorkomen

- Houd transacties kort. Doe geen gebruikersinteractie of langlopende externe aanroepen binnen een transactie.
- Werk tabellen en rijen in alle code in dezelfde volgorde bij.
- Zorg voor goede indexen. Zonder index kan een UPDATE meer rijen vergrendelen dan nodig.
- Laat de applicatie bij een deadlock-fout de transactie opnieuw proberen (met een korte wachttijd en een maximum).
- Kies het isolatieniveau bewust. Standaard is dat bij SQL Server en PostgreSQL `READ COMMITTED` en bij MySQL InnoDB `REPEATABLE READ`.

## Veelvoorkomende fouten

- **Een vergeten open transactie**: een sessie met `BEGIN` zonder `COMMIT` houdt locks vast tot de verbinding sluit.
- **Alle sessies killen in paniek**: dat brengt de applicatie in een slechtere toestand en de oorzaak blijft.
- **Timeout verhogen als oplossing**: dat verbergt het probleem; zoek de blokkerende query.

## Controle achteraf

Controleer dat de blokkering weg is (de queries hierboven geven geen rijen), en bekijk de applicatielog op nieuwe deadlock-fouten. Leg de oorzaak vast.

## Waarschuwingen

> [!WAARSCHUWING] `KILL` en `pg_terminate_backend` draaien een lopende transactie terug en kunnen lange rollbacks veroorzaken. Controleer eerst wat de sessie doet.

---
id: database-import-export-csv-bulk
title: Data importeren en exporteren: CSV, LOAD DATA, BULK INSERT, COPY en .import
category: applicaties-databases
subcategory: Import en export
description: CSV-bestanden in een database laden en eruit halen met LOAD DATA (MySQL), BULK INSERT en bcp (SQL Server), \copy (PostgreSQL) en .import (SQLite), met een stagingtabel als veilige aanpak.
kind: procedure
platform: MySQL / MariaDB, SQL Server, PostgreSQL, SQLite
difficulty: gemiddeld
tech: [SQL, CSV]
tags: [csv, import, export, load data infile, bulk insert, bcp, copy, \copy, sqlite .import, secure_file_priv, local_infile, staging, tekenset, utf-8, delimiter]
wp: [P2-K1-W3, P2-K1-W2]
related: [powershell-csv-json-xml-verwerken, sql-insert-update-delete, sqlite-basis-cli-beheer, sql-backup-restore]
status: unverified
source: Documentatie van de systemen (hoofdpagina's, niet live gecontroleerd) | https://dev.mysql.com/doc/ | unverified | niet live gecontroleerd
---
## Doel

CSV is de lingua franca voor uitwisseling van tabeldata. Elk systeem heeft een eigen snelle manier om CSV te laden of te schrijven. Een goede werkwijze is altijd: eerst in een stagingtabel laden, controleren, en dan pas in de echte tabel zetten.

> [!VERIFIEER] Opties, rechten en beveiligingsinstellingen verschillen per versie en uitgave. Controleer de documentatie van je versie, vooral voor tekenset en CSV-quoting.

## Wanneer gebruik je dit?

- Je moet een klantenlijst of export uit een ander systeem laden.
- Je moet een rapport uit de database als CSV afleveren.
- Je migreert een tabel tussen verschillende systemen.

## Voorbereiding

1. Controleer de CSV: scheidingsteken (komma of puntkomma), aanhalingstekens, kopregel, tekenset (liefst UTF-8) en regeleinden.
2. Maak een stagingtabel met passende kolommen, bij voorkeur eerst alles als tekst.
3. Laad, controleer, en zet over naar de definitieve tabel.

## MySQL/MariaDB: LOAD DATA

```sql change
LOAD DATA LOCAL INFILE '/tmp/klanten.csv'
INTO TABLE stg_klanten
FIELDS TERMINATED BY ',' ENCLOSED BY '"'
LINES TERMINATED BY '\n'
IGNORE 1 LINES;
```

`LOCAL` leest het bestand van de clientcomputer en moet op client en server zijn toegestaan (`local_infile`). Zonder `LOCAL` leest de server het bestand zelf, en dan beperkt de instelling `secure_file_priv` de toegestane map.

```sql safe
SELECT * FROM klanten INTO OUTFILE '/var/lib/mysql-files/klanten_export.csv'
FIELDS TERMINATED BY ',' ENCLOSED BY '"' LINES TERMINATED BY '\n';
```

De export met `INTO OUTFILE` schrijft op de server in een toegestane map, en faalt als het bestand al bestaat. Het pad hangt af van `secure_file_priv`.

## SQL Server: BULK INSERT en bcp

```tsql change
BULK INSERT dbo.stg_Klanten
FROM 'C:\data\klanten.csv'
WITH (FIRSTROW = 2, FIELDTERMINATOR = ',', ROWTERMINATOR = '0x0a');
```

Het bestand wordt gelezen door de SQL Server-service, dus het pad moet voor de server en het serviceaccount bereikbaar zijn. `FIRSTROW = 2` slaat de kopregel over. Nieuwere versies kennen ook `FORMAT = 'CSV'` voor quoting.

> [!VERIFIEER] Controleer of `FORMAT = 'CSV'` en UTF-8-codepage beschikbaar zijn in jouw versie.

Met het hulpprogramma `bcp` exporteer en importeer je vanaf de opdrachtregel:

```cmd safe
bcp Webshop.dbo.Klanten out C:\data\klanten.dat -c -T -S SQL01
```

`-c` gebruikt tekstformaat, `-T` Windows-authenticatie en `-S` de server. Dit commando leest en schrijft alleen een bestand.

## PostgreSQL: \copy en COPY

```text change
\copy stg_klanten FROM 'klanten.csv' WITH (FORMAT csv, HEADER true)
```

In psql leest `\copy` het bestand via de client, zonder dat de server bestandsrechten nodig heeft. Het SQL-commando `COPY` leest op de server en vereist daar toegang en voldoende rechten.

```text safe
\copy (SELECT * FROM klanten) TO 'klanten_export.csv' WITH (FORMAT csv, HEADER true)
```

## SQLite: .import

```text change
.mode csv
.import klanten.csv stg_klanten
```

Bestaat de tabel al, dan wordt de kopregel mogelijk als data meegeladen. Controleer de eerste rij.

## Van staging naar de echte tabel

```sql change
INSERT INTO klanten (naam, email)
SELECT TRIM(naam), LOWER(email)
FROM stg_klanten
WHERE email IS NOT NULL AND email <> '';
```

Controleer vooraf met `SELECT COUNT(*)` op de stagingtabel en bekijk dubbele sleutels.

## Veelvoorkomende fouten

- **Kolommen schuiven op**: een komma in een veld zonder aanhalingstekens, of een puntkomma-bestand ingelezen als komma.
- **Vreemde tekens (e met accent)**: tekenset klopt niet; sla de CSV op als UTF-8 en geef dat aan het importprogramma.
- **"The MySQL server is running with the --secure-file-priv option"**: het bestand staat buiten de toegestane map.
- **"Cannot bulk load because the file could not be opened"** bij SQL Server: de service heeft geen toegang tot het pad (een netwerkshare of een gebruikersmap).
- **Datums verkeerd**: laad als tekst en converteer expliciet.

## Controle achteraf

Vergelijk het aantal regels in de CSV (min kopregel) met het aantal rijen in de tabel, en bekijk een steekproef. Verwijder de stagingtabel en het tijdelijke bestand als er persoonsgegevens in staan.

## Waarschuwingen

> [!WAARSCHUWING] CSV-bestanden met persoonsgegevens vallen onder de AVG. Bewaar ze niet in gedeelde mappen en verwijder ze na gebruik.

---
id: sql-json-functies-per-dbms
title: JSON in SQL: JSON_EXTRACT, JSON_VALUE, OPENJSON en jsonb
category: applicaties-databases
subcategory: SQL
description: JSON-kolommen opvragen en doorzoeken in MySQL (JSON_EXTRACT en ->>), SQL Server (JSON_VALUE, OPENJSON), PostgreSQL (jsonb-operatoren) en SQLite.
kind: reference
platform: MySQL / MariaDB, SQL Server, PostgreSQL, SQLite
version: JSON-ondersteuning vereist MySQL 5.7, SQL Server 2016, PostgreSQL 9.4 voor jsonb; functies verschillen per versie
difficulty: gevorderd
tech: [SQL, JSON]
tags: [json, json_extract, json_value, json_query, openjson, isjson, jsonb, ->, ->>, json_table, json_each, for json, document, nosql]
wp: [P2-K1-W3, P2-K1-W1]
related: [sql-datatypes-vergelijking-dbms, powershell-csv-json-xml-verwerken, nosql-redis-mongodb-concepten]
status: unverified
source: Documentatie van de systemen (hoofdpagina's, niet live gecontroleerd) | https://www.postgresql.org/docs/ | unverified | niet live gecontroleerd
---
## Doel

Veel applicaties bewaren JSON in een kolom. Met functies haal je er waarden uit, filter je erop of maak je er rijen van. De namen en gedrag verschillen per systeem.

> [!VERIFIEER] Controleer de functienamen en het gedrag voor jouw versie; JSON-functies zijn de laatste jaren veel uitgebreid.

## Wanneer gebruik je dit?

- Een applicatie bewaart instellingen of API-antwoorden als JSON.
- Je moet in een rapportage een veld uit een JSON-kolom halen.
- Je vertaalt een query tussen systemen.

## Voorbeelddata

Stel een tabel `events` met een kolom `payload` die JSON bevat zoals:

```json
{"gebruiker": "anna", "actie": "login", "ip": "10.0.0.5", "tags": ["web", "nieuw"]}
```

## MySQL / MariaDB

```sql safe
SELECT JSON_EXTRACT(payload, '$.gebruiker') AS gebruiker_json,
       payload ->> '$.gebruiker' AS gebruiker_tekst
FROM events;
```

`JSON_EXTRACT` geeft de waarde als JSON terug (tekst staat tussen aanhalingstekens), `->>` geeft de waarde zonder aanhalingstekens. Het pad begint met `$`. Het type `JSON` bestaat in MySQL; in MariaDB is `JSON` een alias voor een tekstkolom.

## SQL Server

```tsql safe
SELECT JSON_VALUE(payload, '$.gebruiker') AS gebruiker,
       JSON_QUERY(payload, '$.tags') AS tags
FROM dbo.Events
WHERE ISJSON(payload) = 1;
```

`JSON_VALUE` geeft een enkele waarde (tekst of getal), `JSON_QUERY` een object of array. `ISJSON` controleert of de tekst geldige JSON is. De JSON staat in een `NVARCHAR`-kolom.

Een array openklappen tot rijen kan met `OPENJSON`:

```tsql safe
SELECT e.Id, t.value AS tag
FROM dbo.Events AS e
CROSS APPLY OPENJSON(e.payload, '$.tags') AS t;
```

## PostgreSQL

```sql safe
SELECT payload ->> 'gebruiker' AS gebruiker,
       payload -> 'tags' AS tags
FROM events
WHERE payload ->> 'actie' = 'login';
```

`->` geeft JSON, `->>` geeft tekst. Het type `jsonb` is bewaard in binaire vorm, indexeerbaar en vaak de keuze boven `json`. Met `@>` test je bevatting en een GIN-index versnelt dat:

```sql safe
SELECT * FROM events WHERE payload @> '{"actie": "login"}';
```

```sql change
CREATE INDEX idx_events_payload ON events USING GIN (payload);
```

## SQLite

```sql safe
SELECT json_extract(payload, '$.gebruiker') AS gebruiker FROM events;
```

SQLite heeft de JSON-functies in nieuwere versies standaard ingebouwd; controleer jouw build.

## Overzicht

| Taak | MySQL / MariaDB | SQL Server | PostgreSQL | SQLite |
|---|---|---|---|---|
| Enkele waarde als tekst | `col ->> '$.x'` | `JSON_VALUE(col, '$.x')` | `col ->> 'x'` | `json_extract(col, '$.x')` |
| Object of array | `JSON_EXTRACT(col, '$.x')` | `JSON_QUERY(col, '$.x')` | `col -> 'x'` | `json_extract(col, '$.x')` |
| Array naar rijen | `JSON_TABLE` | `OPENJSON` | `jsonb_array_elements` | `json_each` |
| Geldig? | `JSON_VALID(col)` | `ISJSON(col)` | gegarandeerd bij `jsonb` | `json_valid(col)` |

## Veelvoorkomende fouten

- **Aanhalingstekens rond de waarde in het resultaat**: in MySQL `JSON_EXTRACT` gebruikt in plaats van `->>`.
- **`JSON_VALUE` geeft NULL voor een object**: gebruik `JSON_QUERY` voor objecten en arrays.
- **Trage zoekopdracht op een JSON-veld**: geen index; in PostgreSQL een GIN-index, in MySQL een gegenereerde kolom met index, in SQL Server een berekende kolom met index.
- **Ongeldige JSON in een tekstkolom**: filter met `ISJSON` of `JSON_VALID` voor je parseert.
- **Alles in een JSON-kolom**: voor veelgebruikte velden is een gewone kolom sneller en beter te beheren.

## Controle achteraf

Vergelijk het resultaat met de ruwe JSON voor een paar rijen en test met een rij waarin het veld ontbreekt.

## Waarschuwingen

> [!TIP] Gebruik JSON voor echt wisselende structuren; voor vaste gegevens hoort een relationele kolom.

---
id: sql-indexen-verdiepend-ontwerp-onderhoud
title: Indexen verdiepend: soorten, samengestelde indexen, covering en onderhoud
category: applicaties-databases
subcategory: Prestaties
description: Wanneer een index helpt of niet: B-tree, clustered tegenover nonclustered, kolomvolgorde, covering index, sargable queries en onderhoud per DBMS.
kind: concept
platform: MySQL / MariaDB, PostgreSQL, SQL Server
difficulty: gevorderd
tech: [SQL]
tags: [index, b-tree, clustered, nonclustered, composite index, covering index, include, partial index, filtered index, selectivity, sargable, reindex, rebuild, reorganize, show index, pg_stat_user_indexes, fragmentatie]
wp: [P2-K1-W3, B1-K2-W2]
related: [sql-transacties-indexen, sql-explain-query-performance, database-locking-deadlocks-concept]
status: general
source: Documentatie van de systemen (hoofdpagina's, niet live gecontroleerd) | https://www.postgresql.org/docs/ | unverified | niet live gecontroleerd
---
## Doel

Een index versnelt het zoeken, maar vertraagt het schrijven en kost ruimte. Dit artikel gaat dieper in op het kiezen en onderhouden van indexen, als vervolg op het basisartikel over indexen en transacties.

## Wanneer gebruik je dit?

- Een query is traag en `EXPLAIN` laat een volledige tabelscan zien.
- Je twijfelt over de volgorde van kolommen in een samengestelde index.
- Je wilt ongebruikte indexen opruimen.

## Soorten

| Soort | Uitleg |
|---|---|
| B-tree | De standaard; goed voor gelijk, bereik en sorteren |
| Clustered | De rijen zelf staan in de volgorde van de index; per tabel een. In SQL Server kies je die; in MySQL InnoDB is de primaire sleutel de clustered index |
| Nonclustered / secundair | Aparte structuur met verwijzing naar de rij |
| Unique | Dwingt uniekheid af |
| Partial (PostgreSQL) / filtered (SQL Server) | Index over een deel van de rijen met een `WHERE`-voorwaarde |
| Covering | Bevat alle kolommen die de query nodig heeft, zodat de tabel niet gelezen hoeft te worden |

PostgreSQL slaat rijen op in een heap; er is geen clustered index zoals in SQL Server (de opdracht `CLUSTER` ordent eenmalig).

## Samengestelde index: volgorde telt

Een index op `(klant_id, besteld_op)` helpt bij zoeken op `klant_id` alleen, en op `klant_id` plus `besteld_op`. Niet bij zoeken op alleen `besteld_op`. Zet de kolom waarop je gelijkheid test voorop, daarna de kolom voor bereik of sortering.

```sql change
CREATE INDEX idx_orders_klant_datum ON orders (klant_id, besteld_op);
```

## Covering index met INCLUDE

PostgreSQL (versie 11 en nieuwer) en SQL Server kennen `INCLUDE` om extra kolommen mee te nemen zonder ze in de sleutel te zetten:

```tsql change
CREATE NONCLUSTERED INDEX IX_Orders_Klant
ON dbo.Orders (KlantId, BesteldOp)
INCLUDE (Totaal);
```

MySQL kent geen `INCLUDE`; neem de kolom in de samengestelde index op.

## Sargable: de index kunnen gebruiken

```sql safe
-- Slecht: functie op de kolom, index kan niet worden gebruikt
SELECT * FROM orders WHERE YEAR(besteld_op) = 2026;

-- Beter: bereik op de kolom
SELECT * FROM orders
WHERE besteld_op >= '2026-01-01' AND besteld_op < '2027-01-01';
```

Ook `LIKE '%tekst'` met een wildcard vooraan kan een gewone index niet gebruiken, en een kolom van het verkeerde type vergelijken (tekst met getal) kan dat in de weg zitten.

## Bestaande indexen bekijken

```sql safe
SHOW INDEX FROM orders;
```

```sql safe
SELECT relname AS tabel, indexrelname AS index_naam, idx_scan
FROM pg_stat_user_indexes
ORDER BY idx_scan;
```

De PostgreSQL-query toont hoe vaak een index gebruikt is sinds de statistieken zijn gereset. Een index met `idx_scan = 0` over een lange periode is een kandidaat om op te ruimen, maar controleer eerst of hij een uniekheidsregel afdwingt.

```tsql safe
SELECT OBJECT_NAME(s.object_id) AS tabel, i.name AS index_naam,
       s.user_seeks, s.user_scans, s.user_updates
FROM sys.dm_db_index_usage_stats AS s
JOIN sys.indexes AS i ON i.object_id = s.object_id AND i.index_id = s.index_id
WHERE s.database_id = DB_ID();
```

In SQL Server worden deze tellers bij een herstart van de service gereset.

## Onderhoud

| Systeem | Opdracht |
|---|---|
| SQL Server | `ALTER INDEX ... ON ... REORGANIZE` of `REBUILD` |
| PostgreSQL | `REINDEX`; `CREATE INDEX CONCURRENTLY` bouwt zonder de tabel te vergrendelen voor schrijven |
| MySQL / MariaDB | `ANALYZE TABLE` ververst statistieken; `OPTIMIZE TABLE` herbouwt |

```tsql change admin
ALTER INDEX IX_Orders_Klant ON dbo.Orders REBUILD;
```

> [!VERIFIEER] Of `REBUILD` online kan, hangt af van de SQL Server-uitgave. Controleer dit en plan onderhoud buiten drukke uren.

## Veelvoorkomende fouten

- **Een index op elke kolom**: schrijven wordt trager en de index wordt niet gebruikt. Maak indexen op basis van echte queries.
- **Lage selectiviteit**: een index op een kolom met twee waarden (bijvoorbeeld ja/nee) helpt zelden.
- **Index lijkt niet gebruikt**: de optimizer kiest een scan omdat de tabel klein is of een groot deel van de rijen geselecteerd wordt. Dat is soms terecht.
- **Index aangemaakt op productie op een groot tabel zonder plan**: dat kan lang duren en schrijven blokkeren.

## Controle achteraf

Voer `EXPLAIN` (of het uitvoeringsplan) opnieuw uit en vergelijk de uitvoeringstijd met een realistische dataset.

## Waarschuwingen

> [!LET OP] Verwijder alleen indexen na controle van de gebruiksstatistieken over een volledige zakelijke cyclus (maand- of jaarafsluiting).

---
id: database-normalisatie-uitgewerkt-voorbeeld
title: Normalisatie stap voor stap uitgewerkt: van bonnetje tot derde normaalvorm
category: applicaties-databases
subcategory: Ontwerp
description: Een uitgewerkt oefenvoorbeeld waarin een ongenormaliseerde orderlijst stap voor stap naar 1NF, 2NF en 3NF wordt gebracht, met tabellen, sleutels en CREATE TABLE.
kind: concept
platform: Algemeen (SQL)
difficulty: gemiddeld
tech: [SQL]
tags: [normalisatie, 1nf, 2nf, 3nf, derde normaalvorm, primaire sleutel, vreemde sleutel, afhankelijkheid, redundantie, oefening, datamodel, ontwerp]
wp: [P2-K1-W1, P2-K1-W3]
related: [database-normalisatie, erd-entiteit-relatie-diagram-ontwerpen, sql-create-alter-drop]
status: general
source: Algemene databasetheorie (geen specifieke bron) | https://www.postgresql.org/docs/ | unverified | niet live gecontroleerd
---
## Doel

Normaliseren is het opdelen van gegevens in tabellen zodat elk feit maar op een plek staat. Dit artikel werkt een oefening volledig uit, zodat je de stappen kunt herhalen op eigen opdrachten. Het basisartikel over normalisatie legt de theorie uit; hier ligt de nadruk op het voorbeeld.

## Wanneer gebruik je dit?

- Je oefent voor een opdracht of examen over datamodellen.
- Je beoordeelt of een bestaande tabel te veel herhaalt.
- Je zet een Excel-lijst om naar een database.

## Beginsituatie: een ongenormaliseerde lijst

Een bedrijf noteert orders in een enkele lijst:

| order_id | datum | klant | klant_stad | producten |
|---|---|---|---|---|
| 1001 | 2026-03-02 | Jansen BV | Utrecht | Muis (2 x 15,00); Toetsenbord (1 x 40,00) |
| 1002 | 2026-03-03 | De Vries | Zwolle | Muis (1 x 15,00) |
| 1003 | 2026-03-05 | Jansen BV | Utrecht | Monitor (1 x 180,00) |

Problemen: meerdere producten in een cel, klantgegevens herhaald, prijs bij het product op elke order.

## Stap 1: eerste normaalvorm (1NF)

Eis: elke cel bevat een enkele waarde en er zijn geen herhalende groepen. We zetten elk product op een eigen regel. De sleutel wordt `(order_id, product)`.

| order_id | datum | klant | klant_stad | product | aantal | prijs |
|---|---|---|---|---|---|---|
| 1001 | 2026-03-02 | Jansen BV | Utrecht | Muis | 2 | 15,00 |
| 1001 | 2026-03-02 | Jansen BV | Utrecht | Toetsenbord | 1 | 40,00 |
| 1002 | 2026-03-03 | De Vries | Zwolle | Muis | 1 | 15,00 |
| 1003 | 2026-03-05 | Jansen BV | Utrecht | Monitor | 1 | 180,00 |

## Stap 2: tweede normaalvorm (2NF)

Eis: 1NF, en elk niet-sleutelkenmerk hangt af van de hele sleutel, niet van een deel. Hier hangen `datum`, `klant` en `klant_stad` alleen af van `order_id`, en `prijs` alleen van `product`. Splits:

- **orders**: `order_id`, `datum`, `klant`, `klant_stad`
- **producten**: `product`, `prijs`
- **orderregels**: `order_id`, `product`, `aantal`

## Stap 3: derde normaalvorm (3NF)

Eis: 2NF, en geen kenmerk hangt af van een ander niet-sleutelkenmerk. In `orders` hangt `klant_stad` af van `klant`, niet rechtstreeks van `order_id`. Splits de klant af en geef elke entiteit een eigen sleutel:

- **klanten**: `klant_id` (sleutel), `naam`, `stad`
- **orders**: `order_id` (sleutel), `datum`, `klant_id` (vreemde sleutel)
- **producten**: `product_id` (sleutel), `naam`, `prijs`
- **orderregels**: `order_id`, `product_id` (samen de sleutel), `aantal`, `prijs_op_moment`

## Een afweging: de prijs op het moment van bestellen

De productprijs verandert in de tijd. Bewaar daarom op de orderregel de prijs op het moment van bestellen (`prijs_op_moment`). Dat lijkt een herhaling, maar het is een ander feit: wat de klant betaalde.

## Uitwerking in SQL

```sql change
CREATE TABLE klanten (
  klant_id INT PRIMARY KEY,
  naam     VARCHAR(100) NOT NULL,
  stad     VARCHAR(100)
);

CREATE TABLE producten (
  product_id INT PRIMARY KEY,
  naam       VARCHAR(100) NOT NULL,
  prijs      DECIMAL(10,2) NOT NULL
);

CREATE TABLE orders (
  order_id INT PRIMARY KEY,
  datum    DATE NOT NULL,
  klant_id INT NOT NULL,
  FOREIGN KEY (klant_id) REFERENCES klanten (klant_id)
);

CREATE TABLE orderregels (
  order_id        INT NOT NULL,
  product_id      INT NOT NULL,
  aantal          INT NOT NULL,
  prijs_op_moment DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (order_id, product_id),
  FOREIGN KEY (order_id) REFERENCES orders (order_id),
  FOREIGN KEY (product_id) REFERENCES producten (product_id)
);
```

De syntax is zo gekozen dat deze in MySQL, PostgreSQL en SQL Server werkt. Auto-nummering en datatypes verschillen per systeem.

## Controle met een query

```sql safe
SELECT o.order_id, o.datum, k.naam AS klant, p.naam AS product,
       r.aantal, r.prijs_op_moment * r.aantal AS regeltotaal
FROM orders AS o
JOIN klanten AS k ON k.klant_id = o.klant_id
JOIN orderregels AS r ON r.order_id = o.order_id
JOIN producten AS p ON p.product_id = r.product_id
ORDER BY o.order_id;
```

## Veelvoorkomende fouten

- **Te ver of te weinig normaliseren**: ga naar 3NF tenzij je een reden hebt om ervan af te wijken (denormaliseren voor snelheid, bewust en gedocumenteerd).
- **Natuurlijke sleutels gebruiken die veranderen**: een klantnaam als sleutel gaat mis zodra de naam wijzigt. Gebruik een eigen `klant_id`.
- **Berekende waarden opslaan** (zoals het ordertotaal) die uit andere kolommen volgen: kan uit de pas lopen.
- **Een kolom met meerdere waarden** (komma's in een cel): schendt 1NF.

## Controle achteraf

Controleer of elk feit op precies een plek staat, of elke tabel een primaire sleutel heeft en of elke relatie een vreemde sleutel heeft. Teken het ERD erbij.

## Waarschuwingen

> [!TIP] Maak het ERD voor je tabellen maakt; wijzigen in een tekening is goedkoper dan wijzigen in een gevulde database.

---
id: postgresql-mysql-sql-server-verschillen
title: PostgreSQL, MySQL en SQL Server naast elkaar: beheer en syntax
category: applicaties-databases
subcategory: SQL
description: Een beheerdersvergelijking van PostgreSQL, MySQL/MariaDB en SQL Server: poorten, clientcommando's, databases tonen, quoting, LIMIT tegenover TOP, schema's en back-uptools.
kind: reference
platform: PostgreSQL, MySQL / MariaDB, SQL Server
difficulty: gemiddeld
tech: [SQL, PostgreSQL, MySQL, SQL Server]
tags: [postgresql, mysql, sql server, vergelijking, psql, \l, \dt, \du, createdb, show databases, sqlcmd, poort 5432, 3306, 1433, quoting, limit, top, pg_dump, mysqldump, schema]
wp: [P2-K1-W3, B1-K3-W1]
related: [postgresql-psql-basis, mysql-mariadb-installatie-beheer-cli, sqlcmd-sql-server-beheer, postgresql-back-up-pg-dump-restore]
status: general
source: Documentatie van de systemen (hoofdpagina's, niet live gecontroleerd) | https://www.postgresql.org/docs/ | unverified | niet live gecontroleerd
---
## Doel

Als beheerder kom je meerdere databasesystemen tegen. Dit artikel zet de dagelijkse handelingen naast elkaar, zodat je snel weet hoe je in het ene systeem doet wat je in het andere kent.

## Wanneer gebruik je dit?

- Je moet voor het eerst op een PostgreSQL-server werken en kent MySQL of SQL Server.
- Je schrijft documentatie of scripts voor meerdere systemen.
- Je beoordeelt een migratie.

## Basisgegevens

| Onderwerp | PostgreSQL | MySQL / MariaDB | SQL Server |
|---|---|---|---|
| Standaardpoort | 5432 | 3306 | 1433 |
| Opdrachtregelclient | `psql` | `mysql` | `sqlcmd` |
| Opbouw | Server, database, schema, tabel | Server, database (gelijk aan schema), tabel | Instance, database, schema, tabel |
| Quoting van namen | `"naam"` | `` `naam` `` | `[naam]` of `"naam"` |
| Eerste n rijen | `LIMIT n` | `LIMIT n` | `TOP n` |
| Tekst plakken | `a \|\| b` | `CONCAT(a, b)` | `a + b` of `CONCAT` |
| Auto-nummering | `GENERATED ... AS IDENTITY` | `AUTO_INCREMENT` | `IDENTITY(1,1)` |
| Procedurele taal | PL/pgSQL | Eigen routinesyntax | T-SQL |
| Standaard isolatieniveau | `READ COMMITTED` | `REPEATABLE READ` (InnoDB) | `READ COMMITTED` |

Een niet gequote naam wordt in PostgreSQL naar kleine letters omgezet. Wie hoofdletters in tabelnamen quote, moet ze overal quoten.

## Dezelfde handeling per systeem

| Handeling | PostgreSQL (psql) | MySQL | SQL Server |
|---|---|---|---|
| Databases tonen | `\l` | `SHOW DATABASES;` | `SELECT name FROM sys.databases;` |
| Van database wisselen | `\c naam` | `USE naam;` | `USE naam;` |
| Tabellen tonen | `\dt` | `SHOW TABLES;` | `SELECT name FROM sys.tables;` |
| Tabelstructuur | `\d tabel` | `DESCRIBE tabel;` | `EXEC sp_help 'dbo.tabel';` |
| Gebruikers of rollen | `\du` | `SELECT user, host FROM mysql.user;` | `SELECT name FROM sys.server_principals;` |
| Database aanmaken | `createdb naam` of `CREATE DATABASE naam;` | `CREATE DATABASE naam;` | `CREATE DATABASE naam;` |
| Rechten tonen | `\dp` (tabelrechten) | `SHOW GRANTS FOR ...;` | `sys.database_permissions` |
| Logisch back-uppen | `pg_dump` | `mysqldump` | `BACKUP DATABASE ... TO DISK` |

`\l`, `\dt`, `\du` en `\c` zijn psql-commando's, geen SQL; ze werken niet in andere clients.

## Voorbeeld: PostgreSQL in de praktijk

```bash change
createdb -U postgres webshop
```

```text safe
\l
\c webshop
\dt
\du
```

## Rechten: verschil in aanpak

- **PostgreSQL**: alles is een rol; een rol kan inloggen (`LOGIN`) of een groep zijn. `GRANT SELECT ON tabel TO rol;`. De toegang tot de server regelt ook `pg_hba.conf`.
- **MySQL**: een gebruiker is naam plus host. `GRANT ... ON db.* TO 'user'@'host';`.
- **SQL Server**: een login op serverniveau en een user in de database, met rollen zoals `db_datareader`. `GRANT SELECT ON dbo.tabel TO gebruiker;`.

## Veelvoorkomende fouten

- **`SHOW DATABASES` in psql of SQL Server**: bestaat daar niet; gebruik het commando uit de tabel.
- **Hoofdletters in PostgreSQL**: `SELECT * FROM Klanten;` zoekt `klanten`. Quote of gebruik kleine letters.
- **`LIMIT` in SQL Server**: werkt niet; gebruik `TOP` of `OFFSET ... FETCH`.
- **Verkeerd poortnummer in de firewall**: let op 5432, 3306 en 1433.
- **`\dt` in een script via een andere client**: het is een psql-opdracht, geen SQL.

## Controle achteraf

Voer de equivalente opdracht op elk systeem uit en vergelijk het resultaat. Noteer verschillen in je beheerdocumentatie.

## Waarschuwingen

> [!TIP] Houd per systeem een kort spiekbriefje bij met de vijf meest gebruikte beheeropdrachten; dat scheelt veel zoektijd bij storingen.

---
id: rest-api-headers-auth-curl-postman
title: HTTP en REST verdiepend: headers, authenticatie, curl en Postman
category: applicaties-databases
subcategory: HTTP en REST
description: HTTP-headers, authenticatiemethoden (Basic, Bearer, API-sleutel), curl-voorbeelden voor GET, POST en PUT, en Postman-concepten voor het testen van REST-API's.
kind: reference
platform: Windows, Linux, macOS
difficulty: gemiddeld
tech: [HTTP, REST, curl, Postman]
tags: [rest, http, headers, content-type, accept, authorization, bearer, basic auth, api key, curl, curl.exe, postman, environment, collection, json, post, put, delete, tls]
wp: [P2-K1-W2, B1-K3-W2]
related: [http-statuscodes-rest, powershell-rest-json, api-paginering-beheerintegraties, powershell-secrets-credentials]
status: general
source: curl documentatie (hoofdpagina, niet live gecontroleerd) | https://curl.se/docs/ | unverified | niet live gecontroleerd
---
## Doel

Beheerders testen vaak API's: van een monitoringtool, een ticketsysteem of een cloudomgeving. Dit artikel legt de onderdelen van een HTTP-verzoek uit en geeft werkende curl-voorbeelden. De betekenis van statuscodes staat in een apart artikel.

## Wanneer gebruik je dit?

- Je moet snel een API-endpoint testen of een token controleren.
- Een integratie geeft 401, 403 of 415 en je zoekt de oorzaak.
- Je wilt een testset delen met collega's.

## Onderdelen van een verzoek

| Onderdeel | Betekenis |
|---|---|
| Methode | `GET` (lezen), `POST` (aanmaken), `PUT` of `PATCH` (wijzigen), `DELETE` (verwijderen) |
| URL | Adres plus eventuele query-parameters |
| Headers | Metagegevens, zoals `Content-Type`, `Accept`, `Authorization` |
| Body | De inhoud bij POST, PUT en PATCH, vaak JSON |

## Belangrijke headers

| Header | Doel |
|---|---|
| `Content-Type` | Formaat van de body, bijvoorbeeld `application/json` |
| `Accept` | Welk formaat je terug wilt |
| `Authorization` | Inloggegevens of token |
| `User-Agent` | Welke client je bent |

## Authenticatie

- **Basic**: gebruikersnaam en wachtwoord, base64-gecodeerd in de header. Base64 is geen versleuteling; gebruik het alleen via HTTPS.
- **Bearer-token**: `Authorization: Bearer <token>`. Veel gebruikt bij OAuth 2.0.
- **API-sleutel**: een sleutel in een eigen header of in de URL. Vermijd de URL; die belandt in logs.

## curl-voorbeelden

Gebruik op Windows PowerShell 5.1 `curl.exe`, omdat `curl` daar een alias voor `Invoke-WebRequest` is en andere opties kent.

```bash safe
curl -i https://api.voorbeeld.nl/v1/servers
```

`-i` toont ook de responseheaders. Met `-s` onderdruk je de voortgang en met `-o` schrijf je naar een bestand.

```bash safe
curl -s -H "Authorization: Bearer $TOKEN" -H "Accept: application/json" https://api.voorbeeld.nl/v1/servers
```

Zet het token in een omgevingsvariabele (`$TOKEN`) en niet in het script of de shellgeschiedenis.

```bash change
curl -s -X POST https://api.voorbeeld.nl/v1/servers \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"naam": "srv-test01", "omgeving": "test"}'
```

```bash change
curl -s -X PUT https://api.voorbeeld.nl/v1/servers/42 \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"omgeving": "productie"}'
```

```bash danger
curl -s -X DELETE https://api.voorbeeld.nl/v1/servers/42 -H "Authorization: Bearer $TOKEN"
```

Alleen de statuscode tonen, handig in scripts:

```bash safe
curl -s -o /dev/null -w "%{http_code}\n" https://api.voorbeeld.nl/v1/health
```

```text output
200
```

Het adres `api.voorbeeld.nl` is een verzonnen voorbeeld; vervang het door je eigen API.

## Veelgebruikte opties

| Optie | Betekenis |
|---|---|
| `-i` | Toon responseheaders |
| `-v` | Toon verzoek en antwoord in detail (let op: kan tokens tonen) |
| `-L` | Volg redirects |
| `--max-time 10` | Stop na 10 seconden |
| `--fail` | Geef een foutcode terug bij een HTTP-fout |
| `-k` | Sla de certificaatcontrole over (alleen voor tests) |

## Postman-concept

Postman is een grafisch hulpmiddel om API's te testen.

- **Collection**: een verzameling van verzoeken, handig om te delen.
- **Environment**: variabelen zoals `{{base_url}}` en `{{token}}`, zodat je dezelfde collectie tegen test en productie draait.
- **Tests en scripts**: je kunt in Postman controles op het antwoord schrijven.

> [!LET OP] Bewaar tokens in een environment met een geheime variabele en exporteer ze niet mee als je een collectie deelt.

## Veelvoorkomende fouten

- **401 Unauthorized**: token ontbreekt, verlopen of verkeerd. Controleer de `Authorization`-header.
- **403 Forbidden**: wel ingelogd maar zonder recht.
- **415 Unsupported Media Type**: `Content-Type` ontbreekt of klopt niet met de body.
- **400 Bad Request met JSON**: aanhalingstekens in de shell fout; op Windows werken enkele aanhalingstekens rond JSON in CMD niet.
- **Certificaatfouten**: `-k` lost het symptoom op maar niet de oorzaak; los de keten op.

## Controle achteraf

Controleer de statuscode en de inhoud van het antwoord, en verifieer bij schrijfacties met een `GET` dat de wijziging is doorgevoerd.

## Waarschuwingen

> [!WAARSCHUWING] Gebruik `-v` en logs voorzichtig: ze kunnen tokens en wachtwoorden bevatten. Roteer een token dat in een log of een chat terecht is gekomen.

---
id: powershell-advanced-functions-parameters-pipeline
title: PowerShell advanced functions: parameters, validatie en pipeline-invoer
category: automatisering
subcategory: PowerShell
description: Hoe je een herbruikbare PowerShell-functie schrijft met CmdletBinding, parametervalidatie, pipeline-invoer (begin/process/end), verbose-uitvoer en hulptekst.
kind: script
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gevorderd
tech: [PowerShell]
tags: [advanced function, cmdletbinding, param, parameter, validateset, validaterange, mandatory, valuefrompipeline, begin process end, write-verbose, comment-based help, psm1, module, functie]
wp: [P2-K1-W2]
related: [powershell-modules-psgallery-profiel, powershell-pipeline-objects-select-where, powershell-shouldprocess-wijzigingen-veilig-uitvoeren, powershell-foutafhandeling-try-catch]
status: general
source: Microsoft Learn, about_Functions_Advanced (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/powershell/ | unverified | niet live gecontroleerd
---
## Doel

Een gewone functie werkt, maar een advanced function gedraagt zich als een echte cmdlet: met parametervalidatie, `-Verbose`, `-ErrorAction` en pipeline-invoer. Zo bouw je scripts die collega's vertrouwen en hergebruiken.

## Wanneer gebruik je dit?

- Je script bevat dezelfde stappen op meerdere plekken en je wilt er een functie van maken.
- Je wilt dat de functie waarden uit de pipeline kan ontvangen (`Get-Content servers.txt | Test-Server`).
- Je wilt foute invoer afvangen voordat de code draait.

## Basis: een advanced function

```powershell safe
function Get-DiskVrij {
    [CmdletBinding()]
    param(
        [Parameter(Mandatory, ValueFromPipeline, ValueFromPipelineByPropertyName)]
        [string[]]$ComputerName,

        [ValidateRange(1, 100)]
        [int]$DrempelProcent = 20
    )
    begin   { Write-Verbose "Start controle met drempel $DrempelProcent%" }
    process {
        foreach ($pc in $ComputerName) {
            Write-Verbose "Controle van $pc"
            Get-CimInstance -ClassName Win32_LogicalDisk -Filter "DriveType=3" -ComputerName $pc |
                Select-Object @{n='Computer';e={$pc}}, DeviceID,
                    @{n='VrijPct';e={[math]::Round($_.FreeSpace / $_.Size * 100, 1)}},
                    @{n='Laag';e={($_.FreeSpace / $_.Size * 100) -lt $DrempelProcent}}
        }
    }
    end { Write-Verbose "Klaar" }
}
```

De functie leest alleen (`Get-CimInstance`), daarom is het blok als `safe` gemarkeerd. Het definieren van de functie zelf wijzigt niets op het systeem.

## Aanroepen

```powershell safe
Get-DiskVrij -ComputerName SRV01, SRV02 -DrempelProcent 15 -Verbose
'SRV01', 'SRV02' | Get-DiskVrij | Where-Object Laag
```

```text output
Computer DeviceID VrijPct Laag
-------- -------- ------- ----
SRV01    C:           12,4 True
SRV01    D:           64,0 False
```

De uitvoer is een voorbeeld; namen en waarden verschillen.

## Onderdelen uitgelegd

| Onderdeel | Doel |
|---|---|
| `[CmdletBinding()]` | Maakt de functie een advanced function met gemeenschappelijke parameters (`-Verbose`, `-ErrorAction`) |
| `Mandatory` | PowerShell vraagt om de waarde als hij ontbreekt |
| `ValueFromPipeline` | Neemt waarden over uit de pipeline |
| `ValueFromPipelineByPropertyName` | Koppelt op eigenschapsnaam, bijvoorbeeld een kolom `ComputerName` uit een CSV |
| `[ValidateRange]`, `[ValidateSet]`, `[ValidatePattern]` | Controleert de invoer voor de code start |
| `begin` / `process` / `end` | Eenmalig voor, per invoer-object, en eenmalig na |

`ValidateSet` geeft ook tabaanvulling:

```powershell safe
param([ValidateSet('Test', 'Acceptatie', 'Productie')][string]$Omgeving)
```

## Hulptekst met comment-based help

```powershell safe
<#
.SYNOPSIS
Toont vrije schijfruimte per volume.
.EXAMPLE
Get-DiskVrij -ComputerName SRV01
#>
```

Plaats dit blok boven of in de functie. Daarna werkt `Get-Help Get-DiskVrij -Examples`.

## Verspreiden als module

Zet functies in een `.psm1`-bestand, laad met `Import-Module .\Beheer.psm1`, en bepaal met `Export-ModuleMember -Function Get-DiskVrij` wat zichtbaar is. Zie het artikel over modules en de PowerShell Gallery.

## Veelvoorkomende fouten

- **Alles in `process` verwacht een enkel object**: bij pipeline-invoer draait `process` per object, bij een parameter met een array eenmalig. Gebruik daarom `foreach` binnen `process` zoals hierboven.
- **`return` en `Write-Output` verward**: alles wat niet wordt opgevangen komt in de uitvoer. Gebruik `Write-Verbose` voor logging, `Write-Host` alleen voor schermtekst.
- **Functienaam zonder werkwoord-zelfstandig naamwoord**: gebruik goedgekeurde werkwoorden (`Get-Verb` toont de lijst).
- **Valideren op de verkeerde plek**: een validatie in de parameter faalt vroeg met een duidelijke melding; een `if` diep in de code niet.

## Controle achteraf

Test met een geldige en een ongeldige waarde (`-DrempelProcent 500`), met een pipeline-invoer en met een lege lijst. Draai `Get-Help` en controleer de uitvoer.

## Waarschuwingen

> [!TIP] Laat een functie objecten teruggeven en laat opmaak (`Format-Table`) aan de aanroeper. Dan blijven resultaten bruikbaar in de pipeline.

---
id: powershell-sort-group-measure-select-recepten
title: PowerShell-recepten: Where, Sort, Group, Measure en Select-Object
category: automatisering
subcategory: PowerShell
description: Praktische voorbeelden voor filteren, sorteren, groeperen, tellen en berekende kolommen in de PowerShell-pipeline, met uitvoer en veelgemaakte fouten.
kind: reference
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gemiddeld
tech: [PowerShell]
tags: [where-object, sort-object, group-object, measure-object, select-object, calculated property, berekende eigenschap, expandproperty, first, unique, compare-object, foreach-object, pipeline, recepten]
wp: [P2-K1-W2, B1-K2-W2]
related: [powershell-pipeline-objects-select-where, powershell-csv-json-xml-verwerken, powershell-service-controle]
status: general
source: Microsoft Learn, PowerShell documentatie (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/powershell/ | unverified | niet live gecontroleerd
---
## Doel

Een verzameling korte recepten voor de pipeline-cmdlets die je dagelijks gebruikt. Alles hier leest alleen en wijzigt niets.

## Wanneer gebruik je dit?

- Je wilt uit een lijst (processen, services, bestanden) de relevante regels halen.
- Je moet tellen, groeperen of sommen berekenen.
- Je zoekt een kolom die er in de standaarduitvoer niet is, zoals grootte in MB.

## Filteren

```powershell safe
Get-Service | Where-Object { $_.Status -eq 'Stopped' -and $_.StartType -eq 'Automatic' }
Get-Service | Where-Object Status -eq 'Running'
```

De tweede vorm (zonder accolades) werkt voor een eenvoudige vergelijking op een eigenschap.

## Sorteren en de eerste n

```powershell safe
Get-Process | Sort-Object WorkingSet -Descending | Select-Object -First 5 Name, Id, WorkingSet
```

`WorkingSet` staat in bytes. `Sort-Object -Descending` sorteert aflopend, `-Unique` verwijdert dubbelen.

## Berekende kolommen

```powershell safe
Get-Process | Sort-Object WorkingSet -Descending | Select-Object -First 5 Name,
    @{Name = 'GeheugenMB'; Expression = { [math]::Round($_.WorkingSet / 1MB, 1) }}
```

```text output
Name   GeheugenMB
----   ----------
chrome      812,4
Teams       540,2
```

De uitvoer is een voorbeeld. De notatie `@{Name=...; Expression=...}` maakt een nieuwe kolom aan.

## Groeperen en tellen

```powershell safe
Get-Service | Group-Object Status -NoElement
```

```text output
Count Name
----- ----
  142 Running
   86 Stopped
```

Met `-NoElement` toon je alleen de tellingen. Groepeer bestanden op extensie:

```powershell safe
Get-ChildItem D:\Data -Recurse -File | Group-Object Extension | Sort-Object Count -Descending | Select-Object -First 10 Count, Name
```

## Optellen met Measure-Object

```powershell safe
Get-ChildItem D:\Data -Recurse -File | Measure-Object Length -Sum -Average -Maximum
```

```powershell safe
$som = (Get-ChildItem D:\Data -Recurse -File | Measure-Object Length -Sum).Sum
'{0:N1} GB' -f ($som / 1GB)
```

## Eigenschap uitpakken

```powershell safe
Get-ADUser -Filter * | Select-Object -ExpandProperty SamAccountName
```

`-ExpandProperty` geeft de waarden zelf in plaats van objecten met een kolom. Het voorbeeld vereist de ActiveDirectory-module.

## Twee lijsten vergelijken

```powershell safe
Compare-Object -ReferenceObject (Get-Content oud.txt) -DifferenceObject (Get-Content nieuw.txt)
```

Het pijltje `<=` betekent alleen in de referentie, `=>` alleen in het verschil.

## Veelvoorkomende fouten

- **`Select-Object` voor `Sort-Object` zetten**: je sorteert dan op een kolom die al is weggefilterd. Sorteer eerst, selecteer daarna.
- **`Format-Table` midden in de pipeline**: dat levert opmaakobjecten op die niet verder te filteren zijn. Gebruik `Format-*` altijd als laatste.
- **Bytes verwarren met MB**: deel door `1MB` of `1GB`.
- **`-eq` op een tekst met wildcard**: gebruik `-like 'srv*'` voor patronen.
- **Pipeline levert een enkel object**: dan heeft het resultaat geen `.Count` in oudere versies. Gebruik `@(...)` om een array af te dwingen.

## Controle achteraf

Controleer een telling met een tweede methode (bijvoorbeeld `(Get-Service).Count`) en kijk of de som overeenkomt met de verwachting.

## Waarschuwingen

> [!TIP] Bewaar een bruikbaar recept in je profiel of in een module, zodat je het niet telkens opnieuw hoeft te bedenken.

---
id: powershell-oude-bestanden-opruimen-whatif
title: Oude bestanden opruimen met PowerShell (Get-ChildItem, -WhatIf, Remove-Item)
category: automatisering
subcategory: PowerShell
description: Veilig bestanden ouder dan een aantal dagen vinden en verwijderen met Get-ChildItem en Remove-Item, met een eerst-testen-werkwijze (-WhatIf) en controle achteraf.
kind: procedure
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gemiddeld
tech: [PowerShell]
tags: [get-childitem, remove-item, whatif, opruimen, cleanup, lastwritetime, logbestanden, schijfruimte, retentie, oude bestanden, confirm, force, recurse]
wp: [P2-K1-W2, B1-K2-W2]
related: [powershell-shouldprocess-wijzigingen-veilig-uitvoeren, geplande-taak-powershell, powershell-compress-archive-logs-archiveren]
status: general
source: Microsoft Learn, Remove-Item en Get-ChildItem (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/powershell/ | unverified | niet live gecontroleerd
---
## Doel

Logmappen en tijdelijke mappen lopen vol. Met een script ruim je bestanden op die ouder zijn dan een bepaalde termijn. Omdat verwijderen niet terug te draaien is, werk je altijd in drie stappen: bekijken, droog testen, uitvoeren.

## Wanneer gebruik je dit?

- Een schijf loopt vol door oude logbestanden of exports.
- Je stelt een retentieregel in (bijvoorbeeld bewaar 30 dagen).
- Je wilt dit als geplande taak laten draaien.

## Stap 1: bekijken wat er gevonden wordt

```powershell safe
$map    = 'D:\Logs\App'
$grens  = (Get-Date).AddDays(-30)
Get-ChildItem -Path $map -Recurse -File -Filter *.log |
    Where-Object LastWriteTime -lt $grens |
    Select-Object FullName, LastWriteTime, @{n='MB';e={[math]::Round($_.Length/1MB,1)}}
```

Controleer of de lijst echt alleen oude logbestanden bevat en niet iets anders.

## Stap 2: droog testen met -WhatIf

```powershell safe
Get-ChildItem -Path $map -Recurse -File -Filter *.log |
    Where-Object LastWriteTime -lt $grens |
    Remove-Item -WhatIf
```

```text output
What if: Performing the operation "Remove File" on target "D:\Logs\App\2026-01-02.log".
```

`-WhatIf` voert niets uit; het toont wat er zou gebeuren. Daarom heeft dit blok de vlag `safe`.

## Stap 3: uitvoeren

```powershell danger
Get-ChildItem -Path $map -Recurse -File -Filter *.log |
    Where-Object LastWriteTime -lt $grens |
    Remove-Item
```

Verwijderde bestanden gaan niet naar de prullenbak. Voeg `-Confirm` toe om per bestand te bevestigen.

## Meten wat je vrijmaakt

```powershell safe
$oude = Get-ChildItem -Path $map -Recurse -File -Filter *.log | Where-Object LastWriteTime -lt $grens
'{0} bestanden, {1:N1} GB' -f $oude.Count, (($oude | Measure-Object Length -Sum).Sum / 1GB)
```

## Een compleet script met log

```powershell danger
param(
    [string]$Map = 'D:\Logs\App',
    [int]$Dagen = 30,
    [switch]$Uitvoeren
)
$ErrorActionPreference = 'Stop'
if (-not (Test-Path $Map)) { throw "Map bestaat niet: $Map" }
if ($Map.TrimEnd('\').Length -le 3) { throw "Weigert een hoofdmap: $Map" }

$grens = (Get-Date).AddDays(-$Dagen)
$oude  = Get-ChildItem -Path $Map -Recurse -File -Filter *.log | Where-Object LastWriteTime -lt $grens
foreach ($f in $oude) {
    if ($Uitvoeren) { Remove-Item -LiteralPath $f.FullName; "Verwijderd: $($f.FullName)" }
    else            { "Zou verwijderen: $($f.FullName)" }
}
```

Standaard doet het script niets; pas met `-Uitvoeren` worden bestanden verwijderd. De controle tegen een hoofdmap voorkomt dat een lege of verkeerde variabele een hele schijf raakt.

## Veelvoorkomende fouten

- **Lege variabele in het pad**: `Remove-Item $map\*` met een lege `$map` raakt de huidige of hoofdmap. Controleer het pad voor je verwijdert.
- **`LastWriteTime` tegenover `CreationTime`**: kies bewust welke datum telt.
- **Bestanden in gebruik**: `Remove-Item` geeft een fout; het script stopt met `-ErrorAction Stop`. Laat het logging doen en ga door met `-ErrorAction Continue` als dat past.
- **Lege mappen blijven staan**: verwijder die in een aparte stap.
- **Geen rechten**: de taak draait onder een account zonder schrijfrechten op de map.

## Controle achteraf

Voer de zoekopdracht uit stap 1 nogmaals uit; het resultaat moet leeg zijn. Controleer de vrije ruimte en de logregel van het script.

## Waarschuwingen

> [!GEVAAR] Verwijderen met `Remove-Item` is niet terug te draaien. Test altijd eerst met `-WhatIf` en op een testmap.

> [!LET OP] Een retentieregel kan een wettelijke bewaartermijn raken. Stem de termijn af voor je automatisch opruimt.

---
id: powershell-compress-archive-logs-archiveren
title: Compress-Archive en Expand-Archive: logs en mappen archiveren
category: automatisering
subcategory: PowerShell
description: Bestanden en mappen zippen met Compress-Archive, uitpakken met Expand-Archive, een gedateerde archiefnaam maken en de bekende beperkingen.
kind: command
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: beginner
tech: [PowerShell]
tags: [compress-archive, expand-archive, zip, archiveren, back-up, logs, destinationpath, update, force, compressionlevel, 2gb, archiefnaam]
wp: [P2-K1-W2, B1-K2-W2]
related: [powershell-oude-bestanden-opruimen-whatif, geplande-taak-powershell, powershell-basis]
status: unverified
source: Microsoft Learn, Compress-Archive (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/powershell/ | unverified | niet live gecontroleerd
---
## Doel

Met `Compress-Archive` maak je een zipbestand van bestanden of mappen, bijvoorbeeld om logbestanden te bewaren voor je ze opruimt. `Expand-Archive` pakt het uit.

> [!VERIFIEER] In Windows PowerShell 5.1 geldt een grens voor de bestandsgrootte (rond 2 GB) en pad- en tijdstempelbeperkingen. Controleer dit in de documentatie voor jouw versie en gebruik bij grote archieven een ander hulpmiddel.

## Wanneer gebruik je dit?

- Je wilt een map met logs als een zip bewaren of versturen.
- Je wilt oude bestanden eerst archiveren en daarna pas verwijderen.
- Je wilt een uitgepakt archief snel beschikbaar maken.

## Een archief maken

```powershell change
$datum = Get-Date -Format 'yyyyMMdd'
Compress-Archive -Path 'D:\Logs\App\*' -DestinationPath "D:\Archief\app-logs-$datum.zip"
```

`-Path` met `\*` neemt de inhoud van de map; zonder `\*` komt de map zelf in het archief. Bestaat het doelarchief al, dan faalt de opdracht, tenzij je `-Update` (voegt toe en vervangt) of `-Force` (overschrijft) gebruikt.

```powershell danger
Compress-Archive -Path 'D:\Logs\App\*' -DestinationPath 'D:\Archief\app-logs.zip' -Force
```

Met `-Force` verlies je de oude inhoud van dat zipbestand.

## Compressieniveau

`-CompressionLevel` kent `Optimal`, `Fastest` en `NoCompression`. Voor al gecomprimeerde bestanden (zoals jpg of zip) levert hogere compressie niets op.

## Uitpakken

```powershell change
Expand-Archive -Path 'D:\Archief\app-logs-20260301.zip' -DestinationPath 'D:\Herstel\app-logs'
```

Bestaan er al bestanden met dezelfde naam, dan faalt de opdracht zonder `-Force`; met `-Force` worden ze overschreven.

## Inhoud bekijken zonder uitpakken

```powershell safe
Add-Type -AssemblyName System.IO.Compression.FileSystem
[IO.Compression.ZipFile]::OpenRead('D:\Archief\app-logs-20260301.zip').Entries | Select-Object FullName, Length
```

## Archiveren en daarna opruimen

Verwijder bronbestanden pas als het archief bestaat en niet leeg is:

```powershell danger
$zip = "D:\Archief\app-logs-$(Get-Date -Format yyyyMMdd).zip"
Compress-Archive -Path 'D:\Logs\App\*.log' -DestinationPath $zip -ErrorAction Stop
if ((Get-Item $zip).Length -gt 0) { Remove-Item 'D:\Logs\App\*.log' -WhatIf }
```

Verwijder `-WhatIf` pas nadat je het resultaat hebt gecontroleerd.

## Veelvoorkomende fouten

- **"The path ... already exists"**: het archief bestaat; kies een nieuwe naam met datum, of gebruik `-Update`.
- **Fout bij bestanden in gebruik**: een open logbestand kan niet worden gelezen door `Compress-Archive`. Archiveer alleen gesloten logs (bijvoorbeeld van gisteren).
- **Pad met speciale tekens**: gebruik `-LiteralPath` als het pad `[` of `]` bevat.
- **Te grote archieven in 5.1**: zie het voorbehoud hierboven.

## Controle achteraf

Controleer of het archief bestaat, de verwachte grootte heeft en open het testweg met de inhoudslijst of een uitpakbeurt.

## Waarschuwingen

> [!LET OP] Een zipbestand op dezelfde schijf is geen back-up. Kopieer het naar een andere locatie.

---
id: powershell-eventlog-rapport-script
title: Eventlog-rapport met Get-WinEvent: fouten en waarschuwingen per dag
category: automatisering
subcategory: PowerShell
description: Een script dat met Get-WinEvent en FilterHashtable fouten en waarschuwingen uit het System- en Application-log verzamelt, groepeert en als CSV exporteert.
kind: script
platform: Windows 10/11, Windows Server met PowerShell
difficulty: gemiddeld
tech: [PowerShell, Windows Event Log]
tags: [get-winevent, filterhashtable, eventlog, rapport, level, event id, export-csv, 4625, system log, application log, group-object, no events were found]
wp: [P2-K1-W2, B1-K2-W2]
related: [powershell-csv-json-xml-verwerken, powershell-foutafhandeling-try-catch, geplande-taak-powershell]
status: general
source: Microsoft Learn, Get-WinEvent (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/powershell/ | unverified | niet live gecontroleerd
---
## Doel

Een script dat dagelijks of wekelijks de belangrijkste fouten uit het Windows-eventlog samenvat. Zo zie je terugkerende problemen voordat gebruikers ze melden.

## Wanneer gebruik je dit?

- Je wilt een overzicht van fouten en waarschuwingen van de afgelopen 24 uur.
- Je zoekt een specifieke event-ID, zoals mislukte aanmeldingen.
- Je wilt het resultaat als CSV mailen of bewaren.

## Niveaus in het eventlog

| Level | Betekenis |
|---|---|
| 1 | Kritiek |
| 2 | Fout |
| 3 | Waarschuwing |
| 4 | Informatie |

## Fouten van de laatste 24 uur

```powershell safe
$filter = @{
    LogName   = 'System', 'Application'
    Level     = 1, 2
    StartTime = (Get-Date).AddDays(-1)
}
Get-WinEvent -FilterHashtable $filter -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, LogName, Id, ProviderName, @{n='Bericht';e={($_.Message -split "`n")[0]}} |
    Sort-Object TimeCreated -Descending |
    Select-Object -First 20
```

`-FilterHashtable` filtert aan de bron en is veel sneller dan alles ophalen en daarna met `Where-Object` filteren. Als er geen events zijn, geeft `Get-WinEvent` een fout "No events were found that match the specified selection criteria"; `-ErrorAction SilentlyContinue` onderdrukt die.

## Samenvatting per bron en ID

```powershell safe
Get-WinEvent -FilterHashtable $filter -ErrorAction SilentlyContinue |
    Group-Object ProviderName, Id |
    Sort-Object Count -Descending |
    Select-Object -First 10 Count, Name
```

```text output
Count Name
----- ----
   37 Service Control Manager, 7023
   12 Microsoft-Windows-DistributedCOM, 10016
```

De uitvoer is een voorbeeld. Zoek een gevonden ID op in de documentatie of kennisbank voor je erop handelt.

## Mislukte aanmeldingen (Security-log)

```powershell safe
Get-WinEvent -FilterHashtable @{ LogName = 'Security'; Id = 4625; StartTime = (Get-Date).AddHours(-24) } -ErrorAction SilentlyContinue |
    Measure-Object | Select-Object Count
```

Het Security-log lezen vereist verhoogde rechten. Event-ID 4625 staat voor een mislukte aanmelding.

## Complete rapportage naar CSV

```powershell change
param([string]$Uitvoermap = 'D:\Rapporten', [int]$Uren = 24)
$ErrorActionPreference = 'Stop'
if (-not (Test-Path $Uitvoermap)) { New-Item -ItemType Directory -Path $Uitvoermap | Out-Null }

$filter = @{ LogName = 'System','Application'; Level = 1,2,3; StartTime = (Get-Date).AddHours(-$Uren) }
$events = Get-WinEvent -FilterHashtable $filter -ErrorAction SilentlyContinue

$bestand = Join-Path $Uitvoermap ("events-{0:yyyyMMdd-HHmm}.csv" -f (Get-Date))
$events | Select-Object TimeCreated, LogName, LevelDisplayName, Id, ProviderName, Message |
    Export-Csv -Path $bestand -NoTypeInformation -Encoding UTF8
"Geschreven: $bestand ($($events.Count) events)"
```

Het script wijzigt wel iets (maakt een map en een bestand aan), daarom `change`.

## Op een andere computer

Gebruik `-ComputerName SRV01` bij `Get-WinEvent` voor een externe computer, mits de firewall en de rechten dat toelaten.

## Veelvoorkomende fouten

- **Te veel events opgehaald**: filter altijd met `-FilterHashtable` en een tijdvenster.
- **Geen rechten voor het Security-log**: start PowerShell als beheerder.
- **Lege CSV**: geen events in het tijdvenster; dat is een geldig resultaat.
- **Berichttekst met regeleinden verstoort de CSV-weergave in Excel**: neem alleen de eerste regel mee zoals in het eerste voorbeeld.
- **Datumnotatie in de bestandsnaam met dubbele punten**: gebruik `HHmm` zonder dubbele punt.

## Controle achteraf

Open de CSV, controleer het aantal regels en vergelijk een steekproef met de Logboeken-console (Event Viewer).

## Waarschuwingen

> [!LET OP] Eventlogs kunnen gebruikersnamen en IP-adressen bevatten. Behandel het rapport als gevoelige data.

---
id: powershell-ad-rapportage-script
title: Active Directory-rapportage met PowerShell: inactieve accounts en wachtwoorden
category: automatisering
subcategory: PowerShell
description: Alleen-lezen rapportages over Active Directory: inactieve gebruikers, geblokkeerde accounts, wachtwoord-nooit-verloopt, groepsleden en export naar CSV.
kind: script
platform: Windows Server met Active Directory, RSAT, PowerShell
difficulty: gemiddeld
tech: [PowerShell, Active Directory]
tags: [active directory, get-aduser, search-adaccount, lastlogondate, passwordneverexpires, inactieve accounts, get-adgroupmember, rapportage, rsat, csv, searchbase, lastlogontimestamp]
wp: [P2-K1-W2, B1-K2-W2]
related: [powershell-gebruikers-uit-csv, powershell-csv-json-xml-verwerken, powershell-pipeline-objects-select-where]
status: general
source: Microsoft Learn, ActiveDirectory-module (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/powershell/module/activedirectory/ | unverified | niet live gecontroleerd
---
## Doel

Regelmatige rapportages helpen om opschoning en beveiligingscontroles te doen: wie is al maanden niet ingelogd, wiens wachtwoord verloopt nooit, wie is geblokkeerd. Alle opdrachten hieronder lezen alleen.

## Wanneer gebruik je dit?

- Een audit vraagt om een lijst met inactieve accounts.
- Je wilt geblokkeerde accounts of accounts met een nooit-verlopend wachtwoord zien.
- Je wilt de leden van een beheergroep controleren.

## Voorbereiding

De cmdlets komen uit de module `ActiveDirectory` (onderdeel van RSAT of de AD DS-tools).

```powershell safe
Import-Module ActiveDirectory
Get-Command -Module ActiveDirectory | Measure-Object
```

## Inactieve gebruikers

```powershell safe
$grens = (Get-Date).AddDays(-90)
Get-ADUser -Filter 'Enabled -eq $true' -Properties LastLogonDate, PasswordLastSet |
    Where-Object { $_.LastLogonDate -lt $grens } |
    Select-Object Name, SamAccountName, LastLogonDate, PasswordLastSet |
    Sort-Object LastLogonDate
```

`LastLogonDate` komt uit het gerepliceerde attribuut `lastLogonTimestamp` en loopt tot ongeveer twee weken achter. Gebruik het dus niet voor een exacte laatste aanmelding. Gebruikers die nooit zijn ingelogd hebben een lege waarde en vallen met de vergelijking hierboven niet altijd in de lijst; behandel ze apart.

Een kortere variant:

```powershell safe
Search-ADAccount -AccountInactive -TimeSpan 90.00:00:00 -UsersOnly | Select-Object Name, LastLogonDate
```

## Geblokkeerde en uitgeschakelde accounts

```powershell safe
Search-ADAccount -LockedOut | Select-Object Name, SamAccountName
Search-ADAccount -AccountDisabled -UsersOnly | Select-Object Name, SamAccountName
```

## Wachtwoord verloopt nooit

```powershell safe
Get-ADUser -Filter 'PasswordNeverExpires -eq $true -and Enabled -eq $true' -Properties PasswordNeverExpires |
    Select-Object Name, SamAccountName
```

Voor serviceaccounts is dit soms bewust; voor gewone gebruikers meestal niet.

## Groepsleden

```powershell safe
Get-ADGroupMember -Identity 'Domain Admins' -Recursive | Select-Object Name, SamAccountName, objectClass
```

`-Recursive` loopt ook door geneste groepen.

## Beperken tot een OU

```powershell safe
Get-ADUser -Filter * -SearchBase 'OU=Medewerkers,DC=bedrijf,DC=local' -Properties Department |
    Group-Object Department -NoElement
```

Vervang het pad door de eigen domeinnaam. Een `-Filter *` over een groot domein kan lang duren; beperk de zoekopdracht met `-SearchBase` of het filter.

## Rapport naar CSV

```powershell change
$bestand = "D:\Rapporten\ad-inactief-{0:yyyyMMdd}.csv" -f (Get-Date)
Search-ADAccount -AccountInactive -TimeSpan 90.00:00:00 -UsersOnly |
    Select-Object Name, SamAccountName, Enabled, LastLogonDate, DistinguishedName |
    Export-Csv -Path $bestand -NoTypeInformation -Encoding UTF8
```

## Veelvoorkomende fouten

- **"The term 'Get-ADUser' is not recognized"**: module ontbreekt; installeer RSAT of de AD-tools.
- **Zoekopdracht traag**: te breed filter of te veel properties. Vraag alleen `-Properties` op die je nodig hebt.
- **Filter met `-Filter { ... }` en variabelen geeft fouten**: gebruik een tekstfilter zoals in de voorbeelden of bouw het filter bewust op.
- **Lijst bevat serviceaccounts**: een inactieve serviceaccount kan nog gebruikt worden door een taak. Controleer voor je wat uitschakelt.
- **Geen rechten**: lezen kan met gewone domeinrechten, maar sommige attributen vereisen meer.

## Controle achteraf

Controleer een paar accounts in `Active Directory-gebruikers en -computers` (dsa.msc) en vergelijk de waarden met het rapport.

## Waarschuwingen

> [!WAARSCHUWING] Gebruik een inactiviteitsrapport nooit rechtstreeks om accounts uit te schakelen of te verwijderen. Laat de eigenaren eerst bevestigen en schakel eerst uit voor je verwijdert.

---
id: powershell-invoke-webrequest-downloaden-controleren
title: Invoke-WebRequest: downloaden, statuscodes en een eenvoudige URL-controle
category: automatisering
subcategory: PowerShell
description: Met Invoke-WebRequest bestanden downloaden, headers meesturen, de statuscode en responsetijd lezen en een eenvoudig health-checkscript schrijven, met verschillen tussen PowerShell 5.1 en 7.
kind: script
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gemiddeld
tech: [PowerShell, HTTP]
tags: [invoke-webrequest, iwr, invoke-restmethod, download, outfile, statuscode, headers, timeoutsec, usebasicparsing, tls 1.2, health check, progresspreference, skiphttperrorcheck]
wp: [P2-K1-W2, B1-K3-W2]
related: [powershell-rest-json, rest-api-headers-auth-curl-postman, http-statuscodes-rest]
status: unverified
source: Microsoft Learn, Invoke-WebRequest (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/powershell/ | unverified | niet live gecontroleerd
---
## Doel

`Invoke-WebRequest` haalt webinhoud op en geeft het volledige antwoord terug (statuscode, headers, inhoud). Voor JSON-API's is `Invoke-RestMethod` handiger; zie het artikel over REST en JSON. Dit artikel richt zich op downloaden en controleren.

> [!VERIFIEER] Het gedrag bij HTTP-fouten, de schakelaar `-UseBasicParsing` en de TLS-instellingen verschillen tussen Windows PowerShell 5.1 en PowerShell 7. Test op jouw versie.

## Wanneer gebruik je dit?

- Je moet een bestand downloaden in een script.
- Je wilt controleren of een website of API bereikbaar is en wat de statuscode is.
- Je wilt headers of een token meesturen.

## Een pagina of bestand ophalen

```powershell safe
$r = Invoke-WebRequest -Uri 'https://example.com' -UseBasicParsing -TimeoutSec 15
$r.StatusCode
$r.Headers['Content-Type']
```

```text output
200
text/html; charset=UTF-8
```

`-UseBasicParsing` voorkomt in Windows PowerShell 5.1 dat Internet Explorer-onderdelen nodig zijn; in PowerShell 7 is de schakelaar overbodig. `example.com` is een gereserveerd voorbeelddomein.

## Downloaden naar een bestand

```powershell change
Invoke-WebRequest -Uri 'https://example.com/bestand.zip' -OutFile 'D:\Downloads\bestand.zip' -UseBasicParsing
```

Een download met voortgangsbalk is in Windows PowerShell 5.1 vaak traag. Met `$ProgressPreference = 'SilentlyContinue'` voor de aanroep gaat het meestal sneller.

Controleer een gedownload bestand altijd met een hash als de leverancier die publiceert:

```powershell safe
Get-FileHash 'D:\Downloads\bestand.zip' -Algorithm SHA256
```

## Headers en token meesturen

```powershell safe
$headers = @{ Authorization = "Bearer $env:API_TOKEN"; Accept = 'application/json' }
Invoke-WebRequest -Uri 'https://api.voorbeeld.nl/v1/health' -Headers $headers -UseBasicParsing
```

Zet het token in een omgevingsvariabele of een secretstore; zet het niet in het script.

## Een eenvoudige controle op bereikbaarheid

```powershell safe
function Test-Url {
    param([string]$Url, [int]$Timeout = 10)
    $sw = [Diagnostics.Stopwatch]::StartNew()
    try {
        $r = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec $Timeout
        [pscustomobject]@{ Url = $Url; Status = [int]$r.StatusCode; Ms = $sw.ElapsedMilliseconds; Fout = $null }
    }
    catch {
        [pscustomobject]@{ Url = $Url; Status = $null; Ms = $sw.ElapsedMilliseconds; Fout = $_.Exception.Message }
    }
}
Test-Url -Url 'https://example.com'
```

Een HTTP-fout (zoals 404 of 500) veroorzaakt in Windows PowerShell 5.1 en ook in PowerShell 7 standaard een uitzondering; in PowerShell 7 kun je `-SkipHttpErrorCheck` gebruiken om het antwoord toch te krijgen.

## TLS-fouten in oudere omgevingen

Een fout als "Could not create SSL/TLS secure channel" duidt vaak op een server die alleen TLS 1.2 of nieuwer accepteert terwijl de client oudere protocollen probeert. In Windows PowerShell 5.1 op oudere .NET-versies kan dit worden opgelost door TLS 1.2 in te stellen voor de huidige sessie:

```powershell change
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
```

Dit geldt alleen voor de huidige sessie en wijzigt geen systeeminstelling.

## Veelvoorkomende fouten

- **Script hangt**: geen `-TimeoutSec`. Zet altijd een time-out.
- **401 of 403**: token of recht ontbreekt; zie het artikel over HTTP-headers en authenticatie.
- **Certificaatfout**: los de certificaatketen of de systeemtijd op; schakel validatie niet uit in productie.
- **Proxy**: in een bedrijfsnetwerk kan een proxy nodig zijn (`-Proxy` of `-ProxyUseDefaultCredentials`).
- **Inhoud als tekst verwacht**: `.Content` is tekst of bytes; gebruik `Invoke-RestMethod` om JSON direct als objecten te krijgen.

## Controle achteraf

Controleer de statuscode, de bestandsgrootte en de hash van een download. Bij een health-check: draai het twee keer en controleer dat een gestopte service een fout geeft.

## Waarschuwingen

> [!WAARSCHUWING] Download en voer geen scripts of installers uit van een onbetrouwbare bron. Controleer hash en uitgever.

---
id: regex-powershell-bash-praktijk
title: Reguliere expressies in PowerShell en Bash: -match, Select-String, grep -E en sed
category: automatisering
subcategory: Regex
description: Praktische regex-voorbeelden in PowerShell (-match, -replace, Select-String, [regex]) en Bash (grep -E, [[ =~ ]], sed -E), met IP-adressen uit logs halen en veelgemaakte fouten.
kind: reference
platform: Windows PowerShell 5.1 / PowerShell 7, Bash (Linux)
difficulty: gemiddeld
tech: [PowerShell, Bash, regex]
tags: [regex, reguliere expressie, -match, -replace, -split, select-string, matches, named group, grep -E, grep -o, bash_rematch, sed -E, ip-adres, logbestand, greedy, lazy, cmatch]
wp: [P2-K1-W2, B1-K2-W2]
related: [regex-reguliere-expressies-beheer, bash-tekstverwerking-awk-sed-cut, powershell-pipeline-objects-select-where]
status: general
source: Microsoft Learn about_Regular_Expressions en GNU grep handleiding (hoofdpagina's, niet live gecontroleerd) | https://learn.microsoft.com/powershell/ | unverified | niet live gecontroleerd
---
## Doel

Het algemene regex-artikel legt de syntax uit. Dit artikel laat zien hoe je regex in PowerShell en in Bash toepast op beheerwerk, zoals gegevens uit logbestanden halen.

## Wanneer gebruik je dit?

- Je zoekt IP-adressen, foutcodes of e-mailadressen in een logbestand.
- Je wilt tekst in een bestand of variabele op patroon vervangen.
- Je moet uit een regel een deel (bijvoorbeeld een gebruikersnaam) halen.

## PowerShell

### -match, $Matches en benoemde groepen

```powershell safe
$regel = 'Failed password for admin from 10.0.0.5 port 22'
if ($regel -match 'for (?<gebruiker>\w+) from (?<ip>\d{1,3}(\.\d{1,3}){3})') {
    $Matches['gebruiker']
    $Matches['ip']
}
```

```text output
admin
10.0.0.5
```

`-match` is standaard niet hoofdlettergevoelig; `-cmatch` is dat wel. Bij een enkele tekst vult `-match` de variabele `$Matches`. Op een array filtert `-match` de elementen en vult hij `$Matches` niet.

### Zoeken in bestanden met Select-String

```powershell safe
Select-String -Path .\app.log -Pattern 'ERROR|FATAL' | Select-Object -First 10 LineNumber, Line
Select-String -Path .\app.log -Pattern '\d{1,3}(\.\d{1,3}){3}' -AllMatches |
    ForEach-Object { $_.Matches.Value } | Sort-Object -Unique
```

`Select-String` is vergelijkbaar met `grep`. Met `-AllMatches` krijg je alle treffers per regel.

### Vervangen en splitsen

```powershell safe
'srv01.bedrijf.local' -replace '\.bedrijf\.local$', ''
'a,b;c' -split '[,;]'
```

`-replace` gebruikt regex; wil je een letterlijke punt, escape hem met `\.`. In de vervanging verwijs je met `$1` naar een groep (let op dat je de tekenreeks tussen enkele aanhalingstekens zet, anders leest PowerShell `$1` als variabele).

### Het .NET-object

```powershell safe
[regex]::Matches('a1b22c333', '\d+') | ForEach-Object Value
```

## Bash

### grep -E en -o

```bash safe
grep -E 'ERROR|FATAL' /var/log/app.log | head
grep -oE '([0-9]{1,3}\.){3}[0-9]{1,3}' /var/log/auth.log | sort | uniq -c | sort -rn | head
```

`-E` schakelt de uitgebreide regex in, `-o` toont alleen het gevonden deel. De tweede regel telt de meest voorkomende IP-adressen in het log.

```text output
  41 203.0.113.9
  17 198.51.100.4
```

De adressen zijn documentatievoorbeelden. In `grep -E` bestaat `\d` niet; schrijf `[0-9]`. GNU grep kent `-P` voor Perl-regex, waar `\d` wel werkt, maar dat is niet overal beschikbaar.

### [[ =~ ]] met BASH_REMATCH

```bash safe
regel='Failed password for admin from 10.0.0.5 port 22'
if [[ $regel =~ for\ ([a-z]+)\ from\ ([0-9.]+) ]]; then
  echo "gebruiker=${BASH_REMATCH[1]} ip=${BASH_REMATCH[2]}"
fi
```

Zet het patroon niet tussen aanhalingstekens in `[[ ... =~ ... ]]`, anders wordt het letterlijk vergeleken. Een patroon met spaties kun je in een variabele zetten.

### sed -E

```bash change
sed -E 's/([0-9]{1,3}\.){3}[0-9]{1,3}/X.X.X.X/g' app.log > app-geanonimiseerd.log
```

Dit schrijft een nieuw bestand en laat het origineel ongemoeid. Met `sed -i` pas je het bestand ter plekke aan; maak dan eerst een kopie.

## Veelvoorkomende fouten

- **Greedy matching**: `.*` pakt zo veel mogelijk. Gebruik `.*?` (PowerShell) of een negatieve klasse zoals `[^"]*`.
- **Punt niet geescaped**: `10.0.0.5` als patroon matcht ook `10a0b0c5`. Escape met `\.`.
- **IP-patroon is geen validatie**: `\d{1,3}` accepteert ook 999. Voor echte validatie gebruik je een parser (`[ipaddress]::TryParse`).
- **Verschil tussen systemen**: POSIX-regex, .NET en PCRE verschillen in details. Test in de omgeving waar het draait.
- **Aanhalingstekens**: in PowerShell gebruik je enkele aanhalingstekens voor regex, zodat `$` en `\` niet worden geinterpreteerd.

## Controle achteraf

Test het patroon op een kleine set voorbeeldregels met zowel treffers als niet-treffers en tel de resultaten.

## Waarschuwingen

> [!TIP] Bouw een regex stap voor stap op en test elke stap; een lang patroon in een keer schrijven geeft zelden het gewenste resultaat.

---
id: python-systeembeheerscript-argparse-logging-psutil
title: Python-beheerscript met argparse, logging en psutil
category: automatisering
subcategory: Python
description: Een compleet voorbeeldscript voor schijfcontrole met commandoregelargumenten (argparse), logging, exitcodes en psutil, plus de conventies voor een betrouwbaar beheerscript.
kind: script
platform: Python 3 op Windows en Linux
difficulty: gemiddeld
tech: [Python, psutil]
tags: [python, argparse, logging, psutil, disk_usage, cpu_percent, virtual_memory, exitcode, sys.exit, beheerscript, monitoring, venv, pip, schijfruimte]
wp: [P2-K1-W2, B1-K2-W2]
related: [python-systeembeheer, python-venv-pip-requests-json, exitcodes-foutafhandeling, powershell-logging-transcript-functies]
status: general
source: Python documentatie: argparse en logging (hoofdpagina, niet live gecontroleerd) | https://docs.python.org/3/ | unverified | niet live gecontroleerd
---
## Doel

Een beheerscript moet zich gedragen als elk ander opdrachtregelprogramma: argumenten, bruikbare uitvoer, logbestand en een exitcode waar een planner of monitoringtool iets mee kan. Python's standaardbibliotheek (`argparse`, `logging`) plus het pakket `psutil` dekt dat.

## Wanneer gebruik je dit?

- Je wilt een controle (schijf, geheugen, processor) die op Windows en Linux hetzelfde werkt.
- Je plant het script met cron, systemd of Taakplanner en wilt een exitcode terug.
- Je wilt een script met `--help` en vaste opties in plaats van hardcoded waarden.

## Installatie van psutil

`psutil` is geen onderdeel van Python zelf. Installeer het bij voorkeur in een virtuele omgeving.

```bash change
python3 -m venv .venv
. .venv/bin/activate
pip install psutil
```

Op Windows activeer je met `.venv\Scripts\activate`. Zie het artikel over venv en pip voor de details.

## Het script

```python safe
#!/usr/bin/env python3
"""Controleert het schijfgebruik van een pad en geeft een exitcode terug."""
import argparse
import logging
import sys

import psutil


def parse_args():
    p = argparse.ArgumentParser(description="Controleer schijfgebruik")
    p.add_argument("pad", nargs="?", default="/", help="pad of schijf, bijvoorbeeld / of C:\\")
    p.add_argument("--drempel", type=int, default=80, help="waarschuwing vanaf dit percentage")
    p.add_argument("--logbestand", help="schrijf het log naar dit bestand")
    p.add_argument("-v", "--verbose", action="store_true", help="meer detail")
    return p.parse_args()


def main():
    a = parse_args()
    logging.basicConfig(
        filename=a.logbestand,
        level=logging.DEBUG if a.verbose else logging.INFO,
        format="%(asctime)s %(levelname)s %(message)s",
    )
    try:
        gebruik = psutil.disk_usage(a.pad)
    except FileNotFoundError:
        logging.error("Pad niet gevonden: %s", a.pad)
        return 2

    logging.info("%s: %.1f%% gebruikt, %.1f GB vrij", a.pad, gebruik.percent, gebruik.free / 1024**3)
    if gebruik.percent >= a.drempel:
        logging.warning("Drempel van %d%% overschreden op %s", a.drempel, a.pad)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
```

Het script leest alleen; er wordt niets op het systeem gewijzigd (behalve dat een logbestand wordt geschreven als je dat opgeeft).

## Gebruiken

```bash safe
python3 schijfcheck.py / --drempel 85 -v
python3 schijfcheck.py /var --logbestand /var/log/schijfcheck.log
echo $?
```

```text output
2026-03-02 09:15:01,223 INFO /: 62.4% gebruikt, 71.3 GB vrij
0
```

De getallen zijn een voorbeeld. Zonder `--logbestand` gaat het log naar de standaardfoutuitvoer (stderr).

## Exitcodes

| Code | Betekenis in dit script |
|---|---|
| 0 | Alles in orde |
| 1 | Drempel overschreden |
| 2 | Fout (pad niet gevonden) |

Leg de betekenis van exitcodes vast in de documentatie, zodat een planner of monitoringtool er iets mee kan.

## Andere metingen met psutil

```python safe
import psutil
print(psutil.cpu_percent(interval=1))
print(psutil.virtual_memory().percent)
for p in psutil.process_iter(["pid", "name"]):
    pass
```

`cpu_percent` heeft een meetinterval nodig; zonder `interval` geeft de eerste aanroep een betekenisloze waarde.

## Veelvoorkomende fouten

- **`ModuleNotFoundError: No module named 'psutil'`**: pakket niet geinstalleerd in de omgeving waarmee het script draait. Een geplande taak gebruikt soms een andere Python dan jouw terminal.
- **Windows-pad met enkele backslash**: schrijf `C:\\` of gebruik een raw string `r"C:\"`-variant zorgvuldig; het laatste teken `\` in een raw string geeft een fout.
- **`print` in plaats van `logging`**: output gaat verloren in een geplande taak. Gebruik `logging` met een bestand.
- **`sys.exit` ontbreekt**: het script geeft altijd 0 terug, ook bij een fout.
- **Wachtwoorden in argumenten**: ze verschijnen in de procesvermelding. Lees geheimen uit een omgevingsvariabele of secretstore.

## Controle achteraf

Draai het script met een bewust lage drempel (`--drempel 1`) en controleer dat exitcode 1 verschijnt, en met een niet-bestaand pad voor exitcode 2.

## Waarschuwingen

> [!TIP] Pin de versie van `psutil` in een `requirements.txt` zodat het script op elke server hetzelfde werkt.

---
id: cron-versus-systemd-timer
title: cron of systemd-timer: taken plannen op Linux
category: automatisering
subcategory: Linux scheduling
description: Verschillen tussen cron en systemd-timers, met voorbeelden van crontab-regels en een service-plus-timer, logging via journalctl en veelgemaakte fouten.
kind: reference
platform: Linux met systemd
difficulty: gemiddeld
tech: [Linux, cron, systemd]
tags: [cron, crontab, systemd timer, timer unit, oncalendar, persistent, journalctl, systemctl list-timers, systemd-analyze calendar, oneshot, geplande taak, scheduling, @reboot]
wp: [P2-K1-W2, B1-K2-W2]
related: [bash-backup-cron, bash-scriptbasis, linux-systemd-timers-naast-cron]
status: general
source: systemd.timer en crontab man-pagina's (hoofdpagina, niet live gecontroleerd) | https://www.freedesktop.org/software/systemd/man/ | unverified | niet live gecontroleerd
---
## Doel

Op Linux plan je terugkerende taken met cron of met systemd-timers. Beide werken; ze hebben andere sterke punten. Dit artikel zet ze naast elkaar met werkende voorbeelden.

## Wanneer gebruik je dit?

- Je wilt een back-upscript elke nacht laten draaien.
- Een geplande taak draait niet en je weet niet waarom.
- Je moet kiezen tussen cron en een timer voor een nieuwe taak.

## Vergelijking

| Onderwerp | cron | systemd-timer |
|---|---|---|
| Configuratie | Een regel in een crontab | Twee unitbestanden: `.service` en `.timer` |
| Gemiste runs na uitval | Worden overgeslagen | Met `Persistent=true` ingehaald bij het opstarten |
| Logging | Mail of eigen omleiding | Automatisch in het journal (`journalctl`) |
| Afhankelijkheden en omgeving | Minimale omgeving | Volledige unit-opties (gebruiker, werkmap, afhankelijkheden) |
| Eenvoud | Een regel | Meer bestanden |
| Overzicht | `crontab -l` | `systemctl list-timers` |

## cron

```bash safe
crontab -l
```

Bewerken met `crontab -e`. Een regel bestaat uit vijf tijdvelden en een commando:

```text change
# min uur dag maand weekdag  commando
30 2 * * *   /usr/local/bin/backup.sh >> /var/log/backup.log 2>&1
*/15 * * * * /usr/local/bin/check.sh
@reboot      /usr/local/bin/start-iets.sh
```

De eerste regel draait elke nacht om 02:30. `*/15` is elke 15 minuten. `>> log 2>&1` bewaart zowel uitvoer als fouten.

Let op de valkuilen van cron:

- De omgeving is minimaal (kort `PATH`). Gebruik volledige paden in scripts en commando's.
- Een `%` in een crontab-regel heeft een speciale betekenis; schrijf `\%`.
- Zonder omleiding wordt uitvoer gemaild naar de gebruiker (als mail is ingesteld) of gaat verloren.
- Het script moet uitvoerbaar zijn (`chmod +x`).

## systemd-timer

Een service die de taak uitvoert:

```ini change
# /etc/systemd/system/backup.service
[Unit]
Description=Nachtelijke back-up

[Service]
Type=oneshot
ExecStart=/usr/local/bin/backup.sh
```

Een timer die de service start:

```ini change
# /etc/systemd/system/backup.timer
[Unit]
Description=Nachtelijke back-up plannen

[Timer]
OnCalendar=*-*-* 02:30:00
Persistent=true

[Install]
WantedBy=timers.target
```

Activeren:

```bash change admin
sudo systemctl daemon-reload
sudo systemctl enable --now backup.timer
```

Controleren en logs lezen:

```bash safe
systemctl list-timers --all
systemctl status backup.timer
journalctl -u backup.service --since today
systemd-analyze calendar "*-*-* 02:30:00"
```

`systemd-analyze calendar` toont wanneer een kalenderuitdrukking de volgende keer afgaat; handig om de syntax te controleren. De taak direct uitproberen kan met:

```bash change admin
sudo systemctl start backup.service
```

## Welke kiezen?

- **Gebruik cron** voor eenvoudige, losse taken en op systemen zonder systemd.
- **Gebruik een timer** als je logging, afhankelijkheden, het inhalen van gemiste runs of resourcebeperkingen nodig hebt.
- Mix niet voor dezelfde taak; dan draait hij dubbel.

## Veelvoorkomende fouten

- **Taak draait in cron niet maar handmatig wel**: omgeving verschilt (PATH, werkmap). Gebruik volledige paden.
- **Geen logs**: uitvoer niet omgeleid in cron, of de timer-service faalt (kijk in `journalctl -u`).
- **Timer doet niets**: de timer is niet geactiveerd (`enable --now`) of de unitbestanden zijn niet herladen (`daemon-reload`).
- **Dubbele uitvoering**: dezelfde taak staat zowel in cron als in een timer, of een run duurt langer dan het interval. Gebruik een lockbestand (bijvoorbeeld `flock`).
- **Tijdzone**: de taak draait op servertijd. Controleer met `timedatectl`.

## Controle achteraf

Wacht een run af of start de service handmatig, controleer de exitstatus en de logregel, en controleer dat het resultaat (bijvoorbeeld het back-upbestand) er is.

## Waarschuwingen

> [!LET OP] Een geplande taak draait vaak als root of met verhoogde rechten. Houd het script strak beveiligd (geen schrijfrechten voor anderen) en test eerst handmatig.

---
id: windows-taakplanner-troubleshooting
title: Windows Taakplanner: taak draait niet of faalt (troubleshooting)
category: automatisering
subcategory: Windows scheduling
description: Een stappenplan om geplande taken op Windows te onderzoeken: laatste resultaat, rechten, werkmap, accounttype en het Taakplanner-log, met PowerShell-commando's.
kind: troubleshooting
platform: Windows 10/11, Windows Server
difficulty: gemiddeld
tech: [Windows, Task Scheduler, PowerShell]
tags: [taakplanner, task scheduler, get-scheduledtask, get-scheduledtaskinfo, lasttaskresult, 0x1, 0x41301, 0x80070005, start in, run whether user is logged on, log on as a batch job, geplande taak, schtasks, operational log]
wp: [B1-K2-W2, P2-K1-W2]
related: [geplande-taak-powershell, powershell-secrets-credentials, exitcodes-foutafhandeling]
status: unverified
source: Microsoft Learn, Task Scheduler (hoofdpagina, niet live gecontroleerd) | https://learn.microsoft.com/windows/win32/taskschd/task-scheduler-start-page | unverified | niet live gecontroleerd
---
## Doel

Een geplande taak die niet draait of mislukt is een klassieker. Dit artikel geeft een vaste volgorde om de oorzaak te vinden, van status tot logboek.

> [!VERIFIEER] De betekenis van resultaatcodes hieronder is uit het geheugen opgenomen. Controleer ze in de documentatie voor je ze in een rapport of beslissing gebruikt.

## Wanneer gebruik je dit?

- De taak staat klaar maar draait niet op het verwachte tijdstip.
- Het resultaat is een andere waarde dan `0x0`.
- De taak werkt handmatig in PowerShell, maar niet via de planner.

## Stap 1: status en laatste resultaat

```powershell safe
Get-ScheduledTask -TaskName 'Nachtelijke back-up' | Get-ScheduledTaskInfo |
    Select-Object TaskName, LastRunTime, LastTaskResult, NextRunTime, NumberOfMissedRuns
```

```text output
TaskName             LastRunTime         LastTaskResult NextRunTime
--------             -----------         -------------- -----------
Nachtelijke back-up  2-3-2026 02:30:00                1 3-3-2026 02:30:00
```

Het resultaat `0` betekent dat de taak zonder fout is afgerond. Een getal als `1` komt meestal uit het programma zelf (exitcode van het script). Codes die met `0x8007` beginnen zijn Windows-fouten.

| Waarde | Gebruikelijke betekenis |
|---|---|
| `0x0` | Gelukt |
| `0x1` | Het programma gaf exitcode 1 (algemene fout van het script) |
| `0x41301` | De taak draait op dit moment |
| `0x41303` | De taak is nog niet gedraaid |
| `0x80070002` | Bestand niet gevonden (pad klopt niet) |
| `0x80070005` | Toegang geweigerd |
| `0x8007010B` | Map ongeldig (bijvoorbeeld "Starten in" ontbreekt of klopt niet) |

## Stap 2: het logboek

Het geschiedenislogboek van de planner staat uit als het niet is ingeschakeld. Bekijk het in de Taakplanner (tabblad Geschiedenis) of via Logboeken onder `Microsoft-Windows-TaskScheduler/Operational`.

```powershell safe
Get-WinEvent -LogName 'Microsoft-Windows-TaskScheduler/Operational' -MaxEvents 30 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, Message
```

Is de geschiedenis uitgeschakeld, dan staan er geen of weinig gebeurtenissen. Schakel hem in vanuit de Taakplanner-console.

## Stap 3: de actie controleren

Vaak ligt het aan het commando in de actie. Een betrouwbare vorm voor een PowerShell-script:

- Programma: `powershell.exe`
- Argumenten: `-NoProfile -ExecutionPolicy Bypass -File "C:\Scripts\backup.ps1"`
- Starten in: `C:\Scripts`

Gebruik volledige paden. Relatieve paden en netwerkstations (`Z:`) bestaan niet voor een taak die buiten jouw sessie draait; gebruik een UNC-pad.

> [!LET OP] `-ExecutionPolicy Bypass` omzeilt de uitvoeringsbeleid voor dit proces. Gebruik liever een ondertekend script of een passend beleid als jouw organisatie dat vereist.

## Stap 4: account en rechten

- **"Uitvoeren of de gebruiker is aangemeld of niet"**: de taak draait zonder interactieve sessie. Vensters of invoer werken dan niet.
- **Het account heeft het recht "Aanmelden als batchtaak" nodig**; ontbreekt dat, dan start de taak niet.
- **Wachtwoord veranderd**: bij een taak met een opgeslagen wachtwoord stopt de taak na een wachtwoordwijziging. Gebruik waar mogelijk een beheerd serviceaccount (gMSA) zonder wachtwoordbeheer.
- **Hoogste bevoegdheden**: voor een taak die beheerrechten nodig heeft, moet "Met de hoogste bevoegdheden uitvoeren" aan staan.

## Stap 5: handmatig testen

```powershell change
Start-ScheduledTask -TaskName 'Nachtelijke back-up'
Get-ScheduledTask -TaskName 'Nachtelijke back-up' | Get-ScheduledTaskInfo | Select-Object LastRunTime, LastTaskResult
```

Start eerst de taak vanuit de planner en niet uit je eigen sessie. Het verschil tussen een handmatige en een geplande run wijst vaak naar rechten, omgeving of paden.

## Veelvoorkomende fouten

- **Scriptpad bevat spaties zonder aanhalingstekens**: de planner splitst het commando.
- **Het script schrijft niet naar een log**: zonder log weet je niet wat er misging. Laat het script zelf een logbestand schrijven.
- **De taak draait op het juiste moment maar de computer sliep**: stel in dat de taak zo snel mogelijk draait na een gemiste start, en overweeg wakker maken.
- **Dubbele taken**: een tweede, oude taak met dezelfde actie. Controleer de lijst met `Get-ScheduledTask`.
- **Netwerkafhankelijkheid**: de taak start voordat het netwerk er is. Stel een vertraging of een voorwaarde in.

## Controle achteraf

Controleer `LastTaskResult = 0`, het resultaat van het script zelf (logbestand, back-upbestand) en de volgende geplande run.

## Waarschuwingen

> [!TIP] Laat elk script een eigen logbestand met tijdstempel schrijven; dat maakt problemen met de planner veel sneller te vinden.

---
id: veilig-scripten-checklist-idempotentie
title: Veilig scripten: idempotentie, logging en een checklist voor beheerscripts
category: automatisering
subcategory: Scriptkwaliteit
description: Principes en een checklist voor betrouwbare beheerscripts: idempotent schrijven, eerst droog testen, foutafhandeling, logging, geheimen, rechten en versiebeheer, met voorbeelden in PowerShell en Bash.
kind: reference
platform: PowerShell en Bash
difficulty: gemiddeld
tech: [PowerShell, Bash]
tags: [idempotent, idempotentie, veilig scripten, checklist, logging, whatif, dry-run, erroractionpreference, set -euo pipefail, secrets, least privilege, lockbestand, rollback, versiebeheer, review]
wp: [P2-K1-W2, P2-K2-W1]
related: [powershell-logging-transcript-functies, exitcodes-foutafhandeling, powershell-secrets-credentials, bash-script-signalen-opruimen-trap, powershell-shouldprocess-wijzigingen-veilig-uitvoeren]
status: general
source: Eigen beheerpraktijk en PowerShell/Bash documentatie (niet live gecontroleerd) | https://learn.microsoft.com/powershell/ | unverified | niet live gecontroleerd
---
## Doel

Een script dat een keer werkt is niet hetzelfde als een script dat je veilig elke nacht, op elke server en door een collega kunt laten draaien. Dit artikel bundelt de principes en een checklist.

## Wanneer gebruik je dit?

- Je schrijft een script dat configuratie of gebruikers wijzigt.
- Je beoordeelt het script van een collega voor het in productie gaat.
- Een script is een keer half uitgevoerd en je wilt het veilig opnieuw kunnen draaien.

## Idempotentie

Een idempotent script geeft hetzelfde eindresultaat als je het een of meerdere keren draait. Het controleert eerst de huidige toestand en wijzigt alleen wat nodig is.

```powershell change
$map = 'D:\Data\Rapporten'
if (-not (Test-Path -LiteralPath $map)) {
    New-Item -ItemType Directory -Path $map | Out-Null
}

if (-not (Get-LocalUser -Name 'svc-rapport' -ErrorAction SilentlyContinue)) {
    Write-Verbose 'Gebruiker bestaat niet; aanmaken is hier bewust niet uitgevoerd.'
}
```

```bash change
mkdir -p /srv/rapporten
id svc-rapport &>/dev/null || echo "gebruiker svc-rapport bestaat niet"
grep -qxF 'PermitRootLogin no' /etc/ssh/sshd_config.d/10-beheer.conf 2>/dev/null \
  || echo 'PermitRootLogin no' >> /etc/ssh/sshd_config.d/10-beheer.conf
```

De laatste regel voegt de instelling alleen toe als hij er nog niet staat. Pas het pad aan je distributie aan en controleer de sshd-configuratie met `sshd -t` voor je de service herlaadt.

Handige idempotente bouwstenen: `mkdir -p`, `ln -sfn`, `Test-Path`, `Get-*` voor `New-*`, `Set-*` in plaats van `Add-*`, en een declaratieve tool zoals Ansible voor grotere configuratie.

## Droog testen

- PowerShell: ondersteun `-WhatIf` (`[CmdletBinding(SupportsShouldProcess)]`) en test eerst daarmee.
- Bash: bouw een `--dry-run`-schakelaar die opdrachten alleen toont.
- Test op een testsysteem of een kopie van de data voor productie.

```bash safe
DRY_RUN=1
run() { if [ "${DRY_RUN:-0}" = 1 ]; then echo "[dry-run] $*"; else "$@"; fi; }
run rm -f /tmp/voorbeeld.tmp
```

## Foutafhandeling

```powershell safe
$ErrorActionPreference = 'Stop'
try {
    # acties
}
catch {
    Write-Error "Mislukt: $($_.Exception.Message)"
    exit 1
}
```

```bash safe
set -euo pipefail
```

`set -e` stopt bij een fout, `-u` bij een niet-gedefinieerde variabele en `pipefail` bij een fout in een pijplijn. Het gedrag heeft uitzonderingen (bijvoorbeeld binnen `if` en `||`); test dus bewust, en gebruik `|| true` als een fout verwacht wordt.

## Logging

Schrijf elke run met tijdstempel, wat er is gedaan en het resultaat naar een bestand (zie het artikel over logging en transcripts). Log wat je wijzigt, maar nooit wachtwoorden of tokens.

## Geheimen en rechten

- Zet geen wachtwoorden of sleutels in een script of in versiebeheer; gebruik een secretstore, een omgevingsvariabele of een beheerd account.
- Laat het script met zo weinig mogelijk rechten draaien (least privilege).
- Laat andere gebruikers niet kunnen schrijven aan het script of de map waarin het staat.

## Parallelle runs voorkomen

```bash safe
exec 9>/var/lock/mijnscript.lock
flock -n 9 || { echo "Script draait al"; exit 1; }
```

In PowerShell kun je een lockbestand of een `Mutex` gebruiken.

## Checklist voor je een script inzet

1. Doet het script wat het zegt, en is dat gedocumenteerd (doel, parameters, voorbeeld)?
2. Is het idempotent, of weet je precies wat een tweede run doet?
3. Is er een droge testmodus en heb je die gebruikt?
4. Worden fouten afgevangen en geeft het script een zinnige exitcode?
5. Is er een logbestand met tijdstempel, zonder geheimen?
6. Staan er geen wachtwoorden of tokens in de code?
7. Valideert het script invoer (paden, namen) en weigert het gevaarlijke waarden zoals een lege padvariabele?
8. Draait het met minimale rechten?
9. Is er een rollback of back-up voor destructieve acties?
10. Staat het in versiebeheer en heeft een collega het bekeken?
11. Is de planning (cron of Taakplanner) getest, inclusief wat er bij een fout gebeurt?
12. Weet iemand anders dan jij wat het doet en waar het staat?

## Veelvoorkomende fouten

- **Een lege variabele in een `rm`- of `Remove-Item`-pad**: valideer voor je verwijdert.
- **Alleen het gelukkige pad getest**: test ook ontbrekende bestanden, volle schijven en geen netwerk.
- **Geen melding bij falen**: de taak faalt stilletjes. Stuur een melding of laat monitoring op de exitcode letten.
- **Scripts die elkaar overschrijven**: zonder lock draaien twee runs door elkaar.

## Controle achteraf

Draai het script twee keer na elkaar en controleer dat de tweede run niets of niets schadelijks wijzigt, en dat het log beide runs weergeeft.

## Waarschuwingen

> [!WAARSCHUWING] Test destructieve scripts nooit voor het eerst op productie. Een verkeerd pad of een lege variabele kan veel data kosten.

---
id: git-voor-beheerders-workflow
title: Git voor beheerders: scripts en configuratie beheren met branches en terugdraaien
category: automatisering
subcategory: Git
description: Een werkwijze met Git voor beheerscripts en configuratiebestanden: committen, branches, vergelijken, terugdraaien met revert, taggen en voorkomen dat geheimen in de repository belanden.
kind: procedure
platform: Windows, Linux, macOS met Git
version: git switch en git restore bestaan vanaf Git 2.23
difficulty: gemiddeld
tech: [Git]
tags: [git, versiebeheer, branch, commit, diff, revert, restore, reset, tag, gitignore, secrets, stash, blame, code review, beheerscripts, configuratiebeheer]
wp: [P2-K1-W2, B1-K3-W2]
related: [git-basis-versiebeheer-scripts, ansible-concept-playbook, veilig-scripten-checklist-idempotentie]
status: general
source: Git documentatie (hoofdpagina, niet live gecontroleerd) | https://git-scm.com/doc | unverified | niet live gecontroleerd
---
## Doel

Versiebeheer laat je zien wie wat wanneer en waarom heeft gewijzigd, en geeft je een veilige weg terug. Het artikel over de basis van Git legt de commando's uit; dit artikel beschrijft een werkwijze voor beheerders.

## Wanneer gebruik je dit?

- Je beheert scripts, configuratiebestanden of playbooks met meerdere mensen.
- Een wijziging veroorzaakte een storing en je wilt hem netjes terugdraaien.
- Je wilt voorkomen dat een wachtwoord in de repository terechtkomt.

## Eerste instelling

```bash change
git config --global user.name "Voornaam Achternaam"
git config --global user.email "naam@bedrijf.nl"
git init beheerscripts
```

Gebruik je eigen naam en e-mailadres; ze komen in elke commit.

## Dagelijkse cyclus

```bash safe
git status
git diff
git log --oneline -10
```

```bash change
git add scripts/backup.ps1
git commit -m "Back-up: retentie van 30 naar 14 dagen"
```

Een goede commitmelding zegt wat en waarom. Commit kleine, samenhangende wijzigingen en niet alles tegelijk.

## Branches voor wijzigingen

```bash change
git switch -c wijziging/ntp-server
# bewerk, test, commit
git switch main
git merge wijziging/ntp-server
```

Werk bij voorkeur op een branch en laat een collega meekijken voor je samenvoegt. De naam van de hoofdbranch (`main` of `master`) verschilt per repository.

## Wijzigingen bekijken en terugvinden

```bash safe
git diff main..wijziging/ntp-server
git log -p -- scripts/backup.ps1
git blame scripts/backup.ps1
```

`git blame` toont per regel wie hem het laatst wijzigde.

## Terugdraaien

| Situatie | Opdracht | Effect |
|---|---|---|
| Een commit ongedaan maken, geschiedenis behouden | `git revert <commit>` | Maakt een nieuwe commit die de wijziging tegengaat |
| Niet-gecommitte wijziging in een bestand weggooien | `git restore <bestand>` | Zet het bestand terug naar de laatste commit; wijzigingen zijn weg |
| Alles terugzetten naar een commit | `git reset --hard <commit>` | Gooit commits en lokale wijzigingen weg |

```bash change
git revert a1b2c3d
```

```bash danger
git restore scripts/backup.ps1
```

```bash danger
git reset --hard a1b2c3d
```

Vervang `a1b2c3d` door een echte commit-id uit `git log`. `revert` is de veilige keuze voor gedeelde branches; `reset --hard` herschrijft geschiedenis en hoort daar niet.

## Tags voor releases

```bash change
git tag -a v1.2.0 -m "Back-upscript na retentiewijziging"
git push origin v1.2.0
```

Met een tag kun je precies terug naar de versie die op een bepaalde datum draaide.

## Geheimen buiten de repository houden

```text change
# .gitignore
*.pfx
*.key
secrets/
.env
*.log
```

Zet een bestand in `.gitignore` voordat je het commit. Staat een geheim al in de geschiedenis, dan is verwijderen uit de laatste commit niet genoeg: het staat nog in de oude commits. Beschouw het geheim als gelekt, vervang het (roteer het) en overleg over het opschonen van de geschiedenis.

## Tijdelijk opzij zetten

```bash change
git stash
git stash pop
```

## Veelvoorkomende fouten

- **Direct op `main` werken en pushen**: geen controle, moeilijk terug te draaien.
- **`git reset --hard` op een gedeelde branch**: collega's raken hun geschiedenis kwijt.
- **Alles in een commit**: het is niet meer te zien welke wijziging de storing veroorzaakte.
- **Binaire bestanden en logs in de repository**: ze blazen de repository op en bevatten soms gevoelige data.
- **Verschillen in regeleinden** tussen Windows en Linux: stem af welke instelling (`core.autocrlf`) het team gebruikt.

## Controle achteraf

Controleer met `git status` dat de werkmap schoon is, met `git log --oneline` dat de commit er staat, en test het script na een revert op een testsysteem.

## Waarschuwingen

> [!WAARSCHUWING] `git reset --hard` en `git restore` gooien niet-gecommitte wijzigingen onherroepelijk weg. Controleer eerst met `git status` en `git diff`.

> [!LET OP] Een repository op een gedeelde server met tokens of wachtwoorden erin is een beveiligingsincident. Scan nieuwe repositories op geheimen voor je ze deelt.

---
id: bash-case-argumenten-controles-veilig
title: Bash: case, voorwaarden en veilig lezen van invoer
category: automatisering
subcategory: Bash
description: case-constructies voor start/stop-scripts en argumenten, tests met [[ ]], regels lezen met while read, quoting en de valkuilen van set -euo pipefail.
kind: reference
platform: Linux met Bash
difficulty: gemiddeld
tech: [Bash]
tags: [bash, case, esac, if, test, dubbele blokhaken, while read, ifs, read -r, quoting, set -e, set -u, pipefail, argumenten, positionele parameters, default waarde, shellcheck]
wp: [P2-K1-W2, B1-K2-W2]
related: [bash-scriptbasis, bash-functies-arrays-getopts, bash-script-signalen-opruimen-trap, exitcodes-foutafhandeling]
status: general
source: GNU Bash Reference Manual (hoofdpagina, niet live gecontroleerd) | https://www.gnu.org/software/bash/manual/ | unverified | niet live gecontroleerd
---
## Doel

Dit artikel vult de basisartikelen over Bash aan met `case`, bestands- en tekststests, het veilig inlezen van regels en de valkuilen van strikte modus.

## Wanneer gebruik je dit?

- Je schrijft een script met subcommando's zoals `start`, `stop` en `status`.
- Je wilt een bestand regel voor regel verwerken zonder gekke tekens te breken.
- Je wilt weten waarom je script bij `set -e` onverwacht stopt.

## case voor subcommando's

```bash safe
#!/usr/bin/env bash
case "${1:-}" in
  start)
    echo "Starten"
    ;;
  stop|halt)
    echo "Stoppen"
    ;;
  status)
    echo "Status opvragen"
    ;;
  *)
    echo "Gebruik: $0 {start|stop|status}" >&2
    exit 2
    ;;
esac
```

`;;` sluit elke tak af, `|` combineert patronen, `*` is de standaardtak en `${1:-}` voorkomt een foutmelding als er geen argument is meegegeven. Een foutmelding hoort op stderr (`>&2`), met een exitcode die niet 0 is.

## case met patronen op bestandsnamen

```bash safe
for f in /var/log/*; do
  case "$f" in
    *.gz|*.zip) echo "gecomprimeerd: $f" ;;
    *.log)      echo "log: $f" ;;
  esac
done
```

## Voorwaarden met [[ ]]

```bash safe
[[ -f "$bestand" ]]   && echo "bestand bestaat"
[[ -d "$map" ]]       && echo "map bestaat"
[[ -z "${var:-}" ]]   && echo "variabele is leeg of niet gezet"
[[ "$a" == "$b" ]]    && echo "gelijk (tekst)"
(( aantal > 5 ))      && echo "meer dan vijf (getal)"
```

Gebruik `[[ ]]` voor tekst en bestandstests in Bash, en `(( ))` voor rekenen. Zet variabelen tussen dubbele aanhalingstekens; een naam met spaties breekt anders het commando.

## Een bestand regel voor regel lezen

```bash safe
while IFS= read -r regel; do
  echo "Regel: $regel"
done < servers.txt
```

`IFS=` voorkomt dat spaties aan het begin of eind worden afgesneden en `-r` laat backslashes ongemoeid. Gebruik niet `for regel in $(cat bestand)`; dat splitst op elke spatie.

## Standaardwaarden voor variabelen

| Notatie | Betekenis |
|---|---|
| `${var:-standaard}` | Gebruik `standaard` als `var` leeg of niet gezet is |
| `${var:?melding}` | Stop met een melding als `var` leeg is |
| `${var%.txt}` | Verwijder het achtervoegsel `.txt` |

Zo voorkom je een gevaarlijke lege variabele:

```bash danger
rm -rf "${BACKUP_DIR:?BACKUP_DIR is niet gezet}"/oud
```

Zonder `:?` zou bij een lege variabele `rm -rf /oud` worden uitgevoerd. Test dit commando eerst met `echo` ervoor.

## Strikte modus en zijn valkuilen

```bash safe
set -euo pipefail
```

- Een commando dat bewust kan falen (`grep` zonder treffer geeft exitcode 1) stopt het script. Gebruik `grep ... || true` als dat verwacht wordt.
- Binnen `if`, `while` en in `&&`/`||`-ketens geldt `set -e` niet, dus een fout kan onopgemerkt blijven.
- Een niet-gezette variabele stopt met `-u`; vandaar `${var:-}`.

## Veelvoorkomende fouten

- **Variabele zonder aanhalingstekens**: `[ $x = ja ]` geeft een fout bij een lege waarde. Gebruik `[[ "$x" == ja ]]`.
- **Spaties rond `=`**: `var = waarde` is een commando; schrijf `var=waarde`.
- **`;;` vergeten**: de tak loopt door of het script geeft een syntaxfout.
- **`#!/bin/sh` met Bash-syntax**: `[[ ]]` en arrays werken niet in elke `sh`. Gebruik `#!/usr/bin/env bash`.
- **Geen controle op argumenten**: een script zonder argumentencontrole doet iets onverwachts. Gebruik `case` of `getopts`.

## Controle achteraf

Controleer het script met `bash -n script.sh` (syntaxcontrole) en, als het beschikbaar is, met `shellcheck script.sh`. Test elk argument en een ongeldige invoer.

## Waarschuwingen

> [!TIP] Draai `shellcheck` over elk script dat je in productie zet; het vangt de meeste quoting-fouten.
