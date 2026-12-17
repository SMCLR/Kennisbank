---
id: virtualisatie-vsan-2-node-witness
title: vSAN 2-node-cluster met witness-appliance: opbouw en eisen
category: virtualisatie
subcategory: vmware vsphere
description: Beschrijft de architectuur van een klein vSAN-cluster voor filialen en kleine locaties.
kind: concept
platform: VMware vSphere, vSAN
difficulty: gevorderd
tech: [VMware vSAN, ESXi, vCenter]
tags: [vsan, 2-node, witness, witness appliance, filiaal, robo, esxcli, stretched]
wp: [B1-K2-W1, P2-K1-W1]
status: general
source: Broadcom vSAN-documentatie | https://www.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Een vSAN 2-node-cluster biedt gedeelde, redundante opslag met slechts twee ESXi-hosts. Het is bedoeld voor filialen en kleine serverruimtes waar een cluster van drie of meer hosts te duur is. Dit artikel legt uit hoe de onderdelen samenwerken en waar je op moet letten.

## Opbouw

| Onderdeel | Rol |
| --- | --- |
| Twee datahosts | Bevatten de schijven en draaien de VM's |
| Witness-appliance | Virtuele ESXi-host (OVA) die alleen metadata en een stem bewaart |
| vCenter | Beheert het cluster; staat bij voorkeur niet op de 2-node-opslag zelf |

De witness bewaart geen VM-data. Hij levert de derde stem, zodat het cluster bij uitval van één datahost of bij een netwerksplitsing weet welke kant door mag draaien. Zet de witness nooit op hetzelfde 2-node-cluster dat hij beschermt; plaats hem op een andere host, bijvoorbeeld op het hoofdkantoor.

## Netwerk

- De twee datahosts gebruiken een vSAN-netwerk met snelle koppeling (10 GbE is gebruikelijk; een directe kabel tussen de hosts is toegestaan).
- Verkeer naar de witness loopt via een apart VMkernel-adapter met verkeerstype witness, zodat het niet over de directe koppeling gaat.
- Controleer de eisen aan latentie en bandbreedte naar de witness in de documentatie van jouw vSAN-versie.

## Commando's

Op een datahost koppel je het witness-verkeer aan een VMkernel-adapter en controleer je de status:

```bash change admin
esxcli vsan network ip add -i vmk1 -T=witness
```

```bash safe
esxcli vsan network list
esxcli vsan cluster get
```

## Beperkingen

- Met twee datahosts kan een VM alleen gespiegeld worden (RAID-1); erasure coding (RAID-5/6) is niet beschikbaar.
- Valt één datahost uit, dan is er geen redundantie meer tot de host terug is. Plan onderhoud daarom bewust.

## Controle achteraf

- In vCenter onder Cluster, Monitor, vSAN, Skyline Health staan alle tests op groen.
- `esxcli vsan cluster get` toont beide datahosts en de witness als lid van het cluster.
- Een test-VM blijft bereikbaar als je één datahost in onderhoudsmodus zet, en de objecten herstellen na terugkeer.
---
id: virtualisatie-hyperv-rol-installeren-server-client
title: Hyper-V-rol installeren op Windows Server en inschakelen op Windows 11
category: virtualisatie
subcategory: hyper-v
description: Stappenplan met systeemeisen, GUI- en PowerShell-installatie en controle achteraf.
kind: procedure
platform: Windows Server, Windows 11 Pro/Enterprise
difficulty: beginner
tech: [Hyper-V, PowerShell, DISM]
tags: [hyper-v, installeren, windows server, windows 11, install-windowsfeature, slat, virtualisatie]
wp: [B1-K2-W1, B1-K1-W2]
status: general
source: Microsoft Learn - Hyper-V | https://learn.microsoft.com/en-us/virtualization/hyper-v-on-windows/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Hyper-V is de ingebouwde hypervisor van Windows. Op Windows Server installeer je het als serverrol, op Windows 11 schakel je het in als optionele functie. Na installatie draait het besturingssysteem zelf als bovenliggende partitie naast de virtuele machines.

## Voorwaarden

| Eis | Toelichting |
| --- | --- |
| Editie | Windows 11 Pro, Enterprise of Education; Home bevat Hyper-V niet |
| Processor | 64-bit met SLAT (Intel EPT of AMD RVI) |
| Firmware | Hardwarevirtualisatie (Intel VT-x of AMD-V) staat aan in het BIOS/UEFI |
| Geheugen | Genoeg RAM voor host en VM's; 4 GB is een praktisch minimum |

Controleer dit met:

```powershell safe
systeminfo | Select-String "Hyper-V"
```

## Installatie op Windows Server

Via de GUI: Serverbeheer, Beheren, Rollen en onderdelen toevoegen, vink Hyper-V aan en voeg de beheertools toe. Via PowerShell:

```powershell change admin
Install-WindowsFeature -Name Hyper-V -IncludeManagementTools -Restart
```

## Inschakelen op Windows 11

Open een PowerShell-venster als beheerder:

```powershell change admin
Enable-WindowsOptionalFeature -Online -FeatureName Microsoft-Hyper-V -All
```

Alternatief met DISM:

```text
DISM /Online /Enable-Feature /All /FeatureName:Microsoft-Hyper-V
```

Herstart de computer wanneer daarom gevraagd wordt. De herstart is nodig omdat de hypervisor tijdens het opstarten onder het besturingssysteem wordt geladen.

## Controle achteraf

```powershell safe
Get-WindowsFeature Hyper-V
Get-WindowsOptionalFeature -Online -FeatureName Microsoft-Hyper-V-All
Get-VMHost
```

- Op Windows Server toont `Get-WindowsFeature` de status Installed.
- Op Windows 11 toont de optionele functie de status Enabled.
- `Get-VMHost` geeft de standaardmappen voor VM's en virtuele schijven; pas die zo nodig aan met `Set-VMHost`.
- Hyper-V-beheer opent en je kunt een nieuwe VM aanmaken.
---
id: virtualisatie-hyperv-vm-bestanden-vmcx-vmrs-vmgs
title: Hyper-V VM-bestanden: .vmcx, .vmrs, .vmgs, .vhdx en .avhdx
category: virtualisatie
subcategory: hyper-v
description: Legt uit welke bestanden een Hyper-V-VM vormen en wat elk bestand bevat.
kind: reference
platform: Windows Server, Windows 11 Hyper-V
difficulty: gemiddeld
tech: [Hyper-V, VHDX, PowerShell]
tags: [vmcx, vmrs, vmgs, vhdx, avhdx, checkpoint, vm-bestanden, configuratie]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Microsoft Learn - Hyper-V | https://learn.microsoft.com/en-us/virtualization/hyper-v-on-windows/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Een Hyper-V-VM bestaat uit meerdere losse bestanden. Wie weet wat elk bestand doet, kan sneller back-ups plannen, opslagruimte inschatten en problemen na een mislukt checkpoint begrijpen.

## Overzicht

| Extensie | Inhoud |
| --- | --- |
| `.vmcx` | Configuratie van de VM (hardware, instellingen) in binair formaat |
| `.vmrs` | Runtime-status: geheugeninhoud van een opgeslagen of gepauzeerde VM |
| `.vmgs` | Gaststatus: UEFI-variabelen en beveiligingsstatus zoals vTPM-gegevens |
| `.vhdx` | Virtuele harde schijf |
| `.avhdx` | Differencing-schijf die bij een checkpoint ontstaat |

Oudere versies (voor Windows Server 2016) gebruikten `.xml` voor de configuratie en `.bin` en `.vsv` voor geheugen en apparaatstatus.

## Locatie en namen

Configuratiebestanden staan in de submap `Virtual Machines`, genoemd naar de GUID van de VM. Schijven staan standaard in `Virtual Hard Disks`. Checkpoints hebben een eigen locatie.

```powershell safe
Get-VM -Name "SRV01" | Select-Object Name, Path, ConfigurationLocation, SnapshotFileLocation
Get-VMHardDiskDrive -VMName "SRV01" | Select-Object Path
Get-VHD -Path "D:\VMs\SRV01\Virtual Hard Disks\SRV01.vhdx" | Select-Object VhdType, FileSize, Size
```

## Gedrag rond checkpoints

Bij een checkpoint blijft de oorspronkelijke `.vhdx` ongewijzigd en schrijft de VM verder naar een `.avhdx`. Een standaardcheckpoint bewaart ook een `.vmrs` met de geheugenstatus. Een productiecheckpoint doet dat niet. Zie de schijfketen met:

```powershell safe
Get-VM -Name "SRV01" | Get-VMSnapshot
Get-VHD -Path "D:\VMs\SRV01\Virtual Hard Disks\SRV01_<guid>.avhdx" | Select-Object ParentPath
```

> [!WAARSCHUWING] Hernoem of verplaats geen `.avhdx`- of `.vhdx`-bestanden met Verkenner terwijl de VM bestaat. De keten verwijst naar vaste paden en kan zo breken. Gebruik `Move-VMStorage` of exporteer de VM.

## Controle achteraf

- `Get-VM` toont de paden die bij de bestanden op schijf horen.
- Elk `.avhdx`-bestand heeft een geldige `ParentPath`.
- Na het verwijderen van checkpoints zijn de `.avhdx`-bestanden samengevoegd en verdwenen.
---
id: virtualisatie-hyperv-automatische-start-stop-acties
title: Hyper-V automatische start- en stopacties per VM instellen
category: virtualisatie
subcategory: hyper-v
description: Beschrijft wat een VM doet bij het opstarten en afsluiten van de host en hoe je dat instelt.
kind: command
platform: Windows Server, Windows 11 Hyper-V
difficulty: gemiddeld
tech: [Hyper-V, PowerShell]
tags: [automaticstartaction, automaticstopaction, set-vm, hostherstart, integratieservices, opstartvolgorde]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Microsoft Learn - Hyper-V module (Set-VM) | https://learn.microsoft.com/en-us/powershell/module/hyper-v/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Elke Hyper-V-VM heeft instellingen die bepalen wat er gebeurt als de host opstart of afsluit. Staan die verkeerd, dan blijft een server na een herstart uit of verliest een VM bij een afsluiting de gegevens in het geheugen. Dit artikel laat de drie keuzes per kant zien.

## Opties

| Instelling | Waarde | Gevolg |
| --- | --- | --- |
| `AutomaticStartAction` | `Nothing` | VM blijft uit na het starten van de host |
| | `StartIfRunning` | VM start alleen als hij bij het afsluiten draaide |
| | `Start` | VM start altijd |
| `AutomaticStartDelay` | seconden | Wachttijd voor het starten; spreidt de belasting |
| `AutomaticStopAction` | `Save` | Geheugen gaat naar schijf, VM hervat later |
| | `TurnOff` | Harde uitschakeling, als stekker eruit trekken |
| | `ShutDown` | Nette afsluiting via de integratieservices van de gast |

`ShutDown` werkt alleen als de integratieservices in de gast actief zijn. Zonder die services kan de gast niet netjes worden afgesloten.

## Commando's

Huidige instellingen bekijken:

```powershell safe
Get-VM | Select-Object Name, AutomaticStartAction, AutomaticStartDelay, AutomaticStopAction
```

Een databaseserver die altijd start, na twee minuten, en netjes afsluit:

```powershell change admin
Set-VM -Name "SQL01" -AutomaticStartAction Start -AutomaticStartDelay 120 -AutomaticStopAction ShutDown
```

Een testmachine die niet vanzelf start:

```powershell change admin
Set-VM -Name "TEST01" -AutomaticStartAction Nothing -AutomaticStopAction Save
```

## Praktische keuzes

- Geef de domeincontroller een kortere vertraging dan de servers die van hem afhankelijk zijn.
- Kies `Save` alleen als er genoeg schijfruimte is voor het geheugen van de VM.
- Bij een cluster beheert Failover Clustering de start van VM's; de instellingen gelden dan nauwelijks.

## Controle achteraf

- `Get-VM` toont de nieuwe waarden.
- Herstart de host in een onderhoudsvenster en kijk of de VM's in de bedoelde volgorde en na de ingestelde vertraging starten.
- Controleer in de gast dat een nette afsluiting zonder foutmelding over een onverwachte shutdown verloopt.
---
id: virtualisatie-hyperv-paused-critical-schijf-vol
title: Hyper-V VM in Paused-Critical: volle schijf of verloren opslag oplossen
category: virtualisatie
subcategory: hyper-v
description: Diagnosepad voor een gepauzeerde VM door ruimtegebrek of storageproblemen.
kind: troubleshooting
platform: Windows Server Hyper-V
difficulty: gemiddeld
tech: [Hyper-V, PowerShell, Event Viewer]
tags: [paused-critical, schijf vol, vhdx, dynamische schijf, opslag, resume-vm, csv]
wp: [B1-K3-W1, B1-K3-W2]
status: general
source: Microsoft Learn - Hyper-V | https://learn.microsoft.com/en-us/virtualization/hyper-v-on-windows/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Een VM met de status Paused-Critical is door Hyper-V gepauzeerd omdat de opslag niet meer te beschrijven is. Hyper-V beschermt zo de gegevens van de gast. Dit artikel geeft een diagnosepad voor de twee gangbare oorzaken: te weinig vrije ruimte en verloren opslag.

## Oorzaken

| Oorzaak | Typisch beeld |
| --- | --- |
| Volume vol | Dynamische VHDX of checkpoints groeien tot de schijf op is |
| Opslag onbereikbaar | iSCSI-, SMB- of SAN-verbinding weg, pad verbroken |

## Stappen

1. Bekijk de status en de vrije ruimte.

```powershell safe
Get-VM | Select-Object Name, State, Status
Get-Volume | Select-Object DriveLetter, FileSystemLabel, SizeRemaining, Size
```

2. Zoek de oorzaak in het Hyper-V-logboek.

```powershell safe
Get-WinEvent -LogName "Microsoft-Windows-Hyper-V-VMMS-Admin" -MaxEvents 20 | Select-Object TimeCreated, Id, Message
```

3. Bij een vol volume: maak ruimte vrij. Verplaats een VM of een back-up naar een ander volume met `Move-VMStorage`, of breid het volume uit. Verwijder geen VM-bestanden met de hand.

4. Bij verloren opslag: herstel eerst de verbinding (netwerk, iSCSI-sessie, SMB-share of clusteropslag). Controleer daarna of het volume weer online is.

5. Hervat de VM.

```powershell change admin
Resume-VM -Name "SRV01"
```

> [!WAARSCHUWING] Het verwijderen van een checkpoint met `Remove-VMSnapshot` voegt de schijven samen en heeft zelf tijdelijk extra ruimte nodig. Doe dat pas als er voldoende ruimte is, anders verergert het probleem.

## Voorkomen

- Gebruik vaste schijven of bewaak de vrije ruimte met een melding bij bijvoorbeeld 20 procent.
- Beperk de duur van checkpoints.

## Controle achteraf

- `Get-VM` toont de status Running en `Get-Volume` ruim voldoende vrije ruimte.
- In de gast zijn de applicatielogboeken doorgenomen op fouten en een databaseservice is gecontroleerd.
- De oorzaak is vastgelegd en er staat een melding op de vrije ruimte.
---
id: virtualisatie-scvmm-concept
title: System Center Virtual Machine Manager (SCVMM): concept en toepassing
category: virtualisatie
subcategory: hyper-v
description: Geeft een overzicht van centraal beheer van Hyper-V-hosts, bibliotheken en netwerken met SCVMM.
kind: concept
platform: System Center, Windows Server Hyper-V
difficulty: gevorderd
tech: [SCVMM, Hyper-V, SQL Server, PowerShell]
tags: [scvmm, vmm, system center, bibliotheek, host group, logical network, vm-template]
wp: [B1-K2-W1, P2-K1-W1]
status: general
source: Microsoft Learn - System Center Virtual Machine Manager | https://learn.microsoft.com/en-us/system-center/vmm/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

System Center Virtual Machine Manager (SCVMM, kortweg VMM) is een beheeroplossing voor grotere Hyper-V-omgevingen. Waar Hyper-V-beheer per host werkt, beheer je met SCVMM hosts, clusters, opslag en netwerken vanuit één plek.

## Onderdelen

| Onderdeel | Taak |
| --- | --- |
| VMM-beheerserver | Centrale service die hosts aanstuurt |
| VMM-database | Op SQL Server; bewaart de configuratie |
| VMM-console | Grafische beheerinterface |
| Bibliotheekserver | Delen met ISO's, VHDX-bestanden, sjablonen en scripts |
| Host group | Logische indeling van hosts, bijvoorbeeld per locatie |

## Wat je ermee regelt

- **Sjablonen**: een VM-sjabloon en profielen (hardware, besturingssysteem) leveren herhaalbare uitrol.
- **Netwerken**: logical networks en VM-netwerken beschrijven de infrastructuur eenmalig; hosts krijgen daar hun adapters aan gekoppeld.
- **Opslag**: classificaties en het koppelen van opslagarrays.
- **Clouds**: een private cloud biedt gebruikers een begrensd deel van de capaciteit.
- **Optimalisatie**: Dynamic Optimization verplaatst VM's binnen een cluster om belasting te spreiden.

## Commando's

De module `VirtualMachineManager` biedt cmdlets die met `SC` beginnen:

```powershell safe
Get-SCVMMServer -ComputerName "vmm01"
Get-SCVMHost | Select-Object Name, OverallState
Get-SCVirtualMachine | Select-Object Name, Status, VMHost
Get-SCLibraryShare
```

## Afweging

SCVMM past bij omgevingen met veel hosts, meerdere locaties of een private cloud. Voor een paar hosts is Failover Cluster Manager met Windows Admin Center vaak genoeg. Controleer de ondersteunde versie en de levensduur van jouw productversie op de pagina van Microsoft voordat je het uitrolt.

## Controle achteraf

- In de console staan alle hosts met de status OK.
- `Get-SCLibraryShare` toont de bibliotheekshare en de inhoud is zichtbaar.
- Een testimplementatie vanuit een sjabloon levert een draaiende VM op de verwachte host op.
---
id: virtualisatie-azure-local-stack-hci-concept
title: Azure Local (voorheen Azure Stack HCI): hyperconverged Hyper-V met Azure-beheer
category: virtualisatie
subcategory: hyper-v
description: Legt uit wat Azure Local is en hoe het zich verhoudt tot klassiek Hyper-V.
kind: concept
platform: Azure Local, Windows Server Hyper-V
difficulty: gevorderd
tech: [Azure Local, Hyper-V, Storage Spaces Direct, Azure Arc]
tags: [azure local, azure stack hci, hci, hyperconverged, azure arc, storage spaces direct, cluster]
wp: [B1-K2-W1, P2-K1-W1]
status: general
source: Microsoft Learn - Azure Local | https://learn.microsoft.com/en-us/azure/azure-local/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Azure Local, voorheen Azure Stack HCI, is een hyperconverged oplossing van Microsoft. Je draait Hyper-V-VM's op eigen hardware, terwijl beheer en facturering via Azure lopen. Dit artikel zet het af tegen een klassiek Hyper-V-cluster.

## Vergelijking

| Onderwerp | Klassiek Hyper-V-cluster | Azure Local |
| --- | --- | --- |
| Besturingssysteem | Windows Server | Eigen besturingssysteem voor Azure Local |
| Opslag | SAN of Storage Spaces Direct | Storage Spaces Direct (lokale schijven) |
| Beheer | Failover Cluster Manager, SCVMM | Azure-portal, Windows Admin Center, PowerShell |
| Registratie in Azure | Optioneel | Verplicht, via Azure Arc |
| Licentie | Windows Server-licentie | Abonnement via Azure, vaak per fysieke core |
| Updates | Windows Update op elke node | Gecoördineerde clusterupdates via Azure |

## Kernpunten

- **Hardware**: gebruik door Microsoft gevalideerde systemen; losse samenstelling is niet de bedoeling.
- **Hyperconverged**: rekenkracht en opslag zitten in dezelfde nodes. Meer capaciteit betekent een extra node.
- **Azure Arc**: de cluster is zichtbaar als Azure-resource, met beleid, monitoring en updatebeheer.
- **Verbinding**: het cluster moet regelmatig met Azure kunnen communiceren. De exacte termijn staat in de documentatie.
- **Werklasten**: VM's, en op onderdelen containers en Azure Virtual Desktop.

## Commando's

Het onderliggende cluster beheer je met bekende cmdlets:

```powershell safe
Get-Cluster
Get-ClusterNode
Get-StoragePool -IsPrimordial $false
Get-VirtualDisk | Select-Object FriendlyName, HealthStatus, OperationalStatus
Get-VM -ComputerName (Get-ClusterNode).Name
```

## Wanneer kiezen

Azure Local past bij organisaties die lokaal willen draaien (latentie, regelgeving, filialen) maar Azure-beheer en een vast hardwaremodel willen. Voor een klein, stabiel Hyper-V-landschap zonder Azure is het vaak te veel.

## Controle achteraf

- `Get-ClusterNode` toont alle nodes met de status Up.
- `Get-VirtualDisk` meldt HealthStatus Healthy.
- In de Azure-portal staat het cluster als verbonden resource zonder waarschuwing.
---
id: virtualisatie-proxmox-ve-installeren-repositories
title: Proxmox VE installeren en de juiste pakketrepositories instellen
category: virtualisatie
subcategory: proxmox
description: Stappenplan voor installatie en het kiezen tussen enterprise- en no-subscription-repository.
kind: procedure
platform: Proxmox VE 8 (Debian bookworm)
difficulty: gemiddeld
tech: [Proxmox VE, Debian, apt]
tags: [proxmox, installatie, repository, no-subscription, enterprise, apt, pveversion]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Proxmox VE documentatie | https://pve.proxmox.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Dit artikel beschrijft de installatie van Proxmox VE vanaf de ISO en het instellen van de pakketbronnen. Zonder abonnement geeft `apt update` na installatie een foutmelding, omdat de enterprise-repository standaard is ingeschakeld.

## Installatie

1. Download de ISO van de website van Proxmox en schrijf die naar een USB-stick of koppel hem als virtuele media.
2. Start op en kies Install Proxmox VE (Graphical).
3. Kies de doelschijf en het bestandssysteem (ext4, xfs, ZFS of btrfs). Bij ZFS kies je het RAID-niveau.
4. Stel land, tijdzone en toetsenbord in.
5. Geef een rootwachtwoord en een e-mailadres op.
6. Vul bij het netwerk de beheerinterface, een FQDN-hostnaam, een vast IP-adres, gateway en DNS in.

Na de herstart open je de webinterface op `https://<ip-adres>:8006` en log je in als `root` met het realm Linux PAM.

## Repositories

| Repository | Gebruik |
| --- | --- |
| `pve-enterprise` | Getest, voor productie, vereist een abonnement |
| `pve-no-subscription` | Zonder abonnement, minder uitgebreid getest; geschikt voor lab en test |

Op Proxmox VE 8 schakel je de enterprise-bron uit en voeg je de no-subscription-bron toe. Versie 9 gebruikt Debian trixie en een ander bestandsformaat; volg daar de documentatie van die versie.

```bash change admin
sed -i 's/^deb/#deb/' /etc/apt/sources.list.d/pve-enterprise.list
echo "deb http://download.proxmox.com/debian/pve bookworm pve-no-subscription" > /etc/apt/sources.list.d/pve-no-subscription.list
apt update
apt dist-upgrade
```

Gebruik `apt dist-upgrade` (of `apt full-upgrade`) in plaats van `apt upgrade`, zodat nieuwe afhankelijkheden mee worden geïnstalleerd. Via de webinterface kan dit ook onder Node, Updates, Repositories.

> [!WAARSCHUWING] Gebruik de no-subscription-repository niet blind voor productie. Kies daarvoor de enterprise-repository met abonnement.

## Controle achteraf

```bash safe
pveversion
apt update
hostname --ip-address
```

- `pveversion` toont de geïnstalleerde versie.
- `apt update` verloopt zonder 401-foutmelding.
- `hostname --ip-address` geeft het vaste IP-adres terug, niet 127.0.0.1.
---
id: virtualisatie-proxmox-zfs-storage-replicatie
title: Proxmox VE storage replication met ZFS tussen nodes
category: virtualisatie
subcategory: proxmox
description: Beschrijft periodieke ZFS-replicatie van VM-schijven voor snelle failover.
kind: concept
platform: Proxmox VE, ZFS
difficulty: gevorderd
tech: [Proxmox VE, ZFS, pvesr]
tags: [proxmox, zfs, storage replication, pvesr, failover, ha, snapshot]
wp: [B1-K2-W1, P2-K1-W1]
status: general
source: Proxmox VE documentatie | https://pve.proxmox.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Met storage replication kopieert Proxmox VE de schijven van een VM periodiek naar een andere node. Je krijgt zo een recente kopie zonder gedeelde opslag. Bij uitval van de node start de VM op de andere node, met een beperkt gegevensverlies.

## Werking

- Beide nodes hebben ZFS-opslag met dezelfde naam, bijvoorbeeld `local-zfs`.
- De nodes zitten in hetzelfde cluster.
- Bij elke run maakt Proxmox een ZFS-snapshot en stuurt het verschil naar de doelnode. De eerste run zendt alles, volgende runs alleen wijzigingen.
- Een replicatietaak heeft de vorm `<vmid>-<nummer>`, bijvoorbeeld `100-0`.

Het verlies bij een failover is maximaal de wijziging sinds de laatste geslaagde run. Dit is dus geen synchrone replicatie.

## Commando's

Taak maken: VM 100 elke 15 minuten naar node `pve02`, met een snelheidslimiet van 50 MB/s.

```bash change admin
pvesr create-local-job 100-0 pve02 --schedule "*/15" --rate 50
```

Status bekijken en een run forceren:

```bash safe
pvesr list
pvesr status
```

```bash change admin
pvesr schedule-now 100-0
```

Taak verwijderen:

```bash danger admin
pvesr delete 100-0
```

> [!WAARSCHUWING] Het verwijderen van een taak kan ook de replica op de doelnode opruimen. Controleer eerst of je die kopie nog nodig hebt.

## Combinatie met HA

Zonder gedeelde opslag kan HA een VM herstarten op de doelnode, mits de VM naar die node is gerepliceerd. Voeg de VM toe aan HA met `ha-manager add vm:100`. Houd het interval kort als je weinig gegevensverlies accepteert.

## Beperkingen

- Alleen ZFS-opslag wordt ondersteund.
- Live migratie van een gerepliceerde VM werkt, maar de richting en de snapshots moeten kloppen.

## Controle achteraf

- `pvesr status` toont geen fouten bij de taak en een recente tijd bij LastSync.
- Op de doelnode staat de dataset van de VM, te zien met `zfs list`.
- Een testmigratie of testfailover van een niet-kritieke VM slaagt.
---
id: virtualisatie-proxmox-lxc-pveam-mountpoints
title: LXC-containers in Proxmox aanmaken met pveam-sjablonen en mount points
category: virtualisatie
subcategory: proxmox
description: Laat zien hoe je containersjablonen downloadt, een container maakt en opslag koppelt.
kind: procedure
platform: Proxmox VE
difficulty: gemiddeld
tech: [Proxmox VE, LXC, pveam, pct]
tags: [proxmox, lxc, pveam, pct, sjabloon, mount point, container, bind mount]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Proxmox VE documentatie | https://pve.proxmox.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Een LXC-container deelt de kernel van de host en is daardoor lichter dan een VM. In Proxmox VE download je een sjabloon met `pveam`, maak je de container met `pct` en koppel je extra opslag via mount points.

## Sjablonen ophalen

```bash change admin
pveam update
pveam available --section system
pveam download local <sjabloon>
pveam list local
```

Vervang `<sjabloon>` door de bestandsnaam uit de lijst van `pveam available`. De namen en versies veranderen, dus kopieer ze uit de uitvoer.

## Container maken

```bash change admin
pct create 200 local:vztmpl/<sjabloon> --hostname ct200 --memory 512 --cores 1 --rootfs local-lvm:8 --net0 name=eth0,bridge=vmbr0,ip=dhcp --unprivileged 1 --ssh-public-keys /root/.ssh/id_ed25519.pub
pct start 200
```

Kies bij voorkeur een unprivileged container; dat beperkt de gevolgen van een uitbraak.

## Mount points

| Soort | Voorbeeld | Opmerking |
| --- | --- | --- |
| Volume op opslag | `-mp0 local-lvm:4,mp=/data` | Maakt een nieuw volume van 4 GiB |
| Bind mount | `-mp0 /srv/share,mp=/mnt/share` | Directory van de host; alleen beheerbaar als root@pam |

```bash change admin
pct set 200 -mp0 local-lvm:4,mp=/data
```

Bij een bind mount in een unprivileged container moeten bestandsrechten kloppen met de ID-mapping. Anders kan de container de map niet beschrijven.

> [!WAARSCHUWING] Een bind mount geeft de container toegang tot hostbestanden. Koppel alleen mappen die de container echt nodig heeft.

## Controle achteraf

```bash safe
pct config 200
pct status 200
pct exec 200 -- df -h /data
```

- `pct config` toont `mp0` met het juiste pad.
- `pct status 200` meldt running.
- `df -h` in de container laat `/data` zien met de verwachte grootte.
