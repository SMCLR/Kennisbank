---
id: windows-powershell-get-hotfix-updatehistorie-client
title: Get-HotFix en Windows Update-historie op clients controleren
category: windows
subcategory: PowerShell & Beheer
description: Controleer geinstalleerde Windows-beveiligingsupdates en de volledige updatehistorie op Windows-clients via PowerShell.
kind: command
platform: Windows 10/11, Windows Server 2022/2025
difficulty: beginner
tech: [PowerShell, Windows Update, CIM, WMI, CBS]
tags: [get-hotfix, windows-update, kb-nummer, patchbeheer, updatehistorie, powershell, hotfix, quickfixengineering, wua, clientbeheer, beveiligingsupdates]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W2]
related: [wsrv-troubleshoot-sfc-dism-component-store, event-viewer-get-winevent-wevtutil, windows-powershell-get-package-software-inventaris, gpupdate-gpresult]
status: general
errorcodes: []
source: Microsoft Learn - Get-HotFix (Microsoft.PowerShell.Management) | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/get-hotfix | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik `Get-HotFix` en de Windows Update Agent (WUA) COM-interface wanneer je wilt nagaan welke KB-updates op een werkstation zijn geinstalleerd, of een recente beveiligingspatch ontbreekt, of welke update vlak voor een storing is aangebracht.

## Overzicht van commando's

| Commando of methode | Wat toont het | Beheerder vereist |
| :--- | :--- | :--- |
| `Get-HotFix` | OS-updates en beveiligingspatches uit `Win32_QuickFixEngineering` | Nee (lokaal) |
| `Get-HotFix -Id KB5044284` | Controle op een specifiek KB-nummer | Nee (lokaal) |
| `Get-CimInstance Win32_QuickFixEngineering` | Zelfde databron, maar geschikt voor moderne CIM-sessies op afstand | Ja (op afstand) |
| `Microsoft.Update.Session` (COM) | Volledige Windows Update-historie inclusief drivers, Defender en mislukte pogingen | Nee (lokaal) |

### Lokaal zoeken en sorteren op installatiedatum

```powershell safe
# Alle geinstalleerde OS-updates sorteren van nieuw naar oud
Get-HotFix | Sort-Object -Property InstalledOn -Descending |
    Select-Object HotFixID, Description, InstalledOn, InstalledBy

# Controleren of een specifieke beveiligingsupdate aanwezig is
Get-HotFix -Id KB5044284 -ErrorAction SilentlyContinue
```

### Volledige updatehistorie uitlezen via Windows Update Agent

`Get-HotFix` toont alleen besturingssysteemupdates die via Component-Based Servicing (CBS) zijn geregistreerd. Voor stuurprogramma's, Microsoft Defender-definities en mislukte installaties lees je de WUA-historie uit:

```powershell safe
$session = New-Object -ComObject Microsoft.Update.Session
$searcher = $session.CreateUpdateSearcher()
$count = $searcher.GetTotalHistoryCount()

$searcher.QueryHistory(0, [Math]::Min($count, 15)) |
    Select-Object Date,
        @{Name='Status'; Expression={
            switch ($_.ResultCode) {
                2 { 'Geslaagd' }
                3 { 'Geslaagd met fouten' }
                4 { 'Mislukt' }
                5 { 'Afgebroken' }
                default { "Code $($_.ResultCode)" }
            }
        }},
        Title | Format-Table -AutoSize
```

### Update-status op een werkstation op afstand opvragen

```powershell safe admin
Get-CimInstance -ClassName Win32_QuickFixEngineering -ComputerName WS-01.contoso.local |
    Sort-Object InstalledOn -Descending |
    Select-Object -First 5 PSComputerName, HotFixID, Description, InstalledOn
```

> [!VERIFIEER] In PowerShell 7 werkt `Get-HotFix -ComputerName` niet meer via het oude DCOM-protocol. Gebruik daar `Invoke-Command -ComputerName WS-01 { Get-HotFix }` of `Get-CimInstance -ClassName Win32_QuickFixEngineering -ComputerName WS-01` via WinRM.

## Voorbeeld

```text output
PS C:\> Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 4 HotFixID, Description, InstalledOn, InstalledBy

HotFixID  Description     InstalledOn         InstalledBy
--------  -----------     -----------         -----------
KB5046617 Security Update 14-11-2026 00:00:00 NT AUTHORITY\SYSTEM
KB5045934 Update          14-11-2026 00:00:00 NT AUTHORITY\SYSTEM
KB5044284 Security Update 10-10-2026 00:00:00 NT AUTHORITY\SYSTEM
KB5043080 Security Update 12-09-2026 00:00:00 NT AUTHORITY\SYSTEM
```

## Veelvoorkomende fouten

- **Verwachten dat alle updates in `Get-HotFix` staan**: Driver-updates, Microsoft Office-updates en Defender-updates verschijnen niet in `Win32_QuickFixEngineering`. Controleer daarvoor altijd de WUA-historie.
- **Lege `InstalledOn`-waarde bij oudere of geslipstreamde updates**: Sommige basisupdates uit het installatie-image hebben geen geldige datum, waardoor sorteren onverwacht kan uitpakken; filter eventueel met `Where-Object { $_.InstalledOn }`.
- **Toegang geweigerd op een remote client**: `Get-CimInstance -ComputerName` vereist WinRM-toegang (poort 5985) en beheerrechten op het doelwerkstation `WS-01.contoso.local`.
- **Vergeten een herstartstatus te controleren**: Een update kan in de WUA-historie op geslaagd staan, maar pas actief worden na een herstart van de client.

## Controle achteraf

Controleer na het installeren of uitrollen van patches of het verwachte KB-nummer aanwezig is en of de client nog wacht op een herstart:

```powershell safe
Get-HotFix -Id KB5046617 | Select-Object HotFixID, InstalledOn
Test-Path 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Component Based Servicing\RebootPending'
```
---
id: windows-powershell-test-netconnection-client-diagnose
title: Test-NetConnection voor netwerk- en poortdiagnose op clients
category: windows
subcategory: PowerShell & Netwerk
description: Test bereikbaarheid, TCP-poorten, DNS-omzetting en routering vanaf Windows-clients met Test-NetConnection.
kind: troubleshooting
platform: Windows 10/11, Windows Server 2022/2025
difficulty: beginner
tech: [PowerShell, TCP/IP, DNS, ICMP, NetTCPIP]
tags: [test-netconnection, tnc, poorttest, ping, traceroute, netwerkdiagnose, powershell, tcp-port, firewall, connectiviteit, clientbeheer]
wp: [B1-K1-W2, B1-K2-W2, P2-K2-W1]
related: [windows-powershell-get-netadapter-dnsclient-beheer, ipconfig-ip-configuratie, cmd-basiscommandos-naslag, event-viewer-get-winevent-wevtutil]
status: general
errorcodes: []
source: Microsoft Learn - Test-NetConnection (NetTCPIP) | https://learn.microsoft.com/en-us/powershell/module/nettcpip/test-netconnection | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik `Test-NetConnection` (alias `tnc`) bij netwerkstoringen op een client om in een stap DNS-resolutie, ICMP-ping, specifieke TCP-poorten en de netwerkroute naar een server te testen zonder losse tools zoals `telnet` te hoeven installeren.

## Belangrijkste parameters

| Parameter | Functie | Voorbeeldgebruik |
| :--- | :--- | :--- |
| `-ComputerName` | Doelhost (FQDN of IP-adres) | `tnc SRV-01.contoso.local` |
| `-Port` | Test een specifieke TCP-poort | `-Port 443` of `-Port 3389` |
| `-CommonTCPPort` | Gebruik een bekende dienstnaam (`HTTP`, `RDP`, `SMB`, `WINRM`) | `-CommonTCPPort SMB` |
| `-TraceRoute` | Toont elke router-hop tot aan de bestemming | `-TraceRoute` |
| `-InformationLevel Detailed` | Toont extra DNS-, interface- en bronadresgegevens | `-InformationLevel Detailed` |
| `-DiagnoseRouting` | Toont welke route en uitgaande interface Windows kiest | `-DiagnoseRouting` |

### Poortbereikbaarheid en gedetailleerde diagnose uitvoeren

```powershell safe
# TCP-poort 445 (SMB) op bestandsserver testen
Test-NetConnection -ComputerName SRV-01.contoso.local -Port 445

# Gedetailleerde uitvoer inclusief gebruikte netwerkadapter en bron-IP
Test-NetConnection -ComputerName 10.20.10.5 -Port 3389 -InformationLevel Detailed

# Routeringspad naar een server in een ander subnet controleren
Test-NetConnection -ComputerName SRV-01.contoso.local -TraceRoute
```

### Meerdere kritieke poorten in een keer testen

Handig wanneer een gebruiker meldt dat aanmelden, netwerkschijven of applicaties op `SRV-01.contoso.local` niet werken:

```powershell safe
$ports = @(53, 88, 389, 445, 3389)
$ports | ForEach-Object {
    $res = Test-NetConnection -ComputerName SRV-01.contoso.local -Port $_ -WarningAction SilentlyContinue
    [PSCustomObject]@{
        Target = $res.ComputerName
        Port   = $_
        Open   = $res.TcpTestSucceeded
        Source = $res.SourceAddress.IPAddress
    }
} | Format-Table -AutoSize
```

> [!VERIFIEER] `Test-NetConnection` maakt deel uit van de Windows-module `NetTCPIP` en ondersteunt alleen ICMP en TCP, geen UDP-poorten zoals DNS-UDP of SNMP. In PowerShell 7 op Windows werkt de cmdlet via Windows PowerShell-compatibiliteit.

## Voorbeeld

```text output
PS C:\> Test-NetConnection -ComputerName SRV-01.contoso.local -Port 445 -InformationLevel Detailed

ComputerName            : SRV-01.contoso.local
RemoteAddress           : 10.20.10.5
RemotePort              : 445
NameResolutionResults   : 10.20.10.5
MatchingIPsecRules      :
NetworkIsolationContext : Private Network
InterfaceAlias          : Ethernet0
SourceAddress           : 10.20.10.42
NetRoute (NextHop)      : 0.0.0.0
TcpTestSucceeded        : True
```

## Veelvoorkomende fouten

- **Ping faalt maar de dienst werkt wel**: Wanneer ICMP door een firewall wordt geblokkeerd, geeft een kale `Test-NetConnection` een fout terwijl `-Port 443` of `-Port 445` gewoon `TcpTestSucceeded : True` teruggeeft.
- **UDP-diensten proberen te testen**: Met `-Port 53` test je TCP/53; een geslaagde of mislukte test zegt niet alles over UDP/53. Gebruik voor DNS-verkeer liever `Resolve-DnsName`.
- **Verkeerde interface bij VPN of dual-NIC**: Kijk bij onverwachte timeouts altijd naar `InterfaceAlias` en `SourceAddress` om te zien of het verkeer via het bedrijfsnetwerk, wifi of een VPN-tunnel vertrekt.
- **DNS-probleem verwarren met firewall-blokkade**: Als `NameResolutionResults` leeg blijft, faalt de naamomzetting nog voordat een TCP-verbinding wordt opgebouwd; test dan direct op het IP-adres `10.20.10.5`.

## Controle achteraf

Bevestig na een firewall- of routewijziging dat zowel de naamomzetting als de vereiste TCP-poort direct `True` teruggeeft:

```powershell safe
(Test-NetConnection -ComputerName SRV-01.contoso.local -Port 445 -WarningAction SilentlyContinue).TcpTestSucceeded
```
---
id: windows-powershell-get-netadapter-dnsclient-beheer
title: Netwerkadapters, IP-configuratie en DNS-client beheren met PowerShell
category: windows
subcategory: PowerShell & Netwerk
description: Inspecteer en configureer netwerkadapters, IP-adressen en DNS-instellingen op Windows-clients met NetAdapter, NetTCPIP en DnsClient.
kind: command
platform: Windows 10/11, Windows Server 2022/2025
difficulty: gemiddeld
tech: [PowerShell, NetAdapter, NetTCPIP, DnsClient, TCP/IP]
tags: [get-netadapter, get-netipconfiguration, set-dnsclientserveraddress, clear-dnsclientcache, resolve-dnsname, netwerkkaart, dns-client, powershell, ipv4, netwerkbeheer]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W2]
related: [windows-powershell-test-netconnection-client-diagnose, ipconfig-ip-configuratie, gpupdate-gpresult, cmd-basiscommandos-naslag]
status: general
errorcodes: []
source: Microsoft Learn - NetAdapter en DnsClient Modules | https://learn.microsoft.com/en-us/powershell/module/netadapter/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik de PowerShell-modules `NetAdapter`, `NetTCPIP` en `DnsClient` om op gestructureerde wijze netwerkkaarten, IPv4/IPv6-adressen en DNS-servers uit te lezen of aan te passen. Anders dan `ipconfig` leveren deze cmdlets directe objecten op die je kunt filteren, loggen en automatiseren.

## Veelgebruikte cmdlets voor adapter en DNS

| Cmdlet | Module | Functie |
| :--- | :--- | :--- |
| `Get-NetAdapter` | `NetAdapter` | Toont fysieke en virtuele adapters, status, linksnelheid en MAC-adres |
| `Get-NetIPConfiguration` | `NetTCPIP` | Overzicht van IP-adres, standaardgateway en DNS-servers per interface |
| `Get-DnsClientServerAddress` | `DnsClient` | Toont geconfigureerde DNS-servers voor IPv4 en IPv6 |
| `Set-DnsClientServerAddress` | `DnsClient` | Stelt vaste DNS-servers in of zet terug naar DHCP (`-ResetServerAddresses`) |
| `Clear-DnsClientCache` | `DnsClient` | Leegt de lokale DNS-cache (vervanger van `ipconfig /flushdns`) |
| `Resolve-DnsName` | `DnsClient` | Voert gerichte DNS-queries uit inclusief recordtype en specifieke DNS-server |

### Huidige adapter- en DNS-status uitlezen

```powershell safe
# Actieve netwerkadapters met linksnelheid en MAC-adres bekijken
Get-NetAdapter | Where-Object Status -eq 'Up' |
    Select-Object Name, InterfaceDescription, Status, LinkSpeed, MacAddress

# Volledige IP- en DNS-configuratie van de actieve adapter
Get-NetIPConfiguration -InterfaceAlias 'Ethernet0'

# Specifiek IPv4 DNS-servers controleren
Get-DnsClientServerAddress -InterfaceAlias 'Ethernet0' -AddressFamily IPv4
```

### DNS-servers aanpassen, cache legen en adapter herstarten

```powershell change admin
# Statische interne DNS-servers instellen op Ethernet0
Set-DnsClientServerAddress -InterfaceAlias 'Ethernet0' -ServerAddresses ('10.20.10.5', '10.20.10.6')

# Terugzetten naar automatisch via DHCP indien gewenst
# Set-DnsClientServerAddress -InterfaceAlias 'Ethernet0' -ResetServerAddresses

# Lokale DNS-cache legen en opnieuw registreren in Active Directory DNS
Clear-DnsClientCache
Register-DnsClient

# Alleen bij vastgelopen link: netwerkadapter herstarten (verbreekt verbinding kort)
Restart-NetAdapter -Name 'Ethernet0'
```

> [!VERIFIEER] Het aanpassen van DNS-servers of herstarten van een adapter op een remote client via WinRM kan je eigen beheersessie direct verbreken. Test wijzigingen eerst lokaal of plan een terugvalscript bij extern beheer.

## Voorbeeld

```text output
PS C:\> Get-NetIPConfiguration -InterfaceAlias 'Ethernet0'

InterfaceAlias       : Ethernet0
InterfaceIndex       : 12
InterfaceDescription : Intel(R) Ethernet Connection I219-LM
NetProfile.Name      : contoso.local
IPv4Address          : 10.20.10.42
IPv4DefaultGateway   : 10.20.10.1
DNSServer            : 10.20.10.5
                       10.20.10.6
```

## Veelvoorkomende fouten

- **Verkeerde `InterfaceAlias` gebruiken**: Op Nederlandstalige of gelokaliseerde installaties heet de adapter soms `Ethernet` of `Wi-Fi` in plaats van `Ethernet0`; vraag altijd eerst de exacte naam op met `Get-NetAdapter`.
- **Publieke DNS-server naast domein-DNS instellen**: Een externe DNS-server zoals `8.8.8.8` als tweede DNS op een domeinclient veroorzaakt vertraagde of mislukte Active Directory-aanmeldingen voor `contoso.local`.
- **IPv6-DNS over het hoofd zien**: Als DHCPv6 een andere DNS-server uitdeelt dan IPv4, kan Windows eerst via IPv6 resolven. Controleer altijd beide adresfamilies.
- **Zonder verhoogde rechten aanpassen**: `Set-DnsClientServerAddress` en `Restart-NetAdapter` mislukken met toegang geweigerd als PowerShell niet als Administrator is gestart.

## Controle achteraf

Verifieer dat de ingestelde DNS-server daadwerkelijk antwoordt op interne domeinnamen:

```powershell safe
Get-DnsClientServerAddress -InterfaceAlias 'Ethernet0' -AddressFamily IPv4
Resolve-DnsName -Name SRV-01.contoso.local -Server 10.20.10.5 -Type A
```
---
id: windows-powershell-get-volume-partition-schijfbeheer
title: Schijven, partities en volumes beheren met PowerShell Storage
category: windows
subcategory: PowerShell & Opslag
description: Inspecteer, initialiseer, partitioneer, formatteer en vergroot schijven en volumes in Windows met de Storage-module.
kind: command
platform: Windows 10/11, Windows Server 2022/2025
difficulty: gemiddeld
tech: [PowerShell, Storage Module, NTFS, GPT, ReFS]
tags: [get-volume, get-partition, get-disk, initialize-disk, new-partition, format-volume, resize-partition, schijfbeheer, powershell, opslag, storage]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W1]
related: [windows-diskpart-schijfbeheer, windows-bitlocker-schijfversleuteling, ntfs-rechten-icacls, windows-opstartproblemen-bcdedit-winre]
status: general
errorcodes: []
source: Microsoft Learn - Storage Module voor Windows PowerShell | https://learn.microsoft.com/en-us/powershell/module/storage/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik de ingebouwde PowerShell `Storage`-module (`Get-Disk`, `Get-Partition`, `Get-Volume`) om vrije schijfruimte en schijfgezondheid te controleren, nieuwe dataschijven scriptbaar in te richten of bestaande NTFS-partities uit te breiden zonder de grafische interface `diskmgmt.msc` of interactieve `diskpart`-scripts.

## Hiërarchie en belangrijkste cmdlets

| Laag | Uitlezen | Beheren / wijzigen |
| :--- | :--- | :--- |
| Fysieke schijf | `Get-Disk` | `Initialize-Disk`, `Clear-Disk`, `Set-Disk` |
| Partitie | `Get-Partition`, `Get-PartitionSupportedSize` | `New-Partition`, `Resize-Partition`, `Remove-Partition` |
| Volume (bestandssysteem) | `Get-Volume` | `Format-Volume`, `Repair-Volume`, `Optimize-Volume` |

### Huidige schijven, partities en vrije ruimte controleren

```powershell safe
# Alle schijven met status, partitiestijl en grootte
Get-Disk | Select-Object Number, FriendlyName, OperationalStatus, PartitionStyle,
    @{Name='SizeGB'; Expression={[math]::Round($_.Size / 1GB, 1)}}

# Volumes met stationsletter, status en resterende vrije ruimte
Get-Volume | Where-Object DriveLetter |
    Select-Object DriveLetter, FileSystemLabel, FileSystemType, HealthStatus,
        @{Name='FreeGB'; Expression={[math]::Round($_.SizeRemaining / 1GB, 1)}},
        @{Name='TotalGB'; Expression={[math]::Round($_.Size / 1GB, 1)}}
```

### Nieuwe dataschijf initialiseren, partitioneren en formatteren

```powershell change admin
# Voorbeeld voor een nieuwe lege schijf met nummer 1 (controleer eerst met Get-Disk!)
Initialize-Disk -Number 1 -PartitionStyle GPT -PassThru |
    New-Partition -DriveLetter D -UseMaximumSize |
    Format-Volume -FileSystem NTFS -NewFileSystemLabel 'Data' -Confirm:$false
```

### Bestaande partitie veilig vergroten na schijfuitbreiding

```powershell change admin
# Maximale ondersteunde grootte opvragen en direct toepassen op station D:
$maxSize = (Get-PartitionSupportedSize -DriveLetter D).SizeMax
Resize-Partition -DriveLetter D -Size $maxSize
```

> [!VERIFIEER] `Format-Volume` en `Clear-Disk` wissen alle gegevens op het doelvolume of de doelschijf onherroepelijk. Controleer het juiste schijfnummer altijd eerst met `Get-Disk` en gebruik waar mogelijk `-WhatIf` bij destructieve cmdlets.

## Voorbeeld

```text output
PS C:\> Get-Volume | Where-Object DriveLetter | Select-Object DriveLetter, FileSystemLabel, FileSystemType, HealthStatus, @{N='FreeGB';E={[math]::Round($_.SizeRemaining/1GB,1)}}

DriveLetter FileSystemLabel FileSystemType HealthStatus FreeGB
----------- --------------- -------------- ------------ ------
C           Windows         NTFS           Healthy        84.2
D           Data            NTFS           Healthy       199.7
```

## Veelvoorkomende fouten

- **Verkeerde schijf initialiseren of formatteren**: Schijfnummers kunnen na hardwarewijzigingen verschuiven; filter liever op `PartitionStyle -eq 'RAW'` voordat je `Initialize-Disk` uitvoert.
- **Partitie niet kunnen uitbreiden door herstelpartitie**: Wanneer er op dezelfde schijf een Windows Recovery-partitie direct achter `C:` staat, geeft `Get-PartitionSupportedSize` geen extra ruimte terug omdat niet-toegewezen ruimte aaneengesloten moet zijn.
- **Online-scan vergeten bij `HealthStatus` niet-Healthy**: Als een volume op `Warning` staat, kun je eerst zonder downtime scannen met `Repair-Volume -DriveLetter D -Scan` voordat je een offline reparatie inplant.
- **Te kleine MBR-limiet kiezen**: Gebruik voor moderne systemen en schijven groter dan 2 TB altijd `-PartitionStyle GPT` in plaats van `MBR`.

## Controle achteraf

Controleer na het aanmaken of uitbreiden van een volume de nieuwe capaciteit, het bestandssysteem en de gezondheidsstatus:

```powershell safe admin
Get-Volume -DriveLetter D | Select-Object DriveLetter, FileSystemLabel, FileSystemType, HealthStatus, Size, SizeRemaining
Repair-Volume -DriveLetter D -Scan
```
---
id: windows-powershell-get-package-software-inventaris
title: Geinstalleerde software inventariseren met Get-Package en het register
category: windows
subcategory: PowerShell & Beheer
description: Inventariseer geinstalleerde applicaties op Windows-clients met Get-Package, het Uninstall-register en winget voor audits en beheer.
kind: reference
platform: Windows 10/11, Windows Server 2022/2025
difficulty: gemiddeld
tech: [PowerShell, PackageManagement, MSI, Windows Registry, winget]
tags: [get-package, software-inventaris, applicatiebeheer, powershell, packagemanagement, msi, uninstall-register, winget, csv-export, audit, clientbeheer]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W2]
related: [windows-powershell-get-hotfix-updatehistorie-client, services-processen-beheren, event-viewer-get-winevent-wevtutil, gpupdate-gpresult]
status: general
errorcodes: []
source: Microsoft Learn - Get-Package (PackageManagement) | https://learn.microsoft.com/en-us/powershell/module/packagemanagement/get-package | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik `Get-Package` of een directe query op de `Uninstall`-registersleutels wanneer je snel wilt inventariseren welke applicaties en versies op een Windows-werkstation zijn geinstalleerd, bijvoorbeeld voor licentiebeheer, kwetsbaarheidsonderzoek of migratievoorbereiding.

## Vergelijking van inventarisatiemethoden

| Methode | Bereik | Aandachtspunt |
| :--- | :--- | :--- |
| `Get-Package -ProviderName Programs,msi` | Traditionele Win32- en MSI-programma's | Snel en veilig; werkt standaard in Windows PowerShell 5.1 |
| `Uninstall`-registersleutels (HKLM + HKCU) | 64-bits, 32-bits en per-gebruiker apps | Meest volledig en werkt in zowel PowerShell 5.1 als PowerShell 7 |
| `winget list` | Win32, MSI, MSIX en Store-apps | Toont ook beschikbare updates; vereist App Installer |
| `Get-CimInstance Win32_Product` | Alleen MSI-pakketten | **Vermijden**: triggert een MSI-consistentiecontrole op elk pakket |

### Software opvragen met Get-Package en exporteren naar CSV

```powershell safe
# Alle geinstalleerde desktop-applicaties en MSI-pakketten tonen
Get-Package -ProviderName Programs, msi |
    Select-Object Name, Version, ProviderName |
    Sort-Object Name

# Zoeken op naam en exporteren voor rapportage
Get-Package -Name '*7-Zip*', '*Visual Studio*' -ErrorAction SilentlyContinue |
    Select-Object Name, Version, ProviderName |
    Export-Csv -Path 'C:\Temp\software-WS-01.csv' -NoTypeInformation -Encoding UTF8
```

### Volledige inventaris via het Windows-register (64-bits, 32-bits en gebruiker)

```powershell safe
$paths = @(
    'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*',
    'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*',
    'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*'
)

Get-ItemProperty -Path $paths -ErrorAction SilentlyContinue |
    Where-Object { $_.DisplayName } |
    Select-Object DisplayName, DisplayVersion, Publisher, InstallDate |
    Sort-Object DisplayName -Unique
```

> [!VERIFIEER] In PowerShell 7 zijn de `Programs`- en `msi`-providers van `Get-Package` standaard niet meer beschikbaar. Gebruik in PowerShell 7 daarom de `Uninstall`-registermethode of `winget list` voor een consistente inventarisatie.

## Voorbeeld

```text output
PS C:\> Get-Package -ProviderName Programs, msi | Select-Object -First 4 Name, Version, ProviderName | Format-Table -AutoSize

Name                        Version       ProviderName
----                        -------       ------------
7-Zip 24.08 (x64)           24.08         Programs
Google Chrome               130.0.6723.92 msi
Microsoft Edge              130.0.2849.68 Programs
Notepad++ (64-bit x64)      8.7.1         Programs
```

## Veelvoorkomende fouten

- **`Win32_Product` gebruiken voor inventarisatie**: Deze WMI-klasse start op de achtergrond een MSI-verificatie en mogelijke reparatie van alle geinstalleerde MSI-pakketten, wat logboeken vult en applicaties kan verstoren.
- **32-bits of per-gebruiker software missen**: Als je alleen `HKLM:\SOFTWARE\...\Uninstall` uitleest, mis je 32-bits apps in `WOW6432Node` en gebruikersinstallaties (zoals Teams of VS Code User Setup) onder `HKCU`.
- **MSIX- en Store-apps over het hoofd zien**: Moderne UWP/MSIX-pakketten staan niet in `Get-Package -ProviderName Programs`; gebruik daarvoor aanvullend `Get-AppxPackage`.
- **CSV-export openen zonder juiste codering**: Gebruik `-NoTypeInformation -Encoding UTF8` zodat het CSV-bestand schoon in Excel of een CMDB kan worden ingelezen.

## Controle achteraf

Controleer na het exporteren dat het rapport is aangemaakt, regels bevat en de verwachte versienummers toont:

```powershell safe
$csv = Import-Csv -Path 'C:\Temp\software-WS-01.csv'
"Aantal gevonden applicaties: $($csv.Count)"
$csv | Select-Object -First 5
```
