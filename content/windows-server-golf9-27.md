---
id: wsrv-hyperv-generation-1-vs-generation-2
title: Hyper-V Generation 1 versus Generation 2 VM's: UEFI, Secure Boot en SCSI
category: windows-server
subcategory: Hyper-V
description: Vergelijk Hyper-V Generation 1 en Generation 2 virtuele machines en kies de juiste configuratie voor UEFI, Secure Boot en SCSI-opslag.
kind: concept
platform: Windows Server 2022/2025
difficulty: beginner
tech: [Windows Server, Hyper-V, PowerShell, UEFI, Secure Boot]
tags: [hyper-v, generation 1, generation 2, uefi, secure boot, scsi, vhdx, vm aanmaken, virtualisatie, windows server]
wp: [B1-K2-W1, P2-K1-W1]
related: [wsrv-hyperv-export-import-vm-powershell, wsrv-hyperv-integration-services-guest-copy, hyperv-replica-failover-procedure]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij het aanmaken van een nieuwe virtuele machine in Hyper-V kies je direct tussen Generation 1 en Generation 2. Deze keuze is definitief voor het VM-configuratieobject en bepaalt welke virtuele hardware, opstartfirmware en beveiligingsfuncties beschikbaar zijn. Voor moderne 64-bits besturingssystemen zoals Windows Server 2022/2025 en actuele Linux-distributies is Generation 2 de standaardkeuze.

Generation 1 emuleert verouderde hardware zoals BIOS, IDE-controllers en legacy-netwerkadapters om 32-bits of zeer oude besturingssystemen te ondersteunen. Generation 2 verwijdert deze geëmuleerde legacy-apparaten en gebruikt UEFI-firmware, Secure Boot, virtuele TPM (vTPM) en opstarten vanaf VHDX op een virtuele SCSI-controller. Daardoor starten Generation 2 VM's sneller op en ondersteunen zij moderne beveiligingsfuncties zoals BitLocker in de gast-VM en Shielded VM's.

| Eigenschap | Generation 1 | Generation 2 |
| --- | --- | --- |
| Firmware | Legacy BIOS (MBR) | UEFI (GPT) |
| Opstartschijf | Alleen IDE-controller (VHD/VHDX) | Synthetische SCSI-controller (alleen VHDX) |
| Secure Boot & vTPM | Niet ondersteund | Ondersteund (Windows & Linux-sjablonen) |
| PXE-boot | Alleen via Legacy Network Adapter | Via standaard synthetische VM-netwerkadapter |
| Online schijf uitbreiden | Niet voor IDE-opstartschijf | Wel ondersteund op SCSI-schijven |
| Ondersteunde gast-OS | 32-bits en 64-bits (ook legacy) | Alleen 64-bits UEFI-compatibele OS'en |

Een bestaande Generation 1 VM kan niet direct via een knop worden omgezet naar Generation 2. Migratie vereist het converteren van de partitietabel van MBR naar GPT (bijvoorbeeld met `mbr2gpt.exe` binnen de Windows-gast), het aanmaken van een nieuwe Generation 2 VM en het koppelen van de geconverteerde VHDX-schijf aan de SCSI-controller.

## Stappenplan

Controleer eerst welke VM's op de Hyper-V-host draaien en welke generatie zij momenteel gebruiken.

```powershell safe
Get-VM | Select-Object Name, Generation, State, Version | Format-Table -AutoSize
```

Maak vervolgens een nieuwe Generation 2 VM aan met een VHDX op de SCSI-controller en configureer Secure Boot. Gebruik voor Windows-gasten het sjabloon `MicrosoftWindows` en voor Linux-gasten `MicrosoftUEFICertificateAuthority`.

```powershell change admin
$vmNaam = "SRV-APP02"
$vmPad = "D:\Hyper-V\VMs"
$vhdxPad = "D:\Hyper-V\Virtual Hard Disks\$vmNaam.vhdx"

New-VM -Name $vmNaam `
    -Generation 2 `
    -MemoryStartupBytes 4GB `
    -Path $vmPad `
    -NewVHDPath $vhdxPad `
    -NewVHDSizeBytes 80GB `
    -SwitchName "vSwitch-External"

Set-VMProcessor -VMName $vmNaam -Count 2
Set-VMFirmware -VMName $vmNaam -EnableSecureBoot On -SecureBootTemplate MicrosoftWindows
Add-VMDvdDrive -VMName $vmNaam -Path "D:\ISO\WindowsServer2025.iso"
```

Pas daarna de opstartvolgorde aan zodat de VM eerst vanaf de gekoppelde ISO kan installeren en daarna vanaf de VHDX start.

```powershell change admin
$dvd = Get-VMDvdDrive -VMName "SRV-APP02"
$disk = Get-VMHardDiskDrive -VMName "SRV-APP02"
Set-VMFirmware -VMName "SRV-APP02" -BootOrder $dvd, $disk
```

## Voorbeeld

Onderstaande uitvoer toont de generatiecontrole en de UEFI- en Secure Boot-instellingen van een nieuw aangemaakte Generation 2 VM op host `SRV-HV01.contoso.local`.

```text output
PS C:\> Get-VM -Name "SRV-APP02" | Select-Object Name, Generation, State, Version

Name      Generation State Version
----      ---------- ----- -------
SRV-APP02          2 Off   10.0

PS C:\> Get-VMFirmware -VMName "SRV-APP02"

VMName    SecureBoot SecureBootTemplate BootOrder                                        PreferredNetworkBootProtocol
------    ---------- ------------------ ---------                                        ----------------------------
SRV-APP02 On         MicrosoftWindows   {Drive, Drive, Network}                          IPv4

PS C:\> Get-VMHardDiskDrive -VMName "SRV-APP02" | Select-Object VMName, ControllerType, ControllerNumber, Path

VMName    ControllerType ControllerNumber Path
------    -------------- ---------------- ----
SRV-APP02 SCSI                          0 D:\Hyper-V\Virtual Hard Disks\SRV-APP02.vhdx
```

## Veelvoorkomende fouten

- **Linux VM start niet door verkeerd Secure Boot-sjabloon:** Standaard gebruikt een Generation 2 VM het sjabloon `MicrosoftWindows`. Stel voor Ubuntu, RHEL of Debian het sjabloon in op `MicrosoftUEFICertificateAuthority` via `Set-VMFirmware`.
- **Generation 1 VHD koppelen aan Generation 2 VM:** Generation 2 ondersteunt geen `.vhd`-bestanden (alleen `.vhdx`) en kan niet opstarten vanaf een MBR-schijf. Converteer eerst met `Convert-VHD` naar `.vhdx` en converteer de partitie met `mbr2gpt`.
- **Vergeten ISO te ontkoppelen na installatie:** Als het DVD-station bovenaan de bootvolgorde blijft staan, kan een herstart blijven hangen op de prompt om vanaf DVD op te starten. Verwijder het ISO-pad na de installatie met `Set-VMDvdDrive -Path $null`.
- **Onjuiste generatie gekozen bij aanmaken:** De generatie is na `New-VM` niet meer te wijzigen via `Set-VM`. Controleer de parameter `-Generation 2` altijd in je aanmaakscripts.

## Controle achteraf

Verifieer de firmware-instellingen, de opstartvolgorde en de gekoppelde SCSI-schijven voordat je de VM start.

```powershell safe
Get-VMFirmware -VMName "SRV-APP02" | Format-List VMName, SecureBoot, SecureBootTemplate, BootOrder
Get-VMHardDiskDrive -VMName "SRV-APP02" | Format-Table VMName, ControllerType, ControllerNumber, ControllerLocation, Path -AutoSize
```

Controleer in de uitvoer dat `SecureBoot` op `On` staat, het juiste sjabloon is ingesteld en dat de schijf op `ControllerType` `SCSI` is gekoppeld.
---
id: wsrv-hyperv-virtual-switch-external-internal-private
title: Hyper-V Virtual Switch typen en VLAN-tagging per VM-NIC configureren
category: windows-server
subcategory: Hyper-V
description: Configureer External, Internal en Private Virtual Switches in Hyper-V en stel Access- of Trunk-VLAN-tagging per VM-netwerkadapter in.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, Hyper-V, PowerShell, Networking, VLAN]
tags: [hyper-v, virtual switch, vmswitch, external switch, internal switch, private switch, vlan-tagging, set-vmnetworkadaptervlan, netwerk, windows server]
wp: [B1-K2-W1, P2-K1-W1]
related: [wsrv-hyperv-mac-spoofing-dhcp-guard-router-guard, windows-server-hyper-v-set-qos-netwerk, wsrv-hyperv-generation-1-vs-generation-2]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Hyper-V Virtual Switch fungeert als een virtuele Layer 2-netwerkswitch op de host en bepaalt welke communicatiepaden mogelijk zijn tussen virtuele machines, de Hyper-V-host zelf en het fysieke bedrijfsnetwerk. De keuze tussen een External, Internal of Private switch is cruciaal voor netwerksegmentatie, labomgevingen en het gescheiden houden van beheerverkeer en productieverkeer.

Wanneer meerdere netwerksegmenten over één fysieke uplink (trunkpoort op de fysieke switch) binnenkomen, gebruik je IEEE 802.1Q VLAN-tagging op de VM-netwerkadapter. Zo kun je VM's op dezelfde External Virtual Switch toch in verschillende VLAN's plaatsen (zoals VLAN 20 voor servers en VLAN 50 voor DMZ) zonder extra fysieke netwerkkaarten te plaatsen.

| Switch-type | Verbinding met fysiek netwerk | Verbinding met Hyper-V-host | Verbinding tussen VM's | Typisch gebruik |
| --- | --- | --- | --- | --- |
| `External` | Ja (via fysieke NIC of SET) | Optioneel (`-AllowManagementOS`) | Ja | Productie-VM's op bedrijfsnetwerk |
| `Internal` | Nee | Ja (via virtuele host-NIC) | Ja | NAT-netwerk, beheer of lokale test tussen host en VM |
| `Private` | Nee | Nee | Ja | Volledig geïsoleerd testlab zonder hosttoegang |

Houd er rekening mee dat VLAN-tagging op een VM-NIC alleen werkt als de fysieke switchpoort waaraan de host-NIC is gekoppeld als 802.1Q-trunk is geconfigureerd en de betreffende VLAN-ID's toestaat.

## Stappenplan

Inventariseer eerst de beschikbare fysieke netwerkadapters en bestaande Virtual Switches op de Hyper-V-host.

```powershell safe
Get-NetAdapter | Select-Object Name, InterfaceDescription, Status, LinkSpeed | Format-Table -AutoSize
Get-VMSwitch | Select-Object Name, SwitchType, NetAdapterInterfaceDescription, AllowManagementOS
```

Maak daarna de gewenste Virtual Switches aan. Gebruik bij een External switch bij voorkeur een aparte fysieke NIC voor VM-verkeer (`-AllowManagementOS $false`), zodat de RDP-sessie op de beheer-NIC niet wegvalt.

```powershell change admin
# External switch op dedicated fysieke netwerkkaart NIC-VM01
New-VMSwitch -Name "vSwitch-Prod" -NetAdapterName "NIC-VM01" -AllowManagementOS $false

# Internal switch voor geïsoleerde communicatie tussen host en VM's
New-VMSwitch -Name "vSwitch-Internal" -SwitchType Internal

# Private switch uitsluitend voor onderlinge VM-communicatie
New-VMSwitch -Name "vSwitch-Lab" -SwitchType Private
```

Koppel vervolgens de VM-netwerkadapter aan de External switch en stel Access-mode VLAN-tagging in voor een standaard server-VM, of Trunk-mode voor een virtuele firewall of router.

```powershell change admin
# VM koppelen aan vSwitch-Prod en in VLAN 20 plaatsen (Access mode)
Connect-VMNetworkAdapter -VMName "SRV-WEB01" -SwitchName "vSwitch-Prod"
Set-VMNetworkAdapterVlan -VMName "SRV-WEB01" -Access -VlanId 20

# Voorbeeld Trunk mode voor een virtuele router-VM (VLAN 20, 30 en 50)
Set-VMNetworkAdapterVlan -VMName "SRV-FW01" -Trunk -AllowedVlanIdList "20,30,50" -NativeVlanId 1
```

## Voorbeeld

Onderstaande uitvoer toont de ingerichte Virtual Switches en de VLAN-configuratie van de VM-netwerkadapters op `SRV-HV01.contoso.local`.

```text output
PS C:\> Get-VMSwitch | Select-Object Name, SwitchType, AllowManagementOS

Name             SwitchType AllowManagementOS
----             ---------- -----------------
vSwitch-Prod     External               False
vSwitch-Internal Internal                True
vSwitch-Lab      Private                False

PS C:\> Get-VMNetworkAdapterVlan -VMName "SRV-WEB01", "SRV-FW01"

VMName    VMNetworkAdapterName Mode   VlanList
------    -------------------- ----   --------
SRV-WEB01 Network Adapter      Access 20
SRV-FW01  Network Adapter      Trunk  1,20,30,50
```

## Veelvoorkomende fouten

- **Verbinding met host kwijt bij aanmaken External switch:** Als je de enige actieve beheer-NIC gebruikt met `-AllowManagementOS $false`, verlies je direct RDP- en WinRM-toegang. Gebruik een aparte NIC of zet `-AllowManagementOS $true` (korte onderbreking van enkele seconden).
- **Geen netwerkverkeer na instellen VLAN-ID:** De fysieke switchpoort staat vaak nog in Access-mode in plaats van Trunk-mode, of het gekozen VLAN is niet toegestaan op de trunk. Controleer de fysieke switchconfiguratie.
- **Dubbele VLAN-tagging (host en gast):** Als je VLAN-tagging zowel op de Hyper-V VM-NIC (`Access`) als binnen het gast-OS instelt, worden pakketten dubbel getagd en gedropt. Configureer tagging op één laag.
- **Vergeten management-VLAN in te stellen:** Wanneer de host zijn beheer-IP deelt met een External switch op een trunkpoort, stel dan ook het management-VLAN in met `Set-VMNetworkAdapterVlan -ManagementOS`.

## Controle achteraf

Controleer de switchkoppelingen en de actieve VLAN-instellingen van alle VM's op de host.

```powershell safe
Get-VMNetworkAdapter -All | Select-Object VMName, Name, SwitchName, MacAddress | Format-Table -AutoSize
Get-VMNetworkAdapterVlan | Select-Object VMName, VMNetworkAdapterName, OperationMode, AccessVlanId, NativeVlanId | Format-Table -AutoSize
```

Controleer in de uitvoer dat elke VM aan de juiste `SwitchName` hangt en dat `OperationMode` en `AccessVlanId` overeenkomen met het netwerkontwerp. Test daarna de connectiviteit vanuit de gast-VM naar de default gateway van dat VLAN.
---
id: wsrv-hyperv-mac-spoofing-dhcp-guard-router-guard
title: Hyper-V VM-netwerkbeveiliging: DHCP Guard, Router Guard en MAC Address Spoofing
category: windows-server
subcategory: Hyper-V
description: Beveilig Hyper-V VM-netwerkadapters tegen ongeautoriseerde DHCP-servers, rogue routers en ongewenste MAC-adreswijzigingen via PowerShell.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, Hyper-V, PowerShell, Beveiliging, Networking]
tags: [hyper-v, dhcp guard, router guard, mac address spoofing, set-vmnetworkadapter, vm beveiliging, netwerkbeveiliging, nested virtualization, windows server]
wp: [P2-K1-W1, P2-K2-W1]
related: [wsrv-hyperv-virtual-switch-external-internal-private, windows-server-hyper-v-set-qos-netwerk, wsrv-hyperv-generation-1-vs-generation-2]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op een gedeelde Hyper-V-host kunnen gecompromitteerde of verkeerd geconfigureerde virtuele machines het hele VLAN verstoren, bijvoorbeeld door per ongeluk een DHCP-service te starten of valse IPv6 Router Advertisements uit te zenden. Met de ingebouwde Layer 2-beveiligingsfuncties op de Hyper-V Virtual Switch blokkeer je dit gedrag direct op de virtuele switchpoort van de VM, voordat het verkeer de rest van het netwerk bereikt.

De drie belangrijkste instellingen op een VM-netwerkadapter zijn DHCP Guard, Router Guard en MAC Address Spoofing. Waar DHCP Guard en Router Guard standaard uit staan en voor vrijwel alle reguliere server-VM's aangezet moeten worden, staat MAC Address Spoofing standaard uit en mag deze alleen bij specifieke scenario's (zoals Network Load Balancing of Nested Virtualization) worden ingeschakeld.

| Instelling | Standaardwaarde | Functie | Wanneer afwijken van standaard |
| --- | --- | --- | --- |
| `DhcpGuard` | `Off` | Blokkeert DHCP-serverantwoorden (DHCPOFFER/ACK) vanaf de VM | Zet op `On` voor alle VM's behalve officiële DHCP-servers |
| `RouterGuard` | `Off` | Blokkeert IPv6 Router Advertisements en Redirects vanaf de VM | Zet op `On` voor alle VM's behalve virtuele routers/firewalls |
| `MacAddressSpoofing` | `Off` | Staat toe dat een VM pakketten met een ander bron-MAC verstuurt | Zet alleen op `On` bij Nested Hyper-V, NLB of virtuele appliances |
| `PortMirroring` | `None` | Kopieert netwerkverkeer van/naar een monitoring-VM | Laat op `None` tenzij IDS/packet capture vereist is |

Door deze instellingen via PowerShell als standaard hardening-stap op te nemen bij het uitrollen van nieuwe VM's, verklein je het aanvalsoppervlak op Layer 2 aanzienlijk zonder extra firewall-overhead in de gast-VM.

## Stappenplan

Controleer eerst de huidige beveiligingsinstellingen op alle VM-netwerkadapters op de Hyper-V-host.

```powershell safe
Get-VMNetworkAdapter -VMName * |
    Select-Object VMName, Name, MacAddressSpoofing, DhcpGuard, RouterGuard, PortMirroring |
    Format-Table -AutoSize
```

Schakel vervolgens `DhcpGuard` en `RouterGuard` in op alle reguliere server-VM's, terwijl je bekende DHCP-servers en virtuele routers uitzondert.

```powershell change admin
$uitzonderingen = @("SRV-DHCP01", "SRV-DC01", "SRV-FW01")

Get-VM | Where-Object { $_.Name -notin $uitzonderingen } | ForEach-Object {
    Set-VMNetworkAdapter -VMName $_.Name `
        -DhcpGuard On `
        -RouterGuard On `
        -MacAddressSpoofing Off
}
```

Moet een specifieke VM wél nested Hyper-V-VM's draaien of als virtuele firewall fungeren, schakel dan gericht `MacAddressSpoofing` in op alleen die adapter.

```powershell change admin
Set-VMNetworkAdapter -VMName "SRV-LAB-NESTED" -MacAddressSpoofing On
```

## Voorbeeld

Onderstaande uitvoer toont de controle van de beveiligingsinstellingen op host `SRV-HV01.contoso.local` na het toepassen van de hardening-regels.

```text output
PS C:\> Get-VMNetworkAdapter -VMName * | Select-Object VMName, MacAddressSpoofing, DhcpGuard, RouterGuard | Format-Table -AutoSize

VMName         MacAddressSpoofing DhcpGuard RouterGuard
------         ------------------ --------- -----------
SRV-APP01                     Off        On          On
SRV-DC01                      Off       Off          On
SRV-DHCP01                    Off       Off          On
SRV-FW01                       On       Off         Off
SRV-LAB-NESTED                 On        On          On
SRV-WEB01                     Off        On          On
```

## Veelvoorkomende fouten

- **DHCP Guard per ongeluk ingeschakeld op een DHCP-server:** Clients in het VLAN krijgen geen IP-adressen meer, terwijl de DHCP-service op de server gezond lijkt. Sluit alle geautoriseerde DHCP-servers altijd expliciet uit.
- **Nested VM's hebben geen netwerkverbinding:** Wanneer je Hyper-V binnen een VM draait, gebruiken de binnenste VM's eigen MAC-adressen. Zonder `-MacAddressSpoofing On` op de buitenste VM dropt de host-switch dit verkeer.
- **NIC Teaming in gast-VM werkt niet:** Windows NIC Teaming (LBFO) binnen een VM vereist `MacAddressSpoofing On` op de gekoppelde VM-netwerkadapters, anders kunnen frames na een failover niet worden verzonden.
- **Instelling alleen op eerste NIC toegepast:** Een VM met meerdere netwerkadapters vereist dat je controleert of alle adapters zijn meegenomen, of dat je met `-Name` specifiek de juiste adapter selecteert.

## Controle achteraf

Verifieer welke VM's afwijken van de beveiligingsbaseline (bijvoorbeeld waar `DhcpGuard` of `RouterGuard` uit staat of waar `MacAddressSpoofing` aan staat).

```powershell safe
Get-VMNetworkAdapter -VMName * |
    Where-Object { $_.DhcpGuard -eq "Off" -or $_.RouterGuard -eq "Off" -or $_.MacAddressSpoofing -eq "On" } |
    Select-Object VMName, Name, MacAddressSpoofing, DhcpGuard, RouterGuard |
    Format-Table -AutoSize
```

Controleer in de uitvoer of elke getoonde uitzondering gedocumenteerd en functioneel noodzakelijk is.
---
id: wsrv-hyperv-integration-services-guest-copy
title: Hyper-V Integration Services en Guest Service Interface beheren
category: windows-server
subcategory: Hyper-V
description: Beheer Hyper-V Integration Services zoals Time Synchronization, Heartbeat en Guest Service Interface en kopieer bestanden naar VM's zonder netwerk met Copy-VMFile.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, Hyper-V, PowerShell, Virtualisatie]
tags: [hyper-v, integration services, guest service interface, copy-vmfile, time synchronization, heartbeat, shutdown, powershell, windows server]
wp: [B1-K2-W1, B1-K2-W2]
related: [wsrv-hyperv-generation-1-vs-generation-2, wsrv-hyperv-export-import-vm-powershell, hyperv-replica-failover-procedure]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Hyper-V Integration Services verzorgen de directe communicatie tussen de Hyper-V-host en het gastbesturingssysteem via de VMBus, onafhankelijk van het reguliere TCP/IP-netwerk. Hierdoor kan de host een VM netjes afsluiten, consistente VSS-back-ups maken, de status controleren via Heartbeat en tijd synchroniseren. Op moderne Windows Server- en Linux-gasten worden de drivers automatisch meegeleverd en via Windows Update of de Linux-kernel bijgewerkt.

Een bijzonder krachtige maar standaard uitgeschakelde functie is de **Guest Service Interface**. Wanneer deze service is ingeschakeld, kun je met `Copy-VMFile` bestanden rechtstreeks vanaf de Hyper-V-host in het bestandssysteem van de VM kopiëren, zelfs wanneer de VM geen netwerkkaart of IP-adres heeft (bijvoorbeeld bij herstelwerkzaamheden of geïsoleerde DMZ-servers).

| Integration Service | Standaardstatus | Functie | Aandachtspunt in productie |
| --- | --- | --- | --- |
| `Operating System Shutdown` | Aan | Netjes afsluiten van gast-OS vanaf host | Altijd aan laten voor host-herstarts |
| `Time Synchronization` | Aan | Synchroniseert gastklok met Hyper-V-host | Op domeincontrollers voorzichtig mee zijn (AD-tijdhiërarchie) |
| `Data Exchange` (KVP) | Aan | Wisselt metadata (OS-versie, IP's) uit met host | Nodig voor rapportage en beheertools |
| `Heartbeat` | Aan | Controleert of gast-OS nog reageert | Gebruikt door Failover Clustering |
| `VSS` (Backup) | Aan | Maakt applicatieconsistente checkpoints/back-ups | Vereist voor host-level back-ups |
| `Guest Service Interface` | Uit | Bestandsoverdracht vanaf host via `Copy-VMFile` | Alleen aanzetten indien nodig (beveiligingsbeleid) |

Let bij Active Directory-domeincontrollers op de `Time Synchronization`-service: laat deze op moderne Windows Server-versies ingeschakeld voor opstart- en herstelmomenten, maar zorg dat de Windows Time Service (`W32Time`) binnen het domein leidend blijft (PDC Emulator synchroniseert met een externe NTP-bron).

## Stappenplan

Bekijk eerst de huidige status van alle Integration Services op een specifieke virtuele machine.

```powershell safe
Get-VMIntegrationService -VMName "SRV-APP01" |
    Select-Object VMName, Name, Enabled, PrimaryStatusDescription |
    Format-Table -AutoSize
```

Schakel vervolgens `Guest Service Interface` in op de doel-VM, zodat je bestanden vanaf de host kunt overzetten zonder netwerkverbinding.

```powershell change admin
Enable-VMIntegrationService -VMName "SRV-APP01" -Name "Guest Service Interface"
```

Kopieer daarna een bestand of script vanaf de Hyper-V-host naar de gast-VM met `Copy-VMFile`. De parameter `-CreateFullPath` maakt de doelmap in de gast-VM aan als die nog niet bestaat.

```powershell change admin
Copy-VMFile -VMName "SRV-APP01" `
    -SourcePath "C:\Beheer\Scripts\NetwerkHerstel.ps1" `
    -DestinationPath "C:\Temp\NetwerkHerstel.ps1" `
    -CreateFullPath `
    -FileSource Host `
    -Force
```

Wil je om beveiligingsredenen de bestandsoverdracht na het onderhoud weer uitschakelen, gebruik dan `Disable-VMIntegrationService`.

```powershell change admin
Disable-VMIntegrationService -VMName "SRV-APP01" -Name "Guest Service Interface"
```

## Voorbeeld

Onderstaande uitvoer toont het inschakelen van de Guest Service Interface en de statuscontrole op host `SRV-HV01.contoso.local`.

```text output
PS C:\> Get-VMIntegrationService -VMName "SRV-APP01" | Select-Object Name, Enabled, PrimaryStatusDescription

Name                    Enabled PrimaryStatusDescription
----                    ------- ------------------------
Guest Service Interface    True OK
Heartbeat                  True OK
Key-Value Pair Exchange    True OK
Shutdown                   True OK
Time Synchronization       True OK
VSS                        True OK

PS C:\> Copy-VMFile -VMName "SRV-APP01" -SourcePath "C:\Beheer\Scripts\NetwerkHerstel.ps1" -DestinationPath "C:\Temp\NetwerkHerstel.ps1" -CreateFullPath -FileSource Host -Verbose
VERBOSE: Performing the operation "Copy-VMFile" on target "SRV-APP01".
```

## Veelvoorkomende fouten

- **`Copy-VMFile` faalt met fout dat de service niet actief is:** Naast het inschakelen op de host moet in de Windows-gast de service `vmicguestinterface` (Hyper-V Guest Service Interface) draaien. Controleer dit in de gast met `Get-Service vmicguestinterface`.
- **Bestand bestaat al op doelpad:** Zonder de parameter `-Force` weigert `Copy-VMFile` een bestaand bestand in de gast-VM te overschrijven.
- **Directory kopiëren met `Copy-VMFile`:** De cmdlet ondersteunt alleen losse bestanden en geen hele mappen in één keer. Pak een map eerst in als `.zip` of loop met `Get-ChildItem` door de bestanden.
- **Tijdverschil op domeincontroller na checkpoint of live migration:** Controleer of de gast-DC zijn tijd synchroniseert via `w32tm /query /source`. Schakel zo nodig alleen de host-tijdprovider in de gast uit via het register in plaats van de volledige Integration Service, of controleer het domeintijdbeleid.

## Controle achteraf

Controleer op de host dat alle vereiste Integration Services de status `OK` rapporteren en of `Guest Service Interface` volgens beleid aan of uit staat.

```powershell safe
Get-VMIntegrationService -VMName "SRV-APP01" |
    Select-Object VMName, Name, Enabled, PrimaryStatusDescription, SecondaryStatusDescription |
    Format-Table -AutoSize
```

Controleer in de uitvoer dat `Heartbeat`, `Shutdown` en `VSS` op `Enabled = True` en `PrimaryStatusDescription = OK` staan.
---
id: wsrv-hyperv-export-import-vm-powershell
title: Hyper-V virtuele machines exporteren, verplaatsen en importeren met PowerShell
category: windows-server
subcategory: Hyper-V
description: Exporteer Hyper-V VM's inclusief configuratie en schijven met Export-VM, controleer compatibiliteit met Compare-VM en importeer ze met Import-VM.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, Hyper-V, PowerShell, Migratie]
tags: [hyper-v, export-vm, import-vm, compare-vm, vm verplaatsen, vm klonen, vmcx, vhdx, virtualisatie, windows server]
wp: [B1-K2-W1, P2-K1-W2]
related: [wsrv-hyperv-generation-1-vs-generation-2, hyperv-replica-failover-procedure, server-migratie-checklist]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met `Export-VM` en `Import-VM` verplaats, archiveer of kloon je complete Hyper-V virtuele machines inclusief hun configuratiebestanden (`.vmcx`/`.vmrs`), virtuele harde schijven (`.vhdx`) en eventuele checkpoints. Dit is vooral handig wanneer je geen gedeelde opslag of Live Migration-verbinding hebt tussen twee losse Hyper-V-hosts, of wanneer je een voorbereide sjabloon-VM wilt overzetten naar een andere omgeving.

Hyper-V kan een VM zowel in uitgeschakelde als in draaiende toestand exporteren. Voor een volledig consistente migratie zonder openstaande transacties verdient het uitschakelen van de VM vóór de export echter de voorkeur. Bij het importeren kies je uit drie importtypen, afhankelijk van of je de VM op dezelfde plek registreert, kopieert met behoud van ID, of als nieuwe kloon met een nieuw VM-ID aanmaakt.

| Importtype | PowerShell-parameters | Behoudt VM-ID | Kopieert bestanden | Gebruikssituatie |
| --- | --- | --- | --- | --- |
| Register in-place | `Import-VM -Path <vmcx>` | Ja | Nee | Bestanden staan al op definitieve schijf van doelhost |
| Restore (kopiëren) | `Import-VM -Path <vmcx> -Copy` | Ja | Ja | Herstel vanaf exportmap naar standaard Hyper-V-paden |
| Copy (nieuwe ID) | `Import-VM -Path <vmcx> -Copy -GenerateNewId` | Nee (nieuw GUID) | Ja | Klonen of uitrollen vanuit een Sysprep-sjabloon |

Voordat je een VM op een andere host importeert, controleer je eventuele hardware- of switchverschillen met `Compare-VM`. Zo voorkom je dat een import mislukt door een ontbrekende Virtual Switch-naam of afwijkende CPU-functies.

## Stappenplan

Controleer eerst de status van de bron-VM en hoeveel schijfruimte de exportmap vereist.

```powershell safe
Get-VM -Name "SRV-APP01" | Select-Object Name, State, Path, ConfigurationLocation
Get-VMHardDiskDrive -VMName "SRV-APP01" | ForEach-Object { Get-VHD -Path $_.Path | Select-Object Path, FileSize, Size }
```

Sluit de VM bij voorkeur netjes af en exporteer deze naar een lokale schijf of netwerkshare.

```powershell change admin
Stop-VM -Name "SRV-APP01"
Export-VM -Name "SRV-APP01" -Path "E:\VM-Exports"
```

Controleer op de doelhost eerst de compatibiliteit van het geëxporteerde `.vmcx`-bestand met `Compare-VM`.

```powershell safe
$vmcx = (Get-ChildItem -Path "E:\VM-Exports\SRV-APP01\Virtual Machines\*.vmcx").FullName
$rapport = Compare-VM -Path $vmcx
$rapport.Incompatibilities | Select-Object MessageId, Message
```

Importeer de VM daarna op de doelhost. In onderstaand voorbeeld wordt de VM gekopieerd naar nieuwe mappen met een nieuw VM-ID (geschikt voor verplaatsing of kloon) en wordt zo nodig de Virtual Switch aangepast.

```powershell change admin
$vmcx = (Get-ChildItem -Path "E:\VM-Exports\SRV-APP01\Virtual Machines\*.vmcx").FullName

Import-VM -Path $vmcx `
    -Copy `
    -GenerateNewId `
    -VirtualMachinePath "D:\Hyper-V\VMs\SRV-APP01" `
    -VhdDestinationPath "D:\Hyper-V\Virtual Hard Disks\SRV-APP01" `
    -SnapshotFilePath "D:\Hyper-V\VMs\SRV-APP01\Snapshots" `
    -SmartPagingFilePath "D:\Hyper-V\VMs\SRV-APP01"

Connect-VMNetworkAdapter -VMName "SRV-APP01" -SwitchName "vSwitch-Prod"
```

## Voorbeeld

Onderstaande uitvoer toont de compatibiliteitscontrole en een geslaagde import op doelhost `SRV-HV02.contoso.local`.

```text output
PS C:\> $rapport = Compare-VM -Path "E:\VM-Exports\SRV-APP01\Virtual Machines\8F4A21C0-12B3-4D56-9E78-0A1B2C3D4E5F.vmcx"
PS C:\> $rapport.Incompatibilities | Select-Object MessageId, Message

MessageId Message
--------- -------
33012     Could not find Ethernet switch 'vSwitch-Old'.

PS C:\> Import-VM -Path "E:\VM-Exports\SRV-APP01\Virtual Machines\8F4A21C0-12B3-4D56-9E78-0A1B2C3D4E5F.vmcx" -Copy -GenerateNewId -VhdDestinationPath "D:\Hyper-V\Virtual Hard Disks\SRV-APP01"

Name      State CPUUsage(%) MemoryAssigned(M) Uptime   Status             Version
----      ----- ----------- ----------------- ------   ------             -------
SRV-APP01 Off   0           0                 00:00:00 Operating normally 10.0
```

## Veelvoorkomende fouten

- **Import mislukt door dubbele VM-ID:** Als je een VM importeert op dezelfde host waar het origineel nog bestaat zonder `-GenerateNewId`, weigert Hyper-V de import. Gebruik `-GenerateNewId` bij het klonen.
- **Klonen van Windows-VM zonder Sysprep:** Wanneer je een geïmporteerde kopie naast het origineel opstart in hetzelfde Active Directory-domein zonder `sysprep /generalize`, ontstaan dubbele machine-SID's en computernaamconflicten.
- **Ontbrekende Virtual Switch op doelhost:** Als de switch-naam op de doelhost afwijkt, rapporteert `Compare-VM` foutcode `33012`. Koppel de VM-NIC via het compatibiliteitsrapport of direct na import met `Connect-VMNetworkAdapter`.
- **Onvoldoende machtigingen op netwerkshare:** De Hyper-V Virtual Machine Management-service (`vmms`) draait onder het computeraccount van de host. Geef bij export/import via SMB het computeraccount (bijvoorbeeld `CONTOSO\SRV-HV02$`) lees- en schrijfrechten op de share en NTFS-map.

## Controle achteraf

Controleer na het importeren de bestandsbestemmingen, de netwerkkoppeling en start de VM op om de werking te verifiëren.

```powershell safe
Get-VM -Name "SRV-APP01" | Select-Object Name, Id, State, Path, ConfigurationLocation
Get-VMHardDiskDrive -VMName "SRV-APP01" | Select-Object VMName, Path
Get-VMNetworkAdapter -VMName "SRV-APP01" | Select-Object VMName, SwitchName, MacAddress
```

Controleer in de uitvoer dat het schijfpad naar de definitieve doelmap wijst (en niet meer naar de exportmap) en dat de juiste Virtual Switch is gekoppeld.
---
id: wsrv-storage-bitlocker-recovery-ad-backup
title: Bestaande BitLocker-herstelsleutels opslaan in Active Directory met PowerShell
category: windows-server
subcategory: Opslag en Beveiliging
description: Sla bestaande 48-cijferige BitLocker-herstelsleutels van Windows Servers achteraf op in Active Directory met Backup-BitLockerKeyProtector en controleer de AD-opslag.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, BitLocker, Active Directory]
tags: [bitlocker, backup-bitlockerkeyprotector, herstelsleutel, active directory, recoverypassword, manage-bde, versleuteling, beveiliging, windows server]
wp: [P2-K1-W1, P2-K2-W1]
related: [windows-server-bitlocker-datavolumes-autounlock, wsrv-backup-system-state-plan-rpo-rto, wsrv-server-overdracht-documentatie-runbook]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer BitLocker op een Windows Server wordt ingeschakeld voordat het juiste Group Policy-beleid actief is, of wanneer de server tijdelijk geen verbinding had met een domeincontroller, wordt de 48-cijferige herstelsleutel niet automatisch in Active Directory opgeslagen. Zonder centrale opslag van deze sleutel leidt een moederbordvervanging, BIOS/UEFI-update of TPM-reset tot permanent gegevensverlies.

Met de PowerShell-cmdlet `Backup-BitLockerKeyProtector` (of het klassieke `manage-bde`) kun je bestaande herstelwachtwoorden achteraf alsnog veilig opslaan als een `msFVE-RecoveryInformation`-childobject onder het computeraccount in Active Directory. Zo blijft de sleutel centraal beschikbaar voor geautoriseerde beheerders zonder dat je het volume opnieuw hoeft te versleutelen.

| Commando / Cmdlet | Doel | Vereiste rechten |
| --- | --- | --- |
| `Get-BitLockerVolume` | Toont versleutelde volumes en hun KeyProtector-ID's | Lokale administrator |
| `Backup-BitLockerKeyProtector` | Schrijft een bestaand `RecoveryPassword` naar AD | Lokale administrator + AD-verbinding |
| `Add-BitLockerKeyProtector -RecoveryPasswordProtector` | Maakt een nieuw 48-cijferig herstelwachtwoord aan als dat ontbreekt | Lokale administrator |
| `manage-bde -protectors -adbackup` | CLI-alternatief voor `Backup-BitLockerKeyProtector` | Lokale administrator |

Let op dat `Backup-BitLockerKeyProtector` alleen het protector-type `RecoveryPassword` naar Active Directory kan back-uppen. Protectors van het type `Tpm` of `ExternalKey` worden niet op deze manier in AD opgeslagen.

## Stappenplan

Controleer eerst op de server welke volumes met BitLocker zijn versleuteld en of er een `RecoveryPassword`-protector aanwezig is.

```powershell safe
Get-BitLockerVolume | Select-Object MountPoint, VolumeStatus, ProtectionStatus, KeyProtector
```

Zoek het ID van de `RecoveryPassword`-protector op en stuur deze naar Active Directory. Onderstaand script verwerkt automatisch alle versleutelde volumes op de server die een herstelwachtwoord hebben.

```powershell change admin
$volumes = Get-BitLockerVolume | Where-Object { $_.ProtectionStatus -eq "On" }

foreach ($vol in $volumes) {
    $recProtectors = $vol.KeyProtector | Where-Object { $_.KeyProtectorType -eq "RecoveryPassword" }

    if (-not $recProtectors) {
        Write-Warning "Geen RecoveryPassword gevonden op $($vol.MountPoint). Maak er eerst een aan."
        Add-BitLockerKeyProtector -MountPoint $vol.MountPoint -RecoveryPasswordProtector | Out-Null
        $recProtectors = (Get-BitLockerVolume -MountPoint $vol.MountPoint).KeyProtector |
            Where-Object { $_.KeyProtectorType -eq "RecoveryPassword" }
    }

    foreach ($prot in $recProtectors) {
        Backup-BitLockerKeyProtector -MountPoint $vol.MountPoint -KeyProtectorId $prot.KeyProtectorId
        Write-Output "Herstelsleutel $($prot.KeyProtectorId) voor $($vol.MountPoint) opgeslagen in AD."
    }
}
```

Als alternatief kun je via Command Prompt direct één specifieke sleutel-ID naar Active Directory schrijven met `manage-bde`.

```cmd change admin
manage-bde -protectors -get C:
manage-bde -protectors -adbackup C: -id "{A1B2C3D4-E5F6-4789-ABCD-0123456789EF}"
```

## Voorbeeld

Onderstaande uitvoer toont het opvragen van de protector en het uitvoeren van de AD-back-up op server `SRV-FS01.contoso.local`.

```text output
PS C:\> (Get-BitLockerVolume -MountPoint "C:").KeyProtector | Select-Object KeyProtectorId, KeyProtectorType

KeyProtectorId                         KeyProtectorType
--------------                         ----------------
{9C12E4B0-71A4-482B-9E31-112233445566} Tpm
{A1B2C3D4-E5F6-4789-ABCD-0123456789EF} RecoveryPassword

PS C:\> Backup-BitLockerKeyProtector -MountPoint "C:" -KeyProtectorId "{A1B2C3D4-E5F6-4789-ABCD-0123456789EF}"

   ComputerName: SRV-FS01

VolumeType      Mount CapacityGB VolumeStatus           Encryption KeyProtector              AutoUnlock Protection
                Point                                   Percentage                           Enabled    Status
----------      ----- ---------- ------------           ---------- ------------              ---------- ----------
OperatingSystem C:         99,45 FullyEncrypted         100        {Tpm, RecoveryPassword}              On
```

## Veelvoorkomende fouten

- **Foutmelding `Access Denied` bij opslaan in AD:** Het computeraccount moet rechten hebben om `msFVE-RecoveryInformation`-objecten onder zichzelf aan te maken (standaard toegestaan voor `SELF`). Controleer of de AD-rechten op de OU niet zijn aangepast.
- **Geen domeincontroller bereikbaar:** Het commando vereist een directe LDAP-verbinding met een schrijfbare domeincontroller. Test de verbinding vooraf met `Test-ComputerSecureChannel`.
- **Verkeerde KeyProtectorId meegegeven:** Als je per ongeluk het ID van de `Tpm`-protector opgeeft in plaats van `RecoveryPassword`, mislukt de back-up. Filter altijd op `KeyProtectorType -eq "RecoveryPassword"`.
- **GPO staat nog niet ingesteld voor toekomstige volumes:** Een eenmalige back-up voorkomt niet dat nieuwe schijven zonder AD-back-up worden versleuteld. Configureer de GPO *Store BitLocker recovery information in Active Directory Domain Services*.

## Controle achteraf

Verifieer vanaf een domeincontroller of beheerwerkstation met de `ActiveDirectory`-module dat het `msFVE-RecoveryInformation`-object daadwerkelijk onder het computeraccount staat (toon voor veiligheid alleen de naam en datum, niet het wachtwoord in logs).

```powershell safe
$computer = Get-ADComputer -Identity "SRV-FS01"
Get-ADObject -Filter "objectClass -eq 'msFVE-RecoveryInformation'" `
    -SearchBase $computer.DistinguishedName `
    -Properties whenCreated, msFVE-RecoveryGuid |
    Select-Object Name, whenCreated
```

Controleer in de uitvoer dat de datum en het eerste deel van de `KeyProtectorId` in de objectnaam overeenkomen met het zojuist geback-upte volume.
---
id: wsrv-storage-ntfs-quotas-vs-fsrm
title: Klassieke NTFS-schijfquota's versus FSRM-mapquota's op Windows File Servers
category: windows-server
subcategory: Opslag en File Services
description: Vergelijk klassieke NTFS-volumequota's met File Server Resource Manager (FSRM) mapquota's en kies de juiste methode voor opslagbeheer op Windows File Servers.
kind: concept
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, NTFS, FSRM, File Server, PowerShell]
tags: [ntfs quota, fsrm, file server resource manager, mapquota, schijfquota, fsutil, get-fsrmquota, file server, opslagbeheer, windows server]
wp: [B1-K2-W1, P2-K1-W1]
related: [windows-server-fsrm-quota-file-screening, wsrv-storage-mount-points-zonder-stationsletter, wsrv-storage-symbolic-links-junctions-mklink]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op een Windows File Server voorkom je met quota's dat één gebruiker of afdeling een volledig datavolume volschrijft en daarmee andere diensten ontregelt. Windows Server biedt hiervoor twee totaal verschillende mechanismen: klassieke NTFS-schijfquota's (ingebouwd in het bestandssysteem) en FSRM-mapquota's (via de rol *File Server Resource Manager*).

Het kernverschil zit in het niveau waarop wordt gemeten. Klassieke NTFS-quota's werken uitsluitend op **volumeniveau per bestandseigenaar (SID)** en tellen de logische bestandsgrootte zonder rekening te houden met mapgrenzen. FSRM-quota's werken op **mapniveau** (bijvoorbeeld `D:\Shares\Financien` of automatisch op elke submap onder `D:\Home`), ondersteunen zowel harde blokkades als zachte meldingen, en kunnen automatisch e-mailwaarschuwingen of PowerShell-scripts starten bij drempelwaarden.

| Kenmerk | Klassieke NTFS-quota's | FSRM-mapquota's |
| --- | --- | --- |
| Reikwijdte | Volledig NTFS-volume | Specifieke map of automatisch elke submap (Auto Apply) |
| Meetmethode | Per gebruiker (NTFS-eigenaar / SID) | Totale inhoud van de map (ongeacht eigenaar) |
| Sjablonen & rapportage | Niet aanwezig | Quota Templates, opslagrapporten en trends |
| Acties bij drempelwaarde | Alleen Event Log-melding of blokkade | E-mail, Event Log, commando/script of rapport |
| Zacht quotum (alleen monitoren) | Ja (zonder afdwingen) | Ja (`-SoftLimit`), ideaal voor monitoring vooraf |
| Extra Windows-rol vereist | Nee (standaard in NTFS) | Ja (`FS-Resource-Manager`) |

Voor moderne bedrijfsomgevingen met afdelingsmappen en gebruikersprofielen is FSRM vrijwel altijd de betere keuze. Klassieke NTFS-quota's blijven alleen relevant wanneer je op één gedeeld volume strikt per individuele gebruiker wilt limiteren zonder FSRM-rol te installeren.

## Stappenplan

Controleer eerst of de FSRM-rol is geïnstalleerd en of er al klassieke NTFS-quota's op het datavolume `D:` actief zijn.

```powershell safe
Get-WindowsFeature -Name FS-Resource-Manager | Select-Object Name, InstallState
fsutil quota query D:
```

Wil je klassieke NTFS-quota's op volume `D:` inschakelen met een waarschuwingsdrempel van 8 GB en een harde limiet van 10 GB (in bytes), gebruik dan `fsutil quota`.

```cmd change admin
fsutil quota enforce D:
fsutil quota modify D: 8589934592 10737418240 CONTOSO\j.devries
```

Voor het voorkeursscenario met FSRM-mapquota's installeer je (indien nodig) de rol en pas je een sjabloon toe op een afdelingsmap of als Auto Apply-quotum op alle gebruikersmappen.

```powershell change admin
# FSRM-rol installeren indien nog niet aanwezig
Install-WindowsFeature -Name FS-Resource-Manager -IncludeManagementTools

# Hard quotum van 20 GB toepassen op afdelingsmap Financien
New-FsrmQuota -Path "D:\Shares\Financien" -Size 20GB -Description "Afdelingsquotum Financien"

# Automatisch een quotum van 5 GB toepassen op elke bestaande en nieuwe submap onder D:\Home
New-FsrmAutoQuota -Path "D:\Home" -Template "5 GB Limit"
```

## Voorbeeld

Onderstaande uitvoer toont het overzicht van actieve FSRM-quota's en het gebruik op bestandsserver `SRV-FS01.contoso.local`.

```text output
PS C:\> Get-FsrmQuota | Select-Object Path, @{N='SizeGB';E={[math]::Round($_.Size/1GB,2)}}, @{N='UsageGB';E={[math]::Round($_.Usage/1GB,2)}}, SoftLimit | Format-Table -AutoSize

Path                SizeGB UsageGB SoftLimit
----                ------ ------- ---------
D:\Home\j.devries        5    1,42     False
D:\Home\m.bakker         5    4,65     False
D:\Shares\Financien     20   12,80     False
```

## Veelvoorkomende fouten

- **Beide quotamechanismen door elkaar gebruiken:** Het combineren van klassieke NTFS-quota's en FSRM-quota's op hetzelfde volume leidt tot verwarrende foutmeldingen (*There is not enough space on the disk*) terwijl één van de twee limieten nog niet bereikt is. Kies consequent één methode per volume.
- **FSRM-quotum wordt niet bijgewerkt op nieuwe submappen:** Als je `New-FsrmQuota` gebruikt in plaats van `New-FsrmAutoQuota`, geldt het quotum alleen voor de bovenliggende map en krijgt een nieuwe gebruikersmap geen eigen limiet.
- **NTFS-eigenaarschap vertekent klassieke quota's:** Wanneer een beheerder bestanden verplaatst of herstelt uit een back-up, worden deze mogelijk op naam van het beheeraccount gezet, waardoor de gebruiker zijn NTFS-quotum lijkt te omzeilen.
- **Geen zacht quotum gebruikt bij eerste invoering:** Het direct afdwingen van een hard quotum op een bestaande map die al boven de limiet zit, blokkeert direct alle schrijfacties. Start bij bestaande shares met `-SoftLimit` om eerst het verbruik te meten.

## Controle achteraf

Controleer het huidige quotaverbruik en eventuele waarschuwingsdrempels met een read-only query.

```powershell safe
Get-FsrmQuota | Select-Object Path, Template, SoftLimit, @{N='PctGebruikt';E={[math]::Round(($_.Usage / $_.Size) * 100, 1)}} | Format-Table -AutoSize
Get-FsrmAutoQuota | Select-Object Path, Template | Format-Table -AutoSize
```

Controleer in de uitvoer of `PctGebruikt` bij kritieke shares onder de 85% blijft en of alle gebruikersmappen onder het juiste sjabloon vallen.
---
id: wsrv-storage-mount-points-zonder-stationsletter
title: Volumes koppelen aan een lege NTFS-map (Mount Points) zonder stationsletter
category: windows-server
subcategory: Opslag en File Services
description: Koppel nieuwe datavolumes aan lege NTFS-mappen (Mount Points) met Add-PartitionAccessPath om de 26-stationsletterlimiet op Windows Server te omzeilen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Storage, NTFS]
tags: [mount point, koppeling, access path, stationsletter, add-partitionaccesspath, ntfs, volume, opslagbeheer, windows server]
wp: [B1-K2-W1, P2-K1-W1]
related: [windows-server-disk-initialiseren-powershell, wsrv-storage-ntfs-quotas-vs-fsrm, wsrv-storage-symbolic-links-junctions-mklink]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows kent standaard maximaal 26 stationsletters (`A:` tot en met `Z:`), waarvan er vaak al enkele bezet zijn door het besturingssysteem, optische stations of netwerkshares. Op SQL-servers, Exchange-servers en grote file servers met tientallen aparte LUN's of datavolumes is dat aantal snel ontoereikend. Met een **Volume Mount Point** koppel je een schijfpartitie rechtstreeks aan een lege map op een bestaand NTFS-volume (bijvoorbeeld `D:\Data\Archief2026`), zonder een stationsletter te verbruiken.

Een bijkomend voordeel is transparante uitbreiding: je kunt een submap binnen een bestaande share of applicatiestructuur op een eigen fysieke schijf of snellere SSD-LUN plaatsen, terwijl het pad voor gebruikers en applicaties identiek blijft. De achterliggende koppeling wordt in NTFS vastgelegd als een reparse point die verwijst naar de unieke Volume GUID.

| Methode | Cmdlet / Tool | Voordeel | Aandachtspunt |
| --- | --- | --- | --- |
| Stationsletter | `Set-Partition -NewDriveLetter` | Herkenbaar en eenvoudig | Maximaal 26 letters op één server |
| Mount Point | `Add-PartitionAccessPath` | Onbeperkt aantal volumes, flexibele mapstructuur | Doelmap moet op NTFS staan en volledig leeg zijn |
| Mount Point beheer (CLI) | `mountvol` | Toont snel alle Volume GUID's en koppelpaden | Let op bij verwijderen van koppelingen (`/D`) |

Houd bij monitoring en back-ups rekening met Mount Points: een standaard vrije-ruimtecontrole op `D:\` ziet niet automatisch de vrije ruimte van het aangekoppelde volume onder `D:\Data\Archief2026`. Monitor elk volume daarom op basis van Volume GUID of Mount Point-pad.

## Stappenplan

Controleer eerst welke schijven en partities beschikbaar zijn en of de nieuwe schijf al is geïnitialiseerd en geformatteerd.

```powershell safe
Get-Disk | Select-Object Number, FriendlyName, PartitionStyle, OperationalStatus, Size | Format-Table -AutoSize
Get-Partition | Select-Object DiskNumber, PartitionNumber, DriveLetter, AccessPaths, Size | Format-Table -AutoSize
```

Maak daarna de lege doelmap aan op een bestaand NTFS-volume, maak (indien het een nieuwe schijf betreft) een partitie aan zonder stationsletter en koppel het volume met `Add-PartitionAccessPath`.

```powershell change admin
# 1. Lege map aanmaken op bestaand NTFS-volume D:
$mountPad = "D:\Data\Archief2026"
New-Item -Path $mountPad -ItemType Directory -Force | Out-Null

# 2. Nieuwe schijf (bijv. Disk 2) initialiseren, partitioneren zonder letter en formatteren
Initialize-Disk -Number 2 -PartitionStyle GPT
$partitie = New-Partition -DiskNumber 2 -UseMaximumSize
Format-Volume -Partition $partitie -FileSystem NTFS -NewFileSystemLabel "Archief2026" -Confirm:$false

# 3. Partitie koppelen aan de lege NTFS-map
Add-PartitionAccessPath -DiskNumber 2 -PartitionNumber $partitie.PartitionNumber -AccessPath $mountPad
```

Wil je later een Mount Point netjes loskoppelen (zonder de gegevens op de schijf te wissen), gebruik dan `Remove-PartitionAccessPath`.

```powershell change admin
Remove-PartitionAccessPath -DiskNumber 2 -PartitionNumber 1 -AccessPath "D:\Data\Archief2026"
```

## Voorbeeld

Onderstaande uitvoer toont de gekoppelde partitie en het overzicht van `mountvol` op bestandsserver `SRV-FS01.contoso.local`.

```text output
PS C:\> Get-Partition -DiskNumber 2 | Select-Object DiskNumber, PartitionNumber, DriveLetter, AccessPaths

DiskNumber PartitionNumber DriveLetter AccessPaths
---------- --------------- ----------- -----------
         2               1             {D:\Data\Archief2026\, \\?\Volume{7f3a19c2-4b88-41e0-9a11-8c2d5e6f7a8b}\}

PS C:\> mountvol D:\Data\Archief2026 /L
    \\?\Volume{7f3a19c2-4b88-41e0-9a11-8c2d5e6f7a8b}\
```

## Veelvoorkomende fouten

- **Doelmap is niet leeg:** `Add-PartitionAccessPath` mislukt als er nog bestanden of verborgen submappen in de doelmap staan. Maak altijd een nieuwe, lege map aan.
- **Bovenliggend volume is geen NTFS:** Mount Points werken alleen op een bovenliggend NTFS-volume (niet op FAT32 of ReFS zonder ondersteuning voor alle scenario's). Controleer het bestandssysteem van de host-schijf met `Get-Volume`.
- **Monitoring mist vollopend Mount Point:** Monitoring-agents die alleen schijven met een `DriveLetter` controleren, slaan Mount Points over. Gebruik `Get-CimInstance Win32_Volume` of `Get-Volume` om alle volumes inclusief Mount Points te bewaken.
- **Host-volume offline maakt alle onderliggende Mount Points onbereikbaar:** Als `D:` offline gaat, zijn alle volumes die onder `D:\Data\...` zijn gemount niet meer via dat pad bereikbaar. Plaats Mount Points op een klein, stabiel root-volume.

## Controle achteraf

Controleer de koppeling, het bestandssysteem en de beschikbare vrije ruimte van het gekoppelde volume.

```powershell safe
Get-CimInstance -ClassName Win32_Volume |
    Where-Object { $_.Name -like "D:\Data\*" } |
    Select-Object Name, Label, FileSystem, @{N='SizeGB';E={[math]::Round($_.Capacity/1GB,2)}}, @{N='FreeGB';E={[math]::Round($_.FreeSpace/1GB,2)}} |
    Format-Table -AutoSize
```

Controleer in de uitvoer dat `Name` het volledige pad `D:\Data\Archief2026\` toont, `FileSystem` op `NTFS` staat en `FreeGB` overeenkomt met de grootte van de nieuwe schijf.
---
id: wsrv-storage-symbolic-links-junctions-mklink
title: NTFS Symbolic Links, Directory Junctions en Hard Links maken met mklink
category: windows-server
subcategory: Opslag en File Services
description: Maak en controleer NTFS Symbolic Links, Directory Junctions en Hard Links op Windows Server met mklink en PowerShell zonder data te dupliceren.
kind: reference
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, NTFS, CMD, PowerShell]
tags: [mklink, symbolic link, symlink, directory junction, hard link, reparse point, ntfs, fsutil, bestandsbeheer, windows server]
wp: [B1-K2-W1, B1-K2-W2]
related: [wsrv-storage-mount-points-zonder-stationsletter, wsrv-storage-ntfs-quotas-vs-fsrm, windows-server-disk-initialiseren-powershell]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij servermigraties, verouderde applicaties met hardcoded paden of het verplaatsen van grote logmappen naar een andere schijf wil je soms een bestand of map op een nieuwe locatie plaatsen terwijl het oude pad blijft werken. NTFS biedt hiervoor drie typen koppelingen die je aanmaakt met het ingebouwde CMD-commando `mklink` of met `New-Item` in PowerShell.

Hoewel Symbolic Links, Directory Junctions en Hard Links op het eerste gezicht op elkaar lijken, verschillen zij sterk in werking, rechten en ondersteuning over volumes en netwerkshares (SMB). Een verkeerde keuze kan ervoor zorgen dat clients over een netwerkshare de koppeling niet kunnen volgen of dat back-upsoftware onbedoeld data dubbel meeneemt.

| Type koppeling | `mklink`-optie | Doeltype | Over meerdere volumes | Ondersteunt UNC-pad | Rechten vereist |
| --- | --- | --- | --- | --- | --- |
| Symbolic Link (bestand) | `mklink <link> <doel>` | Bestand | Ja | Ja | Administrator of `SeCreateSymbolicLinkPrivilege` |
| Symbolic Link (map) | `mklink /D <link> <doel>` | Map | Ja | Ja | Administrator of `SeCreateSymbolicLinkPrivilege` |
| Directory Junction | `mklink /J <link> <doel>` | Map | Ja (alleen lokaal) | Nee | Schrijfrechten in map |
| Hard Link | `mklink /H <link> <doel>` | Bestand | Nee (zelfde NTFS-volume) | Nee | Schrijfrechten in map |

Een belangrijk verschil bij netwerkshares is waar de verwijzing wordt opgelost: een **Directory Junction** wordt aan de serverkant opgelost, waardoor SMB-clients de map transparant kunnen openen. Een **Symbolic Link** wordt standaard aan de clientkant opgelost en kan door het Windows-beleid (`fsutil behavior query SymlinkEvaluation`) voor remote-doelen geblokkeerd zijn.

## Stappenplan

Controleer eerst het huidige Windows-beleid voor het evalueren van Symbolic Links en bekijk bestaande links in de doelmap.

```cmd safe
fsutil behavior query SymlinkEvaluation
dir /AL D:\Applicaties
```

Maak daarna met `mklink` (in een verhoogde Command Prompt) het gewenste type koppeling aan. Zorg ervoor dat het pad `<link>` nog niet bestaat voordat je het commando uitvoert.

```cmd change admin
REM Directory Junction: verplaats logmap van C: naar D: terwijl C:\App\Logs blijft werken
mklink /J "C:\App\Logs" "D:\Logs\App"

REM Symbolic Link naar een map (lokaal of UNC-pad)
mklink /D "D:\Applicaties\Actueel" "D:\Applicaties\Versie-4.2"

REM Hard Link voor een configuratiebestand op hetzelfde NTFS-volume
mklink /H "D:\Applicaties\config-backup.xml" "D:\Applicaties\Versie-4.2\config.xml"
```

In PowerShell kun je dezelfde koppelingen direct aanmaken met `New-Item` en de parameter `-ItemType`.

```powershell change admin
New-Item -ItemType Junction -Path "C:\App\Logs" -Target "D:\Logs\App"
New-Item -ItemType SymbolicLink -Path "D:\Applicaties\Actueel" -Target "D:\Applicaties\Versie-4.2"
New-Item -ItemType HardLink -Path "D:\Applicaties\config-backup.xml" -Target "D:\Applicaties\Versie-4.2\config.xml"
```

## Voorbeeld

Onderstaande uitvoer toont het overzicht van aangemaakte koppelingen en het inspecteren van het reparse point op server `SRV-APP01.contoso.local`.

```text output
C:\> dir /AL D:\Applicaties
 Volume in drive D is Data
 Directory of D:\Applicaties

09-12-2026  14:22    <SYMLINKD>     Actueel [D:\Applicaties\Versie-4.2]

C:\> dir /AL C:\App
 Volume in drive C is System
 Directory of C:\App

09-12-2026  14:20    <JUNCTION>     Logs [D:\Logs\App]

C:\> fsutil reparsepoint query "C:\App\Logs"
Reparse Tag Value : 0xa0000003
Tag value: Microsoft
Tag value: Name Surrogate
Tag value: Mount Point
Substitute Name: \??\D:\Logs\App
Print Name: D:\Logs\App
```

## Veelvoorkomende fouten

- **Verkeerde volgorde van argumenten bij `mklink`:** In tegenstelling tot Linux (`ln -s <doel> <link>`) verwacht `mklink` eerst het nieuwe linkpad en daarna het bestaande doelpad (`mklink /D <link> <doel>`).
- **SMB-clients kunnen Remote-to-Remote Symbolic Links niet openen:** Standaard blokkeert Windows `R2R`-symlinks om beveiligingsredenen. Gebruik binnen een file server bij voorkeur een Directory Junction (`/J`) of pas het beleid gericht aan via GPO.
- **Verwijderen van de inhoud bij opruimen van een link:** Gebruik voor het verwijderen van een Directory Junction of map-symlink `rmdir "C:\App\Logs"` (CMD) of `(Get-Item "C:\App\Logs").Delete()` in PowerShell. Gebruik nooit `Remove-Item -Recurse`, omdat oudere tools of scripts de doelmap kunnen leegmaken.
- **Hard Link mislukt tussen `C:` en `D:`:** Een Hard Link verwijst direct naar dezelfde MFT-record en werkt uitsluitend binnen één en hetzelfde NTFS-volume.

## Controle achteraf

Inventariseer alle Symbolic Links en Junctions in een mappenstructuur met PowerShell om te controleren of alle doelen geldig zijn.

```powershell safe
Get-ChildItem -Path "D:\Applicaties" -Force |
    Where-Object { $_.Attributes -match "ReparsePoint" } |
    Select-Object Name, LinkType, Target |
    Format-Table -AutoSize
```

Controleer in de uitvoer dat `LinkType` (`Junction` of `SymbolicLink`) en `Target` exact overeenkomen met de gewenste bestemmingsmap.
---
id: wsrv-backup-system-state-plan-rpo-rto
title: Back-upstrategie voor Windows Server-rollen met RPO, RTO en hersteltest
category: windows-server
subcategory: Back-up en Continuïteit
description: Ontwerp een gestructureerde back-up- en herstelstrategie voor Windows Server-rollen zoals AD, File, IIS en PKI op basis van RPO, RTO en periodieke hersteltests.
kind: concept
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, Windows Server Backup, PowerShell, Disaster Recovery]
tags: [backup, system state, rpo, rto, disaster recovery, wbadmin, vss, hersteltest, continuiteit, windows server]
wp: [P2-K1-W1, P2-K2-W2]
related: [windows-server-backup-wbadmin, windows-server-vss-writers-diagnose, wsrv-server-overdracht-documentatie-runbook]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een betrouwbare back-upstrategie begint niet bij het installeren van back-upsoftware, maar bij het vaststellen van bedrijfsdoelstellingen per serverrol: **RPO** (Recovery Point Objective: hoeveel data mag maximaal verloren gaan?) en **RTO** (Recovery Time Objective: hoe snel moet de dienst weer online zijn?). Op basis van deze twee waarden bepaal je de back-upfrequentie, retentie, opslaglocatie (volgens de 3-2-1-regel) en de juiste herstelmethode.

Niet elke Windows Server-rol kan op dezelfde manier worden veiliggesteld. Een Active Directory-domeincontroller vereist een consistente **System State-back-up** (inclusief NTDS-database, SYSVOL en register) en mag niet ouder zijn dan de *tombstone lifetime*, terwijl een Certification Authority (PKI) naast System State ook een expliciete back-up van de CA-database en privésleutel vraagt. Een back-up is bovendien pas waardevol wanneer het herstel aantoonbaar en periodiek is getest in een geïsoleerde omgeving.

| Serverrol | Wat back-uppen | Typische RPO | Typische RTO | Specifiek aandachtspunt |
| --- | --- | --- | --- | --- |
| Active Directory (DC) | System State + Bare Metal Recovery (BMR) | 24 uur | 1 - 4 uur | Niet ouder dan tombstone lifetime; let op non-authoritative vs authoritative restore |
| File Server | Datavolumes + NTFS-rechten + FSRM/shares | 1 - 4 uur | 1 - 2 uur | VSS-snapshots combineren met off-site back-up |
| IIS Webserver | Webroot + IIS-configuratie + TLS-certificaten | 24 uur | 1 uur | Exporteer ook gedeelde configuratie en privésleutels |
| AD CS (PKI / CA) | System State + CA-database + CA-certificaat/sleutel | 24 uur (of na uitgifte) | 2 - 4 uur | Bewaar wachtwoord van CA-sleutelback-up offline in kluis |

Combineer dagelijkse geautomatiseerde back-ups altijd met een immutabele of offline kopie (air-gapped) om ransomware-bestendigheid te garanderen.

## Stappenplan

Controleer eerst op de server de status van de Volume Shadow Copy Service (VSS) writers en de huidige Windows Server Backup-samenvatting.

```powershell safe
vssadmin list writers | Select-String -Pattern "Writer name:|State:"
Get-WBSummary | Select-Object LastSuccessfulBackupTime, LastBackupResultHR, NextBackupTime, NumberOfVersions
```

Maak daarna voor een domeincontroller of infrastructuurserver een handmatige System State-back-up naar een dedicated back-upschijf (`E:`) of netwerkdoel met `wbadmin`.

```cmd change admin
wbadmin start systemstatebackup -backupTarget:E: -quiet
```

Voor specifieke rollen zoals IIS of AD CS (PKI) kun je aanvullend een lichte configuratie-export meenemen vóór grote wijzigingen. Gebruik voor het wachtwoord van een CA-sleutelback-up altijd een veilige invoerprompt en nooit een vast wachtwoord in scripts.

```powershell change admin
# IIS-configuratie veiligstellen (vereist module WebAdministration)
Import-Module WebAdministration
Backup-WebConfiguration -Name "PreChange-2026-12-09"

# AD CS (PKI) database en configuratie exporteren (vraagt interactief om wachtwoord voor privésleutel)
certutil -backup "E:\Backups\PKI-2026-12-09"
```

## Voorbeeld

Onderstaande uitvoer toont de controle van beschikbare back-upversies en de status van de laatste back-up op domeincontroller `SRV-DC01.contoso.local`.

```text output
PS C:\> wbadmin get versions -backupTarget:E:
wbadmin 1.0 - Backup command-line tool
(C) Copyright Microsoft Corporation. All rights reserved.

Backup time: 09-12-2026 02:00
Backup target: Fixed Disk labeled BACKUP-DISK(E:)
Version identifier: 12/09/2026-01:00
Can recover: Volume(s), File(s), Application(s), Bare Metal Recovery, System State
Snapshot ID: {4b21d9e0-8812-4c31-a901-77bc34de1102}

PS C:\> Get-WBSummary | Select-Object LastSuccessfulBackupTime, LastBackupResultHR, NumberOfVersions

LastSuccessfulBackupTime LastBackupResultHR NumberOfVersions
------------------------ ------------------ ----------------
09-12-2026 02:14:33                       0               14
```

## Veelvoorkomende fouten

- **Nooit een hersteltest uitgevoerd:** Een groene back-upmelding garandeert niet dat een server binnen de afgesproken RTO opstart. Voer minimaal per kwartaal een test-restore uit op een geïsoleerde Hyper-V Private Switch.
- **VSS-writer in foutstatus:** Wanneer de `NTDS`- of `System Writer` op `Failed` staat, mislukt een consistente System State-back-up. Controleer en herstel VSS-writers altijd eerst.
- **Domeincontroller terugzetten via VM-snapshot:** Het terugdraaien van een oude Hyper-V-checkpoint op een DC zonder VM-GenerationID-ondersteuning kan een USN-rollback veroorzaken. Gebruik altijd een ondersteunde System State- of BMR-restore.
- **Back-up op hetzelfde domein zonder offline kopie:** Als een aanvaller Domain Admin-rechten verkrijgt, kunnen online back-upshares worden versleuteld of gewist. Gebruik aparte beheeraccounts en immutabele opslag.

## Controle achteraf

Controleer na elke back-up of test-restore de recente Windows Backup-logboeken op waarschuwingen en fouten.

```powershell safe
Get-WinEvent -LogName "Microsoft-Windows-Backup" -MaxEvents 10 |
    Select-Object TimeCreated, Id, LevelDisplayName, Message |
    Format-Table -AutoSize -Wrap
```

Controleer in de uitvoer dat Event ID `4` (back-up succesvol voltooid) aanwezig is, dat `LastBackupResultHR` gelijk is aan `0` en documenteer de gemeten hersteltijd (werkelijke RTO) in het hersteltestverslag.
---
id: wsrv-server-overdracht-documentatie-runbook
title: Technisch beheer- en overdrachtsrunbook voor een Windows Server-omgeving opstellen
category: windows-server
subcategory: Beheer en Documentatie
description: Stel een compleet en overdraagbaar technisch beheerrunbook op voor Windows Server en verzamel automatisch de belangrijkste systeemgegevens met PowerShell.
kind: procedure
platform: Windows Server 2022/2025
difficulty: beginner
tech: [Windows Server, PowerShell, Documentatie, ITIL]
tags: [runbook, overdracht, documentatie, inventarisatie, cmdb, beheer, serveroverdracht, continuiteit, powershell, windows server]
wp: [B1-K2-W2, P2-K2-W2]
related: [wsrv-backup-system-state-plan-rpo-rto, server-migratie-checklist, windows-server-decommission-procedure]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een nieuw ingerichte Windows Server-omgeving wordt overgedragen aan een beheerteam of klant, bepaalt de kwaliteit van de documentatie hoe snel incidenten kunnen worden opgelost en hoe veilig wijzigingen worden uitgevoerd. Een goed technisch **beheer- en overdrachtsrunbook** voorkomt afhankelijkheid van mondelinge kennis en vormt een directe brug tussen ontwerp, dagelijks beheer en disaster recovery.

In plaats van servergegevens handmatig over te typen — wat foutgevoelig is en snel veroudert — verzamel je de feitelijke configuratie geautomatiseerd met PowerShell. Denk aan geïnstalleerde rollen, netwerkconfiguratie, schijfindeling, geplande taken en kritieke services. Deze export voeg je samen met de operationele afspraken (zoals onderhoudsvensters, escalatiepaden en herstelprocedures) in één gestructureerd overdrachtsdocument.

| Onderdeel in runbook | Wat leg je vast | Bron / Verificatie |
| --- | --- | --- |
| Serveridentiteit & netwerk | Hostname, FQDN, IP's, VLAN, DNS, gateway, OS-versie | `Get-ComputerInfo`, `Get-NetIPConfiguration` |
| Rollen & afhankelijkheden | Geïnstalleerde Windows Features, applicaties, ketenpartners | `Get-WindowsFeature`, `Get-Service` |
| Opslag & shares | Volumes, Mount Points, SMB-shares, quota's | `Get-Volume`, `Get-SmbShare` |
| Beveiliging & certificaten | Firewallprofielen, lokale admins, verlopen TLS-certificaten | `Get-NetFirewallProfile`, `Get-LocalGroupMember` |
| Continuïteit & beheer | Back-upschema, RPO/RTO, patchvenster, contactpersonen | `Get-WBSummary`, beheerafspraken / CMDB |

Bewaar nooit wachtwoorden, privésleutels of herstelcodes in platte tekst in het runbook zelf. Verwijs voor inloggegevens en BitLocker-herstelsleutels uitsluitend naar de aangewezen wachtwoordkluis of Active Directory.

## Stappenplan

Maak eerst een lokale map aan voor de overdrachtsexport en verzamel met een read-only PowerShell-script de kerngegevens van de server naar overzichtelijke bestanden.

```powershell safe
$exportMap = "C:\Beheer\Overdracht-$env:COMPUTERNAME"
New-Item -Path $exportMap -ItemType Directory -Force | Out-Null

# 1. Systeem- en OS-informatie
Get-ComputerInfo | Select-Object CsName, CsDomain, OsName, OsVersion, OsBuildNumber, CsNumberOfLogicalProcessors, CsTotalPhysicalMemory |
    ConvertTo-Json | Out-File "$exportMap\01-systeem.json" -Encoding UTF8

# 2. Netwerkconfiguratie
Get-NetIPConfiguration | Select-Object InterfaceAlias, IPv4Address, IPv4DefaultGateway, DNSServer |
    Out-File "$exportMap\02-netwerk.txt" -Encoding UTF8

# 3. Geïnstalleerde rollen en features
Get-WindowsFeature | Where-Object { $_.Installed } | Select-Object Name, DisplayName, FeatureType |
    Export-Csv "$exportMap\03-rollen.csv" -NoTypeInformation -Encoding UTF8

# 4. Opslagvolumes en SMB-shares
Get-Volume | Where-Object { $_.DriveLetter -or $_.FileSystemLabel } |
    Select-Object DriveLetter, FileSystemLabel, FileSystem, @{N='SizeGB';E={[math]::Round($_.Size/1GB,2)}}, @{N='FreeGB';E={[math]::Round($_.SizeRemaining/1GB,2)}} |
    Export-Csv "$exportMap\04-volumes.csv" -NoTypeInformation -Encoding UTF8

Get-SmbShare | Select-Object Name, Path, Description |
    Export-Csv "$exportMap\05-shares.csv" -NoTypeInformation -Encoding UTF8
```

Verzamel daarna ook de niet-standaard geplande taken, automatische services en leden van de lokale `Administrators`-groep voor het beveiligingshoofdstuk van het runbook.

```powershell safe
$exportMap = "C:\Beheer\Overdracht-$env:COMPUTERNAME"

Get-ScheduledTask | Where-Object { $_.TaskPath -notlike "\Microsoft\*" } |
    Select-Object TaskName, TaskPath, State |
    Export-Csv "$exportMap\06-geplande-taken.csv" -NoTypeInformation -Encoding UTF8

Get-LocalGroupMember -Group "Administrators" | Select-Object Name, ObjectClass, PrincipalSource |
    Export-Csv "$exportMap\07-lokale-admins.csv" -NoTypeInformation -Encoding UTF8

Get-ChildItem -Path Cert:\LocalMachine\My | Select-Object Subject, NotAfter, Thumbprint |
    Export-Csv "$exportMap\08-certificaten.csv" -NoTypeInformation -Encoding UTF8
```

## Voorbeeld

Onderstaande uitvoer toont de gegenereerde inventarisatiebestanden en een voorbeeld van de rollen- en volume-export op server `SRV-FS01.contoso.local`.

```text output
PS C:\> Get-ChildItem "C:\Beheer\Overdracht-SRV-FS01" | Select-Object Name, Length, LastWriteTime

Name                   Length LastWriteTime
----                   ------ -------------
01-systeem.json           412 09-12-2026 16:05:10
02-netwerk.txt            684 09-12-2026 16:05:11
03-rollen.csv             945 09-12-2026 16:05:14
04-volumes.csv            298 09-12-2026 16:05:15
05-shares.csv             360 09-12-2026 16:05:15
06-geplande-taken.csv     214 09-12-2026 16:05:16
07-lokale-admins.csv      195 09-12-2026 16:05:16
08-certificaten.csv       276 09-12-2026 16:05:17
```

## Veelvoorkomende fouten

- **Gevoelige gegevens in documentatie opnemen:** Wachtwoorden, service-account-hashes of API-sleutels horen nooit in een Word-, PDF- of Markdown-runbook. Gebruik een centrale wachtwoordkluis en vermeld alleen de naam van het kluisitem.
- **Geen herstartvolgorde documenteren:** In omgevingen met afhankelijke servers (bijvoorbeeld AD -> SQL -> Applicatieserver) leidt het ontbreken van een start- en stopvolgorde tot fouten tijdens onderhoudsvensters.
- **Documentatie niet bijwerken na wijzigingen:** Een eenmalig overdrachtsdocument veroudert binnen weken als het geen onderdeel is van het wijzigingsproces (Change Management). Koppel updates aan elke standaardwijziging.
- **Vergeten van certificaten en geplande taken:** Verlopen interne TLS-certificaten en vergeten batch-scripts onder `Task Scheduler` zijn veelvoorkomende oorzaken van onverwachte storingen na een overdracht.

## Controle achteraf

Controleer of alle exportbestanden gevuld zijn en verifieer samen met de ontvangende beheerder of de toegang, monitoring en herstelprocedures werken.

```powershell safe
Get-ChildItem -Path "C:\Beheer\Overdracht-$env:COMPUTERNAME" |
    Select-Object Name, @{N='Gevuld';E={$_.Length -gt 0}} |
    Format-Table -AutoSize
```

Controleer in de uitvoer dat bij elk bestand `Gevuld` op `True` staat, voeg de tabellen samen in het overdrachtsrunbook en ruim tijdelijke exports op de server op zodra ze veilig in de documentatie-omgeving staan.
