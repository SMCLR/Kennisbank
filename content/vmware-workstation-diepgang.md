---
id: vmware-workstation-pro-installeren-systeemeisen
title: VMware Workstation Pro installeren op Windows en Linux: systeemeisen en controle
category: virtualisatie
subcategory: VMware Workstation
description: Controleer of je host geschikt is (VT-x/AMD-V, RAM, schijf) en installeer VMware Workstation Pro op een Windows- of Linux-host, inclusief de kernelmodules op Linux.
kind: procedure
platform: VMware Workstation Pro 17.x op Windows 10/11 en Linux-host
version: Workstation Pro 17.x; exacte eisen staan in de releasenotes van jouw versie
difficulty: beginner
tech: [VMware, Workstation, Windows, Linux]
tags: [vmware, workstation, workstation pro, installatie, install, systeemeisen, requirements, vt-x, amd-v, vmmon, vmnet, modconfig, bundle, host, kernelmodules, virtualisatie, virtualization]
wp: [B1-K2-W1, B1-K1-W3]
related: [vmware-workstation-netwerkmodi, vm-troubleshooting, vmware-workstation-hyperv-conflict-oplossen]
rights: Beheerder (Windows) of root/sudo (Linux) voor installatie
status: unverified
source: VMware Workstation Pro documentatie (Broadcom, hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Je zet VMware Workstation Pro op een fysieke Windows- of Linux-computer (de host) en controleert vooraf of die computer virtualisatie ondersteunt. Fusion (macOS) bestaat ook, maar valt buiten dit artikel.

## Wanneer gebruik je dit?

- Je bouwt een lokaal testlab op een laptop of desktop.
- Een eerdere installatie is mislukt en je wilt de basis controleren.
- Je stapt over van een andere hypervisor en wilt weten wat de host nodig heeft.

## Eisen controleren

Een 64-bit x86-processor met hardwarevirtualisatie (Intel VT-x of AMD-V) is nodig, en die moet in de firmware (BIOS/UEFI) aanstaan. Reken daarnaast op voldoende RAM voor host plus alle VM's die je tegelijk draait, en snelle schijfruimte (SSD aanbevolen). De exacte minimale versies van host-OS en CPU staan in de releasenotes van jouw Workstation-versie.

```powershell safe
(Get-CimInstance Win32_Processor).VirtualizationFirmwareEnabled
Get-CimInstance Win32_ComputerSystem | Select-Object TotalPhysicalMemory
Get-PSDrive C | Select-Object Used, Free
```

```bash safe
lscpu | grep -i virtualization
grep -Ec '(vmx|svm)' /proc/cpuinfo
free -h
df -h ~
```

## Installatie op Windows

1. Download het installatiebestand van de officiele Broadcom-supportportal (aanmelden kan nodig zijn).
2. Start het bestand als beheerder en volg de wizard. Laat de optie voor de Enhanced Keyboard Driver naar eigen inzicht staan.
3. Herstart als de installer dat vraagt.
4. Start Workstation en kies bij de licentie de optie die bij jouw situatie past.

Na installatie staan de opdrachtregelprogramma's (`vmrun.exe`, `vmware-vdiskmanager.exe`, `vmnetcfg.exe`) in de programmamap van Workstation, meestal onder `C:\Program Files (x86)\VMware\VMware Workstation\`.

## Installatie op Linux

```bash change admin
sudo apt update
sudo apt install build-essential linux-headers-$(uname -r)
chmod +x VMware-Workstation-Full-17.x.x-12345678.x86_64.bundle
sudo ./VMware-Workstation-Full-17.x.x-12345678.x86_64.bundle
sudo vmware-modconfig --console --install-all
```

De bestandsnaam hierboven is een voorbeeld; gebruik de naam van het bestand dat je hebt gedownload. De modules `vmmon` en `vmnet` worden tegen jouw kernel gebouwd, daarom zijn de kernel-headers nodig.

```bash safe
lsmod | grep -E 'vmmon|vmnet'
vmware --version
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `VirtualizationFirmwareEnabled` | `True` als VT-x/AMD-V in de firmware aanstaat |
| `vmware-modconfig --console --install-all` | bouwt en installeert de kernelmodules op Linux |
| `vmmon`, `vmnet` | kernelmodules voor virtualisatie en virtuele netwerken |

## Voorbeeld

Een laptop met 32 GB RAM en een 1 TB SSD kan comfortabel een host (8 GB), een domeincontroller (4 GB) en twee clients (2x 4 GB) tegelijk draaien. Het totaal van de VM-toewijzingen blijft dan onder het fysieke RAM min wat de host zelf nodig heeft.

## Verwachte uitvoer

```text output
True
```

Op Linux geeft `grep -Ec '(vmx|svm)' /proc/cpuinfo` een getal groter dan 0 (het aantal logische processoren met de vlag).

## Veelvoorkomende fouten

- **`False` bij VirtualizationFirmwareEnabled**: zet in de BIOS/UEFI de optie voor Intel Virtualization Technology of SVM Mode aan. Let op: als Windows Hyper-V actief is, kan de waarde `False` tonen terwijl het wel aanstaat; zie het artikel over het Hyper-V-conflict.
- **Linux: modules niet gebouwd**: headers van de draaiende kernel ontbreken; installeer ze en draai `vmware-modconfig` opnieuw.
- **Linux met Secure Boot**: onondertekende modules worden geweigerd; onderteken ze (MOK) of zet Secure Boot uit.

## Controle achteraf

Start Workstation en maak een lege test-VM zonder schijf-OS aan. Start je die zonder foutmelding over VT-x, dan werkt de basis.

## Waarschuwingen

> [!LET OP] Licentievoorwaarden en downloadlocaties zijn na de overname door Broadcom meermaals gewijzigd. Controleer de actuele voorwaarden en het downloadkanaal zelf; dit artikel doet daar geen uitspraak over.

> [!VERIFIEER] Productversie, bestandsnamen en exacte eisen zijn niet live gecontroleerd tegen de Broadcom-documentatie.

---
id: vmware-workstation-nieuwe-vm-wizard-easy-install
title: VMware Workstation: nieuwe VM maken met de wizard (Typical, Custom en Easy Install)
category: virtualisatie
subcategory: VMware Workstation
description: Verschil tussen de Typical- en Custom-wizard, wat Easy Install automatisch doet en welke keuzes je later nauwelijks meer kunt wijzigen.
kind: procedure
platform: VMware Workstation Pro 17.x
version: Workstation Pro 17.x; schermtekst kan per versie licht afwijken
difficulty: beginner
tech: [VMware, Workstation, ISO]
tags: [vmware, workstation, new virtual machine, wizard, typical, custom, easy install, iso, guest os, firmware, uefi, bios, scsi, nvme, sata, lsi logic, pvscsi, disk, nieuwe vm]
wp: [B1-K2-W1, B1-K1-W3]
related: [vmware-workstation-pro-installeren-systeemeisen, vmware-workstation-hardwareversie-compatibiliteit, vmware-workstation-ubuntu-server-gast]
rights: Geen beheerder nodig voor het maken van een VM
status: unverified
source: VMware Workstation Pro documentatie (Broadcom, hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

De wizard New Virtual Machine bepaalt de basis van je VM: hardwareversie, firmware, schijfcontroller, schijfgrootte en netwerk. Dit artikel legt uit waar Typical eindigt en Custom begint, en wanneer Easy Install helpt of juist in de weg zit.

## Wanneer gebruik je dit?

- Je maakt je eerste VM en wilt weten welke keuze je moet maken.
- Je wilt een VM met UEFI, NVMe of een specifieke controller en Typical biedt dat niet aan.
- Een automatisch geinstalleerde VM gedraagt zich anders dan je verwacht.

## Procedure

1. Kies File, New Virtual Machine (of Ctrl+N).
2. Kies **Typical** voor snelle standaardwaarden of **Custom (advanced)** voor controle over de hardware.
3. Kies de installatiebron: een ISO-bestand, een fysieke schijf of later installeren (*I will install the operating system later*).
4. Kies het gast-besturingssysteem en de versie. Deze keuze bepaalt standaardhardware en welke Tools-aanpassingen toegepast worden.
5. Naam en locatie: kies een map op een snelle schijf met genoeg ruimte, bijvoorbeeld `D:\VMs\dc01`.
6. Geef schijfgrootte en kies of die in een of meerdere bestanden wordt opgeslagen.
7. Controleer de samenvatting en pas via *Customize Hardware* aan voor je aanmaakt.

## Verschillen tussen Typical en Custom

| Onderwerp | Typical | Custom |
|---|---|---|
| Hardwarecompatibiliteit | standaard van de huidige versie | keuze mogelijk (zie hardwareversie-artikel) |
| Firmware (BIOS/UEFI) | standaard van het gast-OS | in de wizard of later via Options, Advanced |
| Schijfcontroller | automatisch gekozen | keuze uit onder meer SCSI-, SATA- en NVMe-opties |
| Schijftype | automatisch | keuze van type (nieuw, bestaand of fysiek) |
| Netwerk | standaard NAT | keuze van modus |

## Easy Install

Als je een ISO van een herkend Windows- of Linuxbesturingssysteem kiest, kan Workstation de installatie automatiseren (gebruikersnaam, wachtwoord, productsleutel) en daarna Tools installeren. Dat is handig voor een snelle test-VM. Voor een VM die later een template wordt, of met een eigen partitie-indeling, kies je liever *I will install the operating system later* en installeer je handmatig.

```bash safe
# Linux-host: standaard VM-map controleren
ls -la ~/vmware/
```

```powershell safe
# Windows-host: standaard VM-map
Get-ChildItem "$env:USERPROFILE\Documents\Virtual Machines" | Select-Object Name, LastWriteTime
```

## Parameters

| Keuze | Gevolg |
|---|---|
| Gast-OS en versie | bepaalt standaard-hardware (`guestOS` in het .vmx-bestand) |
| Single of split disk | een groot .vmdk of stukken van 2 GB |
| Allocate all disk space now | schijf wordt direct volledig gereserveerd |
| Firmware | UEFI is nodig voor Secure Boot en Windows 11 |

## Voorbeeld

Voor een Windows Server-lab: Custom, Workstation 17.x-compatibiliteit, ISO later, gast *Microsoft Windows* met de versie van je ISO, 2 vCPU, 4096 MB RAM, NAT of een eigen vmnet, 60 GB schijf als een thin bestand.

## Verwachte uitvoer

Na afloop staat de VM in de lijst links en bevat de map minimaal een `.vmx`, `.vmdk` en `.nvram`. Zie het artikel over VM-bestanden.

## Veelvoorkomende fouten

- **VM start niet van de ISO**: CD/DVD staat niet op *Connect at power on* of de ISO-verwijzing is leeg.
- **Windows-installatie ziet geen schijf**: de schijfcontroller wordt niet standaard door de Windows-installer herkend; kies de controller die bij het gast-OS past of laad het stuurprogramma.
- **Verkeerd gast-OS gekozen**: later wijzigen kan via VM Settings, Options, General, maar standaardhardware blijft zoals de wizard maakte.

## Controle achteraf

Controleer in VM Settings het aantal processoren, het geheugen, de CD/DVD-verbinding en de netwerkadapter voordat je de VM voor het eerst start.

## Waarschuwingen

> [!TIP] Maak direct na de basisinstallatie en het installeren van Tools een snapshot of een template; zie de artikelen over snapshots en clones.

> [!VERIFIEER] Menuteksten en standaardwaarden kunnen per Workstation-versie verschillen.

---
id: vmware-workstation-vm-bestanden-uitleg
title: VMware Workstation VM-bestanden: .vmx, .vmdk, .vmsd, .vmsn, .nvram, .vmss en .lck
category: virtualisatie
subcategory: VMware Workstation
description: Wat elk bestand in een Workstation-VM-map doet, welke je mag back-uppen of verwijderen en welke bij verlies de VM breken.
kind: reference
platform: VMware Workstation Pro/Player 16.x en 17.x
version: Workstation 16.x/17.x; bestandsnamen volgen de VM-naam
difficulty: beginner
tech: [VMware, Workstation, vmx, vmdk]
tags: [vmware, vmx, vmdk, vmsd, vmsn, vmss, vmem, nvram, vmxf, lck, log, vm-map, bestanden, snapshot, delta, flat, sparse, files, extensie]
wp: [B1-K2-W1, B1-K1-W3]
related: [vmware-workstation-vmx-opties-referentie, vmware-workstation-disktypes-vdiskmanager, vmware-workstation-backup-vm-map]
rights: Leesrechten op de VM-map
status: unverified
source: VMware Workstation Pro documentatie (Broadcom, hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Een VM in Workstation is een map met bestanden. Wie weet wat elk bestand doet, kan veilig back-uppen, verplaatsen en opruimen, en begrijpt foutmeldingen zoals *file is in use*.

## Wanneer gebruik je dit?

- Je wilt een VM kopieren of back-uppen en weet niet wat essentieel is.
- De map is veel groter dan de schijf van de VM.
- Je ziet een map met de naam `*.lck` en wilt weten of die weg mag.

## Overzicht

| Bestand | Inhoud | Opmerking |
|---|---|---|
| `naam.vmx` | configuratie in tekst (hardware, netwerk, opties) | essentieel; klein |
| `naam.vmdk` | virtuele schijf of de descriptor ervan | essentieel; groot |
| `naam-s001.vmdk`, `naam-flat.vmdk` | data-extents van de schijf | bij gesplitste of pre-allocated schijven |
| `naam-000001.vmdk` | snapshotschijf (delta) | groeit na een snapshot |
| `naam.vmsd` | metadata van snapshots | tekst; hoort bij de snapshotketen |
| `naam-Snapshot1.vmsn` | VM-toestand en configuratie bij een snapshot | hoort bij het snapshot |
| `naam.vmss` | suspendtoestand (geheugen bij suspend) | alleen als de VM gesuspend is |
| `naam.vmem` | geheugenpagina's, soms | tijdelijk |
| `naam.nvram` | BIOS/UEFI-instellingen van de VM | klein; verlies zet firmware terug op standaard |
| `naam.vmxf` | extra configuratie (bijvoorbeeld voor teams) | klein |
| `vmware.log`, `vmware-0.log` ... | logboeken | handig voor troubleshooting |
| `naam.vmx.lck` of `*.lck` (map) | vergrendeling door een draaiend of gecrasht proces | zie waarschuwing |

## Commando's

```powershell safe
Get-ChildItem "D:\VMs\dc01" | Sort-Object Length -Descending | Select-Object Name, @{n='MB';e={[math]::Round($_.Length/1MB,1)}}
```

```bash safe
ls -lhS ~/vmware/dc01/
cat ~/vmware/dc01/dc01.vmx | head -30
```

Een deel van een .vmx-bestand ziet er zo uit:

```ini safe
.encoding = "windows-1252"
displayName = "dc01"
guestOS = "windows2019srvnext-64"
memsize = "4096"
numvcpus = "2"
scsi0:0.fileName = "dc01.vmdk"
```

## Parameters

| Begrip | Betekenis |
|---|---|
| Descriptor | klein tekstbestand in een .vmdk dat de extents en het disktype beschrijft |
| Extent | het stuk dat echt data bevat |
| Delta | schijf met alleen wijzigingen sinds een snapshot |

## Voorbeeld

Een VM van 60 GB (thin) met drie snapshots kan 90 GB beslaan omdat elk snapshot een eigen delta met wijzigingen houdt, plus een `.vmsn` per snapshot en eventueel een `.vmem` als het geheugen is meegenomen.

## Verwachte uitvoer

Een kleine descriptor en een of meer grote extents; bij een draaiende VM verschijnt het lock-object (`.lck`).

## Veelvoorkomende fouten

- **Alleen de .vmx gekopieerd**: zonder de .vmdk-bestanden start de VM niet.
- **.vmdk-descriptor en extents gescheiden**: de descriptor verwijst naar extentbestanden met naam; hernoemen van alleen het ene bestand breekt de verwijzing.
- **Snapshotbestanden verwijderd met de hand**: breekt de keten en kan de VM onbruikbaar maken.

## Controle achteraf

Controleer na een kopie dat de VM start en dat de schijfverwijzing in de .vmx (`scsi0:0.fileName`) naar een bestaand bestand wijst.

## Waarschuwingen

> [!WAARSCHUWING] Verwijder nooit .vmdk-, .vmsd- of .vmsn-bestanden handmatig als de VM snapshots heeft. Gebruik Snapshot Manager of `vmrun deleteSnapshot`.

> [!INFO] Een `.lck` is een vergrendeling, geen data. Verwijder die alleen als zeker is dat de VM niet draait en geen enkel VMware-proces de bestanden gebruikt; zie het artikel over VM start niet en lock-bestanden.

---
id: vmware-workstation-vmx-opties-referentie
title: VMware Workstation .vmx-bestand: veelgebruikte opties en veilig aanpassen
category: virtualisatie
subcategory: VMware Workstation
description: Referentie van veelvoorkomende .vmx-opties (CPU, geheugen, netwerk, schijf, shared folders, nested virtualization) en de regels voor veilig handmatig bewerken.
kind: reference
platform: VMware Workstation Pro/Player 16.x en 17.x
version: Workstation 16.x/17.x; optienamen kunnen per versie en per hardwareversie verschillen
difficulty: gevorderd
tech: [VMware, vmx, Workstation]
tags: [vmware, vmx, memsize, numvcpus, coresPerSocket, ethernet0, connectionType, vnet, virtualDev, firmware, efi, vhv.enable, sharedFolder, displayName, guestOS, configuratie, handmatig bewerken]
wp: [B1-K2-W1, B1-K2-W2]
related: [vmware-workstation-vm-bestanden-uitleg, vmware-workstation-nested-virtualization, vmware-workstation-hardwareversie-compatibiliteit]
rights: Schrijfrechten op de VM-map; VM moet uit staan
status: unverified
source: VMware Workstation Pro documentatie (Broadcom, hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Het .vmx-bestand is platte tekst met regels `sleutel = "waarde"`. De meeste opties wijzig je in de interface, maar sommige zaken kunnen alleen of sneller in het bestand. Dit artikel noemt de gangbare opties en de manier om ze veilig te bewerken.

## Wanneer gebruik je dit?

- Je wilt een instelling controleren of in bulk wijzigen.
- Een optie ontbreekt in de interface (bijvoorbeeld een vaste MAC-instelling).
- Je repareert een VM waarvan de .vmx verwijst naar een verplaatste schijf.

## Procedure voor veilig bewerken

1. Sluit de VM en controleer dat Workstation de VM niet meer open heeft.
2. Maak een kopie van het .vmx-bestand.
3. Bewerk met een tekstbewerker die regeleinden en coderingen niet aanpast (geen Word).
4. Start de VM; Workstation kan het bestand herschrijven.

```powershell change
Copy-Item "D:\VMs\dc01\dc01.vmx" "D:\VMs\dc01\dc01.vmx.bak"
notepad "D:\VMs\dc01\dc01.vmx"
```

```bash change
cp ~/vmware/dc01/dc01.vmx ~/vmware/dc01/dc01.vmx.bak
nano ~/vmware/dc01/dc01.vmx
```

## Veelgebruikte opties

| Sleutel | Voorbeeldwaarde | Betekenis |
|---|---|---|
| `displayName` | `"dc01"` | naam in de lijst |
| `guestOS` | `"ubuntu-64"` | type gast |
| `memsize` | `"4096"` | RAM in MB |
| `numvcpus` | `"2"` | totaal aantal vCPU's |
| `cpuid.coresPerSocket` | `"2"` | cores per virtuele socket |
| `firmware` | `"efi"` | UEFI in plaats van BIOS |
| `scsi0:0.fileName` | `"dc01.vmdk"` | schijfbestand |
| `ethernet0.present` | `"TRUE"` | adapter aanwezig |
| `ethernet0.connectionType` | `"nat"`, `"bridged"`, `"hostonly"`, `"custom"` | netwerkmodus |
| `ethernet0.vnet` | `"VMnet2"` | bij `custom`: de virtuele switch |
| `ethernet0.virtualDev` | `"e1000e"`, `"vmxnet3"` | adaptertype |
| `vhv.enable` | `"TRUE"` | hardwarevirtualisatie doorgeven aan de gast |
| `sharedFolder0.hostPath` | `"D:\\Delen"` | hostmap voor shared folder |

## Voorbeeld

Een VM aan een eigen virtueel netwerk koppelen:

```ini change
ethernet0.present = "TRUE"
ethernet0.connectionType = "custom"
ethernet0.vnet = "VMnet2"
ethernet0.virtualDev = "vmxnet3"
```

## Verwachte uitvoer

Na het starten staat de adapter in het gekozen netwerk en toont VM Settings, Network Adapter, *Custom: VMnet2*.

## Veelvoorkomende fouten

- **Regel dubbel in het bestand**: de laatste of de eerste wint niet betrouwbaar; houd een sleutel een keer.
- **Aanhalingstekens vergeten**: waarden staan tussen dubbele aanhalingstekens.
- **Bestand bewerkt terwijl VM open is**: Workstation schrijft het bestand bij afsluiten terug en overschrijft je wijziging.
- **Onbekende optie overgenomen van een forum**: wordt genegeerd of veroorzaakt een foutmelding bij het aanzetten.

## Controle achteraf

Open de VM, kijk in VM Settings of de wijziging is overgenomen, en controleer `vmware.log` op waarschuwingen over onbekende opties.

## Waarschuwingen

> [!LET OP] Neem alleen opties over waarvan je de werking kent. Niet-gedocumenteerde opties kunnen per versie anders werken.

> [!VERIFIEER] Optienamen zijn niet live gecontroleerd tegen de Broadcom-documentatie; test op een kopie van de VM.

---
id: vmware-workstation-hardwareversie-compatibiliteit
title: VMware Workstation hardwareversie en compatibiliteit tussen producten
category: virtualisatie
subcategory: VMware Workstation
description: Wat de virtuele hardwareversie (virtualHW.version) is, hoe je die controleert en hoe je kiest tussen een nieuwe versie of een oudere voor uitwisselbaarheid met ESXi en oudere Workstation.
kind: concept
platform: VMware Workstation Pro 16.x/17.x, ESXi 7.0/8.0
version: Workstation 16.x/17.x; de koppeling tussen versienummer en producten staat in de VMware-documentatie
difficulty: gemiddeld
tech: [VMware, Workstation, ESXi, hardware version]
tags: [vmware, hardware version, virtualhw.version, compatibiliteit, compatibility, upgrade, downgrade, esxi, vmx, hw, uitwisselbaar, vm-versie]
wp: [B1-K2-W1, B1-K2-W2]
related: [vmware-workstation-vmx-opties-referentie, vmware-workstation-ovf-ova-ovftool-import-export, vmware-workstation-vm-migreren-tussen-hosts]
rights: Leesrechten voor controle; schrijfrechten voor upgrade
status: unverified
source: VMware Workstation Pro documentatie (Broadcom, hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Elke VM heeft een virtuele hardwareversie. Een nieuwere versie biedt meer functies, maar draait niet op elke oudere host. Dit artikel helpt je kiezen en controleren.

## Wanneer gebruik je dit?

- Je wilt een VM van Workstation naar ESXi verplaatsen of andersom.
- Een VM weigert te openen in een oudere Workstation-versie.
- Je vraagt je af of je de VM-hardware moet upgraden na een Workstation-update.

## Controleren

```powershell safe
Select-String -Path "D:\VMs\dc01\dc01.vmx" -Pattern 'virtualHW\.version'
```

```bash safe
grep -i 'virtualHW.version' ~/vmware/dc01/dc01.vmx
```

```text output
virtualHW.version = "20"
```

De waarde in het voorbeeld is een illustratie. Welk nummer bij welke productversie hoort, staat in de VMware-compatibiliteitsdocumentatie van jouw versie.

## Wijzigen in de interface

Zet de VM uit (niet suspend). Kies VM, Manage, *Change Hardware Compatibility*, selecteer de gewenste versie en volg de wizard. Een upgrade is in de praktijk een eenrichtingsstraat: oudere versies kunnen de nieuwere hardware niet altijd lezen. Daarom: eerst een volledige back-up of clone, dan pas upgraden.

## Parameters

| Begrip | Betekenis |
|---|---|
| `virtualHW.version` | de versie van de virtuele hardware in de .vmx |
| Compatibility-wizard | past de versie aan en maakt eventueel een clone |
| Lagere versie | breder uitwisselbaar, minder functies |
| Hogere versie | meer functies, minder oude hosts |

## Voorbeeld

Je lab draait in Workstation Pro 17.x maar de VM moet later naar een ESXi 7.0-host. Kies bij het maken van de VM (Custom) een hardwareversie die ESXi 7.0 ondersteunt, in plaats van de nieuwste. Zo hoef je niet te downgraden.

## Verwachte uitvoer

Na de wizard toont VM Settings, Hardware, *Compatible with: ...* de nieuwe waarde en `virtualHW.version` in de .vmx past hierbij.

## Veelvoorkomende fouten

- **VM draait niet op oudere host**: hardwareversie hoger dan de host ondersteunt.
- **Upgrade tijdens snapshots**: kan snapshots beperken of vertragen; consolideer eerst.
- **Verwachting dat Tools automatisch meegaat**: werk de VMware Tools in de gast zelf bij na een versiewijziging.

## Controle achteraf

Start de VM, controleer in het gast-besturingssysteem dat de schijf, netwerkkaart en het scherm werken, en update de Tools.

## Waarschuwingen

> [!WAARSCHUWING] Maak voor een hardware-upgrade een clone of een back-up van de hele VM-map; een snapshot alleen is geen goede terugvalpositie voor een versiewijziging.

> [!VERIFIEER] De koppeling tussen hardwareversienummers en productversies is niet gecontroleerd; zoek hem op in de actuele Broadcom-documentatie.

---
id: vmware-workstation-open-vm-tools-linux-gast
title: open-vm-tools installeren en controleren in een Linux-gast
category: virtualisatie
subcategory: VMware Workstation
description: Installeer open-vm-tools (en de desktop-variant) in een Ubuntu- of Debian-gast onder VMware Workstation en controleer of de service draait.
kind: procedure
platform: VMware Workstation Pro 17.x met Ubuntu Server/Desktop 22.04 en 24.04 als gast
version: Workstation Pro 17.x; open-vm-tools uit de pakketbron van de distributie
difficulty: beginner
tech: [VMware, Workstation, Linux, open-vm-tools]
tags: [vmware, workstation, open-vm-tools, vmware tools, linux, ubuntu, gast, guest, vmtoolsd, vmware-toolbox-cmd, apt, clipboard, klembord, resolutie, desktop]
wp: [B1-K2-W1, B1-K1-W3]
related: [vmware-workstation-tools-shared-folders, vmware-workstation-ubuntu-server-gast, vmware-workstation-klembord-drag-and-drop]
rights: sudo in de gast
status: unverified
source: VMware Workstation Pro documentatie (Broadcom, hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Op Linux-gasten gebruik je normaal `open-vm-tools`, het open-source alternatief voor de VMware Tools. Het geeft nette afsluiting vanuit Workstation, tijdsynchronisatie, IP-rapportage naar de host en (met de desktop-variant) klembord en schermresolutie.

## Wanneer gebruik je dit?

- De gast toont geen IP-adres in Workstation of `vmrun getGuestIPAddress` mislukt.
- Het scherm schaalt niet mee met het venster.
- Je wilt dat Power, Shut Down Guest netjes werkt.

## Procedure

```bash safe
systemctl status open-vm-tools --no-pager
vmware-toolbox-cmd -v
```

```bash change admin
sudo apt update
sudo apt install open-vm-tools
sudo apt install open-vm-tools-desktop
sudo systemctl enable --now open-vm-tools
```

`open-vm-tools-desktop` is alleen nodig in een gast met grafische omgeving. Op een Ubuntu Server voldoet `open-vm-tools`.

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `open-vm-tools` | kernpakket: vmtoolsd, afsluiten, tijd, IP-rapportage |
| `open-vm-tools-desktop` | klembord, drag-and-drop, resolutie in de desktop |
| `vmware-toolbox-cmd` | opdrachtregeltool, onder meer `-v` voor de versie |

## Voorbeeld

Een Ubuntu Server 24.04-gast `srv-lin01` toont in Workstation geen IP. Na `sudo apt install open-vm-tools` en een korte wachttijd geeft `vmrun -T ws getGuestIPAddress` op de host het adres, bijvoorbeeld `192.168.50.131`.

## Verwachte uitvoer

```text output
open-vm-tools.service - Service for virtual machines hosted on VMware
     Active: active (running)
```

## Veelvoorkomende fouten

- **Pakket ontbreekt in de bron**: controleer `apt update` en de repositories van de gast.
- **Service heet anders**: op sommige distributies heet de service `vmtoolsd`. Controleer met `systemctl list-units | grep -i vm`.
- **Desktop-functies werken niet na installatie**: log uit en weer in, of herstart de gast.

## Controle achteraf

In Workstation staat bij de VM-status dat de Tools draaien en het IP-adres wordt getoond. Een zachte afsluiting via de Workstation-knop werkt.

## Waarschuwingen

> [!LET OP] Installeer niet tegelijk de open-vm-tools en de VMware Tools-installer van Workstation (tar-bestand) in dezelfde gast; kies een van beide.

> [!VERIFIEER] Pakket- en servicenamen verschillen per distributie en versie; controleer ze voor jouw gast.

---
id: vmware-workstation-tools-windows-gast-installeren
title: VMware Tools installeren in een Windows-gast en problemen oplossen
category: virtualisatie
subcategory: VMware Workstation
description: VMware Tools in een Windows-gast installeren via het menu of vmrun, de status controleren en veelvoorkomende installatieproblemen oplossen.
kind: procedure
platform: VMware Workstation Pro 17.x met Windows 10/11 en Windows Server als gast
version: Workstation Pro 17.x
difficulty: beginner
tech: [VMware, Workstation, Windows, VMware Tools, vmrun]
tags: [vmware, workstation, vmware tools, windows, gast, guest, installtools, checktoolsstate, vmxnet3, driver, tools.iso, resolutie, shared folders]
wp: [B1-K2-W1, B1-K1-W3]
related: [vmware-workstation-tools-shared-folders, vmware-vmrun-commando, vmware-workstation-gast-geen-netwerk-troubleshooting]
rights: Beheerder in de gast
status: unverified
source: VMware Workstation Pro documentatie (Broadcom, hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

De VMware Tools bevatten stuurprogramma's (scherm, netwerk, muis) en services in de gast. Zonder Tools is het scherm traag, werkt de muisintegratie slecht en kan de host het IP-adres of de afsluitstatus niet lezen.

## Wanneer gebruik je dit?

- Direct na het installeren van Windows in een nieuwe VM.
- Na een upgrade van Workstation of van de hardwareversie.
- Als klembord, shared folders of schermresolutie niet werken.

## Procedure

Via de interface: start de VM, kies in het menu VM de optie Install VMware Tools. De Tools-ISO verschijnt als virtueel dvd-station in de gast. Start daar de installer en kies Typical.

Via de opdrachtregel op de host:

```powershell safe
& "C:\Program Files (x86)\VMware\VMware Workstation\vmrun.exe" -T ws checkToolsState "D:\VMs\win11-lab\win11-lab.vmx"
```

```powershell change
& "C:\Program Files (x86)\VMware\VMware Workstation\vmrun.exe" -T ws installTools "D:\VMs\win11-lab\win11-lab.vmx"
```

Herstart de gast na afloop van de installatie.

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `checkToolsState` | geeft de Tools-status, bijvoorbeeld installed, running of unknown |
| `installTools` | koppelt de Tools-ISO aan of start de installatie in de gast |
| Typical / Complete / Custom | omvang van de installatie in de wizard |

## Voorbeeld

VM `win11-lab` draait met de standaard VGA-driver op 800x600. Na installatie van de Tools en een herstart schaalt het scherm mee en toont Workstation het IP-adres van de gast.

## Verwachte uitvoer

```text output
running
```

## Veelvoorkomende fouten

- **Installer start niet**: AutoRun staat uit; open het dvd-station in Verkenner en start `setup64.exe` handmatig.
- **ISO is al in gebruik**: er hangt nog een andere ISO in het dvd-station; ontkoppel die eerst.
- **Status unknown**: de VM staat uit of de Tools draaien niet; start de VM en wacht tot Windows klaar is.

## Controle achteraf

Controleer in Apparaatbeheer dat de schermadapter en netwerkadapter geen waarschuwingstekens tonen en dat de service VMware Tools draait.

## Waarschuwingen

> [!LET OP] Maak voor een grote Tools-upgrade eerst een snapshot of back-up van de VM.

> [!VERIFIEER] Exacte uitvoerwaarden van checkToolsState en bestandsnamen op de ISO per versie niet live gecontroleerd.

---
id: vmware-workstation-nat-poortdoorsturing
title: VMware Workstation NAT-poortdoorsturing instellen (host-poort naar gast-service)
category: virtualisatie
subcategory: VMware Workstation
description: Maak een service in een VM op het NAT-netwerk (vmnet8) bereikbaar vanaf de host of het LAN met poortdoorsturing in de Virtual Network Editor.
kind: procedure
platform: VMware Workstation Pro 17.x op Windows en Linux-host
version: Workstation Pro 17.x; NAT-netwerk vmnet8
difficulty: gemiddeld
tech: [VMware, Workstation, NAT, vmnet8, Virtual Network Editor]
tags: [vmware, workstation, nat, poortdoorsturing, port forwarding, portforward, vmnet8, vmnetnat.conf, virtual network editor, vmnetcfg, ssh, rdp, http, host, gast]
wp: [B1-K1-W3, B1-K2-W1]
related: [vmware-virtual-network-editor, vmware-workstation-netwerkmodi, vmware-workstation-gast-geen-netwerk-troubleshooting]
rights: Beheerder op de host voor de Virtual Network Editor
status: unverified
source: VMware Workstation Pro documentatie (Broadcom, hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Een VM op het NAT-netwerk heeft een privéadres dat van buiten niet direct bereikbaar is. Met poortdoorsturing stuur je een poort op de host (de NAT-kant) door naar een poort van een gast, zodat je bijvoorbeeld via SSH of RDP kunt verbinden.

## Wanneer gebruik je dit?

- Je wilt vanaf de host (of een ander apparaat) SSH naar een Linux-VM zonder Bridged-modus.
- Je test een webserver in de VM op een host-poort.
- Je hebt geen aparte host-only adapter ingericht.

## Procedure

1. Open Edit, Virtual Network Editor en kies Change Settings (beheerder).
2. Selecteer het netwerk van het type NAT (standaard vmnet8).
3. Kies NAT Settings, dan Add bij Port Forwarding.
4. Vul host-poort, type (TCP of UDP), IP-adres van de VM en poort in de VM in.
5. Bevestig met OK en pas toe.

Controleer daarna op de host:

```powershell safe
Test-NetConnection -ComputerName 127.0.0.1 -Port 2222
```

```bash safe
ssh -p 2222 student@127.0.0.1
```

## Parameters

| Veld | Betekenis | Voorbeeld |
|---|---|---|
| Host port | luisterpoort op de host | 2222 |
| Type | TCP of UDP | TCP |
| Virtual machine IP address | gastadres | 192.168.50.10 |
| Virtual machine port | poort in de gast | 22 |

## Voorbeeld

Lab-VM `srv-web01` heeft het vaste adres 192.168.50.10 op vmnet8. Je stuurt host-poort 8080 door naar 192.168.50.10 poort 80. Daarna werkt `http://127.0.0.1:8080/` op de host. Voor SSH: host-poort 2222 naar 192.168.50.10 poort 22.

## Verwachte uitvoer

```text output
ComputerName     : 127.0.0.1
RemotePort       : 2222
TcpTestSucceeded : True
```

## Veelvoorkomende fouten

- **Poort al in gebruik op de host**: kies een andere host-poort.
- **Gast heeft ander IP dan ingevuld**: geef de VM een vast adres buiten het DHCP-bereik, anders klopt de regel na een nieuwe lease niet meer.
- **Firewall in de gast blokkeert de poort**: open de poort lokaal in de gast.
- **Verbinding van buiten de host mislukt**: de hostfirewall moet de gekozen poort toelaten als andere apparaten verbinden.

## Controle achteraf

Controleer dat de service in de gast luistert (`ss -tln` op Linux) en dat de regel in de Virtual Network Editor nog staat.

## Waarschuwingen

> [!WAARSCHUWING] Open een doorgestuurde poort naar het LAN alleen voor diensten die je wilt blootstellen; een lab-VM met zwakke wachtwoorden achter een doorgestuurde SSH-poort is een risico.

> [!VERIFIEER] Menunamen kunnen per versie licht afwijken; de regels staan op de host in het configuratiebestand van het NAT-netwerk, dat hier niet is gecontroleerd.

---
id: vmware-workstation-bridged-juiste-adapter
title: VMware Workstation Bridged-netwerk koppelen aan de juiste fysieke adapter
category: virtualisatie
subcategory: VMware Workstation
description: Zorg dat Bridged (vmnet0) de juiste netwerkkaart gebruikt, in plaats van Automatic, zodat een VM bij meerdere adapters, VPN of wifi toch op het goede LAN uitkomt.
kind: procedure
platform: VMware Workstation Pro 17.x op Windows en Linux-host
version: Workstation Pro 17.x; vmnet0
difficulty: gemiddeld
tech: [VMware, Workstation, Bridged, vmnet0, Virtual Network Editor]
tags: [vmware, workstation, bridged, vmnet0, automatic bridging, adapter, wifi, ethernet, vpn, virtual network editor, netwerkkaart, lan, dhcp]
wp: [B1-K1-W3, B1-K2-W1]
related: [vmware-workstation-netwerkmodi, vmware-virtual-network-editor, vmware-workstation-gast-geen-netwerk-troubleshooting]
rights: Beheerder op de host voor de Virtual Network Editor
status: unverified
source: VMware Workstation Pro documentatie (Broadcom, hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

In Bridged-modus krijgt de VM een eigen adres op hetzelfde LAN als de host. Heeft de host meerdere adapters (ethernet, wifi, VPN, virtuele switches), dan kan Automatic de verkeerde kiezen. Je legt vmnet0 dan vast aan een bepaalde adapter.

## Wanneer gebruik je dit?

- De VM krijgt geen DHCP-adres in Bridged-modus.
- De VM komt op het verkeerde netwerk uit (bijvoorbeeld VPN of een virtuele adapter).
- Je laptop wisselt tussen kabel en wifi.

## Procedure

1. Open Edit, Virtual Network Editor, Change Settings.
2. Selecteer vmnet0 (Bridged).
3. Kies bij Bridged to niet Automatic maar de gewenste fysieke adapter.
4. Op Windows kun je via Automatic Settings adapters uitsluiten, zoals virtuele adapters.
5. Pas toe en herstart de netwerkverbinding van de gast.

Controleer vanuit de gast:

```bash safe
ip -br addr
ip route
```

```powershell safe
Get-NetAdapter | Select-Object Name, Status, InterfaceDescription
```

## Parameters

| Instelling | Gevolg |
|---|---|
| Automatic | Workstation kiest zelf een actieve adapter |
| Vaste adapter | VM gebruikt altijd die kaart |
| Adapters uitsluiten | voorkomt koppeling aan virtuele of VPN-adapters |

## Voorbeeld

Een laptop heeft ethernet (192.168.1.0/24) en een VPN-adapter. De VM kreeg een adres van de VPN-kant. Na het vastzetten van vmnet0 op de ethernetkaart krijgt de VM bijvoorbeeld 192.168.1.57 van de router.

## Verwachte uitvoer

```text output
ens33   UP   192.168.1.57/24
default via 192.168.1.1 dev ens33
```

## Veelvoorkomende fouten

- **Wifi met bridged**: sommige wifi-netwerken staan geen extra MAC-adressen toe; de VM krijgt dan geen adres. Gebruik NAT.
- **Bedrijfsnetwerk met poortbeveiliging**: een extra MAC-adres kan worden geblokkeerd.
- **Bridge-protocol uitgevinkt**: op Windows kan het VMware Bridge Protocol bij de adapter uitstaan; schakel het in.

## Controle achteraf

De gast heeft een adres in het subnet van het fysieke LAN en kan de gateway pingen.

## Waarschuwingen

> [!LET OP] Een Bridged-VM is zichtbaar op het echte LAN en kan een DHCP-server of adresconflict veroorzaken. Gebruik op bedrijfsnetwerken liever NAT of Host-only.

> [!VERIFIEER] Menu- en optienamen per Workstation-versie niet live gecontroleerd.

---
id: vmware-workstation-host-only-lan-segment-isolatie
title: Geïsoleerd lab bouwen met Host-only en LAN Segments in VMware Workstation
category: virtualisatie
subcategory: VMware Workstation
description: Wanneer je Host-only, Custom (eigen vmnet) of een LAN Segment kiest voor een lab zonder internettoegang of zonder hostverbinding, en hoe je ze instelt.
kind: concept
platform: VMware Workstation Pro 17.x op Windows en Linux-host
version: Workstation Pro 17.x; vmnet1 (Host-only) en eigen vmnet-netwerken
difficulty: gemiddeld
tech: [VMware, Workstation, Host-only, LAN Segment, Virtual Network Editor]
tags: [vmware, workstation, host-only, vmnet1, lan segment, custom, isolatie, isolated, lab, domeincontroller, active directory, dhcp, netwerk, privaat]
wp: [B1-K1-W3, B1-K2-W1]
related: [vmware-workstation-netwerkmodi, vmware-virtual-network-editor, ad-lab-studenten-opzetten]
rights: Beheerder op de host voor de Virtual Network Editor
status: unverified
source: VMware Workstation Pro documentatie (Broadcom, hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Dit artikel helpt kiezen tussen de drie manieren om VM's van de buitenwereld af te schermen. De algemene werking van alle netwerkmodi staat in het artikel over netwerkmodi; hier gaat het om isolatie in een lab.

## Wanneer gebruik je dit?

- Een AD-lab mag geen internet of eigen DHCP-conflicten veroorzaken op het echte LAN.
- Je wilt dat alleen VM's onderling praten, of ook de host.
- Je gebruikt meerdere afgescheiden netwerksegmenten voor een routeroefening.

## Vergelijking

| Optie | Host bereikt VM | VM's onderling | Eigen DHCP van Workstation | Instelling |
|---|---|---|---|---|
| Host-only (vmnet1) | ja, via host-adapter | ja | optioneel | Virtual Network Editor |
| Custom: eigen vmnet | afhankelijk van of host-adapter is gekoppeld | ja | optioneel | Virtual Network Editor |
| LAN Segment | nee | ja | nee | per VM, via Network Adapter, LAN Segments |

## Procedure

1. Host-only: kies bij Network Adapter de optie Host-only. In de Virtual Network Editor stel je subnet en DHCP voor vmnet1 in.
2. Eigen netwerk: maak in de Virtual Network Editor een extra netwerk (bijvoorbeeld vmnet2), kies Host-only, en gebruik dat via Custom bij de adapter van de VM.
3. LAN Segment: kies bij Network Adapter de optie LAN Segment, klik op LAN Segments en maak een segment, bijvoorbeeld `lab-intern`. Geef alle VM's in dat segment dezelfde naam.

## Voorbeeld

Een lab met een domeincontroller `dc01` (10.10.10.10) en een lid-server `srv01` (10.10.10.20) draait op het LAN Segment `lab-intern`. Er is geen DHCP van Workstation, dus je stelt de adressen handmatig in of draait DHCP op `dc01`. Een derde VM met twee adapters (LAN Segment plus NAT) fungeert als router naar internet.

## Verwachte uitvoer

VM's in hetzelfde LAN Segment pingen elkaar; vanaf de host is het segment niet te bereiken.

## Veelvoorkomende fouten

- **Twee DHCP-servers**: de DHCP-service van Workstation op vmnet1 botst met je eigen DHCP op de DC. Zet de Workstation-DHCP uit voor dat netwerk.
- **Segmentnaam typfout**: VM's met een andere naam zitten in een ander segment en zien elkaar niet.
- **Verwacht internet in Host-only**: Host-only heeft standaard geen uitgang naar buiten.

## Controle achteraf

Ping tussen de VM's, controleer in elke gast `ip -br addr` of `ipconfig`, en bevestig dat het adresbereik klopt met je IP-plan.

## Waarschuwingen

> [!LET OP] Een LAN Segment is niet bereikbaar vanaf de host. Plan een tweede adapter (NAT of Host-only) als je de VM ook vanaf de host moet beheren.

> [!VERIFIEER] Of een eigen host-only-netwerk een adapter op de host krijgt hangt van de instelling in de Virtual Network Editor; niet live gecontroleerd.

---
id: vmware-workstation-dhcp-bereik-subnet-aanpassen
title: VMware Workstation NAT- en Host-only-subnet en DHCP-bereik aanpassen
category: virtualisatie
subcategory: VMware Workstation
description: Het subnet en DHCP-bereik van vmnet8 (NAT) en vmnet1 (Host-only) aanpassen in de Virtual Network Editor, met adresrekenvoorbeeld voor vaste IP's buiten het DHCP-bereik.
kind: procedure
platform: VMware Workstation Pro 17.x op Windows en Linux-host
version: Workstation Pro 17.x
difficulty: gemiddeld
tech: [VMware, Workstation, DHCP, vmnet8, vmnet1, Virtual Network Editor]
tags: [vmware, workstation, dhcp, subnet, vmnet8, vmnet1, nat, host-only, ip-plan, bereik, range, vmnetdhcp.conf, gateway, virtual network editor, lease]
wp: [B1-K1-W3, B1-K2-W1]
related: [vmware-virtual-network-editor, vmware-workstation-netwerkmodi, vmware-workstation-lab-ip-plan-subnetten-berekenen]
rights: Beheerder op de host
status: unverified
source: VMware Workstation Pro documentatie (Broadcom, hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Workstation kiest bij installatie zelf een privé-subnet voor vmnet1 en vmnet8. Je kunt dat subnet en het DHCP-bereik aanpassen zodat het niet botst met je thuis- of bedrijfsnetwerk en zodat er ruimte is voor vaste adressen.

## Wanneer gebruik je dit?

- Het NAT-subnet overlapt met een VPN of het LAN van de host (routeringsproblemen).
- Je wilt servers vaste adressen geven buiten het DHCP-bereik.
- Je wilt een voorspelbaar IP-plan voor een lab.

## Procedure

1. Open Edit, Virtual Network Editor, Change Settings.
2. Selecteer vmnet8 (of vmnet1).
3. Vul bij Subnet IP het netwerkadres in, bijvoorbeeld `192.168.50.0`, en bij Subnet mask `255.255.255.0`.
4. Kies DHCP Settings en pas Start IP address en End IP address aan.
5. Pas toe. De host-adapter en de NAT-service nemen het nieuwe subnet over; draaiende VM's moeten hun lease vernieuwen.

Controle op de host (Windows):

```powershell safe
Get-Service VMnetDHCP, "VMware NAT Service"
Get-NetIPAddress -InterfaceAlias "VMware Network Adapter VMnet8" -AddressFamily IPv4
```

Op Linux:

```bash safe
vmware-networks --status
```

## Parameters en adresrekenen

Voorbeeld voor `192.168.50.0/24` (255.255.255.0): 254 bruikbare adressen, `.255` is broadcast.

| Adres | Rol |
|---|---|
| 192.168.50.1 | host-adapter (vmnet8) |
| 192.168.50.2 | NAT-gateway (gebruikelijk) |
| 192.168.50.3 - .99 | vaste adressen voor servers (zelf toe te kennen) |
| 192.168.50.100 - .200 | DHCP-bereik (zelf ingesteld) |
| 192.168.50.255 | broadcast |

## Voorbeeld

Server `srv-web01` krijgt statisch 192.168.50.10/24, gateway 192.168.50.2, DNS 192.168.50.2. Omdat 10 buiten het DHCP-bereik .100 - .200 valt, kan DHCP dit adres nooit aan een andere VM uitgeven.

## Verwachte uitvoer

Na het vernieuwen van de lease in de gast ligt het adres binnen het ingestelde bereik; de host-adapter toont .1 in het nieuwe subnet.

## Veelvoorkomende fouten

- **Subnet overlapt met het host-LAN**: kies een ander privé-bereik, bijvoorbeeld 192.168.50.0/24 in plaats van het router-subnet.
- **Statisch adres binnen DHCP-bereik**: kans op dubbele adressen; leg vaste adressen buiten het bereik.
- **Gateway fout in de gast**: bij NAT is de gateway het NAT-adres (meestal .2), niet de host-adapter (.1). Controleer dit in het NAT-venster.

## Controle achteraf

Gast: `ip -br addr` of `ipconfig` toont een adres in het nieuwe subnet; internet werkt via NAT.

## Waarschuwingen

> [!LET OP] Een wijziging van het subnet herconfigureert de virtuele adapters; sla open werk in VM's op en verwacht een korte onderbreking.

> [!VERIFIEER] Welke adressen (.1, .2) Workstation standaard gebruikt kan per versie of installatie afwijken; controleer in de Virtual Network Editor.

---
id: vmware-workstation-hgfs-linux-mount-troubleshooting
title: VMware Workstation shared folders (HGFS) in een Linux-gast mounten en troubleshooten
category: virtualisatie
subcategory: VMware Workstation
description: Shared folders in een Linux-gast met vmware-hgfsclient en vmhgfs-fuse controleren, handmatig of via /etc/fstab mounten en veelvoorkomende fouten oplossen.
kind: troubleshooting
platform: VMware Workstation Pro 17.x met Ubuntu 22.04/24.04 als gast
version: Workstation Pro 17.x; open-vm-tools met FUSE-client
difficulty: gemiddeld
tech: [VMware, Workstation, HGFS, shared folders, Linux, FUSE]
tags: [vmware, workstation, hgfs, shared folders, gedeelde mappen, vmhgfs-fuse, vmware-hgfsclient, /mnt/hgfs, fstab, open-vm-tools, linux, mount, fuse]
wp: [B1-K2-W2, B1-K1-W3]
related: [vmware-workstation-tools-shared-folders, vmware-workstation-open-vm-tools-linux-gast, vmware-workstation-vmx-opties-referentie]
rights: sudo in de gast; beheerrechten niet nodig op de host
status: unverified
source: VMware Workstation Pro documentatie (Broadcom, hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Dit artikel richt zich op wat er in een Linux-gast moet gebeuren nadat je een shared folder in Workstation hebt ingeschakeld. De instelling aan de hostkant staat in het artikel over Tools en shared folders.

## Wanneer gebruik je dit?

- `/mnt/hgfs` is leeg of bestaat niet.
- Je krijgt `Permission denied` op bestanden in de gedeelde map.
- De share verdwijnt na een herstart.

## Procedure

Controleer eerst of de gast de share ziet:

```bash safe
vmware-hgfsclient
ls -la /mnt/hgfs
mount | grep -i hgfs
```

Mount handmatig:

```bash change admin
sudo mkdir -p /mnt/hgfs
sudo vmhgfs-fuse .host:/ /mnt/hgfs -o subtype=vmhgfs-fuse,allow_other,uid=1000,gid=1000
```

Permanent via `/etc/fstab` (regel toevoegen):

```text
.host:/  /mnt/hgfs  fuse.vmhgfs-fuse  allow_other,uid=1000,gid=1000,defaults  0  0
```

Test de fstab-regel zonder herstart:

```bash change admin
sudo mount -a
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `vmware-hgfsclient` | toont de namen van de shares die de host aanbiedt |
| `.host:/` | speciale bron van HGFS; alle shares onder één mount |
| `allow_other` | andere gebruikers dan de mounter mogen erbij |
| `uid` / `gid` | eigenaar die de bestanden in de gast krijgen |

## Voorbeeld

De host deelt `D:\Share\iso` als `iso`. Na het mounten verschijnt `/mnt/hgfs/iso` in de gast. Gebruiker `student` (uid 1000) kan er lezen en schrijven.

## Verwachte uitvoer

```text output
iso
```

## Veelvoorkomende fouten

- **`vmware-hgfsclient` geeft niets**: share staat uit op de host (VM Settings, Options, Shared Folders) of de Tools draaien niet.
- **`vmhgfs-fuse: command not found`**: installeer `open-vm-tools-desktop` of het pakket dat de FUSE-client bevat.
- **Permission denied**: de share is read-only ingesteld, of uid/gid klopt niet.
- **fstab-regel breekt het opstarten**: gebruik de optie `nofail` of test eerst met `sudo mount -a`.

## Controle achteraf

`ls /mnt/hgfs/iso` toont de bestanden van de host en een nieuw bestand in de gast verschijnt aan de hostkant (als schrijven is toegestaan).

## Waarschuwingen

> [!WAARSCHUWING] Een shared folder met schrijfrechten geeft de gast (en eventuele malware daarin) toegang tot hostbestanden. Deel alleen een aparte map, nooit de hele schijf.

> [!VERIFIEER] Het pakket met vmhgfs-fuse en de exacte opties verschillen per distributie en versie.

---
id: vmware-workstation-klembord-drag-and-drop
title: VMware Workstation klembord en drag-and-drop tussen host en gast
category: virtualisatie
subcategory: VMware Workstation
description: Copy and paste en drag-and-drop tussen host en gast inschakelen, uitschakelen en oplossen als ze niet werken, inclusief de isolation-opties in het vmx-bestand.
kind: troubleshooting
platform: VMware Workstation Pro 17.x met Windows- en Linux-gasten
version: Workstation Pro 17.x
difficulty: beginner
tech: [VMware, Workstation, VMware Tools, vmx]
tags: [vmware, workstation, klembord, clipboard, copy paste, drag and drop, dnd, guest isolation, isolation.tools, vmx, tools, bestand slepen]
wp: [B1-K2-W2, B1-K1-W3]
related: [vmware-workstation-tools-windows-gast-installeren, vmware-workstation-open-vm-tools-linux-gast, vmware-workstation-vmx-opties-referentie]
rights: Geen; bewerk het vmx-bestand alleen met de VM uitgeschakeld
status: unverified
source: VMware Workstation Pro documentatie (Broadcom, hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Tekst en bestanden tussen host en gast uitwisselen zonder shared folder of netwerk. Dit hangt af van de Tools in de gast en van de Guest Isolation-instellingen.

## Wanneer gebruik je dit?

- Plakken uit de host in de gast werkt niet (of andersom).
- Slepen van een bestand geeft een verbodsteken.
- Je wilt het juist uitschakelen voor een niet-vertrouwde VM.

## Procedure

1. Controleer dat de Tools of open-vm-tools (met de desktop-variant op Linux) draaien.
2. Open VM Settings, Options, Guest Isolation.
3. Zet Enable drag and drop en Enable copy and paste aan, of uit voor isolatie.
4. Herstart de Tools-processen of log opnieuw in in de gast.

In het vmx-bestand zie je dit als regels (VM uitgeschakeld bewerken):

```ini change
isolation.tools.copy.disable = "FALSE"
isolation.tools.paste.disable = "FALSE"
isolation.tools.dnd.disable = "FALSE"
```

Met waarde `"TRUE"` is de functie uitgeschakeld.

## Parameters

| Optie | Effect bij TRUE |
|---|---|
| `isolation.tools.copy.disable` | kopiëren gast naar host geblokkeerd |
| `isolation.tools.paste.disable` | plakken host naar gast geblokkeerd |
| `isolation.tools.dnd.disable` | slepen van bestanden geblokkeerd |

## Voorbeeld

Je opent een verdacht installatiebestand in een wegwerp-VM. Zet beide klembordopties en drag-and-drop uit, zodat er geen data per ongeluk naar de host gaat. Voor je eigen dev-VM laat je ze aan.

## Verwachte uitvoer

Met de opties aan werkt `Ctrl+C` in de host en `Ctrl+V` in de gast. Met de opties uit gebeurt er niets bij plakken.

## Veelvoorkomende fouten

- **Tools niet actief**: zonder Tools werkt niets; zie de installatieartikelen.
- **Linux zonder desktop-pakket**: op Ubuntu is `open-vm-tools-desktop` nodig.
- **Wayland-sessie**: in sommige Linux-desktops werkt het klembord alleen in een Xorg-sessie; probeer die.
- **Bestand slepen naar een beveiligde map**: de gast mag er niet schrijven.

## Controle achteraf

Test beide richtingen met een korte tekst en een klein bestand.

## Waarschuwingen

> [!WAARSCHUWING] Laat klembord en drag-and-drop uit in een VM waarin je malware of onbetrouwbare software onderzoekt.

> [!VERIFIEER] De exacte optienamen in het vmx-bestand en het gedrag onder Wayland niet live gecontroleerd.

---
id: vmware-workstation-snapshots-werking-valkuilen
title: VMware Workstation snapshots: hoe ze werken en welke valkuilen er zijn
category: virtualisatie
subcategory: VMware Workstation
description: Hoe snapshots met delta-schijven werken, wat een snapshot met geheugen verschilt, waarom een snapshot geen back-up is en welke valkuilen je moet kennen, zoals domeincontrollers.
kind: concept
platform: VMware Workstation Pro 17.x
version: Workstation Pro 17.x
difficulty: gemiddeld
tech: [VMware, Workstation, snapshot, vmrun]
tags: [vmware, workstation, snapshot, delta, vmdk, vmsn, vmsd, geheugen, memory, snapshot manager, revert, terugzetten, usn rollback, domeincontroller, back-up, schijfruimte]
wp: [B1-K1-W3, B1-K2-W1]
related: [vm-snapshot-keten-herstel-consolidatie, vmware-vmrun-commando, vmware-workstation-vm-bestanden-uitleg]
rights: Geen
status: unverified
source: VMware Workstation Pro documentatie (Broadcom, hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Snapshots zijn handig om een VM snel terug te zetten naar een vorige toestand, maar ze werken anders dan veel mensen denken. Dit artikel legt de werking uit; het controleren en consolideren van ketens staat in een apart artikel.

## Hoe het werkt

Bij een snapshot stopt de VM met schrijven naar de oorspronkelijke virtuele schijf. Nieuwe schrijfacties gaan naar een aparte delta-schijf (bestandsnamen als `naam-000001.vmdk`). Lezen gebeurt eerst uit de delta en anders uit de ouder. Metadata staat in het `.vmsd`-bestand en de toestand van de snapshot in een `.vmsn`-bestand. Met een snapshot van een draaiende VM kan ook het geheugen worden opgeslagen, waardoor terugzetten de VM weer opstart in de draaiende toestand.

## Wanneer gebruik je dit?

- Voor een risicovolle wijziging (update, installatie) die je snel wilt kunnen terugdraaien.
- Voor een labopdracht met een schone beginstand.

## Commando's

```powershell safe
& "C:\Program Files (x86)\VMware\VMware Workstation\vmrun.exe" -T ws listSnapshots "D:\VMs\srv01\srv01.vmx"
```

```powershell change
& "C:\Program Files (x86)\VMware\VMware Workstation\vmrun.exe" -T ws snapshot "D:\VMs\srv01\srv01.vmx" "voor-update"
& "C:\Program Files (x86)\VMware\VMware Workstation\vmrun.exe" -T ws revertToSnapshot "D:\VMs\srv01\srv01.vmx" "voor-update"
```

```powershell danger
& "C:\Program Files (x86)\VMware\VMware Workstation\vmrun.exe" -T ws deleteSnapshot "D:\VMs\srv01\srv01.vmx" "voor-update"
```

## Parameters

| Begrip | Betekenis |
|---|---|
| Delta-schijf | bevat alleen wijzigingen sinds de snapshot |
| Snapshot met geheugen | langer maken, grotere `.vmsn`; terugzetten geeft draaiende toestand |
| Revert | alles na de snapshot gaat verloren |
| Delete snapshot | voegt wijzigingen samen met de ouder; verwijdert geen data van de VM zelf |

## Voorbeeld

Je maakt `voor-update` op een Windows Server-VM van 40 GB. Na een week staat er 12 GB aan wijzigingen in de delta. Een lange keten van snapshots vertraagt de schijf en kost schijfruimte omdat elke delta blijft groeien tot hij wordt samengevoegd.

## Verwachte uitvoer

`listSnapshots` toont het aantal snapshots en hun namen.

## Veelvoorkomende fouten

- **Snapshot als back-up gebruiken**: de snapshot staat in dezelfde map als de VM; bij schijfverlies is alles weg.
- **Te veel of te oude snapshots**: trage schijf en weinig vrije ruimte.
- **Revert van een domeincontroller**: een teruggezette DC kan replicatieproblemen veroorzaken (USN-rollback) in een domein met meerdere DC's. Gebruik daarvoor geen snapshots.
- **Revert na externe wijzigingen**: bestanden die je tussendoor via een shared folder hebt aangepast zijn niet teruggedraaid.

## Controle achteraf

Controleer in Snapshot Manager of de keten klopt en of de vrije ruimte van de schijf voldoende is.

## Waarschuwingen

> [!WAARSCHUWING] Een snapshot is geen back-up. Maak voor belangrijke VM's een kopie van de hele map met de VM uitgeschakeld.

> [!VERIFIEER] Bestandsnamen en vmrun-syntax per versie niet live gecontroleerd; controleer `vmrun` zonder argumenten voor de syntax van jouw versie.

---
id: vmware-workstation-full-vs-linked-clone
title: VMware Workstation full clone of linked clone kiezen
category: virtualisatie
subcategory: VMware Workstation
description: Verschil tussen een full clone en een linked clone, wat dat kost aan schijfruimte, wanneer je welke kiest en hoe je ze maakt met de wizard en met vmrun.
kind: procedure
platform: VMware Workstation Pro 17.x
version: Workstation Pro 17.x
difficulty: gemiddeld
tech: [VMware, Workstation, clone, vmrun, snapshot]
tags: [vmware, workstation, clone, kloon, full clone, linked clone, snapshot, schijfruimte, vmrun, template, lab, kopie, parent]
wp: [B1-K2-W1, B1-K1-W3]
related: [vmware-snapshots-clones-ovftool, vmware-vmrun-commando, vmware-workstation-clone-identiteit-na-kloon]
rights: Geen
status: unverified
source: VMware Workstation Pro documentatie (Broadcom, hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Een clone is een kopie van een VM. Een full clone is volledig zelfstandig; een linked clone deelt de schijf van de bron en bewaart alleen de eigen wijzigingen. Dit artikel helpt kiezen, met schijfruimte als maatstaf.

## Wanneer gebruik je dit?

- Je wilt meerdere identieke VM's voor een lab (domeinleden, webservers).
- Je hebt weinig schijfruimte.
- Je wilt een VM los kunnen verplaatsen.

## Vergelijking

| Eigenschap | Full clone | Linked clone |
|---|---|---|
| Schijfgebruik | volledige kopie | begin klein, groeit met wijzigingen |
| Zelfstandig | ja | nee, hangt van de bronschijf af |
| Snelheid maken | langzamer | snel |
| Verplaatsbaar | ja | alleen samen met de bron |
| Risico | gering | bron kwijt of beschadigd: alle linked clones stuk |

## Procedure

Wizard: rechtsklik op de VM, Manage, Clone. Kies de huidige toestand of een snapshot als bron, dan Create a linked clone of Create a full clone.

Met vmrun (VM uitgeschakeld of snapshot als bron):

```powershell change
& "C:\Program Files (x86)\VMware\VMware Workstation\vmrun.exe" -T ws clone "D:\VMs\w2022-basis\w2022-basis.vmx" "D:\VMs\w2022-dc01\w2022-dc01.vmx" full -cloneName="w2022-dc01"
& "C:\Program Files (x86)\VMware\VMware Workstation\vmrun.exe" -T ws clone "D:\VMs\w2022-basis\w2022-basis.vmx" "D:\VMs\w2022-srv01\w2022-srv01.vmx" linked -snapshot="schoon" -cloneName="w2022-srv01"
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `full` / `linked` | type clone |
| `-snapshot=naam` | snapshot die als bron dient (nodig voor linked) |
| `-cloneName=naam` | weergavenaam van de clone |

## Voorbeeld

De basis-VM `w2022-basis` is 30 GB. Vijf full clones nemen samen circa 150 GB in. Vijf linked clones beginnen met enkele honderden MB en groeien alleen met eigen wijzigingen; samen met de bron blijft het totaal vaak onder de 60 GB. De bron mag dan niet worden verwijderd of aangepast.

## Verwachte uitvoer

De nieuwe VM verschijnt in de bibliotheek of staat als `.vmx` in de doelmap.

## Veelvoorkomende fouten

- **Snapshot van de bron verwijderd**: de linked clone start niet meer.
- **Bron verplaatst of hernoemd**: pad klopt niet meer.
- **Verwachting dat een linked clone een back-up is**: het is juist afhankelijk van de bron.

## Controle achteraf

Start de clone, controleer netwerk en naam en lees daarna het artikel over identiteit na een clone.

## Waarschuwingen

> [!LET OP] Wijzig of verwijder nooit de bron-VM of de gebruikte snapshot van een linked clone.

> [!VERIFIEER] De volledige vmrun-clone-syntax kan per versie verschillen; controleer met `vmrun` zonder argumenten.

---
id: vmware-workstation-clone-identiteit-na-kloon
title: Identiteit na een clone: MAC, UUID, hostnaam, machine-id en SID in de gast
category: virtualisatie
subcategory: VMware Workstation
description: Wat je in en rond een gekloonde VM moet aanpassen zodat er geen dubbele MAC-adressen, hostnamen, machine-ID's, SSH-hostsleutels of Windows-SID's ontstaan.
kind: procedure
platform: VMware Workstation Pro 17.x met Ubuntu 22.04/24.04 en Windows Server als gast
version: Workstation Pro 17.x
difficulty: gemiddeld
tech: [VMware, Workstation, Linux, Windows, Sysprep, machine-id]
tags: [vmware, workstation, clone, kloon, mac-adres, uuid, hostnaam, machine-id, ssh hostkeys, sid, sysprep, dubbele ip, netplan, dhcp, domein]
wp: [B1-K2-W1, B1-K2-W2]
related: [vmware-workstation-full-vs-linked-clone, vm-template-sysprep-cloud-init, vmware-workstation-vm-uuid-copied-moved]
rights: Beheerder of sudo in de gast
status: unverified
source: VMware Workstation Pro documentatie (Broadcom, hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Een clone is binnen de gast een exacte kopie. Workstation geeft de clone zelf een nieuw virtueel MAC-adres en nieuwe UUID, maar alles in het besturingssysteem blijft gelijk. Dubbele identiteiten veroorzaken IP-conflicten, DHCP-problemen, domeinproblemen en verwarring bij SSH.

## Wanneer gebruik je dit?

- Direct na het maken van een clone, voordat je hem op het netwerk of in een domein zet.
- Bij het opbouwen van een lab met meerdere gelijke servers.

## Procedure Linux (Ubuntu)

```bash change admin
sudo hostnamectl set-hostname srv-lin02
sudo truncate -s 0 /etc/machine-id
sudo rm -f /etc/ssh/ssh_host_*
sudo dpkg-reconfigure openssh-server
sudo reboot
```

Controleer daarna:

```bash safe
hostnamectl
cat /etc/machine-id
ip -br link
```

## Procedure Windows

Hernoem de computer vooraf en gebruik Sysprep als de clone in een domein komt:

```powershell change admin
Rename-Computer -NewName "SRV02" -Restart
```

```cmd danger admin
C:\Windows\System32\Sysprep\sysprep.exe /generalize /oobe /shutdown
```

Sysprep verwijdert bepaalde systeemspecifieke gegevens en start bij de volgende boot de installatie-instellingen opnieuw. Doe dit op een basis-VM voordat je er clones van maakt, niet op een VM die al in productie of in het domein draait.

## Parameters

| Onderdeel | Doel |
|---|---|
| `/etc/machine-id` | unieke ID van Linux; wordt bij leeg bestand bij de volgende boot opnieuw gemaakt |
| SSH-hostsleutels | uniek per server, anders waarschuwt SSH of is het onveilig |
| Hostnaam | uniek op het netwerk en in AD |
| `/generalize` | Windows haalt systeemspecifieke gegevens (waaronder de SID) weg |

## Voorbeeld

Basis-VM `ubuntu-basis` is gekloond naar `srv-lin02`. Vooraf hadden beide dezelfde machine-id, waardoor een DHCP-server ze als één client behandelde. Na het leegmaken van `/etc/machine-id` en een herstart krijgt `srv-lin02` een eigen adres.

## Verwachte uitvoer

```text output
Static hostname: srv-lin02
```

## Veelvoorkomende fouten

- **Twee VM's met hetzelfde statische IP**: pas netplan/netwerkinstellingen aan.
- **Machine-id leeg maar `/var/lib/dbus/machine-id` wijst er niet naar**: controleer dat het een symlink naar `/etc/machine-id` is.
- **Windows-domein weigert lidmaatschap**: dubbele computernaam of SID; gebruik Sysprep op de basis.
- **Sysprep op een domeinlid**: dat kan problemen geven; voer het uit op een schone basis.

## Controle achteraf

Ping tussen de clones, controleer unieke hostnamen en bekijk in `ip -br link` dat de MAC-adressen verschillen.

## Waarschuwingen

> [!WAARSCHUWING] Sysprep en het leegmaken van de machine-id veranderen de identiteit van de VM; voer ze nooit uit op een productieserver.

> [!VERIFIEER] Aanbevolen volgorde en netplan-DHCP-identifier-gedrag per Ubuntu-release niet live gecontroleerd.

---
id: vmware-workstation-template-basis-vm-werkwijze
title: Een basis-VM als template gebruiken in VMware Workstation
category: virtualisatie
subcategory: VMware Workstation
description: Een nette werkwijze om in Workstation een schone basis-VM te onderhouden en daaruit snel labmachines te klonen, inclusief updaten van de basis.
kind: procedure
platform: VMware Workstation Pro 17.x
version: Workstation Pro 17.x
difficulty: gemiddeld
tech: [VMware, Workstation, template, clone, snapshot]
tags: [vmware, workstation, template, sjabloon, basis-vm, golden image, clone, linked clone, snapshot, sysprep, lab, standaardisatie, updaten]
wp: [B1-K2-W1, B1-K1-W3]
related: [vmware-workstation-full-vs-linked-clone, vmware-workstation-clone-identiteit-na-kloon, vm-template-sysprep-cloud-init]
rights: Geen
status: unverified
source: VMware Workstation Pro documentatie (Broadcom, hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Workstation kent geen apart objecttype template zoals vCenter dat heeft. Je werkt daarom met een bewust onderhouden basis-VM die je nooit gebruikt als werkmachine, alleen als bron voor clones.

## Wanneer gebruik je dit?

- Je bouwt vaak dezelfde Windows Server- of Ubuntu-VM's.
- Je wilt een lab in minuten opnieuw kunnen opbouwen.

## Procedure

1. Installeer het besturingssysteem, de Tools en de standaardsoftware in een VM, bijvoorbeeld `w2022-basis`.
2. Pas updates toe, ruim op en bereid de identiteit voor (Sysprep voor Windows, machine-id en hostkeys voor Linux).
3. Zet de VM uit en maak een snapshot, bijvoorbeeld `schoon-2026-01`.
4. Zet de map eventueel op alleen-lezen en bewaar hem op een vaste plek, zoals `D:\VMs\_basis\`.
5. Maak clones van die snapshot (full voor zelfstandige VM's, linked voor wegwerp-VM's).

Overzicht van de snapshots controleren:

```powershell safe
& "C:\Program Files (x86)\VMware\VMware Workstation\vmrun.exe" -T ws listSnapshots "D:\VMs\_basis\w2022-basis\w2022-basis.vmx"
```

## Parameters

| Beslissing | Advies |
|---|---|
| Naam | OS, versie en datum, bijvoorbeeld `w2022-basis` |
| Snapshot | één schone snapshot per patchronde |
| Clones | full voor langdurig, linked voor kortdurend gebruik |

## Voorbeeld

Eens per kwartaal start je de basis-VM, installeer je updates en maak je een nieuwe snapshot `schoon-2026-04`. Bestaande linked clones blijven op de oude snapshot gebaseerd; nieuwe labs maak je van de nieuwe.

## Verwachte uitvoer

`listSnapshots` toont de snapshots van de basis-VM met hun naam.

## Veelvoorkomende fouten

- **Basis-VM zelf gebruiken**: hij raakt vervuild en elke clone erft de rommel.
- **Oude snapshot verwijderen terwijl linked clones eraan hangen**: die clones breken.
- **Licentiegegevens in de basis**: let op productsleutels en activatie in clones.

## Controle achteraf

Start een nieuwe clone, controleer de hostnaam, het netwerk en de Tools.

## Waarschuwingen

> [!LET OP] Bewaar de basis-VM in de back-up; zonder hem zijn alle linked clones waardeloos.

> [!VERIFIEER] Of de gekozen map of het bestand als alleen-lezen kan worden gemarkeerd zonder gevolgen is niet getest.

---
id: vmware-workstation-vmrun-guest-operaties
title: vmrun guest-operaties: programma's draaien en bestanden kopiëren in de gast
category: virtualisatie
subcategory: VMware Workstation
description: Met vmrun een programma in de gast uitvoeren, bestanden tussen host en gast kopiëren en het IP-adres ophalen, met authenticatie en voorzorgsmaatregelen.
kind: command
platform: VMware Workstation Pro 17.x op Windows- en Linux-host; gast met draaiende Tools
version: Workstation Pro 17.x; syntax per versie controleren
difficulty: gevorderd
tech: [VMware, Workstation, vmrun, automatisering]
tags: [vmware, workstation, vmrun, runprograminguest, runscriptinguest, copyfilefromhosttoguest, copyfilefromgueststohost, getguestipaddress, listprocessesinguest, -gu, -gp, guest operations, automatisering, tools]
wp: [B1-K2-W2, B1-K1-W3]
related: [vmware-vmrun-commando, vmware-workstation-tools-windows-gast-installeren, vmware-workstation-open-vm-tools-linux-gast]
rights: Beheerder op de host; gastaccount met rechten in de gast
status: unverified
source: VMware Workstation Pro documentatie (Broadcom, hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Naast starten, stoppen en snapshots kan `vmrun` acties in de gast uitvoeren zonder netwerkverbinding, via de Tools. Het basisartikel over vmrun behandelt de power- en snapshotcommando's; dit artikel gaat over de guest-operaties.

## Wanneer gebruik je dit?

- Je wilt in een testscript een commando in de gast draaien.
- Je wilt een bestand naar een gast kopiëren zonder shared folder of netwerk.
- Je wilt het IP-adres van de gast kennen.

## Commando's

Gastgegevens horen vóór het commando; het gebruik van een wachtwoord op de opdrachtregel is een risico (zie waarschuwing).

```powershell safe
$vmrun = "C:\Program Files (x86)\VMware\VMware Workstation\vmrun.exe"
& $vmrun -T ws getGuestIPAddress "D:\VMs\srv-lin01\srv-lin01.vmx" -wait
& $vmrun -T ws -gu student -gp "<wachtwoord>" listProcessesInGuest "D:\VMs\srv-lin01\srv-lin01.vmx"
```

```powershell change
& $vmrun -T ws -gu student -gp "<wachtwoord>" runProgramInGuest "D:\VMs\srv-lin01\srv-lin01.vmx" /usr/bin/uptime
& $vmrun -T ws -gu student -gp "<wachtwoord>" copyFileFromHostToGuest "D:\VMs\srv-lin01\srv-lin01.vmx" "D:\Share\app.conf" "/tmp/app.conf"
& $vmrun -T ws -gu student -gp "<wachtwoord>" copyFileFromGuestToHost "D:\VMs\srv-lin01\srv-lin01.vmx" "/var/log/syslog" "D:\Share\syslog.txt"
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `-T ws` | producttype Workstation |
| `-gu` / `-gp` | gebruikersnaam en wachtwoord in de gast |
| `getGuestIPAddress -wait` | wacht tot het IP bekend is |
| `runProgramInGuest` | start een programma in de gast (opties zoals `-noWait`, `-activeWindow`, `-interactive` bestaan; controleer de syntax) |
| `copyFileFromHostToGuest` / `copyFileFromGuestToHost` | kopieert in de aangegeven richting |

## Voorbeeld

Je start `srv-lin01`, wacht met `getGuestIPAddress -wait` tot de gast klaar is, kopieert een configuratiebestand naar `/tmp` en draait een testprogramma. Zo bouw je een geautomatiseerde labtest.

## Verwachte uitvoer

```text output
192.168.50.131
```

## Veelvoorkomende fouten

- **Guest operations mislukken**: Tools draaien niet in de gast of het account is onjuist.
- **Wachtwoord met speciale tekens**: citeer de waarde goed.
- **Versleutelde VM**: voeg het wachtwoord van de VM-versleuteling toe met `-vp`.
- **Pad naar programma onjuist**: gebruik het volledige pad in de gast.

## Controle achteraf

Controleer in de gast of het bestand bestaat en of het commando het verwachte effect had.

## Waarschuwingen

> [!WAARSCHUWING] Een wachtwoord op de opdrachtregel is zichtbaar in procesoverzichten en in de shellgeschiedenis. Gebruik een tijdelijk lab-account, nooit een beheerdersaccount van een productiesysteem.

> [!VERIFIEER] Syntax en opties per Workstation-versie niet live gecontroleerd; draai `vmrun` zonder argumenten voor de actuele Usage-tekst.

---
id: vmware-workstation-vmrest-api-concept
title: vmrest: de REST-API van VMware Workstation Pro
category: virtualisatie
subcategory: VMware Workstation
description: Wat vmrest is, hoe je de service start en een eerste aanvraag doet, en waarvoor je hem gebruikt, met veiligheidsaandachtspunten voor lokaal gebruik.
kind: concept
platform: VMware Workstation Pro 17.x
version: Workstation Pro 17.x; vmrest is onderdeel van Workstation Pro
difficulty: gevorderd
tech: [VMware, Workstation, REST, vmrest, API]
tags: [vmware, workstation, vmrest, rest api, api, automatisering, curl, json, swagger, basic auth, 8697, vms, power]
wp: [B1-K2-W2, B1-K2-W1]
related: [vmware-vmrun-commando, vmware-workstation-vmrun-guest-operaties]
rights: Gebruiker op de host; het API-account is een apart vmrest-account
status: unverified
source: VMware Workstation Pro documentatie (Broadcom, hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

`vmrest` is een opdrachtregelprogramma van Workstation Pro dat een lokale REST-API aanbiedt om VM's te beheren via HTTP. Het is een alternatief voor `vmrun` voor wie vanuit scripts of een ander programma wil werken.

## Wanneer gebruik je dit?

- Je wilt VM's beheren vanuit Python, PowerShell of curl met JSON.
- Je bouwt een eenvoudige lab-automatisering.

## Procedure

Eenmalig stel je een gebruikersnaam en wachtwoord voor de API in en start je de service:

```powershell change
& "C:\Program Files (x86)\VMware\VMware Workstation\vmrest.exe" -C
& "C:\Program Files (x86)\VMware\VMware Workstation\vmrest.exe"
```

Daarna roep je de API aan. Standaard luistert de service op de lokale host op een vaste poort (vaak 8697). Een voorbeeld met curl en Basic-authenticatie:

```bash safe
curl -s -u apiuser:<wachtwoord> -H "Accept: application/vnd.vmware.vmw.rest-v1+json" http://127.0.0.1:8697/api/vms
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `vmrest -C` | configureert het API-account |
| `/api/vms` | lijst van beheerde VM's met ID en pad |
| Accept-header | geeft de API-versie en JSON als formaat |

## Voorbeeld

Je haalt de lijst van VM's op, kiest het ID van `srv-lin01` en zet hem aan via een PUT-aanvraag naar het power-pad van die VM. De exacte paden en payloads staan in de Swagger-documentatie van jouw versie.

## Verwachte uitvoer

```text output
[{"id":"<vm-id>","path":"D:\\VMs\\srv-lin01\\srv-lin01.vmx"}]
```

## Veelvoorkomende fouten

- **401 Unauthorized**: gebruikersnaam of wachtwoord van het API-account klopt niet.
- **Verbinding geweigerd**: vmrest draait niet of luistert op een andere poort.
- **VM-ID onbekend**: gebruik het ID uit `GET /api/vms`, niet de naam.

## Controle achteraf

Controleer in de Workstation-interface dat de VM de verwachte toestand heeft.

## Waarschuwingen

> [!WAARSCHUWING] Laat vmrest alleen op het lokale adres luisteren en beschouw het API-account als beheerdersrecht op al je VM's. Zet de API niet open voor het netwerk zonder TLS en een firewall.

> [!VERIFIEER] Poort, paden, headers en opties zijn niet live gecontroleerd; lees de officiële vmrest-documentatie van jouw versie.

---
id: vmware-workstation-vm-encryptie
title: VMware Workstation VM-encryptie inschakelen en beheren
category: virtualisatie
subcategory: VMware Workstation
description: Een VM versleutelen met een wachtwoord, wat er wel en niet wordt beschermd, hoe je het opheft en waarom een verloren wachtwoord niet te herstellen is.
kind: procedure
platform: VMware Workstation Pro 17.x
version: Workstation Pro 17.x
difficulty: gemiddeld
tech: [VMware, Workstation, encryptie, vmrun]
tags: [vmware, workstation, encryptie, encryption, wachtwoord, access control, vm-encryptie, vmdk, vtpm, -vp, back-up, beveiliging]
wp: [B1-K2-W1, B1-K2-W2]
related: [vmware-workstation-vtpm-windows-11-vm, vmware-workstation-vmrun-guest-operaties, vmware-workstation-backup-vm-map]
rights: Geen; houd het wachtwoord veilig
status: unverified
source: VMware Workstation Pro documentatie (Broadcom, hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Een versleutelde VM beschermt de VM-bestanden (schijven en configuratie) op de host tegen onbevoegde inzage als de laptop of schijf in verkeerde handen komt.

## Wanneer gebruik je dit?

- De VM bevat gevoelige data of een vTPM voor Windows 11.
- De host is een laptop die kan worden gestolen.

## Procedure

1. Zet de VM uit en verwijder bestaande snapshots als de wizard daarom vraagt.
2. Open VM Settings, Options, Access Control en kies Encrypt.
3. Stel een wachtwoord in en bevestig.
4. Opheffen kan via dezelfde plek met Remove Encryption.

Gebruik in scripts het wachtwoord van de VM met de optie `-vp`:

```powershell change
& "C:\Program Files (x86)\VMware\VMware Workstation\vmrun.exe" -T ws -vp "<vm-wachtwoord>" start "D:\VMs\win11-lab\win11-lab.vmx" nogui
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| Encrypt | versleutelt de VM-bestanden |
| `-vp` | VM-wachtwoord bij vmrun |
| Wachtwoord | geen herstelmogelijkheid als je het kwijt bent |

## Voorbeeld

`win11-lab` bevat een vTPM en wordt dus versleuteld. Op een laptop zonder schijfencryptie voorkomt dit dat iemand met de losse schijf de VM-bestanden kan lezen. Bewaar het wachtwoord in een wachtwoordmanager.

## Verwachte uitvoer

De VM vraagt bij het openen om het wachtwoord, of toont een slotpictogram in de bibliotheek.

## Veelvoorkomende fouten

- **Wachtwoord vergeten**: de VM is dan niet meer te openen; er is geen reset.
- **Prestatieverlies**: versleuteling kost enige CPU en I/O; meet bij zware belasting.
- **Back-up van een versleutelde VM zonder wachtwoord**: de kopie is onbruikbaar zonder wachtwoord.

## Controle achteraf

Sluit Workstation, open de VM opnieuw en controleer dat het wachtwoord nodig is.

## Waarschuwingen

> [!GEVAAR] Verlies je het wachtwoord, dan zijn de VM en alle back-ups ervan onherstelbaar. Bewaar het op een tweede, veilige plek.

> [!VERIFIEER] Exacte voorwaarden (snapshots, bestaande clones) per versie niet live gecontroleerd.

---
id: vmware-workstation-vtpm-windows-11-vm
title: Windows 11 in VMware Workstation: UEFI, Secure Boot en vTPM
category: virtualisatie
subcategory: VMware Workstation
description: Een Windows 11-gast voorbereiden in Workstation met UEFI-firmware, Secure Boot en een virtuele TPM, en controleren of Windows 11 de eisen accepteert.
kind: procedure
platform: VMware Workstation Pro 17.x met Windows 11 als gast
version: Workstation Pro 17.x; Windows 11 gast
difficulty: gemiddeld
tech: [VMware, Workstation, Windows 11, vTPM, UEFI, Secure Boot]
tags: [vmware, workstation, windows 11, vtpm, tpm, uefi, secure boot, firmware, efi, encryptie, get-tpm, tpm.msc, systeemeisen, gast]
wp: [B1-K2-W1, B1-K1-W3]
related: [vmware-workstation-vm-encryptie, vmware-workstation-nieuwe-vm-wizard-easy-install, vmware-workstation-vmx-opties-referentie]
rights: Beheerder in de gast voor controle; VM uitgeschakeld voor wijzigingen
status: unverified
source: VMware Workstation Pro documentatie (Broadcom, hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Windows 11 vraagt onder meer UEFI, Secure Boot-geschikte firmware en een TPM 2.0. In Workstation krijg je dat met UEFI-firmware en een virtuele TPM (vTPM). Een vTPM vereist een versleutelde VM.

## Wanneer gebruik je dit?

- Windows 11 meldt dat de pc niet voldoet aan de systeemeisen.
- Je maakt een nieuwe Windows 11-VM.

## Procedure

1. Maak de VM met guest OS Windows 11 x64. De nieuwe-VM-wizard kan UEFI, Secure Boot en TPM in een keer instellen; controleer de uitkomst in VM Settings.
2. Open VM Settings, Options, Advanced en zet Firmware type op UEFI; schakel Secure Boot in.
3. Kies Add, Trusted Platform Module. Workstation vraagt dan om de VM te versleutelen (Options, Access Control).
4. Wijs minimaal 4 GB RAM, 2 processorkernen en voldoende schijfruimte toe (de eisen van Windows 11 zelf; controleer de actuele lijst van Microsoft).

Controle in de gast:

```powershell safe admin
Get-Tpm
Confirm-SecureBootUEFI
```

In het vmx-bestand verschijnt onder meer:

```ini safe
firmware = "efi"
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| Firmware type UEFI | vervangt BIOS; nodig voor Secure Boot |
| Secure Boot | controleert gesigneerde bootcomponenten |
| vTPM | software-TPM; vereist VM-encryptie |

## Voorbeeld

Een VM `win11-lab` met 4 GB RAM, 2 vCPU, 64 GB schijf, UEFI, Secure Boot en vTPM voldoet aan de eisen. Zonder vTPM meldt de Windows 11-installer dat de pc niet kan worden geupgraded of geinstalleerd.

## Verwachte uitvoer

```text output
TpmPresent : True
TpmReady   : True
True
```

## Veelvoorkomende fouten

- **`Confirm-SecureBootUEFI` geeft een fout of False**: de VM gebruikt BIOS; schakel naar UEFI. Een bestaande BIOS-installatie met MBR start daarna mogelijk niet meer.
- **TPM kan niet worden toegevoegd**: de VM is niet versleuteld.
- **Verkeerd gast-OS gekozen**: de wizard past de instellingen niet aan.

## Controle achteraf

`tpm.msc` toont een TPM met specificatieversie 2.0 en Windows Update accepteert de eisen.

## Waarschuwingen

> [!WAARSCHUWING] Wijzig het firmwaretype van een bestaande VM niet zonder back-up; het besturingssysteem kan dan niet meer opstarten.

> [!VERIFIEER] Exacte menunamen en minimumeisen van Workstation en Windows 11 niet live gecontroleerd.

---
id: vmware-workstation-usb-passthrough
title: USB-apparaten doorgeven aan een VMware Workstation-VM
category: virtualisatie
subcategory: VMware Workstation
description: Een USB-stick, dongle of adapter van de host naar een gast doorgeven, de USB-controller instellen en problemen met losgekoppelde of niet herkende apparaten oplossen.
kind: procedure
platform: VMware Workstation Pro 17.x op Windows en Linux-host
version: Workstation Pro 17.x
difficulty: beginner
tech: [VMware, Workstation, USB]
tags: [vmware, workstation, usb, passthrough, usb-controller, usb 3.0, usb 2.0, dongle, usb-stick, connect, disconnect, host, gast, removable devices]
wp: [B1-K2-W1, B1-K1-W3]
related: [vmware-workstation-vmx-opties-referentie, vmware-workstation-vm-start-niet-checklist]
rights: Beheerder op de host kan nodig zijn voor de USB-service
status: unverified
source: VMware Workstation Pro documentatie (Broadcom, hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Met USB-passthrough gebruikt de gast een fysiek USB-apparaat alsof het direct is aangesloten. Het apparaat is dan tijdelijk niet meer beschikbaar voor de host.

## Wanneer gebruik je dit?

- Je hebt een beveiligingsdongle, USB-netwerkadapter of USB-stick nodig in de gast.
- Je wilt een USB-apparaat testen met een ander besturingssysteem.

## Procedure

1. Controleer in VM Settings, Hardware dat er een USB Controller is en kies een compatibiliteit die past bij het apparaat (bijvoorbeeld 2.0 of 3.x).
2. Sluit het apparaat aan op de host.
3. Kies in het menu VM, Removable Devices, het apparaat, Connect (Disconnect from Host).
4. Koppel los met dezelfde route, Disconnect (Connect to Host).

Controle op Windows-host van de USB-service van Workstation:

```powershell safe
Get-Service | Where-Object { $_.DisplayName -like "*VMware USB*" }
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| Connect | gast krijgt het apparaat, host verliest het |
| Automatically connect new USB devices | nieuwe apparaten gaan direct naar de gast |
| USB-compatibiliteit | bepaalt snelheid en ondersteunde apparaten |

## Voorbeeld

Een USB-stick met installatiebestanden gaat naar de Ubuntu-gast. Na Connect verschijnt de stick in de gast; controleer met `lsblk` of `dmesg | tail`. Koppel daarna eerst af in de gast voordat je de stick uit de host trekt.

## Verwachte uitvoer

In de gast verschijnt een extra blokapparaat, zoals `sdb`, of het apparaat in Apparaatbeheer.

## Veelvoorkomende fouten

- **Apparaat in gebruik door de host**: de host heeft het gemount; werp het eerst uit.
- **USB-service niet actief op de host**: start de VMware USB-service of installeer Workstation opnieuw.
- **Verkeerde compatibiliteit**: probeer 2.0 of 3.x.
- **Toetsenbord of muis doorgeven**: kan de host zonder invoer achterlaten; gebruik dit alleen met een tweede invoerapparaat.

## Controle achteraf

Open het apparaat in de gast, test lezen en schrijven en koppel veilig los.

## Waarschuwingen

> [!LET OP] Een opslagapparaat dat tegelijk door host en gast wordt gebruikt kan corrupt raken; gebruik het steeds maar in een van beide.

> [!VERIFIEER] Servicenaam en menunamen niet live gecontroleerd.

---
id: vmware-workstation-3d-gpu-beeldscherm
title: VMware Workstation 3D-versnelling, videogeheugen en schermresolutie
category: virtualisatie
subcategory: VMware Workstation
description: 3D-versnelling en graphics memory instellen, de juiste GPU op een laptop met twee videokaarten kiezen en schermproblemen in de gast oplossen.
kind: procedure
platform: VMware Workstation Pro 17.x op Windows en Linux-host
version: Workstation Pro 17.x; ondersteunde DirectX/OpenGL-versies hangen van de versie af
difficulty: gemiddeld
tech: [VMware, Workstation, GPU, 3D, Display]
tags: [vmware, workstation, 3d, gpu, accelerate 3d graphics, graphics memory, svga, mks.enable3d, scherm, resolutie, directx, opengl, laptop, nvidia, amd, intel]
wp: [B1-K2-W1, B1-K1-W3]
related: [vmware-workstation-prestaties-tunen, vmware-workstation-vmx-opties-referentie, vmware-workstation-tools-windows-gast-installeren]
rights: Geen
status: unverified
source: VMware Workstation Pro documentatie (Broadcom, hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Workstation biedt een virtuele grafische kaart aan de gast. Met 3D-versnelling gebruikt de gast de GPU van de host voor grafische belasting; handig voor Windows-desktops en grafische toepassingen.

## Wanneer gebruik je dit?

- De Windows-desktop reageert stroef of effecten ontbreken.
- Een toepassing in de gast vraagt hardwareversnelling.
- Het scherm is te klein of onscherp op een high-DPI-monitor.

## Procedure

1. Zet de VM uit, open VM Settings, Hardware, Display.
2. Zet Accelerate 3D graphics aan en kies het graphics memory (bijvoorbeeld 2 GB; houd rekening met het beschikbare videogeheugen van de host).
3. Installeer de VMware Tools in de gast voor de grafische driver.
4. Op een laptop met twee GPU's: zet in de Windows-grafische instellingen voor het programma van Workstation (`vmware-vmx.exe`) de hoge-prestatie-GPU.

In het vmx-bestand verschijnt onder meer:

```ini safe
mks.enable3d = "TRUE"
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| Accelerate 3D graphics | schakelt de virtuele GPU-versnelling in |
| Graphics memory | videogeheugen van de VM (gebruikt hostgeheugen) |
| Monitors | aantal en gedrag van schermen van de gast |

## Voorbeeld

Een Windows 11-gast met 4 GB RAM draait met 3D-versnelling en 1 GB graphics memory soepel; zonder versnelling is het venstergedrag merkbaar trager. Server-VM's zonder desktop hebben het niet nodig.

## Verwachte uitvoer

Na installatie van de Tools staat in Apparaatbeheer een VMware SVGA-adapter en kun je de resolutie vrij kiezen.

## Veelvoorkomende fouten

- **Zwart scherm na inschakelen van 3D**: te weinig videogeheugen of een oude hostdriver; zet 3D uit of werk de driver bij.
- **Geen Tools in de gast**: de resolutie blijft vast en de schaling werkt niet.
- **Schaling op 4K-monitor onscherp**: pas de weergaveschaling van gast en host aan.

## Controle achteraf

Start de gast, controleer de resolutie en test een grafisch programma kort.

## Waarschuwingen

> [!LET OP] Graphics memory gaat af van het hostgeheugen; houd dat in je RAM-plan.

> [!VERIFIEER] Ondersteunde grafische API's, optienamen en limieten niet live gecontroleerd.

---
id: vmware-workstation-vm-uuid-copied-moved
title: "I moved it" of "I copied it": de VM-UUID-vraag in VMware Workstation
category: virtualisatie
subcategory: VMware Workstation
description: Wat de vraag "I moved it" of "I copied it" bij het openen van een verplaatste VM betekent, hoe je de juiste keuze maakt en hoe je dit via het vmx-bestand vastlegt.
kind: concept
platform: VMware Workstation Pro 17.x
version: Workstation Pro 17.x
difficulty: gemiddeld
tech: [VMware, Workstation, vmx, UUID]
tags: [vmware, workstation, uuid, uuid.action, moved, copied, i moved it, i copied it, mac-adres, vmx, verplaatsen, kopie, vm-map]
wp: [B1-K2-W1, B1-K2-W2]
related: [vmware-workstation-clone-identiteit-na-kloon, vmware-workstation-backup-vm-map, vmware-workstation-vm-migreren-tussen-hosts]
rights: Geen
status: unverified
source: VMware Workstation Pro documentatie (Broadcom, hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Als je een VM-map kopieert of verplaatst en daarna opent, vraagt Workstation of de VM is verplaatst of gekopieerd. Je antwoord bepaalt of de VM zijn UUID en (meestal) zijn MAC-adres behoudt of nieuwe krijgt.

## Wanneer gebruik je dit?

- Je hebt de map handmatig gekopieerd of teruggezet uit een back-up.
- Je opent een VM van een andere host of schijf.

## Procedure

Kies bij de vraag:

- **I moved it**: dit is dezelfde VM op een nieuwe plek; UUID en MAC blijven gelijk. Gebruik dit na een echte verplaatsing of terugzetting, als de oude kopie niet meer draait.
- **I copied it**: dit is een tweede VM; Workstation maakt een nieuwe UUID en een nieuw MAC-adres. Gebruik dit als het origineel blijft bestaan.

Je kunt de keuze vastleggen met de volgende regel in het vmx-bestand (VM uitgeschakeld):

```ini change
uuid.action = "create"
```

Met `"keep"` behoudt de VM zijn UUID; met `"create"` krijgt hij een nieuwe.

## Parameters

| Antwoord | UUID | MAC |
|---|---|---|
| I moved it | behouden | behouden |
| I copied it | nieuw | nieuw |

## Voorbeeld

Je zet een back-up van `srv01` terug op een nieuwe schijf terwijl de oude VM weg is: kies I moved it. Je kopieert `srv01` om een test te doen terwijl het origineel draait: kies I copied it.

## Verwachte uitvoer

Na I copied it heeft de VM een ander MAC-adres dan het origineel, controleerbaar in VM Settings, Network Adapter, Advanced.

## Veelvoorkomende fouten

- **Twee identieke VM's tegelijk op het LAN (beide I moved it)**: dubbele MAC-adressen en IP-conflicten.
- **Aangenomen dat dit de gastidentiteit wijzigt**: alleen de virtuele hardware-identiteit verandert; de hostnaam en machine-id in de gast moet je zelf aanpassen.

## Controle achteraf

Vergelijk MAC-adressen van origineel en kopie en pas daarna de gastidentiteit aan.

## Waarschuwingen

> [!LET OP] Een verkeerde keuze is te herstellen via het vmx-bestand, maar een dubbel MAC-adres op het LAN veroorzaakt direct netwerkproblemen.

> [!VERIFIEER] Waarden van `uuid.action` en de exacte tekst van de vraag niet live gecontroleerd.

---
id: vmware-workstation-vmware-log-lezen
title: vmware.log lezen om VM-problemen te vinden
category: virtualisatie
subcategory: VMware Workstation
description: Waar vmware.log staat, hoe je het filtert op fouten en waarschuwingen, en hoe je de belangrijkste meldingen koppelt aan oorzaken zoals schijfvergrendeling of mislukt opstarten.
kind: troubleshooting
platform: VMware Workstation Pro 17.x op Windows en Linux-host
version: Workstation Pro 17.x
difficulty: gemiddeld
tech: [VMware, Workstation, logging, PowerShell, bash]
tags: [vmware, workstation, vmware.log, log, logbestand, vmware-0.log, vmware-vmx, power on failed, disk, lock, msg_post, troubleshooting, diagnose]
wp: [B1-K2-W2, B1-K1-W3]
related: [vmware-workstation-vm-start-niet-checklist, vmware-workstation-lck-file-in-use-oplossen, vm-troubleshooting]
rights: Leestoegang tot de VM-map
status: unverified
source: VMware Workstation Pro documentatie (Broadcom, hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Workstation schrijft per VM een logbestand `vmware.log` in de VM-map; oudere logs heten `vmware-0.log`, `vmware-1.log` en zo verder. Het geeft de oorzaak als een VM niet start, vastloopt of een schijf niet opent.

## Wanneer gebruik je dit?

- Een VM geeft een foutmelding zonder duidelijke uitleg bij het inschakelen.
- De VM crasht of stopt zonder reden.
- Je wilt weten welke Tools-versie, CPU of netwerkadapter actief is.

## Procedure

Zoek het logbestand in de VM-map en filter op sleutelwoorden:

```powershell safe
Select-String -Path "D:\VMs\srv01\vmware.log" -Pattern "error|fail|panic|Msg_Post" -CaseSensitive:$false | Select-Object -Last 30
```

```bash safe
grep -inE 'error|fail|panic|Msg_Post' ~/vmware/srv01/vmware.log | tail -30
```

Kijk daarna naar de regels vlak voor de fout, niet alleen naar de foutregel zelf.

## Parameters

| Zoekterm | Wat het kan betekenen |
|---|---|
| `Msg_Post` | een melding die ook aan de gebruiker is getoond |
| `Failed to lock the file` | schijf of VM wordt door een ander proces gebruikt |
| `Module ... power on failed` | opstarten mislukt in een bepaald onderdeel |
| `vmx` | hoofdproces van de VM |

## Voorbeeld

Een VM start niet. In `vmware.log` staat vlak voor het einde een regel met `Failed to lock the file` en de naam van een `.vmdk`. Dit wijst op een blijvende vergrendeling: zie het artikel over lck-bestanden.

## Verwachte uitvoer

```text output
... | vmx| I005: Msg_Post: Error
... | vmx| I005: [msg.disk.noBackEnd] Cannot open the disk ...
```

## Veelvoorkomende fouten

- **Alleen het laatste logbestand bekijken**: de oorzaak kan in een eerder logbestand staan (`vmware-0.log`).
- **Log verwijderen voor je hem hebt gelezen**: bewaar hem bij een melding aan support.
- **Elke waarschuwing als fout lezen**: veel regels zijn normaal.

## Controle achteraf

Los de oorzaak op en start de VM opnieuw; controleer dat in het nieuwe `vmware.log` dezelfde melding niet terugkomt.

## Waarschuwingen

> [!LET OP] Een logbestand bevat paden, gebruikersnamen en netwerkgegevens; haal die eruit voordat je het deelt.

> [!VERIFIEER] Exacte regelopmaak en meldingsnamen niet live gecontroleerd; de voorbeelden zijn illustratief.

---
id: vmware-workstation-lck-file-in-use-oplossen
title: VMware Workstation "Failed to lock the file": lck-mappen en in gebruik zijnde VM's oplossen
category: virtualisatie
subcategory: VMware Workstation
description: Een VM die niet opent door een vergrendeling (lck-mappen, bestand in gebruik, schijf of een van de snapshotschijven), stap voor stap onderzoeken en veilig opheffen.
kind: troubleshooting
platform: VMware Workstation Pro 17.x op Windows en Linux-host
version: Workstation Pro 17.x
difficulty: gemiddeld
tech: [VMware, Workstation, PowerShell, bash]
tags: [vmware, workstation, lck, lock, vergrendeling, failed to lock the file, file is in use, bestand in gebruik, vmx.lck, vmdk.lck, vmware-vmx, module disk power on failed, cannot open the disk, crash, back-up, linked clone]
errorcodes: [Failed to lock the file, Cannot open the disk, Module 'Disk' power on failed]
wp: [B1-K2-W2, B1-K1-W3]
related: [vmware-workstation-vm-bestanden-uitleg, vmware-workstation-vmware-log-lezen, vmware-workstation-full-vs-linked-clone]
rights: Beheerder of eigenaar van de VM-map
status: unverified
source: VMware Workstation Pro documentatie (Broadcom, hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Workstation vergrendelt bestanden van een draaiende VM met mappen met de extensie `.lck`. Na een crash of onverwachte afsluiting kan zo'n vergrendeling blijven staan, of een ander programma houdt het bestand vast. Dit artikel helpt de oorzaak te vinden zonder data te beschadigen.

## Wanneer gebruik je dit?

- De VM start niet en meldt dat een bestand niet kan worden vergrendeld of dat de schijf of een snapshotschijf niet te openen is.
- Workstation of de host is gecrasht terwijl de VM draaide.

## Procedure

1. Controleer of de VM echt niet draait: andere Workstation-sessie, andere gebruiker, andere VM met dezelfde schijf (bijvoorbeeld een linked clone of de bron ervan).

```powershell safe
Get-Process vmware-vmx -ErrorAction SilentlyContinue | Select-Object Id, StartTime, Path
Get-ChildItem "D:\VMs\srv01" -Recurse -Directory -Filter *.lck | Select-Object FullName
```

```bash safe
pgrep -a vmware-vmx
find ~/vmware/srv01 -name '*.lck'
```

2. Sluit alle Workstation-vensters en VM's en stop zonodig het proces van de VM.
3. Controleer of back-upsoftware, antivirus of synchronisatie de map vasthoudt.
4. Verplaats (niet verwijder) de lck-mappen naar een andere map, start de VM opnieuw en verwijder ze pas als alles werkt.

```powershell change
New-Item -ItemType Directory "D:\VMs\_lck-oud" -Force
Get-ChildItem "D:\VMs\srv01" -Recurse -Directory -Filter *.lck | Move-Item -Destination "D:\VMs\_lck-oud"
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `*.vmx.lck` | vergrendeling van het configuratiebestand |
| `*.vmdk.lck` | vergrendeling van een virtuele schijf |
| `vmware-vmx` | proces dat de VM uitvoert |

## Voorbeeld

Na een stroomuitval staat `srv01.vmdk.lck` nog in de map en `Get-Process vmware-vmx` toont niets. Je verplaatst de lck-map; daarna start de VM en Workstation maakt zelf een nieuwe vergrendeling.

## Verwachte uitvoer

Zonder draaiend `vmware-vmx` blijft alleen de lck-map over; na het verplaatsen opent de VM zonder foutmelding.

## Veelvoorkomende fouten

- **Lock verwijderen terwijl de VM wel draait**: twee processen schrijven naar dezelfde schijf en corrumperen die.
- **Linked clone en bron tegelijk gestart**: de bronschijf is vergrendeld door de ander.
- **Schijf op een netwerkshare**: de vergrendeling werkt niet betrouwbaar over SMB.

## Controle achteraf

De VM start, de gast start zonder schijffouten en `vmware.log` toont geen lock-meldingen meer.

## Waarschuwingen

> [!GEVAAR] Haal een vergrendeling alleen weg als je zeker weet dat geen enkel proces de VM-bestanden gebruikt. Maak eerst een kopie van de VM-map.

> [!VERIFIEER] Meldingsteksten en mapnamen per versie niet live gecontroleerd.

---
id: vmware-workstation-vm-start-niet-checklist
title: VMware Workstation VM start niet: diagnosechecklist
category: virtualisatie
subcategory: VMware Workstation
description: Een stapsgewijze checklist voor een VM die niet wil starten: schijfruimte, geheugen, vergrendeling, services, kernelmodules op Linux, virtualisatie en logbestand.
kind: troubleshooting
platform: VMware Workstation Pro 17.x op Windows en Linux-host
version: Workstation Pro 17.x
difficulty: gemiddeld
tech: [VMware, Workstation, PowerShell, bash]
tags: [vmware, workstation, vm start niet, power on failed, checklist, diagnose, vmmon, vmnet, vmware-modconfig, vmauthdservice, geheugen, schijfruimte, secure boot, vt-x, vmx, troubleshooting]
wp: [B1-K2-W2, B1-K1-W3]
related: [vmware-workstation-vmware-log-lezen, vmware-workstation-lck-file-in-use-oplossen, vmware-workstation-hyperv-conflict-oplossen]
rights: Beheerder of sudo op de host
status: unverified
source: VMware Workstation Pro documentatie (Broadcom, hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Een systematische volgorde om de oorzaak van een VM die niet inschakelt snel te vinden, van eenvoudig naar ingewikkeld.

## Wanneer gebruik je dit?

- Power On geeft een foutmelding of er gebeurt niets.
- Na een Windows-update, kernelupdate of Workstation-upgrade start geen enkele VM meer.

## Procedure

1. Lees de volledige foutmelding en noteer de tekst.
2. Controleer vrije schijfruimte en geheugen op de host.

```powershell safe
Get-PSDrive D | Select-Object Used, Free
Get-CimInstance Win32_OperatingSystem | Select-Object FreePhysicalMemory, TotalVisibleMemorySize
```

3. Controleer of een vergrendeling of ander proces de VM tegenhoudt (zie het artikel over lck-bestanden).
4. Windows-host: controleer de Workstation-service.

```powershell safe
Get-Service VMAuthdService
```

5. Linux-host: controleer of de kernelmodules geladen zijn en herbouw ze zonodig.

```bash safe
lsmod | grep -E 'vmmon|vmnet'
```

```bash change admin
sudo vmware-modconfig --console --install-all
```

6. Controleer virtualisatie: staat Hyper-V of Device Guard aan? Zie het conflictartikel.
7. Lees `vmware.log` in de VM-map (zie het artikel over logs).

## Parameters

| Stap | Mogelijke oorzaak |
|---|---|
| Schijfruimte | te weinig vrije ruimte voor swap- of vmem-bestand |
| Geheugen | VM vraagt meer RAM dan de host kan geven |
| Service of modules | Workstation of kernelmodules niet actief |
| Hypervisorconflict | Hyper-V, VBS of Device Guard actief |

## Voorbeeld

Na een kernelupdate op Ubuntu start geen enkele VM. `lsmod` toont geen `vmmon`; na `vmware-modconfig` laadt de module en starten de VM's. Bij Secure Boot moeten de modules ondertekend zijn.

## Verwachte uitvoer

```text output
vmmon                 ...
vmnet                 ...
```

## Veelvoorkomende fouten

- **Alleen de laatste melding lezen**: de eerste regel in het log noemt vaak de oorzaak.
- **Te veel RAM toegewezen**: verklein het geheugen van de VM of sluit andere VM's.
- **Secure Boot blokkeert de modules**: onderteken ze of zet Secure Boot uit.

## Controle achteraf

De VM start, de gast bereikt het inlogscherm en het logbestand toont geen nieuwe fouten.

## Waarschuwingen

> [!LET OP] Verwijder geen bestanden uit de VM-map om een foutmelding kwijt te raken; maak eerst een kopie.

> [!VERIFIEER] Servicenaam en modulenamen per versie en besturingssysteem niet live gecontroleerd.

---
id: vmware-workstation-gast-geen-netwerk-troubleshooting
title: VMware Workstation gast heeft geen netwerk of internet: troubleshooting
category: virtualisatie
subcategory: VMware Workstation
description: Een stappenplan van adapter, modus en hostservices tot gastconfiguratie wanneer een VM geen IP-adres, geen internet of geen DNS heeft.
kind: troubleshooting
platform: VMware Workstation Pro 17.x met Windows- en Linux-gasten
version: Workstation Pro 17.x
difficulty: gemiddeld
tech: [VMware, Workstation, netwerk, PowerShell, bash]
tags: [vmware, workstation, netwerk, geen internet, geen ip, dhcp, nat, bridged, vmnet8, vmnetdhcp, vmware nat service, adapter, connected, connect at power on, netplan, interfacenaam, dns, troubleshooting]
wp: [B1-K1-W3, B1-K2-W2]
related: [vmware-workstation-netwerkmodi, vmware-virtual-network-editor, vmware-workstation-nat-poortdoorsturing]
rights: Beheerder op de host voor services en de Virtual Network Editor
status: unverified
source: VMware Workstation Pro documentatie (Broadcom, hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Een gast zonder netwerk heeft een oorzaak op een van vier plekken: de virtuele adapter, het virtuele netwerk (vmnet) en zijn services op de host, het stuurprogramma in de gast, of de IP-configuratie in de gast. Werk ze in die volgorde af.

## Wanneer gebruik je dit?

- De gast heeft geen IP-adres of een adres als 169.254.x.x.
- De gast heeft een IP maar geen internet of DNS.
- Na een Workstation-upgrade of Windows-update werkt het netwerk niet meer.

## Procedure

1. VM Settings, Network Adapter: staan Connected en Connect at power on aan, en past de modus (NAT, Bridged, Host-only)?
2. Host: draaien de services en bestaan de virtuele adapters?

```powershell safe
Get-Service VMnetDHCP, "VMware NAT Service"
Get-NetAdapter | Where-Object { $_.InterfaceDescription -like "*VMware*" }
```

```bash safe
vmware-networks --status
```

3. Herstart de netwerkservices op de host als ze niet draaien.

```powershell change admin
Restart-Service VMnetDHCP
Restart-Service "VMware NAT Service"
```

4. Gast: controleer adapter, adres, route en DNS.

```bash safe
ip -br addr
ip route
resolvectl status
```

```powershell safe
Get-NetIPConfiguration
Resolve-DnsName example.com
```

## Parameters

| Symptoom | Waarschijnlijke oorzaak |
|---|---|
| 169.254.x.x | geen DHCP-antwoord: DHCP- of NAT-service uit of verkeerd netwerk |
| IP maar geen internet | NAT-service stuk, verkeerde gateway of DNS |
| Interface ontbreekt in de gast | stuurprogramma ontbreekt of interfacenaam is veranderd |

## Voorbeeld

Na het wijzigen van de hardwareversie heet de netwerkinterface in een Ubuntu-gast niet meer `ens33` maar `ens160`. In de netplan-configuratie staat nog de oude naam, dus de interface blijft zonder adres. Pas de naam aan en pas toe met `sudo netplan apply`.

## Verwachte uitvoer

```text output
ens160   UP   192.168.50.131/24
default via 192.168.50.2 dev ens160
```

## Veelvoorkomende fouten

- **Adapter niet connected**: aanvinken, vooral na het herstellen van een snapshot.
- **Subnet overlapt met een VPN op de host**: kies een ander subnet.
- **Virtual Network Editor: Restore Defaults** zet al je eigen aanpassingen terug; gebruik het alleen als laatste stap.

## Controle achteraf

Ping de gateway, daarna een extern IP-adres en daarna een naam om DNS te testen.

## Waarschuwingen

> [!LET OP] Restore Defaults in de Virtual Network Editor verwijdert eigen netwerken en poortdoorsturing; noteer eerst je instellingen.

> [!VERIFIEER] Servicenamen en schermteksten per versie niet live gecontroleerd.

---
id: vmware-workstation-trage-disk-diagnose
title: VMware Workstation trage schijf in de VM diagnosticeren
category: virtualisatie
subcategory: VMware Workstation
description: Oorzaken van een trage VM-schijf onderzoeken: snapshots, antivirus, hostschijf, geheugentekort, disktype en meten in gast en host.
kind: troubleshooting
platform: VMware Workstation Pro 17.x op Windows en Linux-host
version: Workstation Pro 17.x
difficulty: gemiddeld
tech: [VMware, Workstation, prestaties, PowerShell, bash]
tags: [vmware, workstation, trage disk, prestaties, i/o, snapshot, antivirus, uitzondering, ssd, hdd, thin, vmdk, geheugen, swap, iostat, diskqueue, troubleshooting]
wp: [B1-K2-W2, B1-K1-W3]
related: [vmware-workstation-prestaties-tunen, vmware-workstation-snapshots-werking-valkuilen, vmware-workstation-disktypes-vdiskmanager]
rights: Beheerder op de host voor prestatiecounters
status: unverified
source: VMware Workstation Pro documentatie (Broadcom, hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Het algemene artikel over prestaties behandelt RAM en CPU. Dit artikel gaat alleen over trage schijf-I/O: eerst meten waar de vertraging zit, dan pas ingrijpen.

## Wanneer gebruik je dit?

- De gast reageert traag bij installaties of updates.
- De hostschijf is vol of de schijfactiviteit staat continu op 100 procent.
- De VM draait op een HDD of externe schijf.

## Procedure

1. Meten op de host (Windows):

```powershell safe
Get-Counter '\PhysicalDisk(_Total)\Avg. Disk Queue Length' -SampleInterval 2 -MaxSamples 5
Get-Counter '\PhysicalDisk(_Total)\% Disk Time' -SampleInterval 2 -MaxSamples 5
```

2. Meten in een Linux-gast:

```bash safe
iostat -x 2 5
vmstat 2 5
free -h
```

3. Controleer de VM zelf: lange snapshotketen, dun gealloceerde schijf die nog groeit, schijf op een HDD of op een externe usb-schijf.
4. Controleer de host: vrije schijfruimte, antivirus op de VM-map en een tekort aan RAM waardoor de host swapt.
5. Pas aan: consolideer snapshots, plaats de VM op een SSD, sluit de VM-map uit van real-time scans (volgens je beveiligingsbeleid) en geef de VM minder geheugen als de host swapt.

## Parameters

| Meting | Betekenis |
|---|---|
| Avg. Disk Queue Length | aantal openstaande I/O-verzoeken; hoog = knelpunt |
| `iostat -x` (`await`, `%util`) | wachttijd en bezetting in de gast |
| `vmstat` kolom `wa` | percentage CPU-tijd dat op I/O wacht |

## Voorbeeld

Een VM met 8 snapshots op een HDD gaf vertraging van ongeveer drie keer langzamer lezen. Na consolideren van de snapshots en verplaatsen naar een SSD daalde de wachttijd duidelijk.

## Verwachte uitvoer

Na aanpassing is de queue length op de host lager en toont `iostat` een lagere `await`.

## Veelvoorkomende fouten

- **Gokken zonder meting**: je lost de verkeerde oorzaak op.
- **Antivirus-uitzondering zonder overleg**: dat kan in strijd zijn met het beveiligingsbeleid.
- **Te veel VM's op een schijf**: elke VM concurreert om dezelfde I/O.

## Controle achteraf

Herhaal dezelfde meting onder dezelfde belasting en vergelijk de waarden.

## Waarschuwingen

> [!LET OP] Een antivirus-uitzondering voor de VM-map verlaagt de bescherming op de host; leg de uitzondering vast en beperk hem tot de map zelf.

> [!VERIFIEER] Welke tellers beschikbaar zijn hangt van de Windows-versie af.

---
id: vmware-workstation-lab-ip-plan-subnetten-berekenen
title: IP-plan en subnetten voor een VMware Workstation-lab berekenen
category: virtualisatie
subcategory: VMware Workstation
description: Een IP-plan opstellen voor een lab met meerdere virtuele netwerken en een /26-indeling binnen een /24, met controle van netwerkadres, bereik en broadcast.
kind: reference
platform: VMware Workstation Pro 17.x op Windows en Linux-host
version: Workstation Pro 17.x
difficulty: gemiddeld
tech: [VMware, Workstation, IP-plan, subnetting]
tags: [vmware, workstation, ip-plan, subnet, subnetting, cidr, /24, /26, netwerkadres, broadcast, lab, vmnet, lan segment, domeincontroller, dns, gateway]
wp: [B1-K1-W3, B1-K2-W1]
related: [vmware-workstation-dhcp-bereik-subnet-aanpassen, vmware-workstation-host-only-lan-segment-isolatie, ad-lab-studenten-opzetten]
rights: Geen
status: unverified
source: IP-subnetting (algemene uitleg) | https://www.rfc-editor.org/rfc/rfc4632 | general | CIDR, RFC 4632
---

## Doel

Een goed IP-plan voorkomt conflicten tussen virtuele netwerken, het host-LAN en het VPN. Dit artikel geeft een rekenvoorbeeld dat je kunt aanpassen aan je eigen lab.

## Wanneer gebruik je dit?

- Je bouwt een lab met een domeincontroller, meerdere servers en een client.
- Je moet bepalen welk subnet bij welk virtueel netwerk hoort.

## Uitgangspunten

Gebruik privé-adresbereiken (RFC 1918), kies subnetten die niet overlappen met het host-LAN of het VPN, en geef servers vaste adressen.

| Netwerk | Type | Subnet | Gebruik |
|---|---|---|---|
| vmnet8 | NAT | 192.168.50.0/24 | internettoegang voor VM's |
| vmnet2 | Host-only | 10.10.10.0/24 | beheer vanaf de host |
| LAN Segment `lab-intern` | isolatie | 10.10.20.0/24 | alleen VM's onderling |

## Rekenvoorbeeld: een /24 opdelen in vier /26-netwerken

Een /26 heeft masker 255.255.255.192, dus blokken van 64 adressen (62 bruikbaar).

| Subnet | Netwerkadres | Bruikbaar bereik | Broadcast |
|---|---|---|---|
| Servers | 10.10.20.0/26 | 10.10.20.1 - 10.10.20.62 | 10.10.20.63 |
| Clients | 10.10.20.64/26 | 10.10.20.65 - 10.10.20.126 | 10.10.20.127 |
| Beheer | 10.10.20.128/26 | 10.10.20.129 - 10.10.20.190 | 10.10.20.191 |
| Reserve | 10.10.20.192/26 | 10.10.20.193 - 10.10.20.254 | 10.10.20.255 |

Het aantal bruikbare adressen is 2^6 - 2 = 62. Zorg dat een router of routerende VM tussen de subnetten bestaat, anders praten ze niet met elkaar.

## Voorbeeld toewijzing

| VM | Adres | Rol |
|---|---|---|
| dc01 | 10.10.20.10/26 | domeincontroller en DNS |
| srv01 | 10.10.20.20/26 | lid-server |
| client01 | 10.10.20.70/26 | werkstation (in het client-subnet) |
| rtr01 | 10.10.20.1 en 10.10.20.65 | router tussen subnetten |

Controle met PowerShell op een host:

```powershell safe
Get-NetIPConfiguration
Test-Connection 10.10.20.10 -Count 2
```

## Veelvoorkomende fouten

- **Overlappende subnetten** met het host-LAN of VPN: routering werkt niet.
- **Verkeerd masker**: een /26-VM met 255.255.255.0 ziet buren die niet bestaan.
- **Adressen buiten het blok**: .64 is een netwerkadres, .63 en .127 zijn broadcast.
- **Geen DNS-instelling**: wijs clients naar de DNS van de domeincontroller.

## Controle achteraf

Elke VM pingt zijn gateway en de domeincontroller; namen worden via DNS opgelost.

## Waarschuwingen

> [!LET OP] Of de Virtual Network Editor van Workstation andere maskers dan /24 toestaat voor vmnet-netwerken is niet gecontroleerd; de /26-indeling werkt zeker op een LAN Segment waarvan je de adressering zelf instelt.

> [!VERIFIEER] Dit is een rekenvoorbeeld; kies bereiken die passen bij je eigen netwerk.

---
id: vmware-workstation-vs-hyperv-virtualbox
title: VMware Workstation, Hyper-V en VirtualBox vergeleken voor desktopvirtualisatie
category: virtualisatie
subcategory: VMware Workstation
description: Een neutrale vergelijking van VMware Workstation, Hyper-V en VirtualBox op een Windows- of Linux-pc voor labs en ontwikkeling, met aandachtspunten per keuze.
kind: reference
platform: VMware Workstation Pro 17.x, Hyper-V op Windows 10/11 Pro, VirtualBox 7.x
version: Algemeen overzicht; details per versie controleren
difficulty: beginner
tech: [VMware, Workstation, Hyper-V, VirtualBox]
tags: [vmware, workstation, hyper-v, virtualbox, vergelijking, hypervisor, type 1, type 2, desktopvirtualisatie, lab, windows, linux, fusion, keuze]
wp: [B1-K2-W1, B1-K1-W3]
related: [vmware-workstation-hyperv-conflict-oplossen, hyperv-checkpoints, virtualbox-vboxmanage-basis]
rights: Geen
status: unverified
source: Productdocumentatie van VMware, Microsoft en Oracle (hoofd-URL VMware, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Kiezen tussen drie veelgebruikte hypervisors voor een lokaal lab. Er is geen algemeen beste keuze; het hangt af van je host, je doel en je licentiesituatie.

## Wanneer gebruik je dit?

- Je start een nieuw lab en kiest een tool.
- Je ondervindt problemen doordat Hyper-V en Workstation op dezelfde pc staan.

## Vergelijking

| Eigenschap | VMware Workstation | Hyper-V | VirtualBox |
|---|---|---|---|
| Hosts | Windows en Linux (macOS: Fusion) | Windows (Pro, Enterprise, Server) | Windows, Linux, macOS |
| Type | draait als programma op het OS | ingebouwd in Windows; host draait zelf op de hypervisor | draait als programma op het OS |
| Beheer | grafisch, `vmrun`, `vmrest` | Hyper-V Manager, PowerShell | grafisch, `VBoxManage` |
| Netwerken | Virtual Network Editor, NAT, Bridged, Host-only, LAN Segment | virtuele switches: External, Internal, Private | NAT, NAT-netwerk, Bridged, Host-only, intern |
| Snapshots | snapshots met keten | checkpoints | snapshots |
| Prijs/licentie | afhankelijk van de actuele voorwaarden | in Windows inbegrepen | open source basis; extensiepakket heeft eigen licentie |

## Aandachtspunten

- Hyper-V en Workstation delen niet probleemloos dezelfde virtualisatiefuncties. Moderne Workstation-versies kunnen naast Hyper-V draaien via de Windows Hypervisor Platform, met merkbaar lagere prestaties en niet alle functies; zie het conflictartikel.
- Voor Windows Server-ervaring in een Windows-omgeving is Hyper-V vaak de natuurlijke keuze; voor kruisplatformlabs en geavanceerde netwerkbouw is Workstation handig.
- Voor een gratis of open oplossing komt VirtualBox in aanmerking; let op de licentie van het extensiepakket.

## Voorbeeld

Een student met een Windows 11 Pro-laptop wil een AD-lab met drie VM's en geïsoleerde netwerken. Hyper-V is al aanwezig en vereist geen extra installatie. Wil dezelfde student ook Linux-gasten delen met een Linux-desktop, dan is een tool die op beide hosts draait praktisch.

## Verwachte uitvoer

Een onderbouwde keuze die past bij host, budget en doel.

## Veelvoorkomende fouten

- **Twee hypervisors tegelijk zonder planning**: trage prestaties of meldingen als "VT-x is disabled".
- **Alleen op prijs kiezen**: let ook op beheerfuncties en netwerkopties.
- **Verouderde informatie gebruiken**: licenties en functies wijzigen; controleer ze bij de leverancier.

## Controle achteraf

Maak een kleine proef-VM in de gekozen tool en test netwerk, snapshot en export voordat je het hele lab bouwt.

## Waarschuwingen

> [!LET OP] Licentievoorwaarden van VMware-producten zijn na de overname door Broadcom meermaals gewijzigd. Controleer de actuele voorwaarden zelf.

> [!VERIFIEER] De prestatieverschillen en functies zijn niet gemeten en niet live gecontroleerd.

---
id: vmware-workstation-pro-player-licentie-opmerking
title: VMware Workstation Pro en Player: functies en licentie neutraal bekeken
category: virtualisatie
subcategory: VMware Workstation
description: Wat je bij Workstation Pro en Workstation Player moet controleren qua functies en licentievoorwaarden, en hoe je dat vastlegt voor een school of bedrijf.
kind: concept
platform: VMware Workstation Pro/Player 17.x
version: Workstation 17.x; voorwaarden wijzigen en moeten bij de leverancier worden gecontroleerd
difficulty: beginner
tech: [VMware, Workstation, licentie]
tags: [vmware, workstation, workstation pro, workstation player, player, licentie, license, broadcom, commercieel, persoonlijk, gebruik, fusion, voorwaarden, onderwijs]
wp: [B1-K2-W1, B1-K1-W3]
related: [vmware-workstation-pro-installeren-systeemeisen, vmware-workstation-vs-hyperv-virtualbox]
rights: Geen
status: unverified
source: VMware Workstation Pro documentatie (Broadcom, hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Dit artikel geeft geen juridisch advies. Het helpt bij het vaststellen welke versie van Workstation je gebruikt en waar je de actuele voorwaarden controleert, omdat de licentie- en productnamen de afgelopen jaren zijn veranderd.

## Wanneer gebruik je dit?

- Een school of bedrijf kiest een tool voor een lab.
- Je weet niet of een bestaande installatie aan de voorwaarden voldoet.

## Procedure

1. Controleer in Workstation, Help, About, welke productnaam en versie draait.
2. Controleer bij de leverancier de actuele licentievoorwaarden en het downloadkanaal voor jouw gebruiksvorm (persoonlijk, onderwijs, commercieel).
3. Leg de uitkomst vast: versie, voorwaardenversie, datum en degene die controleerde.
4. Controleer welke functies je nodig hebt (snapshots, clones, Virtual Network Editor, `vmrun`, vmrest). Werk niet met onbevestigde aannames over Player of Pro.

## Parameters

| Vraag | Antwoord vind je bij |
|---|---|
| Welke versie draait? | Help, About |
| Welke voorwaarden gelden nu? | de voorwaarden van de leverancier |
| Welke functies heeft mijn editie? | de actuele productdocumentatie |

## Voorbeeld

Een opleiding gebruikt Workstation in een computerlokaal. De beheerder legt in het lab-register vast: versie 17.x, datum van controle, de bron van de voorwaarden en de naam van de verantwoordelijke, zodat dit bij een audit snel te tonen is.

## Verwachte uitvoer

Een korte notitie waarin versie, voorwaarden en datum staan.

## Veelvoorkomende fouten

- **Oude informatie van een forum overnemen**: de situatie is meerdere malen gewijzigd.
- **Aannemen dat Player en Pro dezelfde functies hebben**: controleer dat per versie.
- **Geen vastlegging**: bij vragen is niet meer terug te vinden wat gold.

## Controle achteraf

Het register is bijgewerkt en de gebruikers weten welke versie is goedgekeurd.

## Waarschuwingen

> [!LET OP] Dit artikel doet geen uitspraak over wat wel of niet is toegestaan. Raadpleeg de actuele voorwaarden of de leverancier.

> [!VERIFIEER] Productstructuur en licenties zijn niet live gecontroleerd.

---
id: vmware-workstation-iso-mounten-opstarten
title: ISO mounten en vanaf ISO opstarten in VMware Workstation
category: virtualisatie
subcategory: VMware Workstation
description: Een ISO als virtueel dvd-station koppelen, de VM vanaf de ISO laten opstarten, de firmware bereiken en de ISO daarna ontkoppelen.
kind: procedure
platform: VMware Workstation Pro 17.x
version: Workstation Pro 17.x
difficulty: beginner
tech: [VMware, Workstation, ISO, vmx]
tags: [vmware, workstation, iso, cd/dvd, dvd-station, boot, opstarten, firmware, bios, uefi, power on to firmware, bootvolgorde, bios.bootdelay, installatie, ontkoppelen]
wp: [B1-K2-W1, B1-K1-W3]
related: [vmware-workstation-nieuwe-vm-wizard-easy-install, vmware-workstation-vmx-opties-referentie, vmware-workstation-ubuntu-server-gast]
rights: Geen
status: unverified
source: VMware Workstation Pro documentatie (Broadcom, hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Een ISO-bestand werkt in Workstation als een inleg-dvd. Je gebruikt het voor installaties, reparaties of live-omgevingen.

## Wanneer gebruik je dit?

- Je installeert een besturingssysteem handmatig.
- Je start een herstel- of live-ISO.
- De VM start niet van de ISO omdat de bootvolgorde anders is.

## Procedure

1. Open VM Settings, Hardware, CD/DVD.
2. Kies Use ISO image file en selecteer het bestand.
3. Zet Connected en Connect at power on aan.
4. Start de VM. Wil je de firmware openen (om de bootvolgorde te wijzigen), kies dan VM, Power, Power On to Firmware.
5. Ontkoppel de ISO na de installatie: zet Connected uit of kies Use physical drive.

Een korte vertraging bij het starten kan helpen om een toets te halen. In het vmx-bestand (VM uitgeschakeld):

```ini change
bios.bootDelay = "5000"
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| Connect at power on | ISO is bij het opstarten aanwezig |
| Power On to Firmware | opent de BIOS/UEFI-instellingen |
| `bios.bootDelay` | wachttijd in milliseconden voor de firmware-prompt |

## Voorbeeld

Je installeert Ubuntu Server vanaf `ubuntu-24.04-live-server-amd64.iso` in `D:\ISO\`. Na de installatie ontkoppel je de ISO, anders start de VM weer in het installatieprogramma.

## Verwachte uitvoer

De VM start in het installatieprogramma van de ISO. Na ontkoppelen start hij van de schijf.

## Veelvoorkomende fouten

- **ISO niet connected**: het dvd-station is leeg; vink Connected aan.
- **Verkeerde bootvolgorde**: open de firmware en zet het dvd-station voorop.
- **UEFI met niet-UEFI ISO**: sommige oude ISO's starten niet in UEFI; schakel naar BIOS.
- **Schijf lijkt leeg bij installatie**: een nieuwe virtuele schijf moet worden gepartitioneerd tijdens de installatie.

## Controle achteraf

De VM start van de schijf zonder ISO en het besturingssysteem werkt.

## Waarschuwingen

> [!LET OP] Verwijder het ISO-bestand niet terwijl de VM het gebruikt; ontkoppel het eerst.

> [!VERIFIEER] Menunamen en de optie bios.bootDelay per versie niet live gecontroleerd.

---
id: vmware-workstation-gast-schijf-uitbreiden-partitie
title: Na het vergroten van een VM-schijf de partitie in de gast uitbreiden
category: virtualisatie
subcategory: VMware Workstation
description: Na het uitbreiden van de virtuele schijf in Workstation de partitie en het bestandssysteem in een Linux- of Windows-gast laten meegroeien.
kind: procedure
platform: VMware Workstation Pro 17.x met Ubuntu Server 22.04/24.04 (LVM) en Windows 10/11/Server als gast
version: Workstation Pro 17.x
difficulty: gemiddeld
tech: [VMware, Workstation, Linux, LVM, Windows, PowerShell]
tags: [vmware, workstation, schijf uitbreiden, expand, vergroten, partitie, growpart, lvextend, resize2fs, lvm, resize-partition, disk management, vmdk, gast, bestandssysteem]
wp: [B1-K2-W1, B1-K2-W2]
related: [vmware-workstation-disktypes-vdiskmanager, vmware-vmdisk-vdiskmanager, vmware-workstation-snapshots-werking-valkuilen]
rights: sudo of beheerder in de gast
status: unverified
source: VMware Workstation Pro documentatie (Broadcom, hoofd-URL, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Het vergroten van de virtuele schijf (op de host) maakt de partitie in de gast niet automatisch groter. Dit artikel beschrijft de tweede stap, binnen de gast. De eerste stap staat in de artikelen over vdiskmanager.

## Wanneer gebruik je dit?

- De gast heeft weinig vrije ruimte over en je hebt de virtuele schijf vergroot.
- `lsblk` toont een grotere schijf dan de partitie of het volume.

## Procedure

Voorwaarden: de VM is uitgeschakeld tijdens het uitbreiden van de schijf, er zijn geen snapshots, en je hebt een back-up.

Linux-gast met LVM (Ubuntu Server standaardindeling):

```bash safe
lsblk
df -h /
sudo vgs
sudo lvs
```

```bash change admin
sudo apt install cloud-guest-utils
sudo growpart /dev/sda 3
sudo pvresize /dev/sda3
sudo lvextend -r -l +100%FREE /dev/ubuntu-vg/ubuntu-lv
```

Windows-gast:

```powershell change admin
$max = (Get-PartitionSupportedSize -DriveLetter C).SizeMax
Resize-Partition -DriveLetter C -Size $max
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `growpart /dev/sda 3` | vergroot partitie 3 tot het einde van de schijf |
| `pvresize` | laat het LVM-fysieke volume de nieuwe ruimte zien |
| `lvextend -r -l +100%FREE` | vergroot het logische volume en het bestandssysteem (`-r`) |
| `Resize-Partition` | vergroot een Windows-partitie |

## Voorbeeld

Een Ubuntu Server-VM heeft een schijf van 25 GB die op de host is vergroot naar 40 GB. Na `growpart`, `pvresize` en `lvextend -r` toont `df -h /` ongeveer 38 GB beschikbaar (afhankelijk van de indeling).

## Verwachte uitvoer

```text output
Filesystem                         Size  Used Avail Use% Mounted on
/dev/mapper/ubuntu--vg-ubuntu--lv   38G  8.1G   28G  23% /
```

## Veelvoorkomende fouten

- **Partitienummer of apparaatnaam klopt niet**: controleer eerst `lsblk`; de naam kan `nvme0n1p3` of een andere zijn.
- **Volumegroep of LV heet anders**: lees de namen af uit `vgs` en `lvs`.
- **Schijf niet uitbreidbaar met snapshots**: verwijder of consolideer ze eerst.
- **Recovery-partitie op Windows staat achter C:**: dan kan C: niet doorgroeien zonder die partitie te verplaatsen.

## Controle achteraf

`df -h` of Schijfbeheer toont de nieuwe grootte en het bestandssysteem is zonder fouten gemount.

## Waarschuwingen

> [!WAARSCHUWING] Partitiewijzigingen kunnen bij een fout of stroomuitval data verliezen. Maak eerst een kopie van de hele VM-map.

> [!VERIFIEER] Apparaat- en volumenamen komen uit de standaardindeling van Ubuntu Server en verschillen per installatie.
