---
id: virt-guest-os-type-keuze
title: Het juiste gastbesturingssysteemtype kiezen bij het aanmaken van een VM
category: virtualisatie
subcategory: Algemeen beheer
description: Het gekozen gast-OS-type bepaalt standaardhardware, firmwareadvies en driverkeuze van een virtuele machine.
kind: concept
platform: VMware vSphere, Proxmox VE, VirtualBox
difficulty: beginner
tech: [VMware vSphere, Proxmox VE, VirtualBox]
tags: [gast-os, guestos, vm-aanmaken, ostype, standaardhardware, virtualisatie]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Broadcom VMware vSphere documentatie | https://docs.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij het aanmaken van een VM vraagt de wizard welk besturingssysteem je gaat installeren. Dat lijkt een formaliteit, maar de hypervisor gebruikt het gekozen type om standaardhardware, aanbevolen drivers en ondersteuningsgegevens te bepalen. Een verkeerde keuze werkt vaak wel, maar levert trage of ontbrekende hardware op.

## Wat het type bepaalt

| Onderdeel | Effect van het gekozen OS-type |
| --- | --- |
| Netwerkadapter | Voorgestelde adapter, bijvoorbeeld vmxnet3 of e1000e in vSphere |
| Opslagcontroller | Voorgestelde controller, zoals NVMe, SATA of een paravirtuele SCSI-controller |
| Firmware | BIOS of EFI, en of Secure Boot en een vTPM beschikbaar zijn |
| Tools en drivers | Welke VMware Tools of guest-drivers de hypervisor verwacht |
| Compatibiliteit | Of de combinatie van OS-versie en hostversie officieel wordt ondersteund |

Een Windows 11-gast heeft bijvoorbeeld EFI en een vTPM nodig. Kies je een oudere Windows-versie, dan krijg je andere standaardwaarden en moet je dat achteraf handmatig corrigeren.

## Waar stel je het in

- vSphere: stap Guest OS, met eerst de Guest OS Family en daarna de Guest OS Version.
- Proxmox VE: tabblad OS, veld Guest OS met Type en Version.
- VirtualBox: velden Type en Version in de wizard.

## Gekozen type controleren

In vSphere staat het type in het VMX-bestand als `guestOS`:

```bash
grep -i guestOS /vmfs/volumes/<datastore>/<vm>/<vm>.vmx
```

In Proxmox VE lees je het type uit de VM-configuratie:

```bash
qm config <vmid> | grep ostype
```

Typische waarden zijn `l26` voor een moderne Linux-kernel en `win11` voor Windows 11.

## Aanpassen achteraf

Het OS-type is later te wijzigen, maar het past de al aangemaakte hardware niet automatisch aan. Wijzig je het type in vSphere, dan blijven de bestaande adapters en controllers staan. Pas die zelf aan als de nieuwe aanbevelingen afwijken. Zet de VM daarvoor eerst uit.

## Controle achteraf

- De gekozen familie en versie komen overeen met het geïnstalleerde besturingssysteem.
- Netwerk- en opslagcontroller zijn de aanbevolen types voor dat besturingssysteem.
- Firmware, Secure Boot en vTPM passen bij de eisen van het gast-OS.
- De Tools of guest-drivers melden dezelfde OS-versie als de hypervisor toont.

---
id: virt-vsphere-client-inventarisweergaven
title: De vSphere Client verkennen: Hosts and Clusters, VMs and Templates, Storage en Networking
category: virtualisatie
subcategory: VMware vSphere
description: Een rondleiding door de vier inventarisweergaven van de vSphere Client en wat je in elke weergave beheert.
kind: reference
platform: VMware vSphere 8
difficulty: beginner
tech: [VMware vSphere, vCenter, vSphere Client]
tags: [vsphere-client, vcenter, inventaris, hosts-and-clusters, datastores, networking]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Broadcom VMware vSphere documentatie | https://docs.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De vSphere Client toont dezelfde objecten op vier manieren. Wie weet in welke weergave een object zit, vindt sneller wat hij zoekt en voorkomt dat hij op de verkeerde plek instellingen zoekt. Het is dezelfde inventaris, maar elke weergave groepeert anders.

## De vier weergaven

| Weergave | Structuur | Hier beheer je |
| --- | --- | --- |
| Hosts and Clusters | Datacenter, cluster, host, VM | ESXi-hosts, clusters, DRS en HA, resourcepools, host-netwerk en host-opslag |
| VMs and Templates | Datacenter, VM-mappen | VM's en templates in mappen, content-libraries, deployen vanuit templates |
| Storage | Datacenter, datastores | Datastores, datastoreclusters, inhoud en welke hosts en VM's een datastore gebruiken |
| Networking | Datacenter, switches en poortgroepen | Distributed switches, poortgroepen en de VM's op een netwerk |

## Wanneer gebruik je welke weergave

- Een host in onderhoudsmodus zetten of een clusterregel aanmaken doe je in Hosts and Clusters.
- Een map met VM's per afdeling inrichten kan in VMs and Templates. Die mappen hebben geen invloed op de fysieke plaatsing.
- Zoeken welke VM's op een bijna volle datastore staan doe je in Storage.
- Zien welke VM's een poortgroep gebruiken doe je in Networking.

## Belangrijk verschil in structuur

In Hosts and Clusters bepaalt de plek van een VM waar hij draait. In VMs and Templates is de indeling puur organisatorisch. Een VM kan daar in een map staan die niets zegt over zijn host. Resourcepools zie je alleen in de eerste weergave.

## Zoeken en tabbladen

Elk object heeft tabbladen: Summary, Monitor, Configure, Permissions en afhankelijk van het type Hosts, VMs, Datastores of Networks. Onder Configure staan de instellingen, onder Monitor de events, taken en prestatiegrafieken. De zoekbalk bovenaan doorzoekt de hele inventaris op naam of IP-adres.

## Controle achteraf

- Je kunt voor een VM aanwijzen in welke weergave je hem op host, in map, op datastore en op netwerk terugvindt.
- Je weet dat mappen in VMs and Templates geen invloed hebben op de hostplaatsing.
- Je vindt de taken en events van een object onder Monitor.

---
id: virt-esxi-host-toevoegen-vcenter
title: Een ESXi-host toevoegen aan vCenter: datacenter, cluster en hostcertificaat
category: virtualisatie
subcategory: VMware vSphere
description: Stapsgewijze uitleg om een losse ESXi-host in vCenter op te nemen en in een cluster te plaatsen.
kind: procedure
platform: VMware vSphere 8
difficulty: gemiddeld
tech: [VMware vSphere, ESXi, vCenter]
tags: [esxi, vcenter, add-host, datacenter, cluster, certificaat, thumbprint]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Broadcom VMware vSphere documentatie | https://docs.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een losse ESXi-host beheer je pas centraal als hij is toegevoegd aan een vCenter-inventaris. Dit artikel beschrijft de voorbereiding en de stappen, inclusief het controleren van het hostcertificaat dat vCenter tijdens het toevoegen toont.

## Voorbereiding

| Controle | Reden |
| --- | --- |
| Naamsresolutie werkt in beide richtingen (DNS) | vCenter en host moeten elkaar op naam bereiken |
| Tijd is gelijk op host en vCenter (NTP) | Verschil in tijd geeft certificaat- en verbindingsproblemen |
| Poort 443 is bereikbaar van vCenter naar de host | Beheerverbinding verloopt via HTTPS |
| Rootwachtwoord van de host is bekend | Nodig voor de eerste koppeling |

Test de naamsresolutie vanaf je beheerwerkplek:

```powershell
Resolve-DnsName esx01.lab.local
Resolve-DnsName 192.168.10.21
```

## Stappen in de vSphere Client

1. Ga naar Hosts and Clusters. Maak zo nodig eerst een datacenter aan: rechtsklik op de vCenter-server en kies New Datacenter.
2. Maak eventueel een cluster aan onder het datacenter en bepaal of DRS en HA aan staan.
3. Rechtsklik op het datacenter of cluster en kies Add Host.
4. Vul de FQDN of het IP-adres in. Gebruik bij voorkeur de FQDN.
5. Geef de gebruikersnaam `root` en het wachtwoord op.
6. Controleer het getoonde certificaat en bevestig het. Vergelijk de thumbprint met die op de host (DCUI, onder de systeemgegevens) als je zeker wilt zijn dat je met de juiste host praat.
7. Kies de licentie, het lockdownmodus-gedrag en de plaats voor bestaande VM's.
8. Rond de wizard af.

## Plaatsing in een cluster

Voeg je de host rechtstreeks aan een cluster toe, dan komt hij in het cluster terecht met de clusterinstellingen. Staat DRS aan, dan kan vCenter VM's er automatisch heen verplaatsen. Zet de host eerst in onderhoudsmodus als je eerst de netwerk- en opslagconfiguratie wilt controleren.

## Als het toevoegen mislukt

- Fout over certificaat of tijd: controleer de NTP-instellingen van beide kanten.
- Host reageert niet: controleer firewall en de bereikbaarheid van poort 443.
- Naam niet gevonden: herstel de DNS-records of gebruik tijdelijk het IP-adres.

## Controle achteraf

- De host staat in de inventaris met status Connected.
- Het tabblad Summary toont de juiste versie, uptime en gekoppelde datastores.
- Onder Monitor staat een succesvolle taak Add standalone host of Add host.
- Bestaande VM's van de host zijn zichtbaar in de inventaris.

---
id: virt-vmfs-datastore-vergroten
title: Een VMFS-datastore vergroten na LUN-uitbreiding: increase versus extents
category: virtualisatie
subcategory: VMware vSphere
description: Laat zien hoe je extra LUN-ruimte aan een datastore toevoegt en waarom extents meestal af te raden zijn.
kind: procedure
platform: VMware vSphere 8
difficulty: gevorderd
tech: [VMware vSphere, VMFS, SAN]
tags: [vmfs, datastore, lun, extent, increase-capacity, vmkfstools, growfs]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Broadcom VMware vSphere documentatie | https://docs.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een datastore raakt vol en de SAN-beheerder vergroot de LUN. Je hebt dan twee opties: de bestaande datastore laten groeien met de extra ruimte van dezelfde LUN, of een tweede LUN als extent aan de datastore koppelen. Dit artikel legt het verschil uit en toont de veilige route.

## Increase of extent

| Aspect | Increase (LUN vergroten) | Extent (tweede LUN toevoegen) |
| --- | --- | --- |
| Aantal LUN's onder de datastore | Blijft één | Twee of meer |
| Risico bij uitval | Eén LUN | Uitval van één extent kan de hele datastore raken |
| Beheer | Eenvoudig | Meer LUN's om te bewaken in de SAN |
| Aanbevolen | Ja | Alleen als vergroten niet kan |

## Stappen

1. Vergroot de LUN op de storage-array en controleer of de hosts de nieuwe grootte kunnen zien.
2. Herscan de opslag op de host of het cluster (zie ook het artikel over storage rescan).
3. Ga in de vSphere Client naar de datastore, kies Configure en daarna Increase Datastore Capacity.
4. Kies de LUN die al onder de datastore ligt. Als de LUN is gegroeid, staat de extra ruimte als beschikbaar vermeld.
5. Kies of je de volledige extra ruimte gebruikt en rond de wizard af.

## Controle op de host

```bash
esxcli storage core adapter rescan --all
esxcli storage vmfs extent list
esxcli storage filesystem list
```

Het eerste commando herscant alle adapters. Het tweede toont welke apparaten onder welke datastore horen. Het derde toont de grootte van het volume.

## Waarschuwing

Het vergroten van een VMFS-volume kan niet teruggedraaid worden. Een datastore verkleinen is niet mogelijk. Controleer daarom eerst of je de juiste LUN en datastore gekozen hebt, en zorg voor een recente back-up van de VM's erop.

## Veelvoorkomende fouten

- De datastore geeft geen groeimogelijkheid: de host ziet de nieuwe LUN-grootte nog niet. Herscan de opslag.
- Een extent kiezen terwijl vergroten kon: je krijgt onnodig een datastore op meerdere LUN's.

## Controle achteraf

- De datastore toont de nieuwe capaciteit onder Summary.
- `esxcli storage vmfs extent list` toont het verwachte aantal extents, bij vergroten dus één.
- Alle hosts in het cluster zien dezelfde nieuwe grootte.
- Er zijn geen waarschuwingen over de datastore in de events.

---
id: virt-esxi-storage-rescan-naa
title: Opslag op ESXi herkennen: storage rescan, naa-identifiers en paden lezen
category: virtualisatie
subcategory: VMware vSphere
description: Beschrijft hoe ESXi nieuwe LUN's ontdekt en hoe je naa-ID's en padstatussen koppelt aan de SAN-configuratie.
kind: command
platform: VMware ESXi 8
difficulty: gemiddeld
tech: [VMware ESXi, esxcli, SAN]
tags: [esxi, rescan, naa, lun, paden, esxcli, storage]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Broadcom VMware vSphere documentatie | https://docs.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na het presenteren van een nieuwe LUN door de SAN-beheerder moet de ESXi-host hem ontdekken. Daarna wil je zeker weten dat de LUN die je ziet ook de bedoelde LUN is. Dat doe je met een herscan en met de naa-identifier.

## Herscannen

In de vSphere Client: kies de host of het cluster, ga naar Configure, Storage Adapters en kies Rescan Storage. Via de shell:

```bash
esxcli storage core adapter rescan --all
```

Een herscan wijzigt geen data. Nieuwe LUN's verschijnen, verdwenen LUN's worden na een tijd uit de lijst verwijderd.

## Apparaten lezen

```bash
esxcli storage core device list
```

Per apparaat zie je onder andere de Display Name, Size, het Vendor-veld en of het apparaat Is Local of Is SSD is. De Display Name begint met `naa.` en is de unieke identifier van de LUN.

## Wat de naa-ID betekent

Een naa-identifier (Network Address Authority) is een wereldwijd unieke naam die de array aan de LUN geeft. Je koppelt hem aan de SAN-configuratie:

| Waar | Wat je vergelijkt |
| --- | --- |
| Storage-array | LUN-ID en de bijbehorende naa- of serienummerwaarde |
| ESXi | Het naa-ID in `esxcli storage core device list` |
| Datastore | Het apparaat onder Configure, Device Backing |

Vergelijk niet alleen de grootte. Twee LUN's van 1 TB zijn alleen aan hun naa-ID te onderscheiden.

## Paden lezen

```bash
esxcli storage core path list -d naa.<identifier>
esxcli storage nmp device list -d naa.<identifier>
```

Het eerste commando toont elk pad met de status, bijvoorbeeld active of dead. Het tweede toont het padselectiebeleid, zoals Round Robin. Een LUN met één pad en zonder verwachte tweede route wijst op een ontbrekende zoning of cabling.

## Veelvoorkomende fouten

- LUN niet zichtbaar: controleer LUN-masking en zoning op de array en herscan.
- Verkeerde LUN formatteren: controleer altijd het naa-ID voordat je een datastore aanmaakt.
- Dode paden: bekijk de paden per apparaat en controleer de fysieke verbinding.

## Controle achteraf

- Het verwachte naa-ID verschijnt in de apparatenlijst met de juiste grootte.
- Elk apparaat heeft het aantal actieve paden dat het SAN-ontwerp voorschrijft.
- Het padselectiebeleid komt overeen met de voorkeur van de array-leverancier.
- Alle hosts in het cluster zien hetzelfde naa-ID.

---
id: virt-esxi-hostnaam-ip-wijzigen
title: Hostnaam of IP-adres van een ESXi-host veilig wijzigen
category: virtualisatie
subcategory: VMware vSphere
description: Geeft de volgorde van stappen om naam of beheer-IP te veranderen zonder vCenter of certificaten te breken.
kind: procedure
platform: VMware ESXi 8
difficulty: gemiddeld
tech: [VMware ESXi, vCenter, esxcli]
tags: [esxi, hostnaam, ip-adres, vmk0, certificaat, dns, vcenter]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Broadcom VMware vSphere documentatie | https://docs.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een ESXi-host wordt hernoemd of krijgt een ander beheeradres, bijvoorbeeld na een verhuizing of aanpassing van het adresplan. Als je dat in de verkeerde volgorde doet, raakt vCenter de host kwijt en klopt het certificaat niet meer met de naam.

## Voorbereiding

1. Noteer de huidige naam, het IP-adres, de gateway en de DNS-instellingen.
2. Maak de nieuwe DNS-records aan (forward en reverse) voordat je iets wijzigt.
3. Zet de host in onderhoudsmodus en verplaats of sluit de VM's af.
4. Zorg dat je ook bij verlies van het netwerk bij de host kunt, via DCUI, iLO of iDRAC.

## Hostnaam wijzigen

```bash
esxcli system hostname set --host=esx02 --domain=lab.local
esxcli system hostname get
```

## Beheer-IP wijzigen

Het beheerinterface is meestal `vmk0`. Een wijziging via SSH verbreekt je eigen sessie, dus gebruik bij voorkeur de DCUI (Configure Management Network) of de beheerconsole.

```bash
esxcli network ip interface ipv4 set -i vmk0 -I 192.168.10.22 -N 255.255.255.0 -t static
esxcli network ip interface ipv4 get
```

Controleer daarna de standaardgateway en DNS in de DCUI of met `esxcli network ip dns server list`.

## Certificaat vernieuwen

Het hostcertificaat bevat de naam van de host. Na een hernoeming genereer je een nieuw certificaat en herstart je de beheerservices:

```bash
/sbin/generate-certificates
/etc/init.d/hostd restart
/etc/init.d/vpxa restart
```

## vCenter

vCenter kent de host onder de oude naam of het oude adres. Probeer na de wijziging de host opnieuw te verbinden (Connection, Connect). Lukt dat niet, verwijder de host dan uit de inventaris en voeg hem opnieuw toe. Dat gaat zonder gevolgen voor de VM's op de host, maar vCenter-instellingen zoals clusterlidmaatschap moet je daarna herstellen.

## Controle achteraf

- `esxcli system hostname get` toont de nieuwe naam en het juiste domein.
- De host is bereikbaar op het nieuwe IP-adres en op de nieuwe naam.
- Forward en reverse DNS geven hetzelfde resultaat.
- De host staat in vCenter op Connected en kan uit onderhoudsmodus.
- Het certificaat in de vSphere Client toont de nieuwe naam.

---
id: virt-hyperv-vm-account-rechten
title: Hyper-V-VM start niet na verplaatsen: rechten van virtuele-machineaccounts herstellen
category: virtualisatie
subcategory: Hyper-V
description: Verklaart de NT VIRTUAL MACHINE-accounts en hoe je toegangsfouten op VHDX-bestanden oplost.
kind: troubleshooting
platform: Windows Server 2022, Hyper-V
difficulty: gevorderd
tech: [Hyper-V, PowerShell, NTFS]
tags: [hyper-v, vhdx, rechten, nt-virtual-machine, icacls, toegang-geweigerd]
wp: [B1-K3-W1, B1-K3-W2]
status: general
source: Microsoft Learn Hyper-V | https://learn.microsoft.com/windows-server/virtualization/hyper-v/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na het kopiëren of verplaatsen van VHDX-bestanden start een Hyper-V-VM niet meer en meldt de host een toegangsfout. De oorzaak ligt meestal in de NTFS-rechten, omdat Hyper-V per VM een eigen account gebruikt.

## Hoe het werkt

Elke VM draait onder een eigen identiteit in de vorm `NT VIRTUAL MACHINE\<VM-GUID>`. Hyper-V geeft dat account automatisch rechten op de schijven die aan de VM zijn gekoppeld. Kopieer of verplaats je een bestand, dan gaan die rechten verloren of horen ze bij een andere VM-GUID. Wanneer VMMS dan het bestand opent, krijgt hij toegang geweigerd (vaak met foutcode 0x80070005).

## Diagnose

Zoek de GUID van de VM en bekijk de rechten van het bestand:

```powershell
(Get-VM -Name "app01").Id
icacls "D:\VMs\app01\disk.vhdx"
```

Staat het account met de GUID van de VM niet in de lijst, dan is dat de oorzaak.

## Oplossing 1: schijf opnieuw koppelen

De eenvoudigste herstelroute is de schijf van de VM loskoppelen en weer koppelen. Hyper-V zet daarbij de juiste rechten opnieuw. Doe dit met de VM uitgeschakeld:

```powershell
Get-VMHardDiskDrive -VMName "app01"
Remove-VMHardDiskDrive -VMName "app01" -ControllerType SCSI -ControllerNumber 0 -ControllerLocation 0
Add-VMHardDiskDrive -VMName "app01" -Path "D:\VMs\app01\disk.vhdx" -ControllerType SCSI -ControllerNumber 0 -ControllerLocation 0
```

Het verwijderen van de koppeling wist het bestand niet, maar controleer het pad voor je Remove uitvoert.

## Oplossing 2: rechten handmatig geven

```powershell
$id = (Get-VM -Name "app01").Id
icacls "D:\VMs\app01\disk.vhdx" /grant "NT VIRTUAL MACHINE\${id}:(F)"
```

Gebruik dit ook voor differencing-schijven in de keten.

## Voorkomen

- Gebruik Export-VM en Import-VM in plaats van losse bestanden kopiëren.
- Kopieer met een methode die NTFS-rechten behoudt en controleer ze achteraf.

## Controle achteraf

- `icacls` toont het account `NT VIRTUAL MACHINE\<GUID>` op het VHDX-bestand.
- `Start-VM -Name "app01"` slaagt zonder foutmelding.
- Onder Event Viewer, Microsoft-Windows-Hyper-V-Worker, staan geen toegangsfouten meer.
- Alle schijven in de keten, inclusief verschilschijven, zijn gecontroleerd.

---
id: virt-hyperv-quick-create
title: Hyper-V Quick Create: snel een VM maken vanuit de galerij of een eigen ISO
category: virtualisatie
subcategory: Hyper-V
description: Laat zien wat Quick Create automatisch instelt en wanneer je beter de volledige wizard gebruikt.
kind: procedure
platform: Windows 11, Hyper-V
difficulty: beginner
tech: [Hyper-V, Hyper-V Manager, Windows 11]
tags: [hyper-v, quick-create, galerij, iso, default-switch, generation-2]
wp: [B1-K1-W1, B1-K1-W3]
status: general
source: Microsoft Learn Hyper-V | https://learn.microsoft.com/windows-server/virtualization/hyper-v/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Quick Create in Hyper-V Manager maakt in enkele klikken een werkende VM. Het is handig voor testen en leeromgevingen. Voor productie of een bijzondere configuratie is de volledige wizard beter, omdat Quick Create veel keuzes voor je maakt.

## Een VM maken

1. Open Hyper-V Manager en kies Quick Create in het Actions-paneel.
2. Kies in de lijst een installatiebron uit de galerij, of kies Local installation source.
3. Bij een eigen bron klik je op Change installation source en selecteer je het ISO-bestand.
4. Open eventueel More options om de naam en het netwerk aan te passen.
5. Kies Create Virtual Machine en wacht tot de VM is aangemaakt.
6. Kies Connect om de console te openen en start de VM.

De galerij is vooral beschikbaar op Windows-clients. Op Windows Server werk je in de praktijk met een eigen ISO.

## Wat Quick Create instelt

| Instelling | Gedrag |
| --- | --- |
| Generatie | Een moderne VM-generatie met UEFI-firmware |
| Netwerk | Standaard de Default Switch, met NAT en eigen DHCP |
| Opslag | Een nieuw virtueel VHDX-bestand op de standaardlocatie |
| Naam | Voorgesteld, aan te passen onder More options |

De Default Switch geeft de VM internet, maar het IP-adres wisselt en de VM is niet vanaf het LAN bereikbaar.

## Controleer wat er is aangemaakt

```powershell
Get-VM -Name "<vmnaam>" | Format-List Name, Generation, MemoryStartup, ProcessorCount
Get-VMNetworkAdapter -VMName "<vmnaam>"
Get-VMHardDiskDrive -VMName "<vmnaam>"
```

## Wanneer de volledige wizard beter is

- Je wilt een andere virtuele switch, bijvoorbeeld een externe voor bereikbaarheid.
- Je wilt de schijflocatie, de grootte of het geheugen zelf bepalen.
- Je maakt een VM met een bepaalde generatie of configuratie, bijvoorbeeld voor een oud besturingssysteem.
- Je bouwt meerdere gelijke VM's en wilt een vaste procedure.

## Controle achteraf

- De VM staat in Hyper-V Manager en start zonder foutmelding.
- `Get-VM` toont de verwachte generatie, het geheugen en het aantal processors.
- Het netwerk gebruikt de bedoelde switch.
- Het VHDX-bestand staat op de gewenste locatie.

---
id: virt-hyperv-port-mirroring
title: Port mirroring op Hyper-V-netwerkadapters voor packet captures
category: virtualisatie
subcategory: Hyper-V
description: Beschrijft hoe je met een bron- en doeladapter verkeer van een VM spiegelt naar een analyse-VM.
kind: procedure
platform: Windows Server 2022, Hyper-V
difficulty: gevorderd
tech: [Hyper-V, PowerShell, Wireshark]
tags: [hyper-v, port-mirroring, packet-capture, wireshark, set-vmnetworkadapter, analyse]
wp: [B1-K3-W1, B1-K3-W2]
status: general
source: Microsoft Learn Hyper-V | https://learn.microsoft.com/windows-server/virtualization/hyper-v/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Soms wil je het verkeer van een VM bekijken zonder software in die VM te installeren. Met port mirroring op een Hyper-V-switch kopieert de host het verkeer van een bron-adapter naar de adapter van een analyse-VM, waarin je bijvoorbeeld Wireshark draait.

## Voorwaarden

| Eis | Toelichting |
| --- | --- |
| Zelfde virtuele switch | Bron- en doel-VM moeten op dezelfde switch aangesloten zijn |
| Zelfde host | Spiegelen werkt binnen één Hyper-V-host |
| Aparte analyse-VM | Gebruik een VM met alleen de doeladapter voor de capture |
| Beheerrechten | Je voert de PowerShell-commando's als beheerder uit |

## Instellen

Zet de adapter van de VM waarvan je verkeer wilt zien op Source en de adapter van de analyse-VM op Destination:

```powershell
Set-VMNetworkAdapter -VMName "web01" -PortMirroring Source
Set-VMNetworkAdapter -VMName "analyse01" -PortMirroring Destination
```

Dit werkt ook via de grafische interface: onder Settings van de VM, Network Adapter, Advanced Features, Port mirroring mode.

## Capture maken

Start in de analyse-VM Wireshark op de adapter die als Destination is ingesteld. Je ziet nu het verkeer van `web01` aan, inclusief verkeer van en naar andere VM's op de switch. Filter bijvoorbeeld op het IP-adres van de bron-VM:

```text
ip.addr == 192.168.10.50
```

Maak de doeladapter bij voorkeur los van productienetwerken. Het gespiegelde verkeer kan gevoelige gegevens bevatten.

## Controleren en terugdraaien

```powershell
Get-VMNetworkAdapter -VMName "web01","analyse01" | Select-Object VMName, PortMirroringMode
```

Zet de spiegeling uit zodra de analyse klaar is:

```powershell
Set-VMNetworkAdapter -VMName "web01" -PortMirroring None
Set-VMNetworkAdapter -VMName "analyse01" -PortMirroring None
```

## Controle achteraf

- `PortMirroringMode` toont Source en Destination tijdens de capture.
- Wireshark in de analyse-VM ziet pakketten van de bron-VM.
- Na afloop staat PortMirroringMode bij beide adapters op None.
- De opgeslagen capture bevat geen gegevens die je niet mag bewaren.

---
id: virt-hyperv-cluster-preferred-owners
title: Hyper-V failovercluster: preferred owners, prioriteit en anti-affinity voor VM's
category: virtualisatie
subcategory: Hyper-V
description: Legt uit hoe je bepaalt op welke node een VM draait en hoe je voorkomt dat redundante VM's samen landen.
kind: procedure
platform: Windows Server 2022, Failover Clustering
difficulty: gevorderd
tech: [Hyper-V, Failover Clustering, PowerShell]
tags: [failovercluster, preferred-owner, prioriteit, anti-affinity, cluster-group, hyper-v]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Microsoft Learn Failover Clustering | https://learn.microsoft.com/windows-server/failover-clustering/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een Hyper-V failovercluster beslist het cluster zelf waar een VM draait na een storing. Met preferred owners, prioriteit en anti-affinity stuur je dat gedrag bij. Zo draaien belangrijke VM's eerst en komen twee redundante VM's niet op dezelfde node terecht.

## Overzicht

| Instelling | Doel |
| --- | --- |
| Preferred owners | Volgorde van nodes waarop de VM bij voorkeur draait |
| Prioriteit | Bepaalt welke VM's als eerste starten en welke bij tekort aan resources uitgaan |
| Anti-affinity | Houdt VM's met dezelfde klassenaam zoveel mogelijk op verschillende nodes |

## Preferred owners instellen

Een VM in een cluster is een clustergroep met dezelfde naam.

```powershell
Set-ClusterOwnerNode -Group "app01" -Owners "node1","node2"
Get-ClusterOwnerNode -Group "app01"
```

De eerste node in de lijst heeft de voorkeur. Nodes die niet in de lijst staan blijven mogelijk als uitwijkplek, tenzij je dat anders instelt.

## Prioriteit instellen

```powershell
(Get-ClusterGroup -Name "app01").Priority = 3000
Get-ClusterGroup | Format-Table Name, Priority
```

| Waarde | Betekenis |
| --- | --- |
| 3000 | Hoog |
| 2000 | Gemiddeld (standaard) |
| 1000 | Laag |
| 0 | Geen automatische start |

## Anti-affinity instellen

Geef de VM's die gescheiden moeten blijven dezelfde klassenaam:

```powershell
$klasse = New-Object System.Collections.Specialized.StringCollection
$klasse.Add("DC-paar")
(Get-ClusterGroup -Name "dc01").AntiAffinityClassNames = $klasse
(Get-ClusterGroup -Name "dc02").AntiAffinityClassNames = $klasse
```

Anti-affinity is een voorkeur, geen harde regel. Zijn er te weinig nodes beschikbaar, dan plaatst het cluster beide VM's toch samen.

## Let op

- Stel preferred owners spaarzaam in. Te veel regels beperken de vrijheid van het cluster bij een storing.
- Controleer dat de resterende nodes na uitval van één node genoeg geheugen hebben voor de VM's.

## Controle achteraf

- `Get-ClusterOwnerNode` toont de bedoelde volgorde van nodes.
- `Get-ClusterGroup` toont de juiste prioriteit voor elke VM.
- `AntiAffinityClassNames` bevat bij beide VM's dezelfde klassenaam.
- Een testmigratie of een gecontroleerd afsluiten van een node plaatst de VM's zoals verwacht.
