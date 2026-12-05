---
id: hyperv-enhanced-session-mode
title: Hyper-V Enhanced Session Mode inschakelen en gebruiken
category: virtualisatie
subcategory: Hyper-V
description: Enhanced Session Mode geeft een VM-console met klembord, bestandsoverdracht, schermresolutie en lokale apparaten via een RDP-verbinding over de host.
kind: procedure
platform: Windows 10/11 Pro, Windows Server
difficulty: beginner
tech: [Hyper-V, PowerShell, RDP]
tags: [enhanced session mode, uitgebreide sessie, hyper-v, vmconnect, klembord, clipboard, copy paste, schermresolutie, resolution, rdp, hvsocket, vmbus, console, kopieren plakken vm]
wp: [B1-K2-W1, B1-K2-W2]
related: [hyperv-vm-aanmaken-powershell, hyperv-integration-services, hyperv-generation-1-vs-2]
rights: Beheerder op de Hyper-V-host; in de gast moet de gebruiker mogen inloggen via Extern bureaublad
status: general
errorcodes: []
source: Microsoft Learn - Hyper-V documentatie (hoofdpagina) | https://learn.microsoft.com/en-us/virtualization/hyper-v-on-windows/ | general | niet live gecontroleerd
---
## Doel

Met Enhanced Session Mode (ESM) verbindt Hyper-V Manager met een VM via een RDP-achtige sessie in plaats van de kale console. Daardoor werken kopiëren en plakken, schaalbare schermresolutie, doorgeven van lokale schijven en printers en geluid.

## Wanneer gebruik je dit?

- Je wilt tekst of bestanden tussen host en VM kopiëren zonder netwerk naar de VM.
- De console is klein of niet schaalbaar.
- Een VM heeft nog geen IP-adres, maar de gast ondersteunt wel Extern bureaublad.

## Voorwaarden

- De gast moet een besturingssysteem zijn dat ESM ondersteunt (Windows-client of -server met Extern bureaublad ingeschakeld; sommige Linux-distributies via xrdp).
- In de gast: Extern bureaublad aan en de gebruiker is lid van de groep Remote Desktop Users (of beheerder).
- Op de host: de ESM-beleidsinstelling staat aan. Op Windows 10/11 is dit meestal standaard aan; op Windows Server staat het meestal uit.

## Commando's

Huidige hostinstelling lezen.

```powershell safe
Get-VMHost | Select-Object Name, EnableEnhancedSessionMode
```

Enhanced Session Mode op de host inschakelen.

```powershell change admin
Set-VMHost -EnableEnhancedSessionMode $true
```

Transporttype van een VM bekijken en eventueel wijzigen (VM moet uit staan).

```powershell safe
Get-VM -Name "LAB-CLIENT01" | Select-Object Name, EnhancedSessionTransportType
```

```powershell change admin
Set-VM -VMName "LAB-CLIENT01" -EnhancedSessionTransportType HvSocket
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `Set-VMHost -EnableEnhancedSessionMode` | Zet ESM aan of uit voor alle VM's op de host |
| `-EnhancedSessionTransportType` | `VMBus` of `HvSocket`; bepaalt hoe de RDP-sessie naar de VM loopt |

## Voorbeeld

1. Zet ESM aan met `Set-VMHost`.
2. Open Hyper-V Manager en dubbelklik op de VM.
3. Kies in het dialoogvenster de schermresolutie en eventueel "Lokale bronnen" (klembord, schijven).
4. Meld je in de gast aan met een gebruiker die Extern bureaublad mag gebruiken.

> [!INFO] Het exacte gedrag van `HvSocket` versus `VMBus` hangt af van de Windows-versie en generatie van de VM. Controleer dit op je eigen host.

## Verwachte uitvoer

```text output
Name        EnableEnhancedSessionMode
----        -------------------------
HV-HOST01                        True
```

## Veelvoorkomende fouten

- **De optie "Uitgebreide sessie" ontbreekt in het menu Beeld.** ESM staat niet aan op de host, of de VM is nog niet volledig opgestart.
- **Verbinding wordt geweigerd bij het inloggen.** Extern bureaublad is in de gast niet ingeschakeld of de gebruiker staat niet in Remote Desktop Users.
- **Het klembord werkt niet.** Controleer of "Klembord" is aangevinkt bij Lokale bronnen en of de Integration Services draaien.
- **Alleen basissessie bij Linux.** De gast heeft geen RDP-server (xrdp) geïnstalleerd.

## Controle achteraf

1. Open de VM: de titelbalk toont dat de sessie een uitgebreide sessie is en schalen werkt.
2. Kopieer een stuk tekst van host naar gast.
3. `Get-VMHost` geeft `True`.

## Waarschuwingen

> [!LET OP] ESM werkt via RDP-authenticatie. Een VM zonder ingeschakeld Extern bureaublad of zonder gebruikersaccount valt terug op de gewone console.
---
id: hyperv-differencing-disks
title: Hyper-V differencing disks (verschilschijven) maken en samenvoegen
category: virtualisatie
subcategory: Hyper-V
description: Een differencing VHDX bewaart alleen wijzigingen ten opzichte van een parent-schijf; zo maak je snel meerdere testmachines van één basisimage.
kind: procedure
platform: Windows Server, Windows 10/11 Pro
difficulty: gevorderd
tech: [Hyper-V, VHDX, PowerShell]
tags: [differencing disk, differencing vhdx, verschilschijf, parent disk, child disk, new-vhd, merge-vhd, set-vhd, parentpath, basisimage, golden image, avhdx, vhdx keten]
wp: [B1-K2-W1, B1-K2-W2]
related: [hyperv-vhdx-beheer-powershell, hyperv-checkpoints, vm-template-sysprep-cloud-init]
rights: Beheerder op de Hyper-V-host
status: general
errorcodes: []
source: Microsoft Learn - Hyper-V module (New-VHD, Merge-VHD) | https://learn.microsoft.com/en-us/powershell/module/hyper-v/ | general | niet live gecontroleerd
---
## Doel

Een differencing disk is een VHDX die verwijst naar een parent-VHDX. Leesverzoeken die de child niet zelf heeft, komen uit de parent; alle schrijfacties komen in de child. Je bespaart schijfruimte en maakt snel varianten van één basisinstallatie.

## Wanneer gebruik je dit?

- Meerdere labmachines die op dezelfde gegeneraliseerde Windows-installatie (sysprep) zijn gebaseerd.
- Een korte test waarbij je de child later kunt weggooien.

> [!WAARSCHUWING] Wijzig de parent nooit nadat er een child aan hangt. Daarmee raakt de keten beschadigd en zijn alle childs onbruikbaar. Zet de parent op alleen-lezen.

## Commando's

Parent op alleen-lezen zetten (bestandsattribuut).

```powershell change
Set-ItemProperty -Path "D:\Hyper-V\Base\win11-base.vhdx" -Name IsReadOnly -Value $true
```

Child aanmaken.

```powershell change admin
New-VHD -Path "D:\Hyper-V\VMs\lab01.vhdx" -ParentPath "D:\Hyper-V\Base\win11-base.vhdx" -Differencing
```

Keten bekijken.

```powershell safe
Get-VHD -Path "D:\Hyper-V\VMs\lab01.vhdx" | Select-Object Path, VhdType, ParentPath, FileSize, Size
```

Keten controleren op fouten.

```powershell safe
Test-VHD -Path "D:\Hyper-V\VMs\lab01.vhdx"
```

Child samenvoegen met de parent (de parent wordt dan gewijzigd; maak eerst een kopie).

```powershell danger admin
Merge-VHD -Path "D:\Hyper-V\VMs\lab01.vhdx" -DestinationPath "D:\Hyper-V\Base\win11-base.vhdx"
```

## Parameters

| Parameter | Betekenis |
| --- | --- |
| `-Differencing` | Maakt een child-VHDX |
| `-ParentPath` | Pad naar de parent |
| `Merge-VHD -DestinationPath` | Doelschijf waarin de wijzigingen komen; zonder opgave wordt de directe parent gebruikt |

## Voorbeeld

Je bouwt `win11-base.vhdx`, voert sysprep uit, zet hem op alleen-lezen en maakt `lab01.vhdx` en `lab02.vhdx` als childs. Elke VM krijgt een eigen child; de parent blijft onaangeroerd.

## Verwachte uitvoer

```text output
Path       : D:\Hyper-V\VMs\lab01.vhdx
VhdType    : Differencing
ParentPath : D:\Hyper-V\Base\win11-base.vhdx
FileSize   : 4194304
Size       : 64424509440
```

(De getallen zijn voorbeeldwaarden.)

## Veelvoorkomende fouten

- **VM start niet: parent niet gevonden of ID-mismatch.** De parent is verplaatst, hernoemd of gewijzigd. Zet hem terug of herstel het pad met `Set-VHD -Path <child> -ParentPath <pad>`; bij een ID-mismatch is `-IgnoreIdMismatch` een noodoplossing.
- **Schijf loopt vol.** Een child groeit door schrijven; plan ruimte op de volume.
- **Prestaties lager dan bij een vaste schijf.** Een lange keten kost extra leesstappen.

## Controle achteraf

1. `Get-VHD` toont `VhdType Differencing` en het juiste `ParentPath`.
2. `Test-VHD` geeft `True`.
3. De VM start en de parent-datum is niet veranderd.

## Waarschuwingen

> [!GEVAAR] `Merge-VHD` wijzigt de parent onomkeerbaar en alle andere childs van die parent worden ongeldig. Maak vooraf een back-up van het bestand.
---
id: hyperv-powershell-direct
title: PowerShell Direct: een Hyper-V VM beheren zonder netwerk
category: virtualisatie
subcategory: Hyper-V
description: Met PowerShell Direct voer je vanaf de Hyper-V-host commando's uit in een draaiende Windows-VM via de VM-bus, zonder netwerkverbinding.
kind: command
platform: Windows 10/11, Windows Server 2016+
difficulty: gemiddeld
tech: [Hyper-V, PowerShell]
tags: [powershell direct, enter-pssession -vmname, invoke-command -vmname, vm beheren zonder netwerk, vmbus, copy-item tosession, hyper-v host, remoting, geen ip, vm management]
wp: [B1-K2-W1, B1-K2-W2]
related: [hyperv-vm-aanmaken-powershell, hyperv-integration-services, hyperv-enhanced-session-mode]
rights: Beheerder op de Hyper-V-host en geldige inloggegevens in de gast
status: general
errorcodes: []
source: Microsoft Learn - PowerShell Direct | https://learn.microsoft.com/en-us/virtualization/hyper-v-on-windows/user-guide/powershell-direct | general | niet live gecontroleerd
---
## Doel

PowerShell Direct opent een PowerShell-sessie in een gast via de Hyper-V-bus. De VM hoeft geen werkend netwerk, IP-adres of firewallregel te hebben.

## Wanneer gebruik je dit?

- Een nieuwe VM heeft nog geen netwerkconfiguratie.
- De netwerkinstelling in de gast is stuk en je moet die herstellen.
- Je wilt een script in meerdere labmachines uitvoeren zonder WinRM.

## Voorwaarden

- Host en gast zijn Windows 10/Server 2016 of nieuwer.
- Je voert het commando uit op de host, als beheerder.
- De VM draait en heeft Integration Services actief.
- Je hebt een gebruikersnaam en wachtwoord van een lokale of domeinaccount in de gast.

## Commando's

Interactieve sessie.

```powershell change admin
$cred = Get-Credential
Enter-PSSession -VMName "LAB-DC01" -Credential $cred
```

Eenmalig commando.

```powershell safe admin
Invoke-Command -VMName "LAB-DC01" -Credential $cred -ScriptBlock { Get-Service | Where-Object Status -eq 'Running' | Select-Object -First 5 }
```

Bestand van host naar gast kopiëren.

```powershell change admin
$s = New-PSSession -VMName "LAB-DC01" -Credential $cred
Copy-Item -ToSession $s -Path "C:\Scripts\setup.ps1" -Destination "C:\Temp\"
Remove-PSSession $s
```

## Parameters

| Parameter | Betekenis |
| --- | --- |
| `-VMName` | Naam van de VM op deze host |
| `-VMId` | Alternatief: GUID van de VM |
| `-Credential` | Account in de gast, niet op de host |

## Voorbeeld

Je hebt een nieuwe VM `LAB-DC01` gemaakt zonder netwerk. Met `Enter-PSSession -VMName` stel je met `New-NetIPAddress` het IP-adres in.

## Veelvoorkomende fouten

- **Foutmelding dat de VM niet gevonden of niet actief is.** De VM draait niet of staat op een andere host.
- **Toegang geweigerd.** Verkeerde inloggegevens; gebruik een account dat in de gast bestaat, niet je hostaccount.
- **Werkt niet met Linux-gast.** PowerShell Direct is voor Windows-gasten.

## Controle achteraf

Binnen de sessie: `hostname` toont de naam van de VM. Sluit met `Exit-PSSession`.

## Waarschuwingen

> [!TIP] Sla wachtwoorden niet in scripts op. Vraag ze op met `Get-Credential`.
---
id: hyperv-manager-vs-powershell-cheatsheet
title: Hyper-V Manager versus PowerShell: cheatsheet
category: virtualisatie
subcategory: Hyper-V
description: Overzicht van veelgebruikte Hyper-V-taken in de console en de bijbehorende PowerShell-cmdlets.
kind: reference
platform: Windows 10/11 Pro, Windows Server
difficulty: beginner
tech: [Hyper-V, PowerShell]
tags: [hyper-v manager, hyper-v powershell, cmdlets, cheatsheet, get-vm, start-vm, stop-vm, new-vm, set-vmmemory, set-vmprocessor, get-vmswitch, checkpoint-vm, add-vmharddiskdrive, naslag, overzicht]
wp: [B1-K2-W1, B1-K2-W2]
related: [hyperv-vm-aanmaken-powershell, hyperv-virtual-switches, hyperv-checkpoints, hyperv-vhdx-beheer-powershell]
rights: Beheerder of lid van Hyper-V Administrators
status: general
errorcodes: []
source: Microsoft Learn - Hyper-V module | https://learn.microsoft.com/en-us/powershell/module/hyper-v/ | general | niet live gecontroleerd
---
## Doel

Snel opzoeken welk cmdlet bij welke handeling in Hyper-V Manager hoort.

## Overzicht

| Taak in Hyper-V Manager | PowerShell-cmdlet |
| --- | --- |
| VM's tonen | `Get-VM` |
| VM starten | `Start-VM` |
| VM afsluiten (via gast) | `Stop-VM` |
| VM hard uitzetten | `Stop-VM -TurnOff` |
| Status opslaan | `Save-VM` |
| Pauzeren | `Suspend-VM` en `Resume-VM` |
| Nieuwe VM | `New-VM` |
| Geheugen instellen | `Set-VMMemory` |
| Processors instellen | `Set-VMProcessor` |
| Schijf toevoegen | `Add-VMHardDiskDrive` |
| Netwerkadapter koppelen | `Connect-VMNetworkAdapter` |
| Virtual Switch beheren | `Get-VMSwitch`, `New-VMSwitch` |
| Checkpoint maken | `Checkpoint-VM` |
| Checkpoint herstellen | `Restore-VMCheckpoint` |
| Exporteren | `Export-VM` |
| VM verwijderen (configuratie) | `Remove-VM` |

## Commando's

Overzicht van alle VM's met belangrijkste kenmerken.

```powershell safe
Get-VM | Select-Object Name, State, CPUUsage, MemoryAssigned, Uptime, Status
```

Geheugen en processors aanpassen (VM moet uit staan voor wijziging van het opstartgeheugen).

```powershell change admin
Set-VMMemory -VMName "LAB-CLIENT01" -DynamicMemoryEnabled $false -StartupBytes 4GB
Set-VMProcessor -VMName "LAB-CLIENT01" -Count 2
```

VM netjes afsluiten.

```powershell change admin
Stop-VM -Name "LAB-CLIENT01"
```

Hulp lezen over een cmdlet.

```powershell safe
Get-Help Set-VMProcessor -Examples
```

## Voorbeeld

In het lab staat een VM niet aan: met `Get-VM | Where-Object State -ne 'Running'` zie je direct welke machines uit staan.

## Veelvoorkomende fouten

- **`Stop-VM` blijft hangen.** De gast reageert niet op afsluiten; gebruik eventueel `-TurnOff`, wetende dat dit een harde stop is.
- **Bestand wordt gebruikt.** Een VM of proces heeft de VHDX open; controleer via `Get-VM`.
- **Cmdlets bestaan niet.** De Hyper-V PowerShell-module is niet geïnstalleerd.

## Controle achteraf

Voer `Get-VM` opnieuw uit en controleer `State` en `MemoryAssigned`.

## Waarschuwingen

> [!LET OP] `Remove-VM` verwijdert alleen de VM-configuratie; de VHDX-bestanden blijven staan op schijf en moeten apart worden opgeruimd.
---
id: hyperv-sriov-concept
title: SR-IOV in Hyper-V: concept en inschakelen
category: virtualisatie
subcategory: Hyper-V
description: Wat SR-IOV doet voor VM-netwerkprestaties, welke voorwaarden gelden en hoe je het in Hyper-V inschakelt.
kind: concept
platform: Windows Server, Windows 10/11 Pro
difficulty: gevorderd
tech: [Hyper-V, SR-IOV, netwerk]
tags: [sr-iov, single root io virtualization, iov, virtual function, vf, vmswitch, enableiov, iovweight, netwerkprestaties, nic offload, get-netadaptersriov]
wp: [B1-K2-W1, B1-K3-W1]
related: [hyperv-virtual-switches, hyperv-vlan-host-vm-trunk-configuratie, hyperv-replica-live-migration-cluster]
rights: Beheerder op de Hyper-V-host; firmware en NIC-ondersteuning nodig
status: unverified
errorcodes: []
source: Microsoft Learn - SR-IOV overzicht | https://learn.microsoft.com/en-us/windows-hardware/drivers/network/overview-of-single-root-i-o-virtualization--sr-iov- | unverified | niet live gecontroleerd
---
## Doel

SR-IOV laat een fysieke netwerkkaart zich als meerdere "virtual functions" (VF's) presenteren. Een VM kan een VF direct gebruiken en omzeilt daarmee een deel van de virtuele switch. Dat verlaagt CPU-gebruik en latency.

## Wanneer gebruik je dit?

- Je hebt VM's met zeer hoge netwerkdoorvoer of lage latency-eisen.
- Hardware (NIC, BIOS/UEFI, chipset) en drivers ondersteunen SR-IOV.

## Voorwaarden en gevolgen

- NIC, firmware en host ondersteunen SR-IOV en het is ingeschakeld in de UEFI.
- IOV moet bij het aanmaken van de virtual switch worden gekozen.
- Verkeer via een VF omzeilt een deel van de vSwitch-functies zoals bepaalde filters en poortbeleid.
- Sommige functies, zoals live migration, hebben aanvullende voorwaarden.

> [!VERIFIEER] Controleer de exacte ondersteuning per Windows-versie en NIC-fabrikant in de documentatie van de leverancier voordat je dit in productie zet.

## Commando's

Ondersteuning van de netwerkadapters bekijken.

```powershell safe
Get-NetAdapterSriov
```

Virtual switch met IOV aanmaken (de keuze kan alleen bij aanmaak).

```powershell change admin
New-VMSwitch -Name "vSwitch-SRIOV" -NetAdapterName "Ethernet 2" -EnableIov $true
```

IOV-gewicht van een VM-netwerkadapter instellen (0 schakelt uit, hogere waarde geeft voorkeur).

```powershell change admin
Set-VMNetworkAdapter -VMName "APP01" -IovWeight 100
```

## Parameters

| Parameter | Betekenis |
| --- | --- |
| `-EnableIov` | Zet IOV aan op de switch bij creatie |
| `-IovWeight` | Voorkeur voor het toewijzen van een VF aan de adapter |

## Voorbeeld

Een database-VM krijgt een eigen 10 Gb-NIC met SR-IOV; andere VM's blijven op een gewone switch.

## Veelvoorkomende fouten

- **De adapter meldt geen SR-IOV-ondersteuning.** BIOS-instelling, drivers of NIC ondersteunen het niet.
- **Switch kan later niet op IOV worden gezet.** IOV bepaal je bij `New-VMSwitch`; maak anders een nieuwe switch.

## Controle achteraf

Controleer met `Get-VMNetworkAdapter -VMName APP01` of de adapter IOV-informatie toont en test de doorvoer.

## Waarschuwingen

> [!LET OP] SR-IOV is geen standaardkeuze voor labs. Het maakt het netwerkpad lastiger te monitoren en beperkt flexibiliteit.
---
id: hyperv-resource-metering
title: Hyper-V resource metering: verbruik per VM meten
category: virtualisatie
subcategory: Hyper-V
description: Met resource metering meet je CPU-, geheugen-, schijf- en netwerkgebruik per VM over een periode, bijvoorbeeld voor capaciteitsplanning.
kind: command
platform: Windows Server, Windows 10/11 Pro
difficulty: gemiddeld
tech: [Hyper-V, PowerShell]
tags: [resource metering, enable-vmresourcemetering, measure-vm, reset-vmresourcemetering, vm verbruik, capaciteitsplanning, avgcpu, avgram, chargeback, meten per vm, usage]
wp: [B1-K2-W1, B1-K3-W2]
related: [hyperv-dynamic-memory-capaciteit, capaciteitsplanning, monitoring-capaciteitsplan]
rights: Beheerder op de Hyper-V-host
status: general
errorcodes: []
source: Microsoft Learn - Measure-VM | https://learn.microsoft.com/en-us/powershell/module/hyper-v/measure-vm | general | niet live gecontroleerd
---
## Doel

Resource metering verzamelt gebruiksgegevens per VM, zodat je ziet hoeveel CPU, geheugen, schijf en netwerk een machine verbruikt.

## Wanneer gebruik je dit?

- Je wilt weten welke VM's de host belasten.
- Je rekent gebruik door of onderbouwt een capaciteitsplan.

## Commando's

Metering aanzetten voor één VM.

```powershell change admin
Enable-VMResourceMetering -VMName "APP01"
```

Gegevens uitlezen.

```powershell safe
Measure-VM -VMName "APP01" | Format-List
```

Teller op nul zetten, daarna opnieuw meten.

```powershell change admin
Reset-VMResourceMetering -VMName "APP01"
```

Metering uitschakelen.

```powershell change admin
Disable-VMResourceMetering -VMName "APP01"
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `Enable-VMResourceMetering` | Start het verzamelen |
| `Measure-VM` | Toont gemiddelden en totalen sinds start of reset |
| `Reset-VMResourceMetering` | Zet de tellers terug |

## Voorbeeld

Je zet metering een week aan op alle labmachines en vergelijkt daarna het gebruik per VM.

```powershell change admin
Get-VM | Enable-VMResourceMetering
```

```powershell safe
Get-VM | Measure-VM | Select-Object VMName, AvgCPU, AvgRAM, MaxRAM, TotalDisk
```

## Verwachte uitvoer

```text output
VMName  AvgCPU AvgRAM MaxRAM TotalDisk
------  ------ ------ ------ ---------
APP01      312   2048   2560     61440
```

(Voorbeeldwaarden; CPU in MHz, geheugen in MB, schijf in MB.)

## Veelvoorkomende fouten

- **Geen data.** Metering is niet ingeschakeld of de VM draaide niet.
- **Getallen lijken niet te kloppen.** Tellers lopen vanaf het inschakelen of de laatste reset door.

## Controle achteraf

Leg `Measure-VM` naast Taakbeheer of Prestatiemeter op de host.

## Waarschuwingen

> [!TIP] Meet over een representatieve periode, bijvoorbeeld een volle werkweek, anders onderschat je pieken.
---
id: vmware-vmx-bestand-uitleg
title: VMware VMX-configuratiebestand: opbouw en veilige opties
category: virtualisatie
subcategory: VMware Workstation
description: Uitleg van het .vmx-bestand van een VMware-VM, welke veelgebruikte sleutels er staan en hoe je het veilig bewerkt.
kind: reference
platform: VMware Workstation Pro/Player
difficulty: gevorderd
tech: [VMware Workstation, VMX]
tags: [vmx, vmx bestand, vmware configuratie, displayname, memsize, numvcpus, guestos, ethernet0, connectiontype, scsi0:0.filename, firmware efi, sharedfolder, vm configuratiebestand, vmware instellingen handmatig]
wp: [B1-K2-W1, B1-K2-W2]
related: [vmware-workstation-netwerkmodi, vmware-workstation-tools-shared-folders, vmware-vmrun-commando]
rights: Schrijfrechten op de VM-map; VM moet uit staan
status: general
errorcodes: []
source: Broadcom/VMware Workstation Pro documentatie (hoofdpagina) | https://docs.vmware.com/ | general | niet live gecontroleerd
---
## Doel

Het `.vmx`-bestand is een tekstbestand met de hardwareconfiguratie van een VMware-VM: geheugen, CPU's, schijven en netwerkadapters. Als je weet hoe het is opgebouwd, kun je instellingen controleren of een kapotte VM herstellen.

## Wanneer gebruik je dit?

- Je wilt zien welke schijf of netwerkmodus een VM gebruikt zonder de GUI te openen.
- Een VM start niet door een verkeerd pad naar een schijf.
- Je vergelijkt twee VM's.

## Opbouw

Elke regel is `sleutel = "waarde"`. Veelvoorkomende sleutels:

| Sleutel | Betekenis |
| --- | --- |
| `displayName` | Naam in de bibliotheek |
| `guestOS` | Type gast, bijvoorbeeld `windows2019srv-64` |
| `memsize` | Geheugen in MB |
| `numvcpus` | Aantal virtuele processors |
| `scsi0:0.fileName` | Pad naar de eerste virtuele schijf (`.vmdk`) |
| `ethernet0.connectionType` | `bridged`, `nat`, `hostonly` of `custom` |
| `ethernet0.virtualDev` | Netwerkadaptertype, bijvoorbeeld `e1000e` of `vmxnet3` |
| `firmware` | `efi` voor UEFI; leeg of `bios` voor BIOS |

> [!VERIFIEER] Welke sleutels precies bestaan en welke waarden geldig zijn verschilt per VMware-versie. Maak een kopie en test na elke wijziging.

## Commando's

Inhoud bekijken (alleen lezen), bijvoorbeeld in Git Bash of PowerShell.

```powershell safe
Get-Content "D:\VMs\LAB-DC01\LAB-DC01.vmx" | Select-String -Pattern "displayName|memsize|numvcpus|ethernet0|fileName"
```

Back-up maken vóór het bewerken.

```powershell change
Copy-Item "D:\VMs\LAB-DC01\LAB-DC01.vmx" "D:\VMs\LAB-DC01\LAB-DC01.vmx.bak"
```

## Voorbeeld

Je wilt de netwerkmodus van adapter 1 naar NAT zetten. Sluit VMware af (of zet de VM uit), maak een back-up en wijzig:

```ini
ethernet0.connectionType = "nat"
```

## Veelvoorkomende fouten

- **VM start niet na bewerken.** Een aanhalingsteken ontbreekt of een waarde is ongeldig. Zet de back-up terug.
- **VMware overschrijft je wijziging.** Je bewerkte het bestand terwijl de VM open was; VMware schrijft het bij afsluiten terug.
- **Schijf niet gevonden.** Het pad in `scsi0:0.fileName` wijst naar een verplaatste `.vmdk`.

## Controle achteraf

Open de VM in Workstation, kijk bij Settings of de gewijzigde waarde overeenkomt en start de VM.

## Waarschuwingen

> [!LET OP] Bewerk een `.vmx` nooit terwijl de VM draait of is gesuspendeerd. Verwijder geen `.lck`-mappen zolang je niet zeker weet dat geen proces de VM gebruikt.
---
id: vmware-virtual-network-editor
title: VMware Virtual Network Editor: virtuele netwerken beheren
category: virtualisatie
subcategory: VMware Workstation
description: Met de Virtual Network Editor pas je VMnet-netwerken aan, zoals het NAT-subnet, DHCP-bereik en de bridge naar een fysieke adapter.
kind: procedure
platform: VMware Workstation Pro op Windows
difficulty: gemiddeld
tech: [VMware Workstation, netwerk, VMnet]
tags: [virtual network editor, vmnet0, vmnet1, vmnet8, vmware netwerk, nat subnet, dhcp bereik, host-only, bridged adapter, vmnetcfg, netwerkinstellingen vmware, lab netwerk]
wp: [B1-K2-W1, B1-K2-W2, B1-K3-W1]
related: [vmware-workstation-netwerkmodi, vm-troubleshooting, ad-lab-studenten-opzetten]
rights: Beheerder (UAC-verhoging) op de host
status: general
errorcodes: []
source: Broadcom/VMware Workstation Pro documentatie (hoofdpagina) | https://docs.vmware.com/ | general | niet live gecontroleerd
---
## Doel

De Virtual Network Editor beheert de virtuele netwerken van VMware Workstation. Standaard zijn dat VMnet0 (bridged), VMnet1 (host-only) en VMnet8 (NAT). Je past hier subnet, DHCP en bridging aan en maakt eigen netwerken.

## Wanneer gebruik je dit?

- Je wilt een vast subnet voor je lab, bijvoorbeeld `192.168.50.0/24`.
- Je wilt DHCP van VMware uitzetten omdat je eigen DHCP-server (een domeincontroller) gebruikt.
- Bridged kiest de verkeerde fysieke adapter (bijvoorbeeld een VPN- of Wi-Fi-adapter).

## Procedure

1. Open VMware Workstation en kies **Edit > Virtual Network Editor**.
2. Klik op **Change Settings** (vraagt beheerdersrechten).
3. Selecteer een netwerk, zoals **VMnet8**.
4. Pas **Subnet IP** en **Subnet mask** aan. Bij NAT kun je via **NAT Settings** de gateway en port forwarding zien.
5. Zet **Use local DHCP service to distribute IP address to VMs** uit als een eigen DHCP-server de leases geeft.
6. Bij VMnet0: kies bij **Bridged to** expliciet de juiste fysieke adapter in plaats van Automatic.
7. Klik **Apply** en **OK**.

## Controle op de host

Bekijk de virtuele adapters op de host (alleen lezen).

```powershell safe
Get-NetIPAddress -AddressFamily IPv4 | Where-Object InterfaceAlias -like "VMware*" | Select-Object InterfaceAlias, IPAddress, PrefixLength
```

## Voorbeeld

Voor een AD-lab stel je VMnet2 in als host-only met subnet `192.168.50.0`, masker `255.255.255.0` en DHCP uit. De domeincontroller krijgt `192.168.50.10`.

## Veelvoorkomende fouten

- **Opties zijn grijs.** Klik eerst op Change Settings.
- **VM heeft na wijziging nog het oude subnet.** Vernieuw het IP in de gast (`ipconfig /renew` of herstart de netwerkadapter).
- **Bridged werkt niet.** Er is een verkeerde adapter gekozen of de netwerkdriver van VMware (VMware Bridge Protocol) is op de fysieke adapter uitgeschakeld.
- **Twee DHCP-servers.** VMware-DHCP staat aan terwijl een DC ook DHCP geeft; zet er een uit.

## Controle achteraf

1. De host heeft een adapter met het nieuwe IP-bereik.
2. Een VM krijgt een adres in het juiste subnet en kan de host pingen.

## Waarschuwingen

> [!LET OP] "Restore Defaults" zet alle VMnet-instellingen terug en kan eigen netwerken verwijderen. Noteer eerst je configuratie.
---
id: vmware-vmdisk-vdiskmanager
title: vmware-vdiskmanager: virtuele schijven maken, vergroten en herstellen
category: virtualisatie
subcategory: VMware Workstation
description: Met vmware-vdiskmanager maak je VMDK-schijven, vergroot je ze of herstel je een beschadigde schijf vanaf de opdrachtregel.
kind: command
platform: VMware Workstation Pro op Windows
difficulty: gevorderd
tech: [VMware Workstation, vmdk, CLI]
tags: [vmware-vdiskmanager, vdiskmanager, vmdk, vmdk vergroten, schijf uitbreiden, extend disk, repair vmdk, defragment, shrink, disk aanmaken, -x, -c, -r, -k, -d, -R]
wp: [B1-K2-W1, B1-K2-W2]
related: [vmware-snapshots-clones-ovftool, vmware-vmx-bestand-uitleg, vm-troubleshooting]
rights: Toegang tot de VM-map; VM uit en zonder snapshots
status: unverified
errorcodes: []
source: Broadcom/VMware Workstation Pro documentatie (hoofdpagina) | https://docs.vmware.com/ | unverified | niet live gecontroleerd
---
## Doel

`vmware-vdiskmanager` is een opdrachtregelprogramma bij VMware Workstation voor het beheren van `.vmdk`-schijven.

## Wanneer gebruik je dit?

- Een gastschijf is vol en je wilt de virtuele schijf vergroten.
- Je wilt een lege schijf maken voor een lab.
- Een schijf meldt fouten en je probeert een reparatie.

> [!VERIFIEER] De hieronder genoemde schakelaars kloppen met gangbare documentatie, maar controleer ze met `vmware-vdiskmanager` zonder argumenten of via de help voor jouw versie.

## Commando's

Standaardlocatie op Windows (controleer eigen installatiepad): `C:\Program Files (x86)\VMware\VMware Workstation\`.

Een nieuwe schijf van 40 GB maken (type 0 = enkel bestand dat meegroeit, adapter lsilogic).

```cmd change
"C:\Program Files (x86)\VMware\VMware Workstation\vmware-vdiskmanager.exe" -c -s 40GB -a lsilogic -t 0 "D:\VMs\LAB\data.vmdk"
```

Een bestaande schijf vergroten naar 80 GB (VM uit, geen snapshots). Daarna moet je in de gast de partitie uitbreiden.

```cmd danger
"C:\Program Files (x86)\VMware\VMware Workstation\vmware-vdiskmanager.exe" -x 80GB "D:\VMs\LAB\LAB.vmdk"
```

Controle en reparatie van een schijf.

```cmd danger
"C:\Program Files (x86)\VMware\VMware Workstation\vmware-vdiskmanager.exe" -R "D:\VMs\LAB\LAB.vmdk"
```

## Parameters

| Schakelaar | Betekenis |
| --- | --- |
| `-c` | Maak een nieuwe schijf |
| `-s` | Grootte, bijvoorbeeld `40GB` |
| `-a` | Adaptertype: `ide`, `buslogic` of `lsilogic` |
| `-t` | Schijftype: 0 groeiend enkel bestand, 1 groeiend 2 GB-delen, 2 vooraf toegewezen enkel bestand, 3 vooraf toegewezen 2 GB-delen |
| `-x` | Vergroot een bestaande schijf |
| `-R` | Repareer een schijf |
| `-d` | Defragmenteer |
| `-k` | Verklein (shrink) |

## Voorbeeld

Een lab-DC heeft een 60 GB-schijf die vol zit. Je zet de VM uit, controleert dat er geen snapshots zijn, maakt een kopie van de map en vergroot de schijf naar 80 GB. In de gast breid je C: uit via Schijfbeheer.

## Veelvoorkomende fouten

- **Schijf kan niet worden vergroot.** De VM heeft snapshots, draait nog of de schijf is al in gebruik.
- **Ruimte in de gast verandert niet.** Vergroten maakt de virtuele schijf groter; de partitie in de gast moet je zelf uitbreiden.
- **Bestand in gebruik.** Een `.lck`-map of draaiend VMware-proces houdt de schijf vast.

## Controle achteraf

1. Controleer de grootte in de VM-instellingen (Hard Disk).
2. Start de VM en kijk in Schijfbeheer naar de niet-toegewezen ruimte.

## Waarschuwingen

> [!GEVAAR] Maak vóór vergroten, verkleinen of repareren een volledige kopie van de VM-map. Een mislukte bewerking kan de schijf onbruikbaar maken.
---
id: vmware-workstation-prestaties-tunen
title: VMware Workstation-prestaties verbeteren
category: virtualisatie
subcategory: VMware Workstation
description: Praktische maatregelen om trage VMware Workstation-VM's sneller te maken: geheugen, CPU's, opslag, antivirus en VMware Tools.
kind: troubleshooting
platform: VMware Workstation Pro op Windows
difficulty: gemiddeld
tech: [VMware Workstation, prestaties]
tags: [vmware traag, vm traag, prestaties, performance, vcpu, geheugen, ssd, antivirus uitzondering, vmware tools, 3d versnelling, snapshots traag, disk i/o, host geheugen vol, tuning]
wp: [B1-K2-W2, B1-K3-W2]
related: [vm-troubleshooting, vmware-workstation-tools-shared-folders, vmware-snapshots-clones-ovftool, vm-overcommit-rekenvoorbeelden]
rights: Beheerder op de host
status: general
errorcodes: []
source: Broadcom/VMware Workstation Pro documentatie (hoofdpagina) | https://docs.vmware.com/ | general | niet live gecontroleerd
---
## Doel

Systematisch zoeken naar de oorzaak van trage VM's op een laptop of desktop met VMware Workstation.

## Wanneer gebruik je dit?

- De gast reageert traag, hapert of heeft hoge schijfbelasting.
- Meerdere VM's tegelijk maken de host onbruikbaar.

## Stappen

1. **Meet de host.** Kijk of host-geheugen en schijf vol zitten.

```powershell safe
Get-CimInstance Win32_ComputerSystem | Select-Object @{n='RAM_GB';e={[math]::Round($_.TotalPhysicalMemory/1GB,1)}}
Get-CimInstance Win32_Processor | Select-Object Name, NumberOfCores, NumberOfLogicalProcessors
```

2. **Geef niet te veel.** De som van het gastgeheugen van draaiende VM's moet ruim onder het hostgeheugen blijven; laat minstens enkele GB voor de host. Geef een VM niet meer virtuele CPU's dan nodig; meer is vaak trager.
3. **Plaats VM's op een SSD**, niet op een USB-schijf of netwerkshare.
4. **Installeer VMware Tools** in de gast (drivers voor schijf, netwerk en beeld).
5. **Beperk snapshots.** Een lange snapshotketen vertraagt schijf-I/O.
6. **Antivirus.** Sluit de VM-map uit van real-time scans, mits dit binnen het beveiligingsbeleid past.
7. **Schakel ongebruikte hardware uit** (geluid, printer, USB-controller) en gebruik 3D-versnelling alleen als de gast het nodig heeft.
8. **Energiebeheer.** Gebruik op een laptop het hoogste prestatieprofiel tijdens het werken.

## Voorbeeld

Een host met 16 GB RAM draait een DC (2 GB), een server (4 GB) en twee clients (4 GB elk): samen 14 GB. Dat laat te weinig over voor Windows. Zet de clients op 3 GB of draai er maar één tegelijk.

## Veelvoorkomende fouten

- **Alles op 4 vCPU zetten.** Op een host met 4 fysieke kernen veroorzaakt dat wachtrijen; begin met 2.
- **Prestaties verbeteren niet door geheugen te verhogen.** De bottleneck is vaak de schijf.
- **VM staat in de map van een gesynchroniseerde cloudmap.** Dat veroorzaakt constante schijfactiviteit; plaats VM's buiten OneDrive.

## Controle achteraf

Meet voor en na met Taakbeheer op de host (CPU, geheugen, schijf-actieve tijd) en met een taak in de gast, zoals het opstarten.

## Waarschuwingen

> [!TIP] Verander één ding tegelijk en noteer het effect; anders weet je niet wat hielp.
---
id: esxi-datastores-vmfs-nfs
title: ESXi-datastores: VMFS en NFS bekijken en toevoegen
category: virtualisatie
subcategory: VMware ESXi
description: Verschil tussen VMFS- en NFS-datastores, hoe je ze met esxcli bekijkt en hoe je een NFS-datastore koppelt.
kind: procedure
platform: VMware ESXi 7.x/8.x
difficulty: gemiddeld
tech: [ESXi, esxcli, VMFS, NFS]
tags: [datastore, vmfs, nfs datastore, esxcli storage filesystem list, esxcli storage nfs add, nfs 3, nfs 4.1, shared storage, lun, vmkfstools, datastore toevoegen, esxi opslag]
wp: [B1-K2-W1, B1-K3-W1]
related: [vsphere-concepten-esxi-vcenter, vsphere-vmfs-capaciteit-thin-provisioning, esxi-cli-esxcli-vim-cmd, iscsi-nas-san-concepten, linux-nfs-server-client]
rights: Root of beheerder op de ESXi-host (SSH of Shell ingeschakeld)
status: unverified
errorcodes: []
source: Broadcom vSphere documentatie (hoofdpagina) | https://docs.vmware.com/ | unverified | niet live gecontroleerd
---
## Doel

Een datastore is de opslaglocatie van VM-bestanden op ESXi. Er zijn twee hoofdtypen: VMFS (blokopslag, bijvoorbeeld iSCSI of FC-LUN, geformatteerd door ESXi) en NFS (bestandsopslag van een NAS die ESXi koppelt).

## Wanneer gebruik je dit?

- Je wilt weten welke datastores een host ziet en hoe vol ze zijn.
- Je koppelt een NFS-share van een NAS als extra opslag of voor ISO's.

## Vergelijking

| Eigenschap | VMFS | NFS |
| --- | --- | --- |
| Soort opslag | Blok (LUN) | Bestand (share) |
| Wie beheert het bestandssysteem | ESXi | De NFS-server |
| Typisch transport | iSCSI, FC, lokale schijf | NFS over TCP/IP |
| Vereist | LUN en geformatteerde volume | NFS-export met rechten voor de ESXi-host |

## Commando's

Alle gemounte bestandssystemen en datastores tonen.

```bash safe
esxcli storage filesystem list
```

NFS-datastores tonen.

```bash safe
esxcli storage nfs list
```

Een NFS-datastore toevoegen (NFSv3; host, share en naam).

```bash change
esxcli storage nfs add --host=10.10.40.10 --share=/volume1/iso --volume-name=NAS-ISO
```

Een NFS-datastore verwijderen (VM's mogen er niet meer op staan).

```bash danger
esxcli storage nfs remove --volume-name=NAS-ISO
```

Vrije ruimte van een datastore.

```bash safe
vmkfstools -P -h /vmfs/volumes/NAS-ISO
```

> [!VERIFIEER] Controleer de schakelaars met `esxcli storage nfs add --help` op jouw ESXi-versie. Voor NFS 4.1 bestaat een apart subcommando (`esxcli storage nfs41`).

## Voorbeeld

Een NAS exporteert `/volume1/iso` naar `10.10.40.20` (de ESXi-host). Na het toevoegen verschijnt `NAS-ISO` in de datastorelijst en kun je ISO's aan VM's koppelen.

## Veelvoorkomende fouten

- **Mount mislukt.** De NFS-export staat de ESXi-IP niet toe, de share bestaat niet of een firewall blokkeert NFS.
- **Datastore staat "Inaccessible".** Netwerk of NAS is weg; zie ook de APD/PDL-diagnose.
- **Verwijderen mislukt.** Er staan nog VM's, ISO's of bestanden in gebruik.

## Controle achteraf

1. `esxcli storage nfs list` toont de datastore met `Mounted` en `Accessible`.
2. In de vSphere Client verschijnt de datastore met capaciteit.

## Waarschuwingen

> [!GEVAAR] Verwijder of unmount een datastore pas als geen VM of ISO eraan hangt. Formatteren van een VMFS-volume wist alle gegevens op de LUN.
---
id: esxi-snapshots-cli-vim-cmd
title: Snapshots op ESXi beheren met vim-cmd
category: virtualisatie
subcategory: VMware ESXi
description: VM-snapshots op een ESXi-host bekijken, maken, terugzetten en verwijderen via vim-cmd, plus hoe je een te lange keten oplost.
kind: command
platform: VMware ESXi 7.x/8.x
difficulty: gevorderd
tech: [ESXi, vim-cmd, snapshots]
tags: [esxi snapshot, vim-cmd vmsvc, snapshot.get, snapshot.create, snapshot.removeall, snapshot.revert, getallvms, delta disk, consolidatie, snapshot keten, vmdk delta, vm snapshot verwijderen]
wp: [B1-K2-W1, B1-K2-W2]
related: [esxi-cli-esxcli-vim-cmd, vmware-snapshots-clones-ovftool, vm-snapshot-keten-herstel-consolidatie]
rights: Root op de ESXi-host
status: unverified
errorcodes: []
source: Broadcom vSphere documentatie (hoofdpagina) | https://docs.vmware.com/ | unverified | niet live gecontroleerd
---
## Doel

Snapshots van een VM op ESXi bekijk en beheer je met `vim-cmd vmsvc/snapshot.*`. Elk commando gebruikt het VM-id dat `getallvms` toont.

## Wanneer gebruik je dit?

- De vSphere Client is niet beschikbaar of je werkt via SSH.
- Je wilt snel snapshots van een VM zien voor een wijziging.

> [!VERIFIEER] Controleer de syntaxis met `vim-cmd vmsvc/snapshot.create` zonder argumenten op jouw ESXi-versie.

## Commando's

VM-id's opvragen.

```bash safe
vim-cmd vmsvc/getallvms
```

Snapshotboom van een VM tonen.

```bash safe
vim-cmd vmsvc/snapshot.get 12
```

Snapshot maken (naam, beschrijving, met geheugen 0/1, gequiesced 0/1).

```bash change
vim-cmd vmsvc/snapshot.create 12 "voor-update" "voor KB-installatie" 0 0
```

Alle snapshots samenvoegen en verwijderen (consolideert de keten in de basisschijf).

```bash danger
vim-cmd vmsvc/snapshot.removeall 12
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `12` | VM-id uit `getallvms` |
| Geheugen (0/1) | Of de RAM-inhoud in de snapshot komt |
| Quiesce (0/1) | Of de gast bestanden stilzet (VMware Tools nodig) |

## Voorbeeld

Voor een Windows-update op `LAB-APP01` maak je een snapshot. Na succesvolle test verwijder je hem weer, zodat de delta-schijven niet groeien.

## Veelvoorkomende fouten

- **Snapshot maken mislukt.** Te weinig ruimte op de datastore of de VM heeft een schijf die snapshots niet ondersteunt.
- **Verwijderen duurt zeer lang.** Grote delta-schijven worden samengevoegd; wacht af en onderbreek het niet.
- **"Consolidation needed" in de client.** Delta-schijven staan nog los; consolideer via de vSphere Client.

## Controle achteraf

1. `snapshot.get` toont geen snapshots meer.
2. Op de datastore zijn geen `-delta.vmdk`-bestanden meer over voor de VM.

## Waarschuwingen

> [!WAARSCHUWING] Gebruik snapshots niet als back-up en bewaar ze maximaal enkele dagen. Een grote keten vertraagt de VM en kan de datastore laten volstromen.
---
id: vsphere-evc-cpu-compatibiliteit
title: vSphere EVC: CPU-compatibiliteit voor vMotion in een cluster
category: virtualisatie
subcategory: VMware vSphere
description: Wat Enhanced vMotion Compatibility (EVC) doet, wanneer je het nodig hebt en welke gevolgen het heeft voor CPU-functies.
kind: concept
platform: VMware vSphere 7.x/8.x
difficulty: gevorderd
tech: [vSphere, vMotion, EVC, CPU]
tags: [evc, enhanced vmotion compatibility, cpu masking, cpu compatibiliteit, vmotion cpu fout, cluster, intel amd, baseline, cpu generaties, mixed cpu, evc modus]
wp: [B1-K2-W1, B1-K3-W1]
related: [vsphere-concepten-esxi-vcenter, vsphere-vmotion-netwerk-diagnose, ha-dr-p2v-v2v-concept]
rights: vCenter-beheerder
status: unverified
errorcodes: []
source: Broadcom vSphere documentatie (hoofdpagina) | https://docs.vmware.com/ | unverified | niet live gecontroleerd
---
## Doel

vMotion verplaatst een draaiende VM tussen hosts. De VM ziet de CPU-functies van de host waarop hij gestart is. Verschilt de CPU-generatie tussen hosts, dan kan vMotion falen. EVC zet de CPU-functies van alle hosts in een cluster op een gemeenschappelijk niveau.

## Wanneer gebruik je dit?

- Je cluster bevat hosts met verschillende CPU-generaties van dezelfde fabrikant.
- Je plant uitbreiding met nieuwere hardware en wilt vMotion behouden.

## Werking en gevolgen

- EVC maskeert CPU-functies naar de gekozen basislijn (bijvoorbeeld een oudere Intel-generatie).
- Alle hosts in het cluster moeten die basislijn ondersteunen.
- Je mengt geen Intel en AMD binnen één EVC-cluster; vMotion tussen die fabrikanten gaat niet.
- Nieuwe CPU-functies zijn voor VM's niet zichtbaar totdat je de EVC-modus verhoogt en de VM uit- en weer aanzet (een herstart van de gast is niet altijd genoeg).

> [!VERIFIEER] Welke EVC-modi beschikbaar zijn en welke VM-acties nodig zijn bij wijziging hangt af van de vSphere-versie en CPU-generatie.

## Procedure

1. Controleer de CPU-modellen van de hosts.

```bash safe
esxcli hardware cpu list
```

2. Kies in de vSphere Client het cluster en open Configure > VMware EVC.
3. Kies **Edit** en selecteer de gewenste modus voor Intel of AMD.
4. Klik **OK**. De client controleert of alle hosts en VM's compatibel zijn.

## Voorbeeld

Je cluster heeft twee hosts met een ouder Xeon-model en je koopt een derde met een nieuwere generatie. Zet EVC op de modus van de oudste hosts; dan kunnen alle VM's tussen alle drie hosts vMotionen.

## Veelvoorkomende fouten

- **vMotion faalt met een CPU-incompatibiliteitsmelding.** EVC staat uit of de modus is hoger dan wat de oudste host kan.
- **EVC activeren geeft een foutmelding over draaiende VM's.** VM's gebruiken CPU-functies die boven de gekozen modus liggen; schakel ze uit.

## Controle achteraf

1. Het cluster toont de actieve EVC-modus.
2. Voer een testvMotion uit tussen twee hosts.

## Waarschuwingen

> [!LET OP] Een lagere EVC-modus verbergt moderne CPU-instructies. Voor zware workloads kan dat prestaties kosten.
