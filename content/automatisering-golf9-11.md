---
id: auto-ps-dns-zone-records-bulk-csv
title: Windows DNS-records in bulk aanmaken, bijwerken en controleren vanuit CSV met PowerShell
category: automatisering
subcategory: PowerShell
description: DNS A- en CNAME-records op Windows DNS-servers idempotent aanmaken, aanpassen en verifiëren vanuit een CSV-bronbestand met PowerShell.
kind: script
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gemiddeld
tech: [PowerShell, Windows DNS, DnsServer, CSV]
tags: [PowerShell, DNS, DnsServer, CSV, bulk, idempotent, A-record, CNAME, automatisering, Windows Server]
wp: [P2-K1-W2, B1-K2-W2]
related: [powershell-active-directory-bulk-onderhoud, powershell-pscustomobject-rapporten-bouwen, auto-ps-dhcp-leases-export-conflict-audit]
status: practice
errorcodes: []
source: Microsoft Learn DnsServer Module | https://learn.microsoft.com/en-us/powershell/module/dnsserver/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij migraties, nieuwe applicatie-omgevingen of netwerkherindelingen moeten tientallen tot honderden DNS-records foutloos worden doorgevoerd. Handmatig klikken in de DNS Manager is foutgevoelig en slecht reproduceerbaar. Met de `DnsServer`-module en een CSV-bestand automatiseer je DNS-beheer idempotent: bestaande records blijven ongemoeid als ze al kloppen, afwijkende IP-adressen of TTL-waarden worden netjes bijgewerkt en ontbrekende records worden aangemaakt.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `Get-DnsServerResourceRecord` | Haalt bestaande records uit een DNS-zone op | Controleren of een A- of CNAME-record al bestaat |
| `Add-DnsServerResourceRecordA` | Maakt een nieuw IPv4 A-record aan | Registreren van servers en VIP-adressen (optioneel met `-CreatePtr`) |
| `Add-DnsServerResourceRecordCName` | Maakt een nieuw CNAME-aliasrecord aan | Koppelen van applicatienamen aan een canonieke hostnaam |
| `Set-DnsServerResourceRecord` | Werkt een bestaand record bij via `OldInputObject` en `NewInputObject` | Idempotent wijzigen van IP-adres of `TimeToLive` |
| `Resolve-DnsName` | Voert een DNS-query uit tegen een specifieke server | Directe verificatie na doorvoeren van de CSV |
| `-WhatIf` | Simuleert wijzigingen zonder ze toe te passen | Veilige dry-run tijdens voorbereiding van een change |

## Stappenplan en voorbeeldscript

Maak eerst een CSV-bestand (`C:\Beheer\dns-records.csv`) aan met de kolommen `ZoneName,HostName,RecordType,Target,TTLSeconds,CreatePtr`. Voor een `A`-record bevat `Target` het IPv4-adres; voor een `CNAME`-record de FQDN inclusief afsluitende punt (bijvoorbeeld `web01.intern.local.`).

Voer daarna eerst een droge controle uit of pas het onderstaande script toe met `[CmdletBinding(SupportsShouldProcess)]` zodat je `-WhatIf` kunt gebruiken vóór de definitieve uitvoering.

```powershell change
[CmdletBinding(SupportsShouldProcess)]
param(
    [Parameter(Mandatory)]
    [string]$CsvPath,

    [Parameter(Mandatory)]
    [string]$DnsServer
)

Import-Module DnsServer -ErrorAction Stop
$rows = Import-Csv -Path $CsvPath -Delimiter ';'
$rapport = [System.Collections.Generic.List[object]]::new()

foreach ($row in $rows) {
    $zone = $row.ZoneName.Trim()
    $hostName = $row.HostName.Trim()
    $type = $row.RecordType.Trim().ToUpper()
    $target = $row.Target.Trim()
    $ttl = [TimeSpan]::FromSeconds([int]$row.TTLSeconds)
    $createPtr = ($row.CreatePtr -eq 'True')

    $bestaand = Get-DnsServerResourceRecord -ComputerName $DnsServer -ZoneName $zone `
        -Name $hostName -RRType $type -ErrorAction SilentlyContinue

    if (-not $bestaand) {
        if ($PSCmdlet.ShouldProcess("$hostName.$zone ($type -> $target)", 'Aanmaken')) {
            if ($type -eq 'A') {
                Add-DnsServerResourceRecordA -ComputerName $DnsServer -ZoneName $zone `
                    -Name $hostName -IPv4Address $target -TimeToLive $ttl -CreatePtr:$createPtr -ErrorAction Stop
            } elseif ($type -eq 'CNAME') {
                Add-DnsServerResourceRecordCName -ComputerName $DnsServer -ZoneName $zone `
                    -Name $hostName -HostNameAlias $target -TimeToLive $ttl -ErrorAction Stop
            }
        }
        $actie = 'Aangemaakt'
    } else {
        $huidigeWaarde = if ($type -eq 'A') {
            $bestaand.RecordData.IPv4Address.IPAddressToString
        } else {
            $bestaand.RecordData.HostNameAlias
        }

        if ($huidigeWaarde -ne $target -or $bestaand.TimeToLive -ne $ttl) {
            $nieuw = $bestaand.Clone()
            if ($type -eq 'A') {
                $nieuw.RecordData.IPv4Address = [System.Net.IPAddress]::Parse($target)
            } else {
                $nieuw.RecordData.HostNameAlias = $target
            }
            $nieuw.TimeToLive = $ttl

            if ($PSCmdlet.ShouldProcess("$hostName.$zone ($huidigeWaarde -> $target)", 'Bijwerken')) {
                Set-DnsServerResourceRecord -ComputerName $DnsServer -ZoneName $zone `
                    -OldInputObject $bestaand -NewInputObject $nieuw -ErrorAction Stop
            }
            $actie = 'Bijgewerkt'
        } else {
            $actie = 'Ongewijzigd'
        }
    }

    $rapport.Add([pscustomobject]@{
        Zone   = $zone
        Host   = $hostName
        Type   = $type
        Target = $target
        Actie  = $actie
    })
}

$rapport | Format-Table -AutoSize
```

## Voorbeeld

```text output
Zone         Host   Type  Target               Actie
----         ----   ----  ------               -----
intern.local app01  A     10.20.30.41          Aangemaakt
intern.local app02  A     10.20.30.42          Ongewijzigd
intern.local portal CNAME app01.intern.local.  Bijgewerkt
```

## Veelvoorkomende fouten

- **Ontbrekende Reverse Lookup Zone bij `-CreatePtr`**: Als de bijbehorende reverse zone niet op de DNS-server bestaat, faalt `Add-DnsServerResourceRecordA` met een foutmelding over de PTR-zone. Controleer vooraf met `Get-DnsServerZone` of de reverse zone aanwezig is.
- **Verkeerd scheidingsteken in CSV**: Nederlandse Excel-exports gebruiken `;`, terwijl `Import-Csv` standaard `,` verwacht. Geef `-Delimiter ';'` expliciet mee of converteer het bronbestand vooraf.
- **Meerdere A-records (round-robin) op dezelfde naam**: `Get-DnsServerResourceRecord` geeft dan een array terug, waardoor `$bestaand.Clone()` mislukt. Filter in round-robin-scenario's ook op het oude IP-adres of beheer die records apart.
- **Vergeten afsluitende punt bij CNAME-vergelijking**: Windows DNS retourneert `HostNameAlias` altijd met een afsluitende punt (`app01.intern.local.`). Zonder die punt in de CSV ziet het script het record bij elke run onterecht als afwijkend.

## Controle achteraf

Verifieer alle records uit de CSV rechtstreeks tegen de autoritatieve DNS-server en herhaal het script met `-WhatIf` om te bevestigen dat alle regels `Ongewijzigd` rapporteren.

```powershell safe
Import-Csv -Path 'C:\Beheer\dns-records.csv' -Delimiter ';' | ForEach-Object {
    $fqdn = "$($_.HostName).$($_.ZoneName)"
    $res = Resolve-DnsName -Name $fqdn -Type $_.RecordType -Server 'dc01.intern.local' -ErrorAction SilentlyContinue
    [pscustomobject]@{
        FQDN     = $fqdn
        Verwacht = $_.Target
        Gevonden = ($res.IPAddress, $res.NameHost | Where-Object { $_ }) -join ', '
    }
} | Format-Table -AutoSize
```

---
id: auto-ps-dhcp-leases-export-conflict-audit
title: DHCP-scopes, leasebezetting en reserveringen op meerdere servers rapporteren met PowerShell
category: automatisering
subcategory: PowerShell
description: Automatisch alle geautoriseerde Windows DHCP-servers inventariseren op scopebezetting, BAD_ADDRESS-conflicten en reserveringen met PowerShell.
kind: script
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gemiddeld
tech: [PowerShell, Windows DHCP, DhcpServer, Active Directory]
tags: [PowerShell, DHCP, DhcpServer, scopes, leases, BAD_ADDRESS, reserveringen, capaciteit, audit, Windows Server]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-ps-dns-zone-records-bulk-csv, powershell-pscustomobject-rapporten-bouwen, powershell-html-rapport-css-mail-genereren]
status: practice
errorcodes: []
source: Microsoft Learn DhcpServer Module | https://learn.microsoft.com/en-us/powershell/module/dhcpserver/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een vollopende DHCP-scope of een reeks IP-conflicten (`BAD_ADDRESS`) leidt direct tot werkplekken en printers die geen netwerktoegang meer krijgen. Door periodiek alle geautoriseerde DHCP-servers in Active Directory uit te lezen, signaleer je vroegtijdig scopes boven 80% bezetting, spoor je dubbele statische IP-adressen op en houd je een actueel overzicht van reserveringen en failover-relaties.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `Get-DhcpServerInDC` | Haalt alle in AD geautoriseerde DHCP-servers op | Automatische doelwitlijst zonder handmatige servernamen |
| `Get-DhcpServerv4Scope` | Levert alle IPv4-scopes met bereik en status | Controleren van actieve en uitgeschakelde scopes |
| `Get-DhcpServerv4ScopeStatistics` | Berekent `PercentageInUse`, `InUse` en `Free` | Capaciteitsbewaking en drempelwaarde-alerts |
| `Get-DhcpServerv4Lease` | Haalt actieve en geweigerde leases per scope op | Opsporen van `Declined` of `BadAddress`-conflicten |
| `Get-DhcpServerv4Reservation` | Exporteert statische DHCP-reserveringen | Documentatie en vergelijking tussen failover-partners |
| `Export-Csv -NoTypeInformation` | Slaat objecten op als schoon CSV-rapport | Archivering voor audit of verdere analyse in Excel |

## Stappenplan en voorbeeldscript

Voer het script uit vanaf een beheerwerkplek met RSAT-DHCP geïnstalleerd en leesrechten op de DHCP-servers (bijvoorbeeld lid van `DHCP Users` of `DHCP Administrators`).

```powershell safe
param(
    [int]$WarningThreshold = 80,
    [string]$ExportDir = 'C:\Beheer\Rapporten\DHCP'
)

Import-Module DhcpServer -ErrorAction Stop
New-Item -Path $ExportDir -ItemType Directory -Force | Out-Null
$stamp = Get-Date -Format 'yyyyMMdd-HHmm'

$dhcpServers = Get-DhcpServerInDC | Select-Object -ExpandProperty DnsName
$scopeRapport = [System.Collections.Generic.List[object]]::new()
$conflictRapport = [System.Collections.Generic.List[object]]::new()

foreach ($server in $dhcpServers) {
    try {
        $scopes = Get-DhcpServerv4Scope -ComputerName $server -ErrorAction Stop
        $stats = Get-DhcpServerv4ScopeStatistics -ComputerName $server -ErrorAction Stop |
            Group-Object -Property ScopeId -AsHashTable -AsString
    } catch {
        Write-Warning "DHCP-server $server niet bereikbaar: $($_.Exception.Message)"
        continue
    }

    foreach ($scope in $scopes) {
        $sid = $scope.ScopeId.IPAddressToString
        $st = $stats[$sid]
        $leases = Get-DhcpServerv4Lease -ComputerName $server -ScopeId $sid -ErrorAction SilentlyContinue
        $reserveringen = Get-DhcpServerv4Reservation -ComputerName $server -ScopeId $sid -ErrorAction SilentlyContinue

        $conflicten = $leases | Where-Object {
            $_.AddressState -eq 'Declined' -or $_.HostName -eq 'BAD_ADDRESS'
        }

        foreach ($c in $conflicten) {
            $conflictRapport.Add([pscustomobject]@{
                Server       = $server
                ScopeId      = $sid
                IPAddress    = $c.IPAddress.IPAddressToString
                ClientId     = $c.ClientId
                AddressState = $c.AddressState
                HostName     = $c.HostName
            })
        }

        $pct = if ($st) { [math]::Round($st.PercentageInUse, 1) } else { 0 }
        $scopeRapport.Add([pscustomobject]@{
            Server          = $server
            ScopeId         = $sid
            Name            = $scope.Name
            State           = $scope.State
            InUse           = $st.InUse
            Free            = $st.Free
            PercentageInUse = $pct
            Reservations    = ($reserveringen | Measure-Object).Count
            Conflicts       = ($conflicten | Measure-Object).Count
            StatusAlert     = if ($pct -ge $WarningThreshold) { 'WAARSCHUWING' } else { 'OK' }
        })
    }
}

$scopeRapport | Export-Csv -Path "$ExportDir\dhcp-scopes-$stamp.csv" -NoTypeInformation -Delimiter ';'
$conflictRapport | Export-Csv -Path "$ExportDir\dhcp-conflicten-$stamp.csv" -NoTypeInformation -Delimiter ';'

$scopeRapport | Sort-Object PercentageInUse -Descending | Format-Table -AutoSize
```

## Voorbeeld

```text output
Server             ScopeId     Name             State  InUse Free PercentageInUse Reservations Conflicts StatusAlert
------             -------     ----             -----  ----- ---- --------------- ------------ --------- -----------
dhcp01.intern.loc  10.20.40.0  VLAN40-WiFi      Active   218   22            90.8            4         2 WAARSCHUWING
dhcp01.intern.loc  10.20.10.0  VLAN10-Werkplek  Active   142   98            59.2           18         0 OK
dhcp02.intern.loc  10.20.20.0  VLAN20-Printers  Active    31   69            31.0           31         0 OK
```

## Veelvoorkomende fouten

- **Ontbrekende RPC/CIM-toegang op de DHCP-server**: De `DhcpServer`-module gebruikt CIM/WMI over WinRM of DCOM. Controleer of WinRM draait en of de firewall poort 5985 toestaat tussen beheerwerkplek en DHCP-server.
- **Vergeten van Failover-partners in de telling**: Bij DHCP Failover rapporteren beide servers dezelfde scope. Filter in capaciteitsrapporten op unieke `ScopeId` of neem `Get-DhcpServerv4Failover` mee om dubbel tellen te voorkomen.
- **Lege `HostName` bij `BAD_ADDRESS`-detectie**: Afhankelijk van de Windows Server-versie staat een conflict zowel op `AddressState -eq 'Declined'` als op `HostName -eq 'BAD_ADDRESS'`. Controleer altijd beide eigenschappen.
- **Geen rechten via `DHCP Users`**: Standaard domeingebruikers mogen geen leases uitlezen. Voeg het service-account voor rapportage toe aan de groep `DHCP Users` in plaats van `Domain Admins`.

## Controle achteraf

Controleer of de CSV-bestanden zijn aangemaakt en verifieer eventuele failover-synchronisatie op scopes met waarschuwingen.

```powershell safe
Get-ChildItem -Path 'C:\Beheer\Rapporten\DHCP' -Filter '*.csv' |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 4 Name, Length, LastWriteTime

Get-DhcpServerv4Failover -ComputerName 'dhcp01.intern.loc' |
    Select-Object Name, PartnerServer, Mode, State
```

---
id: auto-ps-certificaat-vervaldatum-audit-servers
title: Bijna verlopen Windows- en IIS-certificaten op alle servers automatisch opsporen met PowerShell
category: automatisering
subcategory: PowerShell
description: Certificaten in de LocalMachine-store en IIS HTTPS-bindings op meerdere Windows-servers centraal controleren op naderende vervaldatums.
kind: script
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gemiddeld
tech: [PowerShell, PKI, IIS, WinRM, TLS]
tags: [PowerShell, certificaten, TLS, SSL, vervaldatum, PKI, IIS, Invoke-Command, audit, security]
wp: [P2-K1-W2, B1-K3-W2]
related: [auto-ps-iis-sites-bindings-inventaris, auto-ps-teams-slack-adaptive-card-webhook, powershell-html-rapport-css-mail-genereren]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell PKI Provider | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.security/about/about_certificate_provider | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een verlopen TLS-certificaat op een IIS-webserver, ADFS-knooppunt of interne API veroorzaakt directe verstoringen en vertrouwensfouten bij gebruikers. Door dagelijks of wekelijks alle Windows-servers via PowerShell Remoting te scannen op certificaten die binnen 30 dagen verlopen, plan je vernieuwingen ruim op tijd in en voorkom je onverwachte downtime.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `Cert:\LocalMachine\My` | PowerShell-provider voor machinecertificaten | Uitlezen van server-, IIS- en LDAPS-certificaten |
| `Invoke-Command` | Voert een scriptblok parallel uit op externe servers | Snel scannen van tientallen servers via WinRM |
| `NotAfter` | Vervaldatum (`DateTime`) van het X.509-certificaat | Berekenen van het aantal resterende dagen |
| `HasPrivateKey` | Geeft aan of de privésleutel aanwezig is | Onderscheid maken tussen actieve servercertificaten en losse public keys |
| `Get-WebBinding` | Haalt IIS-bindings en gekoppelde `certificateHash` op | Zien of een bijna verlopen certificaat actief in IIS wordt gebruikt |
| `Thumbprint` | Unieke SHA-1 vingerafdruk van het certificaat | Koppelen van certificaten aan IIS-bindings en vernieuwingsverzoeken |

## Stappenplan en voorbeeldscript

Het onderstaande script leest een lijst servers uit Active Directory (of een tekstbestand), verzamelt alle certificaten in `Cert:\LocalMachine\My` die binnen het opgegeven aantal dagen verlopen en markeert of ze actief gebonden zijn aan een IIS-site.

```powershell safe
param(
    [string[]]$Servers = @('web01.intern.local', 'web02.intern.local', 'app01.intern.local'),
    [int]$WarningDays = 30,
    [string]$ExportPath = 'C:\Beheer\Rapporten\certificaten-vervaldatum.csv'
)

$scriptBlock = {
    param([int]$Days)

    $grens = (Get-Date).AddDays($Days)
    $iisHashes = @()

    if (Get-Module -ListAvailable -Name WebAdministration) {
        Import-Module WebAdministration -ErrorAction SilentlyContinue
        $iisHashes = Get-WebBinding -Protocol https -ErrorAction SilentlyContinue |
            Where-Object { $_.certificateHash } |
            Select-Object -ExpandProperty certificateHash -Unique
    }

    Get-ChildItem -Path 'Cert:\LocalMachine\My' | Where-Object {
        $_.NotAfter -le $grens
    } | ForEach-Object {
        $dagenOver = [math]::Floor(($_.NotAfter - (Get-Date)).TotalDays)
        [pscustomobject]@{
            Server        = $env:COMPUTERNAME
            Subject       = $_.Subject
            Issuer        = $_.Issuer
            Thumbprint    = $_.Thumbprint
            NotAfter      = $_.NotAfter.ToString('yyyy-MM-dd')
            DagenResterend = $dagenOver
            HasPrivateKey = $_.HasPrivateKey
            GebruiktInIIS = ($iisHashes -contains $_.Thumbprint)
            Status        = if ($dagenOver -lt 0) { 'VERLOPEN' } else { 'BIJNA_VERLOPEN' }
        }
    }
}

$resultaten = Invoke-Command -ComputerName $Servers -ScriptBlock $scriptBlock `
    -ArgumentList $WarningDays -ThrottleLimit 16 -ErrorAction Continue |
    Select-Object Server, Status, DagenResterend, NotAfter, GebruiktInIIS, Subject, Thumbprint

$resultaten | Sort-Object DagenResterend |
    Export-Csv -Path $ExportPath -NoTypeInformation -Delimiter ';'

$resultaten | Sort-Object DagenResterend |
    Format-Table Server, Status, DagenResterend, NotAfter, GebruiktInIIS, Subject -AutoSize
```

## Voorbeeld

```text output
Server Status         DagenResterend NotAfter   GebruiktInIIS Subject
------ ------         -------------- --------   ------------- -------
WEB01  VERLOPEN                   -2 2026-12-07          True CN=portal.bedrijf.nl
WEB02  BIJNA_VERLOPEN             11 2026-12-20          True CN=api.bedrijf.nl
APP01  BIJNA_VERLOPEN             24 2027-01-02         False CN=app01.intern.local
```

## Veelvoorkomende fouten

- **Hoofd- en kleine letters bij `Thumbprint` vs `certificateHash`**: In sommige Windows-versies zijn hex-hashes uit IIS in kleine letters terwijl `Thumbprint` hoofdletters gebruikt. De PowerShell-operator `-contains` is standaard hoofdletterongevoelig, maar gebruik bij .NET-vergelijkingen altijd `.ToUpperInvariant()`.
- **Vergeten van de `WebHosting`-store**: IIS-servers met veel SNI-certificaten slaan certificaten vaak op in `Cert:\LocalMachine\WebHosting` in plaats van `My`. Breid het pad indien nodig uit naar `@('Cert:\LocalMachine\My', 'Cert:\LocalMachine\WebHosting')`.
- **Oude, ongebruikte certificaten zorgen voor ruis**: Verwijder verlopen certificaten die niet meer gebonden zijn na een vernieuwing, of filter in alerts extra op `GebruiktInIIS -eq $true` of op specifieke `Subject`-patronen.
- **WinRM niet geconfigureerd op DMZ-servers**: Zorg dat HTTPS-WinRM of een beheerde jump-host wordt gebruikt voor servers buiten het domein.

## Controle achteraf

Controleer op een server waar een certificaat net is vernieuwd of de nieuwe vervaldatum actief is en of de IIS-binding naar de nieuwe thumbprint verwijst.

```powershell safe
Invoke-Command -ComputerName 'web01.intern.local' -ScriptBlock {
    Import-Module WebAdministration
    Get-WebBinding -Protocol https |
        Select-Object bindingInformation, certificateHash, certificateStoreName
}
```

---
id: auto-ps-bitlocker-status-ad-compliance
title: BitLocker-versleuteling en AD-herstelsleutels in bulk controleren met PowerShell
category: automatisering
subcategory: PowerShell
description: Controleren of werkstations en laptops volledig met BitLocker zijn versleuteld en of de bijbehorende herstelsleutel veilig in Active Directory staat.
kind: script
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gemiddeld
tech: [PowerShell, BitLocker, Active Directory, Windows]
tags: [PowerShell, BitLocker, compliance, Active Directory, msFVE-RecoveryInformation, herstelsleutel, security, endpoint, audit, encryptie]
wp: [P2-K1-W2, B1-K3-W2]
related: [powershell-ad-rapportage-script, powershell-active-directory-bulk-onderhoud, powershell-pscustomobject-rapporten-bouwen]
status: practice
errorcodes: []
source: Microsoft Learn BitLocker Module | https://learn.microsoft.com/en-us/powershell/module/bitlocker/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor informatiebeveiliging en compliance (zoals ISO 27001 of BIO) moeten zakelijke laptops en werkstations aantoonbaar versleuteld zijn met BitLocker, én moet de herstelsleutel veilig geback-upt zijn in Active Directory. Zonder periodieke controle ontdek je pas bij een defect moederbord of een audit dat BitLocker is gepauzeerd (`ProtectionStatus = Off`) of dat de herstelsleutel nooit naar AD is weggeschreven.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `Get-ADComputer` | Haalt computerobjecten uit een specifieke OU op | Doelgroep bepalen (bijvoorbeeld `OU=Laptops`) |
| `Get-ADObject` (`msFVE-RecoveryInformation`) | Leest opgeslagen BitLocker-herstelsleutels onder een computerobject | Verifiëren of AD minimaal één herstelsleutel bezit |
| `Get-BitLockerVolume` | Leest live de lokale versleutelstatus op het werkstation | Controleren van `VolumeStatus`, `ProtectionStatus` en `EncryptionPercentage` |
| `Backup-BitLockerKeyProtector` | Schrijft de lokale RecoveryPassword-protector naar Active Directory | Automatisch herstellen van een ontbrekende AD-back-up |
| `KeyProtector` | Lijst met gekoppelde ontgrendelmethoden (`Tpm`, `RecoveryPassword`) | Controleren of zowel TPM als herstelwachtwoord actief zijn |

## Stappenplan en voorbeeldscript

Het eerste script controleert direct in Active Directory welke computers in een OU een `msFVE-RecoveryInformation`-object hebben, zonder dat de laptops online hoeven te zijn.

```powershell safe
param(
    [string]$SearchBase = 'OU=Laptops,DC=intern,DC=local',
    [string]$ExportPath = 'C:\Beheer\Rapporten\bitlocker-ad-compliance.csv'
)

Import-Module ActiveDirectory -ErrorAction Stop
$computers = Get-ADComputer -SearchBase $SearchBase -Filter 'Enabled -eq $true' `
    -Properties OperatingSystem, LastLogonDate

$rapport = foreach ($comp in $computers) {
    $keys = Get-ADObject -SearchBase $comp.DistinguishedName `
        -Filter "objectClass -eq 'msFVE-RecoveryInformation'" `
        -Properties 'whenCreated' |
        Sort-Object whenCreated -Descending

    $nieuwsteKey = $keys | Select-Object -First 1

    [pscustomobject]@{
        ComputerName   = $comp.Name
        OS             = $comp.OperatingSystem
        LastLogonDate  = if ($comp.LastLogonDate) { $comp.LastLogonDate.ToString('yyyy-MM-dd') } else { 'Onbekend' }
        AantalADKeys   = ($keys | Measure-Object).Count
        LaatsteKeyDatum = if ($nieuwsteKey) { $nieuwsteKey.whenCreated.ToString('yyyy-MM-dd') } else { 'GEEN' }
        ADCompliant    = ($null -ne $nieuwsteKey)
    }
}

$rapport | Export-Csv -Path $ExportPath -NoTypeInformation -Delimiter ';'
$rapport | Sort-Object ADCompliant, ComputerName | Format-Table -AutoSize
```

Voor online systemen waarop een AD-sleutel ontbreekt, kun je via WinRM de live BitLocker-status controleren en de bestaande `RecoveryPassword`-protector alsnog naar AD back-uppen.

```powershell change
param(
    [Parameter(Mandatory)]
    [string[]]$ComputerName
)

Invoke-Command -ComputerName $ComputerName -ScriptBlock {
    $vol = Get-BitLockerVolume -MountPoint 'C:' -ErrorAction Stop
    $rp = $vol.KeyProtector | Where-Object { $_.KeyProtectorType -eq 'RecoveryPassword' } | Select-Object -First 1

    $backupActie = 'Geen actie'
    if ($vol.VolumeStatus -eq 'FullyEncrypted' -and $rp) {
        Backup-BitLockerKeyProtector -MountPoint 'C:' -KeyProtectorId $rp.KeyProtectorId -ErrorAction Stop | Out-Null
        $backupActie = 'Herstelsleutel naar AD geback-upt'
    }

    [pscustomobject]@{
        Computer         = $env:COMPUTERNAME
        VolumeStatus     = $vol.VolumeStatus
        ProtectionStatus = $vol.ProtectionStatus
        EncryptedPct     = $vol.EncryptionPercentage
        Actie            = $backupActie
    }
} | Select-Object Computer, VolumeStatus, ProtectionStatus, EncryptedPct, Actie | Format-Table -AutoSize
```

## Voorbeeld

```text output
ComputerName OS                      LastLogonDate AantalADKeys LaatsteKeyDatum ADCompliant
------------ --                      ------------- ------------ --------------- -----------
LT-FIN-014   Windows 11 Enterprise   2026-12-08               0 GEEN                  False
LT-HR-003    Windows 11 Enterprise   2026-12-09               1 2026-04-12             True
LT-IT-009    Windows 11 Enterprise   2026-12-09               2 2026-09-21             True
```

## Veelvoorkomende fouten

- **Onvoldoende rechten om `msFVE-RecoveryInformation` te lezen**: Gewone domeingebruikers zien deze objecten niet in AD. Voer de audit uit met een account dat gedelegeerde leesrechten heeft op BitLocker-objecten (of Domain Admin).
- **AD-sleutel aanwezig, maar BitLocker lokaal gepauzeerd**: Een oude herstelsleutel in AD bewijst niet dat `ProtectionStatus` nog `On` staat. Combineer de AD-audit periodiek met een live check op `ProtectionStatus`.
- **Vergeten van tweede datapartities (`D:`)**: Het herstelscript richt zich op `C:`. Controleer op systemen met extra vaste schijven alle volumes met `Get-BitLockerVolume | Where-Object VolumeType -eq 'Data'`.
- **Ontbrekende GPO voor AD-back-up**: Als de GPO *Store BitLocker recovery information in Active Directory* niet is ingesteld, faalt automatische opslag bij nieuwe encrypties.

## Controle achteraf

Controleer na het uitvoeren van `Backup-BitLockerKeyProtector` of het nieuwe `msFVE-RecoveryInformation`-object direct zichtbaar is in Active Directory.

```powershell safe
$comp = Get-ADComputer -Identity 'LT-FIN-014'
Get-ADObject -SearchBase $comp.DistinguishedName `
    -Filter "objectClass -eq 'msFVE-RecoveryInformation'" `
    -Properties 'whenCreated' |
    Select-Object Name, whenCreated
```

---
id: auto-ps-firewall-regels-export-audit
title: Windows Defender Firewall-regels over servers vergelijken en onbedoelde allow-regels opsporen
category: automatisering
subcategory: PowerShell
description: Inkomende allow-regels van Windows Defender Firewall over meerdere servers verzamelen, vergelijken met een baseline en afwijkingen signaleren.
kind: script
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gevorderd
tech: [PowerShell, Windows Firewall, NetSecurity, CIM]
tags: [PowerShell, firewall, NetSecurity, baseline, security, audit, Compare-Object, CimSession, hardening, Windows Server]
wp: [P2-K1-W2, B1-K3-W2]
related: [auto-ps-eventlog-failed-logons-4625-rapport, auto-ps-certificaat-vervaldatum-audit-servers, powershell-pscustomobject-rapporten-bouwen]
status: practice
errorcodes: []
source: Microsoft Learn NetSecurity Module | https://learn.microsoft.com/en-us/powershell/module/netsecurity/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op Windows-servers ontstaan in de loop van de tijd vaak tijdelijke firewall-regels voor troubleshooting of software-installaties die nooit meer worden verwijderd (zoals een brede `Any`-poort of onbeperkte RDP-toegang). Met de `NetSecurity`-module exporteer je alle actieve inkomende `Allow`-regels inclusief poorten en IP-bereiken, en vergelijk je servers automatisch met een goedgekeurde baseline.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `New-CimSession` | Opent herbruikbare CIM-sessies naar servers | Efficiënt firewall-objecten opvragen zonder telkens opnieuw te verbinden |
| `Get-NetFirewallRule` | Haalt firewall-regels op met richting, actie en profiel | Filteren op `Enabled -eq 'True'`, `Direction -eq 'Inbound'`, `Action -eq 'Allow'` |
| `Get-NetFirewallPortFilter` | Haalt protocol en lokale poorten per regel op | Zichtbaar maken welke TCP/UDP-poorten openstaan |
| `Get-NetFirewallAddressFilter` | Haalt toegestane externe IP-adressen op | Opsporen van regels met `RemoteAddress = Any` |
| `Compare-Object` | Vergelijkt twee verzamelingen op basis van eigenschappen | Detecteren van extra of ontbrekende regels t.o.v. een referentieserver |

## Stappenplan en voorbeeldscript

Het script verzamelt alle actieve inkomende `Allow`-regels van een reeks servers, koppelt de bijbehorende poort- en adresfilters en markeert risicovolle regels (zoals `LocalPort = Any` of `RemoteAddress = Any` op beheerpoorten).

```powershell safe
param(
    [string[]]$Servers = @('app01.intern.local', 'app02.intern.local'),
    [string]$BaselineCsv = 'C:\Beheer\Baselines\fw-baseline-app.csv',
    [string]$ExportPath = 'C:\Beheer\Rapporten\fw-audit.csv'
)

Import-Module NetSecurity -ErrorAction Stop
$resultaten = [System.Collections.Generic.List[object]]::new()

foreach ($server in $Servers) {
    try {
        $cim = New-CimSession -ComputerName $server -ErrorAction Stop
        $regels = Get-NetFirewallRule -CimSession $cim -Enabled True -Direction Inbound -Action Allow
        $poortFilters = Get-NetFirewallPortFilter -CimSession $cim |
            Group-Object -Property InstanceID -AsHashTable -AsString
        $adresFilters = Get-NetFirewallAddressFilter -CimSession $cim |
            Group-Object -Property InstanceID -AsHashTable -AsString

        foreach ($r in $regels) {
            $pf = $poortFilters[$r.InstanceID]
            $af = $adresFilters[$r.InstanceID]
            $localPort = ($pf.LocalPort -join ',')
            $remoteAddr = ($af.RemoteAddress -join ',')

            $risico = ($localPort -eq 'Any' -and $remoteAddr -eq 'Any') -or
                      ($localPort -match '(^|,)(3389|5985|445)(,|$)' -and $remoteAddr -eq 'Any')

            $resultaten.Add([pscustomobject]@{
                Server        = $server
                RuleName      = $r.Name
                DisplayName   = $r.DisplayName
                Profile       = $r.Profile.ToString()
                Protocol      = $pf.Protocol
                LocalPort     = $localPort
                RemoteAddress = $remoteAddr
                HoogRisico    = $risico
            })
        }
    } catch {
        Write-Warning "Fout op ${server}: $($_.Exception.Message)"
    } finally {
        if ($cim) { Remove-CimSession -CimSession $cim }
    }
}

$resultaten | Export-Csv -Path $ExportPath -NoTypeInformation -Delimiter ';'
$resultaten | Where-Object HoogRisico |
    Format-Table Server, DisplayName, Protocol, LocalPort, RemoteAddress -AutoSize

if (Test-Path -Path $BaselineCsv) {
    $baseline = Import-Csv -Path $BaselineCsv -Delimiter ';'
    $afwijkingen = Compare-Object -ReferenceObject $baseline -DifferenceObject $resultaten `
        -Property RuleName, Protocol, LocalPort, RemoteAddress -PassThru |
        Where-Object SideIndicator -eq '=>'

    if ($afwijkingen) {
        Write-Warning 'Extra regels gevonden buiten de baseline:'
        $afwijkingen | Format-Table Server, DisplayName, LocalPort, RemoteAddress -AutoSize
    }
}
```

## Voorbeeld

```text output
Server             DisplayName                     Protocol LocalPort RemoteAddress
------             -----------                     -------- --------- -------------
app01.intern.local Temp-Debug-AllowAll             TCP      Any       Any
app02.intern.local Remote Desktop - User Mode      TCP      3389      Any

WARNING: Extra regels gevonden buiten de baseline:
Server             DisplayName         LocalPort RemoteAddress
------             -----------         --------- -------------
app01.intern.local Temp-Debug-AllowAll Any       Any
```

## Veelvoorkomende fouten

- **Per regel apart `Get-NetFirewallPortFilter` aanroepen**: In een `foreach`-lus over 300 regels zorgt dat voor 300 losse CIM-calls en duurt het script minuten. Door alle filters in één keer op te halen en via een hashtable op `InstanceID` te koppelen, draait het script in enkele seconden.
- **Vergeten van GPO-regels (`PolicyStore`)**: `Get-NetFirewallRule` leest standaard `ActiveStore` niet altijd volledig als er conflicterende lokale en GPO-regels zijn. Gebruik `-PolicyStore ActiveStore` wanneer je exact het effectieve resultaat inclusief Group Policy wilt zien.
- **Verkeerde interpretatie van `Profile = Any`**: Een regel met `Profile = Any` geldt ook voor het `Public`-profiel. Controleer of serverregels beperkt zijn tot `Domain`.
- **Openstaande CIM-sessies achterlaten**: Ruim `New-CimSession` altijd op in een `finally`-blok om geheugen- en sessielekken op de beheerhost te voorkomen.

## Controle achteraf

Controleer na het uitschakelen of verwijderen van een ongewenste regel of deze direct verdwenen is uit de actieve store en of de firewall-profielen zelf nog actief zijn.

```powershell safe
$cim = New-CimSession -ComputerName 'app01.intern.local'
Get-NetFirewallProfile -CimSession $cim | Select-Object Name, Enabled, DefaultInboundAction
Get-NetFirewallRule -CimSession $cim -DisplayName 'Temp-Debug-AllowAll' -ErrorAction SilentlyContinue
Remove-CimSession -CimSession $cim
```

---
id: auto-ps-smb-open-files-sessions-rapport
title: Openstaande SMB-sessies en vergrendelde bestanden op fileservers rapporteren en netjes sluiten
category: automatisering
subcategory: PowerShell
description: Open SMB-bestanden en actieve gebruikerssessies op Windows-fileservers inventariseren, filteren op vergrendelde paden en gecontroleerd sluiten.
kind: script
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gemiddeld
tech: [PowerShell, SMB, SmbShare, Windows Server]
tags: [PowerShell, SMB, SmbShare, fileserver, open files, file lock, sessies, beheer, CimSession, opslag]
wp: [P2-K1-W2, B1-K2-W2]
related: [powershell-shares-en-rechten-exporteren, powershell-pscustomobject-rapporten-bouwen, auto-ps-hyperv-vm-snapshot-leeftijd-audit]
status: practice
errorcodes: []
source: Microsoft Learn SmbShare Module | https://learn.microsoft.com/en-us/powershell/module/smbshare/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een gedeeld Excel-bestand, boekhoudbestand of map tijdens een migratie vergrendeld blijft, moet een beheerder snel achterhalen welke gebruiker en werkplek het bestand open hebben staan. Met de `SmbShare`-module vraag je openstaande bestanden en inactieve sessies direct op over een CIM-sessie en sluit je gericht alleen de blokkerende file handles — met `-WhatIf`-ondersteuning om dataverlies te voorkomen.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `Get-SmbOpenFile` | Toont alle geopende bestanden op een SMB-server | Opsporen wie een specifiek bestand of map vergrendelt |
| `Get-SmbSession` | Toont actieve client-sessies inclusief `SecondsIdle` en `NumOpens` | Signaleren van langdurig inactieve verbindingen |
| `Close-SmbOpenFile` | Sluit één of meer geopende bestandshandles op `FileId` | Vrijgeven van een enkel vergrendeld bestand zonder hele sessie te verbreken |
| `Close-SmbSession` | Beëindigt een volledige SMB-sessie op `SessionId` | Opschonen van vastgelopen werkpleksessies vóór onderhoud |
| `New-CimSession` | Maakt beheerverbinding naar externe fileserver | Centraal beheren van meerdere fileservers vanaf één prompt |

## Stappenplan en voorbeeldscript

Gebruik eerst het inventarisatiescript om op een fileserver te zoeken naar vergrendelde bestanden binnen een bepaald pad en de bijbehorende sessiegegevens (gebruiker, computer en inactieve tijd) te combineren.

```powershell safe
param(
    [Parameter(Mandatory)]
    [string]$FileServer,

    [string]$PathFilter = '*Finance*',
    [string]$ExportPath = 'C:\Beheer\Rapporten\smb-open-files.csv'
)

Import-Module SmbShare -ErrorAction Stop
$cim = New-CimSession -ComputerName $FileServer -ErrorAction Stop

try {
    $sessies = Get-SmbSession -CimSession $cim |
        Group-Object -Property SessionId -AsHashTable

    $openBestanden = Get-SmbOpenFile -CimSession $cim | Where-Object {
        $_.Path -like $PathFilter
    }

    $rapport = foreach ($f in $openBestanden) {
        $s = $sessies[$f.SessionId] | Select-Object -First 1
        [pscustomobject]@{
            FileId         = $f.FileId
            SessionId      = $f.SessionId
            User           = $f.ClientUserName
            ClientComputer = $f.ClientComputerName
            Locks          = $f.Locks
            IdleMinuten    = if ($s) { [math]::Round($s.SecondsIdle / 60, 1) } else { 0 }
            Path           = $f.Path
        }
    }

    $rapport | Export-Csv -Path $ExportPath -NoTypeInformation -Delimiter ';'
    $rapport | Sort-Object IdleMinuten -Descending | Format-Table -AutoSize
} finally {
    Remove-CimSession -CimSession $cim
}
```

Om specifieke vergrendelingen die al langer inactief zijn gecontroleerd te sluiten, gebruik je een script met `SupportsShouldProcess` en een minimale inactieve drempel (bijvoorbeeld 60 minuten). Test altijd eerst met `-WhatIf`.

```powershell change
[CmdletBinding(SupportsShouldProcess)]
param(
    [Parameter(Mandatory)]
    [string]$FileServer,

    [Parameter(Mandatory)]
    [string]$PathFilter,

    [int]$MinIdleMinutes = 60
)

$cim = New-CimSession -ComputerName $FileServer -ErrorAction Stop
try {
    $inactieveSessies = Get-SmbSession -CimSession $cim |
        Where-Object { $_.SecondsIdle -ge ($MinIdleMinutes * 60) } |
        Select-Object -ExpandProperty SessionId

    $doelen = Get-SmbOpenFile -CimSession $cim | Where-Object {
        $_.Path -like $PathFilter -and $inactieveSessies -contains $_.SessionId
    }

    foreach ($bestand in $doelen) {
        $doelTekst = "$($bestand.Path) ($($bestand.ClientUserName), FileId $($bestand.FileId))"
        if ($PSCmdlet.ShouldProcess($doelTekst, 'SMB-bestand sluiten')) {
            Close-SmbOpenFile -CimSession $cim -FileId $bestand.FileId -Force -ErrorAction Stop
        }
    }
} finally {
    Remove-CimSession -CimSession $cim
}
```

## Voorbeeld

```text output
FileId      SessionId   User            ClientComputer Locks IdleMinuten Path
------      ---------   ----            -------------- ----- ----------- ----
94489280514 85899345921 INTERN\j.devries 10.20.10.54        1       142.5 D:\Shares\Finance\Begroting2027.xlsx
94489280589 85899345988 INTERN\m.bakker  10.20.10.77        0         3.2 D:\Shares\Finance\Facturen\
```

## Veelvoorkomende fouten

- **Direct `Close-SmbSession` gebruiken bij één vergrendeld bestand**: Daarmee verbreek je alle open bestanden van die gebruiker op de hele fileserver, wat dataverlies kan veroorzaken in andere documenten. Sluit bij voorkeur alleen de specifieke `FileId` met `Close-SmbOpenFile`.
- **Vergeten van `-Force` bij automatisering**: Zonder `-Force` vraagt `Close-SmbOpenFile` interactief om bevestiging, waardoor geplande scripts blijven hangen.
- **Direct opnieuw vergrendelen door de client**: Applicaties zoals Office of boekhoudpakketten openen een gesloten handle soms binnen enkele seconden opnieuw. Informeer de gebruiker of zet de share tijdelijk op alleen-lezen bij migraties.
- **Padfilter op UNC-naam in plaats van lokaal serverpad**: `Get-SmbOpenFile` toont het lokale schijfpad op de server (`D:\Shares\...`), niet het UNC-pad (`\\fs01\Finance\...`).

## Controle achteraf

Verifieer direct na het sluiten of er geen open handles meer bestaan op het betreffende pad.

```powershell safe
$cim = New-CimSession -ComputerName 'fs01.intern.local'
Get-SmbOpenFile -CimSession $cim | Where-Object { $_.Path -like '*Begroting2027.xlsx' }
Remove-CimSession -CimSession $cim
```

---
id: auto-ps-hyperv-vm-snapshot-leeftijd-audit
title: Vergeten Hyper-V checkpoints ouder dan N dagen automatisch opsporen en rapporteren
category: automatisering
subcategory: PowerShell
description: Verouderde Hyper-V VM-checkpoints en groeiende AVHDX-differencing-schijven over meerdere hosts automatisch inventariseren met PowerShell.
kind: script
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gemiddeld
tech: [PowerShell, Hyper-V, Windows Server, Storage]
tags: [PowerShell, Hyper-V, checkpoint, snapshot, AVHDX, virtualisatie, opslag, audit, VM, beheer]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-ps-smb-open-files-sessions-rapport, auto-ps-teams-slack-adaptive-card-webhook, powershell-html-rapport-css-mail-genereren]
status: practice
errorcodes: []
source: Microsoft Learn Hyper-V Module | https://learn.microsoft.com/en-us/powershell/module/hyper-v/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Hyper-V checkpoint vóór een applicatie-update is handig, maar vergeten checkpoints laten `.avhdx`-differencing-schijven onbeperkt doorgroeien. Dat leidt tot volle CSV/SAN-volumes, verslechterde I/O-prestaties en urenlange merge-acties zodra ze te laat worden opgeruimd. Met een geplande audit over al je Hyper-V hosts signaleer je checkpoints ouder dan bijvoorbeeld 7 dagen inclusief het actuele schijfgebruik van de gekoppelde `.avhdx`-bestanden.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `Get-VM` | Haalt alle virtuele machines op één of meer hosts op | Basisverzameling voor de checkpoint-controle |
| `Get-VMSnapshot` | Leest alle checkpoints van een VM of host uit | Controleren van `CreationTime`, `Name` en `SnapshotType` |
| `Get-VHD` | Leest grootte (`FileSize`) en type (`Differencing`) van virtuele schijven | Inzichtelijk maken hoeveel GB aan `.avhdx`-groei actief is |
| `SnapshotType` | Onderscheidt `Standard`, `Recovery` en `Replica` | Voorkomen dat back-up- of Hyper-V Replica-checkpoints foutief worden verwijderd |
| `Remove-VMSnapshot` | Verwijdert een checkpoint en start de achtergrond-merge | Alleen na akkoord en nooit blind op alle types uitvoeren |

## Stappenplan en voorbeeldscript

Voer het script uit vanaf een beheerhost met de Hyper-V PowerShell-module geïnstalleerd en voldoende rechten op de Hyper-V hosts.

```powershell safe
param(
    [string[]]$HyperVHosts = @('hv01.intern.local', 'hv02.intern.local'),
    [int]$MaxAgeDays = 7,
    [string]$ExportPath = 'C:\Beheer\Rapporten\hyperv-checkpoints-audit.csv'
)

Import-Module Hyper-V -ErrorAction Stop
$grens = (Get-Date).AddDays(-$MaxAgeDays)
$rapport = [System.Collections.Generic.List[object]]::new()

foreach ($hvHost in $HyperVHosts) {
    try {
        $snapshots = Get-VM -ComputerName $hvHost -ErrorAction Stop |
            Get-VMSnapshot -ErrorAction SilentlyContinue
    } catch {
        Write-Warning "Host $hvHost niet bereikbaar: $($_.Exception.Message)"
        continue
    }

    foreach ($snap in $snapshots) {
        if ($snap.CreationTime -gt $grens) { continue }

        $leeftijd = [math]::Floor(((Get-Date) - $snap.CreationTime).TotalDays)
        $avhdxGrootteGB = 0

        $vmDisks = Get-VMHardDiskDrive -ComputerName $hvHost -VMName $snap.VMName -ErrorAction SilentlyContinue
        foreach ($disk in $vmDisks) {
            if ($disk.Path -like '*.avhdx') {
                $vhdInfo = Get-VHD -ComputerName $hvHost -Path $disk.Path -ErrorAction SilentlyContinue
                if ($vhdInfo) {
                    $avhdxGrootteGB += [math]::Round($vhdInfo.FileSize / 1GB, 2)
                }
            }
        }

        $rapport.Add([pscustomobject]@{
            Host           = $hvHost
            VMName         = $snap.VMName
            CheckpointName = $snap.Name
            SnapshotType   = $snap.SnapshotType
            CreationTime   = $snap.CreationTime.ToString('yyyy-MM-dd HH:mm')
            LeeftijdDagen  = $leeftijd
            AVHDXGrootteGB = $avhdxGrootteGB
            ActieAdvies    = if ($snap.SnapshotType -eq 'Standard') { 'Controleren en opruimen' } else { 'Back-up/Replica onderzoeken' }
        })
    }
}

$rapport | Export-Csv -Path $ExportPath -NoTypeInformation -Delimiter ';'
$rapport | Sort-Object LeeftijdDagen -Descending | Format-Table -AutoSize
```

## Voorbeeld

```text output
Host              VMName    CheckpointName        SnapshotType CreationTime     LeeftijdDagen AVHDXGrootteGB ActieAdvies
----              ------    --------------        ------------ ------------     ------------- -------------- -----------
hv01.intern.local ERP-APP01 Voor-Update-Q4        Standard     2026-11-12 20:15            27          48.35 Controleren en opruimen
hv02.intern.local SQL-TST02 AutoBackup-Recovery   Recovery     2026-11-28 02:04            11          19.12 Back-up/Replica onderzoeken
```

## Veelvoorkomende fouten

- **Blind verwijderen van `Recovery`-checkpoints**: Een `Recovery`-checkpoint blijft vaak achter na een afgebroken Veeam- of VSS-back-up. Controleer eerst de back-upconsole voordat je deze verwijdert.
- **Onvoldoende vrije schijfruimte tijdens merge**: Bij het verwijderen van een grote `.avhdx` kan de bovenliggende `.vhdx` groeien. Controleer vooraf of het volume voldoende vrije ruimte heeft.
- **Geen delegatie bij `Get-VHD` op SMB-opslag**: Als VM-bestanden op een SMB 3.0-fileserver staan, vereist remote `Get-VHD` Kerberos Constrained Delegation of uitvoering via `Invoke-Command` op de host zelf.
- **Vergeten van geneste checkpoint-bomen**: Als een VM vijf opeenvolgende checkpoints heeft, kan het verwijderen van een tak via `-IncludeAllChildSnapshots` onbedoeld ook nieuwere snapshots meenemen. Controleer altijd `ParentSnapshotName`.

## Controle achteraf

Na het handmatig of gecontroleerd verwijderen van een verouderd checkpoint controleer je of de merge is afgerond en of de VM weer direct op de basis-`.vhdx` draait.

```powershell safe
Get-VM -ComputerName 'hv01.intern.local' -Name 'ERP-APP01' |
    Get-VMHardDiskDrive |
    Select-Object VMName, ControllerType, Path
```

---
id: auto-ps-iis-sites-bindings-inventaris
title: Alle IIS-websites, poorten, SNI-bindings en AppPool-statussen inventariseren met PowerShell
category: automatisering
subcategory: PowerShell
description: Een compleet overzicht van IIS-websites, hostheaders, SNI-vlaggen, TLS-certificaten en Application Pool-identiteiten over meerdere webservers genereren.
kind: script
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gemiddeld
tech: [PowerShell, IIS, WebAdministration, Windows Server]
tags: [PowerShell, IIS, websites, bindings, SNI, AppPool, HTTPS, inventaris, migratie, Windows Server]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-ps-certificaat-vervaldatum-audit-servers, powershell-pscustomobject-rapporten-bouwen, powershell-html-rapport-css-mail-genereren]
status: practice
errorcodes: []
source: Microsoft Learn WebAdministration Module | https://learn.microsoft.com/en-us/powershell/module/webadministration/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorafgaand aan een servermigratie, TLS-vernieuwing of loadbalancer-wijziging heb je een volledig en foutloos overzicht nodig van alle IIS-sites op je webservers. Handmatig per site de bindings en Application Pool-instellingen doorklikken in IIS Manager kost veel tijd en leidt tot gemiste hostheaders of vergeten service-accounts. Met PowerShell haal je deze volledige inventaris in één keer gestructureerd op.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `Get-Website` | Haalt alle IIS-websites op inclusief status, pad en gekoppelde AppPool | Inventaris van actieve en gestopte websites |
| `Get-WebBinding` | Leest protocol, IP, poort, hostheader, `sslFlags` en `certificateHash` | Controleren van HTTP/HTTPS-bindings en SNI-configuratie |
| `IIS:\AppPools` | IIS-provider voor Application Pools | Uitlezen van status (`Started`/`Stopped`), .NET-versie en identiteit |
| `sslFlags -band 1` | Bitmask-controle op bit 0 van `sslFlags` | Bepalen of Server Name Indication (SNI) is ingeschakeld |
| `Invoke-Command` | Voert het script parallel uit op externe webservers | Centrale inventarisatie over een hele webfarm |

## Stappenplan en voorbeeldscript

Het script verzamelt over een lijst IIS-servers per binding alle relevante eigenschappen en koppelt direct de status en identiteit van de bijbehorende Application Pool.

```powershell safe
param(
    [string[]]$WebServers = @('web01.intern.local', 'web02.intern.local'),
    [string]$ExportPath = 'C:\Beheer\Rapporten\iis-inventaris.csv'
)

$scriptBlock = {
    Import-Module WebAdministration -ErrorAction Stop

    $appPools = @{}
    Get-ChildItem -Path 'IIS:\AppPools' | ForEach-Object {
        $identity = if ($_.processModel.identityType -eq 'SpecificUser') {
            $_.processModel.userName
        } else {
            $_.processModel.identityType.ToString()
        }
        $appPools[$_.Name] = [pscustomobject]@{
            State      = $_.State
            Runtime    = $_.managedRuntimeVersion
            Identity   = $identity
        }
    }

    foreach ($site in (Get-Website)) {
        $pool = $appPools[$site.applicationPool]
        $bindings = Get-WebBinding -Name $site.Name

        foreach ($b in $bindings) {
            $parts = $b.bindingInformation -split ':'
            $ip = $parts[0]
            $port = $parts[1]
            $hostHeader = $parts[2]
            $sniEnabled = (($b.sslFlags -band 1) -eq 1)

            [pscustomobject]@{
                Server          = $env:COMPUTERNAME
                SiteName        = $site.Name
                SiteState       = $site.State
                PhysicalPath    = $site.physicalPath
                Protocol        = $b.protocol
                IP              = $ip
                Port            = $port
                HostHeader      = $hostHeader
                SNI             = $sniEnabled
                CertThumbprint  = $b.certificateHash
                AppPool         = $site.applicationPool
                AppPoolState    = $pool.State
                AppPoolIdentity = $pool.Identity
            }
        }
    }
}

$inventaris = Invoke-Command -ComputerName $WebServers -ScriptBlock $scriptBlock -ErrorAction Continue |
    Select-Object Server, SiteName, SiteState, Protocol, Port, HostHeader, SNI, AppPool, AppPoolState, AppPoolIdentity, CertThumbprint, PhysicalPath

$inventaris | Export-Csv -Path $ExportPath -NoTypeInformation -Delimiter ';'
$inventaris | Format-Table Server, SiteName, SiteState, Protocol, Port, HostHeader, SNI, AppPoolState -AutoSize
```

## Voorbeeld

```text output
Server SiteName       SiteState Protocol Port HostHeader        SNI   AppPoolState
------ --------       --------- -------- ---- ----------        ---   ------------
WEB01  Klantportaal   Started   https    443  portal.bedrijf.nl True  Started
WEB01  Klantportaal   Started   http     80   portal.bedrijf.nl False Started
WEB02  InterneAPI     Started   https    443  api.bedrijf.nl    True  Started
WEB02  LegacyIntranet Stopped   http     8080 intranet.intern   False Stopped
```

## Veelvoorkomende fouten

- **PowerShell 7 compatibiliteit met `WebAdministration`**: De klassieke module `WebAdministration` werkt het meest betrouwbaar in Windows PowerShell 5.1. Omdat `Invoke-Command` standaard op de externe Windows-server een Windows PowerShell 5.1-endpoint aanspreekt, werkt dit script ook wanneer je het vanaf PowerShell 7 start.
- **Ontbrekende Administrator-rechten op `applicationHost.config`**: Zonder verhoogde rechten geeft `Get-Website` een toegangsfout bij het lezen van `%windir%\System32\inetsrv\config\applicationHost.config`.
- **IPv6-adressen bij `-split ':'`**: Een IPv6-binding zoals `[::1]:443:host` bevat dubbele punten in het IP-adres. Gebruik voor omgevingen met IPv6-bindings een reguliere expressie `^(?<ip>.*):(?<port>\d+):(?<host>.*)$` in plaats van `-split ':'`.
- **Vergeten van gestopte AppPools bij draaiende sites**: Een site kan `Started` zijn terwijl de onderliggende AppPool `Stopped` is (bijvoorbeeld na een wachtwoordverloop van een service-account), wat 503-fouten veroorzaakt. Controleer daarom altijd beide statuskolommen.

## Controle achteraf

Filter de geëxporteerde CSV direct op mogelijke problemen zoals gestopte Application Pools of HTTPS-bindings zonder certificaat.

```powershell safe
Import-Csv -Path 'C:\Beheer\Rapporten\iis-inventaris.csv' -Delimiter ';' |
    Where-Object {
        ($_.SiteState -eq 'Started' -and $_.AppPoolState -ne 'Started') -or
        ($_.Protocol -eq 'https' -and [string]::IsNullOrWhiteSpace($_.CertThumbprint))
    } | Format-Table Server, SiteName, Protocol, AppPool, AppPoolState, CertThumbprint -AutoSize
```

---
id: auto-ps-eventlog-failed-logons-4625-rapport
title: Mislukte aanmeldpogingen (Event ID 4625) groeperen op IP en account met PowerShell
category: automatisering
subcategory: PowerShell
description: Windows Security-logboek Event ID 4625 snel uitlezen, verrijken met foutredenen en groeperen op bron-IP en gebruikersaccount met PowerShell.
kind: script
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gemiddeld
tech: [PowerShell, Windows Event Log, Security, XML]
tags: [PowerShell, EventLog, 4625, Get-WinEvent, security, brute-force, password-spray, SIEM, audit, Windows Server]
wp: [P2-K1-W2, B1-K3-W2]
related: [powershell-eventlog-rapport-script, powershell-get-winevent-filterhashtable-bibliotheek, auto-ps-teams-slack-adaptive-card-webhook]
status: practice
errorcodes: []
source: Microsoft Learn Event ID 4625 | https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-10/security/threat-protection/auditing/event-4625 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Mislukte aanmeldpogingen (Event ID `4625` in het Windows Security-logboek) vormen een belangrijke aanwijzing voor brute-force-aanvallen, password spraying of een verkeerd opgeslagen wachtwoord in een scheduled task of service. Door de XML-velden van Event 4625 rechtstreeks met `Get-WinEvent` uit te lezen en te groeperen op bron-IP, accountnaam en `SubStatus`-foutcode, zie je binnen seconden waar de piek vandaan komt.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `Get-WinEvent -FilterHashtable` | Filtert server-side op `LogName`, `Id` en `StartTime` | Snel grote Security-logboeken doorzoeken zonder netwerkvertraging |
| `$ev.ToXml()` | Converteert het event naar gestructureerde XML (`EventData/Data`) | Betrouwbaar uitlezen van velden op naam, onafhankelijk van taal of index |
| `TargetUserName` / `IpAddress` | Doelaccount en herkomst-IP uit de event-XML | Groeperen op aanvallend IP of vergrendeld gebruikersaccount |
| `LogonType` | Type aanmelding (`3` = Network, `10` = RDP, `2` = Interactive) | Onderscheiden van SMB/Kerberos-verkeer versus RDP-aanmeldpogingen |
| `SubStatus` | Hexadecimale reden van weigering (`0xc000006a`, `0xc0000234`) | Direct onderscheid tussen fout wachtwoord, onbekend account of lockout |

## Stappenplan en voorbeeldscript

Het script leest alle 4625-events van de afgelopen uren uit op één of meer domain controllers of member servers, vertaalt de meest voorkomende `SubStatus`-codes naar leesbare tekst en toont een topoverzicht per bron-IP en account.

```powershell safe
param(
    [string[]]$Servers = @($env:COMPUTERNAME),
    [int]$HoursBack = 24,
    [int]$MinAantal = 5,
    [string]$ExportPath = 'C:\Beheer\Rapporten\failed-logons-4625.csv'
)

$subStatusMap = @{
    '0xc0000064' = 'Account bestaat niet'
    '0xc000006a' = 'Onjuist wachtwoord'
    '0xc000006d' = 'Ongeldige gebruikersnaam of wachtwoord'
    '0xc000006f' = 'Buiten toegestane aanmeldtijden'
    '0xc0000071' = 'Wachtwoord verlopen'
    '0xc0000072' = 'Account uitgeschakeld'
    '0xc0000234' = 'Account vergrendeld (lockout)'
}

$start = (Get-Date).AddHours(-$HoursBack)
$events = [System.Collections.Generic.List[object]]::new()

foreach ($server in $Servers) {
    $filter = @{
        LogName   = 'Security'
        Id        = 4625
        StartTime = $start
    }

    try {
        $raw = Get-WinEvent -ComputerName $server -FilterHashtable $filter -ErrorAction Stop
    } catch [System.Exception] {
        if ($_.Exception.Message -match 'No events were found') { continue }
        Write-Warning "Kan Security-log op $server niet lezen: $($_.Exception.Message)"
        continue
    }

    foreach ($ev in $raw) {
        $xml = [xml]$ev.ToXml()
        $data = @{}
        foreach ($node in $xml.Event.EventData.Data) {
            $data[$node.Name] = $node.'#text'
        }

        $sub = ($data['SubStatus']).ToLower()
        $reden = if ($subStatusMap.ContainsKey($sub)) { $subStatusMap[$sub] } else { $sub }

        $events.Add([pscustomobject]@{
            TimeCreated = $ev.TimeCreated
            Server      = $server
            Account     = "$($data['TargetDomainName'])\$($data['TargetUserName'])"
            IpAddress   = if ([string]::IsNullOrWhiteSpace($data['IpAddress']) -or $data['IpAddress'] -eq '-') { 'Lokaal/Onbekend' } else { $data['IpAddress'] }
            Workstation = $data['WorkstationName']
            LogonType   = $data['LogonType']
            Reden       = $reden
        })
    }
}

$samenvatting = $events |
    Group-Object IpAddress, Account, LogonType, Reden |
    Where-Object { $_.Count -ge $MinAantal } |
    Sort-Object Count -Descending |
    ForEach-Object {
        $eerste = $_.Group[0]
        [pscustomobject]@{
            Aantal      = $_.Count
            IpAddress   = $eerste.IpAddress
            Account     = $eerste.Account
            LogonType   = $eerste.LogonType
            Reden       = $eerste.Reden
            LaatsteKeer = ($_.Group | Sort-Object TimeCreated -Descending | Select-Object -First 1).TimeCreated.ToString('yyyy-MM-dd HH:mm:ss')
        }
    }

$samenvatting | Export-Csv -Path $ExportPath -NoTypeInformation -Delimiter ';'
$samenvatting | Format-Table -AutoSize
```

## Voorbeeld

```text output
Aantal IpAddress       Account              LogonType Reden                           LaatsteKeer
------ ---------       -------              --------- -----                           -----------
   142 198.51.100.24   \administrator       10        Onjuist wachtwoord              2026-12-09 21:14:08
    38 10.20.30.18     INTERN\svc-backup    3         Account vergrendeld (lockout)   2026-12-09 21:10:02
     9 10.20.10.61     INTERN\p.jansen      3         Onjuist wachtwoord              2026-12-09 20:48:55
```

## Veelvoorkomende fouten

- **Regex op `$ev.Message` gebruiken**: De tekst van `Message` verandert per Windows-taal en is veel trager om te parsen. Gebruik altijd `$ev.ToXml()` en de vaste namen onder `EventData/Data`.
- **Event 4625 ontbreekt volledig**: Controleer of *Audit Logon* voor *Failure* is ingeschakeld via Group Policy (`auditpol /get /subcategory:"Logon"`). Zonder die auditbeleidsinstelling logt Windows geen 4625-events.
- **Kerberos-fouten zoeken in 4625 op een Domain Controller**: Mislukte Kerberos pre-authenticatie op een DC wordt vaak gelogd als Event ID `4771` in plaats van `4625`. Neem op DC's eventueel beide ID's mee in de monitoring.
- **Foutmelding "No events were found" als crash behandelen**: `Get-WinEvent` gooit een terminerende fout als er 0 resultaten zijn binnen het tijdsvenster. Vang die melding netjes af zoals in het script hierboven.

## Controle achteraf

Controleer op de doelserver of het auditbeleid voor mislukte aanmeldingen actief staat en of het geëxporteerde rapport gevuld is.

```powershell safe
auditpol /get /subcategory:"Logon"
Import-Csv -Path 'C:\Beheer\Rapporten\failed-logons-4625.csv' -Delimiter ';' | Select-Object -First 10
```

---
id: auto-ps-teams-slack-adaptive-card-webhook
title: Gestructureerde meldingen met Adaptive Cards versturen naar Microsoft Teams of Slack vanuit PowerShell
category: automatisering
subcategory: PowerShell
description: Overzichtelijke status- en foutmeldingen met Adaptive Cards (Teams Workflows) en Block Kit (Slack) versturen vanuit PowerShell-scripts.
kind: script
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gemiddeld
tech: [PowerShell, REST API, JSON, Microsoft Teams, Slack]
tags: [PowerShell, webhook, Teams, Slack, Adaptive Card, Block Kit, notificatie, alerting, JSON, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [powershell-rest-json, webhooks-event-driven-automatisering, auto-ps-certificaat-vervaldatum-audit-servers, auto-ps-eventlog-failed-logons-4625-rapport]
status: practice
errorcodes: []
source: Microsoft Learn Adaptive Cards for Teams Workflows | https://learn.microsoft.com/en-us/microsoftteams/platform/webhooks-and-connectors/how-to/add-incoming-webhook | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gepland PowerShell-auditscript heeft pas echt waarde als beheerders direct een duidelijke, scanbare melding ontvangen zodra er een drempelwaarde wordt overschreden (zoals een bijna verlopen certificaat of een volle DHCP-scope). Met een herbruikbare PowerShell-functie verstuur je gestructureerde Adaptive Cards naar een Microsoft Teams Workflow-webhook of Block Kit-berichten naar Slack, zonder geheimen in je code op te slaan.

## Kernonderdelen en opties

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `Invoke-RestMethod -Method Post` | Verstuurt de JSON-payload via HTTPS POST | Aanroepen van Teams Workflows- of Slack Incoming Webhooks |
| `ConvertTo-Json -Depth 10` | Serialiseert geneste hashtables naar JSON | Voorkomen dat diepe Adaptive Card-elementen worden afgekapt |
| `application/json; charset=utf-8` | Content-Type met expliciete UTF-8 codering | Correct weergeven van speciale tekens zoals `ë`, `é` en `€` |
| `AdaptiveCard` (`version 1.4`) | Gestructureerde kaart met `TextBlock` en `FactSet` | Overzichtelijke tabellarische melding in Microsoft Teams |
| `$env:TEAMS_WEBHOOK_URL` | Haalt de geheime webhook-URL uit een omgevingsvariabele | Voorkomen dat webhook-tokens in Git of scriptbestanden belanden |

## Stappenplan en voorbeeldscript

Sla de webhook-URL nooit hardgecodeerd op in het script, maar lees deze uit een omgevingsvariabele of geheimenkluis (zoals `Microsoft.PowerShell.SecretManagement`). De onderstaande functie ondersteunt zowel Microsoft Teams (Power Automate Workflows-webhook met Adaptive Card) als Slack (Block Kit).

```powershell safe
function Send-OpsNotification {
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)]
        [ValidateSet('Teams', 'Slack')]
        [string]$Platform,

        [Parameter(Mandatory)]
        [string]$WebhookUrl,

        [Parameter(Mandatory)]
        [string]$Titel,

        [Parameter(Mandatory)]
        [string]$Samenvatting,

        [ValidateSet('Info', 'Warning', 'Critical')]
        [string]$Ernst = 'Warning',

        [hashtable]$Details = @{}
    )

    $kleurTeams = switch ($Ernst) {
        'Critical' { 'Attention' }
        'Warning'  { 'Warning' }
        default    { 'Good' }
    }

    if ($Platform -eq 'Teams') {
        $facts = foreach ($k in ($Details.Keys | Sort-Object)) {
            @{ title = $k; value = [string]$Details[$k] }
        }

        $payload = @{
            type        = 'message'
            attachments = @(
                @{
                    contentType = 'application/vnd.microsoft.card.adaptive'
                    contentUrl  = $null
                    content     = @{
                        '$schema' = 'http://adaptivecards.io/schemas/adaptive-card.json'
                        type      = 'AdaptiveCard'
                        version   = '1.4'
                        body      = @(
                            @{
                                type   = 'TextBlock'
                                size   = 'Medium'
                                weight = 'Bolder'
                                color  = $kleurTeams
                                text   = "[$Ernst] $Titel"
                                wrap   = $true
                            },
                            @{
                                type = 'TextBlock'
                                text = $Samenvatting
                                wrap = $true
                            },
                            @{
                                type  = 'FactSet'
                                facts = @($facts)
                            }
                        )
                    }
                }
            )
        }
    } else {
        $velden = foreach ($k in ($Details.Keys | Sort-Object)) {
            @{ type = 'mrkdwn'; text = "*$k*`n$($Details[$k])" }
        }

        $payload = @{
            text   = "[$Ernst] $Titel - $Samenvatting"
            blocks = @(
                @{
                    type = 'header'
                    text = @{ type = 'plain_text'; text = "[$Ernst] $Titel" }
                },
                @{
                    type = 'section'
                    text = @{ type = 'mrkdwn'; text = $Samenvatting }
                },
                @{
                    type   = 'section'
                    fields = @($velden)
                }
            )
        }
    }

    $json = $payload | ConvertTo-Json -Depth 10
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($json)

    Invoke-RestMethod -Uri $WebhookUrl -Method Post `
        -ContentType 'application/json; charset=utf-8' `
        -Body $bytes -TimeoutSec 15 -ErrorAction Stop
}

# Voorbeeld van aanroep vanuit een auditscript (URL via omgevingsvariabele)
if ($env:TEAMS_WEBHOOK_URL) {
    Send-OpsNotification -Platform 'Teams' -WebhookUrl $env:TEAMS_WEBHOOK_URL `
        -Titel 'Certificaat vervaldatum-audit' `
        -Samenvatting 'Er zijn 2 certificaten gevonden die binnen 30 dagen verlopen.' `
        -Ernst 'Critical' `
        -Details @{
            Server     = 'WEB01, WEB02'
            Verlopen   = '1 (portal.bedrijf.nl)'
            Binnen30d  = '1 (api.bedrijf.nl)'
            RapportPad = 'C:\Beheer\Rapporten\certificaten-vervaldatum.csv'
        }
    Write-Output 'Melding succesvol verzonden naar Teams.'
}
```

## Voorbeeld

```text output
Melding succesvol verzonden naar Teams.
```

In het Teams-kanaal verschijnt een Adaptive Card met een rode kopregel `[Critical] Certificaat vervaldatum-audit`, de samenvatting en een overzichtelijke tabel (`FactSet`) met Server, Verlopen, Binnen30d en RapportPad.

## Veelvoorkomende fouten

- **Vergeten van `-Depth 10` bij `ConvertTo-Json`**: PowerShell gebruikt standaard `-Depth 2`. Daardoor worden diepere lagen van een Adaptive Card vervangen door de string `"System.Collections.Hashtable"` en weigert Teams de payload met HTTP 400.
- **Verouderde Office 365 Connector-payload gebruiken**: Oude `MessageCard`-webhooks zijn uitgefaseerd in Microsoft Teams. Gebruik Power Automate Workflows met het `attachments`-formaat voor `AdaptiveCard`.
- **Verkeerde tekenweergave in Windows PowerShell 5.1**: Zonder `[System.Text.Encoding]::UTF8.GetBytes($json)` verstuurt Windows PowerShell 5.1 soms Latin-1 bytes, waardoor accenten en symbolen verminkt aankomen.
- **Webhook-URL in Git committen**: Een webhook-URL is in feite een bearer-token waarmee iedereen berichten in je kanaal kan plaatsen. Bewaar de URL uitsluitend in een omgevingsvariabele, Azure Key Vault of PowerShell SecretManagement.

## Controle achteraf

Test de JSON-structuur eerst lokaal zonder verzenden door de payload te inspecteren, en controleer bij een echte test op HTTP 200/202-status.

```powershell safe
# Controleer of de omgevingsvariabele is ingesteld zonder het geheim zelf te tonen
[bool]$env:TEAMS_WEBHOOK_URL
```
