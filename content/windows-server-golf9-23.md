---
id: wsrv-sql-windows-server-best-practices
title: Windows Server voorbereiden voor SQL Server: NTFS 64 KB, LPIM en Instant File Initialization
category: windows-server
subcategory: SQL Server
description: Bereid Windows Server optimaal voor op SQL Server met 64 KB NTFS-allocatie-eenheden, Lock Pages in Memory, Instant File Initialization en het High Performance energieprofiel.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, SQL Server, NTFS]
tags: [sql server, ntfs, 64kb, allocation unit size, lpim, instant file initialization, secedit, powercfg, performance, windows server]
wp: [B1-K2-W1, P2-K1-W1]
related: [windows-server-disk-initialiseren-powershell, wsrv-sql-service-accounts-gmsa-spn, wsrv-sql-firewall-poorten-browser-service]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een standaard Windows Server-installatie is afgestemd op algemeen gebruik en niet op de intensieve schijf- en geheugenbelasting van Microsoft SQL Server. Zonder gerichte voorbereiding op besturingssysteemniveau ontstaan al snel knelpunten zoals gesplitste I/O-operaties, onnodige vertraging bij het groeien van databasebestanden en het wegswappen van de SQL-bufferpool naar het wisselbestand.

Door datavolumes te formatteren met een NTFS-allocatie-eenheid van 64 KB sluit het bestandssysteem direct aan op de SQL Server-extentgrootte van 64 KB (acht pagina's van 8 KB). Daarnaast voorkom je met het recht **Lock Pages in Memory** (`SeLockMemoryPrivilege`) dat Windows actief SQL-geheugen naar schijf wegschrijft, en versnel je met **Perform Volume Maintenance Tasks** (`SeManageVolumePrivilege`, ook wel Instant File Initialization genoemd) het aanmaken en automatisch uitbreiden van `.mdf`- en `.ndf`-bestanden.

| Instelling | Windows-onderdeel | Aanbevolen waarde | Effect op SQL Server |
| --- | --- | --- | --- |
| NTFS-allocatie-eenheid | Data-, Log- en TempDB-volumes | `65536` bytes (64 KB) | Voorkomt gesplitste I/O bij lezen/schrijven van SQL-extents |
| Instant File Initialization | `SeManageVolumePrivilege` | Toegekend aan SQL-serviceaccount | Slaat zero-initialization over bij groei van databestanden |
| Lock Pages in Memory (LPIM) | `SeLockMemoryPrivilege` | Toegekend aan SQL-serviceaccount | Voorkomt paging van de SQL Server-bufferpool |
| Energieprofiel | `powercfg` | High Performance (`8c5e7fda-...`) | Voorkomt CPU-throttling tijdens piekbelasting |

Scheid bij voorkeur het besturingssysteem (`C:`), databestanden (`D:`), transactielogs (`L:`) en `tempdb` (`T:`) op aparte volumes zodat I/O-patronen elkaar niet hinderen.

## Stappenplan

Controleer eerst de huidige volumes, hun clustergrootte en het actieve energieprofiel op de server.

```powershell safe
Get-Volume | Where-Object { $_.DriveLetter } |
    Select-Object DriveLetter, FileSystemLabel, FileSystem, AllocationUnitSize, SizeRemaining

powercfg /getactivescheme
```

Formatteer de nieuwe schijven voor SQL-data, transactielogs en `tempdb` met een NTFS-allocatie-eenheid van 64 KB (`65536` bytes) en schakel het energieprofiel over naar High Performance. Vervang de schijfnummers door de juiste ongebruikte schijven uit `Get-Disk`.

```powershell change admin
# Voorbeeld voor datavolume op Disk 1 (pas schijfnummer en letter aan)
Initialize-Disk -Number 1 -PartitionStyle GPT
New-Partition -DiskNumber 1 -UseMaximumSize -DriveLetter D |
    Format-Volume -FileSystem NTFS -AllocationUnitSize 65536 -NewFileSystemLabel "SQL_Data" -Confirm:$false

# Energieprofiel instellen op High Performance
powercfg /setactive 8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c
```

Ken vervolgens de gebruikersrechten `SeManageVolumePrivilege` (Instant File Initialization) en `SeLockMemoryPrivilege` (LPIM) toe aan het SQL Server-serviceaccount (bijvoorbeeld het gMSA `CONTOSO\gmsa-sql01$`) via `secedit`. Exporteer eerst het huidige beleid, voeg de rechten toe en importeer het bestand terug.

```powershell change admin
$cfgPad = "C:\Temp\secpol.cfg"
$dbPad  = "C:\Temp\secpol.sdb"
New-Item -Path "C:\Temp" -ItemType Directory -Force | Out-Null

# Huidig lokaal beveiligingsbeleid exporteren
secedit /export /cfg $cfgPad /areas USER_RIGHTS

# Haal de SID op van het SQL-serviceaccount
$account = New-Object System.Security.Principal.NTAccount("CONTOSO\gmsa-sql01$")
$sid = "*" + $account.Translate([System.Security.Principal.SecurityIdentifier]).Value

# Voeg SID toe aan SeManageVolumePrivilege en SeLockMemoryPrivilege indien nodig
$inhoud = Get-Content -Path $cfgPad
if ($inhoud -match "^SeLockMemoryPrivilege") {
    $inhoud = $inhoud -replace "^(SeLockMemoryPrivilege\s*=\s*)(.*)$", "`$1`$2,$sid"
} else {
    $inhoud += "SeLockMemoryPrivilege = $sid"
}
if ($inhoud -match "^SeManageVolumePrivilege") {
    $inhoud = $inhoud -replace "^(SeManageVolumePrivilege\s*=\s*)(.*)$", "`$1`$2,$sid"
} else {
    $inhoud += "SeManageVolumePrivilege = $sid"
}
Set-Content -Path $cfgPad -Value $inhoud -Encoding Unicode

# Beleid toepassen
secedit /configure /db $dbPad /cfg $cfgPad /areas USER_RIGHTS
Remove-Item -Path $cfgPad, $dbPad -Force
```

Herstart na deze wijziging de SQL Server-service (`MSSQLSERVER`) zodat het serviceaccount een nieuw toegangstoken met beide privileges ontvangt.

## Voorbeeld

Onderstaande uitvoer op `SRV-SQL01.contoso.local` toont de gecontroleerde 64 KB-volumes en het actieve energieprofiel.

```text output
PS C:\> Get-Volume | Where-Object DriveLetter -in 'D','L','T' | Format-Table DriveLetter, FileSystemLabel, AllocationUnitSize -AutoSize

DriveLetter FileSystemLabel AllocationUnitSize
----------- --------------- ------------------
D           SQL_Data                     65536
L           SQL_Logs                     65536
T           SQL_TempDB                   65536

PS C:\> powercfg /getactivescheme
Power Scheme GUID: 8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c  (High performance)
```

## Veelvoorkomende fouten

- **Standaard 4 KB-clustergrootte op datavolumes:** Een schijf die zonder `-AllocationUnitSize 65536` is geformatteerd gebruikt 4096 bytes. Dit kan niet in-place worden omgezet; je moet het volume opnieuw formatteren (na back-up).
- **GPO overschrijft lokale User Rights Assignment:** Als een domein-GPO `SeLockMemoryPrivilege` of `SeManageVolumePrivilege` definieert, verdwijnt de lokale `secedit`-aanpassing bij de volgende `gpupdate`. Beheer deze rechten dan centraal in de SQL-server-GPO.
- **SQL-service niet herstart na toekennen rechten:** Windows-privileges worden pas actief bij het aanmaken van een nieuw servicetoken. Zonder herstart van de SQL Server-engine blijven IFI en LPIM inactief.
- **LPIM zonder `max server memory` in SQL Server:** Als SQL Server geheugen kan vergrendelen zonder bovengrens in de engine-configuratie, kan Windows zelf te weinig vrij RAM overhouden en instabiel worden.

## Controle achteraf

Verifieer de NTFS-allocatie-eenheid met `fsutil` en controleer het geëxporteerde gebruikersrechtenbeleid.

```powershell safe
fsutil fsinfo ntfsinfo D: | Select-String "Bytes Per Cluster"
secedit /export /cfg C:\Temp\check.cfg /areas USER_RIGHTS | Out-Null
Select-String -Path C:\Temp\check.cfg -Pattern "SeLockMemoryPrivilege|SeManageVolumePrivilege"
Remove-Item C:\Temp\check.cfg -Force
```

Controleer in de uitvoer dat `Bytes Per Cluster` gelijk is aan `65536` en dat de SID van het SQL-serviceaccount bij zowel `SeLockMemoryPrivilege` als `SeManageVolumePrivilege` staat vermeld.
---
id: wsrv-sql-service-accounts-gmsa-spn
title: SQL Server-serviceaccounts inrichten met gMSA en Kerberos SPN-registratie controleren
category: windows-server
subcategory: SQL Server
description: Gebruik een Group Managed Service Account (gMSA) voor SQL Server-services en controleer of de juiste Kerberos Service Principal Names (SPN's) geregistreerd zijn.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Active Directory, SQL Server, Kerberos]
tags: [gmsa, sql server, spn, setspn, kerberos, service account, active directory, authenticatie, double hop, windows server]
wp: [B1-K2-W1, P2-K1-W2]
related: [ad-gmsa-gebruik-beheren, ad-spn-setspn-beheer, wsrv-sql-windows-server-best-practices, wsrv-sql-firewall-poorten-browser-service]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het draaien van SQL Server onder een regulier domeinaccount levert beheerlast en beveiligingsrisico's op door handmatige wachtwoordrotatie en mogelijke uitval bij verlopen wachtwoorden. Een **Group Managed Service Account (gMSA)** lost dit op doordat Active Directory het wachtwoord automatisch beheert en periodiek roteert zonder onderbreking van de SQL-service.

Voor veilige Kerberos-authenticatie (en het voorkomen van terugval naar NTLM) moet het SQL-serviceaccount bovendien beschikken over geldige **Service Principal Names (SPN's)** voor zowel de korte hostnaam als de FQDN van de server, inclusief poortnummer of instancenaam. Als een SPN ontbreekt of dubbel is geregistreerd, mislukken Kerberos-aanmeldingen en dubbel-hopscenario's zoals SSRS of linked servers.

| Onderdeel | Waarde / Formaat | Doel |
| --- | --- | --- |
| gMSA-accountnaam | `CONTOSO\gmsa-sql01$` | Automatisch beheerd wachtwoord (eindigt altijd op `$`) |
| SPN standaardinstance (poort 1433) | `MSSQLSvc/SRV-SQL01.contoso.local:1433` | Koppelt FQDN en TCP-poort aan het SQL-serviceaccount |
| SPN korte naam | `MSSQLSvc/SRV-SQL01:1433` | Ondersteunt clients die via NetBIOS-naam verbinden |
| SPN benoemde instance | `MSSQLSvc/SRV-SQL01.contoso.local:APP01` | Identificeert benoemde instance voor Kerberos |

Zorg ervoor dat de KDS Root Key in Active Directory al minimaal 10 uur geleden is aangemaakt (of in testomgevingen via `-EffectiveTime` beschikbaar is) voordat je een gMSA uitrolt.

## Stappenplan

Maak op een domeincontroller of beheerstation met de RSAT ActiveDirectory-module het gMSA aan en geef alleen de beoogde SQL Server-computeraccounts toestemming om het wachtwoord op te halen.

```powershell change admin
Import-Module ActiveDirectory

# Maak beveiligingsgroep voor de SQL-servers die het gMSA mogen gebruiken
New-ADGroup -Name "GG-SQL-gMSA-Hosts" -GroupScope Global -GroupCategory Security `
    -Path "OU=Groepen,DC=contoso,DC=local"
Add-ADGroupMember -Identity "GG-SQL-gMSA-Hosts" -Members "SRV-SQL01$"

# Maak het gMSA aan
New-ADServiceAccount -Name "gmsa-sql01" `
    -DNSHostName "gmsa-sql01.contoso.local" `
    -PrincipalsAllowedToRetrieveManagedPassword "GG-SQL-gMSA-Hosts" `
    -KerberosEncryptionType AES128, AES256
```

Herstart `SRV-SQL01` (of ververs het Kerberos-computertoken met `klist -li 0x3e7 purge`) zodat de server zijn nieuwe groepslidmaatschap kent. Installeer en test het gMSA daarna op `SRV-SQL01`.

```powershell change admin
Install-WindowsFeature -Name RSAT-AD-PowerShell
Install-ADServiceAccount -Identity "gmsa-sql01"
Test-ADServiceAccount -Identity "gmsa-sql01"
```

Configureer het account `CONTOSO\gmsa-sql01$` (laat het wachtwoordveld leeg) in **SQL Server Configuration Manager** voor de service **SQL Server (MSSQLSERVER)** zodat SQL Server zelf de lokale ACL's op data- en registerpaden bijwerkt. Registreer en controleer daarna de Kerberos SPN's op het gMSA met `setspn`.

```cmd admin
setspn -S MSSQLSvc/SRV-SQL01.contoso.local:1433 CONTOSO\gmsa-sql01$
setspn -S MSSQLSvc/SRV-SQL01:1433 CONTOSO\gmsa-sql01$
setspn -S MSSQLSvc/SRV-SQL01.contoso.local CONTOSO\gmsa-sql01$
setspn -X
```

De schakelaar `-S` controleert eerst of de SPN al ergens anders in het forest bestaat voordat deze wordt toegevoegd. Met `setspn -X` spoor je dubbele SPN's in het hele domein op.

## Voorbeeld

Onderstaande uitvoer laat een geslaagde gMSA-test op `SRV-SQL01` en de lijst met geregistreerde SPN's op `gmsa-sql01$` zien.

```text output
PS C:\> Test-ADServiceAccount -Identity "gmsa-sql01"
True

C:\> setspn -L CONTOSO\gmsa-sql01$
Registered ServicePrincipalNames for CN=gmsa-sql01,CN=Managed Service Accounts,DC=contoso,DC=local:
        MSSQLSvc/SRV-SQL01.contoso.local
        MSSQLSvc/SRV-SQL01:1433
        MSSQLSvc/SRV-SQL01.contoso.local:1433

C:\> setspn -X
Checking domain DC=contoso,DC=local
Processing entry 0
found 0 group of duplicate SPNs.
```

## Veelvoorkomende fouten

- **`Test-ADServiceAccount` geeft `False` terug:** De SQL-server heeft zijn nieuwe groepslidmaatschap (`GG-SQL-gMSA-Hosts`) nog niet in zijn computertoken. Herstart de server of voer `klist -li 0x3e7 purge` uit.
- **Serviceaccount gewijzigd via `services.msc` in plaats van SQL Server Configuration Manager:** `services.msc` werkt de lokale NTFS-rechten en SQL-registermachtigingen niet automatisch bij, waardoor SQL Server na herstart niet meer opstart.
- **Dubbele SPN na migratie van oud serviceaccount:** Als de oude `MSSQLSvc/...`-SPN nog op een vorig serviceaccount of op `SRV-SQL01$` staat, faalt Kerberos en valt de client terug op NTLM. Verwijder de oude SPN met `setspn -D`.
- **Dollarteken (`$`) vergeten achter de gMSA-naam:** Bij het invullen in SQL Server Configuration Manager of `setspn` is de afsluitende `$` verplicht (`CONTOSO\gmsa-sql01$`), anders wordt het account niet herkend als gMSA.

## Controle achteraf

Controleer op `SRV-SQL01` onder welk account de SQL Server-service draait en verifieer de SPN-registratie in Active Directory.

```powershell safe
Get-CimInstance -ClassName Win32_Service -Filter "Name='MSSQLSERVER'" |
    Select-Object Name, State, StartMode, StartName

setspn -L CONTOSO\gmsa-sql01$
```

Controleer dat `StartName` gelijk is aan `CONTOSO\gmsa-sql01$`, dat `State` op `Running` staat en dat zowel de FQDN- als korte SPN-vermeldingen zonder duplicaten aanwezig zijn.
---
id: wsrv-sql-firewall-poorten-browser-service
title: Windows Firewall-regels voor SQL Server: TCP 1433, dynamische poorten en SQL Browser
category: windows-server
subcategory: SQL Server
description: Configureer gerichte Windows Defender Firewall-regels voor standaard- en benoemde SQL Server-instances inclusief SQL Browser (UDP 1434) en statische poortbinding.
kind: procedure
platform: Windows Server 2022/2025
difficulty: beginner
tech: [Windows Server, PowerShell, Windows Firewall, SQL Server]
tags: [sql server, firewall, tcp 1433, udp 1434, sql browser, dynamische poorten, new-netfirewallrule, netwerkbeveiliging, windows server]
wp: [B1-K2-W2, P2-K1-W2]
related: [windows-server-firewall-rolregels-beheernetwerk, wsrv-sql-service-accounts-gmsa-spn, wsrv-sql-always-on-ag-wsfc-voorwaarden]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na een standaardinstallatie van SQL Server op Windows Server blokkeert de Windows Defender Firewall inkomende databaseverbindingen van andere servers. Beheerders zetten de firewall soms volledig uit om verbindingsproblemen snel op te lossen, maar dat verlaagt de beveiliging van de databaseserver aanzienlijk.

Met specifieke inkomende firewallregels beperk je toegang exact tot de benodigde poorten en vertrouwde applicatiesubnetten. Een standaardinstance luistert op TCP `1433`, terwijl een benoemde instance standaard een dynamische TCP-poort gebruikt die door de **SQL Server Browser-service** via UDP `1434` aan clients wordt bekendgemaakt. In productieomgevingen is het best practice om benoemde instances een vaste TCP-poort te geven zodat firewallregels strikt op poortnummer te filteren zijn.

| SQL-onderdeel | Protocol en poort | Wanneer nodig | Aanbeveling |
| --- | --- | --- | --- |
| Standaardinstance (`MSSQLSERVER`) | TCP `1433` | Altijd bij externe clients | Beperk `-RemoteAddress` tot applicatiesubnetten |
| SQL Server Browser | UDP `1434` | Benoemde instances met dynamische poort | Alleen openen als clients op instancenaam verbinden |
| Benoemde instance (statisch) | Bijv. TCP `1435` of `50001` | Meerdere instances op één server | Geef vaste poort in SQL Configuration Manager |
| Dedicated Admin Connection (DAC) | TCP `1434` | Noodbeheer op afstand | Standaard alleen lokaal toegestaan |

Voor het vastleggen van een statische poort op een benoemde instance wis je in SQL Server Configuration Manager het veld **TCP Dynamic Ports** en vul je een vaste poort in onder **TCP Port** bij `IPAll`.

## Stappenplan

Controleer eerst op welke TCP-poorten de SQL Server-processen op dit moment luisteren en welke SQL-firewallregels al bestaan.

```powershell safe
Get-NetTCPConnection -State Listen |
    Where-Object { $_.LocalPort -in 1433, 1434, 1435 -or (Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue).Name -eq "sqlservr" } |
    Select-Object LocalAddress, LocalPort, OwningProcess, @{Name='Process';Expression={(Get-Process -Id $_.OwningProcess).Name}}

Get-NetFirewallRule -DisplayName "*SQL*" -ErrorAction SilentlyContinue |
    Select-Object DisplayName, Enabled, Direction, Action, Profile
```

Maak daarna inkomende firewallregels aan op het domeinprofiel (`Domain`) en beperk de bronadressen tot het applicatieserver-subnet (bijvoorbeeld `10.20.30.0/24`) en het beheernetwerk (`10.20.99.0/24`).

```powershell change admin
$toegestaneSubnetten = @("10.20.30.0/24", "10.20.99.0/24")

# Regel voor SQL Server standaardinstance (TCP 1433)
New-NetFirewallRule -DisplayName "SQL Server - Standaardinstance (TCP 1433)" `
    -Direction Inbound `
    -Protocol TCP `
    -LocalPort 1433 `
    -RemoteAddress $toegestaneSubnetten `
    -Profile Domain `
    -Action Allow

# Alleen toevoegen bij gebruik van benoemde instances via SQL Browser (UDP 1434)
New-NetFirewallRule -DisplayName "SQL Server - Browser Service (UDP 1434)" `
    -Direction Inbound `
    -Protocol UDP `
    -LocalPort 1434 `
    -RemoteAddress $toegestaneSubnetten `
    -Profile Domain `
    -Action Allow
```

Gebruik je een benoemde instance met een vaste poort (bijvoorbeeld TCP `1435`), maak daar dan een aparte regel voor aan in plaats van het volledige uitvoerbare bestand `sqlservr.exe` op alle poorten open te zetten.

```powershell change admin
New-NetFirewallRule -DisplayName "SQL Server - Instance APP01 (TCP 1435)" `
    -Direction Inbound `
    -Protocol TCP `
    -LocalPort 1435 `
    -RemoteAddress @("10.20.30.0/24", "10.20.99.0/24") `
    -Profile Domain `
    -Action Allow
```

## Voorbeeld

Onderstaande uitvoer toont de luisterende SQL-poort op `SRV-SQL01` en een succesvolle verbindingstest vanaf applicatieserver `SRV-APP01`.

```text output
PS C:\> Get-NetFirewallRule -DisplayName "SQL Server*" | Select-Object DisplayName, Enabled, Profile, Action

DisplayName                                Enabled Profile Action
-----------                                ------- ------- ------
SQL Server - Standaardinstance (TCP 1433)     True  Domain  Allow
SQL Server - Browser Service (UDP 1434)       True  Domain  Allow
SQL Server - Instance APP01 (TCP 1435)        True  Domain  Allow

PS C:\> Test-NetConnection -ComputerName "SRV-SQL01.contoso.local" -Port 1433

ComputerName     : SRV-SQL01.contoso.local
RemoteAddress    : 10.20.20.15
RemotePort       : 1433
InterfaceAlias   : Ethernet0
SourceAddress    : 10.20.30.12
TcpTestSucceeded : True
```

## Veelvoorkomende fouten

- **TCP/IP-protocol staat uit in SQL Server Configuration Manager:** Bij bepaalde installaties (zoals SQL Express of Developer) is TCP/IP standaard uitgeschakeld. Schakel TCP/IP in en herstart de SQL-service.
- **Netwerkprofiel staat op `Public` in plaats van `Domain`:** Als de netwerkadapter het domein niet herkent, wordt een regel met `-Profile Domain` niet toegepast. Controleer het actieve profiel met `Get-NetConnectionProfile`.
- **SQL Browser-service staat uitgeschakeld:** Bij benoemde instances zonder opgegeven poort in de connection string faalt de verbinding als de service `SQLBrowser` op `Disabled` staat of UDP `1434` geblokkeerd is.
- **Dynamische poort wijzigt na herstart:** Wanneer een benoemde instance op dynamische poorten blijft staan, kan de poort na een herstart veranderen waardoor statische firewallregels niet meer kloppen.

## Controle achteraf

Controleer de actieve netwerkprofielen, de firewallregels met hun poort- en adresfilters en test de bereikbaarheid vanaf een client in het toegestane subnet.

```powershell safe
Get-NetConnectionProfile | Select-Object Name, InterfaceAlias, NetworkCategory

Get-NetFirewallRule -DisplayName "SQL Server*" | ForEach-Object {
    $port = $_ | Get-NetFirewallPortFilter
    $addr = $_ | Get-NetFirewallAddressFilter
    [PSCustomObject]@{
        Naam          = $_.DisplayName
        Protocol      = $port.Protocol
        LocalPort     = $port.LocalPort
        RemoteAddress = ($addr.RemoteAddress -join ", ")
    }
}
```

Controleer in de uitvoer dat `NetworkCategory` op `DomainAuthenticated` staat en dat elke regel uitsluitend de verwachte poorten en subnetten toelaat.
---
id: wsrv-sql-always-on-ag-wsfc-voorwaarden
title: Windows Server Failover Cluster (WSFC) voorbereiden voor SQL Server Always On Availability Groups
category: windows-server
subcategory: SQL Server
description: Installeer en valideer een Windows Server Failover Cluster met juist quorum, netwerkscheiding en AD-rechten als fundament voor SQL Server Always On Availability Groups.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Failover Clustering, SQL Server]
tags: [wsfc, failover cluster, always on, availability groups, sql server, quorum, file share witness, test-cluster, high availability, windows server]
wp: [P2-K1-W1, P2-K1-W2]
related: [failover-clustering-concept-quorum, wsrv-sql-windows-server-best-practices, wsrv-sql-firewall-poorten-browser-service]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

SQL Server Always On Availability Groups (AG) gebruiken een **Windows Server Failover Cluster (WSFC)** voor health-detectie, quorum-bewaking en automatische failover van de Availability Group Listener. In tegenstelling tot een Failover Cluster Instance (FCI) heeft een Availability Group geen gedeelde opslag (SAN/CSV) nodig; elke SQL-node beschikt over lokale schijven en repliceert databases via het netwerk.

Een stabiele WSFC-inrichting voorkomt onverwachte split-brain situaties en mislukte failovers. Cruciale voorwaarden op Windows Server-niveau zijn de Failover Clustering-feature op elke node, een geldige clustervalidatie (`Test-Cluster`), een correct quorum met witness bij een even aantal nodes en de juiste Active Directory-rechten voor het Cluster Name Object (CNO) om het Listener-computerobject (VCO) aan te maken.

| WSFC-onderdeel | Voorwaarde voor Always On AG | Opmerking |
| --- | --- | --- |
| Failover Clustering-feature | Geïnstalleerd op alle AG-nodes | Inclusief `RSAT-Clustering-PowerShell` |
| Gedeelde opslag | Niet vereist (gebruik `-NoStorage`) | Elke node heeft eigen lokale data- en logschijven |
| Quorum (bij 2 nodes) | Node and File Share Majority (of Cloud Witness) | Voorkomt uitval bij verlies van één node |
| CNO-rechten in AD | `Create Computer Objects` op de cluster-OU | Nodig voor het automatisch aanmaken van de AG Listener |
| Poorten tussen nodes | TCP `5022` (mirroring) + WSFC-poorten (`3343`, RPC) | Moeten openstaan tussen alle replica's |

Naast de clusterpoorten luistert het SQL Server Database Mirroring-endpoint standaard op TCP `5022`. Houd hier rekening mee in de Windows Firewall-regels tussen de nodes.

## Stappenplan

Installeer op beide SQL-nodes (`SRV-SQL01` en `SRV-SQL02`) de feature `Failover-Clustering` inclusief de beheertools.

```powershell change admin
$nodes = @("SRV-SQL01", "SRV-SQL02")

Invoke-Command -ComputerName $nodes -ScriptBlock {
    Install-WindowsFeature -Name Failover-Clustering -IncludeManagementTools
}
```

Voer vervolgens de verplichte clustervalidatie uit. Omdat Always On AG geen gedeelde clusterschijven gebruikt, sluit je de opslagtest uit met `-Exclude "Storage"`.

```powershell safe
Test-Cluster -Node "SRV-SQL01", "SRV-SQL02" -Exclude "Storage" -ReportName "C:\Temp\WSFC-SQL-Validatie"
```

Controleer het gegenereerde HTML-rapport op eventuele fouten in netwerkcommunicatie, DNS of patchniveau. Maak daarna het cluster aan met `-NoStorage` en configureer direct een File Share Witness op een onafhankelijke bestandsserver (`SRV-FS01`) waar het CNO (`CLU-SQL01$`) lees- en schrijfrechten heeft.

```powershell change admin
New-Cluster -Name "CLU-SQL01" `
    -Node "SRV-SQL01", "SRV-SQL02" `
    -StaticAddress "10.20.20.50" `
    -NoStorage

# File Share Witness instellen voor een 2-node cluster
Set-ClusterQuorum -Cluster "CLU-SQL01" -FileShareWitness "\\SRV-FS01.contoso.local\FSW-SQL01"
```

Open tot slot op beide nodes TCP-poort `5022` voor de SQL Server Always On-replicatie tussen de replica's.

```powershell change admin
Invoke-Command -ComputerName "SRV-SQL01", "SRV-SQL02" -ScriptBlock {
    New-NetFirewallRule -DisplayName "SQL Server - Always On Endpoint (TCP 5022)" `
        -Direction Inbound -Protocol TCP -LocalPort 5022 `
        -RemoteAddress @("10.20.20.15", "10.20.20.16") `
        -Profile Domain -Action Allow
}
```

## Voorbeeld

Onderstaande uitvoer op `SRV-SQL01` laat een gezond 2-node cluster met File Share Witness zien, gereed om Always On in SQL Server Configuration Manager in te schakelen.

```text output
PS C:\> Get-ClusterNode -Cluster "CLU-SQL01"

Name      ID State
----      -- -----
SRV-SQL01  1 Up
SRV-SQL02  2 Up

PS C:\> Get-ClusterQuorum -Cluster "CLU-SQL01"

Cluster   QuorumResource
-------   --------------
CLU-SQL01 File Share Witness (\\SRV-FS01.contoso.local\FSW-SQL01)
```

## Veelvoorkomende fouten

- **AG Listener kan niet worden aangemaakt (Access Denied):** Het Cluster Name Object (`CLU-SQL01$`) mist het recht *Create Computer Objects* op de OU waarin het clusteraccount staat. Delegeer dit recht of maak het Listener-object vooraf (pre-staging) aan met Full Control voor `CLU-SQL01$`.
- **Geen witness ingesteld op een 2-node cluster:** Zonder File Share Witness of Cloud Witness gaat het hele cluster offline zodra één node onverwacht uitvalt of herstart.
- **Witness-share geplaatst op een van de SQL-nodes:** Als de witness op `SRV-SQL01` staat en die node valt uit, verliest het cluster twee stemmen tegelijk en stopt de beschikbaarheid. Gebruik altijd een derde, onafhankelijke server of Azure Cloud Witness.
- **Dynamisch quorum per ongeluk uitgeschakeld:** Laat `DynamicQuorum` standaard op `1` staan zodat het cluster stemmen automatisch kan herberekenen bij gepland onderhoud.

## Controle achteraf

Controleer de status van het cluster, de netwerken, de witness-resource en of `DynamicQuorum` actief is.

```powershell safe
Get-Cluster -Name "CLU-SQL01" | Select-Object Name, DynamicQuorum, WitnessDynamicWeight
Get-ClusterResource -Cluster "CLU-SQL01" | Select-Object Name, ResourceType, State, OwnerNode
Get-ClusterNetwork -Cluster "CLU-SQL01" | Select-Object Name, State, Role, Address
```

Controleer in de uitvoer dat alle clusterresources (`Cluster Name`, `Cluster IP Address` en `File Share Witness`) de status `Online` hebben en dat `DynamicQuorum` op `1` staat.
---
id: wsrv-sql-backup-vss-vs-native
title: SQL Server-back-up op Windows Server: native T-SQL back-up versus VSS-snapshots en log truncation
category: windows-server
subcategory: SQL Server
description: Begrijp het verschil tussen native SQL Server-back-ups en VSS-snapshots, voorkom verbroken logketens en controleer de status van de SQL Server VSS Writer.
kind: reference
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, SQL Server, VSS]
tags: [sql server, backup, vss, sqlserverwriter, log truncation, recovery model, copy_only, disaster recovery, windows server]
wp: [B1-K2-W2, P2-K2-W1]
related: [windows-server-vss-writers-diagnose, wsrv-sql-windows-server-best-practices, wsrv-sql-service-accounts-gmsa-spn]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op Windows Server worden SQL Server-databases vaak op twee manieren geback-upt: via **native SQL Server-back-ups** (`BACKUP DATABASE` / `BACKUP LOG`) of via **Volume Shadow Copy Service (VSS)** vanuit een VM- of serverback-upoplossing (zoals Windows Server Backup of een hypervisor-snapshot). Als beide methoden ongecoördineerd door elkaar lopen, raakt de differentiële basis of de transactielogketen beschadigd waardoor point-in-time herstel mislukt.

Een veelgemaakte denkfout is dat een VSS-snapshot van de server ook de SQL-transactielog (`.ldf`) leegmaakt. Bij een database in het **Full Recovery Model** worden transactielogs pas afgekapt (*log truncation*) na een native transactielogback-up (`BACKUP LOG`). Zonder reguliere logback-ups groeit het `.ldf`-bestand net zo lang door tot de schijf volloopt en de database vastloopt.

| Eigenschap | Native SQL-back-up (`BACKUP DATABASE/LOG`) | VSS-snapshot (`SqlServerWriter`) |
| --- | --- | --- |
| Point-in-time herstel (tot op seconde) | Ja (bij Full Recovery + logback-ups) | Nee (alleen tijdstip van snapshot) |
| Truncate van transactielogs (`.ldf`) | Ja, via `BACKUP LOG` | Nee (tenzij back-upagent zelf logback-up triggert) |
| Impact op differentiële keten | Vernieuwt basis (tenzij `WITH COPY_ONLY`) | Kan basis vernieuwen tenzij `COPY_ONLY` VSS-modus |
| Herstel van losse database / tabel | Zeer flexibel en snel | Vaak trager; vereist applicatie-aware herstel |
| Afhankelijk van Windows VSS-service | Nee | Ja (`SQLWriter` + `VSS`-service moeten gezond zijn) |

Combineer je VM-niveau VSS-back-ups met native SQL-back-ups? Configureer de VSS-back-uptool dan altijd in **Copy-Only**-modus voor SQL Server zodat de native differentiële en logketen intact blijft.

## Stappenplan

Controleer eerst of de Windows-service `SQLWriter` draait en of de `SqlServerWriter` foutloos wordt gerapporteerd door VSS.

```powershell safe
Get-Service -Name "SQLWriter", "VSS" | Select-Object Name, Status, StartType
vssadmin list writers | Select-String -Pattern "SqlServerWriter" -Context 0,4
```

Controleer daarna via `sqlcmd` het recovery model, de laatste back-uptijdstippen en waarom transactielogs eventueel wachten op truncation (`log_reuse_wait_desc`).

```powershell safe
sqlcmd -S "SRV-SQL01" -E -W -Q "
SELECT name,
       recovery_model_desc,
       log_reuse_wait_desc
FROM sys.databases
WHERE database_id > 4;"
```

Maak een veilige, op zichzelf staande native SQL-back-up met `COPY_ONLY` voordat je onderhoud uitvoert, zodat je de reguliere back-upketen niet verstoort. Voor reguliere log-truncation in het Full Recovery Model plan je een periodieke `BACKUP LOG` in.

```powershell change admin
# Eenmalige volledige back-up zonder de back-upketen te breken
sqlcmd -S "SRV-SQL01" -E -Q "
BACKUP DATABASE [ERP_Prod]
TO DISK = N'E:\SQLBackups\ERP_Prod_CopyOnly.bak'
WITH COPY_ONLY, COMPRESSION, CHECKSUM, STATS = 10;"

# Transactielog back-uppen (maakt ruimte vrij voor log truncation)
sqlcmd -S "SRV-SQL01" -E -Q "
BACKUP LOG [ERP_Prod]
TO DISK = N'E:\SQLBackups\ERP_Prod_Log.trn'
WITH COMPRESSION, CHECKSUM;"
```

## Voorbeeld

Onderstaande uitvoer op `SRV-SQL01` toont een gezonde `SqlServerWriter` en de status van twee productiedatabases waarbij `ERP_Prod` wacht op een logback-up.

```text output
PS C:\> vssadmin list writers | Select-String -Pattern "SqlServerWriter" -Context 0,4

> Writer name: 'SqlServerWriter'
     Writer Id: {a65faa63-5ea8-4ebc-9dbd-a0c4db26912a}
     Writer Instance Id: {4b92e1a0-1c82-4e7d-9f31-8b42a1d90c11}
     State: [1] Stable
     Last error: No error

PS C:\> sqlcmd -S "SRV-SQL01" -E -W -Q "SELECT name, recovery_model_desc, log_reuse_wait_desc FROM sys.databases WHERE database_id > 4;"
name recovery_model_desc log_reuse_wait_desc
---- ------------------- -------------------
ERP_Prod FULL LOG_BACKUP
CRM_App SIMPLE NOTHING
```

## Veelvoorkomende fouten

- **Transactielogschijf loopt vol bij Full Recovery Model:** Er draait alleen een dagelijkse VM/VSS-back-up en geen `BACKUP LOG`. Plan frequente logback-ups in (bijvoorbeeld elk kwartier) of schakel niet-kritieke databases naar `SIMPLE`.
- **Differentiële SQL-back-up mislukt na VM-snapshot:** De hypervisor-back-up gebruikt een reguliere VSS-full back-up in plaats van `COPY_ONLY`, waardoor de LSN-basis van SQL Server wordt gereset.
- **`SqlServerWriter` ontbreekt of staat in foutstatus:** Controleer of de service `SQLWriter` draait en of het account `NT AUTHORITY\SYSTEM` de serverrol `sysadmin` bezit binnen SQL Server (vereist voor VSS-communicatie).
- **Database bevat spaties aan het begin of einde van de naam:** De `SqlServerWriter` kan databases met voorloop- of volgspaties in de naam niet verwerken en meldt dan een VSS-fout.

## Controle achteraf

Verifieer de recente back-upgeschiedenis in `msdb` (inclusief of een back-up via `COPY_ONLY` of `LOG` is gemaakt) en controleer het recente logboek van VSS-fouten.

```powershell safe
sqlcmd -S "SRV-SQL01" -E -W -Q "
SELECT TOP 10 database_name,
       type,
       is_copy_only,
       backup_finish_date
FROM msdb.dbo.backupset
ORDER BY backup_finish_date DESC;"

Get-WinEvent -FilterHashtable @{LogName='Application'; ProviderName='SQLWRITER'; Level=2,3} -MaxEvents 5 -ErrorAction SilentlyContinue
```

Controleer dat de gewenste volledige (`D`) en logback-ups (`L`) recent zijn afgerond zonder foutmeldingen van provider `SQLWRITER` in het Application-logboek.
---
id: wsrv-iis-dotnet-hosting-bundle-installeren
title: ASP.NET Core Hosting Bundle op IIS installeren en in-process hosting controleren
category: windows-server
subcategory: IIS & Webhosting
description: Installeer de ASP.NET Core Hosting Bundle op Windows Server, configureer een No Managed Code Application Pool en controleer of de IIS-module AspNetCoreModuleV2 correct laadt.
kind: procedure
platform: Windows Server 2022/2025
difficulty: beginner
tech: [Windows Server, PowerShell, IIS, ASP.NET Core]
tags: [iis, asp.net core, hosting bundle, aspnetcoremodulev2, in-process, application pool, dotnet, webhosting, windows server]
wp: [B1-K2-W1, P2-K1-W1]
related: [iis-app-pool-diagnose, iis-https-binding-certificaat-sni-controleren, wsrv-iis-websocket-signalr-configureren]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een ASP.NET Core-applicatie draait niet op het klassieke .NET Framework van Windows, maar op de moderne .NET Runtime. Om dergelijke webapplicaties en API's via Internet Information Services (IIS) te hosten, installeer je de **ASP.NET Core Hosting Bundle**. Dit pakket bevat de .NET Runtime, de ASP.NET Core Runtime en de native IIS-module **ASP.NET Core Module v2 (`AspNetCoreModuleV2`)**.

Met **in-process hosting** draait de ASP.NET Core-applicatie rechtstreeks binnen het IIS-workerproces (`w3wp.exe`), wat merkbaar hogere doorvoer en lagere latentie geeft dan out-of-process reverse proxying naar Kestrel. Omdat de .NET Runtime zelf door `AspNetCoreModuleV2` wordt geladen, moet de IIS Application Pool altijd op **No Managed Code** (`""`) staan ingesteld.

| Hosting-onderdeel | Vereiste instelling | Reden |
| --- | --- | --- |
| IIS-rol (`Web-Server`) | Geïnstalleerd vóór de Hosting Bundle | Zorgt dat de installer `AspNetCoreModuleV2` direct registreert |
| Application Pool `.NET CLR Version` | `No Managed Code` (`""`) | Voorkomt laden van klassieke .NET Framework CLR naast .NET Core |
| `hostingModel` in `web.config` | `inprocess` (standaard) | Draait applicatie direct in `w3wp.exe` met betere prestaties |
| IIS-herstart na installatie | `net stop was /y` + `net start w3svc` | Laadt nieuw geregistreerde native modules in IIS |

Installeer de IIS-webserverrol altijd voordat je de Hosting Bundle draait. Als je de volgorde omdraait, moet je de Hosting Bundle achteraf repareren met `/repair` zodat de IIS-module alsnog wordt geregistreerd.

## Stappenplan

Controleer eerst of IIS al aanwezig is en welke .NET-runtimes momenteel op de server zijn geïnstalleerd.

```powershell safe
Get-WindowsFeature -Name Web-Server, Web-Mgmt-Tools | Select-Object Name, InstallState
if (Get-Command dotnet -ErrorAction SilentlyContinue) {
    dotnet --list-runtimes
}
```

Installeer indien nodig eerst IIS, voer vervolgens het gedownloade Hosting Bundle-installatiebestand stil uit en herstart de IIS-services (`WAS` en `W3SVC`).

```powershell change admin
# Stap 1: Zorg dat de IIS-rol geïnstalleerd is
Install-WindowsFeature -Name Web-Server, Web-Mgmt-Tools

# Stap 2: Installeer de vooraf gedownloade ASP.NET Core Hosting Bundle (bijv. .NET 8 LTS)
Start-Process -FilePath "C:\Install\dotnet-hosting-8.0-win.exe" `
    -ArgumentList "/install", "/quiet", "/norestart", "/log", "C:\Temp\dotnet-hosting-install.log" `
    -Wait

# Stap 3: Herstart IIS zodat AspNetCoreModuleV2 wordt geladen
net stop was /y
net start w3svc
```

Maak daarna een nieuwe Application Pool aan met `managedRuntimeVersion` op leeg (`No Managed Code`) en koppel deze aan een IIS-site die naar de gepubliceerde applicatiemap wijst.

```powershell change admin
Import-Module WebAdministration

New-WebAppPool -Name "AppPool-KlantPortaal"
Set-ItemProperty -Path "IIS:\AppPools\AppPool-KlantPortaal" -Name "managedRuntimeVersion" -Value ""

New-Item -Path "C:\inetpub\KlantPortaal" -ItemType Directory -Force | Out-Null
New-Website -Name "KlantPortaal" `
    -PhysicalPath "C:\inetpub\KlantPortaal" `
    -ApplicationPool "AppPool-KlantPortaal" `
    -Port 8080
```

## Voorbeeld

Onderstaande uitvoer op `SRV-WEB01.contoso.local` bevestigt dat de .NET 8 runtimes en de native IIS-module `AspNetCoreModuleV2` actief zijn.

```text output
PS C:\> dotnet --list-runtimes
Microsoft.AspNetCore.App 8.0.11 [C:\Program Files\dotnet\shared\Microsoft.AspNetCore.App]
Microsoft.NETCore.App 8.0.11 [C:\Program Files\dotnet\shared\Microsoft.NETCore.App]

PS C:\> Get-WebGlobalModule -Name "AspNetCoreModuleV2"

Name               Image
----               -----
AspNetCoreModuleV2 %ProgramFiles%\IIS\Asp.Net Core Module\V2\aspnetcorev2.dll
```

## Veelvoorkomende fouten

- **HTTP Error 500.19 of ontbrekende `AspNetCoreModuleV2`:** De Hosting Bundle is geïnstalleerd vóórdat de IIS-rol op de server stond. Herstel de installatie via het installatiebestand met `/repair` en herstart `WAS`/`W3SVC`.
- **HTTP Error 500.30 (ASP.NET Core app failed to start):** De applicatie kan tijdens het opstarten een database, configuratiebestand of certificaat niet bereiken. Schakel tijdelijk `stdoutLogEnabled="true"` in `web.config` in of bekijk het Windows Application Event Log onder source `IIS AspNetCore Module V2`.
- **HTTP Error 500.31 (Failed to load ASP.NET Core runtime):** De gepubliceerde applicatie vereist een andere major .NET-versie (bijvoorbeeld .NET 8) dan op de server is geïnstalleerd. Controleer `dotnet --list-runtimes`.
- **Application Pool staat op `.NET CLR Version v4.0`:** Hierdoor wordt onnodig de klassieke .NET Framework CLR geladen, wat geheugen verspilt en bij meerdere apps tot conflicten leidt. Zet deze altijd op `No Managed Code`.

## Controle achteraf

Controleer dat de module wereldwijd in IIS is geregistreerd, dat de Application Pool op `No Managed Code` draait en dat de site reageert.

```powershell safe
Import-Module WebAdministration
Get-WebGlobalModule -Name "AspNetCoreModuleV2"
Get-ItemProperty -Path "IIS:\AppPools\AppPool-KlantPortaal" -Name "managedRuntimeVersion", "state"
Get-WinEvent -FilterHashtable @{LogName='Application'; ProviderName='IIS AspNetCore Module V2'} -MaxEvents 5 -ErrorAction SilentlyContinue
```

Verifieer dat `managedRuntimeVersion` leeg is (`""`), `state` gelijk is aan `Started` en dat er geen kritieke opstartfouten van `IIS AspNetCore Module V2` in het logboek staan.
---
id: wsrv-iis-websocket-signalr-configureren
title: WebSocket Protocol op IIS inschakelen en time-outs afstemmen voor realtime webapplicaties
category: windows-server
subcategory: IIS & Webhosting
description: Installeer de IIS WebSocket Protocol-feature en stem Application Pool idle time-outs en WebSocket-instellingen af voor stabiele SignalR- en realtime verbindingen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, IIS, WebSockets]
tags: [iis, websocket, signalr, realtime, web-websockets, idle timeout, application pool, webhosting, windows server]
wp: [B1-K2-W1, P2-K1-W2]
related: [wsrv-iis-dotnet-hosting-bundle-installeren, iis-app-pool-diagnose, iis-https-binding-certificaat-sni-controleren]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Moderne webapplicaties met live dashboards, meldingen of chats (zoals ASP.NET Core SignalR) gebruiken het **WebSocket-protocol** (`ws://` of `wss://`) voor een langdurige, bidirectionele TCP-verbinding over poort 80 of 443. Op Windows Server is de IIS-onderdeelrol **WebSocket Protocol** (`Web-WebSockets`) standaard niet geïnstalleerd, waardoor clients terugvallen op trage long-polling of verbindingsfouten krijgen.

Zelfs nadat WebSockets zijn ingeschakeld, verbreekt een standaard IIS-configuratie langlopende verbindingen onverwacht wanneer de Application Pool na 20 minuten inactiviteit (`idleTimeout`) wordt gestopt of op het vaste 1740-minuten interval herstart (*recycling*). Door `Web-WebSockets` te installeren en de time-outs, keep-alive en recycling van de Application Pool gericht af te stemmen, blijven realtime sessies stabiel.

| Instelling | Locatie in IIS | Standaardwaarde | Aanbeveling voor WebSockets / SignalR |
| --- | --- | --- | --- |
| `Web-WebSockets` | Windows Feature | Niet geïnstalleerd | Installeren op alle IIS-webservers |
| `webSocket.enabled` | `system.webServer/webSocket` | `True` (na installatie) | `True` op server- of siteniveau |
| `pingInterval` | `system.webServer/webSocket` | `00:00:00` (uit) | Bijv. `00:00:30` om proxy/firewall-time-outs te voorkomen |
| `processModel.idleTimeout` | Application Pool | `00:20:00` (20 min) | `00:00:00` (uit) voor altijd-actieve realtime apps |
| `recycling.periodicRestart.time` | Application Pool | `1.05:00:00` (29 uur) | Uitschakelen (`00:00:00`) en verplaatsen naar vast onderhoudsmoment |

Let op dat eventuele tussenliggende reverse proxies of loadbalancers (zoals ARR, HAProxy of een firewall) eveneens WebSocket-upgradeheaders (`Upgrade: websocket` en `Connection: Upgrade`) moeten doorlaten.

## Stappenplan

Controleer eerst of de IIS-feature `Web-WebSockets` is geïnstalleerd en bekijk de huidige Application Pool-instellingen van de applicatie.

```powershell safe
Get-WindowsFeature -Name Web-WebSockets | Select-Object Name, InstallState

Import-Module WebAdministration
Get-ItemProperty -Path "IIS:\AppPools\AppPool-KlantPortaal" -Name "processModel.idleTimeout", "recycling.periodicRestart.time"
```

Installeer de feature `Web-WebSockets` en schakel WebSockets inclusief een 30-seconden ping-interval in voor de doelwebsite.

```powershell change admin
Install-WindowsFeature -Name Web-WebSockets

Import-Module WebAdministration
Set-WebConfigurationProperty -PSPath "MACHINE/WEBROOT/APPHOST/KlantPortaal" `
    -Filter "system.webServer/webSocket" `
    -Name "enabled" -Value $true

Set-WebConfigurationProperty -PSPath "MACHINE/WEBROOT/APPHOST/KlantPortaal" `
    -Filter "system.webServer/webSocket" `
    -Name "pingInterval" -Value "00:00:30"
```

Stem daarna de Application Pool af zodat inactieve workerprocessen niet halverwege de werkdag worden afgesloten en recycling op een vast nachtelijk tijdstip (bijvoorbeeld `04:00`) plaatsvindt.

```powershell change admin
Import-Module WebAdministration
$appPool = "IIS:\AppPools\AppPool-KlantPortaal"

# Voorkom stoppen bij inactiviteit en schakel standaard 29-uurs recycle uit
Set-ItemProperty -Path $appPool -Name "processModel.idleTimeout" -Value ([TimeSpan]::FromMinutes(0))
Set-ItemProperty -Path $appPool -Name "startMode" -Value "AlwaysRunning"
Set-ItemProperty -Path $appPool -Name "recycling.periodicRestart.time" -Value ([TimeSpan]::FromMinutes(0))

# Stel een vast nachtelijk recycle-moment in om 04:00
Clear-ItemProperty -Path $appPool -Name "recycling.periodicRestart.schedule"
New-ItemProperty -Path $appPool -Name "recycling.periodicRestart.schedule" -Value @{value="04:00:00"}

Restart-WebAppPool -Name "AppPool-KlantPortaal"
```

## Voorbeeld

Onderstaande uitvoer op `SRV-WEB01.contoso.local` laat de geïnstalleerde WebSocket-feature en de toegepaste IIS-configuratie voor site `KlantPortaal` zien.

```text output
PS C:\> Get-WindowsFeature -Name Web-WebSockets

Display Name                                            Name                       Install State
------------                                            ----                       -------------
        [X] WebSocket Protocol                          Web-WebSockets                 Installed

PS C:\> Get-WebConfigurationProperty -PSPath "MACHINE/WEBROOT/APPHOST/KlantPortaal" -Filter "system.webServer/webSocket" -Name "*" | Select-Object enabled, pingInterval

enabled pingInterval
------- ------------
   True 00:00:30
```

## Veelvoorkomende fouten

- **Clients vallen terug op Server-Sent Events of Long Polling:** De feature `Web-WebSockets` ontbreekt op de IIS-server of een tussenliggende firewall/WAF stript de HTTP `Upgrade: websocket`-header.
- **Verbindingen verbreken elke 1 tot 5 minuten bij weinig verkeer:** Een loadbalancer of NAT-firewall sluit inactieve TCP-sessies. Stel `pingInterval` in op `00:00:30` zodat IIS periodiek WebSocket-pingframes verstuurt.
- **Massale reconnects midden op de werkdag:** De standaard 1740-minuten (29 uur) Application Pool-recycle schuift elke dag 5 uur op en valt uiteindelijk tijdens kantooruren. Vervang dit door een vaste tijd via `periodicRestart.schedule`.
- **HTTP 503 of limiet op gelijktijdige verbindingen:** Op Windows Server geldt geen kunstmatige limiet van 10 verbindingen (zoals op Windows-clientversies), maar controleer wel `maxConcurrentRequestsPerCPU` en beschikbare RAM bij duizenden open WebSockets.

## Controle achteraf

Verifieer de WebSocket-configuratie van de site en de Application Pool-waarden met read-only opdrachten.

```powershell safe
Import-Module WebAdministration
Get-WebConfigurationProperty -PSPath "MACHINE/WEBROOT/APPHOST/KlantPortaal" `
    -Filter "system.webServer/webSocket" -Name "enabled", "pingInterval"

Get-ItemProperty -Path "IIS:\AppPools\AppPool-KlantPortaal" |
    Select-Object Name, startMode,
        @{Name='IdleTimeout';Expression={$_.processModel.idleTimeout}},
        @{Name='PeriodicRestart';Expression={$_.recycling.periodicRestart.time}}
```

Controleer dat `enabled` op `True` staat, `pingInterval` gelijk is aan `00:00:30`, `startMode` op `AlwaysRunning` staat en `IdleTimeout` op `00:00:00` is ingesteld.
---
id: wsrv-iis-client-certificate-mapping
title: IIS Client Certificate Authentication en mTLS-verificatie configureren voor interne API's
category: windows-server
subcategory: IIS & Webhosting
description: Configureer wederzijdse TLS (mTLS) en Client Certificate Mapping in IIS zodat alleen clients met een geldig en vertrouwd clientcertificaat toegang krijgen tot een interne API.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, IIS, PKI, TLS]
tags: [iis, mtls, client certificate, sslflags, one-to-one mapping, authenticatie, pki, api beveiliging, windows server]
wp: [P2-K1-W2, P2-K2-W2]
related: [iis-https-binding-certificaat-sni-controleren, wsrv-iis-dotnet-hosting-bundle-installeren, windows-server-rollen-installeren]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij interne machine-to-machine API's is alleen een gebruikersnaam/wachtwoord of een statische API-sleutel vaak kwetsbaar voor lekken en moeilijk te roteren. Met **wederzijdse TLS (mTLS / Client Certificate Authentication)** op IIS bewijst niet alleen de server zijn identiteit via een HTTPS-certificaat, maar moet ook de aanroepende client een geldig X.509-clientcertificaat overleggen dat is uitgegeven door een vertrouwde interne Certification Authority (CA).

In IIS regel je dit via de `sslFlags`-instelling onder `system.webServer/security/access` in combinatie met de rolservice **IIS Client Certificate Mapping Authentication** (`Web-Cert-Auth`) of **Client Certificate Mapping Authentication** (`Web-Client-Auth` voor Active Directory-mapping). Zo blokkeert IIS ongeautoriseerde verzoeken al op TLS-niveau nog voordat de applicatiecode wordt aangeroepen.

| `sslFlags`-combinatie | Betekenis in IIS | Gebruikssituatie |
| --- | --- | --- |
| `Ssl` | Alleen HTTPS verplicht, geen clientcertificaat | Standaard webapplicaties |
| `Ssl, SslNegotiateCert` | HTTPS verplicht, clientcertificaat optioneel | Gemengde API's (bijv. healthcheck zonder certificaat) |
| `Ssl, SslNegotiateCert, SslRequireCert` | HTTPS én geldig clientcertificaat verplicht | Strikte mTLS voor interne API's |
| `Ssl128` | Vereist minimaal 128-bits versleuteling | Optionele aanvulling op bovenstaande vlaggen |

Zorg dat de Root CA en eventuele Intermediate CA die de clientcertificaten uitgeven aanwezig zijn in de lokale **Trusted Root Certification Authorities** (`Cert:\LocalMachine\Root`) van de IIS-server, anders weigert Schannel elk clientcertificaat met HTTP 403.16.

## Stappenplan

Controleer eerst of de site al een geldige HTTPS-binding heeft en welke IIS-authenticatiemodules op de server zijn geïnstalleerd.

```powershell safe
Import-Module WebAdministration
Get-WebBinding -Name "InternAPI" -Protocol "https"
Get-WindowsFeature -Name Web-Cert-Auth, Web-Client-Auth | Select-Object Name, InstallState
```

Installeer de rolservice `Web-Cert-Auth` (IIS Client Certificate Mapping Authentication) en stel `sslFlags` voor de site `InternAPI` in op `Ssl,SslNegotiateCert,SslRequireCert`.

```powershell change admin
Install-WindowsFeature -Name Web-Cert-Auth

Import-Module WebAdministration

# Verplicht HTTPS en een geldig clientcertificaat op de site InternAPI
Set-WebConfigurationProperty -PSPath "MACHINE/WEBROOT/APPHOST" `
    -Location "InternAPI" `
    -Filter "system.webServer/security/access" `
    -Name "sslFlags" `
    -Value "Ssl,SslNegotiateCert,SslRequireCert"
```

Wil je naast geldige CA-verificatie ook op IIS-niveau afdwingen dat alleen een specifiek clientcertificaat (op basis van `Subject` of `Issuer`) toegang krijgt, schakel dan `iisClientCertificateMappingAuthentication` in voor de locatie `InternAPI`.

```powershell change admin
Import-Module WebAdministration

# Schakel IIS Client Certificate Mapping (Many-to-One) in voor InternAPI
Set-WebConfigurationProperty -PSPath "MACHINE/WEBROOT/APPHOST" `
    -Location "InternAPI" `
    -Filter "system.webServer/security/authentication/iisClientCertificateMappingAuthentication" `
    -Name "enabled" -Value $true

Set-WebConfigurationProperty -PSPath "MACHINE/WEBROOT/APPHOST" `
    -Location "InternAPI" `
    -Filter "system.webServer/security/authentication/iisClientCertificateMappingAuthentication" `
    -Name "manyToOneCertificateMappingsEnabled" -Value $true
```

Let op: als de applicatie zelf (bijvoorbeeld ASP.NET Core Certificate Authentication) de eigenschappen van het clientcertificaat controleert, is alleen `sslFlags = Ssl,SslNegotiateCert,SslRequireCert` voldoende en laat je `iisClientCertificateMappingAuthentication` uitgeschakeld.

## Voorbeeld

Onderstaande uitvoer op `SRV-WEB01.contoso.local` toont de toegepaste `sslFlags`-configuratie en een geslaagde mTLS-aanroep met `Invoke-WebRequest` voorzien van een clientcertificaat.

```text output
PS C:\> Get-WebConfigurationProperty -PSPath "MACHINE/WEBROOT/APPHOST" -Location "InternAPI" -Filter "system.webServer/security/access" -Name "sslFlags"

Value : Ssl, SslNegotiateCert, SslRequireCert

PS C:\> $cert = Get-ChildItem Cert:\LocalMachine\My | Where-Object Subject -like "*CN=srv-app01*" | Select-Object -First 1
PS C:\> (Invoke-WebRequest -Uri "https://api.contoso.local/health" -Certificate $cert).StatusCode
200
```

## Veelvoorkomende fouten

- **HTTP 403.7 (Client certificate required):** De client heeft geen certificaat meegestuurd, of het certificaat mist de Extended Key Usage **Client Authentication** (`1.3.6.1.5.5.7.3.2`).
- **HTTP 403.16 (Client certificate is untrusted or invalid):** De uitgevende CA staat niet in `Cert:\LocalMachine\Root` op de IIS-server, of de CRL (Certificate Revocation List) is onbereikbaar vanaf de server.
- **HTTP 403.13 (Client certificate revoked):** Het gebruikte clientcertificaat is ingetrokken door de CA of de lokale CRL-cache is verlopen. Controleer intrekking met `certutil -verify`.
- **TLS 1.3 handshake-problemen bij pad-specifieke `sslFlags`:** Als `SslRequireCert` alleen op een submap (zoals `/api/secure`) staat in plaats van de hele site, is post-handshake renegotiation nodig. Bij strikte mTLS is het betrouwbaarder om `SslRequireCert` op de volledige API-site of een eigen hostname/binding in te stellen.

## Controle achteraf

Controleer de actieve `sslFlags`, de aanwezige vertrouwde Root CA's en test zowel een aanroep zonder certificaat (moet HTTP 403 geven) als met een geldig clientcertificaat.

```powershell safe
Import-Module WebAdministration
Get-WebConfigurationProperty -PSPath "MACHINE/WEBROOT/APPHOST" `
    -Location "InternAPI" `
    -Filter "system.webServer/security/access" -Name "sslFlags"

Get-ChildItem -Path Cert:\LocalMachine\Root |
    Where-Object { $_.Subject -like "*Contoso*" } |
    Select-Object Subject, Thumbprint, NotAfter
```

Controleer in de uitvoer dat `sslFlags` exact `Ssl, SslNegotiateCert, SslRequireCert` bevat en dat het interne Root CA-certificaat geldig en niet verlopen is.
---
id: wsrv-msmq-message-queuing-beheer
title: Microsoft Message Queuing (MSMQ) installeren, wachtrijen monitoren en dode berichten afhandelen
category: windows-server
subcategory: Applicatiehosting
description: Installeer de MSMQ-serverrol op Windows Server, maak private wachtrijen aan met PowerShell, monitor de wachtrijdiepte en handel onbezorgbare berichten in de Dead-Letter Queue af.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, MSMQ]
tags: [msmq, message queuing, wachtrijen, dead letter queue, get-msmqqueue, applicatiehosting, monitoring, powershell, windows server]
wp: [B1-K2-W1, B1-K2-W2]
related: [windows-server-rollen-installeren, wsrv-task-scheduler-service-account-batch, wsrv-iis-dotnet-hosting-bundle-installeren]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

**Microsoft Message Queuing (MSMQ)** is een ingebouwde Windows Server-berichtenwachtrij die applicaties asynchroon en betrouwbaar met elkaar laat communiceren, ook wanneer de ontvangende dienst tijdelijk onbereikbaar is. Veel bestaande .NET-bedrijfsapplicaties, ERP-koppelingen en WCF-services vertrouwen op lokale of externe MSMQ-wachtrijen voor orderverwerking en achtergrondtaken.

Zonder actief beheer kan een vastgelopen consument ervoor zorgen dat berichten zich opstapelen tot het MSMQ-opslagquotum (standaard 1 GB op de server) volloopt, waardoor alle applicaties op de host geen berichten meer kunnen versturen. Met de PowerShell-module `MSMQ` richt je wachtrijen gestandaardiseerd in, bewaak je het aantal wachtende berichten (`MessageCount`) en inspecteer of leeg je systeemwachtrijen zoals de **Dead-Letter Queue (DLQ)**.

| MSMQ-wachtrijtype | Parameter `-QueueType` | Kenmerk |
| --- | --- | --- |
| Private Queue | `Private` | Lokaal op server geregistreerd (`.\private$\naam`); snel en geen AD-afhankelijkheid |
| Public Queue | `Public` | Gepubliceerd in Active Directory; vereist `MSMQ-Directory` |
| System Dead-Letter | `SystemDeadLetter` | Bevat niet-transactionele berichten die niet bezorgd konden worden |
| System Transactional Dead-Letter | `SystemTransactionalDeadLetter` | Bevat verlopen of geweigerde transactionele berichten |

Gebruik in moderne omgevingen bijna altijd **Private Queues** met `-Transactional` voor bedrijfskritische berichten zodat berichten gegarandeerd exact één keer en in volgorde worden verwerkt.

## Stappenplan

Controleer eerst of de MSMQ-features al zijn geïnstalleerd en wat de status is van de Windows-service `MSMQ`.

```powershell safe
Get-WindowsFeature -Name MSMQ* | Select-Object Name, InstallState
Get-Service -Name MSMQ -ErrorAction SilentlyContinue | Select-Object Name, Status, StartType
```

Installeer de kernfeature `MSMQ-Server` (en optioneel `MSMQ-HTTP-Support` als applicaties via HTTP/HTTPS berichten versturen) en maak vervolgens een transactionele private wachtrij aan voor een applicatie.

```powershell change admin
Install-WindowsFeature -Name MSMQ-Server -IncludeManagementTools

# Maak een nieuwe transactionele private wachtrij aan
New-MsmqQueue -Name "orders-verwerking" -QueueType Private -Transactional

# Geef het applicatieserviceaccount rechten op de wachtrij
Set-MsmqQueueACL -InputObject (Get-MsmqQueue -Name "orders-verwerking" -QueueType Private) `
    -UserName "CONTOSO\gmsa-app01$" `
    -Allow FullControl
```

Wanneer berichten niet meer worden verwerkt en in de Dead-Letter Queue belanden, controleer je eerst de aantallen en de bijbehorende applicatielogs. Pas nadat de oorzaak is opgelost en eventueel berichten zijn geback-upt of opnieuw aangeboden, ruim je een volle Dead-Letter Queue op.

```powershell change admin
# Controleer eerst de omvang van dode berichten
Get-MsmqQueue -QueueType SystemDeadLetter, SystemTransactionalDeadLetter |
    Select-Object QueueName, MessageCount, BytesInQueue

# Alleen uitvoeren na analyse: leeg de niet-transactionele Dead-Letter Queue
Get-MsmqQueue -QueueType SystemDeadLetter | Clear-MsmqQueue -Confirm:$false
```

## Voorbeeld

Onderstaande uitvoer op `SRV-APP01.contoso.local` laat het overzicht van alle private en systeemwachtrijen zien inclusief het aantal wachtende berichten en het schijfverbruik in bytes.

```text output
PS C:\> Get-MsmqQueue -QueueType Private | Select-Object QueueName, Transactional, MessageCount, BytesInQueue

QueueName                   Transactional MessageCount BytesInQueue
---------                   ------------- ------------ ------------
private$\orders-verwerking           True           14        28672
private$\facturen-export             True            0            0

PS C:\> Get-MsmqQueue -QueueType SystemDeadLetter, SystemTransactionalDeadLetter | Select-Object QueueName, MessageCount

QueueName     MessageCount
---------     ------------
DEADLETTER               0
XACTDEADLETTER           3
```

## Veelvoorkomende fouten

- **MSMQ-opslaglimiet bereikt (`Insufficient resources`):** Zodra het totaal van alle wachtrijen plus journal-berichten het standaardquotum van 1 GB bereikt, blokkeert MSMQ nieuwe berichten. Schakel onnodige journaling (`-JournalQuota`) uit of verhoog de serverlimiet via Computer Management onder *Message Queuing -> Properties*.
- **Transactioneel bericht gestuurd naar niet-transactionele wachtrij:** Het bericht verdwijnt direct in de `XACTDEADLETTER`-wachtrij zonder foutmelding bij de verzender. Controleer altijd of `Transactional` op `True` staat als de applicatie transacties gebruikt.
- **Toegang geweigerd (`Access Denied`) na herinrichting wachtrij:** Alleen de maker en lokale Administrators hebben standaard rechten op een nieuwe private wachtrij. Ken het applicatieserviceaccount expliciet rechten toe met `Set-MsmqQueueACL`.
- **Verstopte `C:\Windows\System32\msmq\storage`-map:** Oude `.mq`-opslagbestanden worden door MSMQ periodiek opgeruimd (standaard elke 6 uur), maar bij een plotselinge piek kan de systeempartitie vollopen. Bewaak zowel `MessageCount` als vrije schijfruimte op `C:`.

## Controle achteraf

Controleer de status van de MSMQ-service, alle actieve wachtrijen en de grootte van de MSMQ-opslagmap.

```powershell safe
Get-Service -Name MSMQ | Select-Object Name, Status, StartType
Get-MsmqQueue -QueueType Private, SystemDeadLetter, SystemTransactionalDeadLetter |
    Select-Object QueueName, MessageCount, BytesInQueue
Get-ChildItem -Path "C:\Windows\System32\msmq\storage" -Filter "*.mq" |
    Measure-Object -Property Length -Sum |
    Select-Object Count, @{Name='SizeMB';Expression={[math]::Round($_.Sum / 1MB, 2)}}
```

Controleer in de uitvoer dat de service `MSMQ` op `Running` staat, dat `MessageCount` in productiewachtrijen daalt (verwerkt wordt) en dat het totale opslagverbruik ruim onder het ingestelde MSMQ-quotum blijft.
---
id: wsrv-task-scheduler-service-account-batch
title: Achtergrondtaken op Windows Server veilig uitvoeren met gMSA en Log on as a batch job
category: windows-server
subcategory: Beheer & Automatisering
description: Plan terugkerende achtergrondtaken en PowerShell-scripts veilig in de Windows Task Scheduler met een Group Managed Service Account (gMSA) zonder opgeslagen wachtwoorden.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Task Scheduler, Active Directory]
tags: [task scheduler, scheduled task, gmsa, batch job, sebatchlogonright, register-scheduledtask, automatisering, beveiliging, windows server]
wp: [B1-K2-W1, P2-K2-W2]
related: [ad-gmsa-gebruik-beheren, wsrv-sql-service-accounts-gmsa-spn, wsrv-msmq-message-queuing-beheer]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel beheertaken op Windows Server — zoals nachtelijke exports, logrotatie of synchronisatiescripts — draaien via de **Windows Task Scheduler**. Wanneer deze taken draaien onder een persoonlijk beheerdersaccount of een regulier serviceaccount met vast wachtwoord, stoppen ze zodra het wachtwoord verloopt en vormen opgeslagen inloggegevens een beveiligingsrisico.

Door een **Group Managed Service Account (gMSA)** als uitvoerend account te koppelen met `LogonType Password` via PowerShell, beheert Active Directory het wachtwoord volledig automatisch. De GUI van Task Scheduler ondersteunt het aanmaken van gMSA-taken niet rechtstreeks (omdat die altijd om een wachtwoord vraagt); via PowerShell (`Register-ScheduledTask`) werkt dit foutloos. Daarnaast moet het gMSA beschikken over het lokale gebruikersrecht **Log on as a batch job** (`SeBatchLogonRight`).

| Onderdeel | Waarde / Instelling | Doel |
| --- | --- | --- |
| Accounttype | `CONTOSO\gmsa-tasks01$` | Automatische wachtwoordrotatie, geen opgeslagen wachtwoord |
| `LogonType` | `Password` | Vereiste waarde voor gMSA in `New-ScheduledTaskPrincipal` |
| Gebruikersrecht | `SeBatchLogonRight` | Staat uitvoering van geplande taken zonder interactieve sessie toe |
| Scriptmap-rechten | Alleen-lezen (`ReadAndExecute`) voor gMSA | Voorkomt dat gecompromitteerd script zichzelf kan aanpassen |

Geef een gMSA voor geplande taken altijd minimale rechten (*least privilege*): alleen leesrechten op de scriptmap, schrijfrechten op de specifieke doelmap of logmap en alleen `RunLevel Highest` als de taak daadwerkelijk lokale administratorrechten nodig heeft.

## Stappenplan

Controleer eerst op de doelserver (`SRV-APP01`) of het gMSA al is geïnstalleerd en bereikbaar is.

```powershell safe
Test-ADServiceAccount -Identity "gmsa-tasks01"
Get-ScheduledTask -TaskPath "\Contoso\" -ErrorAction SilentlyContinue | Select-Object TaskName, State
```

Ken daarna het recht **Log on as a batch job** (`SeBatchLogonRight`) toe aan `CONTOSO\gmsa-tasks01$` (indien dit nog niet via een domein-GPO is uitgerold) en registreer de geplande taak via PowerShell.

```powershell change admin
# Stap 1: Controleer en wijs het gMSA toe in een geplande taak (zonder wachtwoordprompt)
$action = New-ScheduledTaskAction -Execute "powershell.exe" `
    -Argument "-NoProfile -NonInteractive -ExecutionPolicy Bypass -File `"C:\Scripts\Export-Logbestanden.ps1`""

$trigger = New-ScheduledTaskTrigger -Daily -At "02:30"

$principal = New-ScheduledTaskPrincipal -UserId "CONTOSO\gmsa-tasks01$" `
    -LogonType Password `
    -RunLevel Limited

$settings = New-ScheduledTaskSettingsSet `
    -ExecutionTimeLimit (New-TimeSpan -Hours 1) `
    -RestartCount 2 `
    -RestartInterval (New-TimeSpan -Minutes 5) `
    -StartWhenAvailable

Register-ScheduledTask -TaskName "Contoso-LogExport" `
    -TaskPath "\Contoso\" `
    -Action $action `
    -Trigger $trigger `
    -Principal $principal `
    -Settings $settings `
    -Description "Dagelijkse logexport uitgevoerd onder gMSA"
```

Start de taak vervolgens eenmalig handmatig om te testen of het gMSA correct inlogt en het script foutloos draait.

```powershell change admin
Start-ScheduledTask -TaskName "Contoso-LogExport" -TaskPath "\Contoso\"
```

## Voorbeeld

Onderstaande uitvoer op `SRV-APP01.contoso.local` toont de geregistreerde taak, het gekoppelde gMSA en het resultaat (`LastTaskResult : 0`) na een succesvolle testrun.

```text output
PS C:\> Get-ScheduledTask -TaskName "Contoso-LogExport" -TaskPath "\Contoso\" | Select-Object TaskName, State, @{Name='UserId';Expression={$_.Principal.UserId}}, @{Name='LogonType';Expression={$_.Principal.LogonType}}

TaskName          State UserId               LogonType
--------          ----- ------               ---------
Contoso-LogExport Ready CONTOSO\gmsa-tasks01$ Password

PS C:\> Get-ScheduledTaskInfo -TaskName "Contoso-LogExport" -TaskPath "\Contoso\" | Select-Object LastRunTime, LastTaskResult, NextRunTime

LastRunTime         LastTaskResult NextRunTime
-----------         -------------- -----------
9-12-2026 16:40:12               0 10-12-2026 02:30:00
```

## Veelvoorkomende fouten

- **Foutcode `2147943785` (`0x80070569` - Logon failure):** Het gMSA mist het gebruikersrecht **Log on as a batch job** (`SeBatchLogonRight`). Voeg het gMSA toe via een GPO onder *Computer Configuration -> Policies -> Windows Settings -> Security Settings -> Local Policies -> User Rights Assignment*.
- **Taak mislukt na openen en opslaan in de Task Scheduler GUI:** Wanneer je een gMSA-taak in de grafische Task Scheduler aanpast en op *OK* klikt, vraagt de GUI om een wachtwoord. Pas gMSA-taken daarom altijd aan met `Set-ScheduledTask` in PowerShell.
- **Foutcode `0x1` uit `powershell.exe`:** Het scriptbestand is onbereikbaar voor het gMSA (ontbrekende NTFS-leesrechten op `C:\Scripts`) of het pad bevat spaties zonder dubbele aanhalingstekens.
- **Taak blijft eindeloos op `Running` staan:** Een commando in het script wacht op gebruikersinvoer (bijvoorbeeld een bevestigingsprompt). Gebruik altijd `-NonInteractive` bij `powershell.exe` en stel `-ExecutionTimeLimit` in.

## Controle achteraf

Controleer de uitvoeringsstatus, de laatste retourcode (`0` betekent succesvol) en de recente gebeurtenissen in het TaskScheduler-logboek.

```powershell safe
Get-ScheduledTaskInfo -TaskName "Contoso-LogExport" -TaskPath "\Contoso\" |
    Select-Object TaskName, LastRunTime, LastTaskResult, NumberOfMissedRuns

Get-WinEvent -FilterHashtable @{LogName='Microsoft-Windows-TaskScheduler/Operational'; Id=102,201,203} -MaxEvents 5 |
    Where-Object { $_.Message -like "*Contoso-LogExport*" } |
    Select-Object TimeCreated, Id, Message
```

Controleer in de uitvoer dat `LastTaskResult` gelijk is aan `0` en dat Event ID `102` (Task completed) zonder foutcode in het `Microsoft-Windows-TaskScheduler/Operational`-logboek staat.
