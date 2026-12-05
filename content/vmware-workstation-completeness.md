---
id: ad-lab-studenten-opzetten
title: Een geïsoleerd Active Directory-studentenlab op VMware Workstation opzetten
category: virtualisatie
subcategory: VMware Workstation
description: Bouw een klein, afgescheiden AD DS-lab met een domeincontroller, Windows-client, host-only-netwerk, vaste DNS-instellingen en controlepunten.
kind: procedure
platform: VMware Workstation Pro op Windows; Windows Server en Windows-client als gasten
difficulty: gemiddeld
tech: [VMware Workstation, Active Directory Domain Services, DNS, Windows Server, Windows 11]
tags: [active directory lab, ad ds, studentenlab, domeincontroller, host-only, vmnet, dns, domain join, windows server lab, geïsoleerd lab]
wp: [B1-K2-W1, B1-K2-W2]
related: [vmware-workstation-netwerkmodi, vmware-workstation-nieuwe-vm-wizard-easy-install, hyperv-vm-aanmaken-powershell]
rights: Lokale beheerder op de Workstation-host; Domain Admin-rechten binnen het wegwerp-lab
status: official
errorcodes: []
source: AD DS Deployment - Microsoft Learn | https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/deploy/ad-ds-deployment | official | 2026-12-01
source: Best practices for DNS client settings - Microsoft Learn | https://learn.microsoft.com/en-us/troubleshoot/windows-server/networking/best-practices-for-dns-client-settings | official | 2026-12-01
---
## Doel

Met dit oefenlab oefen je AD DS, DNS en domeinlidmaatschap zonder de VM's rechtstreeks op een productienetwerk te plaatsen.

## Topologie en resources

| VM/netwerk | Voorbeeld |
|---|---|
| `LAB-DC1` | Windows Server; vast adres `192.168.56.10/24` |
| `LAB-CLIENT1` | Windows-client; DHCP of `192.168.56.20/24` |
| VMnet2 | Host-only, subnet `192.168.56.0/24`; geen gateway nodig |

Dit zijn startwaarden, geen minimumvereisten. Gebruik legitieme installatiemedia en passende licenties.

## Stappen

1. Maak in **Edit > Virtual Network Editor** een host-only VMnet, bijvoorbeeld VMnet2 op `192.168.56.0/24`. De host kan VM's bereiken; het subnet is niet gebridged naar het LAN.
2. Gebruik voor beide VM's VMnet2. Schakel VMware-DHCP alleen uit als je in het lab zelf een DHCP-server gaat testen; draai geen twee DHCP-servers op hetzelfde segment.
3. Configureer `LAB-DC1` met vast adres `192.168.56.10/24`. Wijs resources toe die bij de host passen.
4. Installeer AD DS en DNS op de server en maak bijvoorbeeld het wegwerpforest `ad.lab.test`:

```powershell change admin
Install-WindowsFeature AD-Domain-Services -IncludeManagementTools
Install-ADDSForest -DomainName "ad.lab.test" -InstallDNS
```

De cmdlet vraagt om een DSRM-wachtwoord en herstart de server. Stel daarna op de client `192.168.56.10` als DNS-server in en voeg deze via Systeemeigenschappen toe aan het domein.

De SRV-query moet een record voor `LAB-DC1.ad.lab.test` teruggeven:

```powershell safe
Resolve-DnsName -Server 192.168.56.10 -Type SRV _ldap._tcp.dc._msdcs.ad.lab.test
```

Controleer domeinaanmelding en dat beide VM's alleen VMnet2 gebruiken. Verwijder een tijdelijke update-adapter daarna.

> [!LET OP] Gebruik dit forest uitsluitend voor oefeningen. Hergebruik het niet in productie en verbind een lab met eigen DHCP-, DNS- of domeincontrollerdiensten niet bridged met een bedrijfsnetwerk.

> [!VERIFIEER] Namen van Workstation-menu's, licentievoorwaarden en ondersteunde gastversies verschillen per productrelease. Controleer de huidige Broadcom-compatibiliteitsinformatie en de Windows Server-evaluatievoorwaarden voordat je een lesomgeving uitrolt.

---
id: vm-overcommit-rekenvoorbeelden
title: VM-overcommit berekenen: geheugen en CPU met voorbeelden
category: virtualisatie
subcategory: Capaciteitsplanning
description: Bereken ingestelde VM-resources tegenover de hostcapaciteit en beoordeel geheugen- en CPU-overcommit zonder een vaste veilige ratio te veronderstellen.
kind: reference
platform: VMware Workstation en vergelijkbare hypervisors; voorbeelden in GiB en logische CPU's
difficulty: gemiddeld
tech: [virtualisatie, VMware Workstation, capaciteit, RAM, CPU]
tags: [overcommit, overprovisioning, ram, geheugen, vcpu, cpu, capaciteitsplanning, host resources, swapping, geheugenreservering]
wp: [B1-K2-W1, P2-K1-W1]
related: [vmware-workstation-prestaties-tunen, vmware-workstation-pro-installeren-systeemeisen, vmware-workstation-hyperv-conflict-oplossen]
rights: Geen bijzondere rechten nodig om capaciteit te berekenen; beheerder nodig om VM-instellingen te wijzigen
status: official
errorcodes: []
source: Number of virtual machines that can be run simultaneously in VMware Workstation - Broadcom | https://knowledge.broadcom.com/external/article/329351/number-of-virtual-machines-that-can-be-r.html | official | 2026-12-01
source: Resolving the error: The virtual machine is unable to reserve memory - Broadcom | https://knowledge.broadcom.com/external/article/308684 | official | 2026-12-01
---
Geconfigureerd vRAM is niet hetzelfde als werkelijk geheugengebruik. De hypervisor en virtuele apparaten hebben ook geheugen nodig. Een eerste planningsmaat is:

`geheugenratio = som geconfigureerd vRAM / fysiek RAM van de host`

Een ratio boven `1,0` is geheugen-overcommit, geen voorspelling van prestaties.

## Rekenvoorbeeld geheugen

Een host met 32 GiB RAM reserveert in dit voorbeeld 8 GiB voor OS, Workstation en pieken; de voorlopige VM-begroting is 24 GiB.

| VM | Geconfigureerd vRAM |
|---|---:|
| Domeincontroller | 4 GiB |
| Linux-server | 4 GiB |
| Windows-client | 8 GiB |
| Testclient | 4 GiB |
| **Totaal** | **20 GiB** |

De ratio is `20 / 32 = 0,625`. Er blijft 12 GiB over vóór host- en VM-overhead; controleer werkelijke belasting.

Vier VM's met elk 10 GiB geven samen 40 GiB (`1,25:1`). Dit kan alleen werken wanneer gelijktijdige gastvraag plus overhead binnen de hostcapaciteit blijft. Anders gaat het host-OS pagineren of kan Workstation een VM niet starten.

## CPU-overcommit

CPU-ratio is `som vCPU's / logische host-CPU's`. Twaalf vCPU's op 8 logische CPU's is `1,5:1`: lichte gasten delen de CPU meestal goed, maar gelijktijdige builds of scans kunnen wachtrijen veroorzaken.

## Werkwijze

Tel alleen VM's die tegelijk draaien. Houd hostruimte vrij, test de zwaarste combinatie en observeer paging/swap en CPU-belasting. Verlaag VM-toewijzingen of start minder VM's als de host pagineert; een groter wisselbestand maakt overcommit niet kosteloos.

> [!LET OP] Er bestaat geen universele veilige vRAM- of vCPU-ratio. Workstation-versie, host-OS, VM-overhead, workload en gelijktijdigheid bepalen de uitkomst. Gebruik vSphere-reserveringsrichtlijnen niet zonder aanpassing als een Workstation-regel.

> [!VERIFIEER] De exacte overhead en toegestane geheugengrenzen zijn product- en versieafhankelijk. Controleer de limieten van je Workstation-release en beoordeel de belasting op de eigen host; de voorbeelden zijn rekenvoorbeelden, geen Broadcom-sizinggarantie.

---
id: vm-snapshot-keten-herstel-consolidatie
title: VMware Workstation-snapshotketens controleren, consolideren en herstellen
category: virtualisatie
subcategory: VMware Workstation
description: Begrijp de relatie tussen basisdisk en delta-VMDK's, verwijder snapshots veilig en maak bij herstel eerst een volledige kopie van de VM-map.
kind: procedure
platform: VMware Workstation Pro op Windows of Linux
difficulty: gevorderd
tech: [VMware Workstation, VMDK, snapshots, vmware-vdiskmanager]
tags: [snapshot, snapshotketen, delta vmdk, consolidatie, herstel, vmware-vdiskmanager, vmsd, vmsn, virtuele schijf]
wp: [B1-K2-W1, P2-K1-W2]
related: [vmware-snapshots-clones-ovftool, vmware-workstation-disktypes-vdiskmanager, vmware-workstation-backup-vm-map, vm-troubleshooting]
rights: Lokale toegang tot de VM-map; beheerder voor sommige Workstation-installaties en bestandslocaties
status: official
errorcodes: [Virtual machine disks consolidation is needed, The file specified is not a virtual disk, not enough disk space]
source: Consolidating snapshots in VMware Workstation - Broadcom | https://knowledge.broadcom.com/external/article/340664 | official | 2026-12-01
source: Best practices when backing up a VMware Workstation virtual machine - Broadcom | https://knowledge.broadcom.com/external/article?legacyId=2006202 | official | 2026-12-01
---
## Wat is een snapshotketen?

Een snapshot is een wijzigingsdisk die naar een ouderbestand verwijst, geen back-up:

`basisdisk.vmdk → basisdisk-000001.vmdk → basisdisk-000002.vmdk (huidige schrijflaag)`

De actieve VM kan data uit elk bestand in de keten nodig hebben. Een ontbrekende of gewijzigde parent kan de keten breken.

## Eerst veiligstellen en inventariseren

Zet de gast volledig uit, sluit Workstation en kopieer de hele VM-map naar een andere locatie. Controleer de actieve disk in de `.vmx`; verwijder of bewerk geen delta-, `.vmsd`- of `.vmsn`-bestanden.

```powershell safe
Select-String -Path "D:\VMs\LAB-DC1\LAB-DC1.vmx" -Pattern 'fileName.*\.vmdk'
```

## Normale consolidatie

Als Snapshot Manager de keten toont en er voldoende ruimte is, gebruik **VM > Snapshot > Snapshot Manager > Delete All**. Dit commit de wijzigingen naar de actuele disk; het is geen rollback. Wacht tot de taak klaar is en annuleer haar niet. Controleer daarna dat de waarschuwing verdwenen is en start de VM.

## Herstel bij een ontbrekende snapshot in de manager

Als Snapshot Manager de snapshots niet toont, werk dan alleen op de kopie. Als de actieve delta en parentketen bekend en intact zijn, kloon de keten naar een nieuwe disk:

```powershell change
& "C:\Program Files (x86)\VMware\VMware Workstation\vmware-vdiskmanager.exe" `
  -r "D:\VMs\LAB-DC1\LAB-DC1-000003.vmdk" `
  -t 0 "D:\VM-Herstel\LAB-DC1-herstel.vmdk"
```

Koppel de nieuwe VMDK aan een aparte test-VM en controleer bestanden en services voordat je de bron aanpast. Bij ontbrekende parentdata of onduidelijke vertakkingen: stop en herstel uit een consistente back-up.

> [!LET OP] Snapshots zijn geen back-up en een lange keten vergroot beheer- en opslagrisico's. Verwijder delta- of descriptorbestanden nooit handmatig als herstelmethode.

> [!VERIFIEER] De precieze Snapshot Manager-menutekst, uitvoer van `vmware-vdiskmanager` en herstelmogelijkheden hangen af van Workstation-versie en ketenstructuur. Bij beschadigde metadata of een keten met meerdere vertakkingen: stop en laat de bronkopie intact totdat de keten door een VM-specialist is beoordeeld.

---
id: vmware-workstation-hyperv-conflict-oplossen
title: VMware Workstation en Hyper-V/VBS-conflicten op Windows onderzoeken
category: virtualisatie
subcategory: VMware Workstation
description: Diagnoseer opstartfouten en prestatieverlies door Hyper-V, Windows Hypervisor Platform en VBS, en kies bewust tussen compatibiliteit en directe hypervisor-toegang.
kind: troubleshooting
platform: Windows 10/11-host met VMware Workstation Pro
difficulty: gemiddeld
tech: [VMware Workstation, Hyper-V, Windows Hypervisor Platform, VBS, Credential Guard]
tags: [hyper-v conflict, vbs, credential guard, device guard, memory integrity, windows hypervisor platform, vmware workstation fout, nested virtualization]
wp: [B1-K2-W1, P2-K1-W2]
related: [vmware-workstation-nested-virtualization, vmware-workstation-pro-installeren-systeemeisen, vm-troubleshooting]
rights: Lokale beheerder nodig voor Windows-functies, BCD-instellingen en beveiligingsbeleid
status: official
errorcodes: [VMware Workstation and Device/Credential Guard are not compatible, Your host does not meet minimum requirements, Virtualized Intel VT-x/EPT is not supported]
source: Virtualized Intel VT-x/EPT is not supported on this platform in VMware Workstation - Broadcom | https://knowledge.broadcom.com/external/article/389469/virtualized-intel-vtxept-is-not-supporte.html | official | 2026-12-01
source: Error: Your host does not meet minimum requirements to run VMware Workstation with Hyper-V or Device/Credential Guard enabled - Broadcom | https://knowledge.broadcom.com/external/article?legacyId=76918 | official | 2026-12-01
---
Hyper-V, VBS/Memory Integrity, Windows Sandbox en WSL2 kunnen de Windows-hypervisor activeren. Afhankelijk van versies kan Workstation via Windows Hypervisor Platform werken; nested functies of oudere combinaties kunnen directe VT-x/EPT- of AMD-V-toegang nodig hebben. Mogelijke symptomen zijn startfouten en prestatieverlies.

## Diagnose

Werk Windows en Workstation bij. Controleer virtualisatie in Taakbeheer en open `msinfo32` om te zien of een hypervisor is gedetecteerd. Bekijk de VM-log op `Monitor Mode` en test een gewone VM om een nested-only probleem te onderscheiden.

```powershell safe
bcdedit /enum {current}
```

Wil je Hyper-V/VBS/WSL2 behouden, gebruik dan een door Broadcom ondersteunde combinatie en accepteer dat sommige nested functies niet tegelijk beschikbaar zijn. Heb je directe VT-toegang nodig, schakel de Windows-hypervisor alleen bewust en tijdelijk uit.

Na toestemming kun je de hypervisor voor de volgende start uitschakelen en de host herstarten:

```powershell change admin
bcdedit /set hypervisorlaunchtype off
```

Herstel de normale startinstelling daarna:

```powershell change admin
bcdedit /set hypervisorlaunchtype auto
```

Controleer daarna de VM en zet Hyper-V/WSL2 terug aan als ze nodig zijn.

> [!LET OP] Het uitschakelen van VBS of Hyper-V verlaagt de beveiliging of schakelt functies uit. Pas dit niet toe op een beheerde bedrijfscomputer zonder akkoord van de beheerder.

> [!VERIFIEER] De minimumvereisten voor de Windows Hypervisor Platform-route en de menu-indicatoren verschillen per Workstation-release en Windows-build. Controleer de actuele Broadcom KB voor jouw exacte combinatie; de BCD-wijziging is alleen een diagnostische keuze, geen universele oplossing.

---
id: vmware-workstation-ubuntu-server-gast
title: Ubuntu Server als gast in VMware Workstation installeren
category: virtualisatie
subcategory: VMware Workstation
description: Maak een Ubuntu Server-VM aan, installeer vanaf ISO, stel NAT of host-only in en installeer open-vm-tools uit de distributierepository.
kind: procedure
platform: VMware Workstation Pro op Windows of Linux; Ubuntu Server LTS als gast
difficulty: beginner
tech: [VMware Workstation, Ubuntu Server, open-vm-tools, VMDK, NAT]
tags: [ubuntu server vm, linux gast, iso installeren, open-vm-tools, vmware tools, nat, host-only, virtuele machine]
wp: [B1-K2-W1, B1-K2-W2]
related: [vmware-workstation-nieuwe-vm-wizard-easy-install, vmware-workstation-netwerkmodi, vmware-workstation-tools-shared-folders]
rights: Lokale rechten om Workstation-VM's te maken; sudo in de Ubuntu-gast voor pakketinstallatie
status: official
errorcodes: []
source: Basic installation - Ubuntu Server documentation | https://ubuntu.com/server/docs/installation/ | official | 2026-12-01
source: Installing VMware Tools in an Ubuntu Virtual Machine - Broadcom | https://knowledge.broadcom.com/external/article/315313/installing-vmware-tools-in-an-ubuntu-vir.html | official | 2026-12-01
source: VMware Tools compatibility with guest operating systems - Broadcom | https://knowledge.broadcom.com/external/article/313371/how-to-install-vmware-tools.html | official | 2026-12-01
---
Download een Ubuntu Server LTS-ISO van Ubuntu. Maak via **File > New Virtual Machine** een VM. Als oefenprofiel kun je 2 vCPU, 4 GiB RAM en 25–40 GB virtuele opslag gebruiken. Kies NAT voor uitgaand internet of host-only voor een afgesloten lab.

> [!VERIFIEER] Kies in de wizard de exacte Ubuntu-release en firmware-/hardwarecompatibiliteit die jouw Workstation-release ondersteunt. Menu's en aanbevolen resources kunnen veranderen.

## Installeren

Start vanaf de ISO, kies taal en netwerk en installeer op de virtuele VM-schijf. Gebruik een gewone gebruiker met sterk wachtwoord; kies OpenSSH alleen als je remote beheer nodig hebt. Herstart na de installatie en controleer:

```bash safe
hostnamectl
ip address
lsblk
```

Installeer de door Ubuntu geleverde `open-vm-tools`:

```bash change admin
sudo apt update
sudo apt install open-vm-tools
```

Controleer de service:

```bash safe
systemctl status open-vm-tools
```

Een desktopgast kan ook `open-vm-tools-desktop` gebruiken. Test IP-adres en DNS; bridged plaatst de VM op het fysieke netwerk.

> [!LET OP] Een snapshot vervangt geen back-up van de Ubuntu-data. Bewaar belangrijke bestanden buiten de VM of neem een consistente back-up van de volledige VM-map.

---
id: vmware-workstation-disktypes-vdiskmanager
title: VMware Workstation VMDK-typen en vmware-vdiskmanager gebruiken
category: virtualisatie
subcategory: VMware Workstation
description: Vergelijk growable en preallocated VMDK's, monolithic en split disks, en converteer een virtuele disk met behoud van de bron.
kind: reference
platform: VMware Workstation Pro op Windows of Linux
difficulty: gemiddeld
tech: [VMware Workstation, VMDK, vmware-vdiskmanager, opslag]
tags: [vmdk, virtual disk, growable, thin, preallocated, split disk, monolithic, vmware-vdiskmanager, conversie, opslagbeheer]
wp: [B1-K2-W1, P2-K1-W1]
related: [vmware-workstation-vm-bestanden-uitleg, vmware-workstation-backup-vm-map, vmware-vmdisk-vdiskmanager]
rights: Schrijfrechten op bron- en doelmap; administrator/root kan nodig zijn afhankelijk van installatiepad
status: official
errorcodes: []
source: Changing a monolithic disk to a split disk in VMware Workstation - Broadcom | https://knowledge.broadcom.com/external/article/302738/changing-a-monolithic-disk-to-a-split-di.html | official | 2026-12-01
source: Number of virtual machines that can be run simultaneously in VMware Workstation - Broadcom | https://knowledge.broadcom.com/external/article/329351/number-of-virtual-machines-that-can-be-r.html | official | 2026-12-01
---
Een growable disk groeit met gastdata; preallocated reserveert ruimte vooraf. Monolithic gebruikt één hostbestand en split verdeelt dit in delen.

In de door Broadcom beschreven Workstation-typen betekenen de klassieke waarden:

| `-t` | Type | Praktisch gevolg |
|---:|---|---|
| 0 | Growable, één bestand (monolithic sparse) | Eén descriptor/databestand; groeit met gebruik |
| 1 | Growable, opgesplitst in delen (split sparse) | Meerdere hostbestanden; groeit met gebruik |
| 2 | Preallocated, één bestand (monolithic flat) | Ruimte vooraf reserveren in één bestand |
| 3 | Preallocated, opgesplitst (split flat) | Ruimte vooraf reserveren in meerdere delen |

Kies op basis van ruimte en bestandslimieten; split is niet automatisch sneller. Snapshots gebruiken daarnaast delta-VMDK's.

## Versie en pad controleren

Controleer eerst welke opties de lokaal geïnstalleerde utility ondersteunt:

```powershell safe
& "C:\Program Files (x86)\VMware\VMware Workstation\vmware-vdiskmanager.exe" -h
```

Zet de VM uit en kopieer de volledige map voordat je een disk omzet.

## Voorbeeld: monolithic naar split sparse converteren

Voorbeeld: `-r` leest de bron, `-t 1` vraagt een growable splitdisk en het laatste pad is een nieuwe doelnaam.

```powershell change
& "C:\Program Files (x86)\VMware\VMware Workstation\vmware-vdiskmanager.exe" `
  -r "D:\VMs\Ubuntu\Ubuntu.vmdk" `
  -t 1 "D:\VMs\Ubuntu\Ubuntu-split.vmdk"
```

Voeg de doel-VMDK aan een aparte test-VM toe. Controleer partities en bestanden voordat je de brondisk uit gebruik neemt.

> [!LET OP] Selecteer voor een conversie niet een willekeurig bestand uit de map. Gebruik de VMDK-descriptor die in de VM-instellingen staat. Verwijder de bron of oude snapshotbestanden niet als onderdeel van dezelfde stap.

> [!VERIFIEER] De klassieke `-t`-waarden en utility-opties kunnen per Workstation-release verschillen. Controleer `vmware-vdiskmanager -h` op de geïnstalleerde versie en behandel getoonde opties als leidend.

---
id: vmware-workstation-backup-vm-map
title: Een VMware Workstation-VM-map veilig back-uppen en terugzetten
category: virtualisatie
subcategory: VMware Workstation
description: Maak een consistente kopie van alle VM-bestanden, herstel deze op een andere locatie en valideer de kopie zonder de enige bron te overschrijven.
kind: procedure
platform: VMware Workstation Pro op Windows of Linux
difficulty: beginner
tech: [VMware Workstation, back-up, VMDK, VMX, herstel]
tags: [vmware backup, vm-map, kopie maken, herstel, volledige kopie, snapshots, vmdk, vmx, uuid]
wp: [B1-K2-W1, B1-K3-W1]
related: [vmware-workstation-vm-bestanden-uitleg, vmware-workstation-vm-migreren-tussen-hosts, vm-snapshot-keten-herstel-consolidatie]
rights: Lees- en schrijfrechten op de bron- en back-upbestemming
status: official
errorcodes: []
source: Best practices when backing up a VMware Workstation virtual machine - Broadcom | https://knowledge.broadcom.com/external/article?legacyId=2006202 | official | 2026-12-01
source: Changing or keeping a UUID for a moved virtual machine - Broadcom | https://knowledge.broadcom.com/external/article?legacyId=1541 | official | 2026-12-01
---
Een VM-map bevat onder meer `.vmx`, VMDK's, firmware- en snapshotbestanden. Kopieer de hele map; alleen de basis-VMDK kan actuele snapshotdata missen.

## Back-up maken

Sluit de gast normaal af, controleer **Powered Off** en sluit Workstation. Kopieer de hele map naar een andere schijf en controleer de vrije ruimte. Noteer datum en snapshotstatus. Test vanuit een aparte map; kies **I copied it** als de bron nog bestaat en begin met de netwerkadapter uit.

Een snapshot is geen back-up. Consolideer alleen via Snapshot Manager als je de snapshotboom niet nodig hebt en er genoeg ruimte is.

## Terugzetten

Zet de kopie in een nieuwe map en open het `.vmx`-bestand. Kies **I moved it** voor dezelfde machine of **I copied it** voor een extra VM. Start eerst zonder netwerk; controleer data, applicaties en daarna pas MAC/IP- en domeinidentiteit.

Verifieer dat de VM vanaf de back-up start, recente bestanden aanwezig zijn en er nog een onafhankelijke kopie van belangrijke data bestaat.

> [!LET OP] Kopieer geen draaiende of suspended VM-map als gewone bestandskopie en overschrijf nooit de enige werkende VM om een restore te testen.

> [!VERIFIEER] Workstation vraagt afhankelijk van versie en context hoe de UUID moet worden behandeld en kan ook MAC-adresgedrag aanpassen. Controleer na herstel de VM-identiteit en het netwerk voordat bron en kopie tegelijk actief zijn.

---
id: vmware-workstation-nested-virtualization
title: Nested virtualization in VMware Workstation inschakelen en testen
category: virtualisatie
subcategory: VMware Workstation
description: Geef hardwarevirtualisatie door aan een gast-VM voor een lab met bijvoorbeeld Hyper-V of een andere hypervisor, en controleer de host-, gast- en supportbeperkingen.
kind: procedure
platform: VMware Workstation Pro op x86-hosts met Intel VT-x/EPT of AMD-V/RVI
difficulty: gevorderd
tech: [VMware Workstation, nested virtualization, VT-x, EPT, AMD-V, RVI]
tags: [nested virtualization, nested vm, vt-x, ept, amd-v, rvi, hyper-v in vm, esxi lab, kvm]
wp: [P2-K1-W1, P2-K1-W2]
related: [vmware-workstation-hyperv-conflict-oplossen, vmware-workstation-vmx-opties-referentie, hyperv-nested-virtualization-inschakelen]
rights: Beheerder op de host; beheerrechten binnen de buitenste VM
status: official
errorcodes: [Virtualized Intel VT-x/EPT is not supported on this platform, This host appears to be running in a virtual machine with VHV disabled]
source: Virtualized Intel VT-x/EPT is not supported on this platform in VMware Workstation - Broadcom | https://knowledge.broadcom.com/external/article/389469/virtualized-intel-vtxept-is-not-supporte.html | official | 2026-12-01
source: Support for running ESXi as a nested virtualization solution - Broadcom | https://knowledge.broadcom.com/external/article?articleNumber=313547 | official | 2026-12-01
---
Nested virtualization laat een hypervisor in een Workstation-VM weer VM's starten. Hardwarevirtualisatie moet op de fysieke host actief zijn; bij een VM-in-VM moet de buitenste hypervisor extensies doorgeven.

## Inschakelen

Controleer in firmware/UEFI dat Intel VT-x of AMD SVM/AMD-V aan staat en bevestig dit in Taakbeheer. Zet de VM volledig uit, open **VM Settings > Processors**, schakel het doorgeven van VT-x/EPT of AMD-V/RVI in en start opnieuw. Test met een kleine binnenste VM.

Windows Hyper-V/VBS kan botsen met nested extensies. Plan CPU, RAM en opslag voor beide lagen. Broadcom sluit diverse nested hypervisors uit van productie-support; ESXi-in-Workstation is alleen voor lab/test. Controleer bij een fout ook de buitenste hypervisorlog.

> [!LET OP] Start geen nested hypervisor in een VM die op het bedrijfsnetwerk staat zonder netwerk- en beveiligingsontwerp. Een tweede hypervisor kan DHCP, bridge-netwerken en managementtoegang beïnvloeden.

> [!VERIFIEER] Beschikbare processoropties en officieel ondersteunde nested scenario's verschillen per Workstation-, Windows- en CPU-versie. Controleer de actuele Broadcom-ondersteuningsmatrix; veronderstel niet dat elke hypervisor binnen Workstation wordt ondersteund.

---
id: vmware-workstation-ovf-ova-ovftool-import-export
title: OVF en OVA importeren en exporteren met VMware Workstation en OVF Tool
category: virtualisatie
subcategory: VMware Workstation
description: Begrijp OVF-pakketten en OVA-archieven, importeer deze via Workstation en gebruik OVF Tool voor export of geautomatiseerde pakketconversie.
kind: procedure
platform: VMware Workstation Pro; OVF Tool op Windows, Linux of macOS
difficulty: gemiddeld
tech: [VMware Workstation, OVF, OVA, OVF Tool, ovftool]
tags: [ovf, ova, ovftool, import vm, export vm, appliance, vmware, virtuele machine verplaatsen]
wp: [B1-K2-W1, P2-K1-W1]
related: [vmware-workstation-vm-migreren-tussen-hosts, vmware-workstation-hardwareversie-compatibiliteit, vmware-snapshots-clones-ovftool]
rights: Lees- en schrijfrechten op de VM- en exportmappen; Workstation-beheerrechten afhankelijk van installatielocatie
status: official
errorcodes: [The import failed because the OVF did not pass specification conformance or virtual hardware compliance checks]
source: VMware Workstation Pro 17.0 User Guide - Broadcom | https://techdocs2-prod.adobecqms.net/content/dam/broadcom/techdocs/us/en/pdf/vmware/desktop-hypervisors/workstation/vmware-workstation-pro-17-0.pdf | official | 2026-12-01
source: Open Virtualization Format (OVF) Tool - Broadcom Developer Portal | https://developer.broadcom.com/tools/open-virtualization-format-ovf-tool/latest | official | 2026-12-01
---
OVF is een pakket met een `.ovf`-descriptor en bijbehorende disks; OVA bundelt de pakketinhoud in één bestand. Import controleert ook hardwarecompatibiliteit.

## OVF of OVA importeren via Workstation

Zet de bron uit en houd alle OVF-bestanden bijeen. Kies **File > Open**, selecteer OVF/OVA, geef de VM een naam/map en importeer. Beoordeel compatibiliteitswaarschuwingen en start eerst zonder bridged netwerk.

## Exporteren met OVF Tool

Installeer OVF Tool van Broadcom of gebruik de meegeleverde versie. Controleer lokaal pad en helpuitvoer.

Exporteer een afgesloten VM vanaf de `.vmx` naar een OVF-pakket:

```powershell change
& "C:\Program Files (x86)\VMware\VMware Workstation\OVFTool\ovftool.exe" `
  "D:\VMs\Ubuntu\Ubuntu.vmx" `
  "D:\Exports\Ubuntu.ovf"
```

De export schrijft meerdere pakketbestanden; houd ze samen. Gebruik voor OVA de exportfunctie van je Workstation-release of de actuele OVF Tool User Guide.

Controleer VMDK's, descriptor en vrije ruimte. Een conformance-fout kan wijzen op een niet-ondersteund virtueel apparaat; pas OVF-XML niet blind aan. Na import kunnen UUID/MAC, netwerkinterfaces en Tools veranderen.

> [!LET OP] OVF/OVA export en import consolideren niet automatisch iedere applicatie- of databaseconsistentie. Sluit de gast netjes af en maak een aparte back-up voordat je een pakket migreert.

> [!VERIFIEER] De Workstation-menu's, vTPM-ondersteuning, OVF-versie en `ovftool`-opties hangen af van de productrelease. De genoemde GUI-stappen zijn gedocumenteerd voor Workstation Pro 17; controleer de huidige User Guide en lokale `ovftool --help` voor nieuwere versies.

---
id: vmware-workstation-vm-migreren-tussen-hosts
title: Een VMware Workstation-VM veilig tussen twee hosts migreren
category: virtualisatie
subcategory: VMware Workstation
description: Verplaats een volledige VM-map naar een nieuwe Workstation-host, controleer compatibiliteit en kies de juiste UUID-optie voor verplaatsen of kopiëren.
kind: procedure
platform: VMware Workstation Pro op Windows of Linux-hosts
difficulty: gemiddeld
tech: [VMware Workstation, migratie, VMDK, VMX, hardware compatibility]
tags: [vm migreren, workstation host, vmx, vmdk, uuid, mac-adres, hardwarecompatibiliteit, kopiëren, verplaatsen]
wp: [B1-K2-W1, B1-K3-W1]
related: [vmware-workstation-backup-vm-map, vmware-workstation-hardwareversie-compatibiliteit, vmware-workstation-ovf-ova-ovftool-import-export]
rights: Lees- en schrijfrechten op bron en doel; Workstation geïnstalleerd op beide hosts
status: official
errorcodes: []
source: Changing or keeping a UUID for a moved virtual machine - Broadcom | https://knowledge.broadcom.com/external/article?legacyId=1541 | official | 2026-12-01
source: Best practices when backing up a VMware Workstation virtual machine - Broadcom | https://knowledge.broadcom.com/external/article?legacyId=2006202 | official | 2026-12-01
---
Controleer Workstation-hardwarecompatibiliteit, vrije ruimte en externe disk-/ISO-/share-paden. Noteer netwerk en snapshots; maak zo nodig eerst een volledige back-up.

## Verplaatsen

Sluit de gast normaal af en zet haar volledig uit. Sluit Workstation en kopieer de hele VM-map, inclusief disks en snapshots. Open het `.vmx`-bestand op de doelhost en controleer alle paden. Kies **I moved it** als dit dezelfde machine is. Controleer netwerkmodus en start daarna de VM; valideer OS, apps, IP/DNS en VMware Tools voordat je de bron uit gebruik neemt.

## Een extra kopie maken

Kies **I copied it** als bron en kopie naast elkaar bestaan. Controleer MAC/IP en domeinidentiteit; domeinclients of machinegebonden licenties kunnen extra herregistratie vragen.

Startfout? Controleer ontbrekende VMDK-delen, paden in VM Settings en hardwareversie. Downgrade hardware niet zonder back-up; installeer Tools opnieuw als de hostwissel dat vereist.

> [!LET OP] Verwijder de bron pas nadat de kopie op de doelhost zelfstandig is gestart en de eigenaar de applicatie- en datacontrole heeft bevestigd.

> [!VERIFIEER] De UUID-vraag en ondersteunde hardwareversies verschillen per Workstation-release. Controleer bij een platform- of architectuurwissel de actuele compatibiliteitsmatrix; een gekopieerde VM garandeert geen gast-OS- of applicatieondersteuning.
